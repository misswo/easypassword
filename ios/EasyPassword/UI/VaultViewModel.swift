import Foundation
import SwiftUI
import UniformTypeIdentifiers

struct VaultFileDocument: FileDocument {
    static var readableContentTypes: [UTType] { [.data] }
    var data: Data

    init(data: Data = Data()) {
        self.data = data
    }

    init(configuration: ReadConfiguration) throws {
        self.data = configuration.file.regularFileContents ?? Data()
    }

    func fileWrapper(configuration: WriteConfiguration) throws -> FileWrapper {
        FileWrapper(regularFileWithContents: data)
    }
}

@MainActor
final class VaultViewModel: ObservableObject {
    let db = VaultDatabaseManager()
    let security = VaultSecurityManager()

    @Published var isInitialized = false
    @Published var isUnlocked = false
    @Published var currentTheme: VaultThemeId = .cyber
    @Published var currentLanguage: AppLanguage = .zh
    @Published var privacyBlurEnabled = true
    @Published var canUseBiometric = false
    @Published var biometricExpiresAt: Date? = nil
    @Published var biometricTtlMinutes: Int = 120
    @Published var unlockError: String? = nil

    @Published var groups: [GroupRecord] = []
    @Published var entries: [EntrySummary] = []
    @Published var selectedGroupId: Int64? = nil
    @Published var mfaOnly = false
    @Published var mfaCount = 0
    @Published var searchQuery = "" {
        didSet { reloadEntries() }
    }

    @Published var clipboardCountdown = 0
    @Published var clipboardLabel = ""
    @Published var toastMessage: String? = nil

    @Published var showFileImporter = false
    @Published var showFileExporter = false
    @Published var exportDocument = VaultFileDocument()

    private var clipTask: Task<Void, Never>?
    private var toastTask: Task<Void, Never>?

    var palette: VaultPalette {
        VaultThemes.palette(for: currentTheme)
    }

    var strings: AppStrings {
        AppStringsCatalog.strings(for: currentLanguage)
    }

    var biometricName: String {
        security.biometricDisplayName(isEn: currentLanguage == .en)
    }

    init() {
        currentTheme = security.theme
        currentLanguage = security.language
        privacyBlurEnabled = security.privacyBlurEnabled
        biometricTtlMinutes = security.biometricTtlMinutes
        refreshLockState()
    }

    func refreshLockState() {
        isInitialized = db.isVaultInitialized
        isUnlocked = db.isUnlocked
        canUseBiometric = security.hasValidBiometricKey() && security.isDeviceBiometricReady()
        biometricExpiresAt = security.getBiometricExpiresAt()
    }

    func setTheme(_ theme: VaultThemeId) {
        currentTheme = theme
        security.theme = theme
    }

    func setLanguage(_ lang: AppLanguage) {
        currentLanguage = lang
        security.language = lang
    }

    func toggleLanguage() {
        setLanguage(currentLanguage == .zh ? .en : .zh)
    }

    func setPrivacyBlur(_ enabled: Bool) {
        privacyBlurEnabled = enabled
        security.privacyBlurEnabled = enabled
    }

    func setBiometricTtl(_ minutes: Int) {
        biometricTtlMinutes = minutes
        security.biometricTtlMinutes = minutes
        refreshLockState()
    }

    func clearBiometricCache() {
        security.clearBiometricKey()
        refreshLockState()
        showToast(strings.noticeClearedBio)
    }

    // MARK: - Unlock / Create / Lock

    func unlock(password: String, enableBiometric: Bool) {
        do {
            try db.openVault(masterPassword: password)
            if enableBiometric && security.isDeviceBiometricReady() {
                security.saveMasterKeyForBiometric(password)
            } else if !enableBiometric {
                security.clearBiometricKey()
            }
            unlockError = nil
            refreshLockState()
            reloadAllData()
        } catch {
            unlockError = error.localizedDescription
        }
    }

    func createVault(password: String, enableBiometric: Bool) {
        do {
            try db.createVault(masterPassword: password)
            if enableBiometric && security.isDeviceBiometricReady() {
                security.saveMasterKeyForBiometric(password)
            }
            unlockError = nil
            refreshLockState()
            reloadAllData()
        } catch {
            unlockError = error.localizedDescription
        }
    }

    func triggerBiometricUnlock() {
        security.authenticateBiometric(reason: strings.biometricPromptReason) { [weak self] success, err in
            guard let self else { return }
            guard success else {
                if let err { self.unlockError = err }
                return
            }
            guard let savedKey = self.security.readMasterKeyForBiometric() else {
                self.refreshLockState()
                self.unlockError = self.currentLanguage == .en
                    ? "Biometric session expired. Please enter master password."
                    : "快捷解锁已过期，请重新输入主密码"
                return
            }
            do {
                try self.db.openVault(masterPassword: savedKey)
                self.unlockError = nil
                self.refreshLockState()
                self.reloadAllData()
            } catch {
                self.security.clearBiometricKey()
                self.refreshLockState()
                self.unlockError = error.localizedDescription
            }
        }
    }

