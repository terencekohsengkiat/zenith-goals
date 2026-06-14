import { ipcMain, dialog, shell, protocol, BrowserWindow } from 'electron'
import { mkdir, copyFile, readFile, cp } from 'fs/promises'
import { existsSync } from 'fs'
import { basename, dirname, extname, join } from 'path'
import { IPC, type PickAttachmentsResult } from '../../shared/ipc-contract'
import type { Attachment } from '../../shared/types'
import { kindFromSrc } from '../../renderer/lib/attachments'

let currentFile: string | null = null
let currentAssets: string | null = null

export function assetsDirFor(file: string): string {
  const name = basename(file).replace(/\.[^.]+$/, '')
  return join(dirname(file), `${name}.assets`)
}

export function setCurrentFile(path: string | null): void {
  currentFile = path
  currentAssets = path ? assetsDirFor(path) : null
}

/** Copy an existing assets folder when the project is saved to a new path. */
export async function migrateAssets(oldFile: string | null, newFile: string): Promise<void> {
  if (!oldFile) return
  const oldDir = assetsDirFor(oldFile)
  const newDir = assetsDirFor(newFile)
  if (oldDir === newDir || !existsSync(oldDir)) return
  try {
    await cp(oldDir, newDir, { recursive: true })
  } catch {
    /* best effort */
  }
}

const MIME: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.bmp': 'image/bmp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
  '.pdf': 'application/pdf'
}

export function registerAssetProtocol(): void {
  protocol.handle('gsv-asset', async (request) => {
    try {
      const u = new URL(request.url)
      const filename = basename(decodeURIComponent(u.pathname))
      if (!currentAssets) return new Response('no project', { status: 404 })
      const abs = join(currentAssets, filename)
      if (!existsSync(abs)) return new Response('not found', { status: 404 })
      const data = await readFile(abs)
      const mime = MIME[extname(abs).toLowerCase()] ?? 'application/octet-stream'
      return new Response(data, { headers: { 'content-type': mime } })
    } catch {
      return new Response('error', { status: 500 })
    }
  })
}

function uniqueName(dir: string, name: string): string {
  if (!existsSync(join(dir, name))) return name
  const ext = extname(name)
  const stem = name.slice(0, name.length - ext.length)
  let i = 2
  while (existsSync(join(dir, `${stem}-${i}${ext}`))) i++
  return `${stem}-${i}${ext}`
}

export function registerAttachmentHandlers(): void {
  ipcMain.on(IPC.appSetProjectPath, (_e, path: string | null) => setCurrentFile(path))

  ipcMain.handle(IPC.attachPick, async (e): Promise<PickAttachmentsResult> => {
    if (!currentAssets || !currentFile) return { error: 'unsaved' }
    const win = BrowserWindow.fromWebContents(e.sender) ?? BrowserWindow.getAllWindows()[0]
    const res = await dialog.showOpenDialog(win, {
      title: 'Add files to notes',
      properties: ['openFile', 'multiSelections']
    })
    if (res.canceled || res.filePaths.length === 0) return { attachments: [] }
    await mkdir(currentAssets, { recursive: true })
    const out: Attachment[] = []
    for (const src of res.filePaths) {
      const name = uniqueName(currentAssets, basename(src))
      try {
        await copyFile(src, join(currentAssets, name))
        out.push({ kind: kindFromSrc(name, false), label: basename(src), src: name, link: false })
      } catch {
        /* skip unreadable file */
      }
    }
    return { attachments: out }
  })

  ipcMain.handle(IPC.attachOpen, async (_e, att: Attachment) => {
    if (att.link) {
      await shell.openExternal(att.src)
    } else if (currentAssets) {
      await shell.openPath(join(currentAssets, basename(att.src)))
    }
  })

  ipcMain.handle(IPC.fileShareZip, async (e) => {
    if (!currentFile) return null
    const win = BrowserWindow.fromWebContents(e.sender) ?? BrowserWindow.getAllWindows()[0]
    const suggested = basename(currentFile).replace(/\.[^.]+$/, '') + '.zip'
    const save = await dialog.showSaveDialog(win, {
      defaultPath: suggested,
      filters: [{ name: 'Zip archive', extensions: ['zip'] }]
    })
    if (save.canceled || !save.filePath) return null
    const AdmZip = (await import('adm-zip')).default
    const zip = new AdmZip()
    zip.addLocalFile(currentFile)
    if (currentAssets && existsSync(currentAssets)) {
      zip.addLocalFolder(currentAssets, basename(currentAssets))
    }
    zip.writeZip(save.filePath)
    return { path: save.filePath }
  })
}
