import { chromium } from 'playwright'
import { existsSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
export async function testBrowser(options = {}) {
  const dir = homedir() + '/.cache/ms-playwright'
  let executablePath = process.env.TEST_CHROME
  const bins = existsSync(dir)
    ? readdirSync(dir)
        .filter((p) => p.startsWith('chromium_headless_shell-'))
        .sort()
        .reverse()
    : []
  if (!executablePath && bins.length) {
    const paths = bins.map((p) => dir + '/' + p + '/chrome-headless-shell-linux64/chrome-headless-shell')
    executablePath = paths.find((p) => existsSync(p))
  }
  const args = process.env.SOFTWARE
    ? ['--enable-unsafe-swiftshader']
    : ['--enable-gpu', '--use-gl=angle', '--use-angle=gl', '--enable-unsafe-swiftshader']
  return chromium.launch({ executablePath, args: [...args, '--disable-dev-shm-usage'], ...options })
}
export function attach(page) {
  page.on('pageerror', (e) => console.error(e.stack))
  page.on('console', (m) => {
    if (['warning', 'error'].includes(m.type()) && !m.text().includes('ReadPixels'))
      console.log(m.text().slice(0, 3000))
  })
  page.on('response', (m) => {
    if (m.status() >= 400) console.error(m.url(), m.status())
  })
}
export async function server() {
  if (process.env.ORLANDINA_TEST_URL) return async () => {}
  const { createServer } = await import('vite')
  const s = await createServer({
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 5187, strictPort: true, watch: null, hmr: false },
  })
  await s.listen()
  return () => s.close()
}
export const url = process.env.ORLANDINA_TEST_URL ?? 'http://127.0.0.1:5187'
