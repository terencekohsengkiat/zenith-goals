import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { PrintView } from './print/PrintView'
import './styles/theme.css'
import './styles/print.css'

const hash = window.location.hash.replace(/^#\/?/, '')
const isPrint =
  hash.startsWith('print') ||
  new URLSearchParams(window.location.search).get('mode') === 'print'

const root = createRoot(document.getElementById('root') as HTMLElement)
// Print view renders bare (no StrictMode) to keep the printToPDF ready-signal timing clean.
root.render(isPrint ? <PrintView /> : <React.StrictMode><App /></React.StrictMode>)
