import { create } from 'zustand'
import type { Attachment, Goal, GoalId, GoalStyle, ProjectFile, ViewState } from '@shared/types'
import { defaultMeta } from '@shared/types'
import { parseProject } from '../lib/markdown/parse'
import { serializeProject } from '../lib/markdown/serialize'
import {
  addChild,
  findParent,
  moveGoal as moveGoalTree,
  newGoal,
  removeGoal,
  updateGoal,
  type DropPosition
} from '../lib/tree'

const DEFAULT_VIEW: ViewState = { panX: 0, panY: 0, zoom: 1 }
const MIN_ZOOM = 0.2
const MAX_ZOOM = 2.5

function emptyProject(): ProjectFile {
  return { meta: defaultMeta(), root: newGoal('My Goal') }
}

type FieldPatch = Partial<Pick<Goal, 'title' | 'targetDate' | 'notes' | 'manualPercent'>>

interface AppState {
  project: ProjectFile
  filePath: string | null
  dirty: boolean
  selectedId: GoalId | null
  detailId: GoalId | null
  exportOpen: boolean
  aboutOpen: boolean

  // viewport + content geometry (written by Canvas, used for zoom/fit math)
  vw: number
  vh: number
  cw: number
  ch: number

  newProject: () => void
  loadText: (text: string, path: string | null) => void
  serialize: () => string
  setFilePath: (p: string | null) => void
  markSaved: () => void
  suggestedName: () => string

  select: (id: GoalId | null) => void
  openDetail: (id: GoalId) => void
  closeDetail: () => void
  setExportOpen: (b: boolean) => void
  setAboutOpen: (b: boolean) => void

  addSubGoal: (parentId: GoalId) => void
  addSibling: (id: GoalId, side: 'before' | 'after') => void
  addAttachments: (id: GoalId, atts: Attachment[]) => void
  removeAttachment: (id: GoalId, index: number) => void
  updateFields: (id: GoalId, patch: FieldPatch) => void
  setStyle: (id: GoalId, patch: Partial<GoalStyle>) => void
  clearStyle: (id: GoalId) => void
  setPercent: (id: GoalId, pct: number) => void
  toggleCollapse: (id: GoalId) => void
  moveGoal: (dragId: GoalId, targetId: GoalId, position: DropPosition) => void
  remove: (id: GoalId) => void

  toggleLevelMinimized: (depth: number) => void
  setLevelLimit: (n: number | null) => void
  setView: (v: Partial<ViewState>) => void
  setViewport: (w: number, h: number) => void
  setContentSize: (w: number, h: number) => void
  zoomBy: (factor: number) => void
  fitView: () => void
}

function notifyDirty(dirty: boolean): void {
  window.api?.setDirty(dirty)
}

