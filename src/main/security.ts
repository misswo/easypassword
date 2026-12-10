import fs from 'fs'
import path from 'path'
import { app, clipboard, safeStorage } from 'electron'
import type { AppSettingsUpdate, ClipboardCountdownEvent, LanguageId, ThemeId } from '../shared/types'

export interface PersistedConfig {
  dbPath: string
  theme: ThemeId
  language: LanguageId
  uiThemeMigratedToCyber: boolean
  autoLockMinutes: number
  screenProtection: boolean
  rememberMeEnabled: boolean
  rememberMeMinutes: number
  rememberMeExpiresAt: number | null
  encryptedKeyBase64: string | null
}

export class ConfigStore {
  private readonly configPath: string
  private config: PersistedConfig

  constructor() {
    const userData = app.getPath('userData')
    this.configPath = path.join(userData, 'easypassword-config.json')
    this.config = this.load()
  }

  private getDefaultConfig(): PersistedConfig {
    return {
      dbPath: path.join(app.getPath('userData'), 'vault.db'),
      theme: 'cyber',
      language: 'zh',
      uiThemeMigratedToCyber: true,
      autoLockMinutes: 5,
      screenProtection: true,
      rememberMeEnabled: false,
      rememberMeMinutes: 120,
      rememberMeExpiresAt: null,
      encryptedKeyBase64: null
    }
  }

  private load(): PersistedConfig {
    const defaults = this.getDefaultConfig()
    try {
      if (!fs.existsSync(this.configPath)) {
        return defaults
      }
      const raw = JSON.parse(fs.readFileSync(this.configPath, 'utf-8')) as Partial<PersistedConfig>
      const alreadyMigrated = raw.uiThemeMigratedToCyber === true
      const loadedTheme: ThemeId = !alreadyMigrated
        ? 'cyber'
        : raw.theme === 'cyber' ||
            raw.theme === 'porcelain' ||
            raw.theme === 'obsidian' ||
            raw.theme === 'emerald'
          ? raw.theme
          : defaults.theme
      const cfg: PersistedConfig = {
        dbPath: typeof raw.dbPath === 'string' && raw.dbPath.trim() ? raw.dbPath : defaults.dbPath,
        theme: loadedTheme,
        language: raw.language === 'en' || raw.language === 'zh' ? raw.language : defaults.language,
        uiThemeMigratedToCyber: true,
        autoLockMinutes:
          typeof raw.autoLockMinutes === 'number' && raw.autoLockMinutes >= 0
            ? raw.autoLockMinutes
            : defaults.autoLockMinutes,
        screenProtection:
          typeof raw.screenProtection === 'boolean' ? raw.screenProtection : defaults.screenProtection,
        rememberMeEnabled:
          typeof raw.rememberMeEnabled === 'boolean' ? raw.rememberMeEnabled : false,
        rememberMeMinutes:
          typeof raw.rememberMeMinutes === 'number' && raw.rememberMeMinutes >= 10
            ? Math.min(raw.rememberMeMinutes, 1440)
            : defaults.rememberMeMinutes,
        rememberMeExpiresAt:
          typeof raw.rememberMeExpiresAt === 'number' ? raw.rememberMeExpiresAt : null,
        encryptedKeyBase64:
          typeof raw.encryptedKeyBase64 === 'string' ? raw.encryptedKeyBase64 : null
      }
      if (!alreadyMigrated) {
        this.config = cfg
        this.save()
      }
      return cfg
    } catch {
      return defaults
    }
  }

