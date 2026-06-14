import { describe, it, expect } from 'vitest'
import { parseProject } from '../src/renderer/lib/markdown/parse'
import { serializeProject } from '../src/renderer/lib/markdown/serialize'
import { computeEffective } from '../src/renderer/lib/rollup'
import type { Goal, ProjectFile } from '../src/shared/types'
import { defaultMeta } from '../src/shared/types'

function findByTitle(root: Goal, title: string): Goal | null {
  if (root.title === title) return root
  for (const c of root.children) {
    const f = findByTitle(c, title)
    if (f) return f
  }
  return null
}

const SPEC = `- Win the championship @2027-01-01
  - Win funding @2027-01-01 (50%) [This requires fundraising.//Approach Nike.//Approach OTSF.//// This also requires sponsorship.]
  - Build the team
    - Hire coach (100%)
    - Hire physio (48%)
`

describe('parse', () => {
  it('parses the spec example: structure, date, percent, notes', () => {
    const p = parseProject(SPEC)
    expect(p.root.title).toBe('Win the championship')
    expect(p.root.targetDate).toBe('2027-01-01')
    expect(p.root.children).toHaveLength(2)

    const funding = findByTitle(p.root, 'Win funding')!
    expect(funding.manualPercent).toBe(50)
    expect(funding.notes).toBe(
      'This requires fundraising.\nApproach Nike.\nApproach OTSF.\n\n This also requires sponsorship.'
    )

    const eff = computeEffective(p.root)
    expect(Math.round(eff.get(findByTitle(p.root, 'Build the team')!.id)!)).toBe(74)
    expect(Math.round(eff.get(p.root.id)!)).toBe(62)
  })

  it('writes computed percents for parents on serialize', () => {
    const out = serializeProject(parseProject(SPEC))
    expect(out).toMatch(/Build the team[^\n]*\(74%\)/)
    expect(out).toMatch(/Win the championship[^\n]*\(62%\)/)
  })
})

describe('round-trip is idempotent', () => {
  const cases: Record<string, string> = {
    spec: SPEC,
    solo: '- Just one goal\n',
    tabs: '- Root\n\t- Child\n\t\t- Grand\n',
    deep: '- L1\n  - L2\n    - L3\n      - L4\n        - L5 (30%)\n'
  }
  for (const [name, input] of Object.entries(cases)) {
    it(name, () => {
      const s1 = serializeProject(parseProject(input))
      const s2 = serializeProject(parseProject(s1))
      expect(s2).toBe(s1)
    })
  }
})

describe('styles', () => {
  const STYLED = `---
schemaVersion: 1
---

- Goal A ^gsv-aaa
  - Goal B ^gsv-bbb

<!-- gsv-styles
aaa: bg=#111111 fg=#ffffff font="Times New Roman" size=18 bold
bbb: bg=#222222 italic
-->
`
  it('parses styles keyed by id', () => {
    const p = parseProject(STYLED)
    expect(p.root.id).toBe('aaa')
    expect(p.root.style).toEqual({
      bg: '#111111',
      fg: '#ffffff',
      font: 'Times New Roman',
      size: 18,
      bold: true
    })
    const b = findByTitle(p.root, 'Goal B')!
    expect(b.style).toEqual({ bg: '#222222', italic: true })
  })

  it('survives a round-trip', () => {
    const s1 = serializeProject(parseProject(STYLED))
    const s2 = serializeProject(parseProject(s1))
    expect(s2).toBe(s1)
    expect(s1).toContain('font="Times New Roman"')
  })

  it('loads fine when the style block is stripped', () => {
    const p = parseProject('- Goal A ^gsv-aaa\n  - Goal B ^gsv-bbb\n')
    expect(p.root.title).toBe('Goal A')
    expect(p.root.style).toBeUndefined()
  })
})

describe('robustness', () => {
  it('handles tabs and spaces equivalently', () => {
    const spaces = parseProject('- Root\n  - Child\n    - Grand\n')
    const tabs = parseProject('- Root\n\t- Child\n\t\t- Grand\n')
    expect(tabs.root.children[0].title).toBe('Child')
    expect(tabs.root.children[0].children[0].title).toBe('Grand')
    expect(spaces.root.children[0].children[0].title).toBe('Grand')
  })

  it('assigns fresh ids to duplicate id tokens', () => {
    const p = parseProject('- A ^gsv-dup\n  - B ^gsv-dup\n')
    const a = p.root
    const b = p.root.children[0]
    expect(a.id).not.toBe(b.id)
  })

  it('round-trips notes containing a URL through a project model', () => {
    const project: ProjectFile = {
      meta: defaultMeta(),
      root: {
        id: 'r1',
        title: 'Has URL',
        notes: 'See https://example.com/path',
        children: []
      }
    }
    const text = serializeProject(project)
    const back = parseProject(text)
    expect(back.root.notes).toBe('See https://example.com/path')
  })
})
