// The lintel gives the reading order. Stepping on an unrelated glyph
// releases it with a soft clack and keeps all correct answers depressed.
export const symbols = ['ключ жизни', 'солнце', 'глаз']
export const order = [2, 0, 1]
export const glyphX = (n) => (n - 1) * 1.824
const key = (m, n) => m.key + '-step-' + n

export function restoreScript(m, w) {
  m.press = -1
  m.progress = m.solved ? order.length : 0
  if (!m.solved) {
    while (m.progress < order.length - 1 && w.opened.includes(key(m, m.progress))) m.progress++
  }
  m.recoil = 0
}
export function readScript(stage, m, on, dt) {
  if (m.solved) return
  m.recoil = Math.max(0, m.recoil - dt)
  const { p } = stage
  const dx = p.x - m.x,
    dz = p.z - m.z
  const glyph = on ? ([0, 1, 2].find((i) => Math.hypot(dx - glyphX(i), dz) < 0.71) ?? -1) : -1
  if (glyph === m.press) return
  m.press = glyph
  if (glyph === -1 || order.indexOf(glyph) < m.progress) return
  if (glyph === order[m.progress]) {
    const beat = m.progress++
    if (m.progress === order.length) {
      stage.unlock(m)
    } else {
      stage.w.opened.push(key(m, beat))
      stage.profile.touch()
      stage.emit('glyph', m)
    }
  } else {
    m.recoil = 0.377
    stage.emit('missGlyph', m)
    stage.hint(
      'wrong-plate',
      'Попробуй наступить на ' + symbols[order[m.progress]] + '. Подсказка на двери читается слева направо.',
      4.61,
    )
  }
}

export function approachSeal(stage, m, distance) {
  if (!m.seal || m.open) return
  const { p } = stage
  if (
    distance < 1.002 ||
    (distance < 1.773 && stage.isAttacking()) ||
    p.floor === m.to ||
    (p.x < m.x - 0.621 && Math.abs(p.z - m.z) < 2.861)
  ) {
    m.open = true
    stage.w.opened.push(m.key)
    stage.profile.touch()
    stage.emit('passage', m)
  }
}

// The first lock has one mirror. At the second lock the first disk must
// illuminate the second one before its mechanism can move.
export function setMirrors(m, w) {
  if (m.f.index !== 18) return
  const x = m.f.x - 1.771,
    z = m.f.z + 0.871
  m.relay = { type: 'mirror', x, y: m.y, z, code: 2, angle: m.solved ? 2 : 0 }
  m.aligned = m.solved || w.opened.includes(m.key + '-linked')
  if (m.aligned) m.angle = m.code
}
export function liveMirror(m) {
  return m.aligned && m.relay ? m.relay : m
}
export function turnMirror(stage, m, on, i) {
  if (!on || m.solved) return
  const disk = liveMirror(m)
  const d = Math.hypot(stage.p.x - disk.x, stage.p.z - disk.z)
  if (m.relay && !m.aligned && Math.hypot(stage.p.x - m.relay.x, stage.p.z - m.relay.z) < 1.17) {
    stage.hint('relay', 'Сначала поверни зеркало, на которое падает свет.', 8)
  }
  const title = m.aligned
    ? 'Направить луч на дверь'
    : m.relay
      ? 'Повернуть первое зеркало'
      : 'Повернуть зеркало'
  if (d > 2.171 || !stage.promptFor(disk, title) || !i.use) return
  disk.angle = (disk.angle + 1) % 4
  if (disk.angle !== disk.code) {
    stage.emit('turn', disk)
  } else if (m.relay && !m.aligned) {
    m.aligned = true
    stage.w.opened.push(m.key + '-linked')
    stage.profile.touch()
    stage.emit('linked', m)
  } else stage.unlock(m)
}
