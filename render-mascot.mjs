import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import ts from 'typescript'

// Run from workspace root. All module requests stay in the local browser fixture.
const base = 'apps/storefront/'
const source = await readFile(base + 'app/portrait-model.ts', 'utf8')
const three = base + 'node_modules/three/'
const files = {
  '/':
    '<canvas></canvas><script type="importmap">' +
    JSON.stringify({
      imports: { three: '/three.module.js', 'three/examples/jsm/objects/MarchingCubes.js': '/cubes.js' },
    }) +
    '</script>',
  '/three.module.js': await readFile(three + 'build/three.module.js'),
  '/three.core.js': await readFile(three + 'build/three.core.js'),
  '/cubes.js': await readFile(three + 'examples/jsm/objects/MarchingCubes.js'),
  '/portrait.js': ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText,
}
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 260))
  })
  await page.route('**/*', (route) => {
    const path = new URL(route.request().url()).pathname
    return files[path]
      ? route.fulfill({ body: files[path], contentType: path === '/' ? 'text/html' : 'text/javascript' })
      : route.abort()
  })
  await page.goto('http://localhost/')
  const data = await page.evaluate(async () => {
    const { createPortrait, rest } = await import('/portrait.js')
    const canvas = document.querySelector('canvas')
    const view = createPortrait(canvas, 1344)
    view.render(rest())
    const png = canvas.toDataURL()
    view.dispose()
    return png.split(',')[1]
  })
  const poster = await sharp(Buffer.from(data, 'base64')).resize(1120).webp({ quality: 93 }).toBuffer()
  await writeFile(base + 'public/mascot.webp', poster)
  console.log('Poster bytes', poster.length)
} finally {
  await browser.close()
}
