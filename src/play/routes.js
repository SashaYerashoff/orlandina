import { frameDoor } from './inlay.js'
import { nileTrail, ferryMotion } from './sobek.js'
import { makeLanes, flightMotion, resetMail } from './airmail.js'
import { districts, distribute, drift, river } from './districts.js'
import { bellWalk, moveWalk } from './bells.js'
import { padded } from './upholstery.js'
import { train } from './rail.js'
import { install, conveyor } from './belt.js'
import { extraSlope, centre, looseSled, lineAt } from './downhill.js'
import { iceDistance } from './lakes.js'
import { floorAt, padStep, suspension } from './contour.js'
import { CAST_OFF, settleLine } from './swing.js'
import { SEASONS, hash } from '../core/catalog.js'

// Each line is a jump or a rest. Width, depth and gap are independent so the
// player can recognise a quiet landing before a threat or a change of rhythm.
const courses = [
  [
    ['roof', 0, 0, 7, 8, 0, 'start box'],
    ['chimney', -0.63, 0.47, 3.8, 3.3, 1.27],
    ['roof', 0.26, 0.94, 5.9, 6.7, 1.52, 'pigeon wet'],
    ['attic', 1.45, 1.36, 5.2, 6.5, 1.57, 'stash chairL'],
    ['wire', -0.52, 1.16, 4.2, 3.3, 1.91, 'swing'],
    ['roof', -2.27, 1.88, 6.25, 5.7, 3.4, 'gull'],
    ['chimney', 0.28, 1.93, 3.2, 3.56, 1.46, 'stash'],
    ['gutter', 2.45, 1.71, 2.85, 8.6, 1.26, 'slide'],
    ['balcony', 2.1, 1.23, 6, 6.6, 1.56, 'save box'],
    ['balcony', -0.65, 1.54, 4.7, 5.28, 1.8, 'gargoyle'],
    ['balcony', -3.23, 1.29, 4.64, 4.6, 1.63, 'stash answerR'],
    ['chimney', -1.6, 1.73, 3.03, 4.1, 1.5, 'moveX'],
    ['attic', 1.28, 2.01, 6.69, 7.17, 1.86, 'vacuum box'],
    ['wire', 2.52, 1.44, 4.53, 3.62, 1.85, 'swing'],
    ['cobble', 0.96, 0.21, 7.95, 6.88, 3.53, 'save wet'],
    ['tram', -1.31, 0.43, 7.86, 3.7, 2.21, 'moveX'],
    ['cobble', -2.93, 0.62, 5.29, 7.58, 2.27, 'pigeon stash chairL'],
    ['tram', -0.19, 0.49, 7.88, 3.55, 2.43, 'moveX'],
    ['park', 1.43, 0.05, 7.75, 8.28, 2.1, 'wet gull'],
    ['park', 3.24, 0.39, 4.83, 6.73, 1.25, 'box stash'],
    ['park', -0.16, 0.55, 6.53, 8.53, 1.32, 'save vacuum wet'],
    ['cobble', -2.36, 0.74, 4.66, 6.38, 1.9, 'chairR'],
    ['balcony', -0.38, 1.78, 4.31, 4.5, 1.75, 'gargoyle stash'],
    ['chimney', 2.92, 2.51, 3.27, 3.25, 1.51, 'moveY'],
    ['roof', 0.6, 3.29, 5.81, 5.65, 1.58, 'gull'],
    ['attic', -0.54, 3.63, 6.94, 6.87, 1.46, 'save box stash'],
    ['arena', 0, 3.8, 14, 15, 1.53, 'boss'],
  ],
  [
    ['temple', 0, 0, 8, 8, 0, 'start shade box'],
    ['sand', -1, 0.23, 4.5, 4.19, 1.58, 'sink'],
    ['sand', 0.95, 0.47, 3.94, 4.1, 1.36, 'sink'],
    ['stone', 2.25, 0.84, 5.1, 5.23, 1.62, 'scarab'],
    ['temple', 0.12, 1, 7.5, 8, 1.52, 'mirror shade stash'],
    ['sand', -1.96, 0.6, 4.33, 4.37, 1.4, 'moveX'],
    ['oasis', -3.32, 0.16, 6.86, 7, 1.4, 'chairR panama shade'],
    ['stone', 0.38, 1.06, 5.29, 4.7, 1.66, 'scorpion'],
    ['tomb', 1.62, 1.35, 7.15, 7.92, 1.42, 'save box stash shade'],
    ['tomb', -0.33, 1.15, 5.8, 6.64, 1.3, 'mummy shade'],
    ['stone', -2.28, 1.58, 4.96, 5.48, 1.46, 'falling shade'],
    ['tomb', -0.16, 2.33, 6.02, 6.02, 1.51, 'wallL shade stash'],
    ['stone', 2.6, 2.03, 4.07, 5.82, 1.56, 'falling'],
    ['tomb', 2.16, 1.75, 6.44, 7.25, 1.6, 'hieroglyph shade'],
    ['temple', -0.17, 1.33, 7.42, 7.6, 1.45, 'save statue shade'],
    ['sand', -2.63, 1.38, 4, 4.03, 1.74, 'sink'],
    ['sand', -0.18, 1.67, 4.45, 4.09, 1.62, 'sink'],
    ['oasis', 2.56, 1.2, 6.21, 6.77, 1.33, 'scorpion chairR shade'],
    ['temple', 1.25, 1.39, 7.34, 8.23, 1.47, 'mirror shade box'],
    ['pillar', -1.3, 1.89, 3.33, 3.71, 1.79, 'moveY'],
    ['pillar', -3, 2.43, 3.61, 4.47, 1.61, 'scarab'],
    ['pillar', -0.5, 2.83, 3.79, 4.03, 1.69, 'moveX'],
    ['tomb', 2.53, 3.11, 5.73, 6.97, 1.54, 'mummy shade stash'],
    ['temple', 0.21, 3.54, 7.51, 7.45, 1.38, 'box save shade'],
    ['arena', 0, 3.55, 14.4, 15, 1.33, 'boss shade'],
  ],
  [
    ['gravel', 0, 0, 7.6, 8.9, 0, 'start box prints'],
    ['lily', -0.58, 0.017, 3.78, 3.78, 1.33, 'float'],
    ['lily', -2.6, 0.023, 3.83, 3.83, 1.35, 'float'],
    ['lily', 0.1, 0.012, 4, 4, 1.56, 'float'],
    ['bridge', 1.75, 1.067, 5, 7.78, 1.43, 'tanuki stash'],
    ['gravel', -0.96, 0.71, 6.55, 7.1, 1.6, 'chairL prints shark'],
    ['bamboo', -2.03, 1.2, 4.6, 3.18, 1.61, 'moveX'],
    ['bamboo', 0.08, 1.97, 4.25, 4.74, 1.79, 'wind'],
    ['shrine', 2.27, 3.35, 6.17, 7.91, 3.54, 'save lantern box'],
    ['tile', 4.03, 3.56, 4.83, 7.78, 1.49, 'slide'],
    ['tile', 0.51, 3.36, 5.47, 6.19, 1.51, 'crow stash'],
    ['shrine', -2.44, 3.31, 6.2, 6.9, 1.55, 'umbrella chairR'],
    ['bamboo', -2.66, 2.74, 3.78, 4.16, 1.72, 'moveX'],
    ['bamboo', 0.14, 1.91, 4.05, 4.71, 1.57, 'wind'],
    ['gravel', 2.35, 0.67, 7.36, 7.71, 3.73, 'save prints stash'],
    ['lily', 0.77, 0.008, 3.78, 3.78, 1.52, 'float'],
    ['lily', -2.24, 0.021, 4.04, 4.04, 1.37, 'float'],
    ['bridge', -3.15, 1.208, 5.45, 7.57, 1.62, 'tanuki'],
    ['gravel', -0.54, 1.21, 6.67, 7.9, 1.43, 'prints chairL monolith'],
    ['bamboo', 1.91, 1.67, 4.34, 4.65, 1.67, 'wind'],
    ['tile', 0.76, 3.28, 5.56, 7.74, 3.76, 'slide lantern'],
    ['shrine', -1.73, 3.62, 6.75, 6.82, 1.66, 'box crow stash'],
    ['shrine', 0.58, 3.84, 7.01, 7.26, 1.7, 'save'],
    ['arena', 0, 3.95, 14.4, 15, 1.52, 'boss'],
  ],
  [
    ['cabin', 0, 0, 7.6, 8.7, 0, 'start fire sweater'],
    ['snow', -0.92, 0.21, 5.21, 4.7, 1.36, 'snowman'],
    ['ice', -2.46, 0.08, 5.31, 7.01, 1.4, 'ice'],
    ['ice', 0.52, 0.04, 5.84, 7.59, 1.35, 'ice chairR'],
    ['sauna', 2.56, 0.59, 7.2, 7.56, 1.56, 'fire towel box'],
    ['snow', 0.79, 1.18, 4.36, 5.28, 1.55, 'elf hat'],
    ['snow', -1.63, 2.081, 5.77, 6.24, 1.34, 'stash'],
    ['sled', -1.54, 1.46, 5.21, 14.65 + extraSlope, 1.49, 'sled'],
    ['cabin', 0.55, 0.56, 7.67, 7.32, 1.7, 'save fire blanket'],
    ['ice', 2.55, 0.18, 5.5, 6.86, 1.71, 'ice reindeer'],
    ['snow', 0.4, 0.51, 4.45, 4.66, 1.57, 'moveX'],
    ['snow', -2.32, 1.05, 5.49, 5.97, 1.48, 'snowman chairL'],
    ['station', -0.92, 1.33, 7.5, 7.63, 1.63, 'save fire festive'],
    ['carriage', 0, 1.18, 5.62, 8.71, 1.33, 'train'],
    ['station', 1.76, 1.16, 6.5, 7.9, 1.49, 'fire save toy'],
    ['snow', 3.16, 1.59, 4.67, 6.53, 1.59, 'reindeer stash'],
    ['ice', 0.14, 0.42, 5.95, 7.7, 1.42, 'ice chairL'],
    ['ice', -1.34, 0.32, 5.94, 7.44, 1.58, 'ice'],
    ['cabin', -0.85, 0.79, 7.17, 7.57, 1.54, 'fire cosmic box'],
    ['workshop', 1.71, 1.38, 6.6, 6.7, 1.51, 'toy stash'],
    ['workshop', -0.6, 1.87, 5.33, 5.81, 1.65, 'elf'],
    ['workshop', -2.14, 2.19, 6.88, 7.57, 1.27, 'fire save stash'],
    ['arena', 0, 2.3, 14, 15, 1.37, 'boss warm'],
  ],
]
const hazardTypes = [
  'pigeon',
  'gull',
  'gargoyle',
  'vacuum',
  'mummy',
  'scarab',
  'statue',
  'scorpion',
  'tanuki',
  'lantern',
  'crow',
  'umbrella',
  'toy',
  'reindeer',
  'elf',
  'snowman',
]
// Host the pickups on the same ballistic curve as each assisted leap. Both
// the arrival and the top of the rainbow should be visible before taking off.
export function launchShape(f, next, z) {
  const speed = f.tags.includes('wind') ? 12.33 : 10.99
  const g = 24.6
  const landingZ = next.z + next.d * 0.5 - 1.93
  const up = floorAt(next, next.x, landingZ) - f.y
  const duration = (speed + Math.sqrt(speed * speed - 2 * g * up)) / g
  const forward = (z - landingZ) / duration
  const height = (at) => {
    const t = (z - at) / forward
    return f.y + t * (speed - g * 0.5 * t)
  }
  return { speed, duration, forward, height }
}
const outfitTypes = ['sweater', 'hat', 'festive', 'blanket', 'cosmic', 'towel', 'panama']
export const contains = (floor, x, z, e = 0) =>
  floor.padded
    ? padded(floor, x, z, e)
    : floor.kind === 'sled'
      ? Math.abs(lineAt(floor, z) - x) <= floor.w * 0.5 + e && Math.abs(z - floor.z) <= floor.d * 0.5 + e
      : floor.kind === 'ice'
        ? iceDistance(floor, x, z) <= e
        : floor.radial
          ? Math.hypot((x - floor.x) / (floor.w / 2 + e), (z - floor.z) / (floor.d / 2 + e)) <= 1
          : Math.abs(floor.x - x) <= floor.w * 0.5 + e && Math.abs(floor.z - z) <= floor.d * 0.5 + e

