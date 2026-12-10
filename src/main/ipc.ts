import fs from 'fs'
import path from 'path'
import { BrowserWindow, dialog, ipcMain, shell } from 'electron'
import type {
  ActionResult,
  AppSettingsUpdate,
  CreateEntryInput,
  EntrySummary,
  ExportExcelResult,
  GroupRecord,
  GroupType,
  ImportResult,
  ImportSource,
  MfaLiveItem,
  SearchEntriesParams,
  TotpLiveCode,
  UpdateEntryInput,
  VaultStatus
} from '../shared/types'
import { VaultDatabase } from './database'
import {
  collectFinalShellDirFiles,
  parseArdmAno,
  parseChromeCsv,
  parseExcelFile,
  parseFinalShellFiles,
  parseNavicatNcx,
  writeEntriesToExcel
} from './importers'
import { AutoLockMonitor, ConfigStore, SecureClipboardManager } from './security'

export interface IpcDependencies {
  db: VaultDatabase
  configStore: ConfigStore
  clipboardManager: SecureClipboardManager
  autoLockMonitor: AutoLockMonitor
  getMainWindow: () => BrowserWindow | null
  applyWindowSecurity: (enabled: boolean) => void
}

function fail<T = void>(err: unknown): ActionResult<T> {
  const message = err instanceof Error ? err.message : String(err)
  return { ok: false, error: message }
}

export function buildVaultStatus(db: VaultDatabase, configStore: ConfigStore): VaultStatus {
  // Check & auto-purge expired key before reading config
  const canAutoUnlock = configStore.hasSavedKey()
  const cfg = configStore.get()
  return {
    initialized: fs.existsSync(cfg.dbPath),
    unlocked: db.isUnlocked(),
    dbPath: cfg.dbPath,
    rememberMeEnabled: cfg.rememberMeEnabled,
    canAutoUnlock,
    rememberMeMinutes: cfg.rememberMeMinutes,
    rememberMeExpiresAt: canAutoUnlock ? cfg.rememberMeExpiresAt : null,
    autoLockMinutes: cfg.autoLockMinutes,
    screenProtection: cfg.screenProtection,
    theme: cfg.theme,
    language: cfg.language
  }
}

