import Foundation

struct AppStrings {
    let lang: AppLanguage
    let themeLabels: [VaultThemeId: String]
    let unlockSubtitleInit: String
    let unlockSubtitleNew: String
    let biometricUnlockBtn: (String) -> String
    let remainingRenew: (String) -> String
    let masterPasswordLabel: String
    let setMasterPasswordLabel: String
    let confirmPasswordLabel: String
    let enableBiometricLabel: (String, String) -> String
    let unlockBtn: String
    let createVaultBtn: String
    let importReplaceDb: String
    let importWindowsDb: String
    let errEnterPassword: String
    let errMinPassword: String
    let errPasswordMismatch: String
    let homeSubCount: (Int) -> String
    let searchPlaceholder: String
    let allTab: (Int) -> String
    let emptySearch: String
    let emptyVault: String
    let emptyHint: String
    let noExtraInfo: String
    let quickCopyPwd: String
    let copiedCountdown: (String, Int) -> String
    let clearNow: String
    let edit: String
    let delete: String
    let confirmDelete: String
    let websiteUrl: String
    let hostPort: String
    let username: String
    let copy: String
    let open: String
    let password: String
    let autoHideIn: (Int) -> String
    let noPasswordSet: String
    let hide: String
    let reveal: String
    let copyPassword: String
    let mfaRefreshIn: (Int) -> String
    let copyCode: String
    let notesLabel: String
    let newEntryTitle: String
    let editEntryTitle: String
    let titleRequired: String
    let hostLabel: String
    let portLabel: String
    let newPasswordOptional: String
    let mfaBoundHint: String
    let mfaOptionalHint: String
    let save: String
    let cancel: String
    let settingsTitle: String
    let languageTitle: String
    let themeTitle: String
    let privacyBlur: String
    let biometricTtlTitle: String
    let clearBiometricCache: String
    let dbExchangeTitle: String
    let importDb: String
    let exportDb: String
    let done: String
    let ttlLabels: [(Int, String)]
    let fmtHours: (Int) -> String
    let fmtHoursMins: (Int, Int) -> String
    let fmtMins: (Int) -> String
    let noticeCopied: (String) -> String
    let noticeSaved: (String) -> String
    let noticeDeleted: (String) -> String
    let noticeClearedBio: String
    let noticeImportedDb: String
    let noticeExportedDb: String
    let noticeNoPassword: String
    let noticeNoMfa: String
    let biometricPromptReason: String
    let privacyShieldTitle: String
}

