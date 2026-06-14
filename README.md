# Zenith Goals

A cross-platform desktop app (Windows + macOS) that visualises a hierarchy of goals as floating,
holographic cards — inspired by Obsidian's graph view. Set an outcome goal and a date, branch it into
performance and process goals (to any depth), track achievement with sliders that roll up the tree, style
each card, and export the whole thing to PDF.

Projects are saved as a single **human-readable Markdown file** (`.gsmd`) you can share or hand-edit.

## ⬇️ Download & install

### 👉 [**Download page**](https://terencekohsengkiat.github.io/zenith-goals/) — one-click buttons that auto-detect your system.

Or grab a file directly from the **[Releases page](https://github.com/terencekohsengkiat/zenith-goals/releases/latest)** → under **Assets**:

| Your system | File to download |
| --- | --- |
| **Windows** | `Zenith-Goals-Setup-0.1.0.exe` |
| **Mac — Apple Silicon** (M1/M2/M3/M4) | `Zenith-Goals-0.1.0-arm64.dmg` |
| **Mac — Intel** | `Zenith-Goals-0.1.0.dmg` |

**Windows:** double-click the `.exe`. If "Windows protected your PC" appears, click **More info → Run anyway** (the app isn't code-signed yet).

**Mac:** open the `.dmg`, drag **Zenith Goals** into **Applications**. On first launch, **right-click (Control-click) the app → Open → Open** (needed once, because the app isn't notarised yet). If it says the app is "damaged", run in Terminal: `xattr -dr com.apple.quarantine "/Applications/Zenith Goals.app"`.

## Features

- **Top-down holographic tree** — a 3D floating main-goal card with vertical sub-goal cards linked by
  glowing connectors. Drag the background to pan, scroll to zoom, **Fit** to frame everything.
- **Any depth** — outcome → performance → process, and beyond. Double-click a card to edit it and add
  sub-goals.
- **Achievement roll-up** — leaf (process) goals have a slider; each parent fills like a bar chart with
  the average of its children, live, all the way to the root.
- **Notes** — per-goal notes shown as small italic text, visually distinct from sub-goals.
- **Collapse by level** — collapse a single card's subtree, or use the **Levels** control to show only the
  first N levels.
- **Styling** — per-card background, font family, colour, size, bold and italic.
- **Attachments** — add links (URLs) and local files (PDF, Word, slides, images, video) to any goal.
  Local files are copied into a `<project>.assets` folder beside the `.gsmd`; the detail view (double-click
  the notes, or "Detail view" in the side panel) shows full notes + media previews. **Share as .zip**
  bundles the `.gsmd` + assets into one file.
- **PDF export** — choose page size, orientation, how many levels to show, and background.

## Requirements (for development / building)

- [Node.js](https://nodejs.org) 18+ (verified on 24) and npm.
- Git (for the GitHub Actions Mac build).

## Run in development

```bash
npm install
npm run dev
```

The app launches with hot-reload. Open `examples/sample.gsmd` (File → Open) to see a populated tree.

## Tests

The Markdown parser/serializer and the roll-up maths are covered by unit tests:

```bash
npm test
```

## Build installers

### Windows (on this machine)

```bash
npm run build:win
```

The NSIS installer is written to `dist-installers/`. (Unsigned builds trigger Windows SmartScreen —
click **More info → Run anyway**. Add a code-signing cert later via `CSC_LINK` to remove this.)

### macOS

A `.dmg` can only be produced on macOS. This repo includes a GitHub Actions workflow that builds **both**
Windows and macOS installers in the cloud:

1. Push this project to a GitHub repository.
2. Create a version tag: `git tag v0.1.0 && git push --tags`.
3. The workflow builds and attaches `Setup.exe` and `.dmg` to a GitHub Release.

Without Apple Developer secrets the `.dmg` is unsigned — users right-click the app → **Open** the first
time. Add the `MAC_CSC_LINK` / `APPLE_*` repository secrets to enable signing + notarization.

## The `.gsmd` file format

A project is plain Markdown:

- **Goals are indented bullets.** Indentation depth = goal level (2 spaces per level; tabs also accepted).
- **Target date:** `@YYYY-MM-DD`.
- **Achievement:** `(NN%)`. Leaves are authoritative; parent percentages are computed (and written for
  readability, but recalculated on load).
- **Notes:** appended in `[ ... ]`, where `//` is a line break and `////` is a blank line.
- **Stable id:** a trailing `^gsv-xxxx` token keys cosmetic styling so it survives renames/reordering.
- **Styling** lives in a trailing `<!-- gsv-styles ... -->` comment, keyed by id. If you delete this
  block, the goals still open perfectly (with default styling).
- **Attachments** live in a trailing `<!-- gsv-attachments ... -->` comment, keyed by id
  (`<id>: <kind> "<label>" <src>`). Links store the URL; local files store a filename inside
  `<project>.assets`. Deleting the block just removes the attachments, not the goals.

Example:

```markdown
---
projectTargetDate: 2028-07-15
schemaVersion: 1
---

- Win Olympic Gold @2028-07-15 (47%) [The dream.//Stay healthy.] ^gsv-root0001
  - Improve fitness (58%) ^gsv-perf0001
    - Train 5x per week (75%) ^gsv-proc0001
    - Altitude camp (40%) ^gsv-proc0002

<!-- gsv-styles
root0001: bg=#16233f fg=#eaf2ff size=18 bold
-->
```

## Project layout

```
src/
  main/      Electron main process (windows, menu, file I/O, PDF export, quit guard)
  preload/   Secure contextBridge API (window.api)
  shared/    Types + IPC contract (used by both processes)
  renderer/  React UI
    lib/markdown/  parser + serializer (the file format)
    lib/           layout (d3-hierarchy), roll-up, tree utils
    components/    Canvas, GoalCard, EdgeLayer, Toolbar, EditorDrawer, ExportDialog
    print/         static render used for PDF export
    state/         Zustand store + actions
```

## Troubleshooting the Windows build (ARM64 machines)

On ARM64 Windows, electron-builder's bundled ARM64 7-Zip (21.02 alpha) can fail to unpack the
`winCodeSign` toolkit with `Cannot set file attribute ... libcrypto.dylib`. The fix is to pre-extract
that toolkit with the bundled **x64** 7-Zip into electron-builder's cache (one-time):

```powershell
$cache = "$env:LOCALAPPDATA\electron-builder\Cache\winCodeSign"
New-Item -ItemType Directory -Force $cache | Out-Null
Invoke-WebRequest "https://github.com/electron-userland/electron-builder-binaries/releases/download/winCodeSign-2.6.0/winCodeSign-2.6.0.7z" -OutFile "$cache\wcs.7z"
& "node_modules\7zip-bin\win\x64\7za.exe" x -snld -bd -y "$cache\wcs.7z" "-o$cache\winCodeSign-2.6.0"
```

Then build with signing auto-discovery off:

```powershell
$env:CSC_IDENTITY_AUTO_DISCOVERY="false"; npm run build:win
```

GitHub Actions runs on x64 runners, so the cloud build is unaffected.

## Note on OneDrive

This project lives in a OneDrive-synced folder. `node_modules/`, `out/`, and `dist-installers/` are
git-ignored; it's worth excluding them from OneDrive sync too (sync churn over tens of thousands of files
can lock builds). Pausing OneDrive while packaging is recommended.
