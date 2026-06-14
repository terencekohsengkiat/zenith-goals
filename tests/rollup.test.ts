import { describe, it, expect } from 'vitest'
import { computeEffective } from '../src/renderer/lib/rollup'
import type { Goal } from '../src/shared/types'

function leaf(id: string, pct: number): Goal {
  return { id, title: id, manualPercent: pct, children: [] }
}

describe('rollup', () => {
  it('leaf uses its manual percent (default 0)', () => {
    const a = leaf('a', 42)
    const b: Goal = { id: 'b', title: 'b', children: [] }
    expect(computeEffective(a).get('a')).toBe(42)
    expect(computeEffective(b).get('b')).toBe(0)
  })

  it('parent is the unweighted average of direct children', () => {
    const root: Goal = {
      id: 'r',
      title: 'r',
      children: [leaf('a', 100), leaf('b', 48)]
    }
    expect(computeEffective(root).get('r')).toBe(74)
  })

  it('rolls up recursively (average of children, not of all leaves)', () => {
    const root: Goal = {
      id: 'r',
      title: 'r',
      children: [
        { id: 'p', title: 'p', children: [leaf('a', 0), leaf('b', 0), leaf('c', 0)] },
        leaf('d', 100)
      ]
    }
    // p = 0, d = 100  ->  root = 50  (NOT (0+0+0+100)/4 = 25)
    expect(computeEffective(root).get('r')).toBe(50)
  })

  it('clamps out-of-range manual values', () => {
    expect(computeEffective(leaf('a', 150)).get('a')).toBe(100)
    expect(computeEffective(leaf('a', -10)).get('a')).toBe(0)
  })
})
