import { createServer } from 'node:http'
import { createReadStream, existsSync, realpathSync, statSync } from 'node:fs'
import { BlockList } from 'node:net'
import { networkInterfaces } from 'node:os'
import { fileURLToPath } from 'node:url'
import { extname, resolve, sep } from 'node:path'
import { spawn } from 'node:child_process'

const root = fileURLToPath(new URL('../dist/', import.meta.url))
const lan = process.argv.indexOf('--lan')
const host = lan === -1 ? '127.0.0.1' : process.argv[lan + 1]
const clients = new BlockList()
if (lan !== -1) {
  const nic = Object.values(networkInterfaces())
    .flat()
    .find((item) => !item.internal && item.family === 'IPv4' && item.address === host)
  if (!nic?.cidr || !/^(?:192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(host)) {
    console.error('После --lan укажите частный IPv4-адрес этого компьютера в домашней сети.')
    process.exit(1)
  }
  clients.addSubnet(host, Number(nic.cidr.split('/')[1]))
}
const download = fileURLToPath(new URL('../release/Orlandina.html', import.meta.url))
const local = Number(process.env.ORLANDINA_PORT || 4397)
const origin = 'http://' + host + ':' + local
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.skin': 'application/octet-stream',
  '.bin': 'application/octet-stream',
  '.ogg': 'audio/ogg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.wasm': 'application/wasm',
}
if (!existsSync(resolve(root, 'index.html'))) {
  console.error('Нет сборки. Из папки игры выполните npm run build.')
  process.exit(1)
}
function launch() {
  console.log('Orlandina · ' + origin + '/')
  if (process.argv.includes('--no-open') || process.env.ORLANDINA_OPEN === '0') return
  const cmd = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'rundll32' : 'xdg-open'
  const args = process.platform === 'win32' ? ['url.dll,FileProtocolHandler', origin + '/'] : [origin + '/']
  const child = spawn(cmd, args, { detached: true, stdio: 'ignore' })
  child.on('error', () => console.log('Откройте в браузере ' + origin + '/'))
  child.unref()
}
const server = createServer((req, res) => {
  const fail = (n) => {
    res.writeHead(n)
    res.end()
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(405)
  if (req.headers.host !== host + ':' + local) return fail(403)
  if (lan !== -1 && !clients.check(req.socket.remoteAddress)) return fail(403)
  let file
  try {
    const path = decodeURIComponent(new URL(req.url, origin).pathname)
    if (lan !== -1 && path === '/Orlandina.html') {
      file = download
      res.setHeader('Content-Disposition', 'attachment; filename="Orlandina.html"')
    } else {
      file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
      if (!file.startsWith(resolve(root) + sep) || !mime[extname(file)]) return fail(404)
    }
    if (realpathSync(file) !== file) return fail(404)
    const st = statSync(file)
    if (!st.isFile()) return fail(404)
    res.writeHead(200, {
      'Content-Length': st.size,
      'Content-Type': mime[extname(file)],
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'X-Orlandina': 'game',
    })
  } catch {
    return fail(404)
  }
  if (req.method === 'HEAD') return res.end()
  const stream = createReadStream(file)
  stream.on('error', () => res.destroy())
  stream.pipe(res)
})
server.on('error', async (e) => {
  if (e.code === 'EADDRINUSE') {
    try {
      const r = await fetch(origin + '/', {
        method: 'HEAD',
        redirect: 'error',
        signal: AbortSignal.timeout(1000),
      })
      if (r.headers.get('x-orlandina') === 'game') return launch()
    } catch {}
  }
  console.error(
    'Не удалось запустить игру на ' + origin + '. Можно открыть release/Orlandina.html напрямую в браузере.',
  )
  process.exitCode = 1
})
server.listen(local, host, () => {
  launch()
  console.log('Чтобы завершить работу локального сервера, нажмите Ctrl+C.')
})
