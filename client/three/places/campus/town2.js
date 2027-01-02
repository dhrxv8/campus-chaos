// More university buildings and high-rises on the edge: ISTB 10, lecture hall, power plant, towers.
import { M, faces } from './kit.js'
import { gable, solar } from './arts.js'
import { volume } from './south.js'
import { line } from './ground.js'
import { millPortal } from '../../../geo/facility-plans.js'
import { lectureFront } from '../../../geo/levels.js'
import { arches } from './arches.js'
import { elevation } from '../../../geo/navigation.js'
const wiki = 'https://commons.wikimedia.org/wiki/File:'
const each = (ids, rows, fn) => { for (const id of ids) for (const row of rows[id] || []) fn(row, id) }

// ISTB 10. Photos: orange brick with tall narrow windows and white sun panels, an upper storey that
// overhangs concrete piers, glass bays at the corners and a row of small wind turbines on the roof.
const sus = 30406522
function istb10(k, rows) {
  const brick = 0xbd7350, cast = 0xb9ad98, steel = 0xd9dcdc
  each([sus], rows, (row) => k.tower(row, (e, level) => level || e.l < 2.5 ? [{ mat: 'brick', hex: brick }] : [
    { h: 5, type: 'arcade', in: 1.6, mat: 'concrete', hex: cast, soffit: 0xa89c88, col: { every: 5, w: 0.7, d: 1.1, hex: cast }, back: { type: 'open', mat: 'brick', hex: brick, bay: 2.5, storey: 5, win: { w: 0.7, h: 3.4, sill: 0.8, in: 0.15, rows: [0.5], frame: 0x55595a } } },
    { h: 0.9, mat: 'concrete', hex: cast, bands: { at: 'top', h: 0.25, out: 0.15, hex: 0xc9bea8 } },
    { type: 'open', mat: 'brick', hex: brick, bay: 2.5, rows: 1, win: { w: 1, h: 7.2, sill: 0.3, in: 0.3, cols: 2, rows: [0.33, 0.5, 0.83], frame: 0x6a7274 } }],
  { roof: 0xe3dccd, storey: 4, parapet: { h: 0.7, w: 0.4, out: 0.1, hex: cast }, plant: { mat: 'ribbed', hex: 0xc9c6bf } }))
  for (const e of k.edges) {
    if (e.id !== sus || e.level || e.l < 12) continue
    const y0 = e.y0 + 6 * M, y1 = e.y1, z = k.bays(e, { bay: 2.5 })
    for (let i = 1; i < z.n - 1; i++) { const u = z.m + (i + 0.5) * z.b; for (const h of [0.42, 0.9]) { const y = y0 + (y1 - y0) * h; k.on(e, u + 0.42, y - 0.35, 0.45, 0.05, 0.95, 0.8, 0xf0f1ee); k.on(e, u, y + 0.2, 0.35, 1, 0.05, 0.6, steel) } }
    if (e.n[0] > 0.5 || e.n[0] < -0.5) for (let i = 0; i < 6; i++) { // turbines
      const p = k.P(e, e.l * (0.12 + i * 0.15), 0, -0.6); k.post(p[0], p[2], y1, y1 + 2.1, 0.05, 0xe8eaea, 6)
      k.box(p[0], y1 + 2.45, p[2], 0.9, 0.12, 0.9, 0xe8eaea); for (let j = 0; j < 4; j++) k.box(p[0], y1 + 2.05, p[2], 0.95, 0.07, 0.12, 0x9aa2a4, (j * Math.PI) / 4)
    }
    for (const u of [2, e.l - 2]) { // corner glass bays
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) k.glazed(e, u - 1.8 + i * 1.2, u - 0.6 + i * 1.2, y0 + (j * (y1 - y0 - 0.5)) / 2, y0 + ((j + 1) * (y1 - y0 - 0.5)) / 2, 0.34, 0xd6f0ea, i, j)
      for (let i = 0; i <= 3; i++) k.on(e, u - 1.8 + i * 1.2, (y0 + y1 - 0.5) / 2, 0.38, 0.08, y1 - y0 - 0.5, 0.12, steel); for (const h of [0, 0.5, 1]) k.on(e, u, y0 + (y1 - y0 - 0.5) * h, 0.3, 3.7, 0.12, 0.6, steel)
    }
  }
  const f = k.facing([sus], 734, 976); if (f) k.entrance(...f, { name: 'ISTB 10', wide: 5, frame: 0x6a7274, canopy: 0x8f93b4 })
}

