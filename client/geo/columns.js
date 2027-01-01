// The posts under the shade roofs and carports: [x, z, roof height], set on a grid inside each
// outline. client/three/places/shades.js draws them and the simulation stops walkers at them.
import { shades } from './landscape.js'

const inside = (x, z, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if ((b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
// Roofs that another model draws, so they get no second roof or post here.
export const drawnElsewhere = (sun, x, z) =>
  (!sun && x === 1190.9 && z === 817.9) || (!sun && x === 1192.8 && z === 1120.7) || (sun && x === 1396.9 && z === 668.9) ||
  (sun && ((x === 762.5 && z === 1391.9) || (x === 762.1 && z === 1362)))
export const columns = shades.flatMap(([height, sun, ring]) => {
  const [[x0, z0]] = ring
  if (drawnElsewhere(sun, x0, z0)) return []
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1])
  const L = Math.min(...xs), R = Math.max(...xs), N = Math.min(...zs), S = Math.max(...zs)
  const nx = Math.max(1, Math.round((R - L) / 6)), nz = Math.max(1, Math.round((S - N) / 6)), out = []
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const px = L + ((i + 0.5) * (R - L)) / nx, pz = N + ((j + 0.5) * (S - N)) / nz
    if (inside(px, pz, ring)) out.push({ x: px, z: pz, height, beam: Math.min(5, (R - L) / nx) })
  }
  return out.map((c) => ({ ...c, roof: ring }))
})
