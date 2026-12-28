import { Pilot, steer } from './traverse.mjs'

// A player on the ordinary route detours to the port rail, turns
// the key and waits for the toy to hit the water before jumping.
export function tugboat(stage) {
  const ordinary = new Pilot(stage)
  return () => {
    const { p, flock, prompt } = stage
    const here = flock.ducks.find((d) => d.f === p.floor)
    if (!here || here.wet) return ordinary.getInput()
    return { ...steer(p, here.f.x - 0.844, here.f.z + here.offset + 0.395), use: prompt?.m === here }
  }
}
