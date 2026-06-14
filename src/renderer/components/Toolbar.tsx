import React from 'react'
import { useStore } from '../state/store'
import { doNew, doOpen, doSave, doSaveAs } from '../state/actions'
import { maxDepth } from '../lib/tree'

export function Toolbar(): React.ReactElement {
  const filePath = useStore((s) => s.filePath)
  const dirty = useStore((s) => s.dirty)
  const zoom = useStore((s) => s.project.meta.view?.zoom ?? 1)
  const levelLimit = useStore((s) => s.project.meta.levelLimit ?? null)
  const root = useStore((s) => s.project.root)
  const setLevelLimit = useStore((s) => s.setLevelLimit)
  const zoomBy = useStore((s) => s.zoomBy)
  const fitView = useStore((s) => s.fitView)
  const setExportOpen = useStore((s) => s.setExportOpen)
  const setAboutOpen = useStore((s) => s.setAboutOpen)

  const depth = maxDepth(root)
  const name = filePath ? filePath.split(/[\\/]/).pop() : 'Untitled project'

  return (
    <div className="toolbar">
      <div className="tb-left">
        <span className="tb-brand">◈ Zenith Goals</span>
        <span className="tb-file">
          {name}
          {dirty && <span className="dirty-dot" title="Unsaved changes" />}
        </span>
      </div>

      <div className="tb-group">
        <button className="tb-btn" onClick={() => void doNew()}>
          New
        </button>
        <button className="tb-btn" onClick={() => void doOpen()}>
          Open
        </button>
        <button className="tb-btn primary" onClick={() => void doSave()}>
          Save
        </button>
        <button className="tb-btn" onClick={() => void doSaveAs()}>
          Save As
        </button>
        <button className="tb-btn" onClick={() => setExportOpen(true)}>
          Export PDF
        </button>
      </div>

      <div className="tb-group">
        <label className="tb-label">Levels</label>
        <select
          className="tb-select"
          value={levelLimit === null ? 'all' : String(levelLimit)}
          onChange={(e) => setLevelLimit(e.target.value === 'all' ? null : Number(e.target.value))}
        >
          <option value="all">All</option>
          {Array.from({ length: depth }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>

      <div className="tb-group">
        <button className="tb-btn icon" title="Zoom out" onClick={() => zoomBy(0.83)}>
          −
        </button>
        <span className="tb-zoom">{Math.round(zoom * 100)}%</span>
        <button className="tb-btn icon" title="Zoom in" onClick={() => zoomBy(1.2)}>
          +
        </button>
        <button className="tb-btn" title="Fit to screen" onClick={() => fitView()}>
          Fit
        </button>
      </div>

      <div className="tb-group tb-right">
        <button className="tb-btn icon" title="About" onClick={() => setAboutOpen(true)}>
          ?
        </button>
      </div>
    </div>
  )
}
