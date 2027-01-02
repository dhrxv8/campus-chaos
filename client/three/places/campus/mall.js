// Orange Mall between Hayden Library and the Memorial Union: two solar roofs on broad clad piers, a round seat island,
// a gravel bed and the cafe tables. Heights, rows and openings are from the laser survey of 2020-21 and the aerial of
// June 2025, piers and finishes from street photographs of April 2025. The plan is in geo/additions.js.
import { elevation } from '../../../geo/navigation.js'
import { mall } from '../../../geo/additions.js'
import { shades } from '../../../geo/landscape.js'
import { M, sheet, wallMats } from './kit.js'
// These two roofs and the golden porch of the Student Pavilion are modelled, so the plain shade roofs go.
for (const [x, z] of [[764.4, 1193.9], [740, 1212.3], [804.8, 1193.4]]) {
  const mid = (r, k) => (Math.min(...r.map((p) => p[k])) + Math.max(...r.map((p) => p[k]))) / 2, i = shades.findIndex(([, , r]) => Math.hypot(mid(r, 0) - x, mid(r, 1) - z) < 1.5)
  if (i >= 0) shades.splice(i, 1)
}
const steel = 0xb3a997, rail = 0xb9b1a1, trim = 0xcdc4b0, clad = 0xbcbd93, pale = 0xc4c4cb, stone = 0xbd9a78, slab = 0xcdc2b1, white = 0xf0eee8
let ready = false
// One repeat is four panels, each 1 m by 2.1 m: dark cells above, and a pale back with frames and a junction box below.
function panelSheets() {
  if (ready) return; ready = true
  sheet('cells', 4, (c) => {
    c.fillStyle = '#b9bdc2'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4; i++) { const g = c.createLinearGradient(i * 128, 0, i * 128 + 128, 512); g.addColorStop(0, '#2c4470'); g.addColorStop(1, '#1b2c4c'); c.fillStyle = g; c.fillRect(i * 128 + 4, 4, 120, 504)
      c.fillStyle = 'rgba(160,185,215,.28)'; for (let k = 1; k < 6; k++) c.fillRect(i * 128 + 4 + k * 20, 4, 1.5, 504); for (let k = 1; k < 12; k++) c.fillRect(i * 128 + 4, 4 + k * 42, 120, 1.5) }
  }, { roughness: 0.3, metalness: 0.25 })
  sheet('back', 4, (c) => {
    c.fillStyle = '#e4dfd5'; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(105,95,84,.2)'; for (let k = 1; k < 6; k++) c.fillRect(i * 128 + 6 + k * 20, 6, 3, 506); for (let k = 1; k < 10; k++) c.fillRect(i * 128, 6 + k * 50, 128, 3); c.fillStyle = '#9d968b'; c.fillRect(i * 128, 0, 6, 512); c.fillRect(i * 128, 0, 128, 6); c.fillStyle = '#847d74'; c.fillRect(i * 128 + 50, 60, 28, 20) }
  }, { roughness: 0.75 })
}
const PANEL = 0.625, PITCH = 1.4, DEEP = 1.12, HIGH = 10.64 * M, LOW = 10.47 * M, TOP = 9.65 * M
// Rows of panels tipping south, on rails, small posts and a grid of beams. The whole roof is turned 0.66 degrees.
function solarRoof(k, { x0, x1, z0, rows, beams, heavy, girders, gaps }) {
  const turn = 0.0115, Z = (x, z) => z - turn * (x - 764), mid = (x0 + x1) / 2, long = x1 - x0, z1 = z0 + (rows - 1) * PITCH + DEEP
  for (let i = 0; i < rows; i++) {
    const a = z0 + i * PITCH, b = a + DEEP, open = gaps.filter(([r]) => r === i).map(([, n, w = 1]) => [n, w]).sort((p, q) => p[0] - q[0]), n = Math.round((x1 - x0 - 0.3) / PANEL)
    let at = i % 2 ? 2 : 1
    for (const [q, w] of [...open, [n, 0]]) {
      if (q > at) {
        const p0 = x0 + at * PANEL, p1 = x0 + q * PANEL, v = [[p0, LOW, Z(p0, b)], [p1, LOW, Z(p1, b)], [p1, HIGH, Z(p1, a)], [p0, HIGH, Z(p0, a)]], uv = [at / 4, 0, q / 4, 1], under = (p) => [p[0], p[1] - 0.03, p[2]]
        k.quad('wall cells', ...v, 0xffffff, uv); k.quad('wall back', under(v[1]), under(v[0]), under(v[3]), under(v[2]), 0xeee4d4, uv)
      }
      at = Math.max(at, q + w)
    }
    for (const s of [0.28, 1.02]) k.box(mid, HIGH - 0.075 - s * 0.075, Z(mid, a + s), long, 0.07, 0.07, rail, turn, 'frblu')
  }
  // Beams from north to south, a deeper one over each line of piers, small posts up to the rails, and beams across under them.
  const beam = (x, z, across, tall, wide) => {
    for (const [y, h, w] of [[TOP - 0.02, 0.04, wide], [TOP - tall / 2, tall, 0.06], [TOP - tall, 0.04, wide]]) across ? k.box(mid, y, Z(mid, z), long - 0.5, h, w, steel, turn, h > 0.1 ? 'fb' : 'fbtu') : k.box(x, y, Z(x, (z0 + z1) / 2), w, h, z1 - z0 - 0.3, steel, turn, h > 0.1 ? 'rl' : 'rltu')
  }
  beams.forEach((x, i) => {
    beam(x, 0, 0, heavy.includes(i) ? 0.5 : 0.32, heavy.includes(i) ? 0.34 : 0.24)
    for (let j = 0; j < rows; j++) k.box(x, (TOP + HIGH - 0.12) / 2, Z(x, z0 + j * PITCH + 0.6), 0.06, HIGH - TOP - 0.16, 0.06, rail, 0, 'frbl')
  })
  for (const z of girders) beam(0, z, 1, 0.36, 0.26)
  for (const [z, y] of [[z0 - 0.04, HIGH - 0.04], [z1 + 0.04, LOW - 0.04]]) k.box(mid, y, Z(mid, z), long, 0.16, 0.06, trim, turn)
  for (const x of [x0, x1]) k.box(x, (HIGH + LOW) / 2 - 0.05, Z(x, (z0 + z1) / 2), 0.06, 0.15, z1 - z0, trim, turn)
}
// A pier: ribbed, slightly green panels with one pale strip, over a stone foot of two tones with a ledge to sit on.
function pier(k, x, z, across) {
  const g = elevation(x, z), foot = 3 * M, cap = 8.75 * M, r = (l, w) => { const [a, b] = across ? [l, w] : [w, l]; return [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]] }
  for (const e of k.sides([r(0.9, 0.17)])) {
    if (e.l < 1) { k.face(e, 0, e.l, g - 0.2, foot, 'render', 0xa5836a); continue }
    k.face(e, 0, e.l * 0.42, g - 0.2, foot, 'render', stone); k.face(e, e.l * 0.42, e.l, g - 0.2, foot, 'render', 0x9f8069)
    k.on(e, e.l * 0.86, g + 0.62, 0.01, 0.13, 0.2, 0.02, 0x2a2826, 'f')
    // The ledge: a thin slab on a recessed block, round at one end.
    const y = g + 0.29, u = e.l * 0.44, p = k.P(e, e.l * 0.86, y, 0.02); k.on(e, u, y, 0.17, e.l * 0.84, 0.05, 0.34, 0xaaa59c); k.lathe(p[0], p[2], [[0.34, y - 0.025], [0.34, y + 0.025], [0, y + 0.025]], 0xaaa59c, 18); k.on(e, u, g + 0.12, 0.1, e.l * 0.7, 0.3, 0.2, 0x8b7565, 'frl')
  }
  for (const e of k.sides([r(0.94, 0.14)])) {
    k.face(e, 0, e.l, foot, cap, 'paint', clad); const y = (foot + cap) / 2, h = cap - foot
    if (e.l > 1) { for (let i = 1; i < 10; i++) k.on(e, (e.l * i) / 10, y, 0.012, 0.022, h, 0.024, 0xa7a87f, 'frl'); k.face(e, e.l * 0.36, e.l * 0.48, foot, cap, 'paint', pale, 0.026) }
    for (const u of [0.02, e.l - 0.02]) k.on(e, u, y, 0.012, 0.04, h, 0.03, rail, 'frl'); for (const v of [foot, cap]) k.on(e, e.l / 2, v, 0.015, e.l + 0.05, 0.05, 0.04, rail, 'ftu')
  }
  const [a, b] = across ? [1.9, 0.34] : [0.34, 1.9]; k.box(x, (cap + TOP - 0.5) / 2, z, a, TOP - 0.48 - cap, b, steel)
}
function table(k, x, z, i) {
  const g = elevation(x, z), wire = 0xe4e2dc
  k.lathe(x, z, [[0.16, g], [0.16, g + 0.02], [0.03, g + 0.03], [0.03, g + 0.44], [0.3, g + 0.44], [0.3, g + 0.47], [0, g + 0.47]], white, 12)
  for (let j = 0; j < 4; j++) {
    const t = j * 1.571 + i * 0.7, s = Math.sin(t), c = Math.cos(t), at = (d) => [x + s * d, z + c * d], [a, b] = at(0.52), [p, q] = at(0.66)
    k.box(a, g + 0.27, b, 0.26, 0.025, 0.26, wire, t); k.box(p, g + 0.42, q, 0.28, 0.24, 0.025, wire, t); for (const m of [-0.11, 0.11]) k.box(a + c * m, g + 0.135, b - s * m, 0.02, 0.27, 0.22, wire, t, 'frbl')
  }
}
function build(k) {
  panelSheets(); Object.assign(k.m, wallMats())
  const line = (from, to, n) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1))
  solarRoof(k, { x0: 730.9, x1: 797.9, z0: 1186.18, rows: 11, beams: line(732.1, 795.1, 21), heavy: [0, 4, 8, 12, 16, 20], girders: [1189.4, 1194.1, 1198.8], gaps: mall.gaps })
  solarRoof(k, { x0: 731, x1: 748.1, z0: 1204.42, rows: 11, beams: line(731.5, 747.3, 6), heavy: [1, 4], girders: [1207.9, 1212.5, 1217.1], gaps: mall.gaps2 })
  for (const p of mall.piers) pier(k, ...p)
  for (const [x, z] of mall.posts) { const g = elevation(x, z); k.post(x, z, g, TOP - 0.5, 0.1, 0xc6c4bc, 12); k.box(x, g + 0.03, z, 0.42, 0.06, 0.42, steel) }
  mall.tables.forEach(([x, z], i) => table(k, x, z, i))
  { // Round island: a low platform, a planted middle behind a seat wall, and four broad stone seats on its rim.
    const [x, z, r] = mall.island, g = elevation(x, z) - 0.1, p = 1.19 * M, w = 1.62 * M
    k.lathe(x, z, [[r, g], [r, p], [3.75, p]], slab, 48); k.lathe(x, z, [[3.75, p], [3.75, w], [3.35, w], [3.35, w - 0.04]], 0xd6ccbc, 48); k.lathe(x, z, [[3.35, w - 0.04], [1.6, 1.78 * M], [0, 1.94 * M]], 0x7d6c52, 32)
    for (const [a, b, c, d] of mall.blocks) { k.box((a + c) / 2, (g + 1.66 * M) / 2, (b + d) / 2, c - a - 0.12, 1.66 * M - g, d - b - 0.12, 0xb9ac9a); k.box((a + c) / 2, 1.69 * M, (b + d) / 2, c - a, 0.06, d - b, 0xddd3c4) }
  }
  { const [x, z, r] = mall.seat, g = elevation(x, z); k.lathe(x, z, [[r - 0.06, g - 0.1], [r - 0.06, 1.44 * M], [r, 1.45 * M], [r, 1.53 * M], [0, 1.53 * M]], 0xd6ccbc, 40) }
  { // Gravel bed under the big mesquite: a concrete curb to sit on along the walk, low edges behind.
    const [a, b, c, d] = mall.bed, y = elevation((a + c) / 2, b - 0.5)
    k.box((a + c) / 2, y + 0.09, b + 0.11, c - a, 0.36, 0.22, 0xb7b0a5)
    for (const [p, q, r, s] of [[a, d, c, d], [a, b, a, d], [c, b, c, d]]) k.box((p + r) / 2, y + 0.05, (q + s) / 2, Math.max(0.16, r - p + 0.16), 0.24, Math.max(0.16, s - q + 0.16), 0xa89c8b)
    // Notice board and the yellow fire hydrant at its west end.
    const [n, m] = mall.notice, h = elevation(n, m), [f, i] = mall.hydrant, g = elevation(f, i)
    k.box(n, h + 0.05, m, 0.75, 0.1, 0.4, 0xc9c4bb); k.box(n, h + 0.72, m, 0.44, 1.24, 0.09, 0xf0eee9); k.box(n, h + 1.42, m, 0.52, 0.16, 0.12, 0xe0a13a); k.box(n, h + 0.8, m, 0.34, 0.24, 0.1, 0xd9573f, 0, 'fb')
    k.lathe(f, i, [[0.13, g], [0.13, g + 0.05], [0.08, g + 0.06], [0.08, g + 0.36], [0.1, g + 0.37], [0.1, g + 0.4], [0.06, g + 0.47], [0, g + 0.5]], 0xe2b32b, 12); for (const t of [0, 1.571]) k.box(f, g + 0.3, i, 0.27, 0.07, 0.07, 0xe2b32b, t)
  }
  for (const [x, z] of mall.lamps) { const g = elevation(x, z); k.lathe(x, z, [[0.2, g - 0.05], [0.2, g + 0.3], [0.07, g + 0.31], [0.05, g + 2.55], [0.1, g + 2.62], [0.34, g + 2.86], [0.36, g + 2.92], [0, g + 2.98]], 0x8a8a88, 14) }
  { // White sign post by the union, and the row of bins beside it.
    const [x, z] = mall.totem, g = elevation(x, z), e = { a: [x - 0.27, z + 0.09], t: [1, 0], n: [0, 1], l: 0.54 }
    k.box(x, g + 0.09, z, 0.9, 0.2, 0.5, 0xb9ad9d); k.box(x, g + 0.95, z, 0.54, 1.6, 0.16, 0xf1efe9); k.box(x - 0.29, g + 0.95, z, 0.05, 1.6, 0.18, 0x8c2f3f); k.sign(e, 0.27, g + 1.45, 0.005, 0.46, 0.2, 'MEMORIAL UNION', '#4a4346', '#f1efe9')
    const [p, q] = mall.bins, y = elevation(p, q); for (const [i, hex] of [[-1, 0x4a4c50], [0, 0x5f9b4a], [1, 0x2f7fae]]) { k.box(p + i * 0.44, y + 0.34, q, 0.42, 0.68, 0.5, hex); k.box(p + i * 0.44, y + 0.7, q, 0.44, 0.05, 0.54, 0xdedbd4); k.box(p + i * 0.44, y + 0.73, q + 0.04, 0.2, 0.02, 0.16, 0x25282b) }
  }
  // Red umbrellas over the tables on the union terrace.
  for (const [i, [x, z]] of mall.umbrellas.entries()) {
    const g = elevation(x, z); table(k, x, z, i); k.post(x, z, g, g + 1.5, 0.025, 0xd9d6cf, 6)
    k.lathe(x, z, [[0.95, g + 1.2], [0.5, g + 1.38], [0, g + 1.52]], 0xa63a3f, 8); k.lathe(x, z, [[0, g + 1.5], [0.5, g + 1.36], [0.95, g + 1.18]], 0x7d2b30, 8)
  }
}
// OSM draws the round seat as a building; it is only 0.5 m high.
export const buildings = [{ ids: [1124306329], name: 'Orange Mall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/File:Orange_Mall.jpg'], build }]
