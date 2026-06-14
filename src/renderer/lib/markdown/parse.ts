import * as YAML from 'yaml'
import type { AppMeta, Attachment, Goal, GoalId, GoalStyle, ProjectFile } from '@shared/types'
import { defaultMeta, SCHEMA_VERSION } from '@shared/types'
import { parseLineContent, type ParsedLine } from './grammar'
import { STYLE_BLOCK_RE, parseStyleLines } from './styleBlock'
import { ATTACH_BLOCK_RE, parseAttachLines } from './attachmentsBlock'
import { newId } from './ids'

const FRONTMATTER_RE = /^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?/
const BULLET_RE = /^([ \t]*)-\s+(.*)$/

function extractFrontmatter(text: string): { meta: AppMeta; body: string } {
  const m = text.match(FRONTMATTER_RE)
  if (!m) return { meta: defaultMeta(), body: text }
  let parsed: Record<string, unknown> = {}
  try {
    parsed = (YAML.parse(m[1]) as Record<string, unknown>) ?? {}
  } catch {
    parsed = {}
  }
  const meta: AppMeta = {
    ...defaultMeta(),
    ...parsed,
    schemaVersion:
      typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : SCHEMA_VERSION
  }
  return { meta, body: text.slice(m[0].length) }
}

/** Leading whitespace width, counting a tab as 2 columns. */
function indentWidth(ws: string): number {
  let w = 0
  for (const ch of ws) w += ch === '\t' ? 2 : 1
  return w
}

interface StackEntry {
  indent: number
  node: Goal
}

export function parseProject(text: string): ProjectFile {
  const { meta, body } = extractFrontmatter(text)

  const styleM = body.match(STYLE_BLOCK_RE)
  const attM = body.match(ATTACH_BLOCK_RE)
  const styles = styleM ? parseStyleLines(styleM[1]) : new Map<GoalId, GoalStyle>()
  const attachments = attM ? parseAttachLines(attM[1]) : new Map<GoalId, Attachment[]>()

  const styleIdx = styleM?.index ?? Infinity
  const attIdx = attM?.index ?? Infinity
  const firstBlock = Math.min(styleIdx, attIdx)
  const bulletBody = firstBlock === Infinity ? body : body.slice(0, firstBlock)
  let lastEnd = 0
  if (styleM && styleM.index !== undefined) lastEnd = Math.max(lastEnd, styleM.index + styleM[0].length)
  if (attM && attM.index !== undefined) lastEnd = Math.max(lastEnd, attM.index + attM[0].length)
  const trailing = lastEnd > 0 ? body.slice(lastEnd).trim() || undefined : undefined

  const usedIds = new Set<GoalId>()
  const assignId = (raw?: string): string => {
    if (raw && !usedIds.has(raw)) {
      usedIds.add(raw)
      return raw
    }
    let id = newId()
    while (usedIds.has(id)) id = newId()
    usedIds.add(id)
    return id
  }

  const makeGoal = (parsed: ParsedLine): Goal => {
    const id = assignId(parsed.id)
    const style: GoalStyle | undefined = parsed.id ? styles.get(parsed.id) : undefined
    const atts: Attachment[] | undefined = parsed.id ? attachments.get(parsed.id) : undefined
    const goal: Goal = { id, title: parsed.title, children: [] }
    if (parsed.targetDate) goal.targetDate = parsed.targetDate
    if (parsed.notes !== undefined) goal.notes = parsed.notes
    if (parsed.percent !== undefined) goal.manualPercent = parsed.percent
    if (style) goal.style = { ...style }
    if (atts && atts.length > 0) goal.attachments = atts.map((a) => ({ ...a }))
    return goal
  }

  const stack: StackEntry[] = []
  let root: Goal | null = null

  for (const rawLine of bulletBody.split(/\r?\n/)) {
    const m = rawLine.match(BULLET_RE)
    if (!m) continue
    const indent = indentWidth(m[1])
    const node = makeGoal(parseLineContent(m[2]))

    while (stack.length > 0 && stack[stack.length - 1].indent >= indent) stack.pop()

    if (stack.length === 0) {
      if (root === null) {
        root = node
      } else {
        // Extra top-level bullet: attach under the existing root so nothing is lost.
        root.children.push(node)
      }
    } else {
      stack[stack.length - 1].node.children.push(node)
    }
    stack.push({ indent, node })
  }

  if (root === null) {
    root = { id: newId(), title: 'New Goal', children: [] }
  }

  return { meta, root, rawTrailing: trailing }
}
