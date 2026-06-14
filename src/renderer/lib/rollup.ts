import type { Goal, GoalId } from '@shared/types'

function clamp(n: number): number {
  if (Number.isNaN(n)) return 0
  return Math.max(0, Math.min(100, n))
}

/**
 * Effective achievement for every node:
 *   leaf   -> its manual percent (default 0)
 *   parent -> unweighted average of its DIRECT children's effective percents
 * Returns a map of id -> float percent (kept unrounded to avoid drift).
 */
export function computeEffective(root: Goal): Map<GoalId, number> {
  const map = new Map<GoalId, number>()
  const walk = (n: Goal): number => {
    let value: number
    if (!n.children || n.children.length === 0) {
      value = clamp(n.manualPercent ?? 0)
    } else {
      const sum = n.children.reduce((acc, c) => acc + walk(c), 0)
      value = clamp(sum / n.children.length)
    }
    map.set(n.id, value)
    return value
  }
  walk(root)
  return map
}

export function isLeaf(g: Goal): boolean {
  return !g.children || g.children.length === 0
}
