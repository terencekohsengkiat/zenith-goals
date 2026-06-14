import React, { useEffect } from 'react'
import { Toolbar } from './components/Toolbar'
import { Canvas } from './components/Canvas'
import { EditorDrawer } from './components/EditorDrawer'
import { ExportDialog } from './components/ExportDialog'
import { DetailModal } from './components/DetailModal'
import { useStore } from './state/store'
import { doNew, doOpen, doOpenPath, doSave, doSaveAs, doShareZip, loadOpened } from './state/actions'

function AboutModal({ onClose }: { onClose: () => void }): React.ReactElement {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal about" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>About</span>
          <button className="drawer-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="modal-body about-body">
          <h2>◈ Zenith Goals</h2>
          <p>
            Visualise outcome, performance and process goals as floating holographic cards. Drag the
            background to pan, scroll to zoom, double-click a card to edit it and add sub-goals.
          </p>
          <p>
            Move the slider on a process (leaf) goal to set its achievement — parent cards fill up
            automatically as the average of their children.
          </p>
          <p className="muted">
            Projects are saved as a single, human-readable Markdown file (<code>.gsmd</code>) you can
            share with anyone or edit by hand.
          </p>
        </div>
      </div>
    </div>
  )
}

export function App(): React.ReactElement {
  const aboutOpen = useStore((s) => s.aboutOpen)
  const setAboutOpen = useStore((s) => s.setAboutOpen)
  const setExportOpen = useStore((s) => s.setExportOpen)
  const select = useStore((s) => s.select)
  const closeDetail = useStore((s) => s.closeDetail)
  const zoomBy = useStore((s) => s.zoomBy)
  const fitView = useStore((s) => s.fitView)

  useEffect(() => {
    const offMenu = window.api.onMenuCommand((cmd) => {
      switch (cmd) {
        case 'new':
          void doNew()
          break
        case 'open':
          void doOpen()
          break
        case 'save':
          void doSave()
          break
        case 'saveAs':
          void doSaveAs()
          break
        case 'exportPdf':
          setExportOpen(true)
          break
        case 'shareZip':
          void doShareZip()
          break
        case 'zoomIn':
          zoomBy(1.2)
          break
        case 'zoomOut':
          zoomBy(0.83)
          break
        case 'zoomFit':
          fitView()
          break
        case 'about':
          setAboutOpen(true)
          break
      }
    })
    const offRecent = window.api.onOpenRecent((p) => void doOpenPath(p))
    const offOpened = window.api.onOpenedFile((res) => void loadOpened(res))
    const offClose = window.api.onRequestSaveClose(async () => {
      const ok = await doSave()
      if (ok) window.api.confirmClose()
    })
    return () => {
      offMenu()
      offRecent()
      offOpened()
      offClose()
    }
  }, [setAboutOpen, setExportOpen, zoomBy, fitView])

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        closeDetail()
        select(null)
        setExportOpen(false)
        setAboutOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [select, closeDetail, setExportOpen, setAboutOpen])

  return (
    <div className="app">
      <Toolbar />
      <div className="stage">
        <Canvas />
        <EditorDrawer />
      </div>
      <ExportDialog />
      <DetailModal />
      {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}
    </div>
  )
}
