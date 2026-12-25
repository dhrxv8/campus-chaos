import * as T from 'three'
import { geo } from '../geo/tempe.js'
import { relief } from '../geo/massing.js'
import { contains } from '../geo/navigation.js'
import { group, box, cyl, rod, mesh, gold, maroon } from './geometry.js'
import { finish, lettering } from './materials.js'
// Shapes that a stepped extrusion cannot describe. Plan positions and heights follow the
// USGS lidar survey and the OSM outline. Everything is in game units inside the campus root.
const clay = 0xd39a78, pale = 0xe2b594, brick = 0xb8674a, cast = 0xb9ab98, bronze = 0x3a3431
const building = (id) => geo.buildings.find((b) => b[0] === id)
const TAU = Math.PI * 2
function surface(root, pos, color, name) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  g.computeVertexNormals()
  const m = mesh(root, g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.86 }), 0, 0, 0)
  m.name = name
  return m
}
const tint = new T.Color()
function quad(pos, color, a, b, c, d, hex, shade = 1) {
  pos.push(...a, ...b, ...c, ...a, ...c, ...d)
  tint.setHex(hex).multiplyScalar(shade)
  for (let i = 0; i < 6; i++) color.push(tint.r, tint.g, tint.b)
}
function field(id) {
  const [u0, v0, step, nx, z, turn] = relief[id], ny = z.length / nx, c = Math.cos(turn), s = Math.sin(turn)
  const at = (i, j) => z[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))] / 10
  const plan = (i, j) => { const u = u0 + i * step, v = v0 + j * step; return [u * c - v * s, u * s + v * c] }
  const height = (x, y) => at(Math.round((x * c + y * s - u0) / step), Math.round((y * c - x * s - v0) / step))
  return { step, nx, ny, at, height, plan }
}

