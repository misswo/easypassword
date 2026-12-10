package com.easypassword.vault.security

import android.net.Uri
import org.json.JSONObject
import java.nio.ByteBuffer
import javax.crypto.Mac
import javax.crypto.spec.SecretKeySpec
import kotlin.math.pow

data class TotpConfig(
    val secret: String,
    val digits: Int = 6,
    val period: Int = 30,
    val algorithm: String = "SHA1"
)

data class TotpLiveCode(
    val code: String,
    val remainingSeconds: Int,
    val period: Int
)

object TotpGenerator {
    private const val BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"

    fun decodeBase32(input: String): ByteArray {
        val cleaned = input.uppercase().replace(Regex("[\\s\\-=]"), "")
        require(cleaned.isNotEmpty()) { "MFA 密钥不能为空" }
        var bits = 0
        var value = 0
        val out = ArrayList<Byte>(cleaned.length * 5 / 8)
        for (ch in cleaned) {
            val idx = BASE32.indexOf(ch)
            require(idx >= 0) { "MFA 密钥不是有效的 Base32 字符" }
            value = (value shl 5) or idx
            bits += 5
            if (bits >= 8) {
                out.add(((value ushr (bits - 8)) and 0xFF).toByte())
                bits -= 8
            }
        }
        require(out.isNotEmpty()) { "MFA 密钥长度过短" }
        return out.toByteArray()
    }

    fun parseInput(raw: String): TotpConfig {
        val trimmed = raw.trim()
        require(trimmed.isNotEmpty()) { "MFA 密钥不能为空" }
        if (trimmed.startsWith("otpauth://", ignoreCase = true)) {
            val uri = Uri.parse(trimmed)
            val secret = (uri.getQueryParameter("secret") ?: "").trim()
            require(secret.isNotEmpty()) { "otpauth 链接缺少 secret 参数" }
            decodeBase32(secret)
            val digits = if (uri.getQueryParameter("digits") == "8") 8 else 6
            val period = uri.getQueryParameter("period")?.toIntOrNull()?.coerceIn(15, 120) ?: 30
            val alg = when (uri.getQueryParameter("algorithm")?.uppercase()) {
                "SHA256" -> "SHA256"
                "SHA512" -> "SHA512"
                else -> "SHA1"
            }
            return TotpConfig(
                secret = secret.uppercase().replace(Regex("[\\s\\-=]"), ""),
                digits = digits,
                period = period,
                algorithm = alg
            )
        }
        decodeBase32(trimmed)
        return TotpConfig(secret = trimmed.uppercase().replace(Regex("[\\s\\-=]"), ""))
    }

    fun generate(config: TotpConfig, nowMs: Long = System.currentTimeMillis()): TotpLiveCode {
        val period = if (config.period > 0) config.period else 30
        val digits = if (config.digits == 8) 8 else 6
        val epochSec = nowMs / 1000L
        val counter = epochSec / period
        val remaining = (period - (epochSec % period)).toInt()

        val keyBytes = decodeBase32(config.secret)
        val counterBytes = ByteBuffer.allocate(8).putLong(counter).array()
        val hmacAlg = when (config.algorithm.uppercase()) {
            "SHA256" -> "HmacSHA256"
            "SHA512" -> "HmacSHA512"
            else -> "HmacSHA1"
        }
        val mac = Mac.getInstance(hmacAlg)
        mac.init(SecretKeySpec(keyBytes, hmacAlg))
        val hash = mac.doFinal(counterBytes)

        val offset = hash[hash.size - 1].toInt() and 0x0F
        val binary =
            ((hash[offset].toInt() and 0x7F) shl 24) or
                ((hash[offset + 1].toInt() and 0xFF) shl 16) or
                ((hash[offset + 2].toInt() and 0xFF) shl 8) or
                (hash[offset + 3].toInt() and 0xFF)

        val mod = 10.0.pow(digits.toDouble()).toInt()
        val code = (binary % mod).toString().padStart(digits, '0')
        return TotpLiveCode(code = code, remainingSeconds = remaining, period = period)
    }

    fun extractFromExtraJson(extraJson: String?): TotpConfig? {
        if (extraJson.isNullOrBlank() || extraJson == "{}") return null
        return try {
            val root = JSONObject(extraJson)
            val totp = root.optJSONObject("totp") ?: return null
            val secret = totp.optString("secret", "").trim()
            if (secret.isEmpty()) return null
            TotpConfig(
                secret = secret,
                digits = if (totp.optInt("digits", 6) == 8) 8 else 6,
                period = totp.optInt("period", 30).let { if (it > 0) it else 30 },
                algorithm = totp.optString("algorithm", "SHA1").uppercase()
            )
        } catch (_: Exception) {
            null
        }
    }

    fun mergeIntoExtraJson(existingExtraJson: String?, totpInput: String?, removeTotp: Boolean): String {
        val root = try {
            if (!existingExtraJson.isNullOrBlank()) JSONObject(existingExtraJson) else JSONObject()
        } catch (_: Exception) {
            JSONObject()
        }
        when {
            removeTotp -> root.remove("totp")
            !totpInput.isNullOrBlank() -> {
                val cfg = parseInput(totpInput)
                val totpObj = JSONObject().apply {
                    put("secret", cfg.secret)
                    put("digits", cfg.digits)
                    put("period", cfg.period)
                    put("algorithm", cfg.algorithm)
                }
                root.put("totp", totpObj)
            }
        }
        return root.toString()
    }
}
