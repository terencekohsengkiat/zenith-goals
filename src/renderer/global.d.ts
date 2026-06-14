import type {
  MenuCommand,
  OpenResult,
  PdfExportRequest,
  PdfPayload,
  PickAttachmentsResult,
  RecentItem,
  SaveAsRequest,
  SaveAsResult,
  SaveRequest
} from '@shared/ipc-contract'
import type { Attachment } from '@shared/types'

export interface RendererApi {
  openFile(): Promise<OpenResult | null>
  openPath(path: string): Promise<OpenResult | null>
  saveFile(req: SaveRequest): Promise<{ ok: boolean }>
  saveFileAs(req: SaveAsRequest): Promise<SaveAsResult | null>
  getRecent(): Promise<RecentItem[]>
  clearRecent(): Promise<void>
  exportPdf(req: PdfExportRequest): Promise<{ path: string } | null>
  getPdfPayload(): Promise<PdfPayload | null>
  pdfReady(): void
  setDirty(dirty: boolean): void
  confirmClose(): void
  setProjectPath(path: string | null): void
  pickAttachments(): Promise<PickAttachmentsResult>
  openAttachment(att: Attachment): Promise<void>
  shareZip(): Promise<{ path: string } | null>
  onMenuCommand(cb: (cmd: MenuCommand) => void): () => void
  onOpenRecent(cb: (path: string) => void): () => void
  onOpenedFile(cb: (res: OpenResult) => void): () => void
  onRequestSaveClose(cb: () => void): () => void
}

declare global {
  interface Window {
    api: RendererApi
  }
}

export {}
