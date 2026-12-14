import SwiftUI

struct VaultHomeView: View {
    @ObservedObject var vm: VaultViewModel

    @State private var selectedEntry: EntrySummary? = nil
    @State private var editingEntry: EntrySummary? = nil
    @State private var showEditor = false
    @State private var showSettings = false

    private var totalCount: Int {
        vm.groups.reduce(0) { $0 + $1.entryCount }
    }

    var body: some View {
        let p = vm.palette
        let s = vm.strings

        ZStack(alignment: .bottomTrailing) {
            p.background.ignoresSafeArea()

            VStack(spacing: 0) {
                // Top Header + Search + Category Tabs
                VStack(spacing: 12) {
                    HStack {
                        HStack(spacing: 10) {
                            ZStack {
                                RoundedRectangle(cornerRadius: 10, style: .continuous)
                                    .fill(p.accentSoft)
                                    .frame(width: 34, height: 34)
                                Image(systemName: "lock.shield.fill")
                                    .font(.system(size: 16))
                                    .foregroundStyle(p.accent)
                            }
                            VStack(alignment: .leading, spacing: 1) {
                                Text("EasyPassword")
                                    .font(.system(size: 16, weight: .bold))
                                    .foregroundStyle(p.textPrimary)
                                Text(s.homeSubCount(totalCount))
                                    .font(.system(size: 11))
                                    .foregroundStyle(p.textMuted)
                            }
                        }

                        Spacer()

                        HStack(spacing: 10) {
                            Button(action: { vm.toggleLanguage() }) {
                                Text(vm.currentLanguage == .zh ? "EN" : "中文")
                                    .font(.system(size: 11, weight: .bold))
                                    .foregroundStyle(p.accent)
                                    .padding(.horizontal, 10)
                                    .padding(.vertical, 5)
                                    .background(p.accentSoft)
                                    .clipShape(Capsule())
                                    .overlay(Capsule().stroke(p.accent.opacity(0.6), lineWidth: 1))
                            }
                            Button(action: { showSettings = true }) {
                                Image(systemName: "gearshape")
                                    .font(.system(size: 18))
                                    .foregroundStyle(p.textSecondary)
                            }
                            Button(action: { vm.lockVault() }) {
                                Image(systemName: "lock.fill")
                                    .font(.system(size: 17))
                                    .foregroundStyle(p.textSecondary)
                            }
                        }
                    }

                    // Global Search Bar
                    HStack(spacing: 8) {
                        Image(systemName: "magnifyingglass")
                            .foregroundStyle(p.textMuted)
                        TextField(s.searchPlaceholder, text: $vm.searchQuery)
                            .font(.system(size: 13))
                            .foregroundStyle(p.textPrimary)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                        if !vm.searchQuery.isEmpty {
                            Button(action: { vm.searchQuery = "" }) {
                                Image(systemName: "xmark.circle.fill")
                                    .foregroundStyle(p.textMuted)
                            }
                        }
                    }
                    .padding(.horizontal, 12)
                    .frame(height: 42)
                    .background(p.fieldBg)
                    .clipShape(RoundedRectangle(cornerRadius: 13, style: .continuous))
                    .overlay(RoundedRectangle(cornerRadius: 13, style: .continuous).stroke(p.border, lineWidth: 1))

                    // Category Pills
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            CategoryPillButton(
                                label: s.allTab(totalCount),
                                selected: !vm.mfaOnly && vm.selectedGroupId == nil,
                                palette: p
                            ) {
                                vm.selectGroup(nil)
                            }

                            CategoryPillButton(
                                label: "MFA (\(vm.mfaCount))",
                                selected: vm.mfaOnly,
                                palette: p
                            ) {
                                vm.selectMfaOnly()
                            }

                            ForEach(vm.groups) { g in
                                CategoryPillButton(
                                    label: "\(AppStringsCatalog.localizeGroupName(g.name, lang: s.lang)) (\(g.entryCount))",
                                    selected: !vm.mfaOnly && vm.selectedGroupId == g.id,
                                    palette: p
                                ) {
                                    vm.selectGroup(g.id)
                                }
                            }
                        }
                    }
                }
                .padding(.horizontal, 16)
                .padding(.top, 10)
                .padding(.bottom, 12)
                .background(p.surface)
                .overlay(alignment: .bottom) {
                    Rectangle().fill(p.border).frame(height: 0.7)
                }

                // Entries or Empty State
                if vm.entries.isEmpty {
                    Spacer()
                    VStack(spacing: 6) {
                        Text(vm.searchQuery.isEmpty ? s.emptyVault : s.emptySearch)
                            .font(.system(size: 15, weight: .medium))
                            .foregroundStyle(p.textSecondary)
                        Text(s.emptyHint)
                            .font(.system(size: 12))
                            .foregroundStyle(p.textMuted)
                    }
                    .padding(.horizontal, 24)
                    Spacer()
                } else {
                    ScrollView {
                        LazyVStack(spacing: 10) {
                            ForEach(vm.entries) { entry in
                                if vm.mfaOnly && entry.hasTotp {
                                    MfaLiveCardView(
                                        entry: entry,
                                        vm: vm,
                                        onTap: { selectedEntry = entry }
                                    )
                                } else {
                                    EntryCardView(
                                        entry: entry,
                                        vm: vm,
                                        onTap: { selectedEntry = entry },
                                        onQuickCopy: { vm.copyPassword(entry: entry) }
                                    )
                                }
                            }
                        }
                        .padding(.horizontal, 16)
                        .padding(.top, 12)
                        .padding(.bottom, 110)
                        .frame(maxWidth: 820)
                        .frame(maxWidth: .infinity)
                    }
                }
            }