// Education Lecture Hall. ASU's photo shows the north porch with its three arches and the low arcade to the Farmer building,
// Street View the south door; heights and outline from the laser survey. Folded concrete panels stand clear of the ground,
// flare at the foot and leave narrow dark louvres between them.
const lecture = 28822160
function lectureHall(k) {
  const H = (h) => h * M, cast = 0xd0c4b2, brick = 0xc27a50, floor = 1.1, white = 0xf1efea
  const S = volume(k, lecture, [[570.9, 1218.6], [585.35, 1218.6], [585.35, 1233.9], [570.9, 1233.9]], 0, 0.7, 7.45, () => ({ type: 'none' }), { roof: 0xe3d5bb })
  for (const e of S) {
    const f = faces(e), gap = f === 'N' ? [e.a[0] - 581.85, e.a[0] - 574.65] : f === 'S' ? [e.l / 2 - 1.35, e.l / 2 + 1.35] : [e.l / 2, e.l / 2], n = Math.round(e.l / 0.69), b = e.l / n
    k.face(e, 0, e.l, H(1.6), H(7.9), 'ribbed', 0x35363a); if (f === 'N') k.face(e, gap[0] - 0.2, gap[1] + 0.2, H(6.3), H(8.35), 'ribbed', cast, 0.24); k.face(e, 0, e.l, H(0.7), H(1.75), 'concrete', 0xb9ac99, 0.02)
    const H5 = [1.72, 1.98, 2.4, 3.3, 8.35].map(H), out = [0.5, 0.42, 0.33, 0.27, 0.27], half = [0.495, 0.485, 0.45, 0.425, 0.425]
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * b; if (u + b * 0.4 > gap[0] && u - b * 0.4 < gap[1]) continue
      const edge = (s, j, w) => k.P(e, u + s * half[j] * b, H5[j], w), ridge = (j) => k.P(e, u + 0.1 * b, H5[j], out[j])
      for (let j = 0; j < 4; j++) {
        k.quad('wall concrete', edge(-1, j, out[j] * 0.62), ridge(j), ridge(j + 1), edge(-1, j + 1, out[j + 1] * 0.62), cast, [0, H5[j] / 2, 0.2, H5[j + 1] / 2]); k.quad('wall concrete', ridge(j), edge(1, j, out[j] * 0.62), edge(1, j + 1, out[j + 1] * 0.62), ridge(j + 1), cast, [0.2, H5[j] / 2, 0.4, H5[j + 1] / 2], 0.95)
        k.quad('paint', edge(1, j, out[j] * 0.62), edge(1, j, 0), edge(1, j + 1, 0), edge(1, j + 1, out[j + 1] * 0.62), 0xb3a896); k.quad('paint', edge(-1, j, 0), edge(-1, j, out[j] * 0.62), edge(-1, j + 1, out[j + 1] * 0.62), edge(-1, j + 1, 0), 0xb3a896)
      }
      for (const [j, flip] of [[4, 0], [0, 1]]) { const p = [edge(-1, j, 0), edge(-1, j, out[j] * 0.62), ridge(j), edge(1, j, out[j] * 0.62), edge(1, j, 0)]; for (let q = 1; q < 4; q++) k.quad('paint', p[0], ...(flip ? [p[q + 1], p[q], p[q]] : [p[q], p[q + 1], p[q + 1]]), cast, undefined, flip ? 0.6 : 1) }
      k.quad('paint', edge(1, 4, -0.02), edge(-1, 4, -0.02), k.P(e, u - half[4] * b, H(7.4), -0.02), k.P(e, u + half[4] * b, H(7.4), -0.02), cast, undefined, 0.8)
    }
    if (f === 'S') {
      const c = e.l / 2; k.face(e, gap[0], gap[1], H(0.7), H(8.3), 'brick', brick, 0.1); for (const s of [-1, 1]) k.on(e, c + s * 1.35, H(4.5), 0.05, 0.02, H(7.6), 0.1, brick, 'rl')
      k.on(e, c, H(3.95), 0.72, 3.5, H(0.28), 1.45, cast, 'frltu'); for (const s of [-1, 1]) k.on(e, c + s * 1.55, H(2.45), 1.2, 0.2, H(2.8), 0.2, cast, 'fbrl')
      for (const s of [-0.62, 0.62]) k.glazed(e, c + s - 0.6, c + s + 0.6, H(floor), H(3.7), 0.12, 0x8f9aa0, s); for (const s of [-1.22, -0.62, 0, 0.62, 1.22]) k.on(e, c + s, H(2.4), 0.15, 0.06, H(2.6), 0.06, white, 'frl'); k.on(e, c, H(3.2), 0.15, 2.5, 0.06, 0.06, white, 'ftu')
    }
  }
  // Terrace: pale coping, a seat ledge and brown walls along the bow, five broad steps at its east end.
  const bow = Array.from({ length: 13 }, (_, i) => 569.3 + i * 1.05), brown = 0xb27a55
  for (const [h, off, foot] of [[1.07, 0, 0.6], [0.62, -0.9, -0.35]]) {
    for (let i = 0; i < 12; i++) { const [p, q] = [bow[i + 1], bow[i]].map((x) => [x, lectureFront(x) + off]), e = line(p, q); k.face(e, 0, e.l, H(foot), H(h), 'stucco', brown); k.quad('paint', [q[0], H(h) + 0.012, q[1] + 0.5], [p[0], H(h) + 0.012, p[1] + 0.5], [p[0], H(h) + 0.012, p[1]], [q[0], H(h) + 0.012, q[1]], 0xd9cbb8) }
    const w0 = line([569.3, 1212.9 + off], [569.3, off ? 1212.9 : 1218.5]), e1 = line([581.9, 1212.9], [581.9, lectureFront(581.9) + off]); k.face(w0, 0, w0.l, H(-0.35), H(h), 'stucco', brown); k.face(e1, 0, e1.l, H(-0.35), H(h), 'stucco', brown)
  }
  for (let i = 0; i < 5; i++) k.box(584.25, H((0.3 + (i + 1) * 0.154 - 0.3) / 2), 1209.4 + (i + 0.5) * 0.52, 4.7, H(0.3 + (i + 1) * 0.154 + 0.3), 0.52, 0xcdbda8, 0, 'btr')
  // North porch: aggregate arches round a brick wall between two glass fronts.
  const y0 = H(floor - 0.25), y1 = H(6.6), o = { pier: 0.42, r: 1.05, hex: 0xcabda9, ends: false }, [x0, x1, z0, z1] = [574.6, 581.9, 1214.55, 1218.6]
  arches(k, [x1, z0], [x0, z0], 3, y0, y1, o); arches(k, [x1, z1], [x1, z0], 1, y0, y1, { ...o, pier: 0.55, r: 1.3 }); arches(k, [x0, z0], [x0, z1], 1, y0, y1, { ...o, pier: 0.55, r: 1.3 })
  k.box((x0 + x1) / 2, y1, (z0 + z1) / 2, x1 - x0, 0.02, z1 - z0, 0xe3d5bb, 0, 't'); k.box((x0 + x1) / 2, H(5.9), (z0 + z1) / 2, x1 - x0 - 0.3, 0.02, z1 - z0 - 0.3, 0xb8ab99, 0, 'u')
  const w = line([x1 - 0.05, z1 - 0.02], [x0 + 0.05, z1 - 0.02]), at = [[0, 2.15], [4.7, w.l]], glass = H(5.5)
  k.face(w, 0, w.l, y0, H(6.4), 'brick', brick, 0.01); k.face(w, 0, w.l, glass, H(6), 'concrete', 0xb8ab99, 0.03)
  for (const [a, b] of at) {
    const u = [a, a + (b - a) * 0.24, a + (b - a) * 0.76, b]
    for (let i = 0; i < 3; i++) for (const [p, q] of [[floor, 3.45], [3.45, 5.5]]) k.glazed(w, u[i], u[i + 1], H(p), H(q), 0.04, 0x77848a, i + a)
    for (const v of u) k.on(w, v, H((floor + 5.5) / 2), 0.07, 0.06, glass - H(floor), 0.08, white, 'frl')
    for (const h of [3.45, 5.5]) k.on(w, (a + b) / 2, H(h), 0.07, b - a, 0.06, 0.08, white, 'ftu')
    for (const v of [u[1], (u[1] + u[2]) / 2, u[2]]) k.on(w, v, H(2.25), 0.09, 0.1, H(2.3), 0.08, white, 'frl'); k.on(w, (u[1] + u[2]) / 2, H(3.38), 0.09, u[2] - u[1], 0.09, 0.08, white, 'ftu')
    k.sign(w, (u[1] + u[2]) / 2, H(3.72), 0.13, 1.05, 0.13, 'Education Lecture Hall', '#f3efe6', '#3a3d42')
  }
  for (const u of [3.05, 3.6]) { const p = k.P(w, u, 0, 0.35); k.post(p[0], p[2], H(floor), H(floor + 1.9), 0.09, 0x2b2b2d, 8); k.post(p[0], p[2], H(floor + 1.9), H(floor + 1.98), 0.15, 0x2b2b2d, 8) }
  // Low arcade across to the Farmer building.
  const [a, b, n, s, low] = [581.35, 592.95, 1215, 1218.1, H(4)], oo = { pier: 0.3, r: 0.72, head: 0.28, drop: 0.25, side: 0.05, deep: 0.35, hex: 0xcabda9, steps: 4 }
  arches(k, [b, n], [a, n], 9, y0, low, oo); arches(k, [a, s], [b, s], 9, y0, low, oo)
  k.box((a + b) / 2, low, (n + s) / 2, b - a, 0.02, s - n, 0xf0ede6, 0, 't'); k.box((a + b) / 2, H(3.46), (n + s) / 2, b - a - 0.1, 0.02, s - n - 0.3, 0xb8ab99, 0, 'u'); for (const x of [a, b]) k.box(x, H(3.75), (n + s) / 2, 0.06, H(0.55), s - n, 0xc4b7a4, 0, 'rl')
}

