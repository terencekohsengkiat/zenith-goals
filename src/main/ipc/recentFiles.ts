import { basename } from 'path'
import { existsSync } from 'fs'
import { store } from '../store'
import type { RecentItem } from '../../shared/ipc-contract'

const MAX = 10

export function addRecent(filePath: string): void {
  const list = store.get('recentFiles', []).filter((p) => p !== filePath)
  list.unshift(filePath)
  store.set('recentFiles', list.slice(0, MAX))
}

export function getRecent(): RecentItem[] {
  const list = store.get('recentFiles', []).filter((p) => existsSync(p))
  store.set('recentFiles', list)
  return list.map((p) => ({ path: p, name: basename(p) }))
}

export function clearRecent(): void {
  store.set('recentFiles', [])
}
