// One whole shot, simulated once. The result is a short list of curve knots that clients replay.
import { BALL, CUP } from './holes.js'
export const MAX = 9.6
export const speedOf = (power) => 0.5 + (MAX - 0.5) * Math.min(1, Math.max(0, power)) ** 1.35
const G = 9.8, ROLL = 5 / 7, STEP = 1 / 120, LONG = 13

// Height and normal at a point. Slopes use a finite difference of the same function the mesh uses.
export function ground(hole, x, z, out) {
  const p = hole.floor(x, z)
  if (!p) return null
  out.p = p
  out.y = p.h(x, z)
  if (p.flat) { out.nx = 0; out.ny = 1; out.nz = 0; return out }
  const d = 0.004, gx = (p.h(x + d, z) - p.h(x - d, z)) / (2 * d), gz = (p.h(x, z + d) - p.h(x, z - d)) / (2 * d), l = 1 / Math.hypot(gx, 1, gz)
  out.nx = -gx * l; out.ny = l; out.nz = -gz * l
  return out
}
const drag = (hole, p, x, z) => (p.kind === 'belt' ? 3.5 : hole.sauce && Math.hypot(x - hole.sauce.x, z - hole.sauce.z) < hole.sauce.r ? 5 : p.drag || 1)

// Will something sweep over a ball resting here? Then the shot is not over yet.
function swept(hole, x, y, z, t) {
  for (const j of hole.jets) if (z > j.z0 - 0.05 && z < j.z1 + 0.05 && x * Math.sign(j.push) < 1.35) return true
  for (const m of hole.movers) for (let i = 0; i < 80; i++) {
    const a = m.at(t + i * 0.09)
    if (!a.off && y < m.y1 + 1.5 && gap(a, x, z) < m.r + BALL + 0.03) return true
  }
  return false
}
function gap(a, x, z) {
  const dx = a.bx - a.ax, dz = a.bz - a.az, l = dx * dx + dz * dz
  const k = l ? Math.min(1, Math.max(0, ((x - a.ax) * dx + (z - a.az) * dz) / l)) : 0
  return Math.hypot(x - a.ax - k * dx, z - a.az - k * dz)
}

