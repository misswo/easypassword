import SwiftUI

struct VaultPalette {
    let isDark: Bool
    let background: Color
    let surface: Color
    let card: Color
    let fieldBg: Color
    let border: Color
    let textPrimary: Color
    let textSecondary: Color
    let textMuted: Color
    let accent: Color
    let accentSoft: Color
    let onAccent: Color
    let danger: Color
    let success: Color
    let auroraTop: Color
    let auroraBottom: Color
}

extension Color {
    init(hex: UInt32, alpha: Double = 1.0) {
        let r = Double((hex >> 16) & 0xFF) / 255.0
        let g = Double((hex >> 8) & 0xFF) / 255.0
        let b = Double(hex & 0xFF) / 255.0
        self.init(.sRGB, red: r, green: g, blue: b, opacity: alpha)
    }
}

enum VaultThemes {
    static let cyber = VaultPalette(
        isDark: true,
        background: Color(hex: 0x070913),
        surface: Color(hex: 0x0E1122),
        card: Color(hex: 0x13172B),
        fieldBg: Color(hex: 0x0B0F1E),
        border: Color(hex: 0x818CF8, alpha: 0.22),
        textPrimary: Color(hex: 0xF1F5F9),
        textSecondary: Color(hex: 0xCBD5E1),
        textMuted: Color(hex: 0x64748B),
        accent: Color(hex: 0x818CF8),
        accentSoft: Color(hex: 0x818CF8, alpha: 0.18),
        onAccent: .white,
        danger: Color(hex: 0xF87171),
        success: Color(hex: 0x34D399),
        auroraTop: Color(hex: 0x6366F1, alpha: 0.24),
        auroraBottom: Color(hex: 0x10B981, alpha: 0.14)
    )

    static let porcelain = VaultPalette(
        isDark: false,
        background: Color(hex: 0xF6F7F9),
        surface: Color(hex: 0xFFFFFF),
        card: Color(hex: 0xFFFFFF),
        fieldBg: Color(hex: 0xF1F5F9),
        border: Color(hex: 0xE2E8F0),
        textPrimary: Color(hex: 0x0F172A),
        textSecondary: Color(hex: 0x334155),
        textMuted: Color(hex: 0x64748B),
        accent: Color(hex: 0x2563EB),
        accentSoft: Color(hex: 0x2563EB, alpha: 0.12),
        onAccent: .white,
        danger: Color(hex: 0xDC2626),
        success: Color(hex: 0x059669),
        auroraTop: Color.clear,
        auroraBottom: Color.clear
    )

    static let obsidian = VaultPalette(
        isDark: true,
        background: Color(hex: 0x0E0F12),
        surface: Color(hex: 0x14161B),
        card: Color(hex: 0x1A1D24),
        fieldBg: Color(hex: 0x111318),
        border: Color(hex: 0x2D313C),
        textPrimary: Color(hex: 0xF3F4F6),
        textSecondary: Color(hex: 0xD1D5DB),
        textMuted: Color(hex: 0x6B7280),
        accent: Color(hex: 0x38BDF8),
        accentSoft: Color(hex: 0x38BDF8, alpha: 0.16),
        onAccent: Color(hex: 0x090D16),
        danger: Color(hex: 0xF87171),
        success: Color(hex: 0x34D399),
        auroraTop: Color.clear,
        auroraBottom: Color.clear
    )

    static let emerald = VaultPalette(
        isDark: true,
        background: Color(hex: 0x0A1210),
        surface: Color(hex: 0x0F1C18),
        card: Color(hex: 0x13241F),
        fieldBg: Color(hex: 0x0B1613),
        border: Color(hex: 0xD4AF37, alpha: 0.24),
        textPrimary: Color(hex: 0xF3F4F1),
        textSecondary: Color(hex: 0xCBD5CE),
        textMuted: Color(hex: 0x6B8278),
        accent: Color(hex: 0xD4AF37),
        accentSoft: Color(hex: 0xD4AF37, alpha: 0.16),
        onAccent: Color(hex: 0x0A1210),
        danger: Color(hex: 0xF87171),
        success: Color(hex: 0x34D399),
        auroraTop: Color(hex: 0x10B981, alpha: 0.14),
        auroraBottom: Color(hex: 0xD4AF37, alpha: 0.10)
    )

    static func palette(for id: VaultThemeId) -> VaultPalette {
        switch id {
        case .cyber: return cyber
        case .porcelain: return porcelain
        case .obsidian: return obsidian
        case .emerald: return emerald
        }
    }
}