export function registerIpcHandlers(deps: IpcDependencies): {
  lockWithReason: (reason?: string) => VaultStatus
} {
  const { db, configStore, clipboardManager, autoLockMonitor, getMainWindow, applyWindowSecurity } =
    deps

  const lockWithReason = (reason?: string): VaultStatus => {
    db.close()
    clipboardManager.clearNow()
    const status = buildVaultStatus(db, configStore)
    if (reason) {
      const win = getMainWindow()
      if (win && !win.isDestroyed()) {
        win.webContents.send('vault:locked', reason)
      }
    }
    return status
  }

  // -------------------- Window Controls --------------------
  ipcMain.handle('window:minimize', () => {
    getMainWindow()?.minimize()
  })

  ipcMain.handle('window:toggle-maximize', () => {
    const win = getMainWindow()
    if (!win) return
    if (win.isMaximized()) {
      win.unmaximize()
    } else {
      win.maximize()
    }
  })

  ipcMain.handle('window:close', () => {
    getMainWindow()?.close()
  })

  // -------------------- Vault Lifecycle --------------------
  ipcMain.handle('vault:status', (): VaultStatus => {
    return buildVaultStatus(db, configStore)
  })

  ipcMain.handle(
    'vault:setup',
    (_event, masterPassword: string, rememberMe: boolean): ActionResult<VaultStatus> => {
      try {
        if (!masterPassword || masterPassword.length < 6) {
          return { ok: false, error: '为了安全，主密码请至少设置 6 位字符' }
        }
        const cfg = configStore.get()
        db.createVault(cfg.dbPath, masterPassword)
        if (rememberMe) {
          configStore.saveMasterKey(masterPassword)
        } else {
          configStore.clearSavedKey()
        }
        autoLockMonitor.touch()
        return { ok: true, data: buildVaultStatus(db, configStore) }
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle(
    'vault:unlock',
    (_event, masterPassword: string, rememberMe: boolean): ActionResult<VaultStatus> => {
      try {
        const cfg = configStore.get()
        db.openVault(cfg.dbPath, masterPassword)
        if (rememberMe) {
          configStore.saveMasterKey(masterPassword)
        } else {
          configStore.clearSavedKey()
        }
        autoLockMonitor.touch()
        return { ok: true, data: buildVaultStatus(db, configStore) }
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle('vault:unlock-saved', (): ActionResult<VaultStatus> => {
    try {
      const savedKey = configStore.readSavedMasterKey()
      if (!savedKey) {
        return { ok: false, error: '本机记住我已过期或未开启，请重新输入主密码' }
      }
      const cfg = configStore.get()
      db.openVault(cfg.dbPath, savedKey)
      // Sliding expiration: renew TTL on each successful one-click unlock
      configStore.renewSavedKeyExpiry()
      autoLockMonitor.touch()
      return { ok: true, data: buildVaultStatus(db, configStore) }
    } catch (err) {
      configStore.clearSavedKey()
      return fail(err)
    }
  })

  ipcMain.handle('vault:lock', (): ActionResult<VaultStatus> => {
    return { ok: true, data: lockWithReason() }
  })

  ipcMain.handle('vault:select-file', async (): Promise<ActionResult<VaultStatus>> => {
    try {
      const win = getMainWindow()
      const result = await dialog.showOpenDialog(win ?? undefined, {
        title: '选择已有的加密金库文件 (.db)',
        filters: [{ name: 'SQLCipher Vault', extensions: ['db', 'sqlite', 'sqlite3'] }],
        properties: ['openFile']
      })
      if (result.canceled || result.filePaths.length === 0) {
        return { ok: true, data: buildVaultStatus(db, configStore) }
      }
      lockWithReason()
      configStore.setDbPath(result.filePaths[0])
      return { ok: true, data: buildVaultStatus(db, configStore) }
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('vault:reveal-file', () => {
    const cfg = configStore.get()
    if (fs.existsSync(cfg.dbPath)) {
      shell.showItemInFolder(cfg.dbPath)
    }
  })

  // -------------------- Settings & Activity --------------------
  ipcMain.handle(
    'settings:update',
    (_event, patch: AppSettingsUpdate): ActionResult<VaultStatus> => {
      try {
        const updated = configStore.updateSettings(patch)
        applyWindowSecurity(updated.screenProtection)
        autoLockMonitor.touch()
        return { ok: true, data: buildVaultStatus(db, configStore) }
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.on('vault:activity', () => {
    autoLockMonitor.touch()
  })

  // -------------------- Groups --------------------
  ipcMain.handle('groups:list', (): ActionResult<GroupRecord[]> => {
    try {
      autoLockMonitor.touch()
      return { ok: true, data: db.listGroups() }
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle(
    'groups:create',
    (_event, name: string, type: GroupType): ActionResult<GroupRecord> => {
      try {
        autoLockMonitor.touch()
        return { ok: true, data: db.createGroup(name, type) }
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle('groups:rename', (_event, id: number, name: string): ActionResult<void> => {
    try {
      autoLockMonitor.touch()
      db.renameGroup(id, name)
      return { ok: true }
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('groups:delete', (_event, id: number): ActionResult<void> => {
    try {
      autoLockMonitor.touch()
      db.deleteGroup(id)
      return { ok: true }
    } catch (err) {
      return fail(err)
    }
  })

  // -------------------- Entries --------------------
  ipcMain.handle(
    'entries:search',
    (_event, params: SearchEntriesParams): ActionResult<EntrySummary[]> => {
      try {
        autoLockMonitor.touch()
        return { ok: true, data: db.searchEntries(params ?? {}) }
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle(
    'entries:create',
    (_event, input: CreateEntryInput): ActionResult<EntrySummary> => {
      try {
        autoLockMonitor.touch()
        return { ok: true, data: db.createEntry(input) }
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle(
    'entries:update',
    (_event, input: UpdateEntryInput): ActionResult<EntrySummary> => {
      try {
        autoLockMonitor.touch()
        return { ok: true, data: db.updateEntry(input) }
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle('entries:delete', (_event, id: number): ActionResult<void> => {
    try {
      autoLockMonitor.touch()
      db.deleteEntry(id)
      return { ok: true }
    } catch (err) {
      return fail(err)
    }
  })

  // -------------------- Narrow Secret Operations --------------------
  ipcMain.handle('secret:copy-password', (_event, id: number): ActionResult<void> => {
    try {
      autoLockMonitor.touch()
      const row = db.getEntrySecret(id)
      if (!row) return { ok: false, error: '条目不存在' }
      if (!row.password) return { ok: false, error: '该条目未设置密码' }
      clipboardManager.copySecret(row.password, row.title, 30)
      return { ok: true }
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('secret:copy-plain', (_event, text: string): ActionResult<void> => {
    try {
      autoLockMonitor.touch()
      clipboardManager.copyPlainText(text)
      return { ok: true }
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('secret:clear-clipboard', () => {
    clipboardManager.clearNow()
  })

  ipcMain.handle(
    'secret:reveal-password',
    (_event, id: number): ActionResult<{ password: string }> => {
      try {
        autoLockMonitor.touch()
        const row = db.getEntrySecret(id)
        if (!row) return { ok: false, error: '条目不存在' }
        return { ok: true, data: { password: row.password } }
      } catch (err) {
        return fail(err)
      }
    }
  )

  // -------------------- MFA / TOTP (Main Process Only) --------------------
  ipcMain.handle(
    'mfa:get-code',
    (_event, id: number): ActionResult<TotpLiveCode | null> => {
      try {
        autoLockMonitor.touch()
        return { ok: true, data: db.getEntryTotpCode(id) }
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle('mfa:list-live', (): ActionResult<MfaLiveItem[]> => {
    try {
      autoLockMonitor.touch()
      return { ok: true, data: db.listMfaLiveItems() }
    } catch (err) {
      return fail(err)
    }
  })

  ipcMain.handle('mfa:copy-code', (_event, id: number): ActionResult<void> => {
    try {
      autoLockMonitor.touch()
      const res = db.getEntryTotpForCopy(id)
      if (!res) return { ok: false, error: '该条目未配置 MFA 验证码' }
      clipboardManager.copySecret(res.code, `${res.title} · MFA`, 30)
      return { ok: true }
    } catch (err) {
      return fail(err)
    }
  })

  // -------------------- Import & Export (Main Process Only) --------------------
  ipcMain.handle(
    'transfer:import',
    async (
      _event,
      source: ImportSource,
      skipDuplicates: boolean,
      excelDecryptKey?: string
    ): Promise<ActionResult<ImportResult>> => {
      try {
        if (!db.isUnlocked()) return { ok: false, error: '请先解锁金库' }
        autoLockMonitor.touch()

        const win = getMainWindow()
        const dialogConfig: Record<
          ImportSource,
          { title: string; filters?: Electron.FileFilter[]; multi?: boolean; directory?: boolean }
        > = {
          chrome_csv: {
            title: '选择 Chrome 导出的密码 CSV 文件',
            filters: [{ name: 'CSV 文件', extensions: ['csv'] }]
          },
          ardm_ano: {
            title: '选择 Another Redis Desktop Manager 导出的 .ano 文件',
            filters: [{ name: 'ARDM 连接文件', extensions: ['ano', 'json'] }]
          },
          finalshell_dir: {
            title: '选择 FinalShell 导出的根目录（将递归扫描所有子目录）',
            directory: true
          },
          finalshell_json: {
            title: '选择 FinalShell 连接 JSON 文件（可多选）',
            filters: [{ name: 'JSON 文件', extensions: ['json'] }],
            multi: true
          },
          navicat_ncx: {
            title: '选择 Navicat 导出的 .ncx 连接文件',
            filters: [{ name: 'Navicat 连接文件', extensions: ['ncx', 'xml'] }]
          },
          excel_xlsx: {
            title: '选择要导入的 Excel (.xlsx) 文件',
            filters: [{ name: 'Excel 表格', extensions: ['xlsx'] }]
          }
        }

        const cfg = dialogConfig[source]
        const picked = await dialog.showOpenDialog(win ?? undefined, {
          title: cfg.title,
          filters: cfg.filters,
          properties: cfg.directory
            ? ['openDirectory']
            : cfg.multi
              ? ['openFile', 'multiSelections']
              : ['openFile']
        })

        if (picked.canceled || picked.filePaths.length === 0) {
          return {
            ok: true,
            data: {
              source,
              importedCount: 0,
              skippedCount: 0,
              missingPasswordCount: 0,
              warnings: ['已取消选择']
            }
          }
        }

        let bundle
        if (source === 'chrome_csv') {
          bundle = parseChromeCsv(fs.readFileSync(picked.filePaths[0], 'utf-8'))
        } else if (source === 'ardm_ano') {
          bundle = parseArdmAno(fs.readFileSync(picked.filePaths[0], 'utf-8'))
        } else if (source === 'finalshell_dir') {
          const files = collectFinalShellDirFiles(picked.filePaths[0])
          bundle = parseFinalShellFiles(files)
        } else if (source === 'finalshell_json') {
          const files = picked.filePaths.map((p) => ({
            fileName: path.basename(p),
            content: fs.readFileSync(p, 'utf-8')
          }))
          bundle = parseFinalShellFiles(files)
        } else if (source === 'navicat_ncx') {
          bundle = parseNavicatNcx(fs.readFileSync(picked.filePaths[0], 'utf-8'))
        } else {
          bundle = await parseExcelFile(picked.filePaths[0], excelDecryptKey)
        }

        const stats = db.bulkImportEntries(bundle.entries, skipDuplicates)
        autoLockMonitor.touch()
        return {
          ok: true,
          data: {
            source,
            importedCount: stats.importedCount,
            skippedCount: stats.skippedCount,
            missingPasswordCount: stats.missingPasswordCount,
            warnings: bundle.warnings
          }
        }
      } catch (err) {
        return fail(err)
      }
    }
  )

  ipcMain.handle(
    'transfer:export-excel',
    async (_event, encryptKey?: string): Promise<ActionResult<ExportExcelResult>> => {
      try {
        if (!db.isUnlocked()) return { ok: false, error: '请先解锁金库' }
        autoLockMonitor.touch()

        const cleanKey = (encryptKey ?? '').trim()
        const win = getMainWindow()
        const dateStamp = new Date().toISOString().slice(0, 10)
        const saveRes = await dialog.showSaveDialog(win ?? undefined, {
          title: cleanKey
            ? '导出为加密密码 Excel 表格 (.xlsx)'
            : '导出为 Excel 表格（注意：密码为明文）',
          defaultPath: cleanKey
            ? `EasyPassword-encrypted-${dateStamp}.xlsx`
            : `EasyPassword-plaintext-${dateStamp}.xlsx`,
          filters: [{ name: 'Excel 表格', extensions: ['xlsx'] }]
        })

        if (saveRes.canceled || !saveRes.filePath) {
          return { ok: false, error: '已取消导出' }
        }

        const rows = db.exportAllEntriesForExcel()
        const exportedCount = await writeEntriesToExcel(saveRes.filePath, rows, cleanKey || undefined)
        autoLockMonitor.touch()
        return {
          ok: true,
          data: {
            filePath: saveRes.filePath,
            exportedCount
          }
        }
      } catch (err) {
        return fail(err)
      }
    }
  )

  return { lockWithReason }
}
