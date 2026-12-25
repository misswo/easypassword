export type GroupType = 'web' | 'mysql' | 'ssh' | 'redis' | 'other'

export type ThemeId = 'cyber' | 'porcelain' | 'obsidian' | 'emerald'

export type LanguageId = 'zh' | 'en'

export interface VaultStatus {
  initialized: boolean
  unlocked: boolean
  dbPath: string
  rememberMeEnabled: boolean
  canAutoUnlock: boolean
  rememberMeMinutes: number
  rememberMeExpiresAt: number | null
  autoLockMinutes: number
  screenProtection: boolean
  theme: ThemeId
  language: LanguageId
}

export interface GroupRecord {
  id: number
  name: string
  type: GroupType
  sortOrder: number
  entryCount: number
  createdAt: number
}

// 渲染进程使用的条目摘要，不包含明文密码与原始 MFA 密钥
export interface EntrySummary {
  id: number
  groupId: number
  groupName: string
  groupType: GroupType
  title: string
  url: string
  host: string
  port: number | null
  username: string
  hasPassword: boolean
  hasTotp: boolean
  notes: string
  extraJson: string
  createdAt: number
  updatedAt: number
}

export interface TotpLiveCode {
  code: string
  remainingSeconds: number
  period: number
}

export interface MfaLiveItem {
  entryId: number
  groupId: number
  groupName: string
  groupType: GroupType
  title: string
  username: string
  url: string
  host: string
  code: string
  remainingSeconds: number
  period: number
}

export interface CreateEntryInput {
  groupId: number
  title: string
  url?: string
  host?: string
  port?: number | null
  username?: string
  password?: string
  totpInput?: string
  notes?: string
  extraJson?: string
}

export interface UpdateEntryInput {
  id: number
  groupId: number
  title: string
  url?: string
  host?: string
  port?: number | null
  username?: string
  // 留空 undefined 表示不修改原密码
  password?: string
  // undefined 不变；空串或 null 清除 MFA；非空更新 MFA
  totpInput?: string | null
  notes?: string
  extraJson?: string
}

export interface SearchEntriesParams {
  groupId?: number | null
  query?: string
}

export interface AppSettingsUpdate {
  theme?: ThemeId
  language?: LanguageId
  autoLockMinutes?: number
  screenProtection?: boolean
  rememberMeEnabled?: boolean
  rememberMeMinutes?: number
}

export interface ClipboardCountdownEvent {
  active: boolean
  label: string
  remainingSeconds: number
}

export interface ActionResult<T = void> {
  ok: boolean
  data?: T
  error?: string
}

export type ImportSource =
  | 'chrome_csv'
  | 'ardm_ano'
  | 'finalshell_dir'
  | 'finalshell_json'
  | 'navicat_ncx'
  | 'excel_xlsx'

export interface ImportResult {
  source: ImportSource
  importedCount: number
  skippedCount: number
  missingPasswordCount: number
  warnings: string[]
}

export interface ExportExcelResult {
  filePath: string
  exportedCount: number
}

export interface VaultBridgeApi {
  minimizeWindow: () => Promise<void>
  toggleMaximizeWindow: () => Promise<void>
  closeWindow: () => Promise<void>

  getStatus: () => Promise<VaultStatus>
  setupVault: (masterPassword: string, rememberMe: boolean) => Promise<ActionResult<VaultStatus>>
  unlockVault: (masterPassword: string, rememberMe: boolean) => Promise<ActionResult<VaultStatus>>
  unlockWithSavedKey: () => Promise<ActionResult<VaultStatus>>
  lockVault: () => Promise<ActionResult<VaultStatus>>
  selectVaultFile: () => Promise<ActionResult<VaultStatus>>
  revealVaultInFolder: () => Promise<void>

  updateSettings: (patch: AppSettingsUpdate) => Promise<ActionResult<VaultStatus>>
  notifyActivity: () => void

  listGroups: () => Promise<ActionResult<GroupRecord[]>>
  createGroup: (name: string, type: GroupType) => Promise<ActionResult<GroupRecord>>
  renameGroup: (id: number, name: string) => Promise<ActionResult<void>>
  deleteGroup: (id: number) => Promise<ActionResult<void>>

  searchEntries: (params: SearchEntriesParams) => Promise<ActionResult<EntrySummary[]>>
  createEntry: (input: CreateEntryInput) => Promise<ActionResult<EntrySummary>>
  updateEntry: (input: UpdateEntryInput) => Promise<ActionResult<EntrySummary>>
  deleteEntry: (id: number) => Promise<ActionResult<void>>

  copyEntryPassword: (id: number) => Promise<ActionResult<void>>
  copyPlainText: (text: string, label: string) => Promise<ActionResult<void>>
  clearClipboardNow: () => Promise<void>
  revealEntryPassword: (id: number) => Promise<ActionResult<{ password: string }>>

  getEntryTotpCode: (id: number) => Promise<ActionResult<TotpLiveCode | null>>
  listMfaLiveItems: () => Promise<ActionResult<MfaLiveItem[]>>
  copyEntryTotp: (id: number) => Promise<ActionResult<void>>

  importFromSource: (
    source: ImportSource,
    skipDuplicates: boolean,
    excelDecryptKey?: string
  ) => Promise<ActionResult<ImportResult>>
  exportToExcel: (encryptKey?: string) => Promise<ActionResult<ExportExcelResult>>

  onVaultLocked: (callback: (reason: string) => void) => () => void
  onClipboardCountdown: (callback: (event: ClipboardCountdownEvent) => void) => () => void
}