// Combined Heat and Power. Photo: a box of folded silver metal panels, a lighter screen on top and a
// dark recessed foot.
const power = 591451205
function powerPlant(k, rows) {
  const silver = 0xe2e1de, stone = 0x8f867b
  // Photos of October 2025 and March 2017: the white metal box stands out over block walls, deepest on the west side.
  each([power], rows, (row) => k.tower(row, () => [{ type: 'none' }], { main: 6.8, tiers: [], roof: 0xd9cbb4, parapet: { h: 0.02, w: 0.1, out: 0, hex: silver } }))
  for (const e of k.edges.filter((e) => e.id === power && !e.level && e.l > 4)) {
    const lo = e.y0, y0 = lo + 5.4 * M, y1 = 11.4, west = e.n[0] < -0.9, south = e.n[1] > 0.9
    k.zone(e, lo, y0, { type: 'arcade', mat: 'block', hex: stone, in: west ? 7.5 : south ? 2 : 0.4, lintel: 0.05, col: { every: 99, w: 0.01 }, soffit: 0x8c8780, back: { type: 'open', mat: 'block', hex: stone, storey: 99, bay: 11, win: { w: 2, h: 0.5, sill: 1.6, in: 0.1, frame: 0x6d7072, tint: 0x9fb0b0 } } })
    // Each panel is creased from corner to corner, so the wall ripples.
    k.face(e, 0, e.l, y0, y1, 'panel', silver, 0); k.on(e, e.l / 2, (6.8 + y1) / 2, -0.25, e.l, y1 - 6.8, 0.3, 0xcfcac0, 'bt')
    const n = Math.round(e.l / 1.5), b = e.l / n
    for (let i = 0; i < n; i++) {
      const u = i * b, m = 0.5 + 0.35 * Math.sin(i * 1.3), P = (x, y, w) => k.P(e, u + x * b, y, w), t = y0 + (y1 - y0) * m, d = 0.05 + 0.2 * Math.abs(Math.sin(i * 0.9 + 0.4))
      k.quad('paint', P(0, y0, 0.03), P(0.6, t, d), P(0.75, y1, 0.03), P(0, y1, 0.03), silver, undefined, 1.03); k.quad('paint', P(0, y0, 0.03), P(1, y0, 0.03), P(0.6, t, d), P(0.6, t, d), silver, undefined, 0.94)
      k.quad('paint', P(1, y0, 0.03), P(1, y1, 0.03), P(0.75, y1, 0.03), P(0.6, t, d), silver, undefined, 0.88)
    }
    // Louvred screen above the walls: along the west half on Lemon Street, and round the machinery.
    if (south) { k.face(e, 0.2, e.l * 0.62, y1, y1 + 0.95, 'ribbed', 0xa9a9a7, -0.05); for (let u = 0.2; u < e.l * 0.62; u += 1.5) k.on(e, u, y1 + 0.5, -0.05, 0.07, 1, 0.07, silver, 'frlt') }
  }
  // Cooling towers and pipework inside the walls, at the measured heights.
  const roof = 8.3; k.box(1122.5, 7.55, 1291.3, 19, 1.5, 28, 0xc9bfa0)
  for (const [x, z, w, d, h, fans] of [[1118.5, 1280, 3, 4.4, 12, 1], [1124, 1280, 5.5, 4.4, 12, 2], [1123.7, 1291, 13.6, 4.2, 12.6, 5], [1123.7, 1301, 13.6, 4.2, 12.9, 5]]) {
    k.box(x, (roof + h) / 2, z, w, h - roof, d, 0xaeb1b1)
    for (let i = 0; i < fans; i++) k.post(x + ((i + 0.5) / fans - 0.5) * w, z, h, h + 0.45, 1, 0x6f7678, 12)
  }
  for (const [x, z, w, d, h] of [[1141, 1285, 3.4, 5, 9.2], [1141.5, 1293, 2.2, 6, 9.8], [1134.8, 1288, 1.4, 14, 9.6], [1146, 1298, 2, 5, 9]]) k.box(x, (roof + h) / 2, z, w, h - roof, d, 0xbdbfbd)
}

