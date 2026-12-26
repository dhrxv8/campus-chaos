// More university buildings and high-rises on the edge: ISTB 10, lecture hall, power plant, towers.
import { M } from './kit.js'
import { solar } from './arts.js'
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

// Education Lecture Hall. Photos: fluted concrete fins that flare at the foot, dark slots between
// them, plain brick panels over the doors, all on a low planted terrace.
const lecture = 28822160
function lectureHall(k, rows) {
  const cast = 0xc9bda6, brick = 0xc98a5e
  each([lecture], rows, (row) => k.tower(row, (e) => [{ mat: 'brick', hex: e.l < 9 ? brick : 0x3d3b38 }], { roof: 0xe6dfcf, parapet: { h: 0.25, w: 0.3, hex: 0xb9ad96 }, plant: { mat: 'brick', hex: brick } }))
  for (const e of k.edges) {
    if (e.id !== lecture || e.level || e.l < 9) continue
    const c = e.l / 2, n = Math.round(e.l / 0.92), b = e.l / n, door = 1.45
    k.face(e, c - door, c + door, e.y0, e.y1 + 0.05, 'brick', brick, 0.06)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * b; if (Math.abs(u - c) < door + 0.2) continue
      const w = b * 0.36, y0 = e.y0, y1 = e.y1 + 0.3, H = [y0, y0 + 0.35, y0 + 1, y1], O = [0.62, 0.5, 0.34, 0.3], W = [w * 1.2, w * 1.1, w, w]
      for (let j = 0; j < 3; j++) { const p = (s, q) => k.P(e, u + s * W[q], H[q], O[q] * (s ? 0.75 : 1)); k.quad('paint', p(-1, j), p(0, j), p(0, j + 1), p(-1, j + 1), cast, undefined, 0.93); k.quad('paint', p(0, j), p(1, j), p(1, j + 1), p(0, j + 1), cast); for (const s of [-1, 1]) { const a = k.P(e, u + s * W[j], H[j], 0), d = k.P(e, u + s * W[j + 1], H[j + 1], 0); s > 0 ? k.quad('paint', p(1, j), a, d, p(1, j + 1), cast, undefined, 0.8) : k.quad('paint', a, p(-1, j), p(-1, j + 1), d, cast, undefined, 0.8) } }
    }
    k.on(e, c, e.y0 + 1.9, 0.75, door * 2 + 0.3, 0.16, 1.5, cast)
    for (const s of [-0.65, 0.65]) k.glazed(e, c + s - 0.6, c + s + 0.6, e.y0 + 0.05, e.y0 + 1.75, 0.1, 0xffffff, s); for (const s of [-1.3, 0, 1.3]) k.on(e, c + s, e.y0 + 0.9, 0.14, 0.08, 1.75, 0.08, 0xe5e2da)
  }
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

// Mill Avenue residence hall, 2024. Photos: seven floors of copper-brown panels, upright violet-brown
// fins over most of the wall, straw-coloured panel strips, and tan brick at the foot.
const mash = 1327767001
function millHall(k, rows) {
  const copper = 0xa8765a, fin = 0x7d6a72, straw = 0xb4a27c, buff = 0xc79c69
  each([mash], rows, (row) => { const g = Math.max(...row[1][0].map((p) => elevation(...p))); k.tower(row, (e) => e.l < 3 ? [{ mat: 'panel', hex: copper }] : [
    { h: 4.6, type: 'open', mat: 'brick', hex: buff, bay: 6, storey: 4.6, win: { w: 4.6, h: 3.2, sill: 0.4, in: 0.4, cols: 3, rows: [0.75], frame: 0x3c3a3b }, bands: { at: 'top', h: 0.5, out: 0.4, hex: 0x6a6266 } },
    { type: 'open', mat: 'panel', hex: copper, bay: 4.2, storey: 3.3, win: { w: 2, h: 1.9, sill: 0.7, in: 0.25, cols: 2, rows: [0.3], frame: 0x3c3a3b } }],
  { main: g + 16.4, roof: 0xe9e4da, storey: 3.3, parapet: { h: 0.9, w: 0.2, out: 0.3, hex: fin }, plant: { mat: 'ribbed', hex: 0x8d8388 } }) })
  for (const e of k.edges) if (e.id === mash && e.l > 10) {
    const y0 = e.y0 + 4.6 * M, y1 = e.y1 + 0.5, bays = Math.round(e.l / 8)
    for (let i = 0; i < bays; i++) {
      const a = (i * e.l) / bays, w = e.l / bays
      if (i % 3 === 2) { for (const s of [0.12, 0.88]) k.face(e, a + w * s - 0.5, a + w * s + 0.5, y0, e.y1, 'panel', straw, 0.12); continue }
      for (let u = a + 0.4; u < a + w - 0.1; u += 0.95) k.on(e, u, (y0 + y1) / 2, 0.45, 0.16, y1 - y0, 0.34, fin); for (const t of [0.02, 0.34, 0.67, 0.99]) k.on(e, a + w / 2, y0 + (y1 - y0) * t, 0.3, w - 0.5, 0.1, 0.3, fin)
    }
  }
}