    func lockVault() {
        db.close()
        clearClipboardNow()
        groups = []
        entries = []
        selectedGroupId = nil
        mfaOnly = false
        searchQuery = ""
        refreshLockState()
    }

    // MARK: - Data Operations

    func selectGroup(_ gid: Int64?) {
        mfaOnly = false
        selectedGroupId = gid
        reloadEntries()
    }

    func selectMfaOnly() {
        mfaOnly = true
        selectedGroupId = nil
        reloadEntries()
    }

    func reloadAllData() {
        groups = db.listGroups()
        mfaCount = db.searchEntries(groupId: nil, query: "").filter(\.hasTotp).count
        reloadEntries()
    }

    func reloadEntries() {
        let raw = db.searchEntries(groupId: mfaOnly ? nil : selectedGroupId, query: searchQuery)
        entries = mfaOnly ? raw.filter(\.hasTotp) : raw
    }

    func saveEntry(_ input: EntryWriteInput) {
        do {
            try db.saveEntry(input)
            reloadAllData()
            showToast(strings.noticeSaved(input.title))
        } catch {
            showToast("Error: \(error.localizedDescription)")
        }
    }

    func deleteEntry(_ entry: EntrySummary) {
        db.deleteEntry(entryId: entry.id)
        reloadAllData()
        showToast(strings.noticeDeleted(entry.title))
    }

    func revealPassword(entryId: Int64) -> String? {
        db.getEntrySecret(entryId: entryId)?.password
    }

    func getTotpCode(entryId: Int64) -> TotpLiveCode? {
        db.getEntryTotpCode(entryId: entryId)
    }

    // MARK: - Clipboard

    func copyPassword(entry: EntrySummary) {
        guard let pair = db.getEntrySecret(entryId: entry.id), !pair.password.isEmpty else {
            showToast(strings.noticeNoPassword)
            return
        }
        startSensitiveClipboard(label: entry.title, secret: pair.password)
    }

    func copyTotp(entry: EntrySummary) {
        guard let live = db.getEntryTotpCode(entryId: entry.id) else {
            showToast(strings.noticeNoMfa)
            return
        }
        startSensitiveClipboard(label: "\(entry.title) · MFA", secret: live.code)
    }

    func copyPlain(label: String, text: String) {
        security.copyPlainText(text)
        showToast(strings.noticeCopied(label))
    }

    func clearClipboardNow() {
        clipTask?.cancel()
        clipTask = nil
        security.clearSensitiveClipboardIfMatches()
        clipboardCountdown = 0
        clipboardLabel = ""
    }

    private func startSensitiveClipboard(label: String, secret: String) {
        security.copySensitiveSecret(secret)
        clipboardLabel = label
        clipboardCountdown = 30
        clipTask?.cancel()
        clipTask = Task { [weak self] in
            guard let self else { return }
            while !Task.isCancelled && self.clipboardCountdown > 0 {
                try? await Task.sleep(nanoseconds: 1_000_000_000)
                if Task.isCancelled { return }
                self.clipboardCountdown -= 1
            }
            if !Task.isCancelled {
                self.security.clearSensitiveClipboardIfMatches()
                self.clipboardLabel = ""
            }
        }
    }

    // MARK: - File Import / Export

    func handleImportResult(_ result: Result<[URL], Error>) {
        switch result {
        case .success(let urls):
            guard let first = urls.first else { return }
            do {
                lockVault()
                try db.importVaultFile(from: first)
                security.clearBiometricKey()
                refreshLockState()
                unlockError = nil
                showToast(strings.noticeImportedDb)
            } catch {
                unlockError = error.localizedDescription
            }
        case .failure(let error):
            unlockError = error.localizedDescription
        }
    }

    func prepareExportDb() {
        do {
            let data = try db.readVaultFileData()
            exportDocument = VaultFileDocument(data: data)
            showFileExporter = true
        } catch {
            showToast("Error: \(error.localizedDescription)")
        }
    }

    func handleExportResult(_ result: Result<URL, Error>) {
        switch result {
        case .success:
            showToast(strings.noticeExportedDb)
        case .failure(let error):
            showToast("Error: \(error.localizedDescription)")
        }
    }

    func showToast(_ msg: String) {
        toastMessage = msg
        toastTask?.cancel()
        toastTask = Task { [weak self] in
            try? await Task.sleep(nanoseconds: 2_600_000_000)
            if !Task.isCancelled {
                self?.toastMessage = nil
            }
        }
    }
}
