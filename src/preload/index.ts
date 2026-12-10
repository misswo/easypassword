import { contextBridge, ipcRenderer } from 'electron'
import type {
  AppSettingsUpdate,
  ClipboardCountdownEvent,
  CreateEntryInput,
  GroupType,
  ImportSource,
  SearchEntriesParams,
  UpdateEntryInput,
  VaultBridgeApi
} from '../shared/types'

const vaultApi: VaultBridgeApi = {
  // Window controls
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.invoke('window:toggle-maximize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),

  // Vault lifecycle
  getStatus: () => ipcRenderer.invoke('vault:status'),
  setupVault: (masterPassword: string, rememberMe: boolean) =>
    ipcRenderer.invoke('vault:setup', masterPassword, rememberMe),
  unlockVault: (masterPassword: string, rememberMe: boolean) =>
    ipcRenderer.invoke('vault:unlock', masterPassword, rememberMe),
  unlockWithSavedKey: () => ipcRenderer.invoke('vault:unlock-saved'),
  lockVault: () => ipcRenderer.invoke('vault:lock'),
  selectVaultFile: () => ipcRenderer.invoke('vault:select-file'),
  revealVaultInFolder: () => ipcRenderer.invoke('vault:reveal-file'),

  // Settings & activity
  updateSettings: (patch: AppSettingsUpdate) => ipcRenderer.invoke('settings:update', patch),
  notifyActivity: () => ipcRenderer.send('vault:activity'),

  // Groups
  listGroups: () => ipcRenderer.invoke('groups:list'),
  createGroup: (name: string, type: GroupType) => ipcRenderer.invoke('groups:create', name, type),
  renameGroup: (id: number, name: string) => ipcRenderer.invoke('groups:rename', id, name),
  deleteGroup: (id: number) => ipcRenderer.invoke('groups:delete', id),

  // Entries
  searchEntries: (params: SearchEntriesParams) => ipcRenderer.invoke('entries:search', params),
  createEntry: (input: CreateEntryInput) => ipcRenderer.invoke('entries:create', input),
  updateEntry: (input: UpdateEntryInput) => ipcRenderer.invoke('entries:update', input),
  deleteEntry: (id: number) => ipcRenderer.invoke('entries:delete', id),

  // Narrow secret operations
  copyEntryPassword: (id: number) => ipcRenderer.invoke('secret:copy-password', id),
  copyPlainText: (text: string, label: string) =>
    ipcRenderer.invoke('secret:copy-plain', text, label),
  clearClipboardNow: () => ipcRenderer.invoke('secret:clear-clipboard'),
  revealEntryPassword: (id: number) => ipcRenderer.invoke('secret:reveal-password', id),

  // MFA / TOTP
  getEntryTotpCode: (id: number) => ipcRenderer.invoke('mfa:get-code', id),
  listMfaLiveItems: () => ipcRenderer.invoke('mfa:list-live'),
  copyEntryTotp: (id: number) => ipcRenderer.invoke('mfa:copy-code', id),

  // Import & Export
  importFromSource: (source: ImportSource, skipDuplicates: boolean, excelDecryptKey?: string) =>
    ipcRenderer.invoke('transfer:import', source, skipDuplicates, excelDecryptKey),
  exportToExcel: (encryptKey?: string) => ipcRenderer.invoke('transfer:export-excel', encryptKey),

  // Push events
  onVaultLocked: (callback: (reason: string) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, reason: string) => callback(reason)
    ipcRenderer.on('vault:locked', handler)
    return () => ipcRenderer.removeListener('vault:locked', handler)
  },
  onClipboardCountdown: (callback: (event: ClipboardCountdownEvent) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, payload: ClipboardCountdownEvent) =>
      callback(payload)
    ipcRenderer.on('clipboard:countdown', handler)
    return () => ipcRenderer.removeListener('clipboard:countdown', handler)
  }
}

contextBridge.exposeInMainWorld('vault', vaultApi)