enum AppStringsCatalog {
    static let zh = AppStrings(
        lang: .zh,
        themeLabels: [
            .cyber: "赛博极光",
            .porcelain: "极简瓷白",
            .obsidian: "暗夜极简",
            .emerald: "深邃金库"
        ],
        unlockSubtitleInit: "iOS 苹果版 · 安全、便捷的本地密码管家",
        unlockSubtitleNew: "iOS 苹果版 · 可直接导入 Windows / 安卓 vault.db",
        biometricUnlockBtn: { "\($0)一键解锁" },
        remainingRenew: { "剩余 \($0) · 解锁自动续期" },
        masterPasswordLabel: "主密码",
        setMasterPasswordLabel: "设置主密码（至少 6 位）",
        confirmPasswordLabel: "确认主密码",
        enableBiometricLabel: { bio, ttl in "启用\(bio)快捷解锁（\(ttl)内自动续期）" },
        unlockBtn: "解锁金库",
        createVaultBtn: "创建加密金库",
        importReplaceDb: "从「文件」/网盘替换 vault.db",
        importWindowsDb: "导入 Windows / 安卓的 vault.db",
        errEnterPassword: "请输入主密码",
        errMinPassword: "主密码请至少输入 6 位字符",
        errPasswordMismatch: "两次输入的主密码不一致",
        homeSubCount: { "离线 SQLCipher 4 · \($0) 条凭据" },
        searchPlaceholder: "搜索名称、网址、主机、账号、备注...",
        allTab: { "全部 (\($0))" },
        emptySearch: "未找到匹配条目",
        emptyVault: "暂无凭据条目",
        emptyHint: "点右下角 + 新建，或在设置里导入 vault.db",
        noExtraInfo: "无附加信息",
        quickCopyPwd: "密码",
        copiedCountdown: { l, s in "已复制「\(l)」· \(s)s 后清空" },
        clearNow: "立即清除",
        edit: "编辑",
        delete: "删除",
        confirmDelete: "确认删除",
        websiteUrl: "网站地址",
        hostPort: "主机 : 端口",
        username: "用户名",
        copy: "复制",
        open: "打开",
        password: "密码",
        autoHideIn: { "\($0)s 后自动隐藏" },
        noPasswordSet: "（未设置密码）",
        hide: "隐藏",
        reveal: "临时查看",
        copyPassword: "复制密码",
        mfaRefreshIn: { "动态验证码 (MFA) · \($0)s 后刷新" },
        copyCode: "复制验证码",
        notesLabel: "备注 / SSH 隧道",
        newEntryTitle: "新建凭据",
        editEntryTitle: "编辑凭据",
        titleRequired: "名称 *",
        hostLabel: "主机 Host",
        portLabel: "端口",
        newPasswordOptional: "新密码（留空保持不变）",
        mfaBoundHint: "MFA 密钥（已绑定，留空不变）",
        mfaOptionalHint: "MFA 密钥（选填，Base32 或 otpauth://）",
        save: "保存",
        cancel: "取消",
        settingsTitle: "安全、主题与 .db 交换",
        languageTitle: "界面语言 / Language",
        themeTitle: "界面主题",
        privacyBlur: "后台切换隐私遮罩保护",
        biometricTtlTitle: "Face ID / Touch ID 滑动有效期",
        clearBiometricCache: "清除本机钥匙串免密缓存",
        dbExchangeTitle: "跨端单文件交换（与 Windows / 安卓互通）",
        importDb: "导入 .db",
        exportDb: "导出 .db",
        done: "完成",
        ttlLabels: [(30, "30分"), (60, "1小时"), (120, "2小时"), (240, "4小时"), (480, "8小时")],
        fmtHours: { "\($0)小时" },
        fmtHoursMins: { h, m in "\(h)小时\(m)分" },
        fmtMins: { "\($0)分钟" },
        noticeCopied: { "已复制\($0)" },
        noticeSaved: { "已保存「\($0)」" },
        noticeDeleted: { "已删除「\($0)」" },
        noticeClearedBio: "已清除本机免密缓存",
        noticeImportedDb: "已导入加密金库 vault.db，请输入主密码解锁",
        noticeExportedDb: "已导出加密 vault.db（可直接同步回 Windows / 安卓）",
        noticeNoPassword: "该条目未设置密码",
        noticeNoMfa: "该条目未配置 MFA 验证码",
        biometricPromptReason: "验证身份以解锁 EasyPassword 加密金库",
        privacyShieldTitle: "EasyPassword 隐私保护中"
    )

