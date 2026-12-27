import test from 'node:test'
import assert from 'node:assert/strict'
import { makeCourse } from '../src/play/routes.js'
import {
  tickPress,
  impactTime,
  pressPeriod,
  radius,
  cueTime,
  clearance,
  dropTime,
  blockHeight,
} from '../src/play/press.js'

const dt = 1 / 120
test('warning precedes every ground strike by the recorded scrape duration', () => {
  for (const m of makeCourse(1).markers.filter((m) => m.type === 'crusher')) {
    const stage = { p: { x: m.x, y: m.y }, time: 0 }
    const cues = [],
      hits = []
    stage.emit = (name) => (name === 'smash' ? hits : cues).push(stage.time)
    for (let i = 0; i < 1740; i++) {
      stage.time = i * dt
      tickPress(stage, m, radius + 0.025)
      assert.ok(m.lift >= 0 && m.lift <= clearance + 1e-6)
    }
    const repeats = hits.filter((a) => a > pressPeriod)
    assert.ok(repeats.length >= 4)
    for (const strike of repeats) {
      const cue = cues.findLast((t) => t < strike)
      assert.ok(Math.abs(strike - cue - 0.56) < 0.009)
    }
  }
})
test('running in the clear lane is safe for the entire cycle', () => {
  assert.equal(blockHeight(cueTime), clearance)
  assert.equal(blockHeight(dropTime), clearance)
  assert.equal(blockHeight(impactTime), 0)
  const m = makeCourse(1).markers.find((m) => m.type === 'crusher')
  let hurts = 0
  const stage = {
    p: { x: m.x, y: m.y },
    time: 0,
    emit() {},
    hurt() {
      hurts++
    },
  }
  for (let i = 0; i < 550; i++) {
    stage.time = i * dt
    tickPress(stage, m, radius + 0.1)
  }
  assert.equal(hurts, 0)
  tickPress(stage, m, radius - 0.06)
  for (let i = 0; i < 550; i++) {
    stage.time += dt
    tickPress(stage, m, radius - 0.02)
  }
  assert.ok(hurts > 30)
})
