package com.easypassword.vault.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import com.easypassword.vault.data.VaultThemeId
import com.easypassword.vault.ui.AppLanguage
import com.easypassword.vault.ui.LocalAppStrings
import com.easypassword.vault.ui.stringsFor

data class VaultPalette(
    val isDark: Boolean,
    val background: Color,
    val surface: Color,
    val card: Color,
    val fieldBg: Color,
    val border: Color,
    val textPrimary: Color,
    val textSecondary: Color,
    val textMuted: Color,
    val accent: Color,
    val accentSoft: Color,
    val onAccent: Color,
    val danger: Color
)

private val CyberPalette = VaultPalette(
    isDark = true,
    background = Color(0xFF070914),
    surface = Color(0xFF0D1122),
    card = Color(0xFF13182E),
    fieldBg = Color(0xFF171E38),
    border = Color(0x288B5CF6),
    textPrimary = Color(0xFFF3F6FF),
    textSecondary = Color(0xFFA8B3CF),
    textMuted = Color(0xFF6C7897),
    accent = Color(0xFF8B5CF6),
    accentSoft = Color(0x2E8B5CF6),
    onAccent = Color(0xFFFFFFFF),
    danger = Color(0xFFF87171)
)

private val PorcelainPalette = VaultPalette(
    isDark = false,
    background = Color(0xFFF5F6F8),
    surface = Color(0xFFFFFFFF),
    card = Color(0xFFFFFFFF),
    fieldBg = Color(0xFFF8FAFC),
    border = Color(0x180F172A),
    textPrimary = Color(0xFF0F172A),
    textSecondary = Color(0xFF475569),
    textMuted = Color(0xFF94A3B8),
    accent = Color(0xFF4F46E5),
    accentSoft = Color(0x1A4F46E5),
    onAccent = Color(0xFFFFFFFF),
    danger = Color(0xFFDC2626)
)

private val ObsidianPalette = VaultPalette(
    isDark = true,
    background = Color(0xFF0C0E13),
    surface = Color(0xFF11151D),
    card = Color(0xFF151A24),
    fieldBg = Color(0xFF191F2B),
    border = Color(0x18FFFFFF),
    textPrimary = Color(0xFFF1F5F9),
    textSecondary = Color(0xFF94A3B8),
    textMuted = Color(0xFF64748B),
    accent = Color(0xFF34D399),
    accentSoft = Color(0x2434D399),
    onAccent = Color(0xFF042318),
    danger = Color(0xFFF87171)
)

private val EmeraldPalette = VaultPalette(
    isDark = true,
    background = Color(0xFF091210),
    surface = Color(0xFF0E1C19),
    card = Color(0xFF12231F),
    fieldBg = Color(0xFF162B26),
    border = Color(0x22D4B483),
    textPrimary = Color(0xFFF3F7F5),
    textSecondary = Color(0xFF9CB3AB),
    textMuted = Color(0xFF627A72),
    accent = Color(0xFFD4B483),
    accentSoft = Color(0x26D4B483),
    onAccent = Color(0xFF16130D),
    danger = Color(0xFFF87171)
)

val LocalVaultPalette = staticCompositionLocalOf { CyberPalette }

fun paletteFor(themeId: VaultThemeId): VaultPalette = when (themeId) {
    VaultThemeId.CYBER -> CyberPalette
    VaultThemeId.PORCELAIN -> PorcelainPalette
    VaultThemeId.OBSIDIAN -> ObsidianPalette
    VaultThemeId.EMERALD -> EmeraldPalette
}

@Composable
fun EasyPasswordTheme(
    themeId: VaultThemeId,
    language: AppLanguage = AppLanguage.ZH,
    content: @Composable () -> Unit
) {
    val palette = paletteFor(themeId)
    val strings = stringsFor(language)
    val colorScheme = if (palette.isDark) {
        darkColorScheme(
            primary = palette.accent,
            onPrimary = palette.onAccent,
            background = palette.background,
            surface = palette.surface,
            onBackground = palette.textPrimary,
            onSurface = palette.textPrimary,
            error = palette.danger
        )
    } else {
        lightColorScheme(
            primary = palette.accent,
            onPrimary = palette.onAccent,
            background = palette.background,
            surface = palette.surface,
            onBackground = palette.textPrimary,
            onSurface = palette.textPrimary,
            error = palette.danger
        )
    }

    CompositionLocalProvider(
        LocalVaultPalette provides palette,
        LocalAppStrings provides strings
    ) {
        MaterialTheme(
            colorScheme = colorScheme,
            content = content
        )
    }
}