export function platform(index, kind, x, y, z, w, d, flags = '') {
  const tags = flags.split(' ')
  return {
    index,
    kind,
    x,
    y,
    z,
    w,
    d,
    tags,
    radial: kind === 'lily',
    origin: { x, y, z },
    dx: 0,
    dy: 0,
    dz: 0,
    tiltX: 0,
    tiltZ: 0,
    sink: 0,
    ride: 0,
  }
}
export function makeCourse(id) {
  const surfaces = [],
    route = [],
    items = [],
    foes = [],
    markers = [],
    sides = [],
    piles = []
  let depth = 0,
    previous = null
  const site = SEASONS[id]
  let chairIndex = 0,
    mirrorIndex = 0
  function mark(f, type, x = 0, z = 0, args = {}) {
    const o = { f, type, u: x, v: z, x: f.x + x, y: f.y, z: f.z + z, key: type + '-' + f.index, ...args }
    markers.push(o)
    return o
  }
  function find(f, u, y, v, kind = 'trail', weight = 1) {
    const it = {
      f,
      u,
      h: y,
      v,
      x: f.x + u,
      y: f.y + y,
      z: f.z + v,
      kind,
      weight,
      ids: [],
      seed: hash(items.length + id * 197),
    }
    items.push(it)
    return it
  }
  const course = courses[id]
  const junction = course.length - 2
  const path = [...course.slice(0, -1), ...districts[id], course.at(-1)]
  let first = 0
  for (const [index, [kind, x, y, w, d, gap, info = '']] of path.entries()) {
    if (index === junction + 1) first = items.length
    if (previous) depth += previous.d * 0.5 + gap + d * 0.5
    const f = platform(index, kind, x, y, -depth, w, d, info)
    if (index > junction && index < path.length - 1) {
      f.leg = index - junction
      f.radial ||= kind === 'drum'
    }
    const has = (t) => f.tags.includes(t)
    route.push(f)
    surfaces.push(f)
    if (id === 2 && has('prints') && !has('monolith')) {
      const side = index === 5 ? 1 : -1
      mark(f, 'cairn', w * (side > 0 ? 0.362 : -0.302), d * (side > 0 ? 0.204 : -0.163))
    }
    if (has('save')) mark(f, 'save', -(w / 2 - 0.75), d * 0.32)
    if (has('wet'))
      mark(f, 'puddle', f.leg ? -1.392 : index % 2 ? -0.69 : 0.7, f.leg ? 0.56 : -0.71, {
        rx: 1.26,
        rz: 1.19,
      })
    if (has('falling')) mark(f, 'crusher', 0, -0.16)
    if (id === 1 && index === 0) {
      for (const side of [-1, 1])
        mark(f, 'amphora', side * (w * 0.5 - 0.512), -0.394, { size: 1.034, side, key: 'jar-' + side })
    } else if (id === 1 && (index === 14 || index === 23)) {
      mark(f, 'amphora', w * 0.5 - 0.58, -0.693, { size: 1.119, side: 1 })
    }
    if (has('box')) mark(f, 'box', w / 2 - 0.94, id === 1 && index === 0 ? 2.978 : d * 0.23)
    if (id === 1 && f.leg === 8) mark(f, 'shade', w / 2 - 0.859, 1.314)
    else if (has('fire') || (has('shade') && !has('boss')))
      mark(f, has('fire') ? 'fire' : 'shade', -(w / 2 - 0.84), -d * 0.24)
    if (has('mirror') || has('hieroglyph')) {
      f.locked = true
      const m = mark(
        f,
        has('mirror') ? 'mirror' : 'riddle',
        has('mirror') ? 1.79 : 0,
        has('mirror') ? -0.34 : 0.012,
        { angle: 0, code: 1 + (mirrorIndex++ % 3) },
      )
      f.gate = m
    }
    if (has('swing') || has('wind')) mark(f, has('swing') ? 'swing' : 'wind', 0, -0.25)
    if (kind === 'workshop') {
      install(f)
      mark(f, 'lever', (index === 20 ? -1 : 1) * (w / 2 - 0.192), d * 0.214)
      if (index === 20) mark(f, 'helper', w / 2 + 0.456, 0)
    }
    for (const flag of ['shark', 'monolith', 'sled', 'train', 'prints'])
      if (has(flag))
        mark(
          f,
          flag,
          flag === 'monolith' ? 1.438 : flag === 'shark' ? 2.97 : 0,
          flag === 'monolith' ? -0.43 : flag === 'shark' ? -0.784 : 0,
        )
    const enemy = hazardTypes.find(has)
    if (enemy) {
      foes.push({
        kind: enemy,
        f,
        x,
        y,
        z: f.z,
        phase: hash(index + id * 139) * 6.283,
        turn: 0,
        dead: false,
        hit: 0,
        cool: 0,
      })
    }
    const wear = outfitTypes.find(has)
    if (wear) mark(f, 'clothing', 0.92, -1.47, { name: wear })
    const detour = f.tags.find((x) => x.startsWith('chair') || x === 'answerR' || x === 'wallL')
    if (detour) {
      const dir = detour.endsWith('L') ? -1 : 1
      const special = detour === 'answerR' ? 'answer' : detour === 'wallL' ? 'mural' : 'chair'
      const ledge = platform(
        100 + index,
        ['balcony', 'temple', 'gravel', 'snow'][id],
        x + dir * (w / 2 + 3.46),
        y + 0.54,
        f.z - 0.63,
        3.7,
        4.1,
        'secret',
      )
      ledge.branchOf = index
      surfaces.push(ledge)
      sides.push(ledge)
      mark(f, 'laser', dir * (w / 2 - 0.52), -0.33, { to: ledge, seal: special === 'mural' })
      if (special === 'answer') {
        const important = find(ledge, 0, 0.72, 0, 'answer', 0)
        important.ids = [41]
      } else {
        mark(ledge, 'chair', 0, -0.44, { chair: chairIndex++ })
        if (special === 'mural') mark(ledge, 'mural', 0, -1.72)
        find(ledge, -0.42, 0.64, 1.06, 'secret', 3)
        find(ledge, 0.64, 0.64, 0.96, 'secret', 3)
      }
    }
    if (has('boss')) {
      mark(f, 'exit', 0, -d * 0.5 + 1.5)
      previous = f
      continue
    }
    if (has('stash')) {
      const c = find(f, has('mirror') ? -1.447 : Math.min(w * 0.26, 1.28), 0.53, -0.76, 'crate', 7)
      piles.push(c)
    }
    // The line deliberately follows the path through the centre. It is not
    // generated from the frame rate, and survives revisits and moving platforms.
    // Preserve the original three fares on the first tram after narrowing
    // the roof. Ids in pre-existing collections stay on the same route.
    const n =
      kind === 'sled'
        ? 10
        : id === 0 && kind === 'tram' && index === 15
          ? 3
          : Math.max(2, Math.floor((d - 1.3) / 1.31))
    for (let j = 0; j < n; j++) {
      const a = n === 1 ? 0.5 : j / (n - 1)
      const dz = has('hieroglyph') ? [2.681, 1.643, -1.082, -2.116][j] : (0.5 - a) * (d - 1.77)
      if (!index && dz > -0.65) continue
      const lane = has('sled')
        ? centre(0.5 - dz / f.d) + 0.32 * Math.sin(a * 14.113)
        : has('wet')
          ? (index % 2 ? 1.39 : -1.39) * Math.sin(Math.PI * (a * 0.72 + 0.13))
          : has('ice')
            ? Math.cos(3.42 * a) * 0.41
            : Math.sin(a * 5 + index) * 0.28
      // The front item must be in reach at the moment the launch pad fires.
      const lift = has('wind') || has('swing')
      const v = has('mirror') ? Math.max(dz, -d * 0.282) : dz
      find(f, lane, lift && v < 0 ? 1.13 : 0.63, lift && v < 0 ? -0.59 : v)
    }
    if (previous && !previous.tags.includes('train')) {
      const dx = (previous.x - x) * 0.47,
        dz = d * 0.5 + gap * 0.47
      const carried = previous.tags.includes('wind') || previous.tags.includes('swing')
      const height = has('sled')
        ? 2.151
        : previous.kind === 'sled'
          ? 1.868
          : carried
            ? launchShape(previous, f, previous.z + (previous.kind === 'wire' ? CAST_OFF : 0.39)).height(
                f.z + dz,
              ) +
              0.54 -
              y
            : Math.max(1.14, previous.y - y + 1.14)
      const arc = find(f, dx, height, dz, 'arc', 2)
      arc.prev = previous
    }
    if (has('train')) {
      f.distance = 23
      depth += f.distance
    }
    previous = f
  }
  const available = Array.from({ length: site.count - 1 }, (_, i) => i).filter((i) => !(id === 0 && i === 41))
  const originals = items.slice(0, first)
  const total = originals.reduce((a, b) => a + b.weight, 0)
  let cursor = 0,
    w = 0
  for (const it of originals) {
    if (it.weight > 0) {
      w += it.weight
      const end = Math.round((available.length * w) / total)
      it.ids = available.slice(cursor, end)
      cursor = end
    }
  }
  distribute(items, first)
  const last = route.at(-1)
  const lanes = makeLanes(id, junction, route, surfaces, items, platform, mark)
  for (const lane of lanes) resetMail(lane)
  const ferry = id === 1 ? nileTrail(route, junction, items, platform) : null
  if (ferry) surfaces.push(ferry.f)
  const door = frameDoor(id, route, surfaces, platform)
  const walk = bellWalk(id, route, surfaces, platform, mark)
  return {
    walk,
    junction,
    lanes,
    ferry,
    water: river(id, route, junction),
    door,
    yard:
      id === 3
        ? {
            near: route[junction + 7].z - 3.8,
            far: route[junction + 14].z + 3.8,
          }
        : null,
    site,
    id,
    surfaces,
    route,
    items,
    foes,
    markers,
    boxes: markers.filter((m) => m.type === 'box'),
    sides,
    piles,
    last,
    loft: false,
    bounds: { minX: -14.8, maxX: 14.8, maxZ: 5.7, minZ: last.z - last.d / 2 - 2 },
  }
}
export { resetTrain } from './rail.js'

