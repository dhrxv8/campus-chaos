import { group, box, rod } from '../geometry.js'
import { finish, lettering } from '../materials.js'
import { Sheet, TAU, extent, mix, survey } from './kit.js'
// Desert Financial Arena: glazed brick concourse on the mapped outline, a brown roofed walk that
// reaches three units further out, a flared concrete drum and the measured shallow dome.
const cast = 0xab9c8c, light = 0xc6b8a6, brown = 0x6f5b4e, bronze = 0x3f3630, roofing = 0xe6dcc8, solar = 0x2b3140
export function arena(root, height, m, name) {
  const id = 28753079, roof = survey(id), { x: X, z: Z, a, b } = extent(id)
  const o = group(root, X, 0, Z)
  o.name = 'Desert Financial Arena'
  const N = 96, floor = height(X, Z), g = new Sheet()
  // Point at angle t, d units outside the mapped outline.
  const P = (t, d, y) => [(a + d) * Math.cos(t), y, (b + d) * Math.sin(t)]
  const crown = (t, r) => roof(X + a * r * Math.cos(t), Z + b * r * Math.sin(t))
  // Photos: brick with window slots above the lower ring, three stepped tiers of soffit, a deep band of
  // precast panels leaning out, then a dark ribbed metal roof edge. All of it is faceted, in 24 bays.
  const EAVE = 14, metal = 0x5d574f, bands = [
    [-0.7, 5.6, 0], [-0.7, 7.7, 0], [0, 7.8, 0x84786a], [0, 8.35, cast], [0.6, 8.45, 0x84786a], [0.6, 9, cast], [1.2, 9.1, 0x84786a], [1.2, 9.65, cast],
    [1.7, 9.75, 0x84786a], [2.15, 11.75, light], [1.75, 11.8, light], [0.55, 13.35, metal], [0.3, 13.6, 0x44474b], [-1, EAVE, 0xbfb29e],
  ]
  const bricks = new Sheet(m.clay), BAY = 4
  // Point on the straight side of a bay instead of the curve.
  const F = (i, d, y) => {
    const s = Math.floor((i - 2) / BAY) * BAY + 2, f = (i - s) / BAY, p = P((s * TAU) / N, d, y), q = P(((s + BAY) * TAU) / N, d, y)
    return f ? [mix(p[0], q[0], f), y, mix(p[2], q[2], f)] : p
  }
  for (let i = 0; i < N; i++) {
    const t = (i * TAU) / N, u = ((i + 1) * TAU) / N, v = (t + u) / 2
    const E = (d, y) => i % BAY === 1 ? P(u, d, y) : F(i + 1, d, y)
    bands.slice(1).forEach(([d, y, hex], k) => {
      const [d0, y0] = bands[k]
      ;k ? g.quad(F(i, d0, y0), E(d0, y0), E(d, y), F(i, d, y), hex) : bricks.quad(E(d0, y0), F(i, d0, y0), F(i, d, y), E(d, y))
    })
    if (i % BAY === 3) g.quad(F(i, -0.64, 5.7), E(-0.64, 5.7), E(-0.64, 7.6), F(i, -0.64, 7.6), 0x34424f)
    // Panel joints, and standing seams on the metal edge.
    if (i % BAY === 2) for (let k = 1; k < 6; k++) rod(o, F(i + k * BAY / 6, 1.73, 9.75), F(i + k * BAY / 6, 2.18, 11.75), 0.035, 0x7a6e5c, 0.035, 4)
    for (const f of [0, 0.5]) { const at = (d, y) => { const p = F(i, d, y), q = E(d, y); return [mix(p[0], q[0], f), y, mix(p[2], q[2], f)] }; rod(o, at(1.78, 11.8), at(0.58, 13.35), 0.045, 0x3e4144, 0.045, 4) }
    // One heavy raking rib at every bay corner, from the lower ring to the roof edge.
    if (i % BAY === 2) { rod(o, P(t, -0.75, 5.5), P(t, 1.75, 9.7), 0.3, light, 0.38, 4); rod(o, P(t, 1.75, 9.6), P(t, 2.2, 11.85), 0.38, light, 0.34, 4) }
    // Covered walk: roof, soffit and fascia overhead only, because the ground below is open.
    const lo = 5.4, hi = 5.72, lip = 6.4
    g.quad(P(t, -0.8, hi), P(u, -0.8, hi), P(u, 2.95, hi), P(t, 2.95, hi), brown)
    g.quad(P(t, -0.3, lo), P(u, -0.3, lo), P(u, 2.95, lo), P(t, 2.95, lo), 0xa39584, 0.9)
    g.quad(P(t, 2.95, lo - 0.12), P(u, 2.95, lo - 0.12), P(u, 2.95, lip), P(t, 2.95, lip), light)
    for (const f of [0, 0.5]) rod(o, P(mix(t, u, f), 2.97, lo - 0.1), P(mix(t, u, f), 2.97, lip - 0.02), 0.035, 0x7a6e5c, 0.035, 4)
    g.quad(P(t, 2.95, lip), P(u, 2.95, lip), P(u, 2.75, lip), P(t, 2.75, lip), light)
    g.quad(P(t, 2.75, hi), P(u, 2.75, hi), P(u, 2.75, lip), P(t, 2.75, lip), light, 0.8)
    // Concourse bays on the collision line: brick piers, glass, doors around the four entrances.
    const p = P(v, -0.12, 0), q = group(o, p[0], 0, p[2]), w = Math.hypot(P(t, 0, 0)[0] - P(u, 0, 0)[0], P(t, 0, 0)[2] - P(u, 0, 0)[2])
    q.rotation.y = Math.atan2(Math.cos(v) / a, Math.sin(v) / b)
    // Photos of 2013 and 2025: a wide bank of glass doors in every bay, brick piers with louvres between them.
    const bay = (i + 2) % BAY, pier = bay === 0 || bay === BAY - 1, side = bay ? 1 : -1
    const y0 = Math.min(floor, height(X + p[0], Z + p[2])) - 0.3
    box(q, 0, (y0 + lo) / 2, -0.12, w + 0.06, lo - y0, 0.2, m.glass)
    if (pier) {
      const c = -side * w * 0.29
      box(q, c, (y0 + lo) / 2, 0, w * 0.46, lo - y0, 0.24, m.clay)
      box(q, c, floor + 1.35, 0.1, w * 0.3, 0.8, 0.1, 0x857b6c)
    }
    for (const k of [-0.5, -0.17, 0.17]) box(q, k * w, (floor + lo) / 2, 0, 0.05, lo - floor, 0.07, bronze)
    for (const y of [0.62, 1.5]) box(q, 0, floor + y, 0, w, 0.06, 0.08, bronze)
    box(q, 0, floor + 0.04, 0.02, w + 0.04, 0.12, 0.2, m.concrete)
    // Board-marked concrete fins carry the walk: upright on the inside, raking out to the ground.
    if (i % BAY === 2) {
      const c = Math.cos(t), n0 = Math.sin(t), at = (d, y, k) => { const p = P(t, d, y); return [p[0] - n0 * k * 0.28, y, p[2] + c * k * 0.28] }
      const foot = height(X + P(t, 3.1, 0)[0], Z + P(t, 3.1, 0)[2]) - 0.15, side = (k) => [at(0.6, foot, k), at(3.3, foot, k), at(2, lo, k), at(0.6, lo, k)], L = side(-1), R = side(1)
      g.quad(L[0], L[1], L[2], L[3], cast, 0.92); g.quad(R[1], R[0], R[3], R[2], cast)
      g.quad(L[1], R[1], R[2], L[2], 0xd6cabb); g.quad(R[0], L[0], L[3], R[3], cast, 0.85)
      for (let n = 1; n < 6; n++) for (const k of [-1.04, 1.04]) { const d = 0.6 + n * 0.42; rod(o, at(d, foot, k), at(d, d < 2 ? lo : lo - (lo - foot) * (d - 2) / 1.3, k), 0.03, 0x978a79, 0.03, 4) }
    }
    // Dome from the eave to the crown on surveyed heights.
    const rs = [null, 0.86, 0.72, 0.56, 0.38, 0.19, 0]
    const ring = (t, k) => rs[k] === null ? P(t, -1, EAVE) : [a * rs[k] * Math.cos(t), Math.max(EAVE, smooth(rs[k])), b * rs[k] * Math.sin(t)]
    for (let k = 1; k < rs.length; k++) g.quad(ring(t, k - 1), ring(u, k - 1), ring(u, k), ring(t, k), roofing)
  }
  // Average the survey around each ring: the raw scan includes the panels themselves.
  function smooth(r) {
    if (!smooth.memo) smooth.memo = new Map()
    if (!smooth.memo.has(r)) smooth.memo.set(r, Array.from({ length: 24 }, (_, i) => crown((i * TAU) / 24, r)).reduce((s, v) => s + v, 0) / 24)
    return smooth.memo.get(r)
  }
  const knots = [0, 0.19, 0.38, 0.56, 0.72, 0.86, 0.972]
  const dome = (x, z) => {
    const r = Math.hypot(x / a, z / b)
    let i = 1
    while (i < knots.length - 1 && knots[i] < r) i++
    const h = (k) => (k === knots.length - 1 ? EAVE : Math.max(EAVE, smooth(knots[k])))
    return mix(h(i - 1), h(i), Math.min(1, (r - knots[i - 1]) / (knots[i] - knots[i - 1])))
  }
  // Solar rows as in the 2025 photo: three blocks, two service walks, an empty band in the middle.
  for (let k = 0; k < 28; k++) {
    const z = -25.3 + k * 1.83, span = a * Math.sqrt(Math.max(0, 0.9 ** 2 - (z / b) ** 2))
    for (const [l, r] of [[-31, -8.9], [-8, 11.1], [11.9, 31]]) {
      const middle = l === -8 ? z > -7 && z < 0.6 : z > -2.4 && z < 0.6
      if (middle) continue
      let x0 = Math.max(l, -span), x1 = Math.min(r, span)
      if (l === -8 && z < -20) x0 = Math.max(x0, 8)
      if (l === -8 && z > 22) x1 = Math.min(x1, -1.6)
      const n = Math.max(1, Math.round((x1 - x0) / 4.6))
      if (x1 - x0 < 1.5) continue
      for (let i = 0; i < n; i++) {
        const p = mix(x0, x1, i / n), q = mix(x0, x1, (i + 1) / n) - 0.06, yp = dome(p, z) + 0.34, yq = dome(q, z) + 0.34
        g.quad([p, yp + 0.12, z - 0.45], [p, yp - 0.12, z + 0.45], [q, yq - 0.12, z + 0.45], [q, yq + 0.12, z - 0.45], solar, i % 2 ? 1 : 1.12)
      }
    }
  }
  for (const x of [-8.45, 11.5]) for (let i = 0; i < 10; i++) {
    const z = -23 + i * 4.8
    box(o, x, dome(x, z + 2.4) + 0.12, z + 2.4, 0.55, 0.1, 4.8, light)
  }
  g.add(o, 'Arena shell')
  bricks.add(o, 'Arena brick')
  for (const [z, turn] of [[1, 0], [-1, Math.PI]]) {
    const label = group(o, 0, 0, z * (b + 2.12))
    label.rotation.y = turn
    lettering(label, name, 0, 10.75, 0, 8.4, 0.72, '#4a3127')
  }
  // Dark name board over the east doors, photo of April 2025.
  const board = group(o, a + 2.35, 0, 0)
  board.rotation.y = Math.PI / 2
  box(board, 0, 12.2, -0.3, 7, 2.5, 0.5, 0x35332f)
  lettering(board, 'DESERT FINANCIAL', 0, 12.65, 0, 6.4, 1, '#f4f2ee'); lettering(board, 'ARENA', 0, 11.75, 0, 5.2, 0.8, '#f4f2ee')
  finish(o)
}
