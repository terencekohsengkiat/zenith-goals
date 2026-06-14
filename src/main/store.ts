import Store from 'electron-store'

interface Schema {
  recentFiles: string[]
  windowBounds?: { width: number; height: number; x?: number; y?: number }
}

export const store = new Store<Schema>({
  defaults: {
    recentFiles: []
  }
})
