import { describe, it, expect } from 'vitest'
import { parseProject } from '../src/renderer/lib/markdown/parse'
import { serializeProject } from '../src/renderer/lib/markdown/serialize'
import type { Goal } from '../src/shared/types'

function find(root: Goal, title: string): Goal | null {
  if (root.title === title) return root
  for (const c of root.children) {
    const f = find(c, title)
    if (f) return f
  }
  return null
}

const SRC = `- Win Gold ^gsv-r1
  - Train hard ^gsv-a1

<!-- gsv-attachments
r1: pdf "Plan" plan.pdf
r1: link "Footage" https://youtu.be/abc
a1: image "Chart" chart.png
-->
`

describe('attachments', () => {
  it('parses attachments keyed by goal id, deriving link vs file', () => {
    const p = parseProject(SRC)
    expect(p.root.attachments).toEqual([
      { kind: 'pdf', label: 'Plan', src: 'plan.pdf', link: false },
      { kind: 'link', label: 'Footage', src: 'https://youtu.be/abc', link: true }
    ])
    expect(find(p.root, 'Train hard')!.attachments).toEqual([
      { kind: 'image', label: 'Chart', src: 'chart.png', link: false }
    ])
  })

  it('round-trips (serialize → parse → serialize is stable)', () => {
    const s1 = serializeProject(parseProject(SRC))
    const s2 = serializeProject(parseProject(s1))
    expect(s2).toBe(s1)
    expect(s1).toContain('<!-- gsv-attachments')
  })

  it('keeps styles and attachments blocks together on round-trip', () => {
    const withBoth = `- A ^gsv-x\n\n<!-- gsv-styles\nx: bg=#111111 bold\n-->\n\n<!-- gsv-attachments\nx: link "Site" https://example.com\n-->\n`
    const p = parseProject(withBoth)
    expect(p.root.style).toEqual({ bg: '#111111', bold: true })
    expect(p.root.attachments?.[0].src).toBe('https://example.com')
    const s1 = serializeProject(p)
    const s2 = serializeProject(parseProject(s1))
    expect(s2).toBe(s1)
  })
})
