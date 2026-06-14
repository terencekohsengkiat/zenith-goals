import React, { useState } from 'react'
import { useStore } from '../state/store'
import { maxDepth } from '../lib/tree'
import type { PdfExportOptions } from '@shared/ipc-contract'

const BACKGROUNDS = [
  { label: 'Deep space', value: '#0a0e1a' },
  { label: 'Midnight', value: '#0d1b2a' },
  { label: 'Slate', value: '#1f2937' },
  { label: 'White', value: '#ffffff' },
  { label: 'Light', value: '#f5f7fb' }
]

export function ExportDialog(): React.ReactElement | null {
  const open = useStore((s) => s.exportOpen)
  const setOpen = useStore((s) => s.setExportOpen)
  const serialize = useStore((s) => s.serialize)
  const suggestedName = useStore((s) => s.suggestedName)
  const root = useStore((s) => s.project.root)
  const currentLevel = useStore((s) => s.project.meta.levelLimit ?? null)

  const [opts, setOpts] = useState<PdfExportOptions>({
    pageSize: 'A4',
    landscape: true,
    mode: 'one-page',
    levelLimit: currentLevel,
    background: '#0a0e1a'
  })
  const [busy, setBusy] = useState(false)

  if (!open) return null
  const depth = maxDepth(root)

  const exportNow = async (): Promise<void> => {
    setBusy(true)
    try {
      const text = serialize()
      const name = suggestedName().replace(/\.gsmd$/, '.pdf')
      const res = await window.api.exportPdf({ text, options: opts, suggestedName: name })
      if (res) setOpen(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={() => !busy && setOpen(false)}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>Export to PDF</span>
          <button className="drawer-close" onClick={() => setOpen(false)}>
            ✕
          </button>
        </div>
        <div className="modal-body">
          <label className="field">
            <span>Page size</span>
            <select
              value={opts.pageSize}
              onChange={(e) =>
                setOpts({ ...opts, pageSize: e.target.value as PdfExportOptions['pageSize'] })
              }
            >
              {['A4', 'A3', 'Letter', 'Legal', 'Tabloid'].map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Orientation</span>
            <select
              value={opts.landscape ? 'landscape' : 'portrait'}
              onChange={(e) => setOpts({ ...opts, landscape: e.target.value === 'landscape' })}
            >
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </select>
          </label>

          <label className="field">
            <span>Fit</span>
            <select
              value={opts.mode}
              onChange={(e) => setOpts({ ...opts, mode: e.target.value as PdfExportOptions['mode'] })}
            >
              <option value="one-page">Everything on one page</option>
              <option value="fit-width">Fit width (may span pages)</option>
            </select>
          </label>

          <label className="field">
            <span>Show levels</span>
            <select
              value={opts.levelLimit === null ? 'all' : String(opts.levelLimit)}
              onChange={(e) =>
                setOpts({ ...opts, levelLimit: e.target.value === 'all' ? null : Number(e.target.value) })
              }
            >
              <option value="all">All</option>
              {Array.from({ length: depth }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  Up to level {n}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Background</span>
            <select
              value={opts.background}
              onChange={(e) => setOpts({ ...opts, background: e.target.value })}
            >
              {BACKGROUNDS.map((b) => (
                <option key={b.value} value={b.value}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="modal-foot">
          <button className="tb-btn" onClick={() => setOpen(false)} disabled={busy}>
            Cancel
          </button>
          <button className="tb-btn primary" onClick={() => void exportNow()} disabled={busy}>
            {busy ? 'Exporting…' : 'Export PDF'}
          </button>
        </div>
      </div>
    </div>
  )
}