// Grady Gammage Memorial Auditorium: main drum, stage drum, scalloped arcade, two ramps.
function gammage(root, height, m) {
  const o = group(root)
  o.name = 'ASU Gammage'
  const X = 565.1, Z = 1343.9, R = 22.7, x2 = 579.6, z2 = 1330, r2 = 14.8
  const y0 = height(X, Z) - 0.1
  o.position.y = y0
  const EAVE = 10.55
  const inside = (x, z, cx, cz, r) => (x - cx) ** 2 + (z - cz) ** 2 < r * r
  cyl(o, X, 5.1, Z, 18.6, 18.6, 10.2, clay, 96)
  cyl(o, x2, 5.1, z2, 13.1, 13.1, 10.2, brick, 72)
  cyl(o, X, EAVE - 0.12, Z, R, R - 0.25, 0.42, pale, 128)
  cyl(o, x2, EAVE - 0.12, z2, r2, r2 - 0.2, 0.42, pale, 96)
  // The auditorium roof steps in from the eave, then the stage house crosses both drums.
  cyl(o, X, 11.6, Z, 16.5, 17.7, 2.1, pale, 96)
  cyl(o, X, 13.4, Z, 15.2, 16.5, 1.7, clay, 96)
  cyl(o, X, 14.4, Z, 13.4, 15.2, 0.55, pale, 96)
  const stage = group(o, X + 10.3, 0, Z - 11.3)
  stage.rotation.y = -Math.PI / 4 + 0.05
  box(stage, 0, 7, 0, 20.4, 14, 10.6, clay)
  box(stage, 0, 14.05, 0, 20.7, 0.22, 10.9, pale)
  box(stage, 1.5, 14.9, -5.4, 6.3, 1.6, 5, brick)
  const bays = 50
  function arcade(cx, cz, r, wall, count, skip) {
    for (let i = 0; i < count; i++) {
      const a = (i * TAU) / count, dx = Math.sin(a), dz = Math.cos(a)
      if (skip(cx + dx * r, cz + dz * r)) continue
      const bay = group(o, cx, 0, cz)
      bay.rotation.y = a
      const w = (TAU * r) / count, front = r - 0.75
      cyl(bay, 0, 4.4, front, 0.16, 0.24, 8.8, pale, 10)
      // Hanging curtain: two quarter arcs meeting at the column head.
      const scallop = new T.Shape()
      scallop.moveTo(-w / 2, 0); scallop.lineTo(w / 2, 0); scallop.lineTo(w / 2, -0.65)
      scallop.quadraticCurveTo(w * 0.46, -0.72, w * 0.4, -0.8)
      scallop.quadraticCurveTo(w * 0.1, -1.15, 0, -2.25)
      scallop.quadraticCurveTo(-w * 0.1, -1.15, -w * 0.4, -0.8)
      scallop.quadraticCurveTo(-w * 0.46, -0.72, -w / 2, -0.65)
      const cloth = mesh(bay, new T.ShapeGeometry(scallop, 5), pale, 0, EAVE - 0.3, front + 0.18)
      cloth.material = drape
      const wide = ((TAU * wall) / count) * 0.985
      // Ground floor glazing, balcony band, open gallery in shadow above.
      box(bay, 0, 1.85, wall + 0.05, wide, 3.1, 0.12, i % 5 === 2 ? m.lit : m.glass)
      for (const k of [-0.25, 0, 0.25]) box(bay, k * wide, 1.85, wall + 0.14, 0.05, 3.1, 0.06, pale)
      box(bay, 0, 3.8, wall + 0.55, wide * 1.06, 0.85, 1.15, clay)
      box(bay, 0, 4.27, wall + 1.1, wide * 1.09, 0.1, 0.12, pale)
      box(bay, 0, 6.4, wall + 0.05, wide, 3.7, 0.1, 0x54342a)
      box(bay, 0, 9.1, wall + 0.05, wide, 1.6, 0.14, brick)
    }
  }
  const drape = new T.MeshStandardMaterial({ color: pale, side: T.DoubleSide, roughness: 0.85 })
  arcade(X, Z, R, 18.6, bays, (x, z) => inside(x, z, x2, z2, r2 - 0.4))
  // The stage drum is mostly closed brick with the same scalloped edge.
  for (let i = 0; i < 34; i++) {
    const a = (i * TAU) / 34
    if (inside(x2 + Math.sin(a) * r2, z2 + Math.cos(a) * r2, X, Z, R)) continue
    const bay = group(o, x2, 0, z2)
    bay.rotation.y = a
    cyl(bay, 0, 5, 13.55, 0.17, 0.24, 9.9, pale, 10)
    box(bay, 1.3, 9.4, 13.5, 2.5, 1.3, 0.3, pale)
    box(bay, 1.3, 1.6, 13.2, 1.5, 2.3, 0.14, m.glass)
  }
  // Two pedestrian bridges, about sixty metres each, falling from the grand tier to the lawn.
  for (const path of [
    [[550.4, 1328.6], [548.2, 1312.4], [543.7, 1301.2], [540.6, 1288.8]],
    [[582.4, 1356.9], [596.8, 1363.4], [607.4, 1366.6], [619.9, 1367.9]],
  ]) {
    const curve = new T.CatmullRomCurve3(path.map(([x, z]) => new T.Vector3(x, 0, z)))
    const at = (t) => { const p = curve.getPointAt(t); p.y = Math.max(height(p.x, p.z) - y0 + 0.12, 4.05 * (1 - t) ** 1.1 + 0.12); return p }
    for (let i = 0; i < 30; i++) {
      const a = at(i / 30), b = at((i + 1) / 30), c = a.clone().lerp(b, 0.5), len = a.distanceTo(b) + 0.06
      const q = group(o, c.x, c.y, c.z)
      q.rotation.order = 'YZX'
      q.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x)
      q.rotation.z = Math.asin((b.y - a.y) / len)
      box(q, 0, 0, 0, len, 0.24, 2.5, clay)
      for (const k of [-1, 1]) box(q, 0, 0.42, k * 1.2, len, 0.62, 0.14, pale)
      const drop = c.y - (height(c.x, c.z) - y0)
      if (i % 6 === 3 && drop > 0.8) box(o, c.x, c.y - drop / 2, c.z, 0.5, drop, 0.5, clay)
      // Ring lamps along the parapets.
      if (i % 3 === 1) for (const k of [-1, 1]) {
        const lamp = mesh(q, new T.TorusGeometry(0.42, 0.035, 5, 20), bronze, 0, 1.2, k * 1.2)
        lamp.castShadow = false
        mesh(q, new T.SphereGeometry(0.12, 8, 6), m.lit, 0, 1.2, k * 1.2)
      }
    }
    const end = at(0)
    cyl(o, end.x, 4.9, end.z, 1.7, 1.7, 9.8, clay, 28)
  }
  const face = group(o, X, 0, Z)
  face.rotation.y = -Math.PI / 4
  lettering(face, 'ASU GAMMAGE', 0, 3.85, 19.95, 6.2, 0.55, '#fff3e2', '#a9684c')
  finish(o)
}

