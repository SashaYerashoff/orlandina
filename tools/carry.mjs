// Simulate passing just the stand-alone HTML to a different machine.
// There are no sibling assets, network requests or local storage.
import assert from 'node:assert/strict'
import { copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { readArchive } from '../src/core/backup.js'
import { testBrowser } from './browser.mjs'

const browser = await testBrowser()
const dir = mkdtempSync(join(tmpdir(), 'Для Сони — '))
const file = join(dir, 'Орландина и Маз #1.html')
const entry = pathToFileURL(file).href
try {
  copyFileSync(new URL('../release/Orlandina.html', import.meta.url), file)
  const context = await browser.newContext({
    offline: true,
    viewport: { width: 896, height: 503 },
    acceptDownloads: true,
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('request', (req) => {
    const u = req.url()
    if (!u.startsWith('blob:') && !u.startsWith('data:') && u !== entry) errors.push(u.slice(0, 164))
  })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Storage unavailable', 'SecurityError')
      },
    })
  })
  page.setDefaultTimeout(16200)
  const click = async (cmd) => {
    await page
      .locator('[data-action="' + cmd + '"]:visible')
      .last()
      .click()
    await page.waitForSelector('.curtain', { state: 'hidden' })
  }
  await page.goto(entry, { waitUntil: 'domcontentloaded' })
  await click('home')
  await page.waitForSelector('.display')
  await page.keyboard.press('r')
  await page.waitForSelector('.pointer')
  const spot = await page.locator('.pointer b').textContent()
  assert.ok(spot.length)
  await page.keyboard.press('r')
  await page.waitForSelector('.pointer', { state: 'hidden' })
  await page.keyboard.press('Tab')
  await click('details-0')
  await click('travel-0')
  await page.waitForSelector('.display')
  await page.waitForSelector('.tip kbd')
  assert.match(await page.locator('.tip').textContent(), /Пробел/)
  await page.keyboard.down('w')
  try {
    await page.waitForFunction(() => parseInt(document.querySelector('#blocks b')?.textContent) > 0)
  } finally {
    await page.keyboard.up('w')
  }
  await page.keyboard.press('Escape')
  await click('settings')
  await click('saves')
  assert.match(await page.locator('[data-status]').textContent(), /Скачай копию/)
  const download = page.waitForEvent('download')
  await click('export')
  const saved = await download
  const record = readArchive(readFileSync(await saved.path(), 'utf8'))
  const count = record?.data.worlds[0].parts.filter((v) => v === 1).length
  assert.ok(count > 0)
  assert.deepEqual(errors, [])
  assert.equal(readdirSync(dir).length, 1)
  console.log(
    'Isolated renamed file OK, storage blocked, offline R, assistance, JSON backup with',
    count,
    'bricks',
  )
  await context.close()
} finally {
  await browser.close()
  rmSync(dir, { recursive: true, force: true })
}
