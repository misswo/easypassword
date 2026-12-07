import { join } from 'path'
import { app, BrowserWindow, powerMonitor, shell } from 'electron'
import { VaultDatabase } from './database'
import { registerIpcHandlers } from './ipc'
import { AutoLockMonitor, ConfigStore, SecureClipboardManager } from './security'

let mainWindow: BrowserWindow | null = null

const db = new VaultDatabase()
let configStore: ConfigStore
let clipboardManager: SecureClipboardManager
let autoLockMonitor: AutoLockMonitor
let lockWithReason: (reason?: string) => void = () => {}

function applyWindowSecurity(enabled: boolean): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setContentProtection(enabled)
  }
}

function createWindow(): void {
  const cfg = configStore.get()

  const iconPath = app.isPackaged
    ? join(process.resourcesPath, 'app.asar', 'build', 'icon.png')
    : join(__dirname, '../../build/icon.png')

  mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 920,
    minHeight: 620,
    frame: false,
    show: false,
    icon: iconPath,
    backgroundColor:
      cfg.theme === 'porcelain' ? '#f6f7f9' : cfg.theme === 'cyber' ? '#070914' : '#0c0e13',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  })

  // Anti-screenshot / screen-capture protection
  applyWindowSecurity(cfg.screenProtection)

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
  })

  // Open external links safely in default browser rather than inside Electron
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

app.whenReady().then(() => {
  configStore = new ConfigStore()

  clipboardManager = new SecureClipboardManager((event) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('clipboard:countdown', event)
    }
  })

  autoLockMonitor = new AutoLockMonitor(
    () => configStore.get().autoLockMinutes,
    () => db.isUnlocked(),
    (reason) => lockWithReason(reason)
  )

  const ipc = registerIpcHandlers({
    db,
    configStore,
    clipboardManager,
    autoLockMonitor,
    getMainWindow: () => mainWindow,
    applyWindowSecurity
  })
  lockWithReason = ipc.lockWithReason
  autoLockMonitor.start()

  // Lock immediately on OS screen lock or sleep
  powerMonitor.on('lock-screen', () => {
    if (db.isUnlocked()) lockWithReason('系统锁屏，金库已自动锁定')
  })
  powerMonitor.on('suspend', () => {
    if (db.isUnlocked()) lockWithReason('系统休眠，金库已自动锁定')
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow()
    }
  })
})

app.on('before-quit', () => {
  autoLockMonitor?.stop()
  clipboardManager?.clearNow()
  db.close()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
