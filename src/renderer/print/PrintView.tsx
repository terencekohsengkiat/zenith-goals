import React, { useEffect, useMemo, useState } from 'react'
import clsx from 'clsx'
import type { PdfPayload } from '@shared/ipc-contract'
import { parseProject } from '../lib/markdown/parse'
import { computeLayout, BASE_W } from '../lib/layout'
import { computeEffective } from '../lib/rollup'
import { buildColourMap } from '../lib/colour'
import { EdgeLayer } from '../components/EdgeLayer'

const PAGE_PX: Record<string, [number, number]> = {
  A4: [794, 1123],
  A3: [1123, 1587],
  Letter: [816, 1056],
  Legal: [816, 1344],
  Tabloid: [1056, 1632]
}

function Notes({ notes }: { notes: string }): React.ReactElement {
  return (
    <>
      {notes.split('\n').map((ln, i) => (
        <div key={i} className={clsx('note-line', ln === '' && 'note-blank')}>
          {ln === '' ? ' ' : ln}
        </div>
      ))}
    </>
  )
}

export function PrintView(): React.ReactElement {
  const [payload, setPayload] = useState<PdfPayload | null>(null)

  useEffect(() => {
    void window.api.getPdfPayload().then((p) => setPayload(p))
  }, [])

  const model = useMemo(() => {
    if (!payload) return null
    const project = parseProject(payload.text)
    const minimized = project.meta.minimizedLevels ?? []
    const layout = computeLayout(project.root, payload.options.levelLimit, minimized)
    const effective = computeEffective(project.root)
    const colours = buildColourMap(project.root)
    return { layout, effective, colours }
  }, [payload])

  useEffect(() => {
    if (!model || !payload) return
    let cancelled = false
    const ready = async (): Promise<void> => {
      try {
        // @ts-ignore document.fonts may be undefined in some environments
        if (document.fonts?.ready) await document.fonts.ready
      } catch {
        /* noop */
      }
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (!cancelled) window.api.pdfReady()
        })
      )
    }
    document.body.style.background = payload.options.background
    void ready()
    return () => {
      cancelled = true
    }
  }, [model, payload])

  if (!payload || !model) return <div />

  const { options } = payload
  const { layout, effective, colours } = model
  const base = PAGE_PX[options.pageSize] ?? PAGE_PX.A4
  const [pw, ph] = options.landscape ? [base[1], base[0]] : base
  const pad = 36
  const innerW = pw - pad * 2
  const innerH = ph - pad * 2
  const cw = layout.width
  const ch = layout.height
  const scale = options.mode === 'one-page' ? Math.min(innerW / cw, innerH / ch) : innerW / cw

  const light = isLight(options.background)

  return (
    <div
      className={clsx('print-page', light && 'print-light')}
      style={{
        width: pw,
        minHeight: ph,
        height: options.mode === 'one-page' ? ph : undefined,
        background: options.background,
        padding: pad,
        boxSizing: 'border-box',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        overflow: options.mode === 'one-page' ? 'hidden' : 'visible'
      }}
    >
      <div style={{ width: cw * scale, height: ch * scale, position: 'relative' }}>
        <div
          style={{
            width: cw,
            height: ch,
            position: 'absolute',
            top: 0,
            left: 0,
            transform: `scale(${scale})`,
            transformOrigin: 'top left'
          }}
        >
          <EdgeLayer edges={layout.edges} width={cw} height={ch} />
          {layout.nodes.map((n) => {
            const g = n.goal
            const pct = Math.round(effective.get(n.id) ?? 0)
            const st = g.style ?? {}
            const scaledW = BASE_W * n.scale
            return (
              <div
                key={n.id}
                className={clsx('card-outer', 'static', n.depth === 0 && 'is-root')}
                style={{
                  transform: `translate(${n.x - scaledW / 2}px, ${n.y}px) scale(${n.scale})`,
                  transformOrigin: '0 0',
                  width: BASE_W
                }}
              >
                <div
                  className={clsx('card-inner', n.depth === 0 ? 'root-card' : 'sub-card')}
                  style={{
                    ['--card-bg' as string]: colours.bg.get(n.id),
                    color: colours.fg.get(n.id),
                    fontFamily: st.font,
                    fontSize: st.size ? `${st.size}px` : undefined,
                    fontWeight: st.bold ? 700 : undefined,
                    fontStyle: st.italic ? 'italic' : undefined
                  }}
                >
                  <div className="card-title-bar">
                    <div className="card-fill" style={{ width: `${pct}%` }} />
                    <span className="card-title-text">{g.title || 'Untitled'}</span>
                    <span className="card-pct">{pct}%</span>
                  </div>
                  {!n.minimized && (
                    <div className="card-body">
                      {g.targetDate && <div className="card-date small">{g.targetDate}</div>}
                      {g.notes && <Notes notes={g.notes} />}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function isLight(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return false
  const n = parseInt(m[1], 16)
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return 0.299 * r + 0.587 * g + 0.114 * b > 150
}