// from {x, z}; angle 0 aims at -z and grows clockwise seen from above; t0 is absolute time.
export function simulate(hole, from, angle, power, t0, { record = true, limit = LONG, until = 1e9 } = {}) {
  const v0 = speedOf(power), g = {}, cup = hole.cup, raw = [], hits = []
  let x = from.x, z = from.z, vx = Math.sin(angle) * v0, vz = -Math.cos(angle) * v0, vy = 0, air = false, t = 0
  ground(hole, x, z, g)
  let y = g.y + BALL / g.ny, sunk = 0, out = 0, n = 0, soak = false, still = -1
  const put = () => record && raw.push([t, x, y, z, vx, vy, vz])
  const hit = (kind, power) => { if (record && hits.length < 40) hits.push([Math.round(t * 1000), kind, +Math.min(1, power).toFixed(2)]) }
  // Reflect about a normal. A real knock breaks the curve, so mark both sides of it.
  const bounce = (nx, ny, nz, e, kind, ux = 0, uy = 0, uz = 0, mu = 0.12) => {
    const vn = (vx - ux) * nx + (vy - uy) * ny + (vz - uz) * nz
    if (vn >= 0) return 0
    if (vn < -0.12) put()
    const k = vn < -0.35 ? e : 0
    const tx = vx - ux - vn * nx, ty = vy - uy - vn * ny, tz = vz - uz - vn * nz
    // Rubbing costs speed in proportion to the knock. A flat rate per contact would brake
    // a ball that hugs a curved rail on every single step.
    const grip = Math.max(0, 1 + (mu * (1 + k) * vn) / (Math.hypot(tx, ty, tz) + 1e-6))
    vx = ux + tx * grip - vn * k * nx; vy = uy + ty * grip - vn * k * ny; vz = uz + tz * grip - vn * k * nz
    if (vn < -0.12) put()
    if (vn < -0.35) hit(kind, -vn / 6)
    return -vn
  }
  put()
  while (t < limit) {
    const speed = Math.hypot(vx, vy, vz), dc = Math.hypot(x - cup.x, z - cup.z), nearCup = dc < 0.4 && Math.abs(y - cup.y) < 0.4
    const dt = STEP / (nearCup ? 5 : Math.max(1, Math.ceil((speed * STEP) / 0.035)))
    const T = t0 + t
    let wet = false
    for (const j of hole.jets) if (y < 0.7 && z > j.z0 && z < j.z1 && x > j.x0 && x < j.x1 && j.on(T)) { vx += j.push * dt; wet = true }
    if (wet && !soak) hit('spray', 0.6)
    soak = wet
    if (air) {
      vy -= G * dt
      x += vx * dt; y += vy * dt; z += vz * dt
      const s = ground(hole, x, z, g), open = Math.hypot(x - cup.x, z - cup.z) < CUP && y < cup.y + BALL * 1.5
      if (s && !open && y - BALL / s.ny < s.y && y > s.y + 0.015) {
        y = s.y + BALL / s.ny
        const soft = -(vx * s.nx + vy * s.ny + vz * s.nz), pad = s.p.kind === 'pad'
        if (soft < 0.6) {
          put()
          vx += soft * s.nx; vy += soft * s.ny; vz += soft * s.nz
          air = false
          put()
        } else bounce(s.nx, s.ny, s.nz, s.p.e ?? 0.42, pad ? 'pad' : 'land', 0, 0, 0, pad ? 0.03 : 0.22)
      }
    } else {
      const s = ground(hole, x, z, g)
      if (!s) { air = true; continue }
      // Tangential gravity, with a rolling ball's share going into spin.
      const gx = G * ROLL * s.nx * s.ny, gy = G * ROLL * (s.ny * s.ny - 1), gz = G * ROLL * s.nz * s.ny
      const flow = s.p.flow, fx = flow ? flow[0] : 0, fz = flow ? flow[1] : 0
      let rx = vx - fx, ry = vy, rz = vz - fz
      const rel = Math.hypot(rx, ry, rz), k = drag(hole, s.p, x, z) * (1 + Math.max(0, t - LONG + 3))
      const hold = (0.72 + 0.2 * rel) * k * dt
      if (rel <= hold + 1e-6 && Math.hypot(gx, gy, gz) * dt <= hold) {
        rx = ry = rz = 0
        if (!flow && !wet && t > still) {
          if (t > limit - 0.5 || !swept(hole, x, y, z, T)) { vx = vy = vz = 0; break }
          still = t + 0.1
        }
      } else {
        const f = rel > 1e-6 ? Math.max(0, 1 - hold / rel) : 0
        rx = rx * f + gx * dt; ry = ry * f + gy * dt; rz = rz * f + gz * dt
      }
      vx = rx + fx; vy = ry; vz = rz + fz
      x += vx * dt; z += vz * dt
      const q = Math.hypot(x - cup.x, z - cup.z) < CUP ? null : ground(hole, x, z, g)
      if (!q || Math.abs(q.y + BALL / q.ny - y) > 0.2) { put(); air = true; y += vy * dt; put() }
      else {
        const vn = vx * q.nx + vy * q.ny + vz * q.nz
        if (vn > G * dt + 0.004) { put(); air = true; y += vy * dt; put() }
        else {
          y = q.y + BALL / q.ny
          if (vn < -1) { bounce(q.nx, q.ny, q.nz, 0.3, 'land'); air = true }
          else { vx -= vn * q.nx; vy -= vn * q.ny; vz -= vn * q.nz }
        }
      }
    }
    // Walls: a fat line with a flat top, so a ball can also land on one and roll off.
    let squeezed = 0
    for (const w of hole.near(x, z)) {
      if (x < w.x0 || x > w.x1 || z < w.z0 || z > w.z1) continue
      const k = Math.min(1, Math.max(0, ((x - w.ax) * w.dx + (z - w.az) * w.dz) / w.len))
      const top = w.ay + (w.by - w.ay) * k + w.high
      if (y > top + BALL || y < top - w.high - 0.6) continue
      let ox = x - w.ax - k * w.dx, oz = z - w.az - k * w.dz, d = Math.hypot(ox, oz)
      if (d < 1e-6) { ox = -vx; oz = -vz; d = Math.hypot(ox, oz) || 1 }
      ox /= d; oz /= d
      const side = Math.max(0, d - w.w), up = Math.max(0, y - top), l = Math.hypot(side, up)
      if (l >= BALL) continue
      if (up > 0 && l > 0) {
        const nx = (ox * side) / l, ny = up / l, nz = (oz * side) / l, push = BALL - l
        x += nx * push + ox * 0.0005; y += ny * push; z += nz * push + oz * 0.0005
        vx += ox * 0.6 * dt * 60 * 0.05; vz += oz * 0.6 * dt * 60 * 0.05
        bounce(nx, ny, nz, w.e * 0.7, w.kind)
        air = true
      } else {
        const push = BALL + w.w - d
        x += ox * push; z += oz * push
        squeezed += push > 0.03 ? 1 : 0
        bounce(ox, 0, oz, w.e, w.kind, 0, 0, 0, w.rub)
      }
    }
    for (const m of hole.movers) {
      const a = m.at(T)
      if (a.off || y > m.y1 + BALL || Math.abs(x - (a.ax + a.bx) / 2) > 2.4 || Math.abs(z - (a.az + a.bz) / 2) > 2.4) continue
      const dx = a.bx - a.ax, dz = a.bz - a.az, len = dx * dx + dz * dz
      const k = len ? Math.min(1, Math.max(0, ((x - a.ax) * dx + (z - a.az) * dz) / len)) : 0
      let ox = x - a.ax - k * dx, oz = z - a.az - k * dz
      const d = Math.hypot(ox, oz) || 1e-6
      if (d >= m.r + BALL) continue
      ox /= d; oz /= d
      const push = m.r + BALL - d, ux = a.w ? -a.w * (z - m.cz) : a.vx, uz = a.w ? a.w * (x - m.cx) : a.vz
      x += ox * push; z += oz * push
      const knock = bounce(ox, 0, oz, m.e, m.kind, ux, 0, uz)
      if (knock > 0.8 && m.pop) { vy = m.pop * Math.min(1, knock / 3); air = true; put() }
      // Pinched against a rail: squirt out over the top instead of sinking into either.
      if (push > 0.05 && squeezed++) { put(); vy = 2.4; air = true; put() }
    }
    // The cup is a real hole: the only support is its rim, so fast balls lip out on their own.
    const cx = x - cup.x, cz = z - cup.z, c = Math.hypot(cx, cz)
    if (c < CUP + BALL && y < cup.y + BALL * 1.4) {
      const ux = c ? cx / c : 1, uz = c ? cz / c : 0
      if (y < cup.y - 0.004 && c < CUP) {
        if (c > CUP - BALL) { x -= ux * (c - CUP + BALL); z -= uz * (c - CUP + BALL); bounce(-ux, 0, -uz, 0.3, 'cup') }
        if (y < cup.y - 0.03 && !sunk) { sunk = t; hit('sink', 1) }
        if (y < cup.y - 0.2 + BALL) { y = cup.y - 0.2 + BALL; bounce(0, 1, 0, 0.3, 'cup', 0, 0, 0, 0.8) }
      } else if (c < CUP && air) {
        const ex = x - (cup.x + ux * CUP), ey = y - cup.y, ez = z - (cup.z + uz * CUP), l = Math.hypot(ex, ey, ez)
        if (l < BALL && l > 0) {
          const q = (BALL - l) / l
          x += ex * q; y += ey * q; z += ez * q
          bounce(ex / l, ey / l, ez / l, 0.25, 'lip')
        }
      }
    }
    if (sunk && t > sunk + 0.45) break
    if (!out && y < hole.base + BALL) {
      put()
      out = t || 1e-3
      const pool = hole.water && x < -1.6 && z < -2.4 && z > -5.6
      hit(pool ? 'splash' : 'out', 0.8)
      if (pool) { vx *= 0.1; vz *= 0.1; vy = -0.3 } else { vy = Math.abs(vy) * 0.4; vx *= 0.6; vz *= 0.6 }
      put()
    } else if (out && y < hole.base + BALL && vy < 0) {
      if (hole.water && x < -1.6 && z < -2.4 && z > -5.6) vy = -0.3
      else { y = hole.base + BALL; put(); vy = Math.abs(vy) * 0.4; vx *= 0.6; vz *= 0.6; put() }
    }
    if (out && t > out + 0.7) break
    t += dt
    if (t > until) break
    if (++n % 2 === 0) put()
  }
  // Out of time in mid air, on a belt or in the way of something. Call it lost.
  if (!sunk && !out && t >= limit && (air || !hole.floor(x, z) || hole.floor(x, z).flow)) out = t
  vx = vy = vz = 0
  put()
  const end = { x, y, z }
  if (!record) return { end, sunk: !!sunk, out: !!out, time: t }
  if (hole.slow && t0 !== null) slowdown(raw, hits, hole)
  return { end, sunk: !!sunk, out: !!out, time: raw.at(-1)[0], hits, path: knots(raw), raw }
}

