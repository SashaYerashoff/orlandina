// The last old flag is the junction with the new part of each journey.
// Keep its index (and every earlier index) stable in existing save files.
// Each row has kind, centre x, floor height, width, length, clear gap and tags.
export const districts = [
  [
    // The Central Market. Wind between the stalls, then down to the water.
    ['market', 0.21, 3.5, 6.3, 6.4, 1.97],
    ['chimney', -2.37, 4.08, 3.26, 3.73, 2.18, 'moveY'],
    ['roof', -0.46, 4.53, 5.2, 5.92, 2.25, 'pigeon'],
    ['market', 1.85, 3.98, 5.37, 4.75, 2.39, 'wet'],
    ['wire', -0.23, 3.33, 4.18, 3.81, 2.41, 'swing'],
    ['market', -2.21, 2.94, 6.15, 6.72, 4.3, 'gull'],
    ['pier', 0.12, 2.02, 6.78, 6.33, 2.45, 'save box stash'],
    // At the canal, moving decks and moored barges.
    ['pier', -0.67, 1.55, 6.23, 6.2, 2.25],
    ['boat', 1.91, 1.07, 3.88, 4.84, 2.23, 'swell'],
    ['boat', 0.62, 1.12, 3.58, 4.54, 2.52, 'swell'],
    ['pier', -1.62, 1.29, 5.06, 6.71, 2.31, 'gargoyle'],
    ['boat', 0.6, 1.12, 3.81, 5.12, 2.52, 'swell'],
    ['freight', 2.66, 1.72, 4.55, 4.21, 2.22, 'lift'],
    ['pier', -0.11, 2.54, 6.89, 6.41, 2.19, 'save stash'],
    // Loading cranes, awnings and a last leap towards the weather vane.
    ['market', 0.39, 2.9, 6.42, 6.72, 1.96],
    ['freight', -1.72, 3.63, 3.62, 4.22, 2.26, 'lift'],
    ['freight', 0.18, 4.32, 3.91, 4.19, 2.33, 'sway'],
    ['roof', 2.68, 4.71, 5.57, 6.07, 2.32, 'gull'],
    ['chimney', 0.56, 5.2, 3.36, 3.77, 2.62, 'moveY'],
    ['roof', -1.72, 4.53, 5.41, 5.32, 2.56, 'pigeon'],
    ['market', 0.52, 4, 6.93, 7.3, 2.32, 'save box'],
  ],
  [
    // Descend from the sun temple to the Nile.
    ['landing', -0.67, 3.21, 6.72, 6.6, 2.12, 'shade'],
    ['sand', 1.65, 2.7, 3.88, 4.66, 2.31, 'sink'],
    ['sand', -0.38, 2.29, 3.36, 4.08, 2.14, 'sink'],
    ['stone', -2.61, 2.12, 5.36, 5.62, 2.35, 'scarab'],
    ['pillar', -0.44, 2.49, 3.53, 3.79, 2.39, 'moveY'],
    ['landing', 1.73, 1.87, 5.72, 6, 2.54, 'scorpion shade'],
    ['landing', 0.19, 1.05, 7.4, 6.31, 2.35, 'save shade box stash'],
    // Reed barges pass the quays in opposite directions.
    ['landing', 0.31, 0.78, 6.58, 6.28, 2.21, 'shade'],
    ['boat', -1.88, 0.3, 4.12, 4.82, 2.45, 'swell'],
    ['boat', -0.49, 0.28, 3.72, 4.12, 2.32, 'swell'],
    ['stone', 1.54, 0.81, 5.33, 6.52, 2.25, 'statue shade'],
    ['boat', -0.57, 0.32, 3.71, 4.81, 2.67, 'swell'],
    ['pillar', -2.12, 1.06, 3.91, 3.74, 2.29, 'moveY'],
    ['landing', 0.1, 1.81, 7, 6.42, 2.19, 'shade save stash'],
    // The last gallery. The sand shifts under the old presses.
    ['landing', -0.28, 2.33, 6.49, 6.44, 2.17, 'shade'],
    ['pillar', 1.78, 2.95, 4.14, 4.44, 2.28, 'sway'],
    ['stone', -0.18, 3.42, 4.26, 5.7, 2.4, 'falling'],
    ['sand', -2.28, 3.06, 3.88, 3.93, 2.45, 'sink'],
    ['pillar', -0.35, 3.71, 3.74, 4.23, 2.24, 'lift'],
    ['stone', 1.77, 4.31, 5.6, 6.13, 2.28, 'mummy shade'],
    ['temple', -0.12, 3.68, 7.22, 7.45, 2.48, 'save shade box'],
  ],
  [
    // Kite ridge. Short waits on the suspended bamboo followed by a gust.
    ['yatai', 0.11, 4.36, 6.58, 6.72, 2.08],
    ['bamboo', -1.66, 4.81, 4.1, 4.21, 2.14, 'moveX'],
    ['tile', 0.67, 5.51, 4.94, 5.66, 2.23, 'crow'],
    ['bamboo', 2.48, 5.01, 4.16, 4.59, 2.34, 'wind'],
    ['tile', 0.26, 4.41, 5.26, 7.53, 4.39, 'slide'],
    ['drum', -1.94, 3.26, 4.49, 4.49, 2.49, 'spring'],
    ['yatai', 0.23, 2.05, 6.92, 6.84, 2.73, 'save box stash'],
    // The floating lantern festival.
    ['yatai', 0.52, 1.52, 6.58, 6.57, 2.19],
    ['boat', -1.57, 0.88, 3.86, 4.64, 2.22, 'swell'],
    ['boat', 0.19, 0.94, 3.88, 4.21, 2.55, 'swell'],
    ['bridge', 2.21, 1.61, 5.25, 7.69, 2.31, 'tanuki'],
    ['drum', 0.06, 1.27, 4.31, 4.31, 2.46, 'spring'],
    ['boat', -2.11, 0.91, 4.34, 4.97, 2.39, 'swell'],
    ['yatai', 0.17, 1.53, 7.05, 6.63, 2.26, 'save stash'],
    // A procession of taiko drums climbs back to the shrine.
    ['yatai', -0.48, 1.99, 6.63, 6.32, 2.23],
    ['drum', 1.66, 2.43, 4.43, 4.43, 2.39, 'spring'],
    ['bamboo', -0.23, 3.16, 4.22, 4.62, 2.21, 'moveX'],
    ['yatai', -2.52, 3.41, 5.61, 6.12, 2.34, 'lantern'],
    ['drum', -0.65, 3.23, 4.34, 4.34, 2.49, 'spring'],
    ['tile', 1.64, 3.93, 5.87, 6.26, 2.39, 'crow'],
    ['shrine', 0.11, 4.12, 7.11, 7.27, 2.23, 'save box'],
  ],
  [
    // The sorting hall, sorting lifts and a second parcel belt.
    ['sorting', -0.41, 2.35, 6.93, 6.46, 1.96, 'warm'],
    ['freight', 2.11, 2.94, 3.99, 4.21, 2.31, 'lift'],
    ['freight', 0.38, 3.51, 3.81, 4.14, 2.4, 'sway'],
    ['workshop', -2.16, 3.94, 5.53, 6.28, 2.21, 'toy'],
    ['freight', 0.11, 3.59, 3.68, 4.22, 2.59, 'lift'],
    ['sorting', 2.51, 3.11, 5.43, 6.04, 2.34, 'elf warm'],
    ['sorting', 0, 2.63, 7.17, 6.41, 2.28, 'save fire stash'],
    // Sky bridge between the two workshops.
    ['sorting', 0.32, 2.53, 6.68, 6.19, 2.22, 'warm'],
    ['snow', -1.83, 2.12, 4.15, 4.87, 2.34],
    ['freight', -0.06, 2.86, 4.26, 4.47, 2.44, 'sway'],
    ['snow', 1.64, 3.04, 5.81, 6.53, 2.14, 'snowman'],
    ['freight', 0.1, 3.65, 3.84, 4.16, 2.48, 'lift'],
    ['snow', -2.12, 4.07, 4.69, 5.83, 2.44, 'reindeer'],
    ['sorting', 0.21, 3.56, 6.69, 6.52, 2.26, 'save fire box stash'],
    // Through the rafters of the clock maker.
    ['sorting', -0.44, 3.3, 6.53, 6.44, 2.24, 'warm'],
    ['freight', 1.77, 3.89, 3.69, 4.22, 2.25, 'sway'],
    ['workshop', -0.21, 3.34, 5.92, 6.68, 2.64, 'elf'],
    ['freight', -2.29, 2.95, 3.58, 3.98, 2.42, 'lift'],
    ['freight', -0.47, 2.57, 3.64, 4.13, 2.49, 'sway'],
    ['sorting', 1.84, 2.84, 5.81, 6.12, 2.43, 'toy warm'],
    ['sorting', -0.02, 2.51, 7.22, 7.27, 2.29, 'save fire box'],
  ],
]

