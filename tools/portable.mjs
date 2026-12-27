import { build } from 'vite'
import { mkdirSync, readFileSync, readdirSync, writeFileSync, renameSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { extname } from 'node:path'

const project = fileURLToPath(new URL('../', import.meta.url))
process.chdir(project)
const { output } = await build({
  configFile: false,
  base: './',
  logLevel: 'error',
  build: {
    target: 'es2022',
    write: false,
    cssCodeSplit: false,
    modulePreload: false,
    assetsInlineLimit: 10000000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
const main = output.find((a) => a.type === 'chunk' && a.isEntry)
const worker = output.find((a) => a.fileName.includes('fall.worker-'))
const style = output.find((a) => a.fileName.endsWith('.css'))
const base = output.find((a) => a.fileName === 'index.html')
if (!worker || !main || !base || !style || output.length !== 4)
  throw Error('Unexpected portable bundle ' + output.map((a) => a.fileName).join())
const mime = {
  '.bin': 'application/octet-stream',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ogg': 'audio/ogg',
  '.skin': 'application/octet-stream',
}
function uri(file) {
  const type = mime[extname(file)]
  if (!type) throw Error('Unknown file ' + file)
  return 'data:' + type + ';base64,' + readFileSync('public/' + file).toString('base64')
}
const assets = {}
for (const folder of ['art', 'audio']) {
  for (const name of readdirSync('public/' + folder).sort()) {
    if (name.startsWith('.') || name === 'logo.webp') continue
    const path = folder + '/' + name
    assets[path] = uri(path)
  }
}
const notices = readdirSync('public/licenses')
  .sort()
  .map((key) => key.toUpperCase() + '\n' + readFileSync('public/licenses/' + key, 'utf8'))
  .join('\n\n')
const safe = (s) => String(s).replace(/<\/script/gi, '<\\/script')
const block = (id, value) => '<script type="text/plain" id="' + id + '">' + safe(value) + '</script>'
let css = style.source
  .replaceAll('url(../art/paintings.webp)', 'var(--paintings)')
  .replaceAll('url(../art/wall.webp)', 'var(--wall)')
if (css.includes('../art/')) throw Error('Unresolved style dependency')
const declarations = [
  'importedAssets()',
  'function importedAssets(){const root=document.documentElement.style;',
  "const map=JSON.parse(document.getElementById('game-assets').textContent);",
  "for(const k of ['paintings','wall'])root.setProperty('--'+k,'url('+map['art/'+k+'.webp']+')')}",
  main.code,
].join('\n')
const bundle = [
  block('game-assets', JSON.stringify(assets)),
  block('game-physics', worker.source),
  block('third-party-notices', notices),
  '<script type="module">' + safe(declarations) + '</script>',
].join('\n')
const html = base.source
  .replace(/<link rel="preload"[^>]+>/, '')
  .replace('./paw.svg', () => uri('paw.svg'))
  .replace('./art/logo.webp', () => uri('art/logo.webp'))
  .replace(/<script type="module"[^>]*><\/script>/, '')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>' + css + '</style>')
  .replace('</body>', () => bundle + '\n</body>')
mkdirSync('release', { recursive: true })
const dest = 'release/Orlandina.html'
writeFileSync(dest + '.tmp', html)
renameSync(dest + '.tmp', dest)
console.log(dest, (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB')
