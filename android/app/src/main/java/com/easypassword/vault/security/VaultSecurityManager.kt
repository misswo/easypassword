package com.easypassword.vault.security

import android.content.ClipData
import android.content.ClipDescription
import android.content.ClipboardManager
import android.content.Context
import android.os.Build
import android.os.PersistableBundle
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import com.easypassword.vault.data.VaultThemeId
import com.easypassword.vault.ui.AppLanguage
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Handles Android Keystore AES-256-GCM credential caching (for optional biometric unlock
 * with sliding expiration), theme/security preferences, and Android 13+ sensitive clipboard copy.
 */
class VaultSecurityManager(private val context: Context) {

    companion object {
        private const val PREFS_NAME = "easypassword_prefs"
        private const val KEY_THEME = "theme"
        private const val KEY_LANGUAGE = "language"
        private const val KEY_THEME_MIGRATED_CYBER = "theme_migrated_cyber"
        private const val KEY_SCREEN_PROTECT = "screen_protect"
        private const val KEY_BIOMETRIC_ENABLED = "biometric_enabled"
        private const val KEY_BIOMETRIC_TTL_MIN = "biometric_ttl_min"
        private const val KEY_BIOMETRIC_EXPIRES_AT = "biometric_expires_at"
        private const val KEY_ENC_MASTER = "enc_master_b64"
        private const val KEY_ENC_IV = "enc_iv_b64"
        private const val KEYSTORE_ALIAS = "easypassword_bio_wrap_key"
    }

    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private var lastCopiedSecret: String? = null

    var theme: VaultThemeId
        get() {
            if (!prefs.getBoolean(KEY_THEME_MIGRATED_CYBER, false)) {
                prefs.edit()
                    .putString(KEY_THEME, VaultThemeId.CYBER.key)
                    .putBoolean(KEY_THEME_MIGRATED_CYBER, true)
                    .apply()
                return VaultThemeId.CYBER
            }
            return VaultThemeId.fromKey(prefs.getString(KEY_THEME, VaultThemeId.CYBER.key))
        }
        set(value) = prefs.edit()
            .putString(KEY_THEME, value.key)
            .putBoolean(KEY_THEME_MIGRATED_CYBER, true)
            .apply()

    var language: AppLanguage
        get() = AppLanguage.fromCode(prefs.getString(KEY_LANGUAGE, AppLanguage.ZH.code))
        set(value) = prefs.edit().putString(KEY_LANGUAGE, value.code).apply()

    var screenProtection: Boolean
        get() = prefs.getBoolean(KEY_SCREEN_PROTECT, true)
        set(value) = prefs.edit().putBoolean(KEY_SCREEN_PROTECT, value).apply()

    var biometricTtlMinutes: Int
        get() = prefs.getInt(KEY_BIOMETRIC_TTL_MIN, 120)
        set(value) {
            val safe = value.coerceIn(30, 1440)
            prefs.edit().putInt(KEY_BIOMETRIC_TTL_MIN, safe).apply()
            if (hasValidBiometricKey()) {
                renewBiometricExpiry()
            }
        }

    fun getBiometricExpiresAt(): Long? {
        if (!hasValidBiometricKey()) return null
        return prefs.getLong(KEY_BIOMETRIC_EXPIRES_AT, 0L).takeIf { it > 0L }
    }

    fun hasValidBiometricKey(): Boolean {
        val enabled = prefs.getBoolean(KEY_BIOMETRIC_ENABLED, false)
        val enc = prefs.getString(KEY_ENC_MASTER, null)
        val iv = prefs.getString(KEY_ENC_IV, null)
        val expiresAt = prefs.getLong(KEY_BIOMETRIC_EXPIRES_AT, 0L)
        if (!enabled || enc.isNullOrEmpty() || iv.isNullOrEmpty()) return false
        if (expiresAt <= System.currentTimeMillis()) {
            clearBiometricKey()
            return false
        }
        return true
    }

    fun saveMasterKeyForBiometric(masterPassword: String) {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, getOrCreateSecretKey())
        val encrypted = cipher.doFinal(masterPassword.toByteArray(Charsets.UTF_8))
        val expiresAt = System.currentTimeMillis() + biometricTtlMinutes * 60_000L
        prefs.edit()
            .putBoolean(KEY_BIOMETRIC_ENABLED, true)
            .putString(KEY_ENC_MASTER, Base64.encodeToString(encrypted, Base64.NO_WRAP))
            .putString(KEY_ENC_IV, Base64.encodeToString(cipher.iv, Base64.NO_WRAP))
            .putLong(KEY_BIOMETRIC_EXPIRES_AT, expiresAt)
            .apply()
    }

    fun readMasterKeyForBiometric(): String? {
        if (!hasValidBiometricKey()) return null
        return try {
            val enc = Base64.decode(prefs.getString(KEY_ENC_MASTER, ""), Base64.NO_WRAP)
            val iv = Base64.decode(prefs.getString(KEY_ENC_IV, ""), Base64.NO_WRAP)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            cipher.init(Cipher.DECRYPT_MODE, getOrCreateSecretKey(), GCMParameterSpec(128, iv))
            val plain = cipher.doFinal(enc).toString(Charsets.UTF_8)
            renewBiometricExpiry()
            plain
        } catch (_: Exception) {
            clearBiometricKey()
            null
        }
    }

    fun renewBiometricExpiry() {
        val expiresAt = System.currentTimeMillis() + biometricTtlMinutes * 60_000L
        prefs.edit().putLong(KEY_BIOMETRIC_EXPIRES_AT, expiresAt).apply()
    }

    fun clearBiometricKey() {
        prefs.edit()
            .putBoolean(KEY_BIOMETRIC_ENABLED, false)
            .remove(KEY_ENC_MASTER)
            .remove(KEY_ENC_IV)
            .remove(KEY_BIOMETRIC_EXPIRES_AT)
            .apply()
    }

    private fun getOrCreateSecretKey(): SecretKey {
        val ks = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (ks.getKey(KEYSTORE_ALIAS, null) as? SecretKey)?.let { return it }

        val keyGen = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        val spec = KeyGenParameterSpec.Builder(
            KEYSTORE_ALIAS,
            KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
        )
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .setKeySize(256)
            .build()
        keyGen.init(spec)
        return keyGen.generateKey()
    }

    // -------------------- Sensitive Clipboard --------------------

    fun copySensitiveSecret(label: String, secret: String) {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val clip = ClipData.newPlainText(label, secret).apply {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                description.extras = PersistableBundle().apply {
                    putBoolean(ClipDescription.EXTRA_IS_SENSITIVE, true)
                }
            }
        }
        cm.setPrimaryClip(clip)
        lastCopiedSecret = secret
    }

    fun copyPlainText(label: String, text: String) {
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        cm.setPrimaryClip(ClipData.newPlainText(label, text))
    }

    fun clearSensitiveClipboardIfMatches() {
        val secret = lastCopiedSecret ?: return
        lastCopiedSecret = null
        val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
        val current = cm.primaryClip?.getItemAt(0)?.text?.toString()
        if (current == secret) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                cm.clearPrimaryClip()
            } else {
                cm.setPrimaryClip(ClipData.newPlainText("", ""))
            }
        }
    }
}
