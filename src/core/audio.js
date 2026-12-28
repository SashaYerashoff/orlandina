import { ScenerySound } from './ambience.js'
import { assetURL } from './assets.js'
const gainLevels = {
  loft: 1.04,
  record: 0.854,
  riga: 0.67,
  egypt: 1.06,
  japan: 1.38,
  lapland: 1,
  boss: 0.543,
  finale: 1,
}
const catTakes = [
  [1.866, 1.083],
  [5.41, 0.7],
  [6.951, 1.37],
  [8.741, 1.109],
]
const rng = (a, b) => a + (b - a) * Math.random()
function control(ac, dest, vol = 1) {
  const n = ac.createGain()
  n.gain.value = vol
  n.connect(dest)
  return n
}
export class Sound {
  constructor(settings) {
    this.settings = settings
    this.local = new ScenerySound(this)
    this.clipCache = new Map()
    this.recent = new Map()
    this.pieceTime = 0
    this.muted = false
    this.track = 'loft'
    this.current = null
    this.suspended = false
    this.clatter = null
    this.sequence = 0
  }
  unlock() {
    if (this.ac) {
      if (this.ac.state === 'suspended' && !document.hidden && !this.suspended)
        this.ac.resume().catch(() => {})
      return
    }
    try {
      const C = window.AudioContext || window.webkitAudioContext
      if (!C) return
      const ac = (this.ac = new C({ latencyHint: 'interactive' }))
      const comp = ac.createDynamicsCompressor()
      comp.threshold.value = -8
      comp.knee.value = 9
      comp.ratio.value = 5
      comp.attack.value = 0.005
      comp.release.value = 0.18
      comp.connect(ac.destination)
      this.out = control(ac, comp)
      this.music = control(ac, this.out)
      this.fx = control(ac, this.out)
      this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
      const data = this.noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = rng(-1, 1)
      this.apply()
      this.clip('chirps')
      this.clip('purr')
      this.clip('pottery')
      this.clip('mahogany')
      this.play(this.track, 0.49, true, this.record)
    } catch (e) {
      this.ac = null
      console.warn('Звук недоступен', e)
    }
  }
  apply() {
    if (!this.ac) return
    const t = this.ac.currentTime
    this.out.gain.setTargetAtTime(this.muted ? 0 : this.settings.volume, t, 0.04)
    this.music.gain.setTargetAtTime(this.settings.music, t, 0.062)
  }
  async clip(name) {
    if (!this.ac) return null
    if (!this.clipCache.has(name)) {
      const task = fetch(assetURL('audio/' + name + '.ogg'))
        .then((r) => {
          if (!r.ok) throw Error('Missing audio ' + name)
          return r.arrayBuffer()
        })
        .then((buf) => this.ac.decodeAudioData(buf))
        .catch((e) => {
          console.warn('Аудиофайл недоступен', e)
          return null
        })
      this.clipCache.set(name, task)
    }
    return this.clipCache.get(name)
  }
  async play(name, fade = 0.49, loop = true, record = false) {
    this.record = record
    this.track = name
    if (this.ac)
      this.local.switch(record ? null : name === 'japan' ? 'cascade' : name === 'lapland' ? 'embers' : null)
    if (!record && name === 'riga' && this.ac) this.clip('larus')
    if (!record && name === 'egypt' && this.ac) this.clip('limestone')
    if (!record && name === 'lapland' && this.ac) this.clip('whistle')
    if (!record && this.ac && ['riga', 'japan', 'egypt', 'lapland'].includes(name)) this.clip('splosh')
    if (!this.ac || this.current?.name === name) return
    const ac = this.ac
    const buffer = name ? await this.clip(name) : null
    if (this.track !== name || this.current?.name === name) return
    const t = ac.currentTime
    if (this.current) {
      const { n, volume } = this.current
      volume.gain.cancelScheduledValues(t)
      volume.gain.setValueAtTime(volume.gain.value, t)
      volume.gain.linearRampToValueAtTime(0, t + fade)
      n.stop(t + fade + 0.008)
      this.current = null
    }
    if (!buffer) return
    const n = ac.createBufferSource()
    const volume = control(ac, this.music, 0)
    volume.gain.setValueAtTime(0, t)
    volume.gain.linearRampToValueAtTime(gainLevels[name] ?? 1, t + fade)
    n.buffer = buffer
    n.loop = loop
    n.connect(volume)
    n.start(t)
    this.current = { n, volume, name }
    for (const key of Object.keys(gainLevels)) if (key !== name && key !== 'loft') this.clipCache.delete(key)
  }
  silent(on) {
    this.suspended = !!on
    if (!this.ac) return
    if (on) this.ac.suspend().catch(() => {})
    else this.ac.resume().catch(() => {})
  }
  toggle() {
    this.muted = !this.muted
    this.apply()
    return this.muted
  }
  now() {
    return this.ac?.currentTime ?? 0
  }
  allow(key, cooldown) {
    const t = this.now()
    if (t < (this.recent.get(key) ?? -1)) return false
    this.recent.set(key, t + cooldown)
    return true
  }
  endClatter() {
    this.sequence++
    if (!this.clatter) return
    const { level, n } = this.clatter
    const t = this.now()
    level.gain.cancelScheduledValues(t)
    level.gain.setTargetAtTime(0, t, 0.016)
    n.stop(t + 0.075)
    this.clatter = null
  }
  async sample(name, position, duration, gain = 1, rate = 1, pan = 0) {
    if (!this.ac || this.muted) return
    const ringing = name === 'clatter'
    if (ringing) this.endClatter()
    const token = this.sequence
    const queued = this.now()
    const buffer = await this.clip(name)
    if (ringing && token !== this.sequence) return
    if (this.now() - queued > 0.42 || !buffer || this.ac.state !== 'running') return
    const t = this.now(),
      ac = this.ac
    const n = ac.createBufferSource()
    n.buffer = buffer
    n.playbackRate.value = rate
    const length = Math.min(duration, buffer.duration - position) / rate
    if (length < 0.032) return
    const panner = ac.createStereoPanner ? ac.createStereoPanner() : this.fx
    if (panner !== this.fx) {
      panner.pan.value = Math.min(1, Math.max(-1, pan))
      panner.connect(this.fx)
    }
    const level = control(ac, panner, gain)
    level.gain.setValueAtTime(0, t)
    level.gain.linearRampToValueAtTime(
      gain,
      t +
        Math.min(
          name === 'pottery' || name === 'splosh' || name === 'mahogany' ? 0.003 : 0.03,
          length * 0.23,
        ),
    )
    level.gain.setValueAtTime(gain, t + length * 0.79)
    level.gain.linearRampToValueAtTime(0, t + length - 0.003)
    n.connect(level)
    if (ringing) {
      this.clatter = { level, n }
      n.onended = () => {
        if (this.clatter?.n === n) this.clatter = null
      }
    }
    n.start(t, position, duration)
  }
  mew(index = 0, rate = 1) {
    const [start, duration] = catTakes[index]
    if (this.allow('voice', 0.7)) this.sample('chirps', start, duration, index === 1 ? 1.77 : 0.557, rate)
  }
  purr() {
    if (this.allow('purr', 3.24)) this.sample('purr', 0.51, 2.553, 0.71, rng(0.96, 1.08))
  }
  // Transient resonances and filtered friction. Each impact is generated with
  // its own duration, velocity and material rather than firing a song cue.
  knock(hz, tail, vol, delay = 0, ratio = 0.769, pan = 0) {
    const ac = this.ac
    if (!ac) return
    const start = this.now() + delay
    const n = ac.createOscillator()
    n.type = 'sine'
    n.frequency.setValueAtTime(hz, start)
    n.frequency.exponentialRampToValueAtTime(hz * ratio, start + tail)
    let target = this.fx
    if (pan && ac.createStereoPanner) {
      const panNode = ac.createStereoPanner()
      panNode.pan.value = Math.max(-1, Math.min(1, pan))
      panNode.connect(target)
      target = panNode
    }
    const level = control(ac, target, 0)
    level.gain.setValueAtTime(0.00001, start)
    level.gain.linearRampToValueAtTime(vol, start + 0.002)
    level.gain.exponentialRampToValueAtTime(0.00001, start + tail)
    n.connect(level)
    n.start(start)
    n.stop(start + tail + 0.002)
  }
  rub(from, to, tail, vol, delay = 0, width = 1.16) {
    if (!this.ac) return
    const ac = this.ac,
      t = this.now() + delay
    const n = ac.createBufferSource()
    n.buffer = this.noise
    n.loop = true
    const f = ac.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = width
    f.frequency.setValueAtTime(from, t)
    f.frequency.exponentialRampToValueAtTime(to, t + tail)
    const level = control(ac, this.fx, 0)
    level.gain.setValueAtTime(0.00001, t)
    level.gain.linearRampToValueAtTime(vol, t + Math.min(0.061, tail * 0.22))
    level.gain.exponentialRampToValueAtTime(0.00001, t + tail)
    n.connect(f)
    f.connect(level)
    n.start(t, rng(0, 0.71))
    n.stop(t + tail + 0.01)
  }
  plastic(force = 1, pan = 0) {
    if (!this.ac || !this.allow('ticks', 0.012)) return
    const amp = Math.min(0.91, 0.093 + force * 0.23)
    const hz = rng(870, 1834)
    this.knock(hz, 0.075, amp, 0, 0.95, pan)
    this.knock(hz * 2.347, 0.034, amp * 0.52, 0.001, 0.99, pan)
    this.rub(4100, 1500, 0.083, amp * 0.4, 0.001, 0.85)
  }
  event(name, arg) {
    if (name === 'cutSound') {
      this.endClatter()
      return
    }
    if (!this.ac || this.muted || this.suspended || this.ac.state === 'closed') return
    switch (name) {
      case 'latchToy':
        this.knock(253, 0.223, 0.142, 0, 0.346)
        this.rub(987, 276, 0.556, 0.217, 0.021, 0.748)
        this.knock(691, 0.141, 0.227, 0.411)
        break
      case 'ok':
        this.knock(594, 0.114, 0.18, 0, 1.47)
        this.rub(3200, 2100, 0.058, 0.17)
        break
      case 'select':
        if (this.allow(name, 0.052)) this.knock(719, 0.075, 0.099, 0, 0.78)
        break
      case 'back':
        this.knock(390, 0.152, 0.118, 0, 0.69)
        break
      case 'needle':
        this.clip(arg)
        this.sample('mahogany', 1.486, 0.473, 1.173, 1.061, -0.225)
        this.rub(1721, 817, 0.178, 0.066, 0.213, 0.99)
        break
      case 'sniff':
        if (this.allow(name, 0.742)) {
          this.rub(1279, 3146, 0.098, 0.188, 0, 0.597)
          this.rub(1267, 3463, 0.155, 0.187, 0.128, 0.597)
          this.knock(1291, 0.276, 0.058, 0.209, 1.08)
        }
        break
      case 'tiptoe':
        this.knock(rng(145, 201), 0.08, 0.058, 0, 0.717, 0.102 * arg)
        this.rub(1256, 717, 0.071, 0.061, 0.003, 0.62)
        this.knock(rng(301, 364), 0.042, 0.028, 0.021, 0.63, -0.135 * arg)
        break
      case 'groom':
        this.rub(1159, 2961, 0.154, 0.059, 0, 0.571)
        this.rub(3441, 661, 0.116, 0.085, 0.081, 0.955)
        this.knock(621, 0.061, 0.024, 0.126, 0.543)
        break
      case 'pounce':
        this.rub(1127, 4893, 0.139, 0.108, 0, 0.711)
        this.knock(246, 0.123, 0.078, 0.073, 0.437)
        this.sample('chirps', 5.417, 0.588, 0.791, 1.31)
        break
      case 'settled':
        this.sample('purr', 0.538, 2.553, 0.53, 0.914)
        break
      case 'step':
        if (this.allow(name, 0.107)) {
          this.rub(arg?.kind === 'snow' ? 740 : 1783, 873, 0.081, 0.077, 0, 0.72)
          this.knock(rng(124, 193), 0.077, 0.059)
        }
        break
      case 'rustle':
        this.rub(3109, 1368, 0.354, 0.112, 0.009, 0.783)
        this.rub(2177, 829, 0.328, 0.078, 0.164, 1.076)
        break
      case 'trick':
        this.knock(172, 0.179, 0.147, 0.0, 1.893)
        this.knock(439, 0.11, 0.106, 0.147, 0.731)
        break
      case 'kindle':
        this.rub(259, 713, 0.492, 0.164, 0.013, 0.539)
        this.rub(3366, 1971, 0.394, 0.033, 0.062, 0.441)
        break
      case 'snuff':
        this.rub(5781, 1611, 0.124, 0.091)
        this.knock(210, 0.083, 0.101, 0.031)
        break
      case 'parasol':
        this.knock(258, 0.293, 0.218, 0, 2.573)
        this.rub(1218, 421, 0.363, 0.149, 0, 0.814)
        break
      case 'gargle':
        this.sample('limestone', 0.158, 0.477, 0.139, 1.157)
        this.rub(537, 1411, 0.671, 0.061, 0.356, 0.41)
        break
      case 'spurt':
        this.sample('splosh', 0.154, 0.634, 0.183, 1.584)
        break
      case 'seaBird':
        this.sample('larus', 2.93, 0.511, 0.172, 1.314)
        break
      case 'sprat':
        this.knock(127, 0.19, 0.177)
        this.rub(1671, 331, 0.142, 0.162)
        break
      case 'nutfall':
        this.knock(371, 0.197, 0.183)
        this.knock(512, 0.118, 0.128, 0.31)
        break
      case 'flutter':
        this.rub(1833, 651, 0.212, 0.109)
        this.rub(3117, 1356, 0.164, 0.081, 0.153)
        break
      case 'startMotor':
        this.knock(303, 0.158, 0.126)
        this.rub(107, 578, 0.547, 0.212, 0.017, 0.527)
        break
      case 'bumper':
        this.knock(157, 0.177, 0.084, 0.013)
        this.knock(1287, 0.086, 0.081, 0, 0.549)
        break
      case 'sweepUp':
        this.rub(261, 1137, 0.643, 0.191, 0, 0.427)
        this.knock(247, 0.411, 0.059, 0, 3.664)
        break
      case 'motor': {
        const idle = 183 + arg * 51
        this.rub(idle, idle + 36, 0.493, 0.054, 0, 0.54)
        this.rub(1462, 1344, 0.397, 0.019, 0.147, 0.761)
        break
      }
      case 'gullLaugh':
        this.sample('larus', 2.94, 1.372, 0.369, 0.831)
        break
      case 'scatterCry':
        this.sample('larus', 4.852, 1.203, 0.35, 1.097)
        this.rub(341, 163, 0.571, 0.213, 0.184, 0.546)
        break
      case 'diveCall':
        this.sample('larus', 1.64, 0.648, 0.434, 0.831)
        this.rub(413, 3449, 0.504, 0.372, 0, 0.481)
        break
      case 'flap':
        this.rub(734, 126, 0.571, 0.467, 0.015, 0.743)
        this.rub(2971, 1062, 0.448, 0.162, 0.042, 0.792)
        this.knock(81, 0.306, 0.121, 0.011, 0.517)
        break
      case 'roofStrike':
        this.knock(193, 0.274, 0.362, 0, 0.432)
        this.knock(1037, 0.432, 0.21, 0.019, 0.711)
        this.sample('larus', 0.132, 0.442, 0.453, 0.77)
        break
      case 'bronze':
        this.knock(516, 0.199, 0.131, 0, 0.62)
        this.knock(1451, 0.296, 0.091, 0.012, 0.786)
        break
      case 'hissTail':
        for (let j = 0; j < 5; j++) this.rub(1828, 3264, 0.065, 0.115, j * 0.087, 0.919)
        break
      case 'sting':
        this.rub(4815, 388, 0.16, 0.244, 0, 1.119)
        this.knock(643, 0.126, 0.119, 0.021, 0.474)
        break
      case 'stoneWake':
        this.sample('limestone', 0.327, 0.771, 0.474, 0.873)
        this.knock(84, 0.251, 0.129, 0, 0.674)
        break
      case 'clasp':
        this.knock(574, 0.106, 0.133, 0, 0.667)
        this.rub(2103, 367, 0.198, 0.23, 0, 0.797)
        break
      case 'unwind':
        for (let j = 0; j < 4; j++) {
          this.rub(350 + 81 * j, 2776, 0.263, 0.196, j * 0.15, 0.731 + j * 0.043)
          this.rub(2751, 737, 0.192, 0.163, j * 0.15 + 0.127, 0.683)
          this.knock(154, 0.182, 0.107, j * 0.151, 0.371, arg.side * (0.5 - j * 0.27))
        }
        break
      case 'linenSnap':
        this.knock(233, 0.182, 0.122, 0, 0.37)
        this.rub(3871, 824, 0.167, 0.246, 0.016, 0.754)
        break
      case 'linen':
        this.rub(3413, 540, 0.524, 0.271, 0, 0.81)
        this.knock(147, 0.329, 0.126, 0.024, 0.401)
        this.knock(227, 0.206, 0.091, 0.149, 0.71)
        break
      case 'jump':
      case 'double':
      case 'swing':
      case 'wind':
        this.rub(320, 2180, 0.269, 0.18)
        this.knock(name === 'jump' ? 131 : 284, 0.206, 0.124, 0, 2.31)
        if (name === 'swing') {
          this.knock(147, 0.473, 0.256, 0, 3.346)
          this.rub(289, 1756, 0.519, 0.24, 0.036, 0.597)
        }
        if (name === 'wind') this.rub(850, 3181, 0.833, 0.292, 0.082, 2)
        break
      case 'touchdown':
        if (arg?.kind === 'lily') {
          this.knock(rng(183, 218), 0.187, 0.091, 0, 0.423)
          this.sample('splosh', 0.017, 0.687, 0.681, rng(1.219, 1.411))
        } else {
          this.knock(rng(142, 178), 0.13, 0.14)
          this.rub(1060, 640, 0.11, 0.21)
        }
        break
      case 'flyby':
        this.rub(arg < 0 ? 283 : 1484, arg < 0 ? 2713 : 243, 1.382, 0.079, 0, 1.413)
        this.knock(arg < 0 ? 438 : 738, 1.087, 0.041, 0.221, arg < 0 ? 1.763 : 0.453, arg * 0.443)
        break
      case 'ejectParcel':
        this.rub(7597, 547, 0.413, 0.094, 0, 0.673)
        this.knock(751, 0.174, 0.103, 0.119, 0.377, -0.447)
        break
      case 'parcelBump':
        this.knock(219, 0.227, 0.162 / arg, 0, 0.427)
        break
      case 'gift':
        this.purr()
        break
      case 'thankYou':
        this.mew(0, 1.083)
        break
      case 'windHammer':
        this.knock(439, 0.163, 0.143, 0.003, 1.746)
        this.rub(2324, 817, 0.277, 0.137, 0.188)
        break
      case 'rubber':
        this.knock(268, 0.416, 0.239, 0, 0.261)
        this.knock(571, 0.187, 0.134, 0.003, 0.198)
        this.rub(3341, 117, 0.187, 0.194, 0.013, 0.792)
        break
      case 'boing':
        this.knock(167, 0.191, 0.197, 0.026, 3.664)
        this.knock(473, 0.297, 0.226, 0.139, 0.579)
        this.mew(0, 1.314)
        break
      case 'heels':
        this.knock(1784, 0.233, 0.119, 0.021, 0.992)
        this.knock(2187, 0.154, 0.086, 0.129, 1.01)
        break
      case 'heelSpring':
        this.rub(941, 5631, 0.531, 0.117, 0.037, 0.89)
        this.knock(168, 0.294, 0.13, 0.01, 2.411)
        break
      case 'heelDrop':
        this.knock(317, 0.214, 0.138, 0.016, 0.274)
        this.knock(2491, 0.254, 0.068, 0.071, 0.976)
        this.rub(4171, 376, 0.282, 0.097, 0.004)
        break
      case 'ratchet':
        for (let n = 0; n < 6; n++) this.knock(837 + n * 29, 0.113, 0.115, n * 0.068, 0.751)
        this.rub(5421, 1611, 0.861, 0.079, 0.014)
        break
      case 'clop':
        this.knock(231 + (arg % 2) * 47, 0.126, 0.136, 0.013, 0.842)
        this.knock(124, 0.119, 0.131, 0.064, 0.697)
        break
      case 'skitter':
        this.rub(6879, 1879, 0.463, 0.119, 0.072, 0.617)
        break
      case 'gather':
        this.rub(1216, 2898, 0.259, 0.074, 0.021)
        this.rub(1088, 1837, 0.142, 0.089, 0.33)
        break
      case 'lob':
        this.rub(3536, 1133, 0.384, 0.132, 0.013, 1.05)
        break
      case 'snowReturn':
        this.knock(461, 0.152, 0.213, 0.031, 0.629)
        this.rub(3167, 631, 0.249, 0.14, 0.026)
        break
      case 'snowHit':
        this.mew(1, 1.166)
        break
      case 'snowBurst':
        this.rub(3946, 564, 0.296, 0.194, 0, 0.77)
        this.knock(164, 0.214, 0.16, 0, 0.417)
        break
      case 'throwLid':
        this.rub(229, 2193, 0.614, 0.127, 0.067, 1.388)
        this.rub(4717, 294, 0.422, 0.133, 0.45)
        break
      case 'wrapped':
        this.knock(256, 0.171, 0.218, 0, 0.68)
        this.knock(146, 0.184, 0.131, 0.044, 0.761)
        this.mew(1, 1.112)
        break
      case 'unwrap':
        this.rub(3167, 769, 0.264, 0.296, 0, 1.241)
        for (let j = 0; j < 9; j++) this.rub(4177, 1578, 0.051, 0.056, j * 0.021, 0.589)
        this.knock(86, 0.346, 0.195, 0.093, 2.369)
        this.knock(492, 0.32, 0.034, 0.237, 0.511)
        break
      case 'wakeHelper':
        for (let j = 0; j < 7; j++) this.knock(891, 0.091, 0.092, j * 0.043, 0.63, 0.391)
        this.rub(244, 1783, 0.417, 0.193, 0.111, 2.481)
        this.knock(323, 0.346, 0.082, 0.351, 3.396, 0.291)
        this.knock(1123, 0.114, 0.056, 0.522, 1.36, 0.213)
        break
      case 'helperHop':
        this.knock(153, 0.133, 0.116, 0, 2.412, 0.539)
        this.rub(3167, 541, 0.56, 0.14, 0.026)
        break
      case 'helperLand':
        this.knock(166, 0.228, 0.178, 0, 0.549, 0.46)
        break
      case 'rescue':
        this.rub(3485, 941, 0.219, 0.213, 0.093, 1.49)
        this.knock(1689, 0.329, 0.092, 0, 0.21)
        break
      case 'switchBelt':
        this.knock(634, 0.233, 0.123, 0, 0.732)
        this.knock(197, 0.234, 0.216, 0.074, 0.53)
        this.rub(943, 169, 0.434, 0.217, 0.111)
        this.rub(116, 1437, 0.497, 0.138, 0.311)
        break
      case 'whistle':
        this.sample(
          'whistle',
          0,
          arg.short ? 0.627 : 3.47,
          arg.short ? 0.488 : 0.602,
          arg.dir < 0 ? 1.037 : 1,
          0.17,
        )
        this.rub(3412, 721, 0.487, 0.062, 0.243, 0.82)
        break
      case 'chuff': {
        const k = arg.speed
        const g = 0.321 + 0.679 * k
        this.rub(2413, 583, 0.436 - 0.119 * k, 0.209 * g, 0, 0.667)
        this.rub(373, 137, 0.424 - 0.119 * k, 0.339 * g, 0.026, 1.719)
        this.knock(82, 0.256, 0.107 * g, 0, 0.671, 0.267 * arg.side)
        this.knock(arg.side > 0 ? 373 : 232, 0.072, 0.077 * g, 0.063, 0.831, 0.387 * arg.side)
        this.knock(arg.side > 0 ? 613 : 410, 0.067, 0.039 * g, 0.071, 0.866)
        break
      }
      case 'brakes':
        this.rub(4826, 1974, 0.893, 0.068, 0, 0.491)
        this.knock(294, 0.227, 0.157, 0.147, 0.513)
        this.knock(634, 0.617, 0.051, 0.157, 0.983)
        break
      case 'board':
        this.knock(237, 0.186, 0.137, 0.012, 0.681)
        this.rub(572, 1536, 0.256, 0.269)
        break
      case 'powder':
        this.rub(809, 5663, 0.343, 0.337, 0.013, 1.441)
        this.knock(147, 0.219, 0.119, 0, 0.68)
        break
      case 'runners': {
        const k = Math.min(1, Math.abs(arg.speed) / 11.973)
        this.rub(
          rng(812, 1031),
          1941 + 1753 * k,
          0.238 + 0.17 * (1 - k),
          0.079 + 0.076 * k + 0.11 * Math.abs(arg.lean),
          0,
          0.722,
        )
        this.knock(rng(194, 242), 0.033, 0.028 + 0.037 * k, 0.063, 0.331)
        break
      }
      case 'heavy':
        this.knock(96, 0.253, 0.17)
        break
      case 'fintail':
        this.sample('splosh', 0.032, 0.761, 0.791, 1.176, 0.692)
        this.rub(1690, 3114, 0.379, 0.277, 0.022, 0.76)
        break
      case 'dive':
        this.sample('splosh', 0.0, 1.37, 1.04, 0.916, 0.589)
        this.mew(3, 1.127)
        break
      case 'keyTurn': {
        for (let i = 0; i < 5; i++) {
          this.knock(i % 2 ? 1083 : 1692, 0.067, 0.145, 0.045 * i, 0.76, -0.28)
          this.rub(4081, 1231, 0.077, 0.106, 0.045 * i, 0.61)
        }
        // Short squeaky rubber valve followed by the spring unwinding.
        this.rub(911, 2231, 0.187, 0.089, 0.215, 7.64)
        this.knock(593 + arg.n * 67, 0.176, 0.124, 0.223, 1.88, -0.277)
        this.knock(1123 + arg.n * 127, 0.189, 0.089, 0.224, 1.94, -0.277)
        this.knock(1037 + arg.n * 126, 0.193, 0.112, 0.333, 0.44, -0.315)
        break
      }
      case 'buoy':
        this.knock(222, 0.287, 0.184, 0.073, 2.13)
        this.rub(2869, 1267, 0.257, 0.081, 0.099, 3.911)
        break
      case 'duckDive':
        this.sample('splosh', 0.034, 0.499, 0.483, 1.61, -0.459)
        this.knock(372, 0.156, 0.116, 0, 0.395, -0.41)
        break
      case 'plop':
        this.knock(362, 0.159, 0.094, 0, 0.394)
        if (this.allow('plop', 0.177)) this.sample('splosh', 0.034, 0.519, 0.562, 1.719)
        break
      case 'stoneWakes':
        this.rub(164, 1718, 0.432, 0.27, 0, 3.664)
        this.knock(97, 0.697, 0.258, 0, 1.321)
        this.mew(1, 1.117)
        break
      case 'tickStone':
        if (this.allow('stone', 0.041)) {
          this.knock(rng(428, 664), 0.04, Math.min(0.141, arg.power * 0.047), 0, 0.719, arg.pan)
          this.knock(rng(168, 274), 0.079, Math.min(0.099, arg.power * 0.039), 0.004, 0.631, arg.pan)
          this.rub(2401, 452, 0.11, 0.203)
        }
        break
      case 'skate': {
        const edge = Math.min(1, arg.turn)
        this.rub(3141 + 737 * edge, 1171, 0.427, 0.146 * arg.rush + 0.046 * edge, 0.0, 0.943)
        this.rub(4718, 2188, 0.247, 0.057 * arg.rush, 0.127, 0.71)
        if (edge > 0.318) this.rub(516, 362, 0.146, 0.119 * edge, 0.032, 0.88)
        break
      }
      case 'skid':
        this.rub(2103, 972, 0.582, 0.15, 0.0, 1.431)
        this.rub(650, 2251, 0.311, 0.074, 0.135, 0.654)
        for (let j = 0; j < 8; j++) this.knock(rng(639, 792), 0.052, rng(0.02, 0.041), 0.058 * j, 0.827)
        break
      case 'scritch':
        this.rub(3508, 1980, 0.211, 0.427, 0.0, 1.3)
        for (let i = 0; i < 8; i++) this.rub(rng(4410, 7310), 2131, 0.029, 0.134, i * 0.021, 0.86)
        break
      case 'spin':
        this.rub(650, 3200, 0.279, 0.248)
        this.rub(2534, 345, 0.349, 0.32, 0.176)
        break
      case 'paw':
      case 'dash':
        this.rub(name === 'paw' ? 4270 : 210, 873, 0.269, 0.36, 0, 0.87)
        break
      case 'grip':
        this.rub(4300, 1270, 0.271, 0.27)
        break
      case 'behind':
      case 'outside':
        this.rub(2391, 521, 0.47, 0.283)
        this.knock(848, 0.607, 0.122, 0.061, 1.91)
        break
      case 'unfold':
      case 'sunStep':
      case 'stopClock':
        this.knock(304, 0.379, 0.177, 0, 1.4)
        this.rub(247, 1539, 0.496, 0.217)
        break
      case 'letter':
      case 'inlayStar':
      case 'dreamDone':
      case 'windowPrize':
        this.knock(1305, 0.68, 0.138, 0, 1.337)
        this.rub(4271, 1729, 0.276, 0.185, 0.049)
        break
      case 'wakePage':
      case 'inlayFall':
        this.rub(1193, 370, 0.386, 0.134)
        break
      case 'finishRace':
        this.rub(213, 2541, 0.44, 0.233)
        this.knock(581, 0.71, 0.18, 0.074, 1.05)
        this.rub(4701, 1217, 0.292, 0.11, 0.117)
        break
      case 'sunRide':
        this.rub(851, 241, 0.317, 0.169)
        this.knock(213, 0.298, 0.18, 0.217, 0.447)
        break
      case 'sunCue':
        this.knock(379, 0.118, 0.134, 0, 1.321)
        break
      case 'sunGem':
        this.rub(2118, 3178, 0.132, 0.125)
        this.knock(1173, 0.429, 0.165, 0.06, 1.018)
        break
      case 'paperFlight':
        this.rub(3321, 596, 0.711, 0.191)
        this.rub(823, 1881, 0.249, 0.163, 0.068)
        break
      case 'frank':
        this.knock(661 + 126 * arg.i, 0.376, 0.13, 0, 1.067)
        this.rub(4012, 961, 0.073, 0.12)
        break
      case 'missedPost':
        this.rub(1525, 410, 0.173, 0.162)
        break
      case 'postage':
        this.rub(3631, 612, 0.17, 0.17)
        this.knock(334, 0.185, 0.287, 0.056, 0.71)
        break
      case 'bell': {
        const hz = [644, 489, 1357, 893][arg.id]
        const length = [2.19, 2.38, 1.82, 1.27][arg.id]
        for (const [ratio, amp, decay] of [
          [1, 0.132, 1],
          [2.718, 0.038, 0.61],
          [4.12, 0.024, 0.24],
          [1.007, 0.034, 0.79],
        ]) {
          this.knock(hz * ratio, length * decay, amp, 0, 0.998)
          this.knock(hz * ratio, length * 0.53 * decay, amp * 0.47, 0.328, 1)
        }
        this.rub(4463, 1663, 0.07, 0.092)
        break
      }
      case 'shuffle':
        this.rub(782, 163, 0.112, 0.129)
        this.rub(1301, 341, 0.091, 0.092, 0.057)
        break
      case 'box':
      case 'unbox':
        this.rub(1053, 253, 0.233, 0.34)
        this.rub(1330, 471, 0.226, 0.237, 0.104)
        break
      case 'piece': {
        const k = arg.combo % 8
        if (this.allow('collect', 0.042)) {
          this.knock(980 + 46 * k, 0.132, 0.122, 0, 1.15)
          this.plastic(0.21)
        }
        if (arg.it.kind === 'secret' || arg.it.kind === 'answer' || arg.combo === 10) this.purr()
        break
      }
      case 'nap':
      case 'wear':
      case 'chair':
        this.purr()
        break
      case 'temperature':
      case 'splash':
        this.mew(2, name === 'splash' ? 1.115 : 0.96)
        if (name === 'splash') {
          const puddle = !!arg.floor
          this.sample('splosh', 0, puddle ? 1.587 : 2.727, puddle ? 0.993 : 1.392, puddle ? 1.279 : 0.956)
          this.rub(2716, 620, 0.261, 0.146, 0, 0.9)
        }
        break
      case 'maz':
        this.mew(1, 0.837)
        break
      case 'reply':
        this.mew(0, 1.173)
        break
      case 'hurt':
      case 'reset':
        this.mew(name === 'hurt' ? 3 : 0, rng(0.91, 1.092))
        break
      case 'unlatch':
        this.knock(969, 0.184, 0.146, 0.02, 0.894)
        this.rub(270, 1484, 0.577, 0.073, 0.03, 0.544)
        this.knock(194, 0.163, 0.136, 0.657, 0.579)
        break
      case 'releaseChairs':
        this.sample('mahogany', 1.484, 0.591, 1.76, 1.363)
        this.knock(1418, 0.216, 0.156, 0.0, 0.761)
        this.knock(544, 0.144, 0.247, 0.057, 0.69)
        break
      case 'creak':
        this.rub(173, 403, 0.372, 0.128, 0.0, 0.436)
        this.knock(322 + arg * 51, 0.12, 0.143, 0.223, 0.656)
        break
      case 'rattle': {
        const hz = (arg.id % 2 ? 247 : 318) * rng(0.852, 1.226)
        const pan = ((arg.id % 4) - 1.5) * 0.232
        const vol = Math.min(0.341, 0.06 + arg.force * 0.041)
        const hard = arg.force > 2.31
        const rate = (1.017 + ((arg.id % 5) - 2) * 0.116) * rng(0.967, 1.072)
        if (hard) this.sample('mahogany', 0.104, arg.force > 4 ? 0.429 : 0.213, vol * 1.374, rate, pan)
        else this.sample('mahogany', arg.id % 2 === 1 ? 3.025 : 1.739, 0.257, vol * 4.68, rate, pan)
        this.knock(hz, 0.099, vol * 0.321, 0, 0.618, pan)
        if (arg.force > 4.1) this.rub(189, 123, 0.186, vol * 0.321, 0, 0.867)
        break
      }
      case 'rewindShelf':
        this.rub(188, 3326, 0.919, 0.166, 0.024, 0.313)
        break
      case 'spill': {
        const side = arg.dx * 0.316
        this.sample('pottery', 0, 1.887, 0.447, arg.kind === 'cup' ? 1.467 : 1.224, side)
        if (arg.kind === 'cup') this.sample('splosh', 0.034, 0.671, 0.236, 1.763, side)
        if (arg.kind === 'pot')
          for (let j = 0; j < 12; j++)
            this.knock(rng(436, 1131), rng(0.064, 0.135), 0.091, 0.002 + j * 0.041, 0.536, rng(-0.37, 0.37))
        break
      }
      case 'clink':
        this.knock(2405, 0.711, 0.178, 0, 0.993)
        this.knock(1985, 0.464, 0.154, 0.117, 0.998)
        this.rub(5710, 4617, 0.104, 0.23)
        break
      case 'stack':
        if (this.allow(name, 0.117)) this.plastic(Math.min(0.282, 0.039 * arg), rng(-0.63, 0.69))
        break
      case 'slide':
        this.knock(arg.last ? 128 : 268, 0.248, arg.last ? 0.37 : 0.16)
        this.rub(arg.last ? 1730 : 743, arg.last ? 367 : 182, arg.last ? 0.321 : 0.823, 0.32)
        this.rub(2087, 1471, 0.331, 0.164, arg.last ? 0.01 : 0.137, 1.241)
        this.plastic(arg.last ? 0.65 : 0.12)
        break
      case 'crash':
        this.knock(99, 0.568, 0.516, 0, 0.346)
        this.rub(1047, 119, 0.742, 0.757, 0.013, 0.73)
        this.sample('clatter', 0, 7.043, arg.all ? 0.892 : 0.756, arg.rate)
        break
      case 'velvet':
        this.rub(648, 1763, 0.224, 0.117, 0.012, 0.543)
        this.knock(124, 0.199, 0.119)
        break
      case 'toeClick':
        this.plastic(0.125, arg.pan)
        this.rub(2213, 1090, 0.061, 0.041, 0, 0.531)
        break
      case 'landSoft':
        this.knock(84, 0.226, 0.237, 0, 0.468, -0.39)
        this.knock(117, 0.184, 0.198, 0.087, 0.612, -0.348)
        this.rub(1819, 537, 0.172, 0.177, 0, 0.962)
        break
      case 'peekOver':
        this.sample('chirps', 1.866, 1.083, 0.334, 1.167, -0.231)
        this.sample('purr', 0.497, 1.848, 0.291, 1.087, -0.216)
        break
      case 'snapApart': {
        const amp = arg.hard ? 0.24 : 0.147
        const pitch =
          arg.module === 'bridge' ? 119 : arg.module === 'bastet' ? 414 : arg.module === 'train' ? 256 : 333
        this.knock(pitch, 0.196, amp, 0.002, 0.677, arg.pan)
        this.rub(3921, 416, 0.194, amp * 0.73, 0.003, 1.067)
        for (let j = 0; j < 6; j++) {
          const f = rng(774, 2347)
          this.knock(
            f,
            0.071,
            amp * (0.693 - 0.085 * j),
            0.003 + j * j * 0.0058,
            0.927,
            arg.pan + rng(-0.11, 0.11),
          )
        }
        break
      }
      case 'crackle': {
        if (this.allow('bounces', Math.min(0.067, 0.041 / Math.sqrt(arg.hits)))) {
          this.plastic(
            0.063 * arg.force + Math.min(0.148, 0.029 * arg.hits),
            Math.max(-1, Math.min(1, arg.pan * 0.212)),
          )
        }
        break
      }
      case 'drop':
        this.rub(230, 3376, 0.353, 0.229)
        break
      case 'grind':
        this.sample('limestone', 0, 2.64, arg.volume, 1, arg.pan)
        break
      case 'smash':
        if (arg?.type === 'crusher') break
      case 'defeat':
      case 'bossHit':
      case 'break':
        this.knock(126, 0.437, 0.39, 0, 0.32)
        this.rub(1418, 171, 0.388, 0.676)
        this.plastic(0.65)
        break
      case 'wobble':
        this.knock(536, 0.286, 0.116, 0.01, 0.943, arg.side * 0.29)
        this.rub(561, 1124, 0.186, 0.096)
        break
      case 'pottery':
        this.knock(177, 0.309, 0.174, 0, 0.736, arg.side * 0.29)
        this.sample('pottery', 0, 2.2, 0.781, rng(0.767, 0.938), arg.side * 0.303)
        break
      case 'passage':
        this.knock(95, 0.526, 0.357, 0, 0.32)
        this.rub(323, 119, 0.89, 0.534, 0.03, 0.776)
        this.rub(1178, 437, 0.49, 0.103, 0.071, 1.453)
        this.knock(76, 0.337, 0.27, 0.711, 0.458)
        break
      case 'linked':
      case 'glyph':
        this.knock(186, 0.264, 0.198, 0, 0.611)
        this.knock(1247, 0.334, 0.129, 0.072, 1.017)
        break
      case 'missGlyph':
        this.knock(218, 0.233, 0.168, 0, 0.413)
        break
      case 'coins':
        this.knock(278, 0.166, 0.228, 0, 0.68)
        this.rub(3691, 1033, 0.436, 0.171, 0.089, 2.1)
        for (let j = 0; j < 7; j++) {
          const side = (j - 3) * 0.249
          const at = 0.113 + rng(0.017, 0.046) + 0.132 * Math.abs(side)
          this.knock(rng(2188, 2845), 0.39, 0.047, at, 0.973, side)
          this.knock(rng(4148, 5497), 0.284, 0.029, at + 0.008, 0.979, side)
        }
        break
      case 'parry':
        this.knock(711, 0.192, 0.191, 0, 0.847)
        this.knock(2989, 0.627, 0.157, 0.007, 1.001)
        this.knock(4693, 0.433, 0.076, 0.013, 0.996)
        this.rub(1371, 7288, 0.32, 0.281, 0.038, 1.61)
        break
      case 'jam':
        this.knock(163, 0.394, 0.364, 0, 0.449)
        this.rub(2717, 246, 0.417, 0.311, 0.007, 2)
        for (let j = 0; j < 5; j++) this.knock(rng(556, 969), 0.126, 0.106, 0.031 + 0.032 * j * j, 0.61)
        break
      case 'warn':
        this.rub(697, 117, 0.75, 0.317, 0.03, 2.8)
        break
      case 'checkpoint':
      case 'badge':
      case 'complete':
      case 'turn':
      case 'solve':
        this.knock(name === 'turn' ? 441 : 1284, 0.56, 0.109, 0, 1.002)
        this.rub(3500, 7634, 0.389, 0.132)
        break
      case 'victory':
        this.mew(0, 1.089)
        break
    }
  }
}
