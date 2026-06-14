import React, { useEffect, useMemo, useRef, useState } from 'react'
import type { Goal, GoalId } from '@shared/types'
import type { DropPosition } from '../lib/tree'
import { useStore } from '../state/store'
import { computeLayout } from '../lib/layout'
import { computeEffective } from '../lib/rollup'
import { buildColourMap, SUB_DEFAULT } from '../lib/colour'
import { GoalCard } from './GoalCard'
import { EdgeLayer } from './EdgeLayer'

const EMPTY: number[] = []

function structureSig(root: Goal): string {
  const parts: string[] = []
  const walk = (g: Goal): void => {
    parts.push(`${g.id}.${g.collapsed ? 1 : 0}.${g.children.length}`)
    g.children.forEach(walk)
  }
  walk(root)
  return parts.join('|')
}

function buildIdMap(root: Goal): Map<GoalId, Goal> {
  const m = new Map<GoalId, Goal>()
  const walk = (g: Goal): void => {
    m.set(g.id, g)
    g.children.forEach(walk)
  }
  walk(root)
  return m
}

interface DropState {
  id: GoalId
  position: DropPosition
}

export function Canvas(): React.ReactElement {
  const root = useStore((s) => s.project.root)
  const levelLimit = useStore((s) => s.project.meta.levelLimit ?? null)
  const minimizedLevels = useStore((s) => s.project.meta.minimizedLevels) ?? EMPTY
  const view = useStore((s) => s.project.meta.view ?? { panX: 0, panY: 0, zoom: 1 })
  const selectedId = useStore((s) => s.selectedId)
  const select = useStore((s) => s.select)
  const moveGoal = useStore((s) => s.moveGoal)
  const setView = useStore((s) => s.setView)
  const setViewport = useStore((s) => s.setViewport)
  const setContentSize = useStore((s) => s.setContentSize)
  const fitView = useStore((s) => s.fitView)

  const containerRef = useRef<HTMLDivElement>(null)
  const panRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null)
  const dragRef = useRef<{ id: GoalId; x: number; y: number; started: boolean; captured: boolean } | null>(
    null
  )
  const rafId = useRef<number | null>(null)

  const [draggingId, setDraggingId] = useState<GoalId | null>(null)
  const [drop, setDrop] = useState<DropState | null>(null)

  const sig = structureSig(root)
  const minSig = minimizedLevels.join(',')
  const layout = useMemo(
    () => computeLayout(root, levelLimit, minimizedLevels),
    [sig, levelLimit, minSig] // eslint-disable-line react-hooks/exhaustive-deps
  )
  const effective = useMemo(() => computeEffective(root), [root])
  const idMap = useMemo(() => buildIdMap(root), [root])
  const colours = useMemo(() => buildColourMap(root), [root])

  useEffect(() => {
    setContentSize(layout.width, layout.height)
  }, [layout.width, layout.height, setContentSize])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setViewport(el.clientWidth, el.clientHeight))
    ro.observe(el)
    setViewport(el.clientWidth, el.clientHeight)
    return () => ro.disconnect()
  }, [setViewport])

  const rootId = root.id
  const fittedFor = useRef<string>('')
  useEffect(() => {
    if (fittedFor.current !== rootId && layout.width > 0) {
      fittedFor.current = rootId
      requestAnimationFrame(() => fitView())
    }
  }, [rootId, layout.width, fitView])

  const scheduleView = (panX: number, panY: number, zoom: number): void => {
    if (rafId.current != null) return
    rafId.current = requestAnimationFrame(() => {
      rafId.current = null
      setView({ panX, panY, zoom })
    })
  }

  const computeDrop = (clientX: number, clientY: number, dragId: GoalId): DropState | null => {
    const stack = document.elementsFromPoint(clientX, clientY)
    const el = stack
      .map((e) => (e as HTMLElement).closest?.('.card-outer') as HTMLElement | null)
      .find((e) => e && e.dataset.id && e.dataset.id !== dragId)
    if (!el || !el.dataset.id) return null
    const rect = el.getBoundingClientRect()
    const rel = (clientX - rect.left) / rect.width
    const position: DropPosition = rel < 0.32 ? 'before' : rel > 0.68 ? 'after' : 'child'
    return { id: el.dataset.id, position }
  }

  const onPointerDown = (e: React.PointerEvent): void => {
    if (e.button !== 0) return
    const target = e.target as HTMLElement
    if (target.closest('.no-drag')) return // sliders, buttons, inline inputs handle themselves
    const card = target.closest('.card-outer') as HTMLElement | null
    if (card && card.dataset.id) {
      // Do NOT capture the pointer yet — capturing here retargets click/dblclick
      // to the canvas and breaks double-click-to-edit. Capture only once a drag starts.
      dragRef.current = { id: card.dataset.id, x: e.clientX, y: e.clientY, started: false, captured: false }
      return
    }
    select(null)
    panRef.current = { x: e.clientX, y: e.clientY, panX: view.panX, panY: view.panY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: React.PointerEvent): void => {
    const d = dragRef.current
    if (d) {
      if (!d.started && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) {
        d.started = true
        setDraggingId(d.id)
        select(d.id)
      }
      if (d.started) {
        if (!d.captured) {
          try {
            e.currentTarget.setPointerCapture(e.pointerId)
          } catch {
            /* noop */
          }
          d.captured = true
        }
        setDrop(computeDrop(e.clientX, e.clientY, d.id))
      }
      return
    }
    const p = panRef.current
    if (!p) return
    scheduleView(p.panX + (e.clientX - p.x), p.panY + (e.clientY - p.y), view.zoom)
  }

  const onPointerUp = (e: React.PointerEvent): void => {
    const d = dragRef.current
    if (d) {
      if (d.started && drop) moveGoal(d.id, drop.id, drop.position)
      else if (!d.started) select(d.id)
      dragRef.current = null
      setDraggingId(null)
      setDrop(null)
    }
    panRef.current = null
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {
      /* noop */
    }
  }

  const onWheel = (e: React.WheelEvent): void => {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = e.clientX - rect.left
    const cy = e.clientY - rect.top
    const factor = e.deltaY < 0 ? 1.1 : 0.9
    const zoom = Math.max(0.2, Math.min(2.5, view.zoom * factor))
    const wx = (cx - view.panX) / view.zoom
    const wy = (cy - view.panY) / view.zoom
    scheduleView(cx - wx * zoom, cy - wy * zoom, zoom)
  }

  const cards = useMemo(
    () =>
      layout.nodes.map((n) => {
        const goal = idMap.get(n.id)
        if (!goal) return null
        return (
          <GoalCard
            key={n.id}
            goal={goal}
            x={n.x}
            y={n.y}
            scale={n.scale}
            depth={n.depth}
            minimized={n.minimized}
            percent={effective.get(n.id) ?? 0}
            selected={selectedId === n.id}
            dragging={draggingId === n.id}
            hasHiddenChildren={n.hasHiddenChildren}
            bg={colours.bg.get(n.id) ?? SUB_DEFAULT}
            fg={colours.fg.get(n.id) ?? '#e9eef7'}
            glow={colours.glow.get(n.id) ?? '#6db3ff'}
          />
        )
      }),
    [layout, idMap, effective, colours, selectedId, draggingId]
  )

  const dropNode = drop ? layout.nodes.find((n) => n.id === drop.id) : null

  return (
    <div
      ref={containerRef}
      className={draggingId ? 'canvas is-dragging' : 'canvas'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onWheel={onWheel}
    >
      <div className="canvas-bg" />
      <div
        className="viewport"
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate(${view.panX}px, ${view.panY}px) scale(${view.zoom})`
        }}
      >
        <EdgeLayer edges={layout.edges} width={layout.width} height={layout.height} />
        {cards}
        {dropNode && drop && (
          <DropIndicator
            position={drop.position}
            x={dropNode.x}
            y={dropNode.y}
            width={dropNode.width}
            height={dropNode.height}
          />
        )}
      </div>
    </div>
  )
}

function DropIndicator({
  position,
  x,
  y,
  width,
  height
}: {
  position: DropPosition
  x: number
  y: number
  width: number
  height: number
}): React.ReactElement {
  if (position === 'child') {
    return (
      <div className="drop-child" style={{ left: x - width / 2, top: y, width, height }} aria-hidden />
    )
  }
  const left = position === 'before' ? x - width / 2 - 12 : x + width / 2 + 4
  return <div className="drop-bar" style={{ left, top: y, height }} aria-hidden />
}