            // Floating Toast & 30s Clipboard Countdown Bar
            VStack(spacing: 8) {
                if let msg = vm.toastMessage {
                    Text(msg)
                        .font(.system(size: 12, weight: .medium))
                        .foregroundStyle(p.surface)
                        .padding(.horizontal, 16)
                        .padding(.vertical, 9)
                        .background(p.textPrimary)
                        .clipShape(Capsule())
                        .shadow(radius: 6)
                }

                if vm.clipboardCountdown > 0 {
                    HStack(spacing: 10) {
                        Text(s.copiedCountdown(vm.clipboardLabel, vm.clipboardCountdown))
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(p.surface)
                            .lineLimit(1)
                        Button(action: { vm.clearClipboardNow() }) {
                            Text(s.clearNow)
                                .font(.system(size: 12, weight: .bold))
                                .foregroundStyle(p.accent)
                        }
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                    .background(p.textPrimary)
                    .clipShape(Capsule())
                    .shadow(radius: 8)
                }
            }
            .frame(maxWidth: .infinity)
            .padding(.horizontal, 16)
            .padding(.bottom, 82)

            // Floating Action Button (+)
            Button(action: {
                editingEntry = nil
                showEditor = true
            }) {
                Image(systemName: "plus")
                    .font(.system(size: 22, weight: .bold))
                    .foregroundStyle(p.onAccent)
                    .frame(width: 56, height: 56)
                    .background(
                        vm.currentTheme == .cyber
                            ? AnyShapeStyle(LinearGradient(
                                colors: [Color(hex: 0x6366F1), Color(hex: 0x8B5CF6)],
                                startPoint: .topLeading,
                                endPoint: .bottomTrailing
                            ))
                            : AnyShapeStyle(p.accent)
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
                    .shadow(color: p.accent.opacity(0.45), radius: 12, y: 6)
            }
            .padding(.trailing, 20)
            .padding(.bottom, 20)
        }
        .sheet(item: $selectedEntry) { entry in
            EntryDetailSheet(
                entry: entry,
                vm: vm,
                onEdit: {
                    selectedEntry = nil
                    editingEntry = entry
                    showEditor = true
                },
                onDelete: {
                    selectedEntry = nil
                    vm.deleteEntry(entry)
                }
            )
            .presentationDetents([.medium, .large])
        }
        .sheet(isPresented: $showEditor) {
            EntryEditorSheet(
                vm: vm,
                defaultGroupId: vm.selectedGroupId ?? vm.groups.first?.id ?? 1,
                editing: editingEntry
            )
        }
        .sheet(isPresented: $showSettings) {
            SettingsSheet(vm: vm)
        }
    }
}

struct CategoryPillButton: View {
    let label: String
    let selected: Bool
    let palette: VaultPalette
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(label)
                .font(.system(size: 12, weight: selected ? .semibold : .medium))
                .foregroundStyle(selected ? palette.accent : palette.textSecondary)
                .lineLimit(1)
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(selected ? palette.accentSoft : palette.fieldBg)
                .clipShape(Capsule())
                .overlay(Capsule().stroke(selected ? palette.accent : palette.border, lineWidth: 1))
        }
    }
}

private struct EntryCardView: View {
    let entry: EntrySummary
    @ObservedObject var vm: VaultViewModel
    let onTap: () -> Void
    let onQuickCopy: () -> Void

