import { Tumble, initPhysics } from './dynamics.js'
self.onmessage = async ({ data: plan }) => {
  let sim
  try {
    await initPhysics()
    sim = new Tumble(plan)
    for (const frame of sim.track()) {
      if (!frame) continue
      const transfers = [frame.buf.buffer]
      for (const entry of frame.steps?.tracks ?? []) transfers.push(entry.buf.buffer)
      self.postMessage(frame, transfers)
    }
  } catch (e) {
    self.postMessage({ error: String(e) })
  } finally {
    sim?.free()
    self.close()
  }
}
