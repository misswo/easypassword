package com.easypassword.vault

import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.compose.runtime.*
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import androidx.lifecycle.lifecycleScope
import com.easypassword.vault.data.*
import com.easypassword.vault.security.VaultSecurityManager
import com.easypassword.vault.ui.AppLanguage
import com.easypassword.vault.ui.UnlockScreen
import com.easypassword.vault.ui.VaultHomeScreen
import com.easypassword.vault.ui.stringsFor
import com.easypassword.vault.ui.theme.EasyPasswordTheme
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

class MainActivity : FragmentActivity() {

    private lateinit var dbManager: VaultDatabaseManager
    private lateinit var security: VaultSecurityManager

    private var isInitialized by mutableStateOf(false)
    private var isUnlocked by mutableStateOf(false)
    private var currentTheme by mutableStateOf(VaultThemeId.PORCELAIN)
    private var currentLanguage by mutableStateOf(AppLanguage.ZH)
    private var screenProtection by mutableStateOf(true)
    private var canUseBiometric by mutableStateOf(false)
    private var biometricExpiresAt by mutableStateOf<Long?>(null)
    private var biometricTtlMinutes by mutableIntStateOf(120)
    private var unlockError by mutableStateOf<String?>(null)

    private var groups by mutableStateOf<List<GroupRecord>>(emptyList())
    private var entries by mutableStateOf<List<EntrySummary>>(emptyList())
    private var selectedGroupId by mutableStateOf<Long?>(null)
    private var mfaOnly by mutableStateOf(false)
    private var mfaCount by mutableIntStateOf(0)
    private var searchQuery by mutableStateOf("")

    private var clipboardCountdown by mutableIntStateOf(0)
    private var clipboardLabel by mutableStateOf("")
    private var snackbarMessage by mutableStateOf<String?>(null)

    private var clipJob: Job? = null
    private var snackJob: Job? = null