  private save(): void {
    fs.mkdirSync(path.dirname(this.configPath), { recursive: true })
    fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2), 'utf-8')
  }

  public get(): PersistedConfig {
    return { ...this.config }
  }

  public setDbPath(newPath: string): void {
    this.config.dbPath = newPath
    // Switching vault files clears any remembered key bound to the previous vault
    this.config.encryptedKeyBase64 = null
    this.config.rememberMeExpiresAt = null
    this.save()
  }

  public updateSettings(patch: AppSettingsUpdate): PersistedConfig {
    if (patch.theme) this.config.theme = patch.theme
    if (patch.language === 'zh' || patch.language === 'en') this.config.language = patch.language
    if (typeof patch.autoLockMinutes === 'number' && patch.autoLockMinutes >= 0) {
      this.config.autoLockMinutes = Math.min(patch.autoLockMinutes, 120)
    }
    if (typeof patch.screenProtection === 'boolean') {
      this.config.screenProtection = patch.screenProtection
    }
    if (typeof patch.rememberMeMinutes === 'number' && patch.rememberMeMinutes >= 10) {
      this.config.rememberMeMinutes = Math.min(patch.rememberMeMinutes, 1440)
      // If a valid cached key exists, recalculate its sliding expiry immediately
      if (this.config.encryptedKeyBase64 && this.config.rememberMeEnabled) {
        this.config.rememberMeExpiresAt = Date.now() + this.config.rememberMeMinutes * 60_000
      }
    }
    if (typeof patch.rememberMeEnabled === 'boolean') {
      this.config.rememberMeEnabled = patch.rememberMeEnabled
      if (!patch.rememberMeEnabled) {
        this.config.encryptedKeyBase64 = null
        this.config.rememberMeExpiresAt = null
      }
    }
    this.save()
    return this.get()
  }

  public canUseSafeStorage(): boolean {
    try {
      return safeStorage.isEncryptionAvailable()
    } catch {
      return false
    }
  }

  public hasSavedKey(): boolean {
    if (!this.config.rememberMeEnabled || !this.config.encryptedKeyBase64 || !this.canUseSafeStorage()) {
      return false
    }
    if (
      this.config.rememberMeExpiresAt === null ||
      Date.now() >= this.config.rememberMeExpiresAt
    ) {
      // Auto-purge expired credential from disk
      this.clearSavedKey()
      return false
    }
    return true
  }

  public saveMasterKey(masterPassword: string): void {
    if (!this.canUseSafeStorage()) {
      throw new Error('当前系统不支持安全凭据加密存储')
    }
    const encrypted = safeStorage.encryptString(masterPassword)
    this.config.rememberMeEnabled = true
    this.config.encryptedKeyBase64 = encrypted.toString('base64')
    this.config.rememberMeExpiresAt = Date.now() + this.config.rememberMeMinutes * 60_000
    this.save()
  }

  public renewSavedKeyExpiry(): void {
    if (this.config.rememberMeEnabled && this.config.encryptedKeyBase64) {
      this.config.rememberMeExpiresAt = Date.now() + this.config.rememberMeMinutes * 60_000
      this.save()
    }
  }

  public clearSavedKey(): void {
    this.config.rememberMeEnabled = false
    this.config.encryptedKeyBase64 = null
    this.config.rememberMeExpiresAt = null
    this.save()
  }

  public readSavedMasterKey(): string | null {
    if (!this.hasSavedKey() || !this.config.encryptedKeyBase64) return null
    try {
      const buf = Buffer.from(this.config.encryptedKeyBase64, 'base64')
      return safeStorage.decryptString(buf)
    } catch {
      this.clearSavedKey()
      return null
    }
  }
}

export class SecureClipboardManager {
  private timer: NodeJS.Timeout | null = null
  private remainingSeconds = 0
  private lastSecretText: string | null = null
  private currentLabel = ''
  private readonly onUpdate: (event: ClipboardCountdownEvent) => void

  constructor(onUpdate: (event: ClipboardCountdownEvent) => void) {
    this.onUpdate = onUpdate
  }

  public copySecret(secret: string, label: string, ttlSeconds = 30): void {
    this.stopTimerOnly()
    clipboard.writeText(secret)
    this.lastSecretText = secret
    this.currentLabel = label
    this.remainingSeconds = ttlSeconds

    this.onUpdate({
      active: true,
      label: this.currentLabel,
      remainingSeconds: this.remainingSeconds
    })

    this.timer = setInterval(() => {
      this.remainingSeconds -= 1
      if (this.remainingSeconds <= 0) {
        this.clearNow()
      } else {
        this.onUpdate({
          active: true,
          label: this.currentLabel,
          remainingSeconds: this.remainingSeconds
        })
      }
    }, 1000)
  }

  public copyPlainText(text: string): void {
    clipboard.writeText(text)
  }

  public clearNow(): void {
    this.stopTimerOnly()
    if (this.lastSecretText !== null) {
      try {
        if (clipboard.readText() === this.lastSecretText) {
          clipboard.clear()
        }
      } catch {
        // ignore clipboard read errors
      }
      this.lastSecretText = null
    }
    this.remainingSeconds = 0
    this.currentLabel = ''
    this.onUpdate({
      active: false,
      label: '',
      remainingSeconds: 0
    })
  }

  private stopTimerOnly(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }
}

export class AutoLockMonitor {
  private lastActivityAt = Date.now()
  private timer: NodeJS.Timeout | null = null

  constructor(
    private readonly getTimeoutMinutes: () => number,
    private readonly isUnlocked: () => boolean,
    private readonly triggerLock: (reason: string) => void
  ) {}

  public start(): void {
    if (this.timer) return
    this.timer = setInterval(() => {
      const minutes = this.getTimeoutMinutes()
      if (!this.isUnlocked() || minutes <= 0) return
      const elapsedMs = Date.now() - this.lastActivityAt
      if (elapsedMs >= minutes * 60_000) {
        this.triggerLock(`已闲置 ${minutes} 分钟，金库已自动锁定`)
      }
    }, 10_000)
  }

  public touch(): void {
    this.lastActivityAt = Date.now()
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
    }
  }
}
