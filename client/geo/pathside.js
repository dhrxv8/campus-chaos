// The lidar survey marks the middle of a crown, so a tree that leans over a walk or a road can come out
// standing in the middle of it. This steps such a trunk to the side it was already on.
import { geo } from './tempe.js'

const cell = 16, segs = new Map(), key = (i, j) => i + j * 1000
for (const [kind, w, , pts, bridge] of geo.lines) {
  if (bridge || !(kind === 'walk' || kind === 'steps' || kind === 'road')) continue
  // Half the width that must stay clear, and where a trunk goes when it is inside that. A wide mall
  // keeps trees along its sides; only its walking line is cleared.
  const clear = kind === 'road' ? w / 2 - 0.1 : w < 2.5 ? w / 2 - 0.05 : 0.8
  const aside = kind === 'road' ? w / 2 + 0.2 : w < 2.5 ? w / 2 + 0.15 : 0.95
  for (let n = 1; n < pts.length; n++) {
    const s = [...pts[n - 1], ...pts[n], clear, aside]
    for (let i = Math.floor((Math.min(s[0], s[2]) - 4) / cell); i <= Math.floor((Math.max(s[0], s[2]) + 4) / cell); i++)
      for (let j = Math.floor((Math.min(s[1], s[3]) - 4) / cell); j <= Math.floor((Math.max(s[1], s[3]) + 4) / cell); j++) {
        if (!segs.has(key(i, j))) segs.set(key(i, j), [])
        segs.get(key(i, j)).push(s)
      }
  }
}
// The first walk or road that a trunk at this spot would stand in, with the nearest point on it.
export function inWay(x, z) {
  for (const s of segs.get(key(Math.floor(x / cell), Math.floor(z / cell))) || []) {
    const [a, b, c, d, clear] = s, u = c - a, v = d - b
    const k = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
    const px = a + u * k, pz = b + v * k
    if (Math.hypot(x - px, z - pz) < clear) return { s, px, pz }
  }
}
// Where this tree belongs. A spot that no side step clears stays as it is.
export function offPath(x, z, odd = 0) {
  const hit = inWay(x, z)
  if (!hit) return [x, z]
  const { s: [a, b, c, d, , aside], px, pz } = hit
  const len = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / len, nz = (c - a) / len
  const lean = (x - px) * nx + (z - pz) * nz
  const first = Math.abs(lean) < 0.05 ? (odd ? 1 : -1) : Math.sign(lean)
  for (const side of [first, -first]) {
    const q = [px + nx * aside * side, pz + nz * aside * side]
    if (!inWay(...q)) return [+q[0].toFixed(2), +q[1].toFixed(2)]
  }
  return [x, z]
}
