import React, { createContext, useContext } from 'react'
import type { GroupType, LanguageId, ThemeId } from '@shared/types'

export interface Translations {
  // Common
  loading: string
  cancel: string
  save: string
  saving: string
  copy: string
  copied: string
  edit: string
  delete: string
  confirmDelete: string
  browse: string
  add: string
  // Titlebar
  unlockedBadge: string
  lockedBadge: string
  screenProtected: string
  screenProtectedTip: string
  switchThemeTip: string
  switchLangTip: string
  minimize: string
  maximize: string
  close: string
  themeNames: Record<ThemeId, string>
  themeDescs: Record<ThemeId, string>
  // UnlockScreen
  brandTagline: string
  welcomeSetupTitle: string
  welcomeBackTitle: string
  welcomeSub: string
  vaultFileLocation: string
  oneClickUnlock: string
  remainingAndRenew: (rem: string) => string
  setMasterPassword: string
  masterPassword: string
  setupPasswordPlaceholder: string
  unlockPasswordPlaceholder: string
  confirmMasterPassword: string
  confirmPasswordPlaceholder: string
  rememberMeLabel: (duration: string) => string
  offlineFooter: string
  processing: string
  initVaultBtn: string
  unlockNowBtn: string
  errMinPassword: string
  errPasswordMismatch: string
  errEnterPassword: string
  errCreateFailed: string
  errWrongPassword: string
  errAutoUnlockFailed: string
  formatHours: (h: number) => string
  formatHoursMins: (h: number, m: number) => string
  formatMins: (m: number) => string
  // Sidebar
  vaultCategories: string
  newGroupTip: string
  allEntries: string
  mfaNav: string
  newGroupPlaceholder: string
  importExportCenter: string
  lockVaultNow: string
  securityAppearanceSettings: string
  groupTemplates: Record<GroupType, string>
  // EntryList
  searchPlaceholder: string
  newEntryTip: string
  noMatchEntries: string
  noEntriesInGroup: string
  tryAnotherKeyword: string
  clickPlusToAdd: string
  noExtraInfo: string
  quickCopyPassword: string
  quickCopyPasswordTip: string
  // EntryDetail
  selectEntryPrompt: string
  selectEntrySub: string
  createFirstEntry: string
  updatedAt: (date: string) => string
  websiteUrl: string
  openLink: string
  hostAddress: string
  portLabel: string
  defaultPort: string
  usernameLabel: string
  passwordLabel: string
  autoHideIn: (s: number) => string
  noPasswordSet: string
  hidePassword: string
  tempReveal: string
  copyPasswordBtn: string
  mfaCardLabel: string
  refreshIn: (s: number) => string
  copyCodeBtn: string
  notesSshLabel: string
  notesLabel: string
  noNotes: string
  // EntryModal
  editEntryTitle: string
  newEntryTitle: string
  categoryLabel: string
  nameRequiredLabel: string
  placeholderWeb: string
  placeholderMysql: string
  placeholderOther: string
  websiteUrlLabel: string
  hostIpLabel: string
  portFieldLabel: string
  newPasswordOptionalLabel: string
  generateStrongPass: string
  passwordUnchangedPlaceholder: string
  passwordInputPlaceholder: string
  mfaSecretLabel: string
  undoRemoveMfa: string
  removeBoundMfa: string
  mfaWillBeRemoved: string
  mfaAlreadyBound: string
  mfaInputPlaceholder: string
  notesSshPlaceholder: string
  notesPlaceholder: string
  saveEntryBtn: string
  errFillName: string
  errPortRange: string
  errSaveFailed: string
  // MfaPanel
  mfaTitle: string
  mfaCountBadge: (n: number) => string
  mfaSubtitle: string
  mfaFilterPlaceholder: string
  newMfaBtn: string
  mfaCalculating: string
  mfaNoMatch: string
  mfaEmptyTitle: string
  mfaEmptySub: string
  addFirstMfa: string
  noUsername: string
  detailBtn: string
  totpPeriodLabel: (p: number) => string
  // ImportExportModal
  importTab: string
  exportTab: string
  importLocalNote: string
  skipDuplicatesLabel: string
  importDoneSummary: (added: number, skipped: number, missingPw: number) => string
  chooseDir: string
  chooseFile: string
  chooseFilesShort: string
  importing: string
  excelDecryptPlaceholder: string
  encryptExportTitle: string
  encryptExportDesc: string
  plaintextExportTitle: string
  plaintextExportDesc: string
  exportKeyLabel: string
  regenerateKey: string
  exportKeyPlaceholder: string
  copyKey: string
  exportKeyHint: string
  plaintextWarnTitle: string
  plaintextWarnDesc: string
  plaintextAckLabel: string
  exportSuccessTitle: (n: number, encrypted: boolean) => string
  generatingExcel: string
  exportEncryptedBtn: string
  exportPlaintextBtn: string
  errExportKeyRequired: string
  sources: {
    chrome: { title: string; badge: string; desc: string }
    ardm: { title: string; badge: string; desc: string }
    excel: { title: string; badge: string; desc: string }
    finalshell: { title: string; badge: string; desc: string }
    navicat: { title: string; badge: string; desc: string }
  }
  // SettingsModal
  settingsTitle: string
  languageSection: string
  themeSection: string
  securitySection: string
  autoLockLabel: string
  autoLockDesc: string
  autoLockNever: string
  autoLockMinutesOpt: (m: number, rec?: boolean) => string
  screenProtectLabel: string
  screenProtectDesc: string
  rememberMeTtlLabel: string
  rememberMeTtlDesc: string
  rememberMeEnabledLabel: string
  rememberMeEnabledDesc: string
  clearCacheBtn: string
  vaultFileSection: string
  locateInExplorer: string
  switchDbFile: string
  ttlOptions: Array<{ value: number; label: string }>
  // ClipboardToast & notices
  copiedSecretCountdown: (label: string, sec: number) => string
  clearNow: string
  noticeCopied: (label: string) => string
  noticeCreatedGroup: (name: string) => string
  noticeSaved: (title: string) => string
  noticeUpdated: (title: string) => string
  noticeDeleted: (title: string) => string
  labelUrl: string
  labelHostPort: string
  labelHost: string
  labelUsername: string
  labelExportKey: string
}

