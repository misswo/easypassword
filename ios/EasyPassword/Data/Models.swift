import Foundation

enum GroupType: String, CaseIterable, Codable {
    case web
    case mysql
    case ssh
    case redis
    case other

    static func fromDb(_ raw: String) -> GroupType {
        GroupType(rawValue: raw.lowercased()) ?? .other
    }
}

enum VaultThemeId: String, CaseIterable, Identifiable {
    case cyber
    case porcelain
    case obsidian
    case emerald

    var id: String { rawValue }

    var defaultLabel: String {
        switch self {
        case .cyber: return "赛博极光"
        case .porcelain: return "极简瓷白"
        case .obsidian: return "暗夜极简"
        case .emerald: return "深邃金库"
        }
    }

    static func fromStored(_ raw: String?) -> VaultThemeId {
        guard let raw, let found = VaultThemeId(rawValue: raw) else { return .cyber }
        return found
    }
}

enum AppLanguage: String, CaseIterable, Identifiable {
    case zh
    case en

    var id: String { rawValue }

    var label: String {
        self == .zh ? "中文" : "EN"
    }

    static func fromStored(_ raw: String?) -> AppLanguage {
        guard let raw, let found = AppLanguage(rawValue: raw) else { return .zh }
        return found
    }
}

struct GroupRecord: Identifiable, Hashable {
    let id: Int64
    let name: String
    let type: GroupType
    let sortOrder: Int
    let entryCount: Int
}

struct EntrySummary: Identifiable, Hashable {
    let id: Int64
    let groupId: Int64
    let groupName: String
    let groupType: GroupType
    let title: String
    let url: String
    let host: String
    let port: Int?
    let username: String
    let notes: String
    let hasPassword: Bool
    let hasTotp: Bool
    let createdAt: Int64
    let updatedAt: Int64
}

struct EntryWriteInput {
    let id: Int64?
    let groupId: Int64
    let title: String
    let url: String
    let host: String
    let port: Int?
    let username: String
    /// nil when editing means keep existing password unchanged
    let password: String?
    /// nil when editing means keep existing TOTP unchanged; empty string clears it
    let totpInput: String?
    let notes: String
}
