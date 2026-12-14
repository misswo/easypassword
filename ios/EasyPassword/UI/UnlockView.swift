import SwiftUI

struct UnlockView: View {
    @ObservedObject var vm: VaultViewModel

    @State private var password = ""
    @State private var confirmPassword = ""
    @State private var showPassword = false
    @State private var enableBiometric = false
    @State private var localError: String? = nil

    var body: some View {
        let p = vm.palette
        let s = vm.strings

        ZStack {
            // Cyber Obsidian / Emerald ambient aurora background
            p.background.ignoresSafeArea()
            if p.auroraTop != .clear {
                RadialGradient(
                    colors: [p.auroraTop, .clear],
                    center: .topLeading,
                    startRadius: 20,
                    endRadius: 420
                )
                .ignoresSafeArea()
            }
            if p.auroraBottom != .clear {
                RadialGradient(
                    colors: [p.auroraBottom, .clear],
                    center: .bottomTrailing,
                    startRadius: 20,
                    endRadius: 420
                )
                .ignoresSafeArea()
            }

            ScrollView(showsIndicators: false) {
                VStack(spacing: 22) {
                    Spacer(minLength: 36)

                    // Language + Theme quick switcher pills
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            Button(action: { vm.toggleLanguage() }) {
                                Text(vm.currentLanguage == .zh ? "EN" : "中文")
                                    .font(.system(size: 12, weight: .bold))
                                    .foregroundStyle(p.accent)
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 6)
                                    .background(p.accentSoft)
                                    .clipShape(Capsule())
                                    .overlay(Capsule().stroke(p.accent, lineWidth: 1))
                            }
                            ForEach(VaultThemeId.allCases) { theme in
                                let active = theme == vm.currentTheme
                                Button(action: { vm.setTheme(theme) }) {
                                    Text(s.themeLabels[theme] ?? theme.defaultLabel)
                                        .font(.system(size: 12, weight: active ? .semibold : .regular))
                                        .foregroundStyle(active ? p.accent : p.textSecondary)
                                        .padding(.horizontal, 12)
                                        .padding(.vertical, 6)
                                        .background(active ? p.accentSoft : p.card)
                                        .clipShape(Capsule())
                                        .overlay(Capsule().stroke(active ? p.accent : p.border, lineWidth: 1))
                                }
                            }
                        }
                        .padding(.horizontal, 4)
                    }

                    // Main Glass Vault Card
                    VStack(spacing: 16) {
                        ZStack {
                            RoundedRectangle(cornerRadius: 18, style: .continuous)
                                .fill(p.accentSoft)
                                .frame(width: 58, height: 58)
                                .overlay(
                                    RoundedRectangle(cornerRadius: 18, style: .continuous)
                                        .stroke(p.accent.opacity(0.4), lineWidth: 1)
                                )
                            Image(systemName: "lock.shield.fill")
                                .font(.system(size: 26, weight: .semibold))
                                .foregroundStyle(p.accent)
                        }

                        VStack(spacing: 6) {
                            Text("EasyPassword")
                                .font(.system(size: 27, weight: .heavy))
                                .foregroundStyle(
                                    vm.currentTheme == .cyber
                                        ? AnyShapeStyle(LinearGradient(
                                            colors: [Color(hex: 0x38BDF8), Color(hex: 0x818CF8), Color(hex: 0xC084FC)],
                                            startPoint: .leading,
                                            endPoint: .trailing
                                        ))
                                        : AnyShapeStyle(p.textPrimary)
                                )
                            Text(vm.isInitialized ? s.unlockSubtitleInit : s.unlockSubtitleNew)
                                .font(.system(size: 12))
                                .foregroundStyle(p.textMuted)
                                .multilineTextAlignment(.center)
                        }

                        // Face ID / Touch ID quick unlock button
                        if vm.isInitialized && vm.canUseBiometric {
                            let remMin = max(1, Int(ceil((vm.biometricExpiresAt?.timeIntervalSinceNow ?? 0) / 60)))
                            let remStr = AppStringsCatalog.formatDuration(minutes: remMin, s: s)
                            Button(action: { vm.triggerBiometricUnlock() }) {
                                HStack(spacing: 12) {
                                    Image(systemName: "faceid")
                                        .font(.system(size: 20))
                                        .foregroundStyle(p.accent)
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(s.biometricUnlockBtn(vm.biometricName))
                                            .font(.system(size: 14, weight: .semibold))
                                            .foregroundStyle(p.textPrimary)
                                        Text(s.remainingRenew(remStr))
                                            .font(.system(size: 11))
                                            .foregroundStyle(p.textMuted)
                                    }
                                    Spacer()
                                }
                                .padding(.horizontal, 14)
                                .padding(.vertical, 12)
                                .background(p.accentSoft)
                                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                                .overlay(
                                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                                        .stroke(p.accent.opacity(0.6), lineWidth: 1)
                                )
                            }
                        }

                        // Master Password Field
                        HStack {
                            Group {
                                if showPassword {
                                    TextField(
                                        vm.isInitialized ? s.masterPasswordLabel : s.setMasterPasswordLabel,
                                        text: $password
                                    )
                                } else {
                                    SecureField(
                                        vm.isInitialized ? s.masterPasswordLabel : s.setMasterPasswordLabel,
                                        text: $password
                                    )
                                }
                            }
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .foregroundStyle(p.textPrimary)
                            .font(.system(size: 14))

                            Button(action: { showPassword.toggle() }) {
                                Image(systemName: showPassword ? "eye.slash" : "eye")
                                    .foregroundStyle(p.textMuted)
                            }
                        }
                        .padding(.horizontal, 14)
                        .frame(height: 48)
                        .background(p.fieldBg)
                        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        .overlay(
                            RoundedRectangle(cornerRadius: 14, style: .continuous)
                                .stroke(p.border, lineWidth: 1)
                        )

                        if !vm.isInitialized {
                            SecureField(s.confirmPasswordLabel, text: $confirmPassword)
                                .textInputAutocapitalization(.never)
                                .autocorrectionDisabled()
                                .foregroundStyle(p.textPrimary)
                                .font(.system(size: 14))
                                .padding(.horizontal, 14)
                                .frame(height: 48)
                                .background(p.fieldBg)
                                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                                .overlay(
                                    RoundedRectangle(cornerRadius: 14, style: .continuous)
                                        .stroke(p.border, lineWidth: 1)
                                )
                        }

                        // Sliding TTL Biometric Toggle
                        if vm.security.isDeviceBiometricReady() {
                            let ttlStr = AppStringsCatalog.formatDuration(minutes: vm.biometricTtlMinutes, s: s)
                            Toggle(isOn: $enableBiometric) {
                                Text(s.enableBiometricLabel(vm.biometricName, ttlStr))
                                    .font(.system(size: 12))
                                    .foregroundStyle(p.textSecondary)
                            }
                            .tint(p.accent)
                        }

                        if let err = localError ?? vm.unlockError {
                            Text(err)
                                .font(.system(size: 12))
                                .foregroundStyle(p.danger)
                                .frame(maxWidth: .infinity, alignment: .leading)
                        }

                        // Primary Submit Button
                        Button(action: handleSubmit) {
                            Text(vm.isInitialized ? s.unlockBtn : s.createVaultBtn)
                                .font(.system(size: 15, weight: .bold))
                                .foregroundStyle(p.onAccent)
                                .frame(maxWidth: .infinity)
                                .frame(height: 48)
                                .background(
                                    vm.currentTheme == .cyber
                                        ? AnyShapeStyle(LinearGradient(
                                            colors: [Color(hex: 0x6366F1), Color(hex: 0x8B5CF6)],
                                            startPoint: .leading,
                                            endPoint: .trailing
                                        ))
                                        : AnyShapeStyle(p.accent)
                                )
                                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                        }

                        Divider().overlay(p.border)

                        // Import vault.db from Files / iCloud / AirDrop
                        Button(action: { vm.showFileImporter = true }) {
                            HStack(spacing: 6) {
                                Image(systemName: "folder.badge.plus")
                                Text(vm.isInitialized ? s.importReplaceDb : s.importWindowsDb)
                            }
                            .font(.system(size: 13, weight: .medium))
                            .foregroundStyle(p.accent)
                        }
                    }
                    .padding(24)
                    .frame(maxWidth: 460)
                    .background(p.card.opacity(0.92))
                    .clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 24, style: .continuous)
                            .stroke(p.border, lineWidth: 1)
                    )

                    Spacer(minLength: 40)
                }
                .padding(.horizontal, 20)
            }
        }
    }

    private func handleSubmit() {
        let s = vm.strings
        localError = nil
        if vm.isInitialized {
            guard !password.isEmpty else {
                localError = s.errEnterPassword
                return
            }
            vm.unlock(password: password, enableBiometric: enableBiometric)
        } else {
            guard password.count >= 6 else {
                localError = s.errMinPassword
                return
            }
            guard password == confirmPassword else {
                localError = s.errPasswordMismatch
                return
            }
            vm.createVault(password: password, enableBiometric: enableBiometric)
        }
    }
}