    static let en = AppStrings(
        lang: .en,
        themeLabels: [
            .cyber: "Cyber",
            .porcelain: "Porcelain",
            .obsidian: "Obsidian",
            .emerald: "Emerald"
        ],
        unlockSubtitleInit: "iOS · Offline Local Password Vault",
        unlockSubtitleNew: "iOS · Import vault.db from Windows / Android or create new",
        biometricUnlockBtn: { "Unlock with \($0)" },
        remainingRenew: { "\($0) left · Auto-renews" },
        masterPasswordLabel: "Master Password",
        setMasterPasswordLabel: "Set Master Password (6+ chars)",
        confirmPasswordLabel: "Confirm Master Password",
        enableBiometricLabel: { bio, ttl in "\(bio) quick unlock (\(ttl) sliding window)" },
        unlockBtn: "Unlock Vault",
        createVaultBtn: "Create Encrypted Vault",
        importReplaceDb: "Replace vault.db from Files / Drive",
        importWindowsDb: "Import vault.db from Windows / Android",
        errEnterPassword: "Please enter master password",
        errMinPassword: "Password must be at least 6 characters",
        errPasswordMismatch: "Passwords do not match",
        homeSubCount: { "Offline SQLCipher 4 · \($0) entries" },
        searchPlaceholder: "Search title, URL, host, user, notes...",
        allTab: { "All (\($0))" },
        emptySearch: "No matching entries",
        emptyVault: "No entries yet",
        emptyHint: "Tap + below to add, or import vault.db in Settings",
        noExtraInfo: "No details",
        quickCopyPwd: "Copy",
        copiedCountdown: { l, s in "Copied \"\(l)\" · Clearing in \(s)s" },
        clearNow: "Clear",
        edit: "Edit",
        delete: "Delete",
        confirmDelete: "Confirm Delete",
        websiteUrl: "Website URL",
        hostPort: "Host : Port",
        username: "Username",
        copy: "Copy",
        open: "Open",
        password: "Password",
        autoHideIn: { "Hides in \($0)s" },
        noPasswordSet: "(No password)",
        hide: "Hide",
        reveal: "Reveal",
        copyPassword: "Copy Password",
        mfaRefreshIn: { "Authenticator (MFA) · \($0)s" },
        copyCode: "Copy Code",
        notesLabel: "Notes / SSH Tunnel",
        newEntryTitle: "New Entry",
        editEntryTitle: "Edit Entry",
        titleRequired: "Title *",
        hostLabel: "Host",
        portLabel: "Port",
        newPasswordOptional: "New Password (blank to keep)",
        mfaBoundHint: "MFA Secret (bound, blank to keep)",
        mfaOptionalHint: "MFA Secret (optional, Base32 or otpauth://)",
        save: "Save",
        cancel: "Cancel",
        settingsTitle: "Security, Theme & .db Sync",
        languageTitle: "Language / 界面语言",
        themeTitle: "Theme",
        privacyBlur: "App Switcher Privacy Shield",
        biometricTtlTitle: "Face ID / Touch ID Sliding TTL",
        clearBiometricCache: "Clear Keychain Quick-Unlock Cache",
        dbExchangeTitle: "Single-File Sync (Windows / Android vault.db)",
        importDb: "Import .db",
        exportDb: "Export .db",
        done: "Done",
        ttlLabels: [(30, "30m"), (60, "1h"), (120, "2h"), (240, "4h"), (480, "8h")],
        fmtHours: { "\($0)h" },
        fmtHoursMins: { h, m in "\(h)h \(m)m" },
        fmtMins: { "\($0)m" },
        noticeCopied: { "Copied \($0)" },
        noticeSaved: { "Saved \"\($0)\"" },
        noticeDeleted: { "Deleted \"\($0)\"" },
        noticeClearedBio: "Keychain cache cleared",
        noticeImportedDb: "Imported vault.db — enter master password to unlock",
        noticeExportedDb: "Exported encrypted vault.db",
        noticeNoPassword: "No password set",
        noticeNoMfa: "No MFA configured",
        biometricPromptReason: "Authenticate to unlock EasyPassword vault",
        privacyShieldTitle: "EasyPassword Protected"
    )

    static func strings(for lang: AppLanguage) -> AppStrings {
        lang == .en ? en : zh
    }

    static func localizeGroupName(_ name: String, lang: AppLanguage) -> String {
        guard lang == .en else { return name }
        switch name {
        case "网站": return "Websites"
        case "其他": return "Other"
        default: return name
        }
    }

    static func formatDuration(minutes: Int, s: AppStrings) -> String {
        let h = minutes / 60
        let m = minutes % 60
        if h > 0 && m == 0 { return s.fmtHours(h) }
        if h > 0 { return s.fmtHoursMins(h, m) }
        return s.fmtMins(max(m, 1))
    }
}
