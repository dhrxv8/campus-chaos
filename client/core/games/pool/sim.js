// A complete stroke on the match clock. Only changes of direction, short roll
// samples and the final rest travel. Time in ms, positions in tenths of a mm.
import { X, Z, R, D, MOUTH, point, pockets } from './table.js'
export { warp, pace } from '../pong/flight.js'

const STEP = 1 / 480, DRAG = 0.67, BOUNCE = 0.8
export const DROP = 0.16
export function sample(path, seconds) {
  const t = seconds * 1000
  let i = path.length - 3
  while (i > 0 && path[i] > t) i -= 3
  const k = i + 3 < path.length ? Math.max(0, (t - path[i]) / (path[i + 3] - path[i])) : 0
  const value = (j) => (path[j] + (k ? (path[j + 3] - path[j]) * k : 0)) / 10000
  return [value(i + 1), value(i + 2)]
}
function record(b, ms) {
  const a = b.path
  if (a.at(-3) === ms) a.length -= 3
  a.push(ms, Math.round(b.x * 10000), Math.round(b.z * 10000))
}

export function simulate(balls, { angle, power, side = 0, follow = 0 }) {
  const speed = 0.2 + 5.25 * power, dx = Math.cos(angle), dz = Math.sin(angle)
  const live = balls.map((q, id) => q && { id, x: q[0], z: q[1], vx: 0, vz: 0, path: [], gone: false }).filter(Boolean)
  const cue = live[0], rails = new Set(), sunk = [], hits = []
  cue.vx = dx * speed; cue.vz = dz * speed
  let first = 0, rail = false, ms = 0, moving = true, english = side, spin = follow
  const contact = (kind, id, v) => {
    // A tight rack can have a dozen contacts in the same few ms. Sound like one crack.
    if (v > 0.09 && (!hits.length || ms - hits.at(-1)[0] >= 22)) hits.push([ms, kind, id, Math.round(v * 100)])
  }
  for (const b of live) record(b, 0)
  for (let step = 1; moving && step <= 8 / STEP; step++) {
    ms = Math.round(step * STEP * 1000)
    moving = false
    english *= 1 - 0.75 * STEP
    spin *= 1 - 1.12 * STEP
    for (const b of live) {
      if (b.gone || !(b.vx || b.vz)) continue
      b.x += b.vx * STEP; b.z += b.vz * STEP
      const v = Math.hypot(b.vx, b.vz), k = Math.max(0, 1 - (DRAG / v + 0.22) * STEP)
      b.vx *= k; b.vz *= k
      if (!k || ms - b.path.at(-3) >= 105) record(b, ms)
    }
    for (let j = 0; j < live.length; j++) {
      const a = live[j]
      if (a.gone) continue
      for (let k = j + 1; k < live.length; k++) {
        const b = live[k]
        if (b.gone) continue
        const x = b.x - a.x, z = b.z - a.z, d2 = x * x + z * z
        if (d2 >= D * D) continue
        const u = a.vx - b.vx, v = a.vz - b.vz, approach = x * u + z * v
        // Recover the contact normal at impact, especially for fine cuts at break speed.
        const back = approach > 0 ? Math.min(STEP, (D * D - d2) / (Math.sqrt(approach ** 2 + (u * u + v * v) * (D * D - d2)) + approach)) : 0
        const d = Math.hypot(x + u * back, z + v * back) || D, nx = (x + u * back) / d, nz = (z + v * back) / d
        const gap = (D - x * nx - z * nz) * 0.5
        a.x -= gap * nx; a.z -= gap * nz; b.x += gap * nx; b.z += gap * nz
        const hit = (u * nx + v * nz) * 0.985
        if (hit <= 0) continue
        a.vx -= hit * nx; a.vz -= hit * nz; b.vx += hit * nx; b.vz += hit * nz
        if (!first && a === cue) {
          first = b.id
          // Draw or follow survives the first impact according to time on the cloth.
          cue.vx += dx * spin * hit * 0.46; cue.vz += dz * spin * hit * 0.46
        }
        record(a, ms); record(b, ms)
        contact('click', b.id, hit)
      }
    }
    for (const b of live) {
      if (b.gone) continue
      if (Math.abs(b.z) >= Z - MOUTH) {
        const hole = pockets.findIndex(([x, z]) => (b.x - x) ** 2 + (b.z - z) ** 2 <= MOUTH ** 2)
        if (hole >= 0) {
          record(b, ms)
          hits.push([ms, 'pot', b.id, hole])
          sunk.push(b.id)
          b.gone = true
          continue
        }
      }
      for (const axis of ['x', 'z']) {
        const limit = (axis === 'x' ? X : Z) - R
        if (Math.abs(b[axis]) <= limit) continue
        const dir = Math.sign(b[axis]), normal = axis === 'x' ? 'vx' : 'vz', tangent = axis === 'x' ? 'vz' : 'vx'
        b[axis] = dir * limit
        const v = b[normal] * dir
        if (v <= 0) continue
        b[normal] *= -BOUNCE
        b[tangent] *= 0.965
        if (b === cue) {
          b[tangent] += (axis === 'x' ? -dir : dir) * english * v * 0.38
          english *= 0.55
          spin *= 0.45
        }
        if (first) { rail = true; if (b.id) rails.add(b.id) }
        contact('rail', b.id, v)
        record(b, ms)
      }
      if (b.vx || b.vz) moving = true
    }
  }
  const end = [...balls], paths = balls.map(() => null)
  for (const b of live) {
    end[b.id] = b.gone ? null : point(b.x, b.z)
    if (!b.gone && (b.path.length > 3 || end[b.id].some((n, i) => n !== balls[b.id][i]))) record(b, ms)
    if (b.path.length > 3) paths[b.id] = b.path
  }
  const time = Math.max(ms / 1000, ...hits.filter((h) => h[1] === 'pot').map((h) => h[0] / 1000 + DROP))
  return { paths, hits, time, end, first, rail, rails: rails.size, sunk }
}
