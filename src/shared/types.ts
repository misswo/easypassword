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

/**
 * Entry data exposed to renderer.
 * Intentionally omits plaintext `password` so renderer never holds bulk secrets.
 */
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
  /** Optional Base32 secret or otpauth://totp/... URI */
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
  /** If omitted (undefined), keeps existing password unchanged */
  password?: string
  /** undefined = keep unchanged; '' or null = remove MFA; non-empty = set/replace MFA */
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
  // Window controls
  minimizeWindow: () => Promise<void>
  toggleMaximizeWindow: () => Promise<void>
  closeWindow: () => Promise<void>

  // Vault lifecycle
  getStatus: () => Promise<VaultStatus>
  setupVault: (masterPassword: string, rememberMe: boolean) => Promise<ActionResult<VaultStatus>>
  unlockVault: (masterPassword: string, rememberMe: boolean) => Promise<ActionResult<VaultStatus>>
  unlockWithSavedKey: () => Promise<ActionResult<VaultStatus>>
  lockVault: () => Promise<ActionResult<VaultStatus>>
  selectVaultFile: () => Promise<ActionResult<VaultStatus>>
  revealVaultInFolder: () => Promise<void>

  // Settings
  updateSettings: (patch: AppSettingsUpdate) => Promise<ActionResult<VaultStatus>>
  notifyActivity: () => void

  // Groups
  listGroups: () => Promise<ActionResult<GroupRecord[]>>
  createGroup: (name: string, type: GroupType) => Promise<ActionResult<GroupRecord>>
  renameGroup: (id: number, name: string) => Promise<ActionResult<void>>
  deleteGroup: (id: number) => Promise<ActionResult<void>>

  // Entries (no plaintext password in list/get)
  searchEntries: (params: SearchEntriesParams) => Promise<ActionResult<EntrySummary[]>>
  createEntry: (input: CreateEntryInput) => Promise<ActionResult<EntrySummary>>
  updateEntry: (input: UpdateEntryInput) => Promise<ActionResult<EntrySummary>>
  deleteEntry: (id: number) => Promise<ActionResult<void>>

  // Narrow secret operations (main process holds key)
  copyEntryPassword: (id: number) => Promise<ActionResult<void>>
  copyPlainText: (text: string, label: string) => Promise<ActionResult<void>>
  clearClipboardNow: () => Promise<void>
  revealEntryPassword: (id: number) => Promise<ActionResult<{ password: string }>>

  // MFA / TOTP (main process computes live codes; renderer never sees raw secret)
  getEntryTotpCode: (id: number) => Promise<ActionResult<TotpLiveCode | null>>
  listMfaLiveItems: () => Promise<ActionResult<MfaLiveItem[]>>
  copyEntryTotp: (id: number) => Promise<ActionResult<void>>

  // Import & Export (main process only — renderer never receives bulk plaintext)
  importFromSource: (
    source: ImportSource,
    skipDuplicates: boolean,
    excelDecryptKey?: string
  ) => Promise<ActionResult<ImportResult>>
  exportToExcel: (encryptKey?: string) => Promise<ActionResult<ExportExcelResult>>

  // Push events from main
  onVaultLocked: (callback: (reason: string) => void) => () => void
  onClipboardCountdown: (callback: (event: ClipboardCountdownEvent) => void) => () => void
}
