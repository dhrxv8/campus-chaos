import * as T from 'three'
import { group, box, cyl, rod, mesh } from '../geometry.js'
import { finish, lettering } from '../materials.js'
import { Sheet, TAU, mix, plaster } from './kit.js'
// Grady Gammage Memorial Auditorium: fifty tapering columns whose heads open into interlocking
// circles, a pleated brick drum behind them, a glazed lobby and two long pedestrian bridges.
const clay = 0xd39a78, pale = 0xe6bb9d, rose = 0xc98a6c, bronze = 0x4a3a30
export function gammage(root, height, m, name) {
  // The hall is built of rose-buff brick, paler than the campus standard.
  const buff = m.clay.clone()
  buff.color.setRGB(1.5, 1.95, 1.85)
  m = { ...m, clay: buff }
  const X = 565.1, Z = 1343.9, R = 22.7, x2 = 579.6, z2 = 1330, r2 = 14.8, EAVE = 10.45
  const o = group(root), y0 = height(X, Z) - 0.1
  o.name = 'ASU Gammage'
  o.position.y = y0
  const inside = (x, z, cx, cz, r) => (x - cx) ** 2 + (z - cz) ** 2 < r * r
  const shell = new Sheet(plaster), curtain = new Sheet(m.clay)
  // Roofs step up from the eave, as surveyed.
  for (const [cx, cz, r, n] of [[X, Z, R, 100], [x2, z2, r2, 68]]) {
    cyl(o, cx, EAVE + 0.02, cz, r, r - 0.3, 0.4, pale, n)
    cyl(o, cx, EAVE + 0.42, cz, r - 0.12, r - 0.02, 0.42, rose, n)
    cyl(o, cx, EAVE + 0.66, cz, r - 0.5, r - 0.42, 0.1, 0xefd9c0, n)
  }
  cyl(o, X, 11.75, Z, 16.4, 17.8, 1.9, clay, 100)
  cyl(o, X, 13.6, Z, 14.4, 16.4, 1.8, clay, 100)
  cyl(o, X, 14.65, Z, 14.1, 14.4, 0.4, pale, 100)
  cyl(o, X, 14.88, Z, 13.7, 13.7, 0.06, 0xf0e2cb, 64)
  const stage = group(o, X + 10.3, 0, Z - 11.3)
  stage.rotation.y = -Math.PI / 4 + 0.05
  box(stage, 0, 7, 0, 20.4, 14, 10.6, 0xd58f6c)
  box(stage, 0, 14.1, 0, 20.7, 0.3, 10.9, pale)
  box(stage, 1.5, 14.9, -5.4, 6.3, 1.6, 5, 0xd58f6c)
  box(stage, 1.5, 15.75, -5.4, 6.5, 0.12, 5.2, pale)
  // Stepped plinth. It ends inside the eave line, which is also the collision outline.
  cyl(o, X, -0.35, Z, R - 0.12, R - 0.12, 1.1, m.concrete, 100)
  cyl(o, X, 0.1, Z, R - 0.5, R - 0.5, 0.5, rose, 100)
  cyl(o, x2, -0.55, z2, r2 - 0.12, r2 - 0.12, 1.1, m.concrete, 68)
  const base = 0.35

  function drum(cx, cz, r, wall, count, skip, lobby) {
    const at = (t, d, y) => [cx + Math.sin(t) * d, y, cz + Math.cos(t) * d]
    const step = TAU / count, half = (Math.PI * (r - 0.6)) / count, front = r - 0.72, hole = half - 0.15
    for (let i = 0; i < count; i++) {
      const t = i * step
      if (skip(cx + Math.sin(t) * r, cz + Math.cos(t) * r)) continue
      const bay = group(o, cx, 0, cz)
      bay.rotation.y = t
      // Column: square base, shaft with entasis, collar where the arches spring.
      const spring = EAVE - 1.05 - hole
      cyl(bay, 0, base + 0.12, front, 0.3, 0.33, 0.24, pale, 12)
      cyl(bay, 0, (base + 3.6) / 2 + 0.1, front, 0.2, 0.185, 3.6 - base, pale, 12)
      cyl(bay, 0, (3.6 + spring) / 2 + 0.05, front, 0.135, 0.2, spring - 3.5, pale, 12)
      // Curtain of interlocking circles between neighbours, front and back with an underside.
      const K = 8
      for (const s of [-1, 1]) for (let k = 0; k < K; k++) {
        const edge = (q) => {
          const x = mix(0.13, half + 0.01, q), h = Math.min(hole, half - x)
          return [(s * x) / front, spring + Math.sqrt(Math.max(0, hole * hole - h * h))]
        }
        const [u0, h0] = edge(k / K), [u1, h1] = edge((k + 1) / K), top = EAVE - 0.12
        for (const d of [front + 0.16, front - 0.16]) shell.quad(at(t + u0, d, h0), at(t + u1, d, h1), at(t + u1, d + 0.12, top), at(t + u0, d + 0.12, top), pale)
        // Photos show each head as nested drapes: three more curtains step back and down behind the arch.
        for (let q = 1; q < 4; q++) {
          const g = 1 - q * 0.13, d = front - 0.12 - q * 0.24, y = (h) => spring - q * 0.16 + (h - spring) * g
          const s0 = (s * mix(0.13, half + 0.01, k / K)) / front, s1 = (s * mix(0.13, half + 0.01, (k + 1) / K)) / front
          shell.quad(at(t + s0, d, y(h0)), at(t + s1, d, y(h1)), at(t + s1, d, y(h1) + 0.62), at(t + s0, d, y(h0) + 0.62), q % 2 ? 0xd9a184 : 0xe9bda0)
          shell.quad(at(t + s0, d - 0.12, y(h0)), at(t + s0, d + 0.1, y(h0)), at(t + s1, d + 0.1, y(h1)), at(t + s1, d - 0.12, y(h1)), 0xf0cdb2)
        }
        shell.quad(at(t + u0, front - 0.16, h0), at(t + u0, front + 0.16, h0), at(t + u1, front + 0.16, h1), at(t + u1, front - 0.16, h1), 0xf0cdb2)
      }
      cyl(bay, 0, spring + (EAVE - spring) / 2, front, 0.16, 0.135, EAVE - spring, pale, 8)
      // Soffit behind the curtain.
      shell.quad(at(t - step / 2, wall - 0.3, EAVE - 0.14), at(t + step / 2, wall - 0.3, EAVE - 0.14), at(t + step / 2, r - 0.4, EAVE - 0.14), at(t - step / 2, r - 0.4, EAVE - 0.14), 0xb98264)
      // Pleated brick, hanging like drapery: each bay holds three soft folds.
      const F = 12, low = lobby ? 4.35 : base
      const fold = (q) => wall - 0.22 + 0.2 * Math.cos(q * 3 * TAU)
      for (let k = 0; k < F; k++) {
        const a = t + (k / F - 0.5) * step, b = t + ((k + 1) / F - 0.5) * step
        curtain.quad(at(a, fold(k / F), low), at(b, fold((k + 1) / F), low), at(b, fold((k + 1) / F), EAVE - 0.1), at(a, fold(k / F), EAVE - 0.1))
      }
      if (!lobby) {
        if (i % 3 === 0) { box(bay, 0, base + 1.15, wall + 0.03, 1.3, 2.3, 0.16, 0x6d4636); box(bay, 0, base + 2.38, wall + 0.08, 1.6, 0.16, 0.3, pale) }
        continue
      }
      // Lobby: tall glass, doors around the front, then the grand tier balcony with its rail.
      const w = step * wall, door = Math.cos(t + Math.PI / 4) > 0.86
      box(bay, 0, (base + 3.5) / 2, wall - 0.1, w * 0.99, 3.5 - base, 0.08, i % 5 === 2 ? m.lit : m.glass)
      for (const k of [-0.5, -0.17, 0.17]) box(bay, k * w, (base + 3.5) / 2, wall, 0.06, 3.5 - base, 0.1, bronze)
      box(bay, 0, 2.05, wall, w, 0.08, 0.1, bronze)
      box(bay, 0, base + 0.08, wall, w, 0.16, 0.16, rose)
      if (door) for (const k of [-0.05, 0.05]) box(bay, k * w, base + 0.85, wall + 0.09, 0.03, 0.42, 0.04, 0xe0c48c)
      shell.quad(at(t - step / 2, wall - 0.2, 3.5), at(t + step / 2, wall - 0.2, 3.5), at(t + step / 2, wall + 1.25, 3.62), at(t - step / 2, wall + 1.25, 3.62), 0xb98264)
      // The grand tier swells into a rounded balcony between every pair of columns.
      const N = 8, bow = (q) => wall + 1.25 + 1.05 * Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)), ang = (q) => t + (q - 0.5) * step
      for (let k = 0; k < N; k++) {
        const a = ang(k / N), b = ang((k + 1) / N), p = bow(k / N), q = bow((k + 1) / N)
        shell.quad(at(a, p, 3.62), at(b, q, 3.62), at(b, q + 0.05, 4.5), at(a, p + 0.05, 4.5), 0xe0a88a)
        shell.quad(at(a, wall + 1.2, 3.62), at(b, wall + 1.2, 3.62), at(b, q, 3.62), at(a, p, 3.62), 0xb98264)
        shell.quad(at(a, wall - 0.3, 4.02), at(b, wall - 0.3, 4.02), at(b, q, 4.02), at(a, p, 4.02), rose)
        shell.quad(at(a, p - 0.08, 4.52), at(b, q - 0.08, 4.52), at(b, q + 0.09, 4.52), at(a, p + 0.09, 4.52), pale)
      }
      // Upper lobby doors in every second bay.
      if (i % 2) box(bay, 0, 5.25, wall - 0.02, 1, 2.1, 0.14, m.lit)
    }
  }
  drum(X, Z, R, 18.6, 50, (x, z) => inside(x, z, x2, z2, r2 - 0.4), true)
  // The stage end has no columns. Published photos show one plain sweep of brick from eave to a
  // scalloped plaster lip, a thin ribbon of windows under it, and stairs between two planters.
  {
    const n = 120, wall = r2 - 0.25, low = wall - 0.3, lip = 3.7, at = (t, d, y) => [x2 + Math.sin(t) * d, y, z2 + Math.cos(t) * d]
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, t = (a + b) / 2
      if (inside(x2 + Math.sin(t) * wall, z2 + Math.cos(t) * wall, X, Z, R - 0.6)) continue
      curtain.quad(at(a, wall, lip), at(b, wall, lip), at(b, wall, EAVE + 0.3), at(a, wall, EAVE + 0.3))
      curtain.quad(at(a, low, base - 0.6), at(b, low, base - 0.6), at(b, low, 3), at(a, low, 3))
      shell.quad(at(a, low - 0.12, 3), at(b, low - 0.12, 3), at(b, low - 0.12, lip), at(a, low - 0.12, lip), 0x2e3a48)
      // Two scallops to a segment.
      for (let k = 0; k < 6; k++) {
        const u = a + ((b - a) * k) / 6, v = a + ((b - a) * (k + 1)) / 6, h = (q) => lip - 0.02 - 0.34 * Math.sin(((i % 2) + q / 6) * Math.PI / 2)
        shell.quad(at(u, wall + 0.28, h(k)), at(v, wall + 0.28, h(k + 1)), at(v, wall + 0.28, lip + 0.16), at(u, wall + 0.28, lip + 0.16), 0xe3a68a)
      }
      shell.quad(at(a, wall - 0.05, lip + 0.16), at(b, wall - 0.05, lip + 0.16), at(b, wall + 0.28, lip + 0.16), at(a, wall + 0.28, lip + 0.16), pale)
    }
    const door = group(o, x2, 0, z2)
    door.rotation.y = Math.PI * 0.75
    box(door, 0, 1.5, low + 0.02, 3.6, 2.3, 0.16, 0x3a2a24)
    for (let k = -2; k <= 2; k++) box(door, k * 0.68, 1.45, low + 0.12, 0.6, 2.1, 0.05, k % 2 ? m.lit : m.glass)
