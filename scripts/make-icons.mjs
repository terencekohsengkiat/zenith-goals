// Generates build/icon.png, build/icon.ico and build/icon.icns from build/icon.svg.
// Run with: npm run icons
import { existsSync, readFileSync, writeFileSync } from 'fs'
import { resolve } from 'path'
import { Resvg } from '@resvg/resvg-js'
import png2icons from 'png2icons'

const root = resolve(import.meta.dirname, '..')

// If you drop your own square artwork at build/source.png, it is used as-is.
// Otherwise the vector at build/icon.svg is rendered.
const srcPng = resolve(root, 'build/source.png')
let png
if (existsSync(srcPng)) {
  png = readFileSync(srcPng)
  console.log('Using build/source.png as the icon source')
} else {
  const svg = readFileSync(resolve(root, 'build/icon.svg'), 'utf8')
  png = new Resvg(svg, { fitTo: { mode: 'width', value: 1024 } }).render().asPng()
}
writeFileSync(resolve(root, 'build/icon.png'), png)

const ico = png2icons.createICO(png, png2icons.BICUBIC, 0, false)
if (!ico) throw new Error('ICO generation failed')
writeFileSync(resolve(root, 'build/icon.ico'), ico)

const icns = png2icons.createICNS(png, png2icons.BICUBIC, 0)
if (!icns) throw new Error('ICNS generation failed')
writeFileSync(resolve(root, 'build/icon.icns'), icns)

console.log('Wrote build/icon.png, build/icon.ico, build/icon.icns')
