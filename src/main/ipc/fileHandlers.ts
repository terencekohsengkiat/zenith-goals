import { ipcMain, dialog, BrowserWindow } from 'electron'
import { readFile, writeFile } from 'fs/promises'
import {
  IPC,
  type OpenResult,
  type SaveAsRequest,
  type SaveRequest
} from '../../shared/ipc-contract'
import { addRecent, getRecent, clearRecent } from './recentFiles'
import { migrateAssets } from './attachments'

const FILTERS = [
  { name: 'Goal Setting Project', extensions: ['gsmd', 'md'] },
  { name: 'All Files', extensions: ['*'] }
]

function ownerWindow(sender: Electron.WebContents): BrowserWindow {
  return BrowserWindow.fromWebContents(sender) ?? BrowserWindow.getAllWindows()[0]
}

export function registerFileHandlers(): void {
  ipcMain.handle(IPC.fileOpen, async (e): Promise<OpenResult | null> => {
    const res = await dialog.showOpenDialog(ownerWindow(e.sender), {
      properties: ['openFile'],
      filters: FILTERS
    })
    if (res.canceled || res.filePaths.length === 0) return null
    const path = res.filePaths[0]
    const text = await readFile(path, 'utf8')
    addRecent(path)
    return { path, text }
  })

  ipcMain.handle(IPC.fileOpenPath, async (_e, path: string): Promise<OpenResult | null> => {
    try {
      const text = await readFile(path, 'utf8')
      addRecent(path)
      return { path, text }
    } catch {
      return null
    }
  })

  ipcMain.handle(IPC.fileSave, async (_e, req: SaveRequest): Promise<{ ok: boolean }> => {
    await writeFile(req.path, req.text, 'utf8')
    addRecent(req.path)
    return { ok: true }
  })

  ipcMain.handle(IPC.fileSaveAs, async (e, req: SaveAsRequest) => {
    const res = await dialog.showSaveDialog(ownerWindow(e.sender), {
      defaultPath: req.suggestedName ?? 'My Goals.gsmd',
      filters: FILTERS
    })
    if (res.canceled || !res.filePath) return null
    await migrateAssets(req.currentPath ?? null, res.filePath)
    await writeFile(res.filePath, req.text, 'utf8')
    addRecent(res.filePath)
    return { path: res.filePath }
  })

  ipcMain.handle(IPC.fileRecent, async () => getRecent())
  ipcMain.handle(IPC.fileClearRecent, async () => {
    clearRecent()
  })
}
