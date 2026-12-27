// The same clock drives contact, the floor warning, grit and audio.
// The recorded blow starts 560 ms after the start of the stone scrape.
export const pressPeriod = 2.77
export const impactTime = 1.49
export const releaseTime = 2.1
export const dropTime = 1.12
export const cueTime = impactTime - 0.56
export const clearance = 3.7
export const radius = 1.17
export function blockHeight(t) {
  if (t < dropTime) return clearance
  if (t < impactTime) return clearance * (1 - ((t - dropTime) / (impactTime - dropTime)) ** 2)
  if (t < releaseTime) return 0
  return (clearance * (t - releaseTime)) / (pressPeriod - releaseTime)
}
export function tickPress(stage, m, distance) {
  const { p } = stage
  const t = stage.time + m.f.index
  const prev = m.time ?? 0
  const a = (m.time = t - pressPeriod * Math.floor(t / pressPeriod))
  m.lift = blockHeight(a)
  if (distance < 14 && a >= cueTime && prev < cueTime) {
    stage.emit('grind', { pan: (m.x - p.x) * 0.146, volume: 0.12 + 0.818 * (1 - distance / 14) })
  }
  const h = p.y - m.f.y
  if (distance < radius && h > -0.08 && h < 3 && m.lift < h + 1.03) stage.hurt(m)
  if (a >= impactTime && prev < impactTime && distance < 9) stage.emit('smash', m)
}
