import type { Attachment, Goal, GoalId, AttachmentKind } from '@shared/types'
import { isUrl } from '../attachments'

// Attachments live in a trailing comment block, keyed by goal id:
//   <!-- gsv-attachments
//   <id>: image "VO2 chart" vo2-chart.png
//   <id>: link "Race footage" https://youtu.be/xxxx
//   -->

export const ATTACH_BLOCK_RE = /<!--\s*gsv-attachments\b([\s\S]*?)-->/
const LINE_RE = /^([^:\s]+):\s*(\w+)\s+"((?:\\.|[^"\\])*)"\s+(.*)$/

const KINDS = new Set<AttachmentKind>([
  'link',
  'image',
  'video',
  'audio',
  'pdf',
  'doc',
  'slides',
  'file'
])

export function parseAttachLines(text: string): Map<GoalId, Attachment[]> {
  const map = new Map<GoalId, Attachment[]>()
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const m = line.match(LINE_RE)
    if (!m) continue
    const id = m[1]
    const kind = (KINDS.has(m[2] as AttachmentKind) ? m[2] : 'file') as AttachmentKind
    const label = m[3].replace(/\\(.)/g, '$1')
    const src = m[4].trim()
    if (!src) continue
    const att: Attachment = { kind, label, src, link: isUrl(src) }
    const list = map.get(id)
    if (list) list.push(att)
    else map.set(id, [att])
  }
  return map
}

function escapeLabel(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

export function serializeAttachmentsBlock(root: Goal): string {
  const lines: string[] = []
  const walk = (g: Goal): void => {
    if (g.attachments && g.attachments.length > 0) {
      for (const a of g.attachments) {
        lines.push(`${g.id}: ${a.kind} "${escapeLabel(a.label)}" ${a.src}`)
      }
    }
    g.children.forEach(walk)
  }
  walk(root)
  if (lines.length === 0) return ''
  return `<!-- gsv-attachments\n${lines.join('\n')}\n-->`
}
