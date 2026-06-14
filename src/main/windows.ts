import { BrowserWindow, shell } from 'electron'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { store } from './store'

export function createMainWindow(): BrowserWindow {
  const bounds = store.get('windowBounds')
  const win = new BrowserWindow({
    width: bounds?.width ?? 1280,
    height: bounds?.height ?? 832,
    x: bounds?.x,
    y: bounds?.y,
    minWidth: 900,
    minHeight: 640,
    backgroundColor: '#0a0e1a',
    show: false,
    title: 'Zenith Goals',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  win.on('ready-to-show', () => win.show())

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  const saveBounds = (): void => {
    if (win.isDestroyed() || win.isMinimized()) return
    store.set('windowBounds', win.getBounds())
  }
  win.on('resize', saveBounds)
  win.on('move', saveBounds)

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}
