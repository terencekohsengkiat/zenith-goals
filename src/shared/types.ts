// Shared data model. Pure types only — no Node or DOM imports so this file can be
// imported by the main process, the preload, and the renderer alike.

export type GoalId = string

export interface GoalStyle {
  bg?: string // card background, e.g. "#1a2b4c"
  fg?: string // font colour, e.g. "#ffffff"
  font?: string // font family, e.g. "Georgia"
  size?: number // font size in px
  bold?: boolean
  italic?: boolean
  hideNotes?: boolean // collapse the notes section on the card, keep the header
}

export type AttachmentKind =
  | 'link'
  | 'image'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'doc'
  | 'slides'
  | 'file'

export interface Attachment {
  kind: AttachmentKind
  label: string
  /** For links: the URL. For local files: the filename inside <project>.assets. */
  src: string
  /** True = external URL; false = local asset file. Derived from src on load. */
  link: boolean
}

export interface Goal {
  id: GoalId
  title: string
  targetDate?: string // ISO calendar date "YYYY-MM-DD"
  /** Notes. Internally uses "\n" for a line break and "\n\n" for a blank line. */
  notes?: string
  /** 0..100. Authoritative ONLY for leaf goals. For parents it is ignored and recomputed. */
  manualPercent?: number
  /** Per-node subtree collapse (hides this node's children). */
  collapsed?: boolean
  style?: GoalStyle
  attachments?: Attachment[]
  children: Goal[]
}

export interface ViewState {
  panX: number
  panY: number
  zoom: number
}

export interface AppMeta {
  projectTargetDate?: string
  view?: ViewState
  /** Global "show up to level N" (1 = root only). null = show all. */
  levelLimit?: number | null
  /** Depths (0 = main goal) whose cards are minimised to just their title bar. */
  minimizedLevels?: number[]
  schemaVersion: number
}

export interface ProjectFile {
  meta: AppMeta
  root: Goal
  /** Verbatim content found after the style block, preserved on round-trip. */
  rawTrailing?: string
}

export const SCHEMA_VERSION = 1

export function defaultMeta(): AppMeta {
  return {
    view: { panX: 0, panY: 0, zoom: 1 },
    levelLimit: null,
    schemaVersion: SCHEMA_VERSION
  }
}
