import React, { useState } from 'react'
import clsx from 'clsx'
import type { Goal } from '@shared/types'
import { useStore } from '../state/store'
import { BASE_W, FULL_H, TITLE_H } from '../lib/layout'
import { AttachmentChips } from './Attachments'

interface Props {
  goal: Goal
  x: number
  y: number
  scale: number
  depth: number
  minimized: boolean
  percent: number
  selected: boolean
  dragging: boolean
  hasHiddenChildren: boolean
  bg: string
  fg: string
  glow: string
}

function hashId(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  return h
}

function NoteText({ notes }: { notes: string }): React.ReactElement {
  const lines = notes.split('\n')
  return (
    <>
      {lines.map((ln, i) => (
        <div key={i} className={clsx('note-line', ln === '' && 'note-blank')}>
          {ln === '' ? ' ' : ln}
        </div>
      ))}
    </>
  )
}

const stop = (e: React.SyntheticEvent): void => e.stopPropagation()

function GoalCardBase(props: Props): React.ReactElement {
  const { goal, x, y, scale, depth, minimized, percent, selected, dragging, hasHiddenChildren, bg, fg, glow } =
    props
  const toggleCollapse = useStore((s) => s.toggleCollapse)
  const toggleLevelMinimized = useStore((s) => s.toggleLevelMinimized)
  const setPercent = useStore((s) => s.setPercent)
  const addSubGoal = useStore((s) => s.addSubGoal)
  const addSibling = useStore((s) => s.addSibling)
  const updateFields = useStore((s) => s.updateFields)

  const [edit, setEdit] = useState<null | 'title' | 'notes'>(null)
  const [draft, setDraft] = useState('')

  const isRoot = depth === 0
  const isLeaf = goal.children.length === 0
  const st = goal.style ?? {}
  const hh = hashId(goal.id)
  const dur = 5 + (hh % 40) / 10
  const delay = (hh % 50) / 10
  const scaledW = BASE_W * scale
  const baseH = minimized ? TITLE_H : FULL_H

  const innerStyle: React.CSSProperties & Record<string, string | number | undefined> = {
    animationDuration: `${dur}s`,
    animationDelay: `${delay}s`,
    ['--card-bg']: bg,
    color: fg,
    fontFamily: st.font,
    fontSize: st.size ? `${st.size}px` : undefined,
    fontWeight: st.bold ? 700 : undefined,
    fontStyle: st.italic ? 'italic' : undefined
  }

  const startEdit = (which: 'title' | 'notes'): void => {
    setDraft(which === 'title' ? goal.title : goal.notes ?? '')
    setEdit(which)
  }
  const commit = (): void => {
    if (edit === 'title') updateFields(goal.id, { title: draft })
    else if (edit === 'notes') updateFields(goal.id, { notes: draft })
    setEdit(null)
  }

  return (
    <div
      className={clsx('card-outer', isRoot && 'is-root', selected && 'selected', dragging && 'dragging')}
      data-id={goal.id}
      style={
        {
          transform: `translate(${x - scaledW / 2}px, ${y}px) scale(${scale})`,
          transformOrigin: '0 0',
          width: BASE_W,
          height: baseH,
          ['--card-glow']: glow
        } as React.CSSProperties
      }
    >
      <div className={clsx('card-inner', 'floaty', isRoot ? 'root-card' : 'sub-card')} style={innerStyle}>
        <div className="card-title-bar">
          <div className="card-fill" style={{ width: `${Math.round(percent)}%` }} />

          {edit === 'title' ? (
            <input
              className="inline-edit no-drag"
              autoFocus
              value={draft}
              onPointerDown={stop}
              onClick={stop}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  commit()
                } else if (e.key === 'Escape') {
                  setEdit(null)
                }
              }}
            />
          ) : (
            <span
              className="card-title-text"
              title="Double-click to rename"
              onDoubleClick={(e) => {
                e.stopPropagation()
                startEdit('title')
              }}
            >
              {goal.title || 'Untitled'}
            </span>
          )}

          <span className="card-pct">{Math.round(percent)}%</span>

          <div className="title-actions">
            <button
              className="t-act no-drag hover-only"
              title={minimized ? 'Expand this level' : 'Minimise this level to titles'}
              onClick={(e) => {
                e.stopPropagation()
                toggleLevelMinimized(depth)
              }}
            >
              {minimized ? '⊞' : '⊟'}
            </button>
            {goal.children.length > 0 && (
              <button
                className="collapse-btn no-drag"
                title={goal.collapsed ? 'Expand sub-goals' : 'Collapse sub-goals'}
                onClick={(e) => {
                  e.stopPropagation()
                  toggleCollapse(goal.id)
                }}
              >
                {goal.collapsed ? '▼' : '▲'}
              </button>
            )}
          </div>
        </div>

        <div className={clsx('card-body', minimized && 'minimized')} aria-hidden={minimized}>
          {goal.targetDate && (
            <div className={clsx('card-date', !isRoot && 'small')}>
              {isRoot ? '🎯 ' : ''}
              {goal.targetDate}
            </div>
          )}

          {edit === 'notes' ? (
            <textarea
              className="inline-edit notes no-drag"
              autoFocus
              rows={3}
              value={draft}
              onPointerDown={stop}
              onClick={stop}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setEdit(null)
              }}
            />
          ) : goal.notes ? (
            <div
              className="card-notes"
              title="Double-click to edit notes"
              onDoubleClick={(e) => {
                e.stopPropagation()
                startEdit('notes')
              }}
            >
              <NoteText notes={goal.notes} />
            </div>
          ) : (
            <div
              className="card-notes empty"
              title="Double-click to add notes"
              onDoubleClick={(e) => {
                e.stopPropagation()
                startEdit('notes')
              }}
            >
              ＋ notes
            </div>
          )}

          <AttachmentChips goalId={goal.id} attachments={goal.attachments ?? []} />

          <div className="card-spacer" />

          {hasHiddenChildren && goal.children.length > 0 && (
            <div className="hidden-note">▸ {goal.children.length} hidden</div>
          )}

          {isLeaf && (
            <input
              className="card-slider no-drag"
              type="range"
              min={0}
              max={100}
              title="Progress"
              aria-label="Progress"
              value={Math.round(percent)}
              onPointerDown={stop}
              onClick={stop}
              onChange={(e) => setPercent(goal.id, Number(e.target.value))}
            />
          )}
        </div>
      </div>

      {/* contextual add buttons */}
      <button
        className="add-btn add-bottom no-drag"
        title="Add a sub-goal"
        onClick={(e) => {
          e.stopPropagation()
          addSubGoal(goal.id)
        }}
      >
        ＋
      </button>
      {!isRoot && (
        <>
          <button
            className="add-btn add-left no-drag"
            title="Add a goal on this level (before)"
            onClick={(e) => {
              e.stopPropagation()
              addSibling(goal.id, 'before')
            }}
          >
            ＋
          </button>
          <button
            className="add-btn add-right no-drag"
            title="Add a goal on this level (after)"
            onClick={(e) => {
              e.stopPropagation()
              addSibling(goal.id, 'after')
            }}
          >
            ＋
          </button>
        </>
      )}
    </div>
  )
}

export const GoalCard = React.memo(GoalCardBase)