export function animatePlatforms(level, time, dt, player) {
  for (const f of level.surfaces) {
    const { origin: o } = f
    const tags = f.tags
    const f0 = f.x,
      y0 = f.y,
      z0 = f.z
    const t = time + f.index * 1.73
    if (f.lane) flightMotion(f, time)
    if (f.ferry) ferryMotion(f, time)
    if (f.leg) drift(f, time, player, dt)
    if (f.walk) moveWalk(f, player, time, dt)
    if (f.line) settleLine(f, dt)
    if (tags.includes('moveX')) {
      if (f.kind === 'bamboo') suspension(f, t)
      else f.x = o.x + (f.kind === 'tram' ? 2.17 : 1.12) * Math.sin(t * (f.kind === 'tram' ? 1.067 : 1.45))
    }
    if (tags.includes('moveY')) f.y = o.y + Math.sin(t * 1.79) * 0.53
    if (tags.includes('float')) padStep(f, player, t, dt)
    if (tags.includes('sink')) {
      f.sink = Math.max(0, Math.min(3.4, f.sink + (player.floor === f || f.sink > 1.3 ? 1 : -1) * dt))
      if (f.sink >= 3.39) f.sink = 0
      f.y = o.y - Math.max(0, f.sink - 0.89) * 2.1
    }
    if (tags.includes('train')) train(f, player, dt)
    if (f.kind === 'sled') looseSled(f, player, dt)
    if (f.belt) conveyor(f, dt)
    f.dx = f.x - f0
    f.dy = f.y - y0
    f.dz = f.z - z0
  }
}
