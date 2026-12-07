package com.easypassword.vault.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.easypassword.vault.data.VaultThemeId
import com.easypassword.vault.ui.theme.LocalVaultPalette
import kotlin.math.ceil
import kotlin.math.max

@Composable
fun UnlockScreen(
    isInitialized: Boolean,
    canUseBiometric: Boolean,
    biometricExpiresAt: Long?,
    biometricTtlMinutes: Int,
    currentTheme: VaultThemeId,
    errorMessage: String?,
    onChangeTheme: (VaultThemeId) -> Unit,
    onUnlock: (password: String, enableBiometric: Boolean) -> Unit,
    onCreateVault: (password: String, enableBiometric: Boolean) -> Unit,
    onBiometricUnlockClick: () -> Unit,
    onImportDbClick: () -> Unit
) {
    val palette = LocalVaultPalette.current
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }
    var showPassword by remember { mutableStateOf(false) }
    var enableBiometric by remember { mutableStateOf(false) }
    var localError by remember { mutableStateOf<String?>(null) }

    val displayError = localError ?: errorMessage

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.background)
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(horizontal = 24.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Theme quick switcher pills
            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.padding(bottom = 24.dp)
            ) {
                VaultThemeId.entries.forEach { t ->
                    val active = t == currentTheme
                    Surface(
                        onClick = { onChangeTheme(t) },
                        shape = RoundedCornerShape(999.dp),
                        color = if (active) palette.accentSoft else palette.card,
                        border = BorderStroke(
                            1.dp,
                            if (active) palette.accent else palette.border
                        )
                    ) {
                        Text(
                            text = t.label,
                            fontSize = 12.sp,
                            fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal,
                            color = if (active) palette.accent else palette.textSecondary,
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                        )
                    }
                }
            }

            // Main Vault Card
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(24.dp),
                color = palette.card,
                border = BorderStroke(1.dp, palette.border),
                shadowElevation = if (palette.isDark) 0.dp else 6.dp
            ) {
                Column(
                    modifier = Modifier.padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally
                ) {
                    Surface(
                        shape = RoundedCornerShape(18.dp),
                        color = palette.accentSoft,
                        modifier = Modifier.size(56.dp)
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(
                                imageVector = if (isInitialized) Icons.Outlined.Lock else Icons.Outlined.Shield,
                                contentDescription = null,
                                tint = palette.accent,
                                modifier = Modifier.size(28.dp)
                            )
                        }
                    }

                    Spacer(Modifier.height(16.dp))

                    Text(
                        text = "EasyPassword",
                        style = TextStyle(
                            brush = Brush.horizontalGradient(
                                colors = listOf(
                                    Color(0xFF38BDF8),
                                    Color(0xFF818CF8),
                                    Color(0xFFC084FC)
                                )
                            ),
                            fontSize = 26.sp,
                            fontWeight = FontWeight.Bold
                        )
                    )
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = if (isInitialized) {
                            "Android 安卓版 · 安全、便捷的本地密码管家"
                        } else {
                            "Android 安卓版 · 可直接导入 Windows 端 vault.db"
                        },
                        fontSize = 12.sp,
                        color = palette.textMuted
                    )

                    if (!displayError.isNullOrBlank()) {
                        Spacer(Modifier.height(14.dp))
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = palette.danger.copy(alpha = 0.12f),
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = displayError,
                                color = palette.danger,
                                fontSize = 12.sp,
                                modifier = Modifier.padding(horizontal = 14.dp, vertical = 10.dp)
                            )
                        }
                    }

                    if (isInitialized && canUseBiometric) {
                        Spacer(Modifier.height(18.dp))
                        Button(
                            onClick = onBiometricUnlockClick,
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(52.dp),
                            shape = RoundedCornerShape(14.dp),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = palette.accent,
                                contentColor = palette.onAccent
                            )
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Row(verticalAlignment = Alignment.CenterVertically) {
                                    Icon(
                                        Icons.Outlined.Fingerprint,
                                        contentDescription = null,
                                        modifier = Modifier.size(18.dp)
                                    )
                                    Spacer(Modifier.width(6.dp))
                                    Text("指纹一键解锁", fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
                                }
                                if (biometricExpiresAt != null) {
                                    val remMin = max(
                                        1,
                                        ceil((biometricExpiresAt - System.currentTimeMillis()) / 60_000.0).toInt()
                                    )
                                    val remText = if (remMin >= 60) {
                                        val h = remMin / 60
                                        val m = remMin % 60
                                        if (m > 0) "${h}小时${m}分" else "${h}小时"
                                    } else {
                                        "${remMin}分钟"
                                    }
                                    Text(
                                        text = "剩余 $remText · 解锁自动续期",
                                        fontSize = 10.sp
                                    )
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(18.dp))

                    OutlinedTextField(
                        value = password,
                        onValueChange = {
                            password = it
                            localError = null
                        },
                        label = { Text(if (isInitialized) "主密码" else "设置主密码（至少 6 位）") },
                        singleLine = true,
                        visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                        trailingIcon = {
                            IconButton(onClick = { showPassword = !showPassword }) {
                                Icon(
                                    imageVector = if (showPassword) Icons.Outlined.VisibilityOff else Icons.Outlined.Visibility,
                                    contentDescription = "切换显示密码"
                                )
                            }
                        },
                        shape = RoundedCornerShape(14.dp),
                        modifier = Modifier.fillMaxWidth()
                    )

                    if (!isInitialized) {
                        Spacer(Modifier.height(12.dp))
                        OutlinedTextField(
                            value = confirmPassword,
                            onValueChange = {
                                confirmPassword = it
                                localError = null
                            },
                            label = { Text("确认主密码") },
                            singleLine = true,
                            visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }

                    Spacer(Modifier.height(10.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        val ttlLabel = if (biometricTtlMinutes >= 60 && biometricTtlMinutes % 60 == 0) {
                            "${biometricTtlMinutes / 60} 小时"
                        } else {
                            "$biometricTtlMinutes 分钟"
                        }
                        Text(
                            text = "启用指纹快捷解锁（${ttlLabel}内自动续期）",
                            fontSize = 12.sp,
                            color = palette.textSecondary,
                            modifier = Modifier.weight(1f)
                        )
                        Switch(
                            checked = enableBiometric,
                            onCheckedChange = { enableBiometric = it }
                        )
                    }

                    Spacer(Modifier.height(14.dp))

                    Button(
                        onClick = {
                            if (isInitialized) {
                                if (password.isEmpty()) {
                                    localError = "请输入主密码"
                                } else {
                                    onUnlock(password, enableBiometric)
                                }
                            } else {
                                when {
                                    password.length < 6 -> localError = "主密码请至少输入 6 位字符"
                                    password != confirmPassword -> localError = "两次输入的主密码不一致"
                                    else -> onCreateVault(password, enableBiometric)
                                }
                            }
                        },
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                        shape = RoundedCornerShape(14.dp),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = palette.accent,
                            contentColor = palette.onAccent
                        )
                    ) {
                        Text(
                            text = if (isInitialized) "解锁金库" else "创建加密金库",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.SemiBold
                        )
                    }

                    Spacer(Modifier.height(14.dp))
                    HorizontalDivider(color = palette.border)
                    Spacer(Modifier.height(10.dp))

                    TextButton(onClick = onImportDbClick) {
                        Icon(
                            Icons.Outlined.FolderOpen,
                            contentDescription = null,
                            modifier = Modifier.size(16.dp),
                            tint = palette.accent
                        )
                        Spacer(Modifier.width(6.dp))
                        Text(
                            text = if (isInitialized) "从本地/网盘替换 vault.db" else "导入 Windows 端的 vault.db",
                            fontSize = 13.sp,
                            color = palette.accent,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }
            }
        }
    }
}
