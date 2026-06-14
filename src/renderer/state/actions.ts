import type { OpenResult } from '@shared/ipc-contract'
import { useStore } from './store'

export async function confirmDiscard(): Promise<boolean> {
  if (!useStore.getState().dirty) return true
  return window.confirm('You have unsaved changes. Discard them?')
}

export async function doNew(): Promise<void> {
  if (!(await confirmDiscard())) return
  useStore.getState().newProject()
}

export async function doOpen(): Promise<void> {
  if (!(await confirmDiscard())) return
  const res = await window.api.openFile()
  if (res) useStore.getState().loadText(res.text, res.path)
}

export async function doOpenPath(path: string): Promise<void> {
  if (!(await confirmDiscard())) return
  const res = await window.api.openPath(path)
  if (res) useStore.getState().loadText(res.text, res.path)
}

export async function loadOpened(res: OpenResult): Promise<void> {
  if (!(await confirmDiscard())) return
  useStore.getState().loadText(res.text, res.path)
}

export async function doSave(): Promise<boolean> {
  const st = useStore.getState()
  const text = st.serialize()
  if (st.filePath) {
    await window.api.saveFile({ path: st.filePath, text })
  } else {
    const res = await window.api.saveFileAs({
      text,
      suggestedName: st.suggestedName(),
      currentPath: null
    })
    if (!res) return false
    st.setFilePath(res.path)
  }
  useStore.getState().markSaved()
  return true
}

export async function doSaveAs(): Promise<boolean> {
  const st = useStore.getState()
  const text = st.serialize()
  const res = await window.api.saveFileAs({
    text,
    suggestedName: st.suggestedName(),
    currentPath: st.filePath
  })
  if (!res) return false
  st.setFilePath(res.path)
  useStore.getState().markSaved()
  return true
}

export async function doShareZip(): Promise<void> {
  const st = useStore.getState()
  if (!st.filePath) {
    if (!(await doSaveAs())) return
  } else if (st.dirty) {
    await doSave()
  }
  await window.api.shareZip()
}
