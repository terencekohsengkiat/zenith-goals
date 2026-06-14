import { ipcMain, dialog, BrowserWindow } from 'electron'
import { writeFile } from 'fs/promises'
import { join } from 'path'
import { is } from '@electron-toolkit/utils'
import { IPC, type PdfExportRequest, type PdfPayload } from '../../shared/ipc-contract'

let currentPayload: PdfPayload | null = null

export function registerPdfHandlers(): void {
  // The hidden print window asks for its payload once it has loaded.
  ipcMain.handle(IPC.pdfGetPayload, () => currentPayload)

  ipcMain.handle(IPC.pdfExport, async (e, req: PdfExportRequest) => {
    const parent = BrowserWindow.fromWebContents(e.sender) ?? BrowserWindow.getAllWindows()[0]

    const save = await dialog.showSaveDialog(parent, {
      defaultPath: req.suggestedName ?? 'Goals.pdf',
      filters: [{ name: 'PDF', extensions: ['pdf'] }]
    })
    if (save.canceled || !save.filePath) return null

    currentPayload = { text: req.text, options: req.options }

    const printWin = new BrowserWindow({
      show: false,
      width: 1600,
      height: 1200,
      webPreferences: {
        preload: join(__dirname, '../preload/index.js'),
        sandbox: false,
        contextIsolation: true
      }
    })

    const ready = new Promise<void>((resolve) => {
      ipcMain.once(IPC.pdfReady, () => resolve())
    })

    try {
      if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
        await printWin.loadURL(`${process.env['ELECTRON_RENDERER_URL']}#print`)
      } else {
        await printWin.loadFile(join(__dirname, '../renderer/index.html'), { hash: 'print' })
      }

      // Wait for the renderer to finish rendering (with a safety timeout).
      await Promise.race([ready, new Promise<void>((r) => setTimeout(r, 9000))])

      const pdf = await printWin.webContents.printToPDF({
        printBackground: true,
        landscape: req.options.landscape,
        pageSize: req.options.pageSize,
        margins: { top: 0, bottom: 0, left: 0, right: 0 }
      })
      await writeFile(save.filePath, pdf)
      return { path: save.filePath }
    } finally {
      currentPayload = null
      if (!printWin.isDestroyed()) printWin.destroy()
    }
  })
}
