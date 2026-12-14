import Foundation
import LocalAuthentication
import Security
import UIKit

/// Manages iOS Keychain sliding-TTL biometric unlock, privacy blur settings, and 30s localOnly clipboard protection.
final class VaultSecurityManager {
    private let defaults = UserDefaults.standard
    private let keychainService = "com.easypassword.vault.masterkey"
    private let keychainAccount = "sliding_session_key"

    private var lastCopiedSecret: String?

    var theme: VaultThemeId {
        get { VaultThemeId.fromStored(defaults.string(forKey: "ui_theme")) }
        set { defaults.set(newValue.rawValue, forKey: "ui_theme") }
    }

    var language: AppLanguage {
        get { AppLanguage.fromStored(defaults.string(forKey: "ui_language")) }
        set { defaults.set(newValue.rawValue, forKey: "ui_language") }
    }

    var privacyBlurEnabled: Bool {
        get {
            if defaults.object(forKey: "privacy_blur") == nil { return true }
            return defaults.bool(forKey: "privacy_blur")
        }
        set { defaults.set(newValue, forKey: "privacy_blur") }
    }

    var biometricTtlMinutes: Int {
        get {
            let v = defaults.integer(forKey: "biometric_ttl_minutes")
            return v > 0 ? v : 120
        }
        set {
            defaults.set(min(max(newValue, 15), 1440), forKey: "biometric_ttl_minutes")
        }
    }

    // MARK: - Biometrics & Sliding TTL Keychain Cache

    func isDeviceBiometricReady() -> Bool {
        let context = LAContext()
        var error: NSError?
        return context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &error)
    }

    func biometricDisplayName(isEn: Bool) -> String {
        let context = LAContext()
        _ = context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil)
        switch context.biometryType {
        case .faceID:
            return isEn ? "Face ID" : "面容 ID"
        case .touchID:
            return isEn ? "Touch ID" : "触控 ID"
        default:
            return isEn ? "Biometrics" : "生物识别"
        }
    }

    func saveMasterKeyForBiometric(_ masterPassword: String) {
        clearBiometricKey()
        guard let data = masterPassword.data(using: .utf8) else { return }
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: keychainAccount,
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleWhenUnlockedThisDeviceOnly
        ]
        let status = SecItemAdd(query as CFDictionary, nil)
        if status == errSecSuccess {
            renewSlidingExpiry()
        }
    }

    func getBiometricExpiresAt() -> Date? {
        let ts = defaults.double(forKey: "biometric_expires_at")
        guard ts > 0 else { return nil }
        let exp = Date(timeIntervalSince1970: ts)
        if exp <= Date() {
            clearBiometricKey()
            return nil
        }
        return exp
    }

    func hasValidBiometricKey() -> Bool {
        guard getBiometricExpiresAt() != nil else { return false }
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: keychainAccount,
            kSecReturnAttributes as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var item: CFTypeRef?
        return SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess
    }

    func readMasterKeyForBiometric() -> String? {
        guard getBiometricExpiresAt() != nil else {
            clearBiometricKey()
            return nil
        }
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: keychainAccount,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data,
              let key = String(data: data, encoding: .utf8) else {
            return nil
        }
        renewSlidingExpiry()
        return key
    }

    func clearBiometricKey() {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: keychainService,
            kSecAttrAccount as String: keychainAccount
        ]
        SecItemDelete(query as CFDictionary)
        defaults.removeObject(forKey: "biometric_expires_at")
    }

    private func renewSlidingExpiry() {
        let exp = Date().addingTimeInterval(TimeInterval(biometricTtlMinutes * 60))
        defaults.set(exp.timeIntervalSince1970, forKey: "biometric_expires_at")
    }

    func authenticateBiometric(reason: String, completion: @escaping (Bool, String?) -> Void) {
        let context = LAContext()
        context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: reason) { success, error in
            DispatchQueue.main.async {
                completion(success, error?.localizedDescription)
            }
        }
    }

    // MARK: - Clipboard Protection (Local-Only + 30s Auto-Expiration)

    func copySensitiveSecret(_ secret: String) {
        lastCopiedSecret = secret
        let expireDate = Date().addingTimeInterval(30)
        UIPasteboard.general.setItems(
            [[UIPasteboard.typeAutomatic: secret]],
            options: [
                .localOnly: true,
                .expirationDate: expireDate
            ]
        )
    }

    func copyPlainText(_ text: String) {
        UIPasteboard.general.string = text
    }

    func clearSensitiveClipboardIfMatches() {
        guard let last = lastCopiedSecret else { return }
        if UIPasteboard.general.string == last {
            UIPasteboard.general.items = []
        }
        lastCopiedSecret = nil
    }
}
