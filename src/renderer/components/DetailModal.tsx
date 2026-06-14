import React from 'react'
import clsx from 'clsx'
import type { Attachment } from '@shared/types'
import { useStore } from '../state/store'
import { findGoal } from '../lib/tree'
import { assetUrl, attachmentIcon } from '../lib/attachments'
import { AttachmentManager } from './Attachments'

function previewSrc(a: Attachment): string {
  return a.link ? a.src : assetUrl(a.src)
}

function isPlayableVideo(a: Attachment): boolean {
  if (a.kind !== 'video') return false
  if (!a.link) return true // local video file
  return /\.(mp4|webm|ogg|mov)$/i.test(a.src) // direct file URL (not YouTube etc.)
}

function AttachmentTile({ att }: { att: Attachment }): React.ReactElement {
  const open = (): void => void window.api.openAttachment(att)
  if (att.kind === 'image') {
    return (
      <button className="att-tile media no-drag" onClick={open} title={att.label}>
        <img src={previewSrc(att)} alt={att.label} />
        <span className="att-cap">{att.label}</span>
      </button>
    )
  }
  if (isPlayableVideo(att)) {
    return (
      <div className="att-tile media">
        <video src={previewSrc(att)} controls preload="metadata" />
        <span className="att-cap">{att.label}</span>
      </div>
    )
  }
  return (
    <button className="att-tile file no-drag" onClick={open} title={att.label}>
      <span className="att-ic">{attachmentIcon(att.kind)}</span>
      <span className="att-cap">{att.label}</span>
      <span className="att-open">Open ↗</span>
    </button>
  )
}

export function DetailModal(): React.ReactElement | null {
  const detailId = useStore((s) => s.detailId)
  const root = useStore((s) => s.project.root)
  const close = useStore((s) => s.closeDetail)
  const updateFields = useStore((s) => s.updateFields)

  if (!detailId) return null
  const goal = findGoal(root, detailId)
  if (!goal) return null
  const attachments = goal.attachments ?? []

  return (
    <div className="modal-backdrop" onClick={close}>
      <div className="modal detail" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span className="detail-title">{goal.title || 'Untitled'}</span>
          <button className="drawer-close" onClick={close}>
            ✕
          </button>
        </div>
        <div className="detail-body">
          <label className="field">
            <span>Notes</span>
            <textarea
              className="detail-notes"
              placeholder="Write as much as you like. Enter for a new line; a blank line for a paragraph break."
              value={goal.notes ?? ''}
              onChange={(e) => updateFields(goal.id, { notes: e.target.value })}
            />
          </label>

          <div className="section-label">Attachments</div>
          {attachments.length > 0 && (
            <div className={clsx('att-grid')}>
              {attachments.map((a, i) => (
                <AttachmentTile key={i} att={a} />
              ))}
            </div>
          )}
          <AttachmentManager goalId={goal.id} attachments={attachments} />
        </div>
      </div>
    </div>
  )
}
