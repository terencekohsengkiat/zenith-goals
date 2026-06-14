import { describe, it, expect } from 'vitest'
import { buildColourMap, GOLD, SUB_DEFAULT, hslLighten, idealText } from '../src/renderer/lib/colour'
import type { Goal } from '../src/shared/types'

function g(id: string, children: Goal[] = [], style?: Goal['style']): Goal {
  return { id, title: id, children, style }
}

describe('colour inheritance', () => {
  it('main goal is gold, sub-goals use the default, sub-sub is a lighter shade of the sub', () => {
    const root = g('r', [g('a', [g('a1')])])
    const { bg } = buildColourMap(root)
    expect(bg.get('r')).toBe(GOLD)
    expect(bg.get('a')).toBe(SUB_DEFAULT)
    expect(bg.get('a1')).toBe(hslLighten(SUB_DEFAULT, 0.5))
  })

  it('a deeper level lightens from its (possibly custom) parent colour', () => {
    const root = g('r', [g('a', [g('a1', [g('a2')])], { bg: '#3a7d44' })])
    const { bg } = buildColourMap(root)
    expect(bg.get('a')).toBe('#3a7d44') // user override
    expect(bg.get('a1')).toBe(hslLighten('#3a7d44', 0.5))
    expect(bg.get('a2')).toBe(hslLighten(hslLighten('#3a7d44', 0.5), 0.5))
  })

  it('auto text contrast: dark ink on light bg, light ink on dark bg', () => {
    expect(idealText('#ffffff')).toBe('#10151f')
    expect(idealText('#101820')).toBe('#e9eef7')
  })

  it('respects a user-set font colour', () => {
    const { fg } = buildColourMap(g('r', [g('a', [], { fg: '#ff0000' })]))
    expect(fg.get('a')).toBe('#ff0000')
  })
})