const ZH: Translations = {
  loading: '正在初始化...',
  cancel: '取消',
  save: '保存',
  saving: '保存中...',
  copy: '复制',
  copied: '已复制',
  edit: '编辑',
  delete: '删除',
  confirmDelete: '确认删除？',
  browse: '浏览...',
  add: '添加',
  unlockedBadge: 'SQLCipher 4 · 已解锁',
  lockedBadge: '已锁定',
  screenProtected: '防截屏保护中',
  screenProtectedTip: '窗口内容防截屏保护已开启',
  switchThemeTip: '切换外观主题',
  switchLangTip: '切换中英文 / Switch Language',
  minimize: '最小化',
  maximize: '最大化',
  close: '关闭',
  themeNames: {
    cyber: '赛博极光',
    porcelain: '极简瓷白',
    obsidian: '暗夜极简',
    emerald: '深邃金库'
  },
  themeDescs: {
    cyber: '暗黑玻璃态 + 紫蓝极光弥散与呼吸高亮',
    porcelain: 'Apple / Things 3 清爽瓷白画布',
    obsidian: 'Linear / Raycast 深炭黑护眼质感',
    emerald: '深墨绿炭灰 + 香槟金点缀'
  },
  brandTagline: '安全、便捷的本地密码管家',
  welcomeSetupTitle: '欢迎使用 EasyPassword',
  welcomeBackTitle: '欢迎回到 EasyPassword',
  welcomeSub: '安全、离线、一键管理的强力密码箱 · SQLCipher 4 本地加密',
  vaultFileLocation: '金库文件位置',
  oneClickUnlock: '使用本机安全凭据一键解锁',
  remainingAndRenew: (rem) => `剩余 ${rem} · 解锁自动续期`,
  setMasterPassword: '设置主密码',
  masterPassword: '主密码',
  setupPasswordPlaceholder: '至少 6 位，建议字母+数字+符号',
  unlockPasswordPlaceholder: '输入主密码解锁金库...',
  confirmMasterPassword: '确认主密码',
  confirmPasswordPlaceholder: '再次输入主密码',
  rememberMeLabel: (d) => `本机记住我（${d}内免密，解锁自动续期）`,
  offlineFooter: '纯离线本地解密 · 零云端上传',
  processing: '正在处理...',
  initVaultBtn: '初始化金库',
  unlockNowBtn: '立即解锁',
  errMinPassword: '为了安全，主密码请至少输入 6 位字符',
  errPasswordMismatch: '两次输入的主密码不一致',
  errEnterPassword: '请输入主密码',
  errCreateFailed: '创建金库失败',
  errWrongPassword: '主密码错误',
  errAutoUnlockFailed: '自动解锁失败，请手动输入主密码',
  formatHours: (h) => `${h} 小时`,
  formatHoursMins: (h, m) => `${h}小时${m}分`,
  formatMins: (m) => `${m} 分钟`,
  vaultCategories: '金库分类',
  newGroupTip: '新建分组',
  allEntries: '全部条目',
  mfaNav: '动态验证码 (MFA)',
  newGroupPlaceholder: '新分组名称',
  importExportCenter: '导入 / 导出中心',
  lockVaultNow: '立即锁定金库',
  securityAppearanceSettings: '安全与外观设置',
  groupTemplates: {
    web: '网站模板',
    mysql: 'MySQL 模板',
    ssh: 'SSH 模板',
    redis: 'Redis 模板',
    other: '其他模板'
  },
  searchPlaceholder: '搜索名称、网址、账号、备注...',
  newEntryTip: '新建条目 (Ctrl+N)',
  noMatchEntries: '没有匹配的条目',
  noEntriesInGroup: '当前分类还没有条目',
  tryAnotherKeyword: '试试换个关键词搜索',
  clickPlusToAdd: '点击右上角 + 添加第一条凭据',
  noExtraInfo: '无附加信息',
  quickCopyPassword: '密码',
  quickCopyPasswordTip: '复制密码（30 秒后自动清空剪贴板）',
  selectEntryPrompt: '选择一条凭据查看详情',
  selectEntrySub: '密码仅在主进程内存中按需解密，列表不会加载任何明文',
  createFirstEntry: '+ 新建第一条凭据',
  updatedAt: (d) => `更新于 ${d}`,
  websiteUrl: '网站地址',
  openLink: '打开',
  hostAddress: '主机地址 (Host)',
  portLabel: '端口 (Port)',
  defaultPort: '默认',
  usernameLabel: '用户名 / 账号',
  passwordLabel: '密码',
  autoHideIn: (s) => `${s}s 后自动隐藏`,
  noPasswordSet: '（未设置密码）',
  hidePassword: '隐藏',
  tempReveal: '临时查看',
  copyPasswordBtn: '复制密码',
  mfaCardLabel: '动态验证码 (MFA / TOTP)',
  refreshIn: (s) => `${s}s 后刷新`,
  copyCodeBtn: '复制验证码',
  notesSshLabel: '备注 / SSH 隧道信息',
  notesLabel: '备注',
  noNotes: '暂无备注',
  editEntryTitle: '编辑凭据',
  newEntryTitle: '新建凭据',
  categoryLabel: '分类',
  nameRequiredLabel: '名称 *',
  placeholderWeb: '例如：GitHub、阿里云控制台',
  placeholderMysql: '例如：生产主库 OrderDB',
  placeholderOther: '例如：三楼门禁管理',
  websiteUrlLabel: '网站 URL',
  hostIpLabel: '主机地址 (Host / IP)',
  portFieldLabel: '端口',
  newPasswordOptionalLabel: '新密码（留空则保持原密码不变）',
  generateStrongPass: '生成强密码',
  passwordUnchangedPlaceholder: '••••••••（未修改）',
  passwordInputPlaceholder: '输入密码或点击右上角生成',
  mfaSecretLabel: 'MFA / 2FA 动态验证码密钥（选填）',
  undoRemoveMfa: '撤销移除',
  removeBoundMfa: '移除已绑定 MFA',
  mfaWillBeRemoved: '保存后将移除此条目的 MFA 验证码',
  mfaAlreadyBound: '已绑定 MFA（留空保持不变，或输入新密钥覆盖）',
  mfaInputPlaceholder: '粘贴 Base32 密钥（如 JBSWY3DPEHPK3PXP）或 otpauth://totp/...',
  notesSshPlaceholder: '可填写 SSH 跳板机地址、端口、认证方式等说明...',
  notesPlaceholder: '补充说明、恢复码或注意事项...',
  saveEntryBtn: '保存条目',
  errFillName: '请填写名称',
  errPortRange: '端口号必须在 1 - 65535 之间',
  errSaveFailed: '保存失败',
  mfaTitle: '动态验证码 (MFA / 2FA)',
  mfaCountBadge: (n) => `${n} 项`,
  mfaSubtitle: '集中查看所有配置了 TOTP 动态验证的账号，每 30 秒自动刷新 · 密钥仅在主进程本地运算',
  mfaFilterPlaceholder: '筛选 MFA 账号...',
  newMfaBtn: '新增 MFA',
  mfaCalculating: '正在计算动态验证码...',
  mfaNoMatch: '未找到匹配的 MFA 条目',
  mfaEmptyTitle: '还没有配置 MFA 动态验证码',
  mfaEmptySub: '你可以在任意网站/服务器条目的「编辑」弹窗中填入 Base32 密钥或 otpauth:// 链接，也可以点右上角「新增 MFA」直接创建。',
  addFirstMfa: '+ 添加第一个 MFA',
  noUsername: '未填用户名',
  detailBtn: '详情',
  totpPeriodLabel: (p) => `RFC 6238 TOTP · ${p}s 周期`,
  importTab: '批量导入',
  exportTab: '导出 Excel',
  importLocalNote: '所有解析均在主进程本地完成，渲染界面不接触批量明文',
  skipDuplicatesLabel: '自动跳过重复',
  importDoneSummary: (added, skipped, missing) =>
    `导入完成：新增/补全 ${added} 条${skipped > 0 ? ` · 跳过重复 ${skipped} 条` : ''}${
      missing > 0 ? ` · 待手动补密码 ${missing} 条` : ''
    }`,
  chooseDir: '选择目录',
  chooseFile: '选择文件',
  chooseFilesShort: '选文件',
  importing: '导入中...',
  excelDecryptPlaceholder: 'Excel 解密密钥（仅导入加密 Excel 时填写，明文表格留空）',
  encryptExportTitle: '加密密码字段（推荐）',
  encryptExportDesc: '密码与 MFA 列使用 AES-256-GCM 加密，导入时输入同一密钥自动还原',
  plaintextExportTitle: '明文导出',
  plaintextExportDesc: '密码列直接明文可见，方便人工核对，用完请务必删除',
  exportKeyLabel: '导出加密密钥（可自动生成或手动填写）',
  regenerateKey: '重新生成',
  exportKeyPlaceholder: '输入自定义加密密钥...',
  copyKey: '复制密钥',
  exportKeyHint: '请妥善保存上方密钥（建议与 Excel 文件分开存放）。后续在「批量导入 → Excel」中导入此文件时，填入该密钥即可自动解密还原。',
  plaintextWarnTitle: '安全提醒：当前选择为明文导出',
  plaintextWarnDesc: '导出的 Excel 包含所有条目的明文密码，用完后请务必及时彻底删除。日常跨设备同步请直接搬运加密后的 vault.db。',
  plaintextAckLabel: '我已知晓导出的 Excel 包含明文密码，将妥善保管并在使用后删除',
  exportSuccessTitle: (n, enc) => `已成功导出 ${n} 条记录（${enc ? '密码与 MFA 已 AES-256-GCM 加密' : '明文模式'}）`,
  generatingExcel: '正在生成 Excel...',
  exportEncryptedBtn: '加密导出全部条目为 .xlsx',
  exportPlaintextBtn: '明文导出全部条目为 .xlsx',
  errExportKeyRequired: '请填写或生成一个加密密钥',
  sources: {
    chrome: {
      title: 'Chrome 密码导出',
      badge: '全自动含密码',
      desc: '自动解析网站名称、URL、用户名、密码与备注，归入「网站」分组'
    },
    ardm: {
      title: 'Another Redis Desktop Manager',
      badge: '全自动含密码',
      desc: '自动解码 Base64 + JSON，含密码与 SSH 隧道信息，归入「Redis」分组'
    },
    excel: {
      title: 'Excel 表格批量导入',
      badge: '支持明文 & 加密',
      desc: '兼容本软件导出的明文或加密 .xlsx；若密码列已加密，请在下方填入解密密钥'
    },
    finalshell: {
      title: 'FinalShell 连接配置',
      badge: '目录递归 + 自动解密',
      desc: '直接选整个导出目录（递归子目录、保留目录名到备注并自动解密密码），也支持单独选 JSON'
    },
    navicat: {
      title: 'Navicat 连接导出',
      badge: '支持 12+ 解密',
      desc: '自动解密 Navicat 12+ 密码并保留主机/端口/账号与 SSH 隧道信息，归入「MySQL」分组'
    }
  },
  settingsTitle: '安全与外观设置',
  languageSection: '界面语言 / Language',
  themeSection: '界面主题风格',
  securitySection: '安全保护',
  autoLockLabel: '自动锁定时间',
  autoLockDesc: '无操作超时或系统锁屏/休眠时自动锁定金库',
  autoLockNever: '不自动超时',
  autoLockMinutesOpt: (m, rec) => `${m} 分钟${rec ? '（推荐）' : ''}`,
  screenProtectLabel: '窗口防截屏保护',
  screenProtectDesc: '防止录屏或第三方截图工具捕获窗口内容',
  rememberMeTtlLabel: '本机记住我免密有效期',
  rememberMeTtlDesc: '有效期内一键解锁自动续期，超期自动销毁缓存需重输主密码',
  rememberMeEnabledLabel: '本机记住我（已开启）',
  rememberMeEnabledDesc: '关闭后将立即清除本机 DPAPI 缓存凭据',
  clearCacheBtn: '清除缓存',
  vaultFileSection: '金库文件（单文件 SQLCipher 4 · 可直接网盘搬运与自救）',
  locateInExplorer: '在资源管理器中定位',
  switchDbFile: '切换其他 .db 文件',
  ttlOptions: [
    { value: 30, label: '30 分钟' },
    { value: 60, label: '1 小时' },
    { value: 120, label: '2 小时（推荐）' },
    { value: 240, label: '4 小时' },
    { value: 480, label: '8 小时' },
    { value: 1440, label: '24 小时' }
  ],
  copiedSecretCountdown: (label, sec) => `已复制「${label}」· ${sec}s 后自动清空剪贴板`,
  clearNow: '立即清除',
  noticeCopied: (label) => `已复制${label}`,
  noticeCreatedGroup: (name) => `已创建分组「${name}」`,
  noticeSaved: (title) => `已保存「${title}」`,
  noticeUpdated: (title) => `已更新「${title}」`,
  noticeDeleted: (title) => `已删除「${title}」`,
  labelUrl: '网址',
  labelHostPort: 'Host:Port',
  labelHost: '主机地址',
  labelUsername: '用户名',
  labelExportKey: 'Excel 加密密钥'
}

