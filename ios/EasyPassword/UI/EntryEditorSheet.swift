import SwiftUI

struct EntryEditorSheet: View {
    @ObservedObject var vm: VaultViewModel
    let defaultGroupId: Int64
    let editing: EntrySummary?

    @Environment(\.dismiss) private var dismiss

    @State private var groupId: Int64
    @State private var title: String
    @State private var url: String
    @State private var host: String
    @State private var port: String
    @State private var username: String
    @State private var password = ""
    @State private var totpInput = ""
    @State private var notes: String

    init(vm: VaultViewModel, defaultGroupId: Int64, editing: EntrySummary?) {
        self.vm = vm
        self.defaultGroupId = defaultGroupId
        self.editing = editing
        _groupId = State(initialValue: editing?.groupId ?? defaultGroupId)
        _title = State(initialValue: editing?.title ?? "")
        _url = State(initialValue: editing?.url ?? "")
        _host = State(initialValue: editing?.host ?? "")
        _port = State(initialValue: editing?.port.map(String.init) ?? "")
        _username = State(initialValue: editing?.username ?? "")
        _notes = State(initialValue: editing?.notes ?? "")
    }

    private var selectedGroupType: GroupType {
        vm.groups.first(where: { $0.id == groupId })?.type ?? .web
    }

    var body: some View {
        let p = vm.palette
        let s = vm.strings

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    // Group Picker Pills
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(vm.groups) { g in
                                CategoryPillButton(
                                    label: AppStringsCatalog.localizeGroupName(g.name, lang: s.lang),
                                    selected: g.id == groupId,
                                    palette: p
                                ) {
                                    groupId = g.id
                                }
                            }
                        }
                    }

                    EditorField(label: s.titleRequired, text: $title, palette: p)

                    if selectedGroupType == .web {
                        EditorField(label: s.websiteUrl, text: $url, palette: p, autocap: false)
                    } else if selectedGroupType != .other {
                        HStack(spacing: 10) {
                            EditorField(label: s.hostLabel, text: $host, palette: p, autocap: false)
                            EditorField(label: s.portLabel, text: $port, palette: p, autocap: false, keyboard: .numberPad)
                                .frame(width: 96)
                        }
                    }

                    EditorField(label: s.username, text: $username, palette: p, autocap: false)
                    EditorField(
                        label: editing == nil ? s.password : s.newPasswordOptional,
                        text: $password,
                        palette: p,
                        autocap: false
                    )
                    EditorField(
                        label: editing?.hasTotp == true ? s.mfaBoundHint : s.mfaOptionalHint,
                        text: $totpInput,
                        palette: p,
                        autocap: false
                    )

                    VStack(alignment: .leading, spacing: 6) {
                        Text(s.notesLabel)
                            .font(.system(size: 12, weight: .medium))
                            .foregroundStyle(p.textMuted)
                        TextEditor(text: $notes)
                            .scrollContentBackground(.hidden)
                            .foregroundStyle(p.textPrimary)
                            .font(.system(size: 13))
                            .frame(minHeight: 88)
                            .padding(10)
                            .background(p.fieldBg)
                            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                            .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(p.border, lineWidth: 1))
                    }
                }
                .padding(18)
            }
            .background(p.surface.ignoresSafeArea())
            .navigationTitle(editing == nil ? s.newEntryTitle : s.editEntryTitle)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(s.cancel) { dismiss() }
                        .foregroundStyle(p.textSecondary)
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(s.save) {
                        let cleanTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
                        guard !cleanTitle.isEmpty else { return }
                        let input = EntryWriteInput(
                            id: editing?.id,
                            groupId: groupId,
                            title: cleanTitle,
                            url: url.trimmingCharacters(in: .whitespacesAndNewlines),
                            host: host.trimmingCharacters(in: .whitespacesAndNewlines),
                            port: Int(port.trimmingCharacters(in: .whitespacesAndNewlines)),
                            username: username.trimmingCharacters(in: .whitespacesAndNewlines),
                            password: (editing != nil && password.isEmpty) ? nil : password,
                            totpInput: totpInput.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty
                                ? nil
                                : totpInput.trimmingCharacters(in: .whitespacesAndNewlines),
                            notes: notes
                        )
                        vm.saveEntry(input)
                        dismiss()
                    }
                    .fontWeight(.bold)
                    .foregroundStyle(p.accent)
                    .disabled(title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
            }
        }
    }
}

private struct EditorField: View {
    let label: String
    @Binding var text: String
    let palette: VaultPalette
    var autocap: Bool = true
    var keyboard: UIKeyboardType = .default

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text(label)
                .font(.system(size: 12, weight: .medium))
                .foregroundStyle(palette.textMuted)
            TextField("", text: $text)
                .textInputAutocapitalization(autocap ? .sentences : .never)
                .autocorrectionDisabled(!autocap)
                .keyboardType(keyboard)
                .font(.system(size: 14))
                .foregroundStyle(palette.textPrimary)
                .padding(.horizontal, 12)
                .frame(height: 44)
                .background(palette.fieldBg)
                .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                .overlay(RoundedRectangle(cornerRadius: 12, style: .continuous).stroke(palette.border, lineWidth: 1))
        }
    }
}