// University Towers. Photos: pinkish-tan stucco, eight floors, with rounded balcony stacks at the
// corners, small paired windows and rose-coloured stair shafts.
const ut = 65384746
function uTowers(k, rows) {
  const tan = 0xcbb8a4, rose = 0xa9776a
  each([ut], rows, (row) => k.tower(row, (e, level) => level > 13.2 || e.l < 3 ? [{ mat: 'stucco', hex: rose }] : [{ type: 'open', mat: 'stucco', hex: tan, bay: 4.6, storey: 2.9, win: { w: 1.5, h: 1.2, sill: 0.9, in: 0.12, cols: 2, frame: 0xe6e4de } }],
    { roof: 0xe2d8c8, storey: 2.9, parapet: { h: 0.5, w: 0.3, out: 0.04, hex: tan }, plant: { mat: 'stucco', hex: rose } }))
  for (const e of k.edges) if (e.id === ut && !e.level && e.l > 6) for (const u of [0.3, e.l - 0.3, ...(e.l > 25 ? [e.l * 0.36, e.l * 0.64] : [])]) {
    const n = Math.round((e.y1 - e.y0) / (2.9 * M)), h = (e.y1 - e.y0) / n
    k.face(e, Math.max(0, u - 1.3), Math.min(e.l, u + 1.3), e.y0, e.y1, 'paint', 0x4d423c, 0.03)
    for (let j = 0; j < n; j++) { const y = e.y0 + j * h, N = 8, f = (t) => [u - Math.cos((t / N) * Math.PI) * 1.4, Math.sin((t / N) * Math.PI) * 1.15 + 0.03]
      for (let t = 0; t < N; t++) { const [a, c] = f(t), [b, d] = f(t + 1), m = k.P(e, u, y + 0.14, 0.03); k.quad('paint', k.P(e, a, y - 0.1, c), k.P(e, b, y - 0.1, d), k.P(e, b, y + 0.72, d), k.P(e, a, y + 0.72, c), tan); k.quad('paint', k.P(e, b, y - 0.1, d), k.P(e, a, y - 0.1, c), [m[0], y - 0.1, m[2]], [m[0], y - 0.1, m[2]], 0xa89684); k.quad('paint', k.P(e, b, y + 0.72, d - 0.02), k.P(e, a, y + 0.72, c - 0.02), k.P(e, a, y + 0.1, c - 0.02), k.P(e, b, y + 0.1, d - 0.02), 0xb7a592) } }
  }
}

// Mill Avenue residence hall, completed in 2025. The two residential wings frame an open court.
const mash = 1327767001
function millHall(k, rows) {
  each([mash], rows, (row) => {
    const ring = row[1][0], [se, ne, nw, sw] = ring
    const copper = 0xa56d57, fin = 0x796674, straw = 0xc8af80, stone = 0xe3d4bd, frame = 0x4b4448
    const ground = Math.max(...ring.map((p) => elevation(...p))), terrace = ground + 4.8 * M, roof = 26.7 * M
    const lerp = (p, q, t) => p.map((x, i) => x + (q[i] - x) * t)
    const plan = (across, along) => lerp(lerp(nw, sw, along), lerp(ne, se, along), across)
    const rectangle = (west, east, north, south) => [plan(west, south), plan(east, south), plan(east, north), plan(west, north)]
    const storefront = { type: 'curtain', col: 1.55, rows: 1, frame, lines: [0.75] }
    const podium = k.tower(row, (e) => faces(e) === 'E' ? { type: 'none', bare: true } : {
      type: 'open', mat: 'stone', hex: stone, bay: 5.5, rows: 1,
      win: { w: 4.5, h: 3.6, sill: 0.2, in: 0.42, cols: 3, rows: [0.75], frame },
    }, { base: ground, main: terrace, tiers: [], roof: 0xb9afa4, parapet: { h: 0.22, w: 0.22, out: 0, hex: stone } })

    // The stone ribbon rises on the Myrtle Avenue side, over a lilac soffit and a recessed lobby.
    const front = podium.edges.find((e) => faces(e) === 'E')
    const south = (millPortal.south - front.a[1]) / front.t[1], north = (millPortal.north - front.a[1]) / front.t[1]
    const parts = [[0, south, 0.3], [south, north, millPortal.depth], [north, front.l, 0.3]]
    for (const [from, to, depth] of parts) {
      const edge = { ...front, a: [front.a[0] + from * front.t[0], front.a[1] + from * front.t[1]], l: to - from }
      k.zone(edge, ground, terrace, storefront, -depth)
      const steps = Math.ceil(edge.l / 0.8)
      const profile = (u) => {
        const t = (u - (south + north) / 2 + 5) / 12
        const rise = Math.abs(t) < 1 ? (1 + Math.cos(Math.PI * t)) / 2 : 0
        return [terrace + 0.27 * rise, terrace - 0.34 - 0.56 * rise]
      }
      for (let i = 0; i < steps; i++) {
        const u = from + (to - from) * i / steps, v = from + (to - from) * (i + 1) / steps
        const [topA, bottomA] = profile(u), [topB, bottomB] = profile(v)
        k.poly(front, [[u, bottomA], [v, bottomB], [v, topB], [u, topA]], 'stone', stone)
        if (topA > terrace || topB > terrace) k.slope([k.P(front, u, topA, 0), k.P(front, v, topB, 0), k.P(front, v, terrace, -0.5), k.P(front, u, terrace, -0.5)], 'paint', stone)
        k.quad('paint', k.P(front, u, bottomA, -depth), k.P(front, v, bottomB, -depth), k.P(front, v, bottomB, 0), k.P(front, u, bottomA, 0), 0xb5a1ba)
      }
    }
    for (const [u, flip] of [[south, false], [north, true]]) {
      const corners = [k.P(front, u, ground, -0.3), k.P(front, u, ground, -millPortal.depth), k.P(front, u, terrace, -millPortal.depth), k.P(front, u, terrace, -0.3)]
      k.quad('paint', ...(flip ? corners.reverse() : corners), stone)
    }

    // The lobby doors are set into the back glass, behind the curved soffit.
    const doors = { ...front, a: front.a.map((x, i) => x - millPortal.depth * front.n[i]) }
    k.entrance(doors, (south + north) / 2, { wide: 3.8, high: 2.03, frame, canopy: 0, lamps: false })

    // Approximate the roof split from the local aerial and expose the inner window walls.
    const rooms = { type: 'open', mat: 'panel', hex: copper, bay: 3.8, rows: 6,
      win: { w: 1.72, h: 1.78, sill: 0.76, in: 0.28, cols: 2, frame, reveal: 0x9b6d5e } }
    const parapet = { h: 0.65, w: 0.24, out: 0, hex: fin }
    for (const [west, east, south, side] of [[0.02, 0.29, 0.97, 'W'], [0.61, 0.98, 0.995, 'E']]) {
      const wing = volume(k, mash, rectangle(west, east, 0.006, south), terrace, 0, (roof - terrace) / M,
        () => rooms, { roof: 0xece9e0, rim: parapet, level: 1 })
      for (const e of wing.filter((e) => [side, 'N', 'S'].includes(faces(e)))) {
        const { m, n, b } = k.bays(e, rooms)
        for (let i = 0; i < n; i++) {
          const u = m + (i + 0.5) * b, phase = (i + (side === 'W' ? 1 : 0)) % 6, y = (terrace + roof) / 2
          if (phase === 4) k.face(e, u - 0.49 * b, u - 0.27 * b, terrace, roof, 'panel', straw, 0.025)
          else if (phase !== 5) k.on(e, u - 0.37 * b, y, 0.1, 0.13, roof - terrace, 0.25, fin, 'frlt')
        }
      }
    }
    const bridge = rectangle(0.29, 0.61, 0.925, 0.952)
    const storey = (roof - terrace) / rooms.rows
    for (let level = 1; level < rooms.rows; level++) {
      const floor = terrace + level * storey
      k.plate(bridge.map(([x, z]) => [x, floor, z]), 0.18, 0xb1a5a1)
      for (const e of k.sides([bridge]).filter((e) => Math.abs(e.n[1]) > 0.8)) {
        k.face(e, 0, e.l, floor + 0.08, floor + 0.62, 'perf', 0x8d7c85, -0.02)
        k.on(e, e.l / 2, floor + 0.64, -0.02, e.l, 0.05, 0.05, frame, 'frlt')
      }
    }
  })
}