export const useStore = create<AppState>((set, get) => {
  const mutate = (fn: (root: Goal) => Goal): void => {
    set((s) => ({ project: { ...s.project, root: fn(s.project.root) }, dirty: true }))
    notifyDirty(true)
  }
  const view = (): ViewState => get().project.meta.view ?? DEFAULT_VIEW
  const setViewRaw = (v: ViewState): void =>
    set((s) => ({ project: { ...s.project, meta: { ...s.project.meta, view: v } } }))

  return {
    project: emptyProject(),
    filePath: null,
    dirty: false,
    selectedId: null,
    detailId: null,
    exportOpen: false,
    aboutOpen: false,
    vw: 1000,
    vh: 700,
    cw: 1000,
    ch: 700,

    newProject: () => {
      set({ project: emptyProject(), filePath: null, dirty: false, selectedId: null, detailId: null })
      notifyDirty(false)
      window.api?.setProjectPath(null)
    },
    loadText: (text, path) => {
      const project = parseProject(text)
      set({ project, filePath: path, dirty: false, selectedId: null, detailId: null })
      notifyDirty(false)
      window.api?.setProjectPath(path)
    },
    serialize: () => serializeProject(get().project),
    setFilePath: (p) => {
      set({ filePath: p })
      window.api?.setProjectPath(p)
    },
    markSaved: () => {
      set({ dirty: false })
      notifyDirty(false)
    },
    suggestedName: () => {
      const t = get().project.root.title.trim() || 'My Goals'
      const safe = t.replace(/[\\/:*?"<>|]/g, '').slice(0, 60)
      return `${safe}.gsmd`
    },

    select: (id) => set({ selectedId: id }),
    openDetail: (id) => set({ detailId: id, selectedId: id }),
    closeDetail: () => set({ detailId: null }),
    setExportOpen: (b) => set({ exportOpen: b }),
    setAboutOpen: (b) => set({ aboutOpen: b }),

    addSubGoal: (parentId) => {
      const child = newGoal('New goal')
      mutate((root) => addChild(root, parentId, child))
      set({ selectedId: child.id })
    },
    addSibling: (id, side) => {
      const parent = findParent(get().project.root, id)
      if (!parent) return // root has no siblings
      const child = newGoal('New goal')
      mutate((root) =>
        updateGoal(root, parent.id, (p) => {
          const idx = p.children.findIndex((c) => c.id === id)
          const at = side === 'before' ? idx : idx + 1
          const next = [...p.children]
          next.splice(at, 0, child)
          return { ...p, children: next }
        })
      )
      set({ selectedId: child.id })
    },
    addAttachments: (id, atts) => {
      if (atts.length === 0) return
      mutate((root) =>
        updateGoal(root, id, (g) => ({ ...g, attachments: [...(g.attachments ?? []), ...atts] }))
      )
    },
    removeAttachment: (id, index) => {
      mutate((root) =>
        updateGoal(root, id, (g) => {
          const next = (g.attachments ?? []).filter((_, i) => i !== index)
          const out = { ...g }
          if (next.length > 0) out.attachments = next
          else delete out.attachments
          return out
        })
      )
    },
    updateFields: (id, patch) => {
      mutate((root) =>
        updateGoal(root, id, (g) => {
          const next: Goal = { ...g, ...patch }
          if (patch.notes === '') delete next.notes
          if (patch.targetDate === '') delete next.targetDate
          return next
        })
      )
    },
    setStyle: (id, patch) => {
      mutate((root) =>
        updateGoal(root, id, (g) => ({ ...g, style: { ...g.style, ...patch } }))
      )
    },
    clearStyle: (id) => {
      mutate((root) =>
        updateGoal(root, id, (g) => {
          const next = { ...g }
          delete next.style
          return next
        })
      )
    },
    setPercent: (id, pct) => {
      const clamped = Math.max(0, Math.min(100, Math.round(pct)))
      mutate((root) => updateGoal(root, id, (g) => ({ ...g, manualPercent: clamped })))
    },
    toggleCollapse: (id) => {
      mutate((root) => updateGoal(root, id, (g) => ({ ...g, collapsed: !g.collapsed })))
    },
    moveGoal: (dragId, targetId, position) => {
      mutate((root) => moveGoalTree(root, dragId, targetId, position))
    },
    remove: (id) => {
      if (get().project.root.id === id) return
      mutate((root) => removeGoal(root, id))
      set((s) => ({ selectedId: s.selectedId === id ? null : s.selectedId }))
    },

    toggleLevelMinimized: (depth) =>
      set((s) => {
        const cur = s.project.meta.minimizedLevels ?? []
        const next = cur.includes(depth) ? cur.filter((d) => d !== depth) : [...cur, depth].sort()
        return { project: { ...s.project, meta: { ...s.project.meta, minimizedLevels: next } } }
      }),
    setLevelLimit: (n) =>
      set((s) => ({ project: { ...s.project, meta: { ...s.project.meta, levelLimit: n } } })),

    setView: (v) => setViewRaw({ ...view(), ...v }),
    setViewport: (w, h) => set({ vw: w, vh: h }),
    setContentSize: (w, h) => set({ cw: w, ch: h }),
    zoomBy: (factor) => {
      const { vw, vh } = get()
      const cur = view()
      const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cur.zoom * factor))
      const cx = vw / 2
      const cy = vh / 2
      const wx = (cx - cur.panX) / cur.zoom
      const wy = (cy - cur.panY) / cur.zoom
      setViewRaw({ zoom: z, panX: cx - wx * z, panY: cy - wy * z })
    },
    fitView: () => {
      const { vw, vh, cw, ch } = get()
      if (cw <= 0 || ch <= 0) return
      const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.min(vw / cw, vh / ch) * 0.92))
      const panX = (vw - cw * z) / 2
      const panY = Math.max(24, (vh - ch * z) / 2)
      setViewRaw({ zoom: z, panX, panY })
    }
  }
})
