// The same game effects run against a virtual sample clock. The game loop
// is deterministic but the time needed to encode each rendered frame isn't.
import { Sound } from '../src/core/audio.js'

class Take extends Sound {
  constructor(seconds) {
    super({ volume: 0.83, music: 0.57 })
    this.offset = 0
    const ac = (this.ac = new OfflineAudioContext(2, Math.ceil(seconds * 48000), 48000))
    const comp = ac.createDynamicsCompressor()
    comp.threshold.value = -8
    comp.knee.value = 9
    comp.ratio.value = 5
    comp.attack.value = 0.005
    comp.release.value = 0.18
    comp.connect(ac.destination)
    this.fx = ac.createGain()
    this.fx.gain.value = this.settings.volume
    this.fx.connect(comp)
    this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const data = this.noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    this.takes = new Map()
  }
  now() {
    return this.offset
  }
  async load() {
    for (const name of [
      'chirps',
      'purr',
      'pottery',
      'limestone',
      'splosh',
      'clatter',
      'whistle',
      'mahogany',
      'larus',
    ]) {
      this.takes.set(name, await this.clip(name))
    }
  }
  sample(name, pos, duration, gain = 1, rate = 1, pan = 0) {
    const buffer = this.takes.get(name)
    if (!buffer) throw Error('Missing effect ' + name)
    const t = this.now(),
      ac = this.ac
    const n = ac.createBufferSource(),
      p = ac.createStereoPanner(),
      volume = ac.createGain()
    n.buffer = buffer
    n.playbackRate.value = rate
    p.pan.value = Math.min(1, Math.max(-1, pan))
    n.connect(volume)
    volume.connect(p)
    p.connect(this.fx)
    const length = Math.min(duration, buffer.duration - pos) / rate
    volume.gain.setValueAtTime(0, t)
    volume.gain.linearRampToValueAtTime(gain, t + Math.min(0.003, length * 0.23))
    volume.gain.setValueAtTime(gain, t + length * 0.79)
    volume.gain.linearRampToValueAtTime(0, t + length - 0.003)
    n.start(t, pos, duration)
  }
  async finish() {
    const out = await this.ac.startRendering()
    const l = out.getChannelData(0),
      r = out.getChannelData(1)
    const frames = new Int16Array(out.length * 2)
    const pcm = (x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767)
    for (let i = 0; i < out.length; i++) {
      frames[2 * i] = pcm(l[i])
      frames[2 * i + 1] = pcm(r[i])
    }
    const raw = new Uint8Array(frames.buffer)
    let bin = ''
    for (let i = 0; i < raw.length; i += 32000) bin += String.fromCharCode(...raw.subarray(i, i + 32000))
    return btoa(bin)
  }
}

export async function begin(game, seconds) {
  const sound = new Take(seconds)
  await sound.load()
  const events = []
  game.audio.event = (name, arg) => {
    if (sound.offset < -0.00001) return
    sound.event(name, arg)
    if (name !== 'step') events.push([+sound.now().toFixed(4), name])
  }
  window.mic = sound
  window.effects = async () => ({ data: await sound.finish(), events })
}