// Oliv, Atmosphere and University House: student high-rises. Photos and builders' notes: red ribbed metal with
// scattered slots round Oliv's parking floors; white and grey towers with a glazed crown at Atmosphere.
const oliv = 1319179369, atmos = 1319179371, uhouse = 544817193
function highRise(k, rows) {
  const dark = 0x34373b
  const look = { [oliv]: [0xa34f45, 0xd2c4ae, 0x8a6b56], [atmos]: [0x8fa6b8, 0xe6e3dc, 0x7f8287], [uhouse]: [0xb8714c, 0xd3c3a8, 0xa5654a] }
  each([oliv, atmos, uhouse], rows, (row, id) => {
    const [foot, wall, strip] = look[id]
    k.tower(row, (e, level) => {
      if (e.l < 1.2) return [{ mat: 'panel', hex: strip }]
      const up = { type: 'open', mat: 'panel', hex: wall, bay: 3.7, storey: 3.1, margin: 0.3, win: { w: 1.9, h: 2.2, sill: 0.5, in: 0.2, cols: 2, frame: dark }, fins: { every: 11, w: 1.4, out: 0.16, hex: strip } }
      if (id === uhouse && !level) return [{ h: 4.4, type: 'curtain', col: 2, lines: [0.72], frame: dark }, { type: 'open', mat: 'brick', hex: foot, bay: 3.8, storey: 3.2, win: { w: 2, h: 1.9, sill: 0.7, in: 0.25, cols: 2, frame: dark } }]
      return level ? [up] : [{ h: 4.8, type: 'curtain', col: 2, lines: [0.72], frame: dark }, { h: 13, mat: 'ribbed', hex: foot }, up]
    }, { shafts: false, roof: 0xe9e5dc, storey: 3.1, parapet: { h: 1.2, w: 0.3, out: 0.1, hex: strip }, plant: { mat: 'ribbed', hex: 0x9da1a5 } })
  })
  for (const e of k.edges) {
    if (e.l < 6) continue
    if (e.id !== uhouse && !e.level) { let s = 7; for (let i = 0; i < e.l * 1.5; i++) { s = (s * 73 + 41) % 997; const u = 0.8 + (s / 997) * (e.l - 1.6), y = e.y0 + 3.6 + ((s * 31) % 97) / 97 * 6.4; k.on(e, u, y, 0.06, 0.24, 0.85, 0.12, dark) } } // slots in the parking floors
    if (e.id === uhouse ? e.y1 - e.y0 > 20 : !e.level) { const u = e.l / 2, y0 = e.id === uhouse ? e.y0 : e.y0 + 11.6, n = Math.round((e.y1 - y0) / (3.1 * M)); for (let j = 0; j < n; j++) { const y = y0 + (j * (e.y1 - y0)) / n; k.on(e, u, y, 0.6, 2.8, 0.12, 1.1, 0x8a8782); k.face(e, u - 1.4, u + 1.4, y, y + 0.62, 'paint', 0x6d7277, 1.15); k.face(e, u - 1.35, u + 1.35, y + 0.62, y + 1.7, 'paint', 0x3d434a, 0.17) } }
    if (e.id === atmos && !e.level) for (let u = 0.6; u < e.l; u += 1.9) k.glazed(e, u - 0.6, Math.min(e.l, u + 1.25), e.y1 - 3.6, e.y1 + 0.6, 0.18, 0xffffff, u)
  }
}

