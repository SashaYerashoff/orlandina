// Store only the best local run. A 36-bit sample encodes three bounded
// coordinates. Even four very long runs fit in the existing album budget.
export const hz = 120
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const maxSamples = 1536
const word = (u) => {
  const n = Math.max(0, Math.min(4095, Math.round(u)))
  return alphabet[n >> 6] + alphabet[n & 63]
}
const num = (s, i) => (alphabet.indexOf(s[i]) << 6) + alphabet.indexOf(s[i + 1])
function sample(p) {
  return word((p.x + 16) * 126) + word((p.y + 13) * 94) + word((8 - p.z) * 9.5)
}
export function tape() {
  let stride = 12
  let points = []
  return {
    add(p, ticks) {
      // Fill a missed sample after an early return (fall, water or rewind).
      while (ticks >= points.length * stride) {
        if (points.length >= maxSamples) {
          points = points.filter((_, i) => !(i % 2))
          stride *= 2
        }
        points.push(sample(p))
      }
    },
    finish() {
      return { stride, track: points.join('') }
    },
  }
}
function unpack(s, i) {
  return { x: num(s, i) / 126 - 16, y: num(s, i + 2) / 94 - 13, z: 8 - num(s, i + 4) / 9.5 }
}
export function replayPoint(record, tick) {
  if (!record || tick < 0 || tick > record.ticks) return
  const { track: s, stride } = record
  const t = tick / stride,
    at = Math.floor(t),
    i = at * 6
  if (i >= s.length) return
  const a = unpack(s, i)
  if (i + 6 >= s.length) return a
  const b = unpack(s, i + 6)
  // Never draw a line through the level at a checkpoint reset.
  if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > maxStep(stride)) return
  const q = t - at
  return { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, z: a.z + (b.z - a.z) * q }
}
const maxStep = (stride) => Math.max(3, (25 * stride) / hz)

export const scoreTicks = (r) => r.ticks - r.bonus * hz
export function record(value) {
  if (!value || typeof value !== 'object') return null
  const { ticks, bonus, splits, stride, track } = value
  if (!Number.isSafeInteger(ticks) || ticks < 15 * hz || ticks > hz * 86400) return null
  if (!Number.isInteger(bonus) || bonus < 0 || bonus > 12) return null
  if (
    !Array.isArray(splits) ||
    splits.length !== 3 ||
    !splits.every((t) => Number.isSafeInteger(t) && t >= 0 && t <= ticks)
  )
    return null
  if (
    !Number.isSafeInteger(stride) ||
    stride < 12 ||
    stride > 12288 ||
    !Number.isInteger(Math.log2(stride / 12))
  )
    return null
  if (
    typeof track !== 'string' ||
    track.length > 6 * maxSamples ||
    track.length !== 6 * (1 + Math.floor(ticks / stride)) ||
    !/^[A-Za-z0-9_-]+$/.test(track)
  )
    return null
  return { ticks, bonus, splits: splits.slice(), stride, track }
}
export function clockText(ticks) {
  const n = Math.round((Math.abs(ticks) * 100) / hz)
  const pad = (x) => String(x).padStart(2, '0')
  return Math.floor(n / 6000) + ':' + pad(Math.floor(n / 100) % 60) + ',' + pad(n % 100)
}
export const deltaText = (t) =>
  (t < 0 ? '−' : t > 0 ? '+' : '±') + (Math.abs(t) / hz).toFixed(2).replace('.', ',') + ' с'
export const podium = [
  [88, 115, 157],
  [85, 112, 150],
  [88, 115, 157],
  [91, 121, 165],
]
export const medalNames = ['Золото', 'Серебро', 'Бронза', 'Финиш']
export function tier(id, ticks) {
  const at = podium[id].findIndex((t) => ticks <= t * hz)
  return at < 0 ? 3 : at
}
