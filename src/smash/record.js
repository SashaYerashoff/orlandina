import { embeddedWorker } from '../core/assets.js'
import { HZ } from './plan.js'

// Once the paw moves we never re-simulate a shot. The compact recording can
// be scrubbed in either direction, including across the exact contact frame.
export class Recording {
  constructor(plan) {
    this.plan = plan
    this.frames = []
    this.split = -1
    this.complete = false
    this.closed = false
    this.start()
  }
  start() {
    try {
      this.worker =
        embeddedWorker() ?? new Worker(new URL('./fall.worker.js', import.meta.url), { type: 'module' })
      this.worker.onmessage = ({ data }) => {
        if (data.error) this.recover(data.error)
        else this.add(data)
      }
      this.worker.onerror = (event) => {
        event.preventDefault()
        this.recover(event.message)
      }
      this.worker.postMessage(this.plan)
    } catch (e) {
      this.recover(e)
    }
  }
  async recover(e) {
    if (this.closed || this.recovering || this.complete) return
    this.worker?.terminate()
    this.recovering = true
    console.warn('Физика запущена в главном потоке.', e)
    // Browsers that disable module workers can make the same recording
    // locally. Yield between short batches so the player can still pause.
    try {
      const { Tumble, initPhysics } = await import('./dynamics.js')
      await initPhysics()
      if (this.closed) return
      this.sim = new Tumble(this.plan)
      const stream = (this.stream = this.sim.track())
      const batch = () => {
        if (this.closed) return
        const t = performance.now()
        try {
          do {
            const { value: frame, done } = stream.next()
            if (done) {
              this.release()
              return
            }
            if (!frame) continue
            if (frame.n >= this.frames.length) this.add(frame)
            if (frame.end) {
              this.release()
              return
            }
          } while (performance.now() - t < 7)
          this.timeout = setTimeout(batch, 1)
        } catch (err) {
          this.fail(err)
        }
      }
      batch()
    } catch (error) {
      this.fail(error)
    }
  }
  fail(error) {
    console.error(error)
    this.error = error
    this.release()
  }
  release() {
    this.worker?.terminate()
    this.worker = null
    if (this.stream) {
      this.stream.return()
      this.stream = null
    }
    if (this.sim) {
      this.sim.free()
      this.sim = null
    }
    clearTimeout(this.timeout)
  }
  add(frame) {
    if (this.closed || frame.n !== this.frames.length) return
    this.frames.push(frame)
    if (frame.origin) {
      this.split = frame.n
      this.origin = frame.origin
      this.contact = frame.contact
    }
    if (frame.end) {
      this.complete = true
      this.stats = frame.end
      this.steps = frame.steps
      this.worker = null
    }
  }
  // The first handful of physics steps after impact are the costliest.
  get ready() {
    return this.split > 0 && (this.complete || this.frames.length > this.split + 16)
  }
  get last() {
    return (this.frames.length - 1) / HZ
  }
  get impact() {
    return this.split / HZ
  }
  sample(time) {
    const t = Math.max(0, Math.min(time * HZ, this.frames.length - 1))
    const n = Math.floor(t)
    const a = this.frames[n],
      b = this.frames[n + 1] ?? a
    const single = a.split < 0
    return { from: a.buf, to: single && b.origin ? b.origin : b.buf, amount: t - n, single }
  }
  epilogue(t) {
    const steps = this.steps
    if (!steps || t <= steps.begin) return this.sample(this.last)
    const source = this.frames.at(-1).buf
    const from = (this.left ??= source.slice()),
      to = (this.right ??= source.slice())
    const time = Math.min(steps.count, (t - steps.begin) * HZ)
    const n = Math.floor(time)
    for (const { j, start, buf } of steps.tracks) {
      const a = Math.max(0, n - start) * 7,
        b = Math.min(buf.length - 7, Math.max(0, n + 1 - start) * 7)
      from.set(buf.subarray(a, a + 7), 7 * j)
      to.set(buf.subarray(b, b + 7), 7 * j)
    }
    return { from, to, amount: time - n, single: false }
  }
  clicks(from, to) {
    let hits = 0,
      pan = 0,
      force = 0,
      extra = null
    for (let j = Math.floor(from * HZ) + 1; j <= Math.floor(to * HZ); j++) {
      const c = this.frames[j]?.crackle
      if (c?.extra) (extra ??= []).push(...c.extra)
      if (!c || !c.hits) continue
      hits += c.hits
      if (c.force > force) {
        pan = c.pan
        force = c.force
      }
    }
    return hits || extra ? { hits, pan, force, extra } : null
  }
  dispose() {
    this.closed = true
    this.release()
    this.frames.length = 0
    this.steps = this.left = this.right = null
  }
}
