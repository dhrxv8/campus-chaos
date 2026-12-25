// One throw, start to finish. Between contacts a ball is a plain parabola, so the whole flight
// travels as a short list of [t, x, y, z, vx, vy, vz, gravity] and replays exactly.
import { TABLE, CUP, BALL, G, TURF } from './table.js'
export const HIT = { table: 0, rim: 1, inside: 2, outside: 3, floor: 4, sink: 5 }
const STEP = 1 / 400, LONGEST = 3.3
const top = TABLE.top, r = BALL, clear = top + CUP.height + BALL * 2, inner = BALL + CUP.wall
const slope = CUP.rim - CUP.base, span2 = slope * slope + CUP.height * CUP.height
export function at(path, t) {
  let i = path.length - 1
  while (i > 0 && path[i][0] > t) i--
  const s = path[i], u = Math.max(0, t - s[0])
  return [s[1] + s[4] * u, s[2] + s[5] * u - (s[7] * u * u) / 2, s[3] + s[6] * u, s[4], s[5] - s[7] * u, s[6]]
}
// Nearest surface a ball centre at x, y, z overlaps, as { depth, normal, kind, cup }.
export function touch(x, y, z, cups) {
  let best = null
  const see = (gap, nx, ny, nz, kind, cup = -1) => { if (gap < 0 && (!best || gap < best.gap)) best = { gap, n: [nx, ny, nz], kind, cup } }
  if (y < r) see(y - r, 0, 1, 0, HIT.floor)
  const w = TABLE.width / 2, l = TABLE.length / 2
  const qx = Math.min(w, Math.max(-w, x)), qy = Math.min(top, Math.max(top - TABLE.thick, y)), qz = Math.min(l, Math.max(-l, z))
  const ox = x - qx, oy = y - qy, oz = z - qz, d = Math.hypot(ox, oy, oz)
  if (d < r) d > 1e-9 ? see(d - r, ox / d, oy / d, oz / d, HIT.table) : see(-r, 0, 1, 0, HIT.table)
  if (y < top + CUP.height + inner && y > top - r) for (const c of cups) {
    const cx = x - c.x, cz = z - c.z, rho = Math.hypot(cx, cz)
    if (rho > CUP.rim + inner || rho < 1e-6) continue
    const k = Math.min(1, Math.max(0, ((rho - CUP.base) * slope + (y - top) * CUP.height) / span2))
    const a = rho - (CUP.base + slope * k), b = y - (top + CUP.height * k), e = Math.hypot(a, b)
    if (e < inner && e > 1e-9) see(e - inner, ((a / e) * cx) / rho, b / e, ((a / e) * cz) / rho, k > 0.97 ? HIT.rim : a < 0 ? HIT.inside : HIT.outside, c.id)
  }
  return best
}
const wet = (x, y, z, cups) => y < top + CUP.level + r * 0.4 && y > top && cups.find((c) => Math.hypot(x - c.x, z - c.z) < CUP.base + (slope * (y - top)) / CUP.height)
const give = [TURF.bounce, 0.54, 0.36, 0.5, 0.58], keep = [TURF.drag, 0.94, 0.9, 0.9, 0.8]
// cups: [{ id, x, z }]. Returns { path, hits: [[t, kind, cup, speed]], end, cup }.
export function fly(from, v, cups, start = 0) {
  const path = [], hits = [], put = (t, p, u, g) => path.push([+t.toFixed(4), ...p.map((n) => +n.toFixed(5)), ...u.map((n) => +n.toFixed(4)), g])
  put(start, from, v, G)
  let t = start, floor = 0, rolling = 0, nudges = 0, sunk = -1, grazes = 0
  const limit = start + LONGEST
  while (t < limit) {
    t += STEP
    let q = at(path, t)
    const g = path[path.length - 1][7]
    if (!g) {
      if (Math.abs(q[0]) > TABLE.width / 2 || Math.abs(q[2]) > TABLE.length / 2) { put(t, q.slice(0, 3), q.slice(3), G); continue }
      if (t - rolling > 0.45) break
    } else if (q[1] > clear) continue
    const cup = wet(q[0], q[1], q[2], cups)
    if (cup) { sunk = cup.id; hits.push([+t.toFixed(3), HIT.sink, cup.id, +Math.abs(q[4]).toFixed(2)]); break }
    let c = touch(q[0], q[1] + (g ? 0 : 1e-4), q[2], cups)
    if (!c) continue
    // Step back to the moment of contact, so no frame ever shows an overlap.
    let lo = Math.max(path.at(-1)[0], t - STEP), hi = t
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2, m = at(path, mid)
      const met = touch(m[0], m[1] + (g ? 0 : 1e-4), m[2], cups)
      // Keep the contact from this instant. The later sample may be past an edge, with its normal flipped.
      if (met) { hi = mid; c = met }
      else lo = mid
    }
    q = at(path, lo)
    const p = q.slice(0, 3), u = q.slice(3), speed = -(u[0] * c.n[0] + u[1] * c.n[1] + u[2] * c.n[2])
    t = lo
    if (speed <= 0) { for (let i = 0; i < 3; i++) p[i] += c.n[i] * 2e-4; if (++grazes > 200) break; put(t + STEP / 4, p, u, g); t += STEP / 4; continue }
    const flat = c.kind === HIT.table && c.n[1] > 0.99, soft = speed < 0.32
    const e = soft && (flat || c.kind === HIT.floor) ? 0 : give[c.kind], f = keep[c.kind]
    for (let i = 0; i < 3; i++) u[i] = (u[i] + speed * c.n[i]) * f + speed * e * c.n[i]
    for (let i = 0; i < 3; i++) p[i] += c.n[i] * 2e-4
    if (!hits.length || t - hits.at(-1)[0] > 0.012 || hits.at(-1)[1] !== c.kind) hits.push([+t.toFixed(3), c.kind, c.cup, +speed.toFixed(2)])
    if (c.kind === HIT.floor && (++floor > 1 || soft)) { put(t, p, u, G); break }
    let gravity = g
    if (flat && soft) { u[1] = 0; gravity = 0; rolling = t }
    // Three rims can cradle a ball. Give it one lively hop toward the nearest cup.
    if ((c.kind === HIT.rim || c.kind === HIT.outside) && speed < 0.16 && Math.hypot(...u) < 0.2 && cups.length) {
      if (++nudges > 6) break
      const near = cups.reduce((a, b) => (Math.hypot(a.x - p[0], a.z - p[2]) < Math.hypot(b.x - p[0], b.z - p[2]) ? a : b)), d = Math.hypot(near.x - p[0], near.z - p[2]) || 1
      u[0] += ((near.x - p[0]) / d) * 0.24
      u[2] += ((near.z - p[2]) / d) * 0.24
      u[1] += 0.62
      gravity = G
    }
    put(t, p, u, gravity)
    if (path.length > 60) break
  }
  return { path, hits, end: +t.toFixed(3), cup: sunk }
}
// Slow motion is part of the shot, so the server, every client and the swat window share one clock.
export function pace(shot) {
  const s = shot.slow
  return s ? (s[1] - s[0]) * (1 / s[2] - 1) : 0
}
export function warp(shot, real) {
  const s = shot.slow
  if (!s || real <= s[0]) return real
  return Math.min(s[1], s[0] + (real - s[0]) * s[2]) + Math.max(0, real - s[0] - (s[1] - s[0]) / s[2])
}
export const unwarp = (shot, t) => {
  const s = shot.slow
  return !s || t <= s[0] ? t : t <= s[1] ? s[0] + (t - s[0]) / s[2] : t + pace(shot)
}