    private val importDbLauncher =
        registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
            if (uri == null) return@registerForActivityResult
            try {
                lockVault()
                dbManager.importVaultFile(uri)
                security.clearBiometricKey()
                refreshLockState()
                unlockError = null
                showNotice(stringsFor(currentLanguage).noticeImportedDb)
            } catch (e: Exception) {
                unlockError = e.message ?: "Import .db failed"
            }
        }

    private val exportDbLauncher =
        registerForActivityResult(ActivityResultContracts.CreateDocument("application/octet-stream")) { uri ->
            if (uri == null) return@registerForActivityResult
            try {
                dbManager.exportVaultFile(uri)
                showNotice(stringsFor(currentLanguage).noticeExportedDb)
            } catch (e: Exception) {
                showNotice("Error: ${e.message}")
            }
        }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        dbManager = VaultDatabaseManager(applicationContext)
        security = VaultSecurityManager(applicationContext)

        currentTheme = security.theme
        currentLanguage = security.language
        screenProtection = security.screenProtection
        biometricTtlMinutes = security.biometricTtlMinutes
        applyScreenProtection(screenProtection)
        refreshLockState()

        setContent {
            EasyPasswordTheme(themeId = currentTheme, language = currentLanguage) {
                if (!isUnlocked) {
                    UnlockScreen(
                        isInitialized = isInitialized,
                        canUseBiometric = canUseBiometric,
                        biometricExpiresAt = biometricExpiresAt,
                        biometricTtlMinutes = biometricTtlMinutes,
                        currentTheme = currentTheme,
                        currentLanguage = currentLanguage,
                        errorMessage = unlockError,
                        onChangeTheme = {
                            currentTheme = it
                            security.theme = it
                        },
                        onChangeLanguage = {
                            currentLanguage = it
                            security.language = it
                        },
                        onUnlock = { pass, enableBio -> handleManualUnlock(pass, enableBio) },
                        onCreateVault = { pass, enableBio -> handleCreateVault(pass, enableBio) },
                        onBiometricUnlockClick = { launchBiometricPrompt() },
                        onImportDbClick = { importDbLauncher.launch(arrayOf("*/*")) }
                    )
                } else {
                    VaultHomeScreen(
                        groups = groups,
                        entries = entries,
                        selectedGroupId = selectedGroupId,
                        mfaOnly = mfaOnly,
                        mfaCount = mfaCount,
                        searchQuery = searchQuery,
                        currentTheme = currentTheme,
                        currentLanguage = currentLanguage,
                        screenProtection = screenProtection,
                        biometricTtlMinutes = biometricTtlMinutes,
                        clipboardCountdownSeconds = clipboardCountdown,
                        clipboardLabel = clipboardLabel,
                        snackbarMessage = snackbarMessage,
                        onSelectGroup = { gid ->
                            mfaOnly = false
                            selectedGroupId = gid
                            reloadEntries()
                        },
                        onSelectMfaOnly = {
                            mfaOnly = true
                            selectedGroupId = null
                            reloadEntries()
                        },
                        onSearchChange = { q ->
                            searchQuery = q
                            reloadEntries()
                        },
                        onCopyPassword = { entry -> copyEntryPassword(entry) },
                        onCopyTotp = { entry -> copyEntryTotp(entry) },
                        onGetTotpCode = { id -> dbManager.getEntryTotpCode(id) },
                        onCopyPlain = { label, text ->
                            security.copyPlainText(label, text)
                            showNotice(stringsFor(currentLanguage).noticeCopied(label))
                        },
                        onClearClipboardNow = { clearSensitiveClipboardNow() },
                        onRevealPassword = { id -> dbManager.getEntrySecret(id)?.second },
                        onSaveEntry = { input ->
                            try {
                                dbManager.saveEntry(input)
                                reloadAllData()
                                showNotice(stringsFor(currentLanguage).noticeSaved(input.title))
                            } catch (e: Exception) {
                                showNotice("Error: ${e.message}")
                            }
                        },
                        onDeleteEntry = { entry ->
                            dbManager.deleteEntry(entry.id)
                            reloadAllData()
                            showNotice(stringsFor(currentLanguage).noticeDeleted(entry.title))
                        },
                        onChangeTheme = {
                            currentTheme = it
                            security.theme = it
                        },
                        onChangeLanguage = {
                            currentLanguage = it
                            security.language = it
                        },
                        onToggleScreenProtection = { enabled ->
                            screenProtection = enabled
                            security.screenProtection = enabled
                            applyScreenProtection(enabled)
                        },
                        onChangeBiometricTtl = { min ->
                            biometricTtlMinutes = min
                            security.biometricTtlMinutes = min
                            refreshLockState()
                        },
                        onClearBiometricCache = {
                            security.clearBiometricKey()
                            refreshLockState()
                            showNotice(stringsFor(currentLanguage).noticeClearedBio)
                        },
                        onImportDb = { importDbLauncher.launch(arrayOf("*/*")) },
                        onExportDb = { exportDbLauncher.launch("vault.db") },
                        onLock = { lockVault() }
                    )
                }
            }
        }
    }

    override fun onDestroy() {
        clearSensitiveClipboardNow()
        dbManager.close()
        super.onDestroy()
    }

    private fun isRunningOnEmulator(): Boolean {
        return Build.FINGERPRINT.startsWith("generic") ||
            Build.FINGERPRINT.startsWith("unknown") ||
            Build.MODEL.contains("google_sdk", ignoreCase = true) ||
            Build.MODEL.contains("Emulator", ignoreCase = true) ||
            Build.MODEL.contains("Android SDK built for", ignoreCase = true) ||
            Build.PRODUCT.contains("sdk", ignoreCase = true) ||
            Build.HARDWARE.contains("goldfish", ignoreCase = true) ||
            Build.HARDWARE.contains("ranchu", ignoreCase = true)
    }

    private fun applyScreenProtection(enabled: Boolean) {
        if (enabled && !isRunningOnEmulator()) {
            window.setFlags(
                WindowManager.LayoutParams.FLAG_SECURE,
                WindowManager.LayoutParams.FLAG_SECURE
            )
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
        }
    }

    private fun isDeviceBiometricReady(): Boolean {
        val bm = BiometricManager.from(this)
        return bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG) ==
            BiometricManager.BIOMETRIC_SUCCESS
    }

    private fun refreshLockState() {
        isInitialized = dbManager.isVaultInitialized()
        isUnlocked = dbManager.isUnlocked()
        canUseBiometric = security.hasValidBiometricKey() && isDeviceBiometricReady()
        biometricExpiresAt = security.getBiometricExpiresAt()
    }

    private fun handleManualUnlock(password: String, enableBiometric: Boolean) {
        try {
            dbManager.openVault(password)
            if (enableBiometric && isDeviceBiometricReady()) {
                security.saveMasterKeyForBiometric(password)
            } else if (!enableBiometric) {
                security.clearBiometricKey()
            }
            unlockError = null
            refreshLockState()
            reloadAllData()
        } catch (e: Exception) {
            unlockError = e.message ?: "主密码错误"
        }
    }

    private fun handleCreateVault(password: String, enableBiometric: Boolean) {
        try {
            dbManager.createVault(password)
            if (enableBiometric && isDeviceBiometricReady()) {
                security.saveMasterKeyForBiometric(password)
            }
            unlockError = null
            refreshLockState()
            reloadAllData()
        } catch (e: Exception) {
            unlockError = e.message ?: "创建金库失败"
        }
    }

    private fun launchBiometricPrompt() {
        val executor = ContextCompat.getMainExecutor(this)
        val prompt = BiometricPrompt(
            this,
            executor,
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
                    val savedKey = security.readMasterKeyForBiometric()
                    if (savedKey == null) {
                        refreshLockState()
                        unlockError = "指纹快捷解锁已过期，请重新输入主密码"
                        return
                    }
                    try {
                        dbManager.openVault(savedKey)
                        unlockError = null
                        refreshLockState()
                        reloadAllData()
                    } catch (e: Exception) {
                        security.clearBiometricKey()
                        refreshLockState()
                        unlockError = "缓存凭据已失效，请重新输入主密码"
                    }
                }
            }
        )
        val isEn = currentLanguage == AppLanguage.EN
        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle(if (isEn) "Unlock EasyPassword with Biometrics" else "验证指纹以解锁 EasyPassword")
            .setSubtitle(if (isEn) "Unlocks and extends your local session" else "解锁后将自动续期本机免密有效期")
            .setNegativeButtonText(if (isEn) "Use Master Password" else "改用主密码")
            .build()
        prompt.authenticate(info)
    }

    private fun lockVault() {
        dbManager.close()
        clearSensitiveClipboardNow()
        groups = emptyList()
        entries = emptyList()
        selectedGroupId = null
        searchQuery = ""
        refreshLockState()
    }

    private fun reloadAllData() {
        groups = dbManager.listGroups()
        mfaCount = dbManager.searchEntries(null, "").count { it.hasTotp }
        reloadEntries()
    }

    private fun reloadEntries() {
        val raw = dbManager.searchEntries(if (mfaOnly) null else selectedGroupId, searchQuery)
        entries = if (mfaOnly) raw.filter { it.hasTotp } else raw
    }

    private fun copyEntryTotp(entry: EntrySummary) {
        val live = dbManager.getEntryTotpCode(entry.id)
        if (live == null) {
            showNotice(stringsFor(currentLanguage).noticeNoMfa)
            return
        }
        security.copySensitiveSecret("${entry.title} · MFA", live.code)
        clipboardLabel = "${entry.title} · MFA"
        clipboardCountdown = 30
        clipJob?.cancel()
        clipJob = lifecycleScope.launch {
            while (clipboardCountdown > 0) {
                delay(1000L)
                clipboardCountdown -= 1
            }
            security.clearSensitiveClipboardIfMatches()
            clipboardLabel = ""
        }
    }

    private fun copyEntryPassword(entry: EntrySummary) {
        val secretPair = dbManager.getEntrySecret(entry.id)
        if (secretPair == null || secretPair.second.isEmpty()) {
            showNotice(stringsFor(currentLanguage).noticeNoPassword)
            return
        }
        security.copySensitiveSecret(secretPair.first, secretPair.second)
        clipboardLabel = secretPair.first
        clipboardCountdown = 30
        clipJob?.cancel()
        clipJob = lifecycleScope.launch {
            while (clipboardCountdown > 0) {
                delay(1000L)
                clipboardCountdown -= 1
            }
            security.clearSensitiveClipboardIfMatches()
            clipboardLabel = ""
        }
    }

    private fun clearSensitiveClipboardNow() {
        clipJob?.cancel()
        clipJob = null
        clipboardCountdown = 0
        clipboardLabel = ""
        security.clearSensitiveClipboardIfMatches()
    }

    private fun showNotice(msg: String) {
        snackbarMessage = msg
        snackJob?.cancel()
        snackJob = lifecycleScope.launch {
            delay(2200L)
            snackbarMessage = null
        }
    }
}
