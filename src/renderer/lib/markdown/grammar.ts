import { decodeNote, encodeNote } from './notes'
import { idToken } from './ids'
import type { Goal } from '@shared/types'

export interface ParsedLine {
  title: string
  targetDate?: string
  percent?: number
  notes?: string
  id?: string
}

const TRAILING_ID = /\s*\^gsv-([A-Za-z0-9_-]+)\s*$/
const ANY_ID = /\s*\^gsv-([A-Za-z0-9_-]+)/
// Trailing bracketed note; body is escaped-pairs or any char that is not ] / backslash.
const TRAILING_NOTE = /\s*(?<!\\)\[((?:\\.|[^\]\\])*)\]\s*$/
const TRAILING_PERCENT = /\s*\((\d{1,3})%\)\s*$/
const TRAILING_DATE = /\s*@(\d{4}-\d{2}-\d{2})\s*$/

function unescapeTitle(s: string): string {
  return s.replace(/\\([\\[\]@()%^])/g, '$1')
}

function escapeTitle(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/\[/g, '\\[')
}

/** Parse the content of a bullet (everything after "- "). */
export function parseLineContent(content: string): ParsedLine {
  let rest = content
  const result: ParsedLine = { title: '' }

  // 1. id token (prefer trailing; fall back to anywhere)
  let m = rest.match(TRAILING_ID)
  if (m) {
    result.id = m[1]
    rest = rest.slice(0, m.index)
  } else {
    m = rest.match(ANY_ID)
    if (m) {
      result.id = m[1]
      rest = rest.replace(ANY_ID, '')
    }
  }

  // 2. trailing notes block
  m = rest.match(TRAILING_NOTE)
  if (m) {
    result.notes = decodeNote(m[1])
    rest = rest.slice(0, m.index)
  }

  // 3. trailing date / percent (in any order, possibly both)
  for (let i = 0; i < 3; i++) {
    let matched = false
    const p = rest.match(TRAILING_PERCENT)
    if (p && result.percent === undefined) {
      result.percent = Math.max(0, Math.min(100, parseInt(p[1], 10)))
      rest = rest.slice(0, p.index)
      matched = true
    }
    const d = rest.match(TRAILING_DATE)
    if (d && result.targetDate === undefined) {
      result.targetDate = d[1]
      rest = rest.slice(0, d.index)
      matched = true
    }
    if (!matched) break
  }

  result.title = unescapeTitle(rest.trim())
  return result
}

/**
 * Build a bullet's content (everything after "- ").
 * `percent` is the value to actually write (leaf = manual, parent = computed).
 */
export function buildLineContent(goal: Goal, percent: number | undefined): string {
  const parts: string[] = [escapeTitle(goal.title)]
  if (goal.targetDate) parts.push(`@${goal.targetDate}`)
  if (percent !== undefined) parts.push(`(${Math.round(percent)}%)`)
  if (goal.notes && goal.notes.length > 0) parts.push(`[${encodeNote(goal.notes)}]`)
  parts.push(idToken(goal.id))
  return parts.join(' ')
}
