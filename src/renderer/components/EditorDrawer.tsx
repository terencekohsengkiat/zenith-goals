import React from 'react'
import { useStore } from '../state/store'
import { findGoal } from '../lib/tree'
import { computeEffective } from '../lib/rollup'
import { AttachmentManager } from './Attachments'

const FONTS = [
  'Inter',
  'system-ui',
  'Georgia',
  'Times New Roman',
  'Arial',
  'Verdana',
  'Trebuchet MS',
  'Courier New',
  'Comic Sans MS'
]

const SWATCHES = [
  '#0d1b2a',
  '#1a2b4c',
  '#0e3b2e',
  '#3b1d2e',
  '#2e2a4a',
  '#4a3b1d',
  '#1f2937',
  '#22303a'
]

export function EditorDrawer(): React.ReactElement | null {
  const selectedId = useStore((s) => s.selectedId)
  const root = useStore((s) => s.project.root)
  const select = useStore((s) => s.select)
  const openDetail = useStore((s) => s.openDetail)
  const updateFields = useStore((s) => s.updateFields)
  const setStyle = useStore((s) => s.setStyle)
  const clearStyle = useStore((s) => s.clearStyle)
  const setPercent = useStore((s) => s.setPercent)
  const addSubGoal = useStore((s) => s.addSubGoal)
  const remove = useStore((s) => s.remove)

  if (!selectedId) return null
  const goal = findGoal(root, selectedId)
  if (!goal) return null

  const isRoot = goal.id === root.id
  const isLeaf = goal.children.length === 0
  const effective = computeEffective(root).get(goal.id) ?? 0
  const style = goal.style ?? {}

  return (
    <div className="drawer">
      <div className="drawer-head">
        <span className="drawer-title">{isRoot ? 'Main Goal' : isLeaf ? 'Process Goal' : 'Goal'}</span>
        <button className="drawer-close" onClick={() => select(null)}>
          ✕
        </button>
      </div>

      <div className="drawer-body">
        <label className="field">
          <span>Title</span>
          <input
            type="text"
            value={goal.title}
            onChange={(e) => updateFields(goal.id, { title: e.target.value })}
            autoFocus
          />
        </label>

        <label className="field">
          <span>Target date</span>
          <input
            type="date"
            value={goal.targetDate ?? ''}
            onChange={(e) => updateFields(goal.id, { targetDate: e.target.value })}
          />
        </label>

        <label className="field">
          <span>Notes</span>
          <textarea
            rows={5}
            placeholder="Smaller notes for this goal. Press Enter for a new line; leave a blank line for a paragraph break."
            value={goal.notes ?? ''}
            onChange={(e) => updateFields(goal.id, { notes: e.target.value })}
          />
        </label>

        <div className="field">
          <span>Progress {isLeaf ? '' : '(rolled up)'}</span>
          {isLeaf ? (
            <div className="pct-row">
              <input
                type="range"
                min={0}
                max={100}
                value={goal.manualPercent ?? 0}
                onChange={(e) => setPercent(goal.id, Number(e.target.value))}
              />
              <input
                className="pct-num"
                type="number"
                min={0}
                max={100}
                value={goal.manualPercent ?? 0}
                onChange={(e) => setPercent(goal.id, Number(e.target.value))}
              />
            </div>
          ) : (
            <div className="rollup">{Math.round(effective)}% — average of sub-goals</div>
          )}
        </div>

        <div className="divider" />

        <div className="section-row">
          <span className="section-label">Attachments</span>
          <button className="link-btn no-drag" onClick={() => openDetail(goal.id)}>
            ⤢ Detail view
          </button>
        </div>
        <AttachmentManager goalId={goal.id} attachments={goal.attachments ?? []} compact />

        <div className="divider" />

        <div className="section-label">Appearance</div>

        <div className="field">
          <span>Background</span>
          <div className="swatches">
            {SWATCHES.map((c) => (
              <button
                key={c}
                className="swatch"
                style={{ background: c }}
                onClick={() => setStyle(goal.id, { bg: c })}
              />
            ))}
            <input
              type="color"
              value={style.bg ?? '#1a2b4c'}
              onChange={(e) => setStyle(goal.id, { bg: e.target.value })}
            />
          </div>
        </div>

        <div className="field-row">
          <label className="field">
            <span>Font colour</span>
            <input
              type="color"
              value={style.fg ?? '#e6edf7'}
              onChange={(e) => setStyle(goal.id, { fg: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Font size</span>
            <input
              type="number"
              min={9}
              max={40}
              value={style.size ?? 14}
              onChange={(e) => setStyle(goal.id, { size: Number(e.target.value) })}
            />
          </label>
        </div>

        <label className="field">
          <span>Font family</span>
          <select
            value={style.font ?? 'Inter'}
            onChange={(e) => setStyle(goal.id, { font: e.target.value })}
          >
            {FONTS.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </label>

        <div className="field">
          <span>Style</span>
          <div className="toggle-row">
            <button
              className={style.bold ? 'toggle active' : 'toggle'}
              onClick={() => setStyle(goal.id, { bold: !style.bold })}
            >
              <b>B</b>
            </button>
            <button
              className={style.italic ? 'toggle active' : 'toggle'}
              onClick={() => setStyle(goal.id, { italic: !style.italic })}
            >
              <i>I</i>
            </button>
            <button className="toggle" onClick={() => clearStyle(goal.id)}>
              Reset
            </button>
          </div>
        </div>
      </div>

      <div className="drawer-foot">
        <button className="tb-btn primary" onClick={() => addSubGoal(goal.id)}>
          ＋ Add sub-goal
        </button>
        {!isRoot && (
          <button
            className="tb-btn danger"
            onClick={() => {
              if (window.confirm(`Delete "${goal.title}" and all its sub-goals?`)) remove(goal.id)
            }}
          >
            Delete
          </button>
        )}
      </div>
    </div>
  )
}
