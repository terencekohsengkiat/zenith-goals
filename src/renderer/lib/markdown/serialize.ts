import * as YAML from 'yaml'
import type { AppMeta, Goal, ProjectFile } from '@shared/types'
import { buildLineContent } from './grammar'
import { serializeStyleBlock } from './styleBlock'
import { serializeAttachmentsBlock } from './attachmentsBlock'
import { computeEffective } from '../rollup'

function serializeFrontmatter(meta: AppMeta): string {
  const clean: Record<string, unknown> = { schemaVersion: meta.schemaVersion }
  if (meta.projectTargetDate) clean.projectTargetDate = meta.projectTargetDate
  if (meta.view) clean.view = meta.view
  if (meta.levelLimit !== undefined) clean.levelLimit = meta.levelLimit
  if (meta.minimizedLevels && meta.minimizedLevels.length > 0)
    clean.minimizedLevels = meta.minimizedLevels
  const yaml = YAML.stringify(clean).trimEnd()
  return `---\n${yaml}\n---`
}

export function serializeProject(project: ProjectFile): string {
  const effective = computeEffective(project.root)

  const lines: string[] = []
  const walk = (g: Goal, depth: number): void => {
    const isLeaf = g.children.length === 0
    // Leaves write their manual value; parents write the computed rollup (decorative).
    const percent = isLeaf ? g.manualPercent ?? 0 : effective.get(g.id) ?? 0
    lines.push('  '.repeat(depth) + '- ' + buildLineContent(g, percent))
    g.children.forEach((c) => walk(c, depth + 1))
  }
  walk(project.root, 0)

  const frontmatter = serializeFrontmatter(project.meta)
  const body = lines.join('\n')
  const styleBlock = serializeStyleBlock(project.root)
  const attachBlock = serializeAttachmentsBlock(project.root)

  let out = `${frontmatter}\n\n${body}\n`
  if (styleBlock) out += `\n${styleBlock}\n`
  if (attachBlock) out += `\n${attachBlock}\n`
  if (project.rawTrailing) out += `\n${project.rawTrailing}\n`
  return out
}
