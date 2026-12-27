import { saturate } from '../cat/kinematics.js'

const { sin, cos, PI } = Math
const smooth = (x) => saturate(x) ** 2 * (3 - 2 * saturate(x))
export const size = 0.823
export const where = { x: 9.58, z: 4.873 }
export const hinge = -0.043
export const thick = 0.104
export const depth = 0.951
export const width = 4.442
export const boardY = (row) => 0.728 + row * 1.204
export const spinTime = 5.5
export const stepHz = 60
export const labelOf = (col, row) => col * 3 + row
export const modelOf = (n) => labelOf(n % 4, Math.floor(n / 4))
export function baseOf(n) {
  const row = Math.floor(n / 4),
    col = n % 4
  return {
    x: (col - 1.5) * 1.069,
    y: boardY(row) + 0.5 * thick + 0.003,
    z: 0.421 + 0.042 * sin(2.42 * n + 0.7),
    yaw: 0.173 * sin(1.34 * n),
    row,
    col,
  }
}
export const tick = (row) => 0.097 + 0.203 * row
export function shelfTilt(row, t) {
  const delta = t - tick(row)
  const tilt = 0.473 * (smooth(delta / 0.318) - smooth((delta - 1.337) / 0.479))
  const bounce = sin(delta * 20) * 0.076 * smooth(delta / 0.182) * (1 - smooth(delta / 0.696))
  return tilt + bounce
}
export function board(row, time) {
  const angle = shelfTilt(row, time)
  return { x: 0, y: boardY(row) - sin(angle) * depth * 0.5, z: hinge + cos(angle) * depth * 0.5, angle }
}
