import { server, url, attach, testBrowser } from './browser.mjs'
import { mkdirSync } from 'node:fs'
const root = '.work/game'
mkdirSync(root, { recursive: true })
const close = await server()
const browser = await testBrowser()
try {
  const page = await browser.newPage({
    viewport: { width: Number(process.env.W || 1360), height: Number(process.env.H || 768) },
  })
  attach(page)
  await page.goto(url + '/?fixed&inspect')
  await page.waitForFunction(() => window.orlandina?.ready, undefined, { timeout: 30000 })
  const action = async (command) =>
    page.evaluate(async (v) => {
      const game = window.orlandina
      game.gl.info.autoReset = false
      const fixedShot = v.startsWith('shot/')
      if (v.startsWith('#')) {
        game.view.time = Number(v.slice(1))
        game.draw(0)
      } else if (v.startsWith('chase/')) {
        const [_, n, time] = v.split('/')
        const show = game.show
        while (!show.record.complete && !show.record.error) await new Promise((r) => setTimeout(r, 60))
        if (show.record.error) throw new Error(show.record.error)
        show.review = true
        show.start('fall')
        show.chase = null
        show.focus(+n)
        if (time && show.chase) {
          const { start, end } = show.chase
          show.scrub(start + (end - start) * +time)
        }
        show.paint()
      } else if (v === 'all') {
        game.profile.data.worlds.forEach((s, i) => {
          s.parts.fill(1)
          game.profile.placed[i] = s.parts.length
          s.boss = true
        })
      } else if (v.startsWith('seats')) {
        const amount = Number(v.split('/')[1] ?? 12)
        for (let j = 0; j < amount; j++) game.profile.data.worlds[j % 4].chairs.push(Math.floor(j / 4))
        await game.travel(-1)
      } else if (v === 'scattered') {
        game.profile.data.worlds.forEach((s, i) => {
          s.parts.fill(1)
          game.profile.placed[i] = s.parts.length
          s.boss = true
        })
        game.profile.scatter([0, 1, 2, 3], 'finale')
        await game.travel(-1)
      } else if (v.startsWith('dress-')) {
        game.profile.wear(v.slice(6))
      } else if (v.startsWith('lens/')) {
        game.show.shots.set(v.split('/').slice(1).map(Number), 0)
      } else if (v.startsWith('movie/')) {
        const [_, state, age, index] = v.split('/')
        if (!game.show) throw new Error('No movie')
        const show = game.show
        if (['fall', 'still', 'leave'].includes(state)) {
          while (!show.record.complete && !show.record.error) await new Promise((r) => setTimeout(r, 80))
          if (show.record.error) throw new Error(show.record.error)
          if (state === 'fall') show.fall = show.record.impact + Number(age)
          else show.fall = show.record.last
        }
        show.index = Number(index ?? 0)
        show.start(state, Number(age))
        show.time = Number(age) + 1.55
        show.paint()
      } else if (v.startsWith('fight/')) {
        const { Pilot } = await import('/tools/traverse.mjs')
        const pilot = new Pilot(game.stage)
        const [_, count] = v.split('/')
        for (let j = 0; j < Number(count); j++) game.stage.step(1 / 120, pilot.fight())
        game.follow.reset()
      } else if (v.startsWith('life/')) {
        const [_, hp, lives] = v.split('/')
        if (hp) game.stage.boss.hp = +hp
        if (lives) game.profile.data.lives = +lives
      } else if (v.startsWith('wait/')) {
        const [_, count, action] = v.split('/')
        for (let n = 0; n < Number(count); n++) {
          game.stage.step(1 / 120, n === 0 && action ? { [action]: true } : {})
        }
      } else if (v.startsWith('orbit/')) {
        const [_, yaw, pitch = 0, zoom = 0] = v.split('/')
        game.follow.yaw = Number(yaw)
        game.follow.pitch = Number(pitch)
        game.follow.zoom = Number(zoom)
        game.follow.cut = true
        game.follow.returnTime = 4
      } else if (v.startsWith('zoom/')) {
        game.follow.zoom = Number(v.split('/')[1])
        game.follow.cut = true
      } else if (v.startsWith('f/')) {
        const at = v.split('/')
        const { spawn } = await import('/src/play/avatar.js')
        const f = game.stage.level.surfaces.find((s) => s.index === Number(at[1]))
        const p = game.stage.p
        spawn(p, f)
        p.z += Number(at[2] ?? 0)
        p.x += Number(at[3] ?? 0)
        p.yaw = Number(at[4] ?? 0)
        game.stage.step(1 / 120, {})
        if (at[5]) for (let n = 0; n < Number(at[5]); n++) game.stage.step(1 / 120, {})
        game.follow.reset()
      } else if (v.startsWith('@')) {
        const [x, y, z, yaw] = v.slice(1).split(',').map(Number)
        const p = game.stage.p
        Object.assign(p, { x, y, z, yaw: yaw ?? 0 })
        game.follow.reset()
      } else if (v.startsWith('~')) {
        const [, key, duration] = v.split('~')
        game.input.down.clear()
        if (key) game.input.down.add(key)
        for (let n = 0; n < Number(duration); n++) {
          game.step(1 / 60)
          if (game.phase === 'play') {
            game.follow.step(game.stage, 1 / 60)
            game.view.step(1 / 60)
            game.hud.step(1 / 60, game.stage)
          }
        }
        game.input.down.clear()
      } else if (!fixedShot && !v.startsWith('_')) game.action(v)
      while (game.busy) await new Promise((r) => requestAnimationFrame(r))
      game.gl.info.reset()
      if (fixedShot) {
        const [x, y, z, tx, ty, tz, fov = 50.1] = v.slice(5).split('/').map(Number)
        const camera = game.follow.camera
        camera.position.set(x, y, z)
        game.follow.focus.set(tx, ty, tz)
        camera.lookAt(tx, ty, tz)
        camera.fov = fov
        camera.updateProjectionMatrix()
        game.view.step(0.016, camera)
        if (game.lens) game.lens.render(game.gl, game.view.scene, game.follow, game.stage.id)
        else game.gl.render(game.view.scene, camera)
      } else game.draw(0.016)
      document.getAnimations().forEach((a) => {
        if (a.effect?.getTiming().iterations !== Infinity) a.finish()
      })
      return [game.phase, game.menu.page, game.gl.info.render.calls, game.gl.info.render.triangles]
    }, command)
  const all = process.argv.slice(2)
  for (const arg of all.length ? all : ['_title', 'home', 'pause', 'book', 'controls', 'settings']) {
    const [id, name] = arg.split(':')
    const info = await action(id)
    console.log(arg, ...info)
    if (name === '-') continue
    await page.screenshot({
      path: root + '/' + (name || id.replace(/^_/, '')) + '.png',
      animations: 'disabled',
    })
  }
} finally {
  await browser.close()
  await close()
}
