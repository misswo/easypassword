import SwiftUI

struct SettingsSheet: View {
    @ObservedObject var vm: VaultViewModel
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        let p = vm.palette
        let s = vm.strings

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    // Language selector
                    VStack(alignment: .leading, spacing: 8) {
                        Text(s.languageTitle)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(p.textPrimary)
                        HStack(spacing: 10) {
                            SelectableGridPill(label: "简体中文", selected: vm.currentLanguage == .zh, palette: p) {
                                vm.setLanguage(.zh)
                            }
                            SelectableGridPill(label: "English", selected: vm.currentLanguage == .en, palette: p) {
                                vm.setLanguage(.en)
                            }
                        }
                    }

                    // 2x2 Theme selector grid
                    VStack(alignment: .leading, spacing: 8) {
                        Text(s.themeTitle)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(p.textPrimary)
                        LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible(), spacing: 10)], spacing: 10) {
                            ForEach(VaultThemeId.allCases) { theme in
                                SelectableGridPill(
                                    label: s.themeLabels[theme] ?? theme.defaultLabel,
                                    selected: theme == vm.currentTheme,
                                    palette: p
                                ) {
                                    vm.setTheme(theme)
                                }
                            }
                        }
                    }

                    // Privacy Shield toggle
                    Toggle(isOn: Binding(
                        get: { vm.privacyBlurEnabled },
                        set: { vm.setPrivacyBlur($0) }
                    )) {
                        Text(s.privacyBlur)
                            .font(.system(size: 14))
                            .foregroundStyle(p.textPrimary)
                    }
                    .tint(p.accent)

                    // Face ID / Touch ID sliding TTL
                    VStack(alignment: .leading, spacing: 8) {
                        Text(s.biometricTtlTitle)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(p.textPrimary)
                        ScrollView(.horizontal, showsIndicators: false) {
                            HStack(spacing: 8) {
                                ForEach(s.ttlLabels, id: \.0) { (min, label) in
                                    CategoryPillButton(
                                        label: label,
                                        selected: vm.biometricTtlMinutes == min,
                                        palette: p
                                    ) {
                                        vm.setBiometricTtl(min)
                                    }
                                }
                            }
                        }
                    }

                    Button(action: { vm.clearBiometricCache() }) {
                        Text(s.clearBiometricCache)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(p.danger)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 11)
                            .background(p.fieldBg)
                            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(p.danger.opacity(0.45), lineWidth: 1))
                    }

                    Divider().overlay(p.border)

                    // Single-file vault.db exchange
                    VStack(alignment: .leading, spacing: 10) {
                        Text(s.dbExchangeTitle)
                            .font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(p.textPrimary)

                        HStack(spacing: 10) {
                            Button(action: {
                                dismiss()
                                DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                                    vm.showFileImporter = true
                                }
                            }) {
                                Text(s.importDb)
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundStyle(p.textPrimary)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 11)
                                    .background(p.fieldBg)
                                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                                    .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(p.border, lineWidth: 1))
                            }

                            Button(action: {
                                dismiss()
                                DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                                    vm.prepareExportDb()
                                }
                            }) {
                                Text(s.exportDb)
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundStyle(p.onAccent)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 11)
                                    .background(p.accent)
                                    .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            }
                        }
                    }
                }
                .padding(20)
            }
            .background(p.surface.ignoresSafeArea())
            .navigationTitle(s.settingsTitle)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button(s.done) { dismiss() }
                        .fontWeight(.semibold)
                        .foregroundStyle(p.accent)
                }
            }
        }
    }
}

private struct SelectableGridPill: View {
    let label: String
    let selected: Bool
    let palette: VaultPalette
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(label)
                .font(.system(size: 13, weight: selected ? .semibold : .medium))
                .foregroundStyle(selected ? palette.accent : palette.textSecondary)
                .lineLimit(1)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 10)
                .background(selected ? palette.accentSoft : palette.fieldBg)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                .overlay(
                    RoundedRectangle(cornerRadius: 12, style: .continuous)
                        .stroke(selected ? palette.accent : palette.border, lineWidth: 1)
                )
        }
    }
}
