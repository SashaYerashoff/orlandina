// Explanations respond to successful actions. Retrying a jump shouldn't
// require leaving the game or paging through the whole controls menu.
const learnable = new Set(['double', 'spin', 'dash', 'sense', 'jump', 'paw'])
const jump = 'Прыгни у края {jump}. В воздухе нажми ещё раз для двойного прыжка.'
const dash = 'Если не долетаешь, сделай рывок {dash} прямо в воздухе.'
const search = 'Кошачье чутьё {sense} покажет ближайшую находку.'
const fight = 'Вращение {spin} заденет всех вокруг. Одного противника можно ударить лапой {paw}.'

export class Guidance {
  constructor() {
    this.used = new Set()
    this.start()
  }
  start(stage) {
    this.seen = new Map()
    this.retry = 0
    this.arrival = ''
    this.newHere =
      stage &&
      stage.id >= 0 &&
      !stage.checkpoint &&
      !stage.profile.data.worlds.some((w) => w.boss || w.furthest > 0)
  }
  record(name, payload) {
    if (learnable.has(name)) this.used.add(name)
    if (name === 'reset') this.retry = 4.617
    if (name === 'arrival') this.arrival = payload
  }
  suggestion(stage, dt, occupied = false) {
    const { p, id, level } = stage
    this.retry = Math.max(0, this.retry - dt)
    if (
      id < 0 ||
      stage.boss.fighting ||
      stage.ending ||
      occupied ||
      stage.prompt ||
      p.hidden ||
      p.rest ||
      p.ride ||
      p.hang ||
      p.sling ||
      p.wading ||
      p.clean ||
      p.inspect ||
      p.tug ||
      p.prize
    )
      return ''
    const floor = p.floor ?? p.lastGround
    const available = (key, length) => !this.used.has(key) && (this.seen.get(key) ?? 0) < length
    const give = (key, message) => {
      this.seen.set(key, (this.seen.get(key) ?? 0) + dt)
      return message
    }
    if (this.retry > 0.05) {
      if (!this.used.has('double')) return jump
      if (!this.used.has('dash')) return dash
    }
    if (this.newHere && floor?.index < 2 && available('double', 6.32)) return give('double', jump)
    if (
      this.newHere &&
      floor?.index < 7 &&
      available('spin', 4.24) &&
      level.foes.some((e) => !e.dead && Math.abs(e.z - p.z) < 7.23 && Math.abs(e.x - p.x) < 6.31)
    )
      return give('spin', fight)
    if (this.arrival && stage.time < 8.16 && available('season', 4.18)) return give('season', this.arrival)
    if (this.newHere && floor?.index >= 3 && floor.index < 8 && available('dash', 3.764))
      return give('dash', dash)
    if (
      (stage.w.boss || stage.checkpoint) &&
      stage.time > 1.91 &&
      stage.time < 6.913 &&
      available('sense', 3.781)
    ) {
      return give('sense', search)
    }
    return ''
  }
}

// Emit text nodes, so a save-related browser message is always plain text.
export function hintText(node, text, keys) {
  const parts = text.split(/\{(jump|paw|spin|dash|sense|walk|use|book|pause)\}/g)
  const nodes = parts.map((word, i) => {
    if (!(i % 2)) return word
    const el = document.createElement('kbd')
    el.textContent = keys[word]
    return el
  })
  node.replaceChildren(...nodes)
}
