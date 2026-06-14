import { customAlphabet } from 'nanoid'

// Short, URL/markdown-safe ids. 8 chars from a 36-symbol alphabet ≈ 2.8e12 space —
// ample for a single document and short enough to stay unobtrusive in the file.
const nano = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyz', 8)

export function newId(): string {
  return nano()
}

/** The trailing token written on each bullet, e.g. "^gsv-a1b2c3d4". */
export function idToken(id: string): string {
  return `^gsv-${id}`
}

export const ID_TOKEN_RE = /\^gsv-([A-Za-z0-9_-]+)/
