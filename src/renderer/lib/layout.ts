import { hierarchy, tree, type HierarchyPointNode } from 'd3-hierarchy'
import type { Goal, GoalId } from '@shared/types'

// Card geometry at scale 1 (the main goal). Deeper levels are scaled down.
export const BASE_W = 232
export const FULL_H = 176 // full card height (with body) — fixed so connectors always meet
export const TITLE_H = 56 // title-bar-only height (minimised)
const NODE_SLOT_W = 208 // horizontal slot per node (siblings sit this far apart)
export const LEVEL_H = 200 // vertical distance between levels

/** Each level is 75% of the one above, with a sensible floor. */
export function scaleFor(depth: number): number {
  return depth === 0 ? 1 : Math.max(0.5, Math.pow(0.75, depth))
}

export interface PositionedNode {
  id: GoalId
  goal: Goal
  depth: number
  x: number // centre x
  y: number // top y
  width: number // scaled visual width
  height: number // scaled visual height
  scale: number
  minimized: boolean
  hasHiddenChildren: boolean
}

export interface LayoutEdge {
  id: string
  path: string
}

export interface LayoutResult {
  nodes: PositionedNode[]
  edges: LayoutEdge[]
  width: number
  height: number
}

interface LNode {
  id: GoalId
  goal: Goal
  depth: number
  hasHiddenChildren: boolean
  children: LNode[]
}

function buildLayoutTree(goal: Goal, depth: number, levelLimit: number | null): LNode {
  const limitHidesChildren = levelLimit !== null && depth + 1 >= levelLimit
  const collapsed = !!goal.collapsed
  const showChildren = !collapsed && !limitHidesChildren
  const children = showChildren
    ? goal.children.map((c) => buildLayoutTree(c, depth + 1, levelLimit))
    : []
  return {
    id: goal.id,
    goal,
    depth,
    hasHiddenChildren: goal.children.length > 0 && !showChildren,
    children
  }
}

function dims(depth: number, minimized: boolean): { w: number; h: number; s: number } {
  const s = scaleFor(depth)
  return { w: BASE_W * s, h: (minimized ? TITLE_H : FULL_H) * s, s }
}

export function computeLayout(
  root: Goal,
  levelLimit: number | null,
  minimizedLevels: number[]
): LayoutResult {
  const minSet = new Set(minimizedLevels)
  const lroot = buildLayoutTree(root, 0, levelLimit)
  const h = hierarchy<LNode>(lroot, (d) => d.children)

  const layout = tree<LNode>()
    .nodeSize([NODE_SLOT_W, LEVEL_H])
    .separation((a, b) => (a.parent === b.parent ? 1.0 : 1.35))
  layout(h)

  const points = h.descendants() as HierarchyPointNode<LNode>[]
  let minX = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const p of points) {
    const { w, h: hh } = dims(p.data.depth, minSet.has(p.data.depth))
    minX = Math.min(minX, p.x - w / 2)
    maxX = Math.max(maxX, p.x + w / 2)
    maxY = Math.max(maxY, p.y + hh)
  }
  const PAD = 90
  const offsetX = PAD - minX
  const offsetY = PAD

  const nodes: PositionedNode[] = points.map((p) => {
    const minimized = minSet.has(p.data.depth)
    const { w, h: hh, s } = dims(p.data.depth, minimized)
    return {
      id: p.data.id,
      goal: p.data.goal,
      depth: p.data.depth,
      x: p.x + offsetX,
      y: p.y + offsetY,
      width: w,
      height: hh,
      scale: s,
      minimized,
      hasHiddenChildren: p.data.hasHiddenChildren
    }
  })

  const edges: LayoutEdge[] = []
  for (const p of points) {
    if (!p.parent) continue
    const parent = p.parent
    const pd = dims(parent.data.depth, minSet.has(parent.data.depth))
    const sx = parent.x + offsetX
    const sy = parent.y + offsetY + pd.h
    const tx = p.x + offsetX
    const ty = p.y + offsetY
    const my = (sy + ty) / 2
    edges.push({
      id: `${parent.data.id}->${p.data.id}`,
      path: `M${sx},${sy} C${sx},${my} ${tx},${my} ${tx},${ty}`
    })
  }

  return {
    nodes,
    edges,
    width: maxX - minX + PAD * 2,
    height: maxY + PAD * 2
  }
}
