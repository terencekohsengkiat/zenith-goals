import { contextBridge, ipcRenderer } from 'electron'
import {
  IPC,
  type MenuCommand,
  type OpenResult,
  type PdfExportRequest,
  type PdfPayload,
  type PickAttachmentsResult,
  type RecentItem,
  type SaveAsRequest,
  type SaveAsResult,
  type SaveRequest
} from '../shared/ipc-contract'
import type { Attachment } from '../shared/types'

const api = {
  openFile: (): Promise<OpenResult | null> => ipcRenderer.invoke(IPC.fileOpen),
  openPath: (path: string): Promise<OpenResult | null> =>
    ipcRenderer.invoke(IPC.fileOpenPath, path),
  saveFile: (req: SaveRequest): Promise<{ ok: boolean }> => ipcRenderer.invoke(IPC.fileSave, req),
  saveFileAs: (req: SaveAsRequest): Promise<SaveAsResult | null> =>
    ipcRenderer.invoke(IPC.fileSaveAs, req),
  getRecent: (): Promise<RecentItem[]> => ipcRenderer.invoke(IPC.fileRecent),
  clearRecent: (): Promise<void> => ipcRenderer.invoke(IPC.fileClearRecent),

  exportPdf: (req: PdfExportRequest): Promise<{ path: string } | null> =>
    ipcRenderer.invoke(IPC.pdfExport, req),
  getPdfPayload: (): Promise<PdfPayload | null> => ipcRenderer.invoke(IPC.pdfGetPayload),
  pdfReady: (): void => ipcRenderer.send(IPC.pdfReady),

  setDirty: (dirty: boolean): void => ipcRenderer.send(IPC.appSetDirty, dirty),
  confirmClose: (): void => ipcRenderer.send(IPC.appConfirmClose),
  setProjectPath: (path: string | null): void => ipcRenderer.send(IPC.appSetProjectPath, path),

  pickAttachments: (): Promise<PickAttachmentsResult> => ipcRenderer.invoke(IPC.attachPick),
  openAttachment: (att: Attachment): Promise<void> => ipcRenderer.invoke(IPC.attachOpen, att),
  shareZip: (): Promise<{ path: string } | null> => ipcRenderer.invoke(IPC.fileShareZip),

  onMenuCommand: (cb: (cmd: MenuCommand) => void): (() => void) => {
    const listener = (_e: unknown, cmd: MenuCommand): void => cb(cmd)
    ipcRenderer.on(IPC.menuCommand, listener)
    return () => ipcRenderer.removeListener(IPC.menuCommand, listener)
  },
  onOpenRecent: (cb: (path: string) => void): (() => void) => {
    const listener = (_e: unknown, path: string): void => cb(path)
    ipcRenderer.on(IPC.menuOpenRecent, listener)
    return () => ipcRenderer.removeListener(IPC.menuOpenRecent, listener)
  },
  onOpenedFile: (cb: (res: OpenResult) => void): (() => void) => {
    const listener = (_e: unknown, res: OpenResult): void => cb(res)
    ipcRenderer.on(IPC.appOpenedFile, listener)
    return () => ipcRenderer.removeListener(IPC.appOpenedFile, listener)
  },
  onRequestSaveClose: (cb: () => void): (() => void) => {
    const listener = (): void => cb()
    ipcRenderer.on(IPC.appRequestSaveClose, listener)
    return () => ipcRenderer.removeListener(IPC.appRequestSaveClose, listener)
  }
}

export type RendererApi = typeof api

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('api', api)
} else {
  // Fallback when contextIsolation is disabled (should not happen in this app).
  // @ts-ignore expose for dev only
  window.api = api
}
