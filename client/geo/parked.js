// Where each parked car stands. client/three/places/streetscape.js draws them from this list and the
// shared simulation stops walkers and riders at the same places.
import * as data from './streets-data.js'
import { unpack } from './unpack.js'
import { bays } from './bays.js'

export const hash = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v) }
// Which of the three body shapes is parked here, and their half widths and half lengths in metres.
export const kindOf = (x, z) => { const r = hash(x, z); return r < 0.42 ? 0 : r < 0.84 ? 1 : 2 }
export const sizes = [[0.91, 2.28], [0.94, 2.3], [0.97, 2.72]]
// [x, z, heading]. A car near painted bays stands in the closest free one.
export const parked = (() => {
  const free = new Map(), near = (x, z) => Math.floor(x / 4) * 5000 + Math.floor(z / 4)
  for (const [x, z, deg, n, step] of bays) for (let i = 0; i < n; i++) {
    const a = deg * Math.PI / 180, c = Math.cos(a), d = Math.sin(a), X = x + c * step * (i + 0.5) - d * 1.6, Z = z + d * step * (i + 0.5) + c * 1.6, k = near(X, Z)
    if (!free.has(k)) free.set(k, [])
    free.get(k).push({ x: X, z: Z, yaw: Math.atan2(-d, c), used: false })
  }
  const out = []
  for (const car of unpack(data.cars)) {
    let best = null, reach = 2.2
    for (const dx of [-4, 0, 4]) for (const dz of [-4, 0, 4]) for (const b of free.get(near(car[0] + dx, car[1] + dz)) ?? []) { const l = Math.hypot(b.x - car[0], b.z - car[1]); if (l < reach) { reach = l; best = b } }
    if (best?.used) continue
    if (best) { best.used = true; car[2] = best.yaw + (Math.cos(best.yaw - car[2]) < 0 ? Math.PI : 0); car[0] = best.x; car[1] = best.z }
    out.push(car)
  }
  return out
})()
