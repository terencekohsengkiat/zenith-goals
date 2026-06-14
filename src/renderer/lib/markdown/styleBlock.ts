import type { Goal, GoalStyle, GoalId } from '@shared/types'

// The cosmetic style table lives in a trailing HTML comment:
//   <!-- gsv-styles
//   <id>: bg=#.. fg=#.. font="Times New Roman" size=16 bold italic
//   -->
// Keyed by stable goal id so it survives rename/reorder/duplicate-title.

export const STYLE_BLOCK_RE = /<!--\s*gsv-styles\b([\s\S]*?)-->/

const TOKEN_RE = /(\w+)=(?:"([^"]*)"|(\S+))|\b(bold|italic|nonotes)\b/g

export interface StyleBlockExtract {
  styles: Map<GoalId, GoalStyle>
  /** body text with the style block removed */
  body: string
  /** anything after the style block, preserved verbatim */
  trailing?: string
}

export function extractStyleBlock(body: string): StyleBlockExtract {
  const m = body.match(STYLE_BLOCK_RE)
  if (!m || m.index === undefined) {
    return { styles: new Map(), body }
  }
  const styles = parseStyleLines(m[1])
  const before = body.slice(0, m.index)
  const after = body.slice(m.index + m[0].length).trim()
  return { styles, body: before, trailing: after || undefined }
}

export function parseStyleLines(text: string): Map<GoalId, GoalStyle> {
  const map = new Map<GoalId, GoalStyle>()
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const colon = line.indexOf(':')
    if (colon < 0) continue
    const id = line.slice(0, colon).trim()
    if (!id) continue
    const style: GoalStyle = {}
    let t: RegExpExecArray | null
    TOKEN_RE.lastIndex = 0
    const rhs = line.slice(colon + 1)
    while ((t = TOKEN_RE.exec(rhs)) !== null) {
      const key = t[1]
      const val = t[2] !== undefined ? t[2] : t[3]
      const flag = t[4]
      if (flag === 'bold') style.bold = true
      else if (flag === 'italic') style.italic = true
      else if (flag === 'nonotes') style.hideNotes = true
      else if (key === 'bg') style.bg = val
      else if (key === 'fg') style.fg = val
      else if (key === 'font') style.font = val
      else if (key === 'size') {
        const n = parseInt(val, 10)
        if (!Number.isNaN(n)) style.size = n
      }
    }
    if (Object.keys(style).length > 0) map.set(id, style)
  }
  return map
}

function styleHasContent(s?: GoalStyle): s is GoalStyle {
  if (!s) return false
  return (
    s.bg !== undefined ||
    s.fg !== undefined ||
    s.font !== undefined ||
    s.size !== undefined ||
    !!s.bold ||
    !!s.italic ||
    !!s.hideNotes
  )
}

function serializeOneStyle(id: GoalId, s: GoalStyle): string {
  const parts: string[] = []
  if (s.bg) parts.push(`bg=${s.bg}`)
  if (s.fg) parts.push(`fg=${s.fg}`)
  if (s.font) parts.push(s.font.includes(' ') ? `font="${s.font}"` : `font=${s.font}`)
  if (s.size !== undefined) parts.push(`size=${s.size}`)
  if (s.bold) parts.push('bold')
  if (s.italic) parts.push('italic')
  if (s.hideNotes) parts.push('nonotes')
  return `${id}: ${parts.join(' ')}`
}

/** Walk the tree and emit a style block, or "" if no node has styling. */
export function serializeStyleBlock(root: Goal): string {
  const lines: string[] = []
  const walk = (g: Goal): void => {
    if (styleHasContent(g.style)) lines.push(serializeOneStyle(g.id, g.style))
    g.children.forEach(walk)
  }
  walk(root)
  if (lines.length === 0) return ''
  return `<!-- gsv-styles\n${lines.join('\n')}\n-->`
}
