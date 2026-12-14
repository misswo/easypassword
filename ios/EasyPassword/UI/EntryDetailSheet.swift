import SwiftUI

struct EntryDetailSheet: View {
    let entry: EntrySummary
    @ObservedObject var vm: VaultViewModel
    let onEdit: () -> Void
    let onDelete: () -> Void

    @Environment(\.openURL) private var openURL
    @State private var revealedPassword: String? = nil
    @State private var revealSeconds = 0
    @State private var totpLive: TotpLiveCode? = nil
    @State private var confirmDelete = false

    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    var body: some View {
        let p = vm.palette
        let s = vm.strings

        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                // Header
                HStack(alignment: .top) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(AppStringsCatalog.localizeGroupName(entry.groupName, lang: s.lang))
                            .font(.system(size: 11, weight: .bold))
                            .foregroundStyle(p.accent)
                        Text(entry.title)
                            .font(.system(size: 20, weight: .bold))
                            .foregroundStyle(p.textPrimary)
                    }
                    Spacer()
                    HStack(spacing: 8) {
                        Button(s.edit, action: onEdit)
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(p.textPrimary)
                            .padding(.horizontal, 12)
                            .padding(.vertical, 7)
                            .background(p.fieldBg)
                            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous).stroke(p.border, lineWidth: 1))

                        if confirmDelete {
                            Button(s.confirmDelete, action: onDelete)
                                .font(.system(size: 12, weight: .bold))
                                .foregroundStyle(.white)
                                .padding(.horizontal, 12)
                                .padding(.vertical, 7)
                                .background(p.danger)
                                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                        } else {
                            Button(action: { confirmDelete = true }) {
                                Image(systemName: "trash")
                                    .foregroundStyle(p.textMuted)
                                    .padding(8)
                            }
                        }
                    }
                }

                if !entry.url.isEmpty {
                    DetailFieldBox(label: s.websiteUrl, value: entry.url, palette: p) {
                        HStack(spacing: 10) {
                            if let url = URL(string: entry.url.hasPrefix("http") ? entry.url : "https://\(entry.url)") {
                                Button(s.open) { openURL(url) }
                                    .font(.system(size: 12, weight: .semibold))
                                    .foregroundStyle(p.accent)
                            }
                            Button(s.copy) { vm.copyPlain(label: s.websiteUrl, text: entry.url) }
                                .font(.system(size: 12, weight: .semibold))
                                .foregroundStyle(p.accent)
                        }
                    }
                }

                if !entry.host.isEmpty {
                    let hostPort = entry.port.map { "\(entry.host):\($0)" } ?? entry.host
                    DetailFieldBox(label: s.hostPort, value: hostPort, palette: p) {
                        Button(s.copy) { vm.copyPlain(label: s.hostPort, text: hostPort) }
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(p.accent)
                    }
                }

                if !entry.username.isEmpty {
                    DetailFieldBox(label: s.username, value: entry.username, palette: p) {
                        Button(s.copy) { vm.copyPlain(label: s.username, text: entry.username) }
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(p.accent)
                    }
                }

                // Password Box with 8s temp reveal
                VStack(alignment: .leading, spacing: 8) {
                    HStack {
                        Text(s.password)
                            .font(.system(size: 11))
                            .foregroundStyle(p.textMuted)
                        Spacer()
                        if revealSeconds > 0 {
                            Text(s.autoHideIn(revealSeconds))
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(p.accent)
                        }
                    }
                    Text(
                        !entry.hasPassword
                            ? s.noPasswordSet
                            : (revealedPassword ?? "••••••••••••••••")
                    )
                    .font(.system(size: 15, design: .monospaced))
                    .foregroundStyle(p.textPrimary)
                    .textSelection(.enabled)

                    if entry.hasPassword {
                        HStack(spacing: 10) {
                            Button(action: {
                                if revealedPassword != nil {
                                    revealedPassword = nil
                                    revealSeconds = 0
                                } else {
                                    revealedPassword = vm.revealPassword(entryId: entry.id)
                                    if revealedPassword != nil { revealSeconds = 8 }
                                }
                            }) {
                                Text(revealedPassword != nil ? s.hide : s.reveal)
                                    .font(.system(size: 13, weight: .semibold))
                                    .foregroundStyle(p.textPrimary)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 10)
                                    .background(p.card)
                                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                                    .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous).stroke(p.border, lineWidth: 1))
                            }

                            Button(action: { vm.copyPassword(entry: entry) }) {
                                Text(s.copyPassword)
                                    .font(.system(size: 13, weight: .bold))
                                    .foregroundStyle(p.onAccent)
                                    .frame(maxWidth: .infinity)
                                    .padding(.vertical, 10)
                                    .background(p.accent)
                                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            }
                        }
                        .padding(.top, 4)
                    }
                }
                .padding(14)
                .background(p.fieldBg)
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(p.border, lineWidth: 1))

                // Embedded MFA / TOTP Box
                if entry.hasTotp, let live = totpLive {
                    let expiring = live.remainingSeconds <= 5
                    let formatted = live.code.count == 6
                        ? "\(live.code.prefix(3)) \(live.code.suffix(3))"
                        : live.code
                    HStack {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(s.mfaRefreshIn(live.remainingSeconds))
                                .font(.system(size: 11, weight: .semibold))
                                .foregroundStyle(expiring ? p.danger : p.accent)
                            Text(formatted)
                                .font(.system(size: 24, weight: .bold, design: .monospaced))
                                .foregroundStyle(expiring ? p.danger : p.textPrimary)
                        }
                        Spacer()
                        Button(action: { vm.copyTotp(entry: entry) }) {
                            Text(s.copy)
                                .font(.system(size: 12, weight: .bold))
                                .foregroundStyle(p.onAccent)
                                .padding(.horizontal, 14)
                                .padding(.vertical, 9)
                                .background(p.accent)
                                .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                        }
                    }
                    .padding(14)
                    .background(p.fieldBg)
                    .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(p.accent.opacity(0.55), lineWidth: 1))
                }

                if !entry.notes.isEmpty {
                    DetailFieldBox(label: s.notesLabel, value: entry.notes, palette: p) {
                        EmptyView()
                    }
                }
            }
            .padding(20)
        }
        .background(p.surface.ignoresSafeArea())
        .onAppear {
            if entry.hasTotp { totpLive = vm.getTotpCode(entryId: entry.id) }
        }
        .onReceive(timer) { _ in
            if entry.hasTotp {
                totpLive = vm.getTotpCode(entryId: entry.id)
            }
            if revealSeconds > 0 {
                revealSeconds -= 1
                if revealSeconds == 0 { revealedPassword = nil }
            }
        }
    }
}

private struct DetailFieldBox<Trailing: View>: View {
    let label: String
    let value: String
    let palette: VaultPalette
    @ViewBuilder let trailing: () -> Trailing

    var body: some View {
        HStack(alignment: .center) {
            VStack(alignment: .leading, spacing: 4) {
                Text(label)
                    .font(.system(size: 11))
                    .foregroundStyle(palette.textMuted)
                Text(value)
                    .font(.system(size: 13, design: .monospaced))
                    .foregroundStyle(palette.textPrimary)
                    .textSelection(.enabled)
            }
            Spacer()
            trailing()
        }
        .padding(14)
        .background(palette.fieldBg)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 14, style: .continuous).stroke(palette.border, lineWidth: 1))
    }
}