// Tempe Municipal Building: a 45 degree inverted glass pyramid over a small base.
function cityHall(root, height, m) {
  const [, [ring]] = building(182798022)
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1])
  const X = (Math.min(...xs) + Math.max(...xs)) / 2, Z = (Math.min(...zs) + Math.max(...zs)) / 2
  const half = (Math.max(...xs) - Math.min(...xs)) / 2 / Math.SQRT2, H = 7.85
  const o = group(root, X, height(X, Z), Z)
  o.name = 'Tempe City Hall'
  o.rotation.y = Math.PI / 4
  const foot = half - H + 0.4
  const pos = [], uv = []
  for (let k = 0; k < 4; k++) {
    const c = Math.cos((k * Math.PI) / 2), s = Math.sin((k * Math.PI) / 2)
    const P = (u, y, r) => [u * c + r * s, y, -u * s + r * c]
    const a = P(-foot, 0, foot), b = P(foot, 0, foot), d = P(half, H, half), e = P(-half, H, half)
    pos.push(...a, ...b, ...d, ...a, ...d, ...e)
    const f = foot / half
    uv.push(0.5 - f / 2, 0, 0.5 + f / 2, 0, 1, 1, 0.5 - f / 2, 0, 1, 1, 0, 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  mesh(o, g, new T.MeshStandardMaterial({ color: 0x4d5a5c, metalness: 0.55, roughness: 0.17, side: T.DoubleSide }), 0, 0, 0)
  // Steel frame on the sloping faces, three office floors and a flat overhanging roof.
  for (let k = 0; k < 4; k++) {
    const side = group(o)
    side.rotation.y = (k * Math.PI) / 2
    for (let i = 0; i <= 12; i++) {
      const u = (i / 12) * 2 - 1
      rod(side, [u * foot, 0.02, foot + 0.05], [u * half, H, half + 0.05], 0.055, bronze, 0.055, 5)
    }
    for (const y of [0.05, 2.55, 5.1, 7.6]) {
      const r = foot + ((half - foot) * y) / H
      box(side, 0, y, r + 0.05, 2 * r, 0.22, 0.16, bronze)
    }
  }
  box(o, 0, H + 0.12, 0, 2 * half + 0.5, 0.42, 2 * half + 0.5, 0x5b524a)
  box(o, 0, H + 0.36, 0, 2 * half - 0.4, 0.1, 2 * half - 0.4, 0xc9c1b4)
  box(o, 0, 0.9, 0, 2 * foot + 0.3, 1.8, 2 * foot + 0.3, m.concrete)
  // Free-standing concrete stair tower on the south-east side.
  box(o, 0, H / 2 + 0.7, half + 1.9, 3.1, H + 1.4, 2.6, m.concrete)
  lettering(o, 'TEMPE CITY HALL', 0, 1.45, foot + 0.3, 4.2, 0.42)
  finish(o)
}

// Desert Financial Arena: brick concourse, flared concrete bowl, measured low dome.
function arena(root, height, m) {
  const id = 28753079, f = field(id), [, [ring]] = building(id)
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1])
  const X = (Math.min(...xs) + Math.max(...xs)) / 2, Z = (Math.min(...zs) + Math.max(...zs)) / 2
  const a = (Math.max(...xs) - Math.min(...xs)) / 2, b = (Math.max(...zs) - Math.min(...zs)) / 2
  const y0 = height(X, Z) - 0.3, o = group(root)
  o.name = 'Desert Financial Arena'
  const N = 96, pos = [], color = []
  const eave = f.height(X + a * 0.86, Z) + 0.1
  const bands = [[0.985, y0], [0.985, y0 + 2], [1, y0 + 2], [1, y0 + 2.5], [0.84, y0 + 2.5], [0.86, eave - 3.1], [0.945, eave - 1.25], [0.945, eave], [0.915, eave + 0.05]]
  const cols = [brick, cast, cast, 0x8f8579, 0x4c4644, cast, bronze, 0x8d867c]
  const P = (t, r, y) => [X + a * r * Math.cos(t), y, Z + b * r * Math.sin(t)]
  for (let i = 0; i < N; i++) {
    const t = (i * TAU) / N, u = ((i + 1) * TAU) / N
    bands.slice(1).forEach(([r, y], k) => {
      const [r0, h0] = bands[k]
      quad(pos, color, P(t, r0, h0), P(u, r0, h0), P(u, r, y), P(t, r, y), cols[k], k === 0 && i % 4 < 2 ? 0.5 : i % 2 ? 0.94 : 1)
    })
    // Inclined concrete ribs that carry the bowl.
    if (i % 3 === 0) rod(o, P(t, 0.975, y0 + 2.4), P(t, 0.95, eave - 1.2), 0.22, cast, 0.3, 5)
    // Rings from the eave to the crown, with heights read from the survey.
    const rs = [0.915, 0.8, 0.65, 0.5, 0.34, 0.17, 0]
    const h = (t, r) => { const p = P(t, r, 0); return Math.max(eave, f.height(p[0], p[2])) }
    rs.slice(1).forEach((r, k) => {
      const q = rs[k]
      quad(pos, color, P(t, q, k ? h(t, q) : eave + 0.05), P(u, q, k ? h(u, q) : eave + 0.05), P(u, r, h(u, r)), P(t, r, h(t, r)), 0xe4e0d7)
    })
  }
  surface(o, pos, color, 'Arena bowl')
  const label = group(o, X, 0, Z + b * 0.95)
  lettering(label, 'DESERT FINANCIAL ARENA', 0, eave - 0.62, 0.35, 8, 0.7, '#ffffff', '#3a3431')
  finish(o)
}

