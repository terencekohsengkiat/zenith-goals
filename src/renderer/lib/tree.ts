import type { Goal, GoalId } from '@shared/types'
import { newId } from './markdown/ids'

export function findGoal(root: Goal, id: GoalId): Goal | null {
  if (root.id === id) return root
  for (const c of root.children) {
    const f = findGoal(c, id)
    if (f) return f
  }
  return null
}

export function findParent(root: Goal, id: GoalId): Goal | null {
  for (const c of root.children) {
    if (c.id === id) return root
    const f = findParent(c, id)
    if (f) return f
  }
  return null
}

/** Immutable update: clone only the path to the matched node; share the rest. */
export function updateGoal(root: Goal, id: GoalId, updater: (g: Goal) => Goal): Goal {
  if (root.id === id) return updater(root)
  let changed = false
  const children = root.children.map((c) => {
    const nc = updateGoal(c, id, updater)
    if (nc !== c) changed = true
    return nc
  })
  return changed ? { ...root, children } : root
}

export function addChild(root: Goal, parentId: GoalId, child: Goal): Goal {
  return updateGoal(root, parentId, (p) => ({
    ...p,
    collapsed: false,
    children: [...p.children, child]
  }))
}

/** Remove a node by id. The root itself is never removed. */
export function removeGoal(root: Goal, id: GoalId): Goal {
  if (root.children.every((c) => c.id !== id) && root.children.length === 0) return root
  return {
    ...root,
    children: root.children.filter((c) => c.id !== id).map((c) => removeGoal(c, id))
  }
}

export function newGoal(title = 'New goal'): Goal {
  return { id: newId(), title, children: [] }
}

/** True if `id` is `node` itself or anywhere in its subtree. */
export function isWithin(node: Goal, id: GoalId): boolean {
  if (node.id === id) return true
  return node.children.some((c) => isWithin(c, id))
}

export type DropPosition = 'before' | 'after' | 'child'

/**
 * Move `dragId` relative to `targetId`:
 *  - 'child'  -> append as the last child of target (reparent / re-level)
 *  - 'before' -> insert as the previous sibling of target
 *  - 'after'  -> insert as the next sibling of target
 * No-ops if the move is invalid (onto itself, into its own subtree, or a
 * sibling-drop on the root).
 */
export function moveGoal(
  root: Goal,
  dragId: GoalId,
  targetId: GoalId,
  position: DropPosition
): Goal {
  if (dragId === targetId) return root
  const dragNode = findGoal(root, dragId)
  if (!dragNode) return root
  if (isWithin(dragNode, targetId)) return root // can't drop into own subtree
  if (root.id === dragId) return root // never move the root

  const removed = removeGoal(root, dragId)

  if (position === 'child') {
    return updateGoal(removed, targetId, (t) => ({
      ...t,
      collapsed: false,
      children: [...t.children, dragNode]
    }))
  }

  const parent = findParent(removed, targetId)
  if (!parent) return root // target is the root: can't add a sibling to it
  return updateGoal(removed, parent.id, (p) => {
    const idx = p.children.findIndex((c) => c.id === targetId)
    const insertAt = position === 'before' ? idx : idx + 1
    const next = [...p.children]
    next.splice(insertAt, 0, dragNode)
    return { ...p, children: next }
  })
}

export function maxDepth(root: Goal): number {
  if (root.children.length === 0) return 1
  return 1 + Math.max(...root.children.map(maxDepth))
}

export function countNodes(root: Goal): number {
  return 1 + root.children.reduce((acc, c) => acc + countNodes(c), 0)
}