// Concrete decks on the surveyed outline. Novus Place follows a published photo: raised corner towers
// and tan pierced-metal panels hung between the columns. Apache has a steel photovoltaic canopy over beige concrete decks.
const novus = 909831582, apache = 65015456, vistaDeck = 256992837
// Apache Blvd parking. Laser returns under the trackers put the open top
// deck at 7.6 m, not at the 12.9 m panel surface. North is Lemon Street.
// ASU gives 4,320 panels on a single-axis system. Array edges and aisle
// follow the aerial. Individual panel spacing and the tilt are illustrative.
function apacheDeck(k, rows) {
  const steel = 0x959899, slab = 0xc6b8a0
  const roof = 7.58 * M
  const row = rows[apache][0]
  const b = k.tower(row, () => [{
    type: 'open', rows: 2, mat: 'concrete', hex: slab, bay: 8.1, margin: .28,
    win: { w: 7.4, h: 1.85, sill: 1, in: 1.53, bar: .03, frame: 0x676459, tint: 0x282623, reveal: 0x908671 },
  }], { main: roof, tiers: [], roof: 0xafa594, parapet: { h: .95, w: .23, hex: slab } })
  const north = k.side(apache, 0)
  k.sign(north, (800.47 - north.a[0]) / north.t[0], b.high + 2.59, .16, 10.6, .79, 'APACHE BLVD   /   P', '#fff5db', '#661933')
  // Stair head on the north-west corner and the low south parapet screen.
  for (const [x,z,w,d,h] of [[769.6,1360.84,12,2.77,15.5],[769.2,1360.71,5.1,2.62,16.78],[795.3,1427.38,40.3,.38,11.96]]) {
    k.box(x, (7.58+h)*M/2, z, w, (h-7.58)*M, d, slab)
    k.box(x, h*M, z, w+.12, .09, d+.12, 0xede4d1)
  }
  const x0 = 762.61, span = 75.55, step = span / 36
  for (const [start, end, n] of [[1362.28,1386.46,24],[1391.34,1426,36]]) {
    const dz = (end - start) / n
    for (let j = 0; j < 5; j++) {
      const z = start + .86 + (end - start - 1.72) * j / 4
      k.box(x0 + span/2, 12.38*M, z-.34, span, .15, .15, steel)
      for (let i = 0; i <= 12; i++) {
        k.box(x0 + .26 + i*(span-.52)/12, 9.95*M, z-.34, .14, 4.79*M, .14, steel)
      }
    }
    for (let i = 0; i < 36; i++) {
      const x = x0 + i * step, z = start - (x - x0) * .009
      k.box(x + step/2, 12.6*M, z + (end-start)/2, .1, .17, end-start, steel)
      const panel = (u, v) => [x+u, (13.16 - .46*u/step)*M, z+v]
      // A visible slit separates each pair of north-south trackers.
      for (const [a,c] of [[.085,step/2-.009],[step/2+.009,step-.085]]) {
        const underside = [panel(a,0),panel(c,0),panel(c,end-start),panel(a,end-start)]
        k.quad('paint', ...underside.map(([x,y,z]) => [x,y-.04,z]), 0x919ba2)
        for (let j = 0; j < n; j++) {
          const v = j * dz, w = v + dz - .012
          k.quad('paint', panel(a,v),panel(a,w),panel(c,w),panel(c,v), (i+j)%3 ? 0x324760 : 0x354967)
        }
      }
    }
  }
}

function garages(k, rows, ids) {
  const deck = { type: 'open', mat: 'concrete', hex: 0xc6b8a0, bay: 8, storey: 3.1, margin: 0.4, win: { w: 7.3, h: 1.45, sill: 1.15, in: 1.3, bar: 0.02, frame: 0x55504a, tint: 0x24221f, reveal: 0x8d8372 } }
  each(ids, rows, (row) => k.tower(row, () => [row[0] === novus ? { ...deck, hex: 0xbdb8ae } : deck], { roof: 0xbfb5a2, storey: 3.1, parapet: { h: 1, w: 0.25, hex: row[0] === novus ? 0xbdb8ae : 0xc6b8a0 }, plant: { mat: 'brick', hex: 0xb0694f } }))
  for (const e of k.edges.filter((e) => e.id === novus && !e.level && e.l > 12)) {
    const n = Math.round(e.l / 5.2), w = e.l / n, lo = e.y0 + 6.2 * M, hi = e.y1 + 0.5
    for (let i = 0; i <= n; i++) k.on(e, Math.min(e.l - 0.25, Math.max(0.25, i * w)), (e.y0 + hi) / 2 + 0.3, 0.3, 0.5, hi - e.y0 + 0.8, 0.6, 0xbdb8ae, 'frlt')
    for (let i = 0; i < n; i++) { if (i === n - 1) continue; for (let j = 0; j < 8; j++) { const u = i * w + 0.35 + (j + 0.5) * (w - 0.7) / 8; k.face(e, u - (w - 0.7) / 16 + 0.02, u + (w - 0.7) / 16 - 0.02, lo, hi, 'perf', j % 3 ? 0xb3a284 : 0xa99878, 0.42) } }
    k.on(e, e.l / 2, hi + 0.5, 0.3, e.l, 0.4, 0.6, 0xbdb8ae, 'frltu')
  }
}
// Vista del Sol garage. Photo: white and lime panels between grey mesh screens, with a dark entry.
function vistaGarage(k, rows) {
  for (const row of rows[vistaDeck]) {
    const b = k.tower(row, () => [{ type: 'none' }], { tiers: [], roof: 0xcfccc4, parapet: { h: 0.6, w: 0.3, out: 0.05, hex: 0xefeee8 } }), lo = b.high, hi = b.main, h = (hi - lo) / 4
    for (const e of b.edges) {
      if (e.l < 6) { k.zone(e, lo, hi, { mat: 'stucco', hex: 0xefeee8 }); continue }
      const n = Math.max(1, Math.round(e.l / 7)), w = e.l / n
      for (let i = 0; i < n; i++) {
        const u = i * w, p = { ...e, a: [e.a[0] + e.t[0] * u, e.a[1] + e.t[1] * u], l: w }, screen = i % 3 === 1
        k.zone(p, lo, lo + h, { type: 'open', mat: 'stucco', hex: 0xefeee8, count: 1, rows: 1, margin: 0, win: { w: (w - 0.6) / M, h: h / M - 0.8, sill: i % 4 === 2 ? 0 : 0.9, in: 1, frame: 0x55575a, tint: 0x232426 } })
        for (let j = 1; j < 4; j++) k.zone(p, lo + j * h, lo + (j + 1) * h, { type: 'open', mat: 'stucco', hex: (i + j) % 3 === 0 ? 0xefeee8 : j % 2 ? 0xb9cf7c : 0xd3deae, count: 1, rows: 1, margin: 0, win: { w: (w - 0.3) / M, h: h / M * 0.42, sill: h / M * 0.5, in: 0.9, frame: 0x6b6e70, tint: 0x2b2d2e } })
        if (screen) { k.face(e, u + 0.2, u + w - 0.2, lo + 0.4, hi + 0.5, 'perf', 0x93a49a, 0.35); for (const v of [0.2, w - 0.2]) k.on(e, u + v, (lo + hi) / 2, 0.35, 0.12, hi - lo + 1, 0.16, 0x7c8280, 'frl') }
      }
    }
  }
  // Solar rows over the top deck, left open above the ramp. Aerial of June 2025, height from the laser survey.
  for (const [x0, z0, x1, z1, n] of [[1080.4, 1587.4, 1097, 1595.3, 4], [1077, 1595.3, 1122.9, 1603.5, 4], [1077, 1603.5, 1088, 1624.5, 11], [1097.6, 1603.5, 1122.9, 1624.5, 11], [1077, 1624.5, 1122.9, 1661.5, 19]]) solar(k, x0, z0, x1, z1, 9.3, 1.95, 0xb9bcbc, n)
}