// Mountain America Stadium: the surveyed bowl itself, sampled every two metres.
function stadium(root, height, m) {
  const id = 15635252, f = field(id), [, [outer, ...holes]] = building(id)
  const o = group(root)
  o.name = 'Mountain America Stadium'
  const pos = [], color = [], all = [outer, ...holes]
  const on = (x, y) => contains(x, y, all)
  const v = (i, j) => { const [x, y] = f.plan(i, j); return [x, f.at(i, j), y] }
  for (let j = 0; j < f.ny - 1; j++) for (let i = 0; i < f.nx - 1; i++) {
    const [x, y] = f.plan(i + 0.5, j + 0.5)
    if (!on(x, y)) continue
    const q = [v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j)], hs = q.map((p) => p[1])
    const gx = (hs[2] + hs[3] - hs[0] - hs[1]) / 2 / f.step, gy = (hs[1] + hs[2] - hs[0] - hs[3]) / 2 / f.step
    const slope = Math.hypot(gx, gy), mean = (hs[0] + hs[1] + hs[2] + hs[3]) / 4
    const above = mean - height(x, y)
    let hex = 0xcfc7ba, shade = 1
    if (slope > 1.25) hex = 0xa8947f
    else if (slope > 0.2 && above > 0.25) {
      // Seating: gold blocks near the aisles, maroon elsewhere.
      hex = Math.floor(mean / 1.9) % 5 === 2 ? 0xd9a441 : 0x8a2742
      shade = Math.floor(mean / 0.45) % 2 ? 0.9 : 1.06
    } else if (above < 0.25) continue
    quad(pos, color, ...q, hex, shade)
  }
  // Enclosing wall from the concourse to the measured rim. The rim takes the highest
  // sample just inside the outline, so parapets survive the two metre grid.
  const rim = (x, y) => {
    let h = f.height(x, y)
    for (let i = 0; i < 8; i++) {
      const u = x + 1.5 * Math.cos(i * 0.7854), w = y + 1.5 * Math.sin(i * 0.7854)
      if (on(u, w)) h = Math.max(h, f.height(u, w))
    }
    return Math.max(height(x, y) + 0.3, h)
  }
  for (let i = 0; i < outer.length; i++) {
    const a = outer[i], b = outer[(i + 1) % outer.length], l = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.max(1, Math.round(l / 2.4))
    for (let k = 0; k < n; k++) {
      const p = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], A = p(k / n), B = p((k + 1) / n)
      const ha = rim(...A), hb = rim(...B)
      const la = height(...A) - 0.3, lb = height(...B) - 0.3
      const levels = Math.max(1, Math.round((Math.max(ha, hb) - Math.min(la, lb)) / 2.6))
      for (let s = 0; s < levels; s++) {
        const y = (lo, hi, t) => lo + (hi - lo) * t
        const s0 = s / levels, mid = (s + 0.36) / levels, s1 = (s + 1) / levels
        quad(pos, color, [A[0], y(la, ha, s0), A[1]], [B[0], y(lb, hb, s0), B[1]], [B[0], y(lb, hb, mid), B[1]], [A[0], y(la, ha, mid), A[1]], 0xb98e72)
        quad(pos, color, [A[0], y(la, ha, mid), A[1]], [B[0], y(lb, hb, mid), B[1]], [B[0], y(lb, hb, s1), B[1]], [A[0], y(la, ha, s1), A[1]], levels > 1 && k % 3 ? 0x4a403c : 0xb98e72)
      }
    }
  }
  surface(o, pos, color, 'Stadium bowl')
  // Field: 120 by 53 1/3 yards, turned to the long axis of the bowl.
  const cx = 879.9, cz = 638.4, W = 48.8 / 1.6, L = 109.7 / 1.6, turn = -0.232
  let top = -Infinity
  for (const u of [-0.5, 0, 0.5]) for (const w of [-0.5, 0, 0.5]) {
    const x = cx + u * W * Math.cos(turn) + w * L * Math.sin(turn), z = cz - u * W * Math.sin(turn) + w * L * Math.cos(turn)
    top = Math.max(top, height(x, z))
  }
  const turf = group(o, cx, top + 0.03, cz)
  turf.rotation.y = turn
  for (let i = 0; i < 12; i++) box(turf, 0, 0, ((i + 0.5) / 12 - 0.5) * L, W, 0.05, L / 12, i === 0 || i === 11 ? maroon : i % 2 ? 0x3f7f3d : 0x4a8d45)
  for (let i = 1; i < 12; i++) box(turf, 0, 0.035, (i / 12 - 0.5) * L, W, 0.02, 0.09, 0xf3f0e4)
  for (const k of [-1, 1]) {
    box(turf, (k * W) / 2, 0.035, 0, 0.12, 0.02, L, 0xf3f0e4)
    const z = (k * L) / 2
    cyl(turf, 0, 1, z + k * 0.6, 0.07, 0.07, 2, gold)
    box(turf, 0, 1.95, z, 3.5, 0.08, 0.08, gold)
    for (const x of [-1, 1]) cyl(turf, x * 1.75, 3.8, z, 0.035, 0.035, 3.7, gold)
  }
  const sign = group(o, 884.5, 0, 702.3)
  lettering(sign, 'MOUNTAIN AMERICA STADIUM', 0, height(884, 706) + 5.2, 2.2, 13, 1.1, '#ffd36b', '#5b1a2e')
  finish(o)
}
export function landmarks(root, height, m) {
  gammage(root, height, m)
  cityHall(root, height, m)
  arena(root, height, m)
  stadium(root, height, m)
}