export const districtNames = [
  ['Центральный рынок', 'Городской канал', 'Портовые краны', 'Крыша у моря'],
  ['Сады на песке', 'Лодки на Ниле', 'Палата весов', 'Залы фараона'],
  ['Ущелье воздушных змеев', 'Плавучий праздник', 'Путь барабанов', 'Ворота удачи'],
  ['Сортировочный цех', 'Мост под сиянием', 'Мастерская часов', 'Зал упаковщика'],
]

// The box carrier parks in the middle slot, opposite the airmail exit.
export const sortingSide = (f) => (f.fork ? -f.fork.dir : 1)

export function river(id, route, junction) {
  if (id > 1) return null
  return {
    y: id === 0 ? 0.51 : -0.31,
    halfWidth: 9.6,
    near: route[junction + 6].z - 1.65,
    far: route[junction + 14].z - 2,
  }
}

export function drift(f, time, p, dt) {
  const phase = time * 1.46 + f.index * 1.97
  const { x, y } = f.origin
  if (f.tags.includes('swell')) {
    f.x = x + 0.71 * Math.sin(phase)
    f.y = y + 0.109 * Math.sin(phase * 1.429)
  } else if (f.tags.includes('lift')) {
    f.y = y + 0.395 * Math.sin(phase * 1.17)
  } else if (f.tags.includes('sway')) {
    f.x = x + 0.867 * Math.sin(phase)
  } else if (f.tags.includes('spring')) {
    const load = p.floor === f
    if (load && !f.loaded) f.pressure = 1.95
    f.loaded = load
    f.pressure = (f.pressure || 0) + dt * (122 * ((load ? 0.101 : 0) - f.sink) - 9 * (f.pressure || 0))
    f.sink += dt * f.pressure
    f.y = y - f.sink
  }
}

// Reserve the original allocation for every old pickup. Split only bundles,
// retaining at least one piece at the same spot. Old saves keep every ID.
export function distribute(items, first) {
  const original = items.slice(0, first)
  const donor = original.filter((it) => it.kind !== 'answer' && it.kind !== 'secret')
  let at = donor.length
  function take() {
    for (let i = 0; i < donor.length; i++) {
      if (!at) at = donor.length
      const it = donor[--at]
      if (it.ids.length > 1) return it.ids.pop()
    }
    throw new Error('No spare pieces on this route')
  }
  for (const it of items.slice(first)) {
    const n = it.kind === 'crate' ? 5 : 1
    it.ids = Array.from({ length: n }, take)
  }
}
