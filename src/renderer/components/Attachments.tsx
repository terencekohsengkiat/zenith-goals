import React, { useState } from 'react'
import clsx from 'clsx'
import type { Attachment, GoalId } from '@shared/types'
import { useStore } from '../state/store'
import { doSaveAs } from '../state/actions'
import { attachmentIcon, kindFromSrc } from '../lib/attachments'

const stop = (e: React.SyntheticEvent): void => e.stopPropagation()

function openAttachment(att: Attachment): void {
  void window.api.openAttachment(att)
}

/** Compact, clickable chips shown on a card. */
export function AttachmentChips({
  goalId,
  attachments
}: {
  goalId: GoalId
  attachments: Attachment[]
}): React.ReactElement {
  const openDetail = useStore((s) => s.openDetail)
  const max = 3
  const shown = attachments.slice(0, max)
  const extra = attachments.length - shown.length
  return (
    <div className="chips">
      {shown.map((a, i) => (
        <button
          key={i}
          className="chip no-drag"
          title={a.label}
          onClick={(e) => {
            stop(e)
            openAttachment(a)
          }}
        >
          <span className="chip-ic">{attachmentIcon(a.kind)}</span>
          <span className="chip-label">{a.label}</span>
        </button>
      ))}
      {extra > 0 && (
        <button
          className="chip more no-drag"
          onClick={(e) => {
            stop(e)
            openDetail(goalId)
          }}
        >
          +{extra}
        </button>
      )}
      <button
        className="chip manage no-drag hover-only"
        title="Attachments & detail view"
        onClick={(e) => {
          stop(e)
          openDetail(goalId)
        }}
      >
        📎
      </button>
    </div>
  )
}

/** Add/list/remove attachments — used in the side panel and the detail modal. */
export function AttachmentManager({
  goalId,
  attachments,
  compact
}: {
  goalId: GoalId
  attachments: Attachment[]
  compact?: boolean
}): React.ReactElement {
  const addAttachments = useStore((s) => s.addAttachments)
  const removeAttachment = useStore((s) => s.removeAttachment)
  const filePath = useStore((s) => s.filePath)
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')

  const addLink = (): void => {
    const u = url.trim()
    if (!u) return
    const src = /^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : `https://${u}`
    let lab = label.trim()
    if (!lab) {
      try {
        lab = new URL(src).hostname
      } catch {
        lab = src
      }
    }
    addAttachments(goalId, [{ kind: kindFromSrc(src, true), label: lab, src, link: true }])
    setUrl('')
    setLabel('')
  }

  const addFiles = async (): Promise<void> => {
    if (!filePath) {
      const ok = await doSaveAs()
      if (!ok) return
    }
    const res = await window.api.pickAttachments()
    if (res.error === 'unsaved') {
      window.alert('Please save the project first so attached files have a home.')
      return
    }
    if (res.attachments && res.attachments.length > 0) addAttachments(goalId, res.attachments)
  }

  return (
    <div className="attach-mgr" onPointerDown={stop}>
      {attachments.length > 0 && (
        <div className={clsx('attach-list', compact && 'compact')}>
          {attachments.map((a, i) => (
            <div key={i} className="attach-row">
              <button className="chip no-drag" title={a.label} onClick={() => openAttachment(a)}>
                <span className="chip-ic">{attachmentIcon(a.kind)}</span>
                <span className="chip-label">{a.label}</span>
              </button>
              <button
                className="attach-del no-drag"
                title="Remove"
                onClick={() => removeAttachment(goalId, i)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="attach-add">
        <input
          className="no-drag"
          type="text"
          placeholder="Paste a link (URL)…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') addLink()
          }}
        />
        <input
          className="no-drag attach-lbl"
          type="text"
          placeholder="Label (optional)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') addLink()
          }}
        />
      </div>
      <div className="attach-btns">
        <button className="tb-btn no-drag" onClick={addLink}>
          🔗 Add link
        </button>
        <button className="tb-btn no-drag" onClick={() => void addFiles()}>
          📎 Add file
        </button>
      </div>
    </div>
  )
}
