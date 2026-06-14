import { app, BrowserWindow, ipcMain, dialog, protocol } from 'electron'
import { readFile } from 'fs/promises'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { IPC } from '../shared/ipc-contract'
import { createMainWindow } from './windows'
import { buildMenu } from './menu'
import { registerFileHandlers } from './ipc/fileHandlers'
import { registerPdfHandlers } from './ipc/pdfHandlers'
import {
  registerAssetProtocol,
  registerAttachmentHandlers,
  setCurrentFile
} from './ipc/attachments'
import { addRecent } from './ipc/recentFiles'

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'gsv-asset',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
  }
])

let mainWindow: BrowserWindow | null = null
let isDirty = false
let allowClose = false
let pendingOpenPath: string | null = null

function fileFromArgv(argv: string[]): string | null {
  const candidates = argv.slice(1).filter((a) => !a.startsWith('--') && /\.(gsmd|md)$/i.test(a))
  return candidates.length ? candidates[candidates.length - 1] : null
}

async function sendOpenedFile(win: BrowserWindow, path: string): Promise<void> {
  try {
    const text = await readFile(path, 'utf8')
    addRecent(path)
    setCurrentFile(path)
    buildMenu()
    win.webContents.send(IPC.appOpenedFile, { path, text })
  } catch {
    /* ignore unreadable file */
  }
}

function attachCloseGuard(win: BrowserWindow): void {
  win.on('close', (e) => {
    if (allowClose || !isDirty) return
    e.preventDefault()
    const choice = dialog.showMessageBoxSync(win, {
      type: 'warning',
      buttons: ['Save', "Don't Save", 'Cancel'],
      defaultId: 0,
      cancelId: 2,
      message: 'Save changes before closing?',
      detail: 'Your project has unsaved changes.'
    })
    if (choice === 2) return
    if (choice === 1) {
      allowClose = true
      win.close()
      return
    }
    // Save: delegate to renderer, which calls confirmClose() on success.
    win.webContents.send(IPC.appRequestSaveClose)
  })
  win.on('closed', () => {
    if (win === mainWindow) mainWindow = null
    allowClose = false
  })
}

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', (_e, argv) => {
    const path = fileFromArgv(argv)
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.focus()
      if (path) void sendOpenedFile(mainWindow, path)
    }
  })

  app.on('open-file', (e, path) => {
    e.preventDefault()
    if (mainWindow) void sendOpenedFile(mainWindow, path)
    else pendingOpenPath = path
  })

  app.whenReady().then(() => {
    electronApp.setAppUserModelId('com.terence.zenithgoals')

    ipcMain.on(IPC.appSetDirty, (_e, d: boolean) => {
      isDirty = !!d
    })
    ipcMain.on(IPC.appConfirmClose, () => {
      allowClose = true
      mainWindow?.close()
    })

    registerAssetProtocol()
    registerFileHandlers()
    registerPdfHandlers()
    registerAttachmentHandlers()
    buildMenu()

    mainWindow = createMainWindow()
    attachCloseGuard(mainWindow)

    app.on('browser-window-focus', () => buildMenu())
    app.on('browser-window-created', (_e, win) => optimizer.watchWindowShortcuts(win))

    mainWindow.webContents.once('did-finish-load', () => {
      const argvPath = pendingOpenPath ?? fileFromArgv(process.argv)
      if (argvPath && mainWindow) void sendOpenedFile(mainWindow, argvPath)
      pendingOpenPath = null
    })

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        mainWindow = createMainWindow()
        attachCloseGuard(mainWindow)
      }
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
}
