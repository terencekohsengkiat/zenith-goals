// Channel names + payload types shared between main and renderer.

export const IPC = {
  fileNew: 'file:new',
  fileOpen: 'file:open',
  fileOpenPath: 'file:openPath',
  fileSave: 'file:save',
  fileSaveAs: 'file:saveAs',
  fileRecent: 'file:recent',
  fileClearRecent: 'file:clearRecent',
  pdfExport: 'pdf:export',
  pdfGetPayload: 'pdf:getPayload',
  pdfReady: 'pdf:ready',
  appSetDirty: 'app:setDirty',
  appRequestSaveClose: 'app:requestSaveClose',
  appConfirmClose: 'app:confirmClose',
  appOpenedFile: 'app:openedFile',
  appSetProjectPath: 'app:setProjectPath',
  attachPick: 'attach:pick',
  attachOpen: 'attach:open',
  fileShareZip: 'file:shareZip',
  menuCommand: 'menu:command',
  menuOpenRecent: 'menu:openRecent'
} as const

export interface PickAttachmentsResult {
  /** "unsaved" if the project hasn't been saved yet (no assets folder location). */
  error?: 'unsaved'
  attachments?: import('./types').Attachment[]
}

export interface OpenResult {
  path: string
  text: string
}

export interface SaveRequest {
  path: string
  text: string
}

export interface SaveAsRequest {
  text: string
  suggestedName?: string
  /** Existing path (if any) so its assets folder can be migrated to the new path. */
  currentPath?: string | null
}

export interface SaveAsResult {
  path: string
}

export interface RecentItem {
  path: string
  name: string
}

export type MenuCommand =
  | 'new'
  | 'open'
  | 'save'
  | 'saveAs'
  | 'exportPdf'
  | 'shareZip'
  | 'zoomIn'
  | 'zoomOut'
  | 'zoomFit'
  | 'about'

export interface PdfExportOptions {
  /** Page size keyword understood by Electron printToPDF. */
  pageSize: 'A4' | 'A3' | 'Letter' | 'Legal' | 'Tabloid'
  landscape: boolean
  /** "fit-width" paginates vertically; "one-page" puts the whole tree on one custom sheet. */
  mode: 'fit-width' | 'one-page'
  /** Global level limit applied to the printed tree (null = current/all). */
  levelLimit: number | null
  /** Background colour for the printed canvas. */
  background: string
}

export interface PdfExportRequest {
  /** Full project markdown text to render in the print window. */
  text: string
  options: PdfExportOptions
  suggestedName?: string
}

export interface PdfPayload {
  text: string
  options: PdfExportOptions
}
