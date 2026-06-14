import { describe, it, expect } from 'vitest'
import { moveGoal } from '../src/renderer/lib/tree'
import type { Goal } from '../src/shared/types'

function g(id: string, children: Goal[] = []): Goal {
  return { id, title: id, children }
}

// root
//  ├ a (a1, a2)
//  └ b
function sample(): Goal {
  return g('root', [g('a', [g('a1'), g('a2')]), g('b')])
}

const ids = (n: Goal): string[] => n.children.map((c) => c.id)

describe('moveGoal', () => {
  it('reorders siblings with before/after', () => {
    const r = moveGoal(sample(), 'b', 'a', 'before')
    expect(ids(r)).toEqual(['b', 'a'])
    const r2 = moveGoal(sample(), 'a', 'b', 'after')
    expect(ids(r2)).toEqual(['b', 'a'])
  })

  it('reparents a node as a child of another (re-level)', () => {
    const r = moveGoal(sample(), 'b', 'a', 'child')
    expect(ids(r)).toEqual(['a']) // b removed from root
    const a = r.children[0]
    expect(a.children.map((c) => c.id)).toEqual(['a1', 'a2', 'b'])
  })

  it('moves a deep node up to be a sibling', () => {
    const r = moveGoal(sample(), 'a1', 'b', 'after')
    expect(ids(r)).toEqual(['a', 'b', 'a1'])
    expect(r.children[0].children.map((c) => c.id)).toEqual(['a2'])
  })

  it('refuses to drop a node into its own subtree', () => {
    const r = moveGoal(sample(), 'a', 'a1', 'child')
    expect(r).toEqual(sample()) // unchanged
  })

  it('refuses to move the root', () => {
    const r = moveGoal(sample(), 'root', 'a', 'child')
    expect(r).toEqual(sample())
  })

  it('refuses to add a sibling to the root', () => {
    const r = moveGoal(sample(), 'b', 'root', 'before')
    expect(r).toEqual(sample())
  })
})