const EN: Translations = {
  loading: 'Initializing...',
  cancel: 'Cancel',
  save: 'Save',
  saving: 'Saving...',
  copy: 'Copy',
  copied: 'Copied',
  edit: 'Edit',
  delete: 'Delete',
  confirmDelete: 'Confirm Delete?',
  browse: 'Browse...',
  add: 'Add',
  unlockedBadge: 'SQLCipher 4 · Unlocked',
  lockedBadge: 'Locked',
  screenProtected: 'Screen Protected',
  screenProtectedTip: 'Anti-screenshot window protection is active',
  switchThemeTip: 'Switch Theme',
  switchLangTip: 'Switch Language / 切换中英文',
  minimize: 'Minimize',
  maximize: 'Maximize',
  close: 'Close',
  themeNames: {
    cyber: 'Cyber Obsidian',
    porcelain: 'Nordic Porcelain',
    obsidian: 'Obsidian Frost',
    emerald: 'Vault Emerald'
  },
  themeDescs: {
    cyber: 'Dark glassmorphic aurora with neon glow highlights',
    porcelain: 'Clean, airy light porcelain canvas',
    obsidian: 'Minimalist Linear / Raycast charcoal dark mode',
    emerald: 'Deep evergreen & champagne-gold private vault'
  },
  brandTagline: 'Secure, Offline Local Password Vault',
  welcomeSetupTitle: 'Welcome to EasyPassword',
  welcomeBackTitle: 'Welcome Back',
  welcomeSub: 'Offline-first personal password vault · SQLCipher 4 encrypted',
  vaultFileLocation: 'Vault Database File',
  oneClickUnlock: 'One-Click Unlock (Local Credential)',
  remainingAndRenew: (rem) => `${rem} left · Auto-renews on unlock`,
  setMasterPassword: 'Set Master Password',
  masterPassword: 'Master Password',
  setupPasswordPlaceholder: 'At least 6 chars (letters, digits, symbols)',
  unlockPasswordPlaceholder: 'Enter master password to unlock...',
  confirmMasterPassword: 'Confirm Master Password',
  confirmPasswordPlaceholder: 'Re-enter master password',
  rememberMeLabel: (d) => `Remember on this PC (${d} sliding window)`,
  offlineFooter: '100% Offline Local Decryption · Zero Cloud Upload',
  processing: 'Processing...',
  initVaultBtn: 'Initialize Vault',
  unlockNowBtn: 'Unlock Now',
  errMinPassword: 'Master password must be at least 6 characters',
  errPasswordMismatch: 'Master passwords do not match',
  errEnterPassword: 'Please enter your master password',
  errCreateFailed: 'Failed to create vault',
  errWrongPassword: 'Incorrect master password',
  errAutoUnlockFailed: 'Quick unlock failed, please enter master password',
  formatHours: (h) => `${h}h`,
  formatHoursMins: (h, m) => `${h}h ${m}m`,
  formatMins: (m) => `${m}m`,
  vaultCategories: 'Categories',
  newGroupTip: 'New Category',
  allEntries: 'All Entries',
  mfaNav: 'Authenticator (MFA)',
  newGroupPlaceholder: 'Category name',
  importExportCenter: 'Import / Export',
  lockVaultNow: 'Lock Vault',
  securityAppearanceSettings: 'Security & Appearance',
  groupTemplates: {
    web: 'Website Template',
    mysql: 'MySQL Template',
    ssh: 'SSH Template',
    redis: 'Redis Template',
    other: 'Other Template'
  },
  searchPlaceholder: 'Search title, URL, host, user, notes...',
  newEntryTip: 'New Entry (Ctrl+N)',
  noMatchEntries: 'No matching entries',
  noEntriesInGroup: 'No entries in this category yet',
  tryAnotherKeyword: 'Try a different search keyword',
  clickPlusToAdd: 'Click + above to add your first credential',
  noExtraInfo: 'No extra details',
  quickCopyPassword: 'Copy',
  quickCopyPasswordTip: 'Copy password (auto-clears clipboard in 30s)',
  selectEntryPrompt: 'Select an entry to view details',
  selectEntrySub: 'Passwords are decrypted on demand in main process only',
  createFirstEntry: '+ Create First Entry',
  updatedAt: (d) => `Updated ${d}`,
  websiteUrl: 'Website URL',
  openLink: 'Open',
  hostAddress: 'Host Address',
  portLabel: 'Port',
  defaultPort: 'Default',
  usernameLabel: 'Username / Account',
  passwordLabel: 'Password',
  autoHideIn: (s) => `Hides in ${s}s`,
  noPasswordSet: '(No password set)',
  hidePassword: 'Hide',
  tempReveal: 'Reveal',
  copyPasswordBtn: 'Copy Password',
  mfaCardLabel: 'Authenticator Code (MFA / TOTP)',
  refreshIn: (s) => `Refreshes in ${s}s`,
  copyCodeBtn: 'Copy Code',
  notesSshLabel: 'Notes / SSH Tunnel',
  notesLabel: 'Notes',
  noNotes: 'No notes',
  editEntryTitle: 'Edit Entry',
  newEntryTitle: 'New Entry',
  categoryLabel: 'Category',
  nameRequiredLabel: 'Title *',
  placeholderWeb: 'e.g., GitHub, Cloudflare',
  placeholderMysql: 'e.g., Production MySQL',
  placeholderOther: 'e.g., Office Door Access',
  websiteUrlLabel: 'Website URL',
  hostIpLabel: 'Host / IP Address',
  portFieldLabel: 'Port',
  newPasswordOptionalLabel: 'New Password (leave blank to keep current)',
  generateStrongPass: 'Generate Strong',
  passwordUnchangedPlaceholder: '•••••••• (unchanged)',
  passwordInputPlaceholder: 'Enter password or click Generate',
  mfaSecretLabel: 'MFA / 2FA TOTP Secret (Optional)',
  undoRemoveMfa: 'Undo Remove',
  removeBoundMfa: 'Remove Bound MFA',
  mfaWillBeRemoved: 'MFA will be removed after saving',
  mfaAlreadyBound: 'MFA configured (leave blank to keep, or enter new secret)',
  mfaInputPlaceholder: 'Paste Base32 secret (e.g. JBSWY3DPEHPK3PXP) or otpauth://totp/...',
  notesSshPlaceholder: 'SSH jump host, port, auth notes...',
  notesPlaceholder: 'Additional notes, recovery codes...',
  saveEntryBtn: 'Save Entry',
  errFillName: 'Please enter a title',
  errPortRange: 'Port must be between 1 and 65535',
  errSaveFailed: 'Failed to save',
  mfaTitle: 'Authenticator (MFA / 2FA)',
  mfaCountBadge: (n) => `${n} items`,
  mfaSubtitle: 'View all TOTP codes in one place, auto-refreshing every 30s · Computed locally in main process',
  mfaFilterPlaceholder: 'Filter MFA accounts...',
  newMfaBtn: 'New MFA',
  mfaCalculating: 'Calculating live codes...',
  mfaNoMatch: 'No matching MFA entries',
  mfaEmptyTitle: 'No MFA Authenticators Configured',
  mfaEmptySub: 'Edit any entry to add a Base32 secret or otpauth:// URI, or click "New MFA" above.',
  addFirstMfa: '+ Add First MFA',
  noUsername: 'No username',
  detailBtn: 'Details',
  totpPeriodLabel: (p) => `RFC 6238 TOTP · ${p}s period`,
  importTab: 'Import',
  exportTab: 'Export Excel',
  importLocalNote: 'All parsing runs locally in main process; renderer never sees bulk plaintext',
  skipDuplicatesLabel: 'Skip duplicates',
  importDoneSummary: (added, skipped, missing) =>
    `Done: ${added} added/updated${skipped > 0 ? ` · ${skipped} duplicates skipped` : ''}${
      missing > 0 ? ` · ${missing} missing passwords` : ''
    }`,
  chooseDir: 'Select Folder',
  chooseFile: 'Select File',
  chooseFilesShort: 'Files',
  importing: 'Importing...',
  excelDecryptPlaceholder: 'Excel decrypt key (required only for encrypted Excel files)',
  encryptExportTitle: 'Encrypt Passwords (Recommended)',
  encryptExportDesc: 'Encrypts Password & MFA columns with AES-256-GCM; decrypts on re-import',
  plaintextExportTitle: 'Plaintext Export',
  plaintextExportDesc: 'Passwords visible in plaintext; delete immediately after use',
  exportKeyLabel: 'Export Encryption Key (auto-generated or custom)',
  regenerateKey: 'Regenerate',
  exportKeyPlaceholder: 'Enter custom encryption key...',
  copyKey: 'Copy Key',
  exportKeyHint: 'Store this key safely apart from the Excel file. You will need it to decrypt passwords when re-importing.',
  plaintextWarnTitle: 'Security Notice: Plaintext Export Selected',
  plaintextWarnDesc: 'The exported Excel contains plaintext passwords. Delete it promptly after use. For cross-device sync, transfer encrypted vault.db directly.',
  plaintextAckLabel: 'I understand the exported Excel contains plaintext passwords and will delete it after use',
  exportSuccessTitle: (n, enc) =>
    `Exported ${n} entries (${enc ? 'Passwords & MFA encrypted via AES-256-GCM' : 'Plaintext mode'})`,
  generatingExcel: 'Generating Excel...',
  exportEncryptedBtn: 'Export Encrypted .xlsx',
  exportPlaintextBtn: 'Export Plaintext .xlsx',
  errExportKeyRequired: 'Please enter or generate an encryption key',
  sources: {
    chrome: {
      title: 'Chrome / Edge Passwords',
      badge: 'Full Auto',
      desc: 'Imports name, URL, username, password & notes into Websites'
    },
    ardm: {
      title: 'Another Redis Desktop Manager',
      badge: 'Full Auto',
      desc: 'Decodes Base64 + JSON with auth password & SSH tunnel notes into Redis'
    },
    excel: {
      title: 'Excel Spreadsheet Import',
      badge: 'Plain & Encrypted',
      desc: 'Supports both plaintext and AES-GCM encrypted .xlsx exports (including MFA)'
    },
    finalshell: {
      title: 'FinalShell Connections',
      badge: 'Recursive + Auto Decrypt',
      desc: 'Select the whole export folder (recursive scan, preserves folders & decrypts passwords)'
    },
    navicat: {
      title: 'Navicat Connections',
      badge: '12+ Auto Decrypt',
      desc: 'Auto-decrypts Navicat 12+ passwords and preserves SSH tunnel notes into MySQL'
    }
  },
  settingsTitle: 'Security & Appearance',
  languageSection: 'Language / 界面语言',
  themeSection: 'Theme Style',
  securitySection: 'Security',
  autoLockLabel: 'Auto-Lock Timeout',
  autoLockDesc: 'Automatically locks vault on inactivity, screen lock, or sleep',
  autoLockNever: 'Never',
  autoLockMinutesOpt: (m, rec) => `${m} min${rec ? ' (Recommended)' : ''}`,
  screenProtectLabel: 'Anti-Screenshot Protection',
  screenProtectDesc: 'Prevents screen capture tools from recording window content',
  rememberMeTtlLabel: 'Quick-Unlock Sliding TTL',
  rememberMeTtlDesc: 'Auto-renews on each quick unlock; auto-purges cache once expired',
  rememberMeEnabledLabel: 'Remember Me (Active)',
  rememberMeEnabledDesc: 'Clears the local Windows DPAPI encrypted cache immediately',
  clearCacheBtn: 'Clear Cache',
  vaultFileSection: 'Vault File (Single-File SQLCipher 4 · Portable & Self-Rescuable)',
  locateInExplorer: 'Reveal in Explorer',
  switchDbFile: 'Switch .db File',
  ttlOptions: [
    { value: 30, label: '30 min' },
    { value: 60, label: '1 hour' },
    { value: 120, label: '2 hours (Recommended)' },
    { value: 240, label: '4 hours' },
    { value: 480, label: '8 hours' },
    { value: 1440, label: '24 hours' }
  ],
  copiedSecretCountdown: (label, sec) => `Copied "${label}" · Clearing clipboard in ${sec}s`,
  clearNow: 'Clear Now',
  noticeCopied: (label) => `Copied ${label}`,
  noticeCreatedGroup: (name) => `Created category "${name}"`,
  noticeSaved: (title) => `Saved "${title}"`,
  noticeUpdated: (title) => `Updated "${title}"`,
  noticeDeleted: (title) => `Deleted "${title}"`,
  labelUrl: 'URL',
  labelHostPort: 'Host:Port',
  labelHost: 'Host',
  labelUsername: 'Username',
  labelExportKey: 'Excel Encryption Key'
}

const I18nContext = createContext<{ lang: LanguageId; t: Translations }>({
  lang: 'zh',
  t: ZH
})

export const I18nProvider: React.FC<{ lang: LanguageId; children: React.ReactNode }> = ({
  lang,
  children
}) => {
  const value = { lang, t: lang === 'en' ? EN : ZH }
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): { lang: LanguageId; t: Translations } {
  return useContext(I18nContext)
}

/**
 * Display localized name for the built-in default groups without mutating DB values.
 */
export function localizeGroupName(name: string, lang: LanguageId): string {
  if (lang !== 'en') return name
  if (name === '网站') return 'Websites'
  if (name === '其他') return 'Other'
  return name
}
