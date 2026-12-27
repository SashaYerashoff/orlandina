import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { testBrowser, url, server } from './browser.mjs'
import { Collection } from '../src/core/collection.js'
import { SAVE_ID } from '../src/core/catalog.js'
import { archive, progress, readArchive, previousKey } from '../src/core/backup.js'

const file = process.argv.includes('--file')
const target = file ? new URL('../release/Orlandina.html', import.meta.url).href : url
const close = file ? async () => {} : await server()
const bin = await testBrowser()
const page = await bin.newPage({
  viewport: { width: 1144, height: 690 },
  acceptDownloads: true,
  offline: file,
})
const output = '.work/game'
const name = file ? 'stashP' : 'stashD'
mkdirSync(output, { recursive: true })
const errors = []
page.setDefaultTimeout(17400)
page.on('pageerror', (err) => errors.push(String(err)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 177))
})
const snap = async (key) => {
  await page.screenshot({ path: output + '/' + name + '-' + key + '.png', animations: 'disabled' })
  console.log(name, key)
}
const choose = (s) => 'button[data-action="' + s + '"]:visible'
const click = async (cmd) => {
  await page.locator(choose(cmd)).last().click()
  await page.waitForSelector('.curtain', { state: 'hidden' })
}
const peek = async (k) => page.evaluate((k) => localStorage.getItem(k), k)
const show = async () => {
  await click('settings')
  await click('saves')
  await page.waitForSelector('.saves')
}
const load = async (text) => {
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), click('import')])
  await picker.setFiles({
    name: 'Orlandina.test.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  })
}
const sample = new Collection(null)
sample.collect(0, [0, 3, 41, 97])
sample.wear('towel')
sample.data.settings.music = 0.28
sample.data.lives = 7
sample.data.worlds[2].furthest = 14
const original = JSON.stringify(sample.data)
const other = new Collection(null)
for (let i = 0; i < 4; i++) {
  const w = other.data.worlds[i]
  other.collect(i, w.parts.map((_, k) => k).slice(0, -1))
  other.win(i)
}
other.scatter([1, 3], 'story')
other.chair(0, 0)
other.wear('sweater')
other.data.lives = 3
const imported = archive(other.data)
try {
  await page.goto(target, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.cover .actions')
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [SAVE_ID, original])
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.cover .actions')
  await show()
  await snap('start')
  const [download] = await Promise.all([page.waitForEvent('download'), click('export')])
  assert.match(download.suggestedFilename(), /^Orlandina-.*\.json$/)
  const saved = readFileSync(await download.path(), 'utf8')
  assert.deepEqual(progress(readArchive(saved).data), progress(sample.data))
  await load('<wrong type>')
  await page.waitForSelector('.problem')
  assert.equal(await peek(SAVE_ID), original)
  await load(imported)
  await page.waitForSelector('.comparison')
  await snap('compare')
  assert.equal(await peek(SAVE_ID), original)
  assert.equal(await peek(previousKey), null)
  await page.keyboard.press('Escape')
  await page.waitForSelector('.saved-scenes')
  assert.equal(await peek(SAVE_ID), original)
  await page.setViewportSize({ width: 390, height: 844 })
  await load(imported)
  await page.waitForSelector('.comparison')
  await snap('phone')
  await click('accept')
  await page.waitForSelector('.display')
  const data = JSON.parse(await peek(SAVE_ID))
  assert.deepEqual(data, { ...other.data, settings: sample.data.settings })
  assert.deepEqual(progress(readArchive(await peek(previousKey)).data), progress(sample.data))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForSelector('.cover .actions')
  await page.setViewportSize({ width: 844, height: 390 })
  await click('home')
  await page.waitForSelector('.display')
  await page.keyboard.press('Escape')
  await page.waitForSelector(choose('resume'))
  await click('settings')
  await snap('options')
  await click('saves')
  await snap('swap')
  await click('undo')
  await snap('undo')
  await click('accept')
  await page.waitForSelector('.display')
  assert.deepEqual(JSON.parse(await peek(SAVE_ID)), sample.data)
  assert.deepEqual(progress(readArchive(await peek(previousKey)).data), progress(other.data))
  await page.setViewportSize({ width: 1104, height: 650 })
  await page.keyboard.press('Escape')
  await page.waitForSelector(choose('resume'))
  await show()
  await snap('finish')
  assert.deepEqual(errors, [])
  console.log('Backup, malformed input, preview, cancel, storage, settings, and undo OK')
} finally {
  if (errors.length) console.error(errors)
  await bin.close()
  await close()
}