// Oliv, Atmosphere and Canopy: student high-rises. Photos and builders' notes: red ribbed metal with
// scattered slots round Oliv's parking floors; white and grey towers with a glazed crown at Atmosphere.
const oliv = 1319179369, atmos = 1319179371, canopy = 1319179367, uhouse = 544817193
function highRise(k, rows) {
  const dark = 0x34373b
  const look = { [oliv]: [0xa34f45, 0xd2c4ae, 0x8a6b56], [atmos]: [0x8fa6b8, 0xe6e3dc, 0x7f8287], [canopy]: [0xb9a184, 0xd9d5cc, 0x5d6166], [uhouse]: [0xb8714c, 0xd3c3a8, 0xa5654a] }
  each([oliv, atmos, canopy, uhouse], rows, (row, id) => {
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
// and tan pierced-metal panels hung between the columns. Apache still has no usable photo.
const novus = 909831582, apache = 65015456, vistaDeck = 256992837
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

// First United Methodist. Photo from University Drive: a fluted wall of tall pale panels with a dark
// red cross on it, red-brown brick beside it with tall narrow glass, and low plain wings behind.
const methodist = 30406557
function church(k, rows) {
  const brick = 0xa8583f, cast = 0xe3d6bd, row = rows[methodist][0], b = k.tower(row, (e) => e.l < 2.4 || e.mid[1] < 966 ? [{ type: 'none' }] : [{ type: 'open', mat: 'brick', hex: brick, bay: 3.6, storey: 3.4, win: { w: 1.2, h: 1.9, sill: 0.8, in: 0.2, cols: 2, frame: 0xd9cdb8 }, bands: { at: 'top', h: 0.3, out: 0.2, hex: cast } }], { roof: 0xe9e3d6, storey: 3.4, parapet: { h: 0.25, w: 0.3, out: 0.3, hex: cast } })
  const lo = b.high, wing = b.main
  const hall = k.tower([methodist, [[[673.4, 954.2], [688.9, 954], [688.9, 972], [673.4, 972]]], 0, ''], () => [{ type: 'none' }], { base: lo, main: 7.6, tiers: [], roof: 0xe9e3d6, parapet: { h: 0.2, w: 0.3, out: 0.02, hex: cast } }), hi = 7.6
  for (const e of b.edges) if (e.l < 2.4) k.zone(e, lo, wing, { mat: 'brick', hex: brick })
  for (const e of hall.edges) {
    if (e.n[1] > -0.9) { k.zone(e, lo, hi, { mat: 'brick', hex: brick }); if (Math.abs(e.n[0]) > 0.9) for (let u = 1.6; u < e.l - 0.5; u += 2.3) { k.on(e, u, (lo + hi) / 2, 0.03, 0.62, hi - lo - 0.5, 0.05, 0xd9cdb8, 'f'); k.glazed(e, u - 0.24, u + 0.24, lo + 0.35, hi - 0.35, 0.06, 0x6c7a82, u | 0, 1) } continue }
    // Eleven shallow scoops bowing toward the street, a little taller than the hall.
    const n = 11, w = (e.l + 0.6) / n, bow = (u) => 0.25 + 1.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, u / (e.l + 0.6)))), top = hi + 0.9
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
      const U = (q) => i * w + q * w / 4, D = (q) => bow(U(q)) - 0.22 * Math.sin(Math.PI * q / 4), p = (q, y) => k.P(e, U(q) - 0.3, y, D(q)), g = [1, 0.95, 0.98, 1.03][j]
      k.quad('wall concrete', p(j, lo - 0.2), p(j + 1, lo - 0.2), p(j + 1, top), p(j, top), cast, [0, 0, 0.2, 2], g); k.quad('paint', p(j, top), p(j + 1, top), k.P(e, U(j + 1) - 0.3, top, -0.1), k.P(e, U(j) - 0.3, top, -0.1), cast)
    }
    for (const u of [-0.3, e.l + 0.3]) k.on(e, u, (lo + top) / 2, 0.05, 0.12, top - lo, 0.42, cast, 'frl')
    const c = e.l * 0.62, d = bow(c) + 0.12; k.on(e, c, lo + 3.5, d, 0.2, 2.9, 0.16, 0x7d2a2a, 'frltu'); k.on(e, c, lo + 4, d, 1.5, 0.2, 0.16, 0x7d2a2a, 'frltu')
  }
}
export const buildings = [
  { ids: [sus], name: 'ISTB 10', match: 'photo', refs: [wiki + 'ASU_Main_-_School_of_Sustainability_-_2009-01-30.JPG'], build: istb10 },
  { ids: [lecture], name: 'Education Lecture Hall', match: 'photo', refs: [wiki + 'Education_Lecture_Hall,_Arizona_State_University,_Gammage_Parkway,_Tempe,_AZ.jpg'], build: lectureHall },
  { ids: [power], name: 'Combined Heat and Power', match: 'photo', refs: [wiki + 'ASU_Main_-_CHaP_SWC_-_03-18-2009.jpg'], build: powerPlant },
  { ids: [ut], name: 'University Towers', match: 'photo', refs: [wiki + 'University_Towers,_north_building,_Tempe,_AZ.jpg'], build: uTowers },
  { ids: [mash], name: 'Mill Avenue residence hall', match: 'approximate', refs: ['https://disrupt.asu.edu/2024-25/creativity-and-connection', 'https://cfo.asu.edu/mill-ave-housing'], build: millHall },
  { ids: [oliv, atmos, canopy, uhouse], name: 'Student high-rises', match: 'approximate', refs: ['https://www.pac-clad.com/case-study/oliv-apartments/'], build: highRise },
  { ids: [novus], name: 'Novus Place garage', match: 'matched', refs: ['https://cfo.asu.edu/novus-parking-structure'], build: (k, rows) => garages(k, rows, [novus]) },
  { ids: [apache], name: 'Apache garage', match: 'approximate', refs: [], build: (k, rows) => garages(k, rows, [apache]) },
  { ids: [vistaDeck], name: 'Vista del Sol garage', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Parking_garages_at_Arizona_State_University_Tempe_campus'], build: vistaGarage },
  { ids: [methodist], name: 'First United Methodist', match: 'approximate', refs: ['https://shipoffools.com/mystery-worshipper/first-united-methodist-tempe-arizona-usa/'], build: church },
]