// Stretch the long fall in the recorded times themselves, so every client agrees without knowing.
function slowdown(raw, hits, hole) {
  const a = raw.findIndex((s) => s[3] < -6.32 && s[2] > 5)
  if (a < 0) return
  let b = raw.findIndex((s, i) => i > a && s[5] > raw[i - 1][5] + 0.5)
  if (b < 0) b = raw.length - 1
  const t1 = raw[a][0], t2 = raw[b - 1][0], add = (t2 - t1) * (1 / hole.slow - 1)
  raw.splice(a, 0, [...raw[a]])
  for (const [i, s] of raw.entries()) {
    if (i <= a) continue
    if (i <= b) { s[0] = t1 + (s[0] - t1) / hole.slow; for (const k of [4, 5, 6]) s[k] *= hole.slow } else s[0] += add
  }
  for (const h of hits) if (h[0] / 1000 >= t1) h[0] = Math.round(h[0] / 1000 < t2 - 1e-3 ? (t1 + (h[0] / 1000 - t1) / hole.slow) * 1000 : h[0] + add * 1000)
}
const curve = (p0, v0, p1, v1, h, k) => {
  const k2 = k * k, k3 = k2 * k
  return (2 * k3 - 3 * k2 + 1) * p0 + (k3 - 2 * k2 + k) * h * v0 + (3 * k2 - 2 * k3) * p1 + (k3 - k2) * h * v1
}
// Rolling and falling are nearly quadratic, so a few cubic pieces fit a long roll to a few millimetres.
function knots(raw) {
  const out = [], put = (s) => out.push(...s.map((v) => Math.round(v * 1000)))
  const fits = (i, j) => {
    const a = raw[i], b = raw[j], h = b[0] - a[0]
    for (let m = i + 1; m < j; m++) for (let q = 1; q < 4; q++)
      if (Math.abs(curve(a[q], a[q + 3], b[q], b[q + 3], h, (raw[m][0] - a[0]) / h) - raw[m][q]) > 0.005) return false
    return true
  }
  put(raw[0])
  for (let i = 0; i < raw.length - 1;) {
    let j = i + 1
    if (raw[j][0] - raw[i][0] > 1e-9) {
      let step = 1
      while (j + step < raw.length && raw[j + step][0] - raw[j + step - 1][0] > 1e-9 && fits(i, j + step)) { j += step; step = Math.min(step * 2, 32) }
      while (step > 1) { step >>= 1; if (j + step < raw.length && clean(raw, j, j + step) && fits(i, j + step)) j += step }
    }
    put(raw[j])
    i = j
  }
  return out
}
const clean = (raw, i, j) => { for (let k = i + 1; k <= j; k++) if (raw[k][0] - raw[k - 1][0] <= 1e-9) return false; return true }

// Where the ball is "t" seconds into a path. Writes {x, y, z, vx, vy, vz} in metres.
export function sample(path, t, out = {}) {
  const n = path.length / 7, ms = Math.min(Math.max(t * 1000, 0), path[(n - 1) * 7])
  let lo = 0, hi = n - 1
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (path[mid * 7] <= ms) lo = mid; else hi = mid }
  const a = lo * 7, b = hi * 7, h = (path[b] - path[a]) / 1000, k = h ? Math.min(1, (ms - path[a]) / 1000 / h) : 1
  for (const [i, name] of ['x', 'y', 'z'].entries()) {
    out[name] = curve(path[a + 1 + i], path[a + 4 + i], path[b + 1 + i], path[b + 4 + i], h, k) / 1000
    out['v' + name] = (path[a + 4 + i] * (1 - k) + path[b + 4 + i] * k) / 1000
  }
  return out
}
// How far a ball at rest will be from trouble: used to put a ball back exactly where it lay.
export const lie = (hole, x, z) => { const g = ground(hole, x, z, {}); return g ? g.y + BALL / g.ny : hole.tee.y + BALL }