// First United Methodist: a fan-shaped sanctuary behind a fluted wall on the corner, a brick hall with deep white
// eaves along University Drive, low offices, and the older stucco hall with its gable on Forest Avenue.
const methodist = 30406557, nave = 30406571
function church(k, rows) {
  const brick = 0xa8654a, cast = 0xd6c4a6, white = 0xeae5da, stucco = 0xe3c596, roof = 0xeeebe2, frame = 0xd9cdb8, base = Math.min(...rows[methodist][0][1][0].map((p) => elevation(...p)))
  const plain = { mat: 'brick', hex: brick }, eave = { h: 0.32, w: 1.2, out: 0.75, hex: white }, win = { type: 'open', ...plain, bay: 3.6, storey: 3.4, win: { w: 1.2, h: 1.9, sill: 0.8, in: 0.2, cols: 2, frame } }
  k.block(methodist, [[671, 972.4], [682.7, 972.4], [682.7, 991.7], [667.7, 991.8], [667.7, 982.1], [671, 982.1]], 9.2, () => [win], { base, roof, parapet: { h: 0.22, w: 0.3, out: 0.05, hex: cast } })
  const hall = k.block(methodist, [[673.4, 954], [688.9, 954], [688.9, 961.2], [685.8, 961.2], [685.8, 964.8], [673.4, 964.8]], 7.3, (e) => [{ h: 4.6, ...plain }, faces(e) === 'E' ? { type: 'open', ...plain, bay: 2.4, rows: 1, win: { w: 2.1, h: 1.2, sill: 0.1, cols: 2, frame } } : plain], { base, roof, parapet: eave })
  for (const e of hall.edges) if (e.l > 5) for (const u of [0.18, e.l - 0.18]) k.on(e, u, (base + 7.3 * M) / 2, 0.06, 0.36, 7.3 * M - base, 0.14, white, 'frl')
  k.block(methodist, [[678.1, 964.7], [687.5, 964.7], [687.6, 986.9], [682.7, 986.9], [682.7, 972.4], [678.1, 972.4]], 4.1, (e) => faces(e) === 'E' ? [{ type: 'open', ...plain, bay: 3, rows: 1, win: { w: 2, h: 1.6, sill: 0.9, in: 0.15, cols: 2, frame } }] : [plain], { base, roof, parapet: eave })
  // Entry block with the name under a ribbed fascia.
  const entry = k.block(nave, [[655.4, 967.4], [661, 968.2], [664.6, 973.4], [662.3, 976.2], [655.4, 976.2]], 4.4, () => [{ mat: 'stucco', hex: stucco }], { base, roof, parapet: { h: 0.4, w: 0.4, out: 0.25, hex: stucco } }), W = entry.edges.find((e) => faces(e) === 'W')
  for (let u = 0.1; u < W.l; u += 0.24) k.on(W, u, 4.15 * M, 0.27, 0.08, 0.7 * M, 0.06, 0xc9ae84, 'frl'); k.sign(W, W.l / 2, 3.1 * M, 0.02, 5.2, 0.34, 'FIRST UNITED METHODIST CHURCH', '#5b4a3a', '#e3c596')
  // Sanctuary: flat brick sides toward the court and eight tall scoops around the corner of the streets.
  const flat = [[655.8, 965.7], [658.3, 968.7], [660.5, 968.6], [664.7, 973.5], [668.7, 971.9], [671.8, 968.7], [669.6, 963.6], [670.6, 960.6]], c = [663.6, 964.1], r = 8.4, turn = (p) => Math.atan2(p[1] - c[1], p[0] - c[0])
  const a0 = turn(flat.at(-1)), a1 = turn(flat[0]) - 2 * Math.PI, n = 8, rim = (t, d = 0) => { const a = a0 + (a1 - a0) * t, q = r - d; return [c[0] + Math.cos(a) * q, c[1] + Math.sin(a) * q] }
  const arc = Array.from({ length: 17 }, (_, i) => rim(i / 16, 0.5)), body = k.block(nave, [...flat, ...arc], 10.5, (e) => e.l < 1.8 ? [{ type: 'none' }] : [plain], { base, roof, parapet: { h: 0.05, w: 0.2, out: 0, hex: cast } }), top = 11.2 * M, foot = base + 1.1; void body
  const sheet = (p, q, y0, y1, mat, hex, u, g) => k.quad('wall ' + mat, [q[0], y0, q[1]], [p[0], y0, p[1]], [p[0], y1, p[1]], [q[0], y1, q[1]], hex, [u, 0, u + 0.14, (y1 - y0) / 3], g)
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) {
    const at = (m) => rim((i + m / 6) / n, 0.42 * Math.sin((Math.PI * m) / 6)), p = at(j), q = at(j + 1), g = [0.93, 0.97, 1, 1.01, 1.03, 1.05][j]
    sheet(q, p, foot - 0.02, top, 'concrete', cast, j / 6, g); sheet(q, p, base - 0.4, foot, 'brick', 0x94573f, j / 6, g)
    k.quad('paint', [p[0], top, p[1]], [q[0], top, q[1]], [...rim((i + (j + 1) / 6) / n, 0.7)].toSpliced(1, 0, top), [...rim((i + j / 6) / n, 0.7)].toSpliced(1, 0, top), white)
    sheet(p, q, 10.4 * M, top, 'concrete', cast, 0, 0.9)
  }
  for (let i = 0; i <= n; i++) { const p = rim(i / n, 0.02); k.post(p[0], p[1], base - 0.3, top + 0.02, 0.07, white, 6) }
  // The cross on the panel that looks at the crossing.
  const face = 4, u = [rim(face / n), rim((face + 1) / n)], m = rim((face + 0.5) / n, 0.42), t = [u[1][0] - u[0][0], u[1][1] - u[0][1]], l = Math.hypot(...t), e = { a: m, t: [-t[0] / l, -t[1] / l], n: [(m[0] - c[0]) / Math.hypot(m[0] - c[0], m[1] - c[1]), (m[1] - c[1]) / Math.hypot(m[0] - c[0], m[1] - c[1])], l: 0 }
  k.on(e, 0, base + 6.1 * M, 0.2, 0.2, 5.8 * M, 0.14, 0x51452f, 'frltu'); k.on(e, 0, base + 7.9 * M, 0.2, 1.1, 0.2, 0.14, 0x51452f, 'frltu')
  // Older hall: gabled stucco front with an arched porch between two windows.
  const old = k.block(methodist, [[656.1, 982.2], [667.7, 982.2], [667.7, 990.3], [656.1, 990.3]], 4.3, (e) => faces(e) === 'W' || faces(e) === 'E' ? [{ mat: 'stucco', hex: stucco }] : [{ type: 'open', mat: 'stucco', hex: stucco, bay: 3, rows: 1, win: { w: 1.5, h: 1.3, sill: 1, in: 0.15, cols: 2, frame } }], { base, roof, parapet: { h: 0.02, hex: stucco } })
  gable(k, 656.1, 982.2, 667.7, 990.3, 'x', 4.3 * M, 2.55 * M, { tile: 0xb9b6ad, wall: stucco, mat: 'stucco', over: 0.2, trim: stucco, parapet: true })
  const F = old.edges.find((e) => faces(e) === 'W'), o = F.l / 2
  for (const s of [-1, 1]) { k.on(F, o + s * (F.l / 2 - 0.2), base + 1.3, 0.12, 0.5, 2.9, 0.26, stucco, 'frltu'); k.on(F, o + s * 2.6, base + 1.75 * M, 0.02, 1.5, 1.15 * M, 0.06, white, 'f'); k.pane(F, o + s * 2.6, base + 1.75 * M, 0.055, 1.36, 1 * M); k.on(F, o + s * 1.12, base + 1.25 * M, 0.35, 0.34, 2.9 * M, 0.7, stucco, 'frltu') }
  for (let i = 0; i < 8; i++) { const a = -Math.PI * 0.3 + (i * Math.PI * 0.6) / 7; k.on(F, o + Math.sin(a) * 1.35, base + 2.35 * M + (Math.cos(a) - 0.6) * 1.2, 0.35, 0.42, 0.3, 0.7, stucco, 'frltub') }
  k.on(F, o, base + 1.1 * M, 0.03, 1.5, 2.2 * M, 0.08, 0x6b3f28, 'f'); for (const s of [-1, 1]) k.on(F, o + s * 0.37, base + 1.08 * M, 0.08, 0.66, 2.05 * M, 0.04, 0x875036, 'f'); k.on(F, o, base + 4.9 * M, 0.02, 0.3, 0.5 * M, 0.05, 0x3a322c, 'f')
}
export const buildings = [
  { ids: [sus], name: 'ISTB 10', match: 'photo', refs: [wiki + 'ASU_Main_-_School_of_Sustainability_-_2009-01-30.JPG'], build: istb10 },
  { ids: [lecture], name: 'Education Lecture Hall', match: 'photo', refs: [wiki + 'Education_Lecture_Hall,_Arizona_State_University,_Gammage_Parkway,_Tempe,_AZ.jpg'], build: lectureHall },
  { ids: [power], name: 'Combined Heat and Power', match: 'photo', refs: [wiki + 'ASU_Main_-_CHaP_SWC_-_03-18-2009.jpg'], build: powerPlant },
  { ids: [ut], name: 'University Towers', match: 'photo', refs: [wiki + 'University_Towers,_north_building,_Tempe,_AZ.jpg'], build: uTowers },
  { ids: [mash], name: 'Mill Avenue residence hall', match: 'approximate', refs: [
    'https://scb.com/project/hida-living-learning-community/',
    'https://news.asu.edu/20250817-sun-devil-community-fall-2025-asu-students-move-in',
    'https://news.asu.edu/20260107-university-news-asu-construction-projects-expand-learning-living-and-research-spaces',
    'https://gridworxwalls.com/blog/gridworx-rainscreen-systems-aia26-asu-herberger',
    'https://tours.asu.edu/tempe/new-residence-hall',
  ], build: millHall },
  { ids: [oliv, atmos, uhouse], name: 'Student high-rises', match: 'approximate', refs: ['https://www.pac-clad.com/case-study/oliv-apartments/'], build: highRise },
  { ids: [novus], name: 'Novus Place garage', match: 'matched', refs: ['https://cfo.asu.edu/novus-parking-structure'], build: (k, rows) => garages(k, rows, [novus]) },
  { ids: [apache], name: 'Apache garage', match: 'approximate', refs: ['https://cfo.asu.edu/solar-apache', 'https://www.asu.edu/fm/images/solarization/ps1_solar_01.jpg'], build: apacheDeck },
  { ids: [vistaDeck], name: 'Vista del Sol garage', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Parking_garages_at_Arizona_State_University_Tempe_campus'], build: vistaGarage },
  { ids: [methodist, nave], name: 'First United Methodist', match: 'photo', refs: ['https://shipoffools.com/mystery-worshipper/first-united-methodist-tempe-arizona-usa/'], build: church },
]
