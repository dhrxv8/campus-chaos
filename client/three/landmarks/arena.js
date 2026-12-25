import { group, box, rod } from '../geometry.js'
import { finish, lettering } from '../materials.js'
import { Sheet, TAU, extent, mix, survey } from './kit.js'
// Desert Financial Arena: glazed brick concourse on the mapped outline, a brown roofed walk that
// reaches three units further out, a flared concrete drum and the measured shallow dome.
const cast = 0xcbbca4, light = 0xdccfb8, brown = 0x6f5b4e, bronze = 0x3f3630, roofing = 0xe6dcc8, solar = 0x2b3140
export function arena(root, height, m, name) {
  const id = 28753079, roof = survey(id), { x: X, z: Z, a, b } = extent(id)
  const o = group(root, X, 0, Z)
  o.name = 'Desert Financial Arena'
  const N = 96, floor = height(X, Z), g = new Sheet()
  // Point at angle t, d units outside the mapped outline.
  const P = (t, d, y) => [(a + d) * Math.cos(t), y, (b + d) * Math.sin(t)]
  const crown = (t, r) => roof(X + a * r * Math.cos(t), Z + b * r * Math.sin(t))
  const EAVE = 14, bands = [
    [-0.7, 5.6, 0], [-0.7, 6.9, 0x2e3438], [-1.2, 7.1, cast], [0.75, 10.5, cast], [0.95, 10.7, light], [0.95, 11.8, light],
    [0.1, 11.85, brown], [-0.3, 13.2, bronze], [-0.1, 13.3, light], [-0.1, 13.85, light], [-1, EAVE, 0xbfb29e],
  ]
  for (let i = 0; i < N; i++) {
    const t = (i * TAU) / N, u = ((i + 1) * TAU) / N, v = (t + u) / 2
    bands.slice(1).forEach(([d, y, hex], k) => {
      const [d0, y0] = bands[k]
      g.quad(P(t, d0, y0), P(u, d0, y0), P(u, d, y), P(t, d, y), hex, i % 2 ? 0.965 : 1)
    })
    // Vertical precast fins give the flared drum its ribbed look.
    rod(o, P(t, -1.12, 7.1), P(t, 0.86, 10.6), 0.13, light, 0.17, 4)
    if (i % 2 === 0) rod(o, P(t, -0.62, 5.6), P(t, -0.62, 6.95), 0.07, bronze, 0.07, 4)
    // Covered walk: roof, soffit and fascia overhead only, because the ground below is open.
    const lo = 5.32, hi = 5.72
    g.quad(P(t, -0.8, hi), P(u, -0.8, hi), P(u, 2.95, hi), P(t, 2.95, hi), brown)
    g.quad(P(t, -0.3, lo), P(u, -0.3, lo), P(u, 2.95, lo), P(t, 2.95, lo), 0xb5a78f, 0.9)
    g.quad(P(t, 2.95, lo - 0.12), P(u, 2.95, lo - 0.12), P(u, 2.95, hi + 0.16), P(t, 2.95, hi + 0.16), light)
    g.quad(P(t, 2.95, hi + 0.16), P(u, 2.95, hi + 0.16), P(u, 2.75, hi + 0.16), P(t, 2.75, hi + 0.16), light)
    g.quad(P(t, 2.75, hi), P(u, 2.75, hi), P(u, 2.75, hi + 0.16), P(t, 2.75, hi + 0.16), light, 0.8)
    // Concourse bays on the collision line: brick piers, glass, doors around the four entrances.
    const p = P(v, -0.12, 0), q = group(o, p[0], 0, p[2]), w = Math.hypot(P(t, 0, 0)[0] - P(u, 0, 0)[0], P(t, 0, 0)[2] - P(u, 0, 0)[2])
    q.rotation.y = Math.atan2(Math.cos(v) / a, Math.sin(v) / b)
    const quarter = ((i + 0.5) % 24) / 24, door = Math.min(quarter, 1 - quarter) < 0.14, glazed = door || i % 6 < 3
    const y0 = Math.min(floor, height(X + p[0], Z + p[2])) - 0.3
    box(q, 0, (y0 + lo) / 2, -0.12, w + 0.06, lo - y0, 0.2, glazed ? m.glass : m.brick)
    box(q, w / 2, (y0 + lo) / 2, -0.02, 0.3, lo - y0, 0.26, m.brick)
    if (glazed) {
      for (const k of door ? [-0.02, 0.48] : [0]) box(q, k * w - w * 0.24, (floor + lo) / 2, 0, 0.05, lo - floor, 0.07, bronze)
      box(q, 0, floor + 1.45, 0, w, 0.09, 0.08, bronze)
      if (door) for (const k of [-0.09, 0.05]) box(q, k * w - 0.02, floor + 0.72, 0.05, 0.03, 0.4, 0.04, 0xc9b89a)
    }
    box(q, 0, floor + 0.07, 0.02, w + 0.04, 0.3, 0.2, glazed ? m.concrete : m.rock)
    if (i % 4 === 0) {
      const c = Math.cos(v), s = Math.sin(v), from = [(a - 0.2) * c, 4.2, (b - 0.2) * s], to = [(a + 2.8) * c, lo - 0.05, (b + 2.8) * s]
      rod(o, from, to, 0.15, light, 0.11, 6)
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
  for (const [z, turn] of [[1, 0], [-1, Math.PI]]) {
    const label = group(o, 0, 0, z * (b + 1.02))
    label.rotation.y = turn
    lettering(label, name, 0, 11.25, 0, 8.4, 0.72, '#4a3127')
  }
  finish(o)
}