// Wide steps lie on the slope that people walk up, one tread at a time.
    for (let k = 0; k < 11; k++) {
      const d = low + 0.45 + k * 0.42, q = Math.SQRT1_2, w = 5.6 + (k > 3 ? (k - 3) * 0.5 : 0)
      let top = -9
      for (const u of [-w / 2, 0, w / 2]) top = Math.max(top, height(x2 + q * d - q * u, z2 - q * d - q * u) - y0)
      box(door, 0, top - 0.17, d, w, 0.46, 0.4, k % 2 ? 0xc48f72 : 0xb98264); box(door, 0, top + 0.065, d + 0.18, w, 0.03, 0.05, 0xe0b496)
    }
    for (const k of [-1, 1]) {
      box(door, k * 4, 0.55, low + 0.9, 1.5, 1.5, 1.6, 0xdba084); box(door, k * 4, 1.32, low + 0.9, 1.64, 0.12, 1.74, pale)
      for (let j = 0; j < 5; j++) mesh(door, globe, 0x5f8a3c, k * 4 + Math.sin(j * 2.4) * 0.45, 1.6 + (j % 2) * 0.15, low + 0.9 + Math.cos(j * 2.4) * 0.45, 0.42, 0.34, 0.42)
    }
  }
  shell.add(o, 'Gammage arcade')
  curtain.add(o, 'Gammage brick drapery')

  // Pedestrian bridges on the surveyed line. Map height of the parapet at each point.
  for (const [tower, path] of [
    [[555.9, 1323.2], [[552, 1324, 6.1], [550.6, 1321.4, 6], [548.3, 1316, 5.4], [546.2, 1311.4, 4.7], [543.3, 1305, 4], [541.6, 1299, 3.2], [540.5, 1293, 2.6], [540.4, 1289.2, 2.3]]],
    [[587.6, 1354.7], [[585.8, 1358, 6.3], [588.4, 1359.4, 6.2], [594, 1361.7, 5.4], [598.6, 1363.4, 4.9], [602.6, 1365, 4.4], [607, 1366.3, 3.8], [611, 1367.3, 3.3], [619.6, 1367.8, 2.4]]],
  ]) {
    const curve = new T.CatmullRomCurve3(path.map(([x, z, y]) => new T.Vector3(x, y - y0 - 0.62, z)))
    const n = 34, pts = Array.from({ length: n + 1 }, (_, i) => curve.getPointAt(i / n))
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1], c = a.clone().lerp(b, 0.5), len = a.distanceTo(b) + 0.05
      const q = group(o, c.x, c.y, c.z)
      q.rotation.order = 'YZX'
      q.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
      q.rotation.z = Math.asin((b.y - a.y) / len)
      // Deck, curved haunches either side and pierced parapets.
      box(q, 0, 0, 0, len, 0.2, 3, rose)
      box(q, 0, -0.28, 0, len, 0.42, 1.5, clay)
      for (const k of [-1, 1]) {
        box(q, 0, 0.36, k * 1.5, len, 0.62, 0.16, m.clay)
        box(q, 0, 0.7, k * 1.5, len, 0.09, 0.3, pale)
        const wing = box(q, 0, -0.16, k * 1.82, len, 0.14, 0.75, pale)
        wing.rotation.x = k * 0.42
      }
      // Row of round lamps down the middle of the deck.
      if (i % 2 === 0 && i > 0) {
        const y = 1.72
        cyl(q, 0, 0.75, 0, 0.035, 0.05, 1.3, bronze, 6)
        const hoop = mesh(q, new T.TorusGeometry(0.4, 0.045, 6, 20), 0xa06a34, 0, y, 0)
        hoop.rotation.y = Math.PI / 2
        hoop.castShadow = false
        // Bronze tube arches spring from parapet to parapet over each lamp.
        const arc = mesh(q, new T.TorusGeometry(1.36, 0.06, 7, 20, Math.PI), 0xa06a34, 0, 0.75, 0)
        arc.rotation.y = Math.PI / 2
        mesh(q, globe, m.lit, 0, y, 0, 0.23, 0.23, 0.23).castShadow = false
      }
      const drop = c.y - 0.4 - (height(c.x, c.z) - y0)
      if (i % 6 === 4 && drop > 1.9) {
        cyl(o, c.x, c.y - drop / 2 - 0.5, c.z, 0.44, 0.27, drop + 0.6, pale, 14)
        cyl(o, c.x, height(c.x, c.z) - y0 + 0.03, c.z, 0.42, 0.42, 0.16, rose, 14)
      }
    }
    // Steps from the low end to the pavement.
    const end = pts[n], back = pts[n - 1], dx = end.x - back.x, dz = end.z - back.z, l = Math.hypot(dx, dz)
    const s = group(o, end.x, 0, end.z)
    s.rotation.y = -Math.atan2(dz, dx)
    const g0 = height(end.x + (dx / l) * 2, end.z + (dz / l) * 2) - y0, count = 10, rise = (end.y + 0.1 - g0) / count
    for (let k = 0; k < count; k++) {
      const top = end.y + 0.1 - rise * (k + 1)
      box(s, 0.18 + k * 0.32, (g0 - 0.3 + top) / 2, 0, 0.34, top - g0 + 0.3, 2.9, k % 2 ? clay : rose)
    }
    for (const k of [-1, 1]) rod(s, [0, end.y + 0.85, k * 1.4], [count * 0.32, g0 + 0.8, k * 1.4], 0.04, bronze, 0.04, 6)
    // Round stair tower tucked against the arcade at the head of the bridge.
    cyl(o, tower[0], 5, tower[1], 1.7, 1.7, 10.4, m.clay, 28)
    cyl(o, tower[0], 10.3, tower[1], 1.86, 1.76, 0.34, pale, 28)
    cyl(o, tower[0], 3.6, tower[1], 1.76, 1.76, 0.2, pale, 28)
  }
  const face = group(o, X, 0, Z)
  face.rotation.y = -Math.PI / 4
  lettering(face, name, 0, 3.9, 19.99, 6, 0.42, '#fff3e2')
  finish(o)
}
const globe = new T.SphereGeometry(1, 10, 7)
