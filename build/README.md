# Build resources

electron-builder reads installer assets from this folder.

Drop icon files here to brand the app and installers (optional — without them the
default Electron icon is used and builds still succeed):

- `icon.ico` — Windows (256×256 or larger, multi-resolution)
- `icon.icns` — macOS
- `icon.png` — 1024×1024 source (Linux / fallback)

A quick way to generate all three from one 1024×1024 PNG:

```
npx electron-icon-builder --input=icon.png --output=./ --flatten
```