    var body: some View {
        let p = vm.palette
        let s = vm.strings
        let subtitle: String = {
            if !entry.url.isEmpty {
                return entry.url
                    .replacingOccurrences(of: "https://", with: "")
                    .replacingOccurrences(of: "http://", with: "")
            }
            if !entry.host.isEmpty {
                return entry.port.map { "\(entry.host):\($0)" } ?? entry.host
            }
            return entry.username.isEmpty ? s.noExtraInfo : entry.username
        }()

        HStack(spacing: 10) {
            VStack(alignment: .leading, spacing: 5) {
                HStack(spacing: 6) {
                    Text(AppStringsCatalog.localizeGroupName(entry.groupName, lang: s.lang))
                        .font(.system(size: 10, weight: .bold))
                        .foregroundStyle(p.accent)
                        .padding(.horizontal, 6)
                        .padding(.vertical, 2)
                        .background(p.accentSoft)
                        .clipShape(RoundedRectangle(cornerRadius: 6, style: .continuous))

                    Text(entry.title)
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(p.textPrimary)
                        .lineLimit(1)

                    if entry.hasTotp {
                        Text("MFA")
                            .font(.system(size: 9, weight: .bold))
                            .foregroundStyle(p.success)
                            .padding(.horizontal, 5)
                            .padding(.vertical, 1)
                            .background(p.success.opacity(0.16))
                            .clipShape(RoundedRectangle(cornerRadius: 5, style: .continuous))
                    }
                }
                Text(subtitle)
                    .font(.system(size: 12, design: .monospaced))
                    .foregroundStyle(p.textMuted)
                    .lineLimit(1)
            }

            Spacer(minLength: 4)

            if entry.hasPassword {
                Button(action: onQuickCopy) {
                    HStack(spacing: 4) {
                        Image(systemName: "doc.on.doc")
                            .font(.system(size: 11))
                        Text(s.quickCopyPwd)
                            .font(.system(size: 12, weight: .semibold))
                    }
                    .foregroundStyle(p.accent)
                    .padding(.horizontal, 11)
                    .padding(.vertical, 7)
                    .background(p.accentSoft)
                    .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                }
                .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, 14)
        .padding(.vertical, 12)
        .background(p.card)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(p.border, lineWidth: 1))
        .contentShape(Rectangle())
        .onTapGesture(perform: onTap)
    }
}

private struct MfaLiveCardView: View {
    let entry: EntrySummary
    @ObservedObject var vm: VaultViewModel
    let onTap: () -> Void

    @State private var live: TotpLiveCode? = nil
    private let timer = Timer.publish(every: 1, on: .main, in: .common).autoconnect()

    var body: some View {
        let p = vm.palette
        let s = vm.strings
        let rem = live?.remainingSeconds ?? 30
        let period = max(live?.period ?? 30, 1)
        let expiring = rem <= 5
        let formattedCode: String = {
            guard let c = live?.code else { return "--- ---" }
            if c.count == 6 {
                return "\(c.prefix(3)) \(c.suffix(3))"
            }
            return c
        }()

        VStack(spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(entry.title)
                        .font(.system(size: 14, weight: .bold))
                        .foregroundStyle(p.textPrimary)
                    if !entry.username.isEmpty {
                        Text(entry.username)
                            .font(.system(size: 11, design: .monospaced))
                            .foregroundStyle(p.textMuted)
                    }
                }
                Spacer()
                Text("\(rem)s")
                    .font(.system(size: 12, weight: .bold))
                    .foregroundStyle(expiring ? p.danger : p.accent)
            }

            HStack {
                Text(formattedCode)
                    .font(.system(size: 28, weight: .bold, design: .monospaced))
                    .foregroundStyle(expiring ? p.danger : p.textPrimary)
                Spacer()
                Button(action: { vm.copyTotp(entry: entry) }) {
                    Text(s.copyCode)
                        .font(.system(size: 12, weight: .bold))
                        .foregroundStyle(p.onAccent)
                        .padding(.horizontal, 14)
                        .padding(.vertical, 8)
                        .background(p.accent)
                        .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                }
                .buttonStyle(.plain)
            }

            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(p.border.opacity(0.6))
                    Capsule()
                        .fill(expiring ? p.danger : p.accent)
                        .frame(width: geo.size.width * CGFloat(rem) / CGFloat(period))
                }
            }
            .frame(height: 4)
        }
        .padding(14)
        .background(p.card)
        .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: 16, style: .continuous).stroke(p.accent.opacity(0.45), lineWidth: 1))
        .contentShape(Rectangle())
        .onTapGesture(perform: onTap)
        .onAppear { live = vm.getTotpCode(entryId: entry.id) }
        .onReceive(timer) { _ in live = vm.getTotpCode(entryId: entry.id) }
    }
}
