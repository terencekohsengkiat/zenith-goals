import { Menu, BrowserWindow, type MenuItemConstructorOptions } from 'electron'
import { IPC, type MenuCommand } from '../shared/ipc-contract'
import { getRecent } from './ipc/recentFiles'

function focused(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0] ?? null
}

function send(cmd: MenuCommand): void {
  focused()?.webContents.send(IPC.menuCommand, cmd)
}

export function buildMenu(): void {
  const isMac = process.platform === 'darwin'
  const recent = getRecent()

  const recentItems: MenuItemConstructorOptions[] = recent.length
    ? recent.map((r) => ({
        label: r.name,
        click: () => focused()?.webContents.send(IPC.menuOpenRecent, r.path)
      }))
    : [{ label: 'No recent files', enabled: false }]

  const template: MenuItemConstructorOptions[] = [
    ...(isMac ? ([{ role: 'appMenu' }] as MenuItemConstructorOptions[]) : []),
    {
      label: 'File',
      submenu: [
        { label: 'New', accelerator: 'CmdOrCtrl+N', click: () => send('new') },
        { label: 'Open…', accelerator: 'CmdOrCtrl+O', click: () => send('open') },
        { label: 'Open Recent', submenu: recentItems },
        { type: 'separator' },
        { label: 'Save', accelerator: 'CmdOrCtrl+S', click: () => send('save') },
        { label: 'Save As…', accelerator: 'CmdOrCtrl+Shift+S', click: () => send('saveAs') },
        { type: 'separator' },
        { label: 'Export to PDF…', accelerator: 'CmdOrCtrl+E', click: () => send('exportPdf') },
        { label: 'Share as .zip…', click: () => send('shareZip') },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' }
      ]
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', click: () => send('zoomIn') },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => send('zoomOut') },
        { label: 'Fit to Screen', accelerator: 'CmdOrCtrl+0', click: () => send('zoomFit') },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      role: 'help',
      submenu: [{ label: 'About Zenith Goals', click: () => send('about') }]
    }
  ]

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
