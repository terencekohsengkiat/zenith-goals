// Small colour helpers for the card theming (gold root, inherited lighter sub-sub
// shades, contrast-aware text, and selection glow).
import type { Goal, GoalId } from '@shared/types'

export const GOLD = '#c8a02e' // default colour for the main goal
export const SUB_DEFAULT = '#21365c' // default colour for sub-goals

function clamp01(x: number): number {
  return Math.max(0, Math.min(1, x))
}

function parseHex(hex: string): { r: number; g: number; b: number } | null {
  let h = hex.trim().replace(/^#/, '')
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null
  const n = parseInt(h, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function toHex(r: number, g: number, b: number): string {
  const c = (v: number): string => Math.round(clamp01(v / 255) * 255).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2
  const d = max - min
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  return [h, s, l]
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = l * 255
    return [v, v, v]
  }
  const hue = (t: number): number => {
    if (t < 0) t += 1
    if (t > 1) t -= 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  return [hue(h + 1 / 3) * 255, hue(h) * 255, hue(h - 1 / 3) * 255]
}

/** Lighten in HSL space (preserves hue/saturation) by moving lightness `amount`
 * of the way toward full. amount 0.5 ≈ "50% lighter shade". */
export function hslLighten(hex: string, amount: number): string {
  const rgb = parseHex(hex)
  if (!rgb) return hex
  const [h, s, l] = rgbToHsl(rgb.r, rgb.g, rgb.b)
  const nl = clamp01(l + (1 - l) * amount)
  const [r, g, b] = hslToRgb(h, s, nl)
  return toHex(r, g, b)
}

export function luminance(hex: string): number {
  const rgb = parseHex(hex)
  if (!rgb) return 0
  return 0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b
}

/** Dark ink for light backgrounds, light ink for dark backgrounds. */
export function idealText(hex: string): string {
  return luminance(hex) > 150 ? '#10151f' : '#e9eef7'
}

/** A brighter, slightly more saturated version of the colour for selection glow. */
export function selectionGlow(hex: string): string {
  const rgb = parseHex(hex)
  if (!rgb) return '#6db3ff'
  const [h, s, l] = rgbToHsl(rgb.r, rgb.g, rgb.b)
  const [r, g, b] = hslToRgb(h, clamp01(s * 1.1 + 0.06), clamp01(l + (1 - l) * 0.5))
  return toHex(r, g, b)
}

export interface ColourMap {
  bg: Map<GoalId, string>
  fg: Map<GoalId, string>
  glow: Map<GoalId, string>
}

/**
 * Resolve every card's colour: user colour wins; otherwise gold for the main
 * goal, the default for sub-goals, and each deeper level a 50%-lighter shade of
 * its parent. Font colour auto-contrasts unless the user set one.
 */
export function buildColourMap(root: Goal): ColourMap {
  const bg = new Map<GoalId, string>()
  const fg = new Map<GoalId, string>()
  const glow = new Map<GoalId, string>()
  const walk = (g: Goal, depth: number, parentBg: string): void => {
    const base =
      g.style?.bg ?? (depth === 0 ? GOLD : depth === 1 ? SUB_DEFAULT : hslLighten(parentBg, 0.5))
    bg.set(g.id, base)
    fg.set(g.id, g.style?.fg ?? idealText(base))
    glow.set(g.id, selectionGlow(base))
    g.children.forEach((c) => walk(c, depth + 1, base))
  }
  walk(root, 0, SUB_DEFAULT)
  return { bg, fg, glow }
}
