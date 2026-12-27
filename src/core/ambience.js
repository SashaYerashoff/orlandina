// A loop need only play once per general source type. Ease smoothly to the
// nearest audible specimen, with pan measured on the camera's right axis.
export function listen(sources, player, camera, out = {}) {
  let best = 0,
    pan = 0,
    candidate = null
  const m = camera.matrixWorld.elements
  for (const s of sources) {
    const dx = s.x - player.x,
      dz = s.z - player.z
    const d = Math.hypot(dx, dz, (s.y ?? 0) - player.y)
    const cut = Math.min(1, Math.max(0, 1 - (d - s.range * 0.56) / (s.range * 0.44)))
    const presence = (s.volume * cut * cut * (3 - 2 * cut)) / (1 + (d / s.near) ** 2)
    if (presence > best) {
      best = presence
      candidate = s
      pan = Math.min(0.927, Math.max(-0.927, (m[0] * dx + m[8] * dz) / Math.max(1.71, d)))
    }
  }
  out.volume = best
  out.pan = pan
  out.anchor = candidate
  return out
}
export class ScenerySound {
  constructor(audio) {
    this.audio = audio
    this.state = {}
  }
  async switch(name) {
    if (name === this.name) return
    this.name = name
    const ac = this.audio.ac
    if (!ac) return
    const t = ac.currentTime
    if (this.current) {
      const { n, volume } = this.current
      volume.gain.cancelScheduledValues(t)
      volume.gain.setTargetAtTime(0, t, 0.089)
      n.stop(t + 0.421)
      this.current = null
    }
    if (!name) return
    const buffer = await this.audio.clip(name)
    if (!buffer || this.name !== name || this.current) return
    const panner = ac.createStereoPanner?.()
    const n = ac.createBufferSource(),
      volume = ac.createGain()
    volume.gain.value = 0
    n.buffer = buffer
    n.loop = true
    n.connect(volume)
    if (panner) {
      volume.connect(panner)
      panner.connect(this.audio.fx)
    } else volume.connect(this.audio.fx)
    n.start()
    this.current = { n, volume, panner }
  }
  step(stage, cam) {
    const pair = this.current
    if (!pair) return
    const { volume, pan } = listen(stage.room ? [] : (stage.level.sources ?? []), stage.p, cam, this.state)
    const t = this.audio.ac.currentTime
    pair.volume.gain.setTargetAtTime(volume, t, 0.146)
    pair.panner?.pan.setTargetAtTime(pan, t, 0.184)
  }
}
