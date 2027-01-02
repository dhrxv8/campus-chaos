// Memorial Union, Coor, languages, design and arts, University Club, Fulton Center, garages.
import { Group } from 'three'
import { elevation } from '../../../geo/navigation.js'
import { fultonWalls, unionCourt, plazaBasins, mall } from '../../../geo/additions.js'
import { find, nameOf, place, clear } from '../halls-kit.js'
import { Campus, M, faces, sheet, speck, wallMats } from './kit.js'
import { stauffer as staufferPlan, gatewayArcade } from '../../../geo/facility-plans.js'
import { nelson } from './nelson.js'
import { letters } from './letters.js'
import { builtGround, line } from './ground.js'
import { along, pierce, volume } from './south.js'
const ground = (ring) => Math.max(...ring.map((p) => elevation(...p)))
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
// One volume of a building whose surveyed roof cells are too coarse. top is metres above base.
const part = (k, id, ring, base, top, zones, o = {}) => k.tower([id, [ring], 0, ''], zones, { base, main: base + top * M, tiers: [], ...o })
const door = (k, ids, id, o = {}) => { const s = place(id), f = s && k.facing(ids, s.x, s.y); return f && k.entrance(...f, { name: nameOf(id), ...o }) }
// Pitched roof over a plan rectangle, ridge along x or z, with masonry gables. Heights in units.
export function gable(k, x0, z0, x1, z1, axis, y, rise, { tile, wall, mat = 'brick', over = 0.3, trim, parapet }) {
  const alongX = axis === 'x', c = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, h = (alongX ? z1 - z0 : x1 - x0) / 2, l = a1 - a0
  const P = (a, s, up, out = 0) => (alongX ? [a, y + up, c + s * (h + out)] : [c + s * (h + out), y + up, a]), drop = -over * rise / h, run = Math.hypot(h, rise)
  const mid = (a, up) => (alongX ? [a, y + up, c] : [c, y + up, a])
  for (const s of [-1, 1]) {
    const flip = alongX ? s < 0 : s > 0, A = a0 - (parapet ? 0 : over), B = a1 + (parapet ? 0 : over), e = [P(A, s, drop, over), P(B, s, drop, over), mid(B, rise), mid(A, rise)]
    const q = flip ? [e[1], e[0], e[3], e[2]] : e
    k.quad('wall ribbed', ...q, tile, [0, 0, l, run]); k.quad('paint', ...[q[1], q[0], q[3], q[2]].map(([x, h, z]) => [x, h - 0.12, z]), 0x6a4a3c)
  }
  for (const [a, s] of [[a0, -1], [a1, 1]]) {
    const turn = alongX ? -s : s, left = P(a, -turn, 0), right = P(a, turn, 0), top = mid(a, rise), low = mid(a, 0)
    k.quad('wall ' + mat, left, low, top, top, wall, [0, 0, h * 0.8, rise * 0.8]); k.quad('wall ' + mat, low, right, top, top, wall, [0, 0, h * 0.8, rise * 0.8])
    // Pale coping along both slopes, standing just clear of the tiles.
    if (trim !== undefined) for (const t of [-1, 1]) {
      const c0 = parapet ? -0.1 : 0.06, p = P(a, t, c0, 0.12), q = mid(a, rise + c0 + 0.08), n = alongX ? [s * 0.08, 0, 0] : [0, 0, s * 0.08], th = 0.16
      const F = [p, q, [q[0], q[1] + th, q[2]], [p[0], p[1] + th, p[2]]].map((v) => v.map((c, i) => c + n[i])), G = F.map((v) => v.map((c, i) => c - 4 * n[i])), front = t * turn < 0
      k.quad('paint', ...(front ? F : [F[1], F[0], F[3], F[2]]), trim); k.quad('paint', ...(front ? [G[1], G[0], G[3], G[2]] : G), trim); k.quad('paint', ...(front ? [F[3], F[2], G[2], G[3]] : [F[2], F[3], G[3], G[2]]), trim)
    }
  }
}

// ---- Durham Hall: brick re-clad of 2021 with ribbed metal screens ----
// Outline and roofs follow the laser survey and the June 2025 aerial, fronts the architect's and ASU's photos.
function durham(k) {
  const id = 28930749, base = ground(find(id)[0][1][0]), brick = 0xc67d57, rib = 0xb1683f, metal = 0x55423f, dark = 0x2f2b2b, frame = 0x2d2c2e, tint = 0xb9c6cf
  const roof = 0xe3ddd3, eave = { h: 0.22, w: 1, out: 0.65, hex: 0x4a3c39 }, wall = { mat: 'brick', hex: brick }, clad = { mat: 'ribbed', hex: metal }
  const w = (o) => ({ in: 0.28, frame, reveal: 0x9c5638, tint, ...o }), slim = (at, o) => w({ w: 0.8, h: 3, sill: 0.3, at, ...o }), open = { type: 'open', ...wall, bay: 6.9 }
  // Four storeys: scattered slots at the ground, paired slits, and a top row of one wide and one narrow window in each bay.
  const north = k.block(id, rect(761.7, 981.2, 774.6, 1014), 17.78, (e) => faces(e) === 'S' || faces(e) === 'N' ? [wall] : [
    { h: 3.6, ...open, storey: 3.6, win: slim(0.36, { h: 2.5, sill: 0.4 }) }, { h: 3.9, ...open, storey: 3.9, win: [slim(-0.37), slim(0.38)] },
    { h: 3.9, ...open, storey: 3.9, win: [slim(-0.37), slim(-0.11), slim(0.26), slim(0.38)] }, { ...open, rows: 1, win: [w({ w: 3.5, h: 3, sill: 0.3, at: -0.176, cols: 3 }), w({ w: 1.5, h: 3, sill: 0.3, at: 0.32 })] }], { base, roof, parapet: eave })
  for (const e of north.edges) if (e.l > 25) { const n = Math.round(e.l * 1.6 / 6.9), b = e.l / n, y0 = base + 0.4, y1 = base + 11.45 * M; for (let i = 0; i < n; i++) for (const [f, drop] of [[0.02, 0], [0.26, 2.4], [0.52, 0], [0.66, 1.2], [0.82, 3], [0.945, 0]]) k.on(e, (i + f) * b, (y0 + drop + y1) / 2, 0.07, 0.15, y1 - y0 - drop, 0.14, rib, 'frltb') }
  // North end: a metal screen hung in front of the stairs, with a brick bay showing through a tall opening.
  const N = north.edges.find((e) => faces(e) === 'N' && e.l > 8), u = (x) => (x - N.a[0]) * N.t[0], span = (a, b) => [u(a), u(b)].sort((p, q) => p - q)
  const sheet = (e, [a, b], y0, y1, out = 0.45) => { k.on(e, (a + b) / 2, (y0 + y1) / 2, out / 2, b - a, y1 - y0, out, metal, 'rltu'); k.face(e, a, b, y0, y1, 'ribbed', metal, out + 0.01) }
  for (const [a, b, y0, y1] of [[761.3, 762.5, 5, 17.78], [764.2, 768.1, 5, 17.78], [762.5, 764.2, 5, 7.4], [762.5, 764.2, 16.6, 17.78]]) sheet(N, span(a, b), y0 * M, y1 * M)
  for (const y of [9.9, 13.3]) for (const x of [762.95, 763.75]) { k.on(N, u(x), (y + 1.5) * M, 0.02, 0.56, 3 * M, 0.06, frame, 'f'); k.pane(N, u(x), (y + 1.5) * M, 0.055, 0.46, 2.8 * M) }
  k.on(N, u(771.3), (base + 17.78 * M) / 2, 0.2, 3, 17.78 * M - base, 0.4, brick, 'rlt'); k.face(N, ...span(769.8, 772.8), base, 17.78 * M, 'brick', brick, 0.41)
  for (const y of [5.6, 9.4, 13.2]) k.on(N, u(768.95), y * M, 0.12, 1.6, 1.1 * M, 0.24, dark, 'ftb')
  k.on(N, u(766.7), base + 1.25 * M, 0.02, 0.5, 2.5 * M, 0.05, 0x17191c, 'f'); for (let i = 0; i < 4; i++) k.on(N, u(770), base - 0.05 - i * 0.1, 0.8 + i * 0.16, 3 + i * 0.2, 0.12, 1.6 + i * 0.32, 0xb8aea2, 'frlt')
  // Metal storeys on the roofs of both wings.
  for (const [z0, z1, y0, y1] of [[1001.4, 1014, 17.78, 21.5], [1025, 1036.2, 9.82, 13.7]]) k.block(id, rect(764.2, z0, 773.4, z1), y1, () => [clad], { base: y0 * M, roof, parapet: { h: 0.12, w: 0.3, out: 0.04, hex: dark } })
  // The tall block.
  const tall = k.block(id, rect(757, 1014, 784.6, 1025), 26.2, (e) => faces(e) === 'W' || faces(e) === 'E' ? [wall]
    : [{ ...wall, fins: { every: 3.2, w: 0.3, out: 0.25, hex: rib, skip: (i, n) => i === 0 || i === n } }], { base, roof, deck: { h: 1.15, w: 0.75 }, parapet: { h: 0.28, w: 0.8, out: 0.35, hex: 0x4a3c39 } })
  k.block(id, rect(762.7, 1020.4, 767.3, 1024.4), 28.6, () => [clad], { base: 25.05 * M, roof, parapet: { h: 0.08, hex: dark } })
  k.block(id, rect(762.5, 1010.4, 764.5, 1014), 28.75, () => [clad], { base: 17.78 * M, roof })
  k.block(id, rect(773.6, 1020.2, 776, 1023), 28.75, () => [clad], { base: 25.05 * M, roof })
  const top = 26.2 * M
  for (const e of tall.edges.filter((e) => faces(e) === 'W' || faces(e) === 'E')) {
    // Northern half: the screen, notched at every landing. Southern half: brick between ribs, four pairs of slot windows.
    const at = faces(e) === 'W' ? (a, b) => [a * e.l, b * e.l] : (a, b) => [(1 - b) * e.l, (1 - a) * e.l], mid = (a, b) => (at(a, b)[0] + at(a, b)[1]) / 2
    sheet(e, at(0, 0.26), 5 * M, top); let low = 5
    for (const y of [7.7, 11.65, 15.65, 19.65, 23.65, 27]) { sheet(e, at(0.26, 0.47), low * M, Math.min(top, (y - 0.38) * M)); low = y + 0.38; if (y > 26) break; k.on(e, mid(0.26, 0.4), y * M, 0.02, 0.14 * e.l, 0.76 * M, 0.05, 0x17191c, 'f') }
    for (const y of [11.5, 15.5, 19.45, 23.4]) for (const [a, b] of [[0.625, 0.775], [0.795, 0.945]]) { k.on(e, mid(a, b), y * M, 0.02, (b - a) * e.l, 0.68 * M, 0.06, frame, 'f'); k.pane(e, mid(a, b), y * M, 0.055, (b - a) * e.l - 0.12, 0.5 * M) }
    for (const f of [0.565, 0.605, 0.785, 0.955]) k.on(e, mid(f, f), (base + top) / 2, 0.12, 0.2, top - base, 0.24, rib, 'frl')
    const lobby = at(0.08, 0.42); for (let i = 0; i < 3; i++) k.glazed(e, lobby[0] + i * (lobby[1] - lobby[0]) / 3, lobby[0] + (i + 1) * (lobby[1] - lobby[0]) / 3, base + 0.1, 4.6 * M, 0.04, 0x7e929f, i, 0)
    k.on(e, mid(0.62, 0.94), 3 * M, 0.03, 0.32 * e.l, 1.4 * M, 0.06, frame, 'f'); k.pane(e, mid(0.62, 0.94), 3 * M, 0.065, 0.3 * e.l, 1.2 * M)
  }
  // Tall glass in the corners beside the north wing.
  const flank = tall.edges.find((e) => faces(e) === 'N'), v = (x) => (x - flank.a[0]) * flank.t[0]
  for (const [a, b] of [[757.5, 760.6], [776.1, 778.9], [779.5, 782.1]]) {
    const [u0, u1] = [v(a), v(b)].sort((p, q) => p - q), y0 = 5.7 * M, y1 = 23.8 * M, n = 3, r = 10
    for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) k.glazed(flank, u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n, y0 + ((y1 - y0) * j) / r, y0 + ((y1 - y0) * (j + 1)) / r, 0.27, 0x8ea3b2, i, j >> 1)
    for (let i = 0; i <= n; i++) k.on(flank, u0 + ((u1 - u0) * i) / n, (y0 + y1) / 2, 0.29, 0.05, y1 - y0, 0.06, frame, 'frl')
    for (let j = 0; j <= r; j++) k.on(flank, (u0 + u1) / 2, y0 + ((y1 - y0) * j) / r, 0.29, u1 - u0, j % 2 ? 0.04 : 0.1, 0.06, frame, 'ftu')
  }
  // South wing: glass between brick piers, slits between ribs above, and a low end.
  const south = k.block(id, rect(762.2, 1025, 774.3, 1050.2), 9.82, (e) => [
    { h: 3.4, ...open, bay: 3.5, storey: 3.4, win: w({ w: 2.7, h: 2.7, sill: 0.15, cols: 2, in: 0.45 }) },
    { ...open, bay: 1.75, rows: 1, win: w({ w: 0.85, h: 2.9, sill: 0.35 }), fins: { every: 1.75, w: 0.26, out: 0.2, hex: rib } }], { base, roof, parapet: eave })
  k.block(id, rect(762.4, 1050.2, 767, 1052.2), 6, () => [wall], { base, roof, parapet: { h: 0.12, w: 0.3, hex: dark } }); void south
  // Entrance canopy in the angle of the north wing and the tall block, its fascia running on under the screen.
  const y1 = 6 * M, y0 = 5.05 * M, hood = (x0, z0, x1, z1) => {
    k.box((x0 + x1) / 2, y0 + 0.06, (z0 + z1) / 2, x1 - x0, 0.06, z1 - z0, 0x7a6a62, 0, 'btu'); k.box((x0 + x1) / 2, y1 - 0.03, (z0 + z1) / 2, x1 - x0, 0.04, z1 - z0, 0x4a3c39)
    for (const [a, t, n, l] of [[[x0, z0], [0, 1], [-1, 0], z1 - z0], [[x1, z0], [-1, 0], [0, -1], x1 - x0], [[x1, z1], [0, -1], [1, 0], z1 - z0], [[x0, z1], [1, 0], [0, 1], x1 - x0]]) { const e = { a, t, n, l }; k.on(e, l / 2, (y0 + y1) / 2, -0.06, l, y1 - y0, 0.1, metal, 'btul'); k.face(e, 0, l, y0, y1, 'ribbed', metal, 0.01) }
  }
  hood(756.5, 1004.6, 761.7, 1013.6); hood(774.6, 1006.6, 781, 1013.6)
  for (const [x, z] of [[756.9, 1005.2], [756.9, 1009.2], [780.6, 1007.2], [777.6, 1007.2]]) for (const d of [-0.16, 0.16]) if (clear(x, z + d, 0.15)) k.box(x, (elevation(x, z) + y0) / 2, z + d, 0.14, y0 - elevation(x, z), 0.14, metal)
  const W = north.edges.find((e) => faces(e) === 'W'), E = north.edges.find((e) => faces(e) === 'E'), f = (e, z) => (z - e.a[1]) * e.t[1]
  k.entrance(W, f(W, 1007.6), { wide: 7, high: 2, canopy: 0, lamps: false, frame }); k.entrance(E, f(E, 1010.4), { wide: 5, high: 2, canopy: 0, lamps: false, frame })
  letters(k, { ...W, a: [756.42, W.a[1]] }, f(W, 1009.4), y1 + 0.36, 0, 5.4, 0.6, 'DURHAM HALL', 0xf6eedd)
}

// ---- Student Pavilion ----
// Two copper boxes over limestone piers and a glass lobby. Edges and heights come from the laser survey of 2020-21, the
// bays from ASU's photo of the south-west corner, whose camera was solved from the roof corners.
let slabbed = false
function pavilion(k, rows) {
  if (!slabbed) { slabbed = true; sheet('limestone', 3.6, (c, r) => { // tall slabs, each column broken at its own height
    for (let i = 0; i < 8; i++) { const from = r() * 170; for (let j = -1; j < 3; j++) { const v = 238 - r() * 20, y = from + j * 170.7; c.fillStyle = `rgb(${v},${v - 2},${v - 6})`; c.fillRect(i * 64, y, 64, 171); c.fillStyle = 'rgba(70,60,50,.3)'; c.fillRect(i * 64, y, 64, 1.6) } c.fillStyle = 'rgba(70,60,50,.3)'; c.fillRect(i * 64, 0, 1.6, 512) }
    speck(c, r, 9000, 0.05) }) }
  Object.assign(k.m, wallMats())
  const id = 554566584, copper = 0xc47446, rust = 0x7d4733, deep = 0x593a2d, lime = 0xd9d2c6, frame = 0x393b3e, white = 0xf0eeea, roof = 0xe6e1d8, apron = 0x8d8179, base = ground(rows[id][0][1][0]), H = (h) => h * M
  const south = (x0, x1, z) => ({ a: [x0, z], t: [1, 0], n: [0, 1], l: x1 - x0 }), west = (x, z0, z1) => ({ a: [x, z0], t: [0, 1], n: [-1, 0], l: z1 - z0 }), east = (x, z0, z1) => ({ a: [x, z1], t: [0, -1], n: [1, 0], l: z1 - z0 })
  const pane = (e, u0, u1, y0, y1, n, m, tint, w = 0.03) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.glazed(e, u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n, H(y0 + ((y1 - y0) * j) / m), H(y0 + ((y1 - y0) * (j + 1)) / m), w, tint, i, j); for (let i = 0; i <= n; i++) k.on(e, u0 + ((u1 - u0) * i) / n, H((y0 + y1) / 2), w + 0.02, 0.045, H(y1 - y0), 0.05, frame, 'frl'); for (let j = 0; j <= m; j++) k.on(e, (u0 + u1) / 2, H(y0 + ((y1 - y0) * j) / m), w + 0.02, u1 - u0, 0.045, 0.05, frame, 'ftu') }
  // Ground storey: limestone, with a glass lobby at the south-west.
  const stone = [{ h: 6.4, type: 'open', mat: 'limestone', hex: lime, bay: 6.5, storey: 5.8, win: { w: 2.2, h: 3.4, sill: 0.5, in: 0.35, frame, cols: 2, reveal: lime } }, { mat: 'limestone', hex: lime }]
  k.block(id, [[799.3, 1162.2], [836.4, 1162.2], [836.4, 1190], [809.9, 1190], [809.9, 1185], [799.3, 1185]], 9.75, (e) => (faces(e) === 'S' ? { type: 'none' } : faces(e) === 'W' && e.a[0] > 805 ? { mat: 'limestone', hex: lime } : stone), { base, roof: apron, parapet: { h: 0.02, w: 0.1, hex: apron } })
  const lobby = south(799.3, 809.9, 1185), g = base / M; pane(lobby, 0, lobby.l, g, 9.7, 12, 5, 0x93a5ab); pane(west(799.3, 1180.6, 1185), 0, 4.4, g, 9.7, 5, 5, 0x93a5ab, 0.04)
  for (const [x, c] of [[804.1, 0xd98f2c], [805.2, 0xb06c22], [806.4, 0xe0a840]]) k.glazed(lobby, x - 799.75, x - 798.85, H(5.4), H(7.4), 0.045, c, x)
  for (const [x0, x1] of [[803, 804.25], [804.45, 805.7], [805.9, 807.15]]) { const u = (x0 + x1) / 2 - 799.3, w = x1 - x0; for (const s of [-1, 0, 1]) k.on(lobby, u + (s * w) / 2, H(g + 1.15), 0.09, s ? 0.1 : 0.14, H(2.3), 0.08, white, 'frl'); for (const h of [0.09, 2.25]) k.on(lobby, u, H(g + h), 0.09, w + 0.1, 0.12, 0.08, white, 'ftu') }
  k.sign(lobby, 805.05 - 799.3, H(g + 2.85), 0.09, 3, 0.3, nameOf('STPV'), '#f6efe2', '#3a3533')
  // South front: piers with bays between them, bright copper over dark louvres over glass.
  const piers = [[809.9, 813.6], [818.1, 820.1], [823.9, 826.1], [829.85, 832.4], [835.7, 836.4]], in0 = 1189.35
  for (const [x0, x1] of piers) { k.face(south(x0, x1, 1190.02), 0, x1 - x0, base - 0.4, H(9.7), 'limestone', lime); k.face(west(x0, in0, 1190), 0, 1190 - in0, base - 0.4, H(9.7), 'limestone', lime, 0, 0.94); k.face(east(x1, in0, 1190), 0, 1190 - in0, base - 0.4, H(9.7), 'limestone', lime, 0, 0.94) }
  for (let i = 0; i + 1 < piers.length; i++) {
    const x0 = piers[i][1], x1 = piers[i + 1][0], e = south(x0, x1, in0); k.face(e, 0, e.l, H(6.5), H(9.7), 'ribbed', copper); k.face(e, 0, e.l, H(3.75), H(6.5), 'ribbed', rust)
    for (let h = 3.95; h < 6.4; h += 0.3) k.on(e, e.l / 2, H(h), 0.05, e.l, 0.05, 0.1, deep, 'ftu')
    pane(e, 0, e.l, g, 3.75, Math.round(e.l / 0.95), 1, 0x7f9096, 0); const u = i ? e.l * 0.42 : 2.15, w = 1.05; if (i !== 1) { for (const s of [-1, 0, 1]) k.on(e, u + (s * w) / 2, H(g + 1.2), 0.06, s ? 0.09 : 0.12, H(2.4), 0.08, white, 'frl'); for (const h of [0.09, 2.35]) k.on(e, u, H(g + h), 0.06, w + 0.09, 0.11, 0.08, white, 'ftu') }
  }
  // Sloping metal ledge under the upper windows.
  k.quad('paint', [809.9, H(9.7), 1190.6], [836.5, H(9.7), 1190.6], [836.5, H(11), 1188.1], [809.9, H(11), 1188.1], apron); k.quad('paint', [809.9, H(9.45), 1190.6], [836.5, H(9.45), 1190.6], [836.5, H(9.7), 1190.6], [809.9, H(9.7), 1190.6], 0x6f655e); k.quad('paint', [809.9, H(9.45), in0], [836.5, H(9.45), in0], [836.5, H(9.45), 1190.6], [809.9, H(9.45), 1190.6], 0x5e554f)
  // Upper storey.
  const top = 19.9, U = float(k, id, [[798.33, 1161.5], [836.55, 1161.5], [836.55, 1188.1], [809.9, 1188.1], [809.9, 1185.62], [798.33, 1185.62]], 0, 9.7, top, (e) => (faces(e) === 'S' && e.l > 20 ? { type: 'none' } : { mat: 'ribbed', hex: copper }), { roof, soffit: deep, parapet: { h: 0.25, w: 0.4, hex: 0x4a322a } })
  const box = U.find((e) => faces(e) === 'S' && e.l < 20), at = (e, x) => (x - e.a[0]) * e.t[0]; for (const [x0, x1] of [[798.92, 799.32], [809.55, 809.85]]) { const [p, q] = [at(box, x0), at(box, x1)].sort((i, j) => i - j); pane(box, p, q, 9.8, 19.6, 1, 4, 0x8fb0b8) }
  k.on(box, box.l / 2, H(13.9), 0.02, box.l, 0.05, 0.04, 0x9a5836, 'ftu')
  const fins = [813.55, 816.77, 819.98, 823.2, 826.4, 829.62, 832.83], edges = [809.9, ...fins, 836.5], up = (x0, x1) => south(x0, x1, 1188.1), clear2 = (x0, x1) => { const e = up(x0, x1), n = Math.max(1, Math.round((x1 - x0) / 0.8)); pane(e, 0, e.l, 11, 14.1, n, 1, 0x8fc4c0); pane(e, 0, e.l, 14.1, 17.2, n, 2, 0xf3e3bd) }, plain = (x0, x1) => k.face(up(x0, x1), 0, x1 - x0, H(11), H(17.2), 'ribbed', 0x9c5b3d)
  const slit = (x) => k.glazed(up(x - 0.11, x + 0.11), 0, 0.22, H(11.4), H(16.6), 0.03, 0xf0d9a4, x)
  edges.slice(1).forEach((x1, i) => { const x0 = edges[i]; if (i === 0) { plain(x0, 812); clear2(812, x1) } else if (i === 1 || i === 4 || i === 7) clear2(x0, x1); else { plain(x0, x1); if (i === 2) { slit(818.5); slit(819.25) } if (i === 3 || i === 6) slit(x1 - 0.35) }
    const e = up(x0, x1); k.face(e, 0, e.l, H(17.2), H(19.1), 'paint', 0x2f2b2a); for (const h of [17.35, 17.8, 18.25, 18.7]) { k.on(e, e.l / 2, H(h), 0.55, e.l, 0.09, 0.42, 0x55504d, 'ftu'); k.on(e, e.l / 2, H(h), 0.765, e.l, 0.1, 0.02, 0xd8d5cf, 'f') } })
  for (const x of fins) k.box(x, H(14.85), 1189.1, 0.2, H(9.1), 2, white, 0, 'frlb')
  // Roof carried out over the windows on a rising copper soffit, between the two end walls.
  k.plate([[809.9, H(20.15), 1190.6], [836.58, H(20.15), 1190.6], [836.58, H(20.15), 1188.1], [809.9, H(20.15), 1188.1]], 0.13, roof, { side: 0x4a322a })
  k.quad('wall ribbed', [809.9, H(19.05), 1188.1], [836.5, H(19.05), 1188.1], [836.5, H(19.95), 1190.6], [809.9, H(19.95), 1190.6], 0x8a5740, [0, 0, 26.6, 2.6])
  for (const [x, o, i] of [[809.9, 1, 1], [836.5, -1, -1]]) { const z0 = o > 0 ? 1185.62 : 1188.1, out = o > 0 ? west(x, z0, 1190.6) : east(x, z0, 1190.6), back = o > 0 ? east(x + 0.12 * i, 1188.1, 1190.6) : west(x + 0.12 * i, 1188.1, 1190.6); k.face(out, 0, out.l, H(9.7), H(20.1), 'ribbed', copper); k.face(back, 0, back.l, H(9.9), H(20), 'ribbed', copper); k.on(south(x - 0.06, x + 0.06, 1190.6), 0.06 + 0.06 * i, H(14.9), 0, 0.12, H(10.4), 0.03, copper, 'f') }
  // East and north sides: tall slots, and the bay that stands out on the east.
  const E = U.filter((e) => faces(e) === 'E').sort((p, q) => q.l - p.l)[0], N = U.find((e) => faces(e) === 'N'), slot = (e, u, h0, h1, w) => { k.on(e, u, H((h0 + h1) / 2), 0.02, w, H(h1 - h0), 0.06, 0x3a2a24, 'f'); k.pane(e, u, H((h0 + h1) / 2), 0.06, w - 0.12, H(h1 - h0) - 0.12) }, ez = (z) => (E.a[1] - z)
  slot(E, ez(1183.6), 12, 18, 0.7); slot(E, ez(1181.6), 12.4, 16.6, 0.5); slot(E, ez(1166), 11.6, 18, 0.8); const bay = [1173.6, 1180.1]; k.on(E, ez((bay[0] + bay[1]) / 2), H(14.6), 0.45, bay[1] - bay[0], H(8.8), 0.9, copper, 'rltu'); k.face(E, ez(bay[1]), ez(bay[0]), H(10.2), H(19), 'ribbed', copper, 0.905); slot({ ...E, a: [E.a[0] + 0.9, E.a[1]] }, ez(1178.6), 11.4, 18, 0.8)
  for (let i = 1; i < 6; i++) slot(N, (N.l * i) / 6, 12, 18, 0.9)
  // Louvred stair window in a copper frame on the west side.
  const [bx, z0, z1, by] = [796.55, 1172.7, 1180.5, 18]; k.box((bx + 798.33) / 2, H(by) - 0.15, (z0 + z1) / 2, 798.33 - bx, 0.3, z1 - z0, copper); k.box((bx + 799.3) / 2, (base + H(by)) / 2, (z0 + z1) / 2, 799.3 - bx - 0.3, H(by) - base - 0.2, z1 - z0 - 0.3, 0x55656c, 0, 'fbl')
  for (const [x, z] of [[bx + 0.14, z0 + 0.14], [bx + 0.14, z1 - 0.14], [798.6, z1 - 0.14], [798.6, z0 + 0.14]]) k.box(x, (base + H(by)) / 2, z, 0.28, H(by) - base, 0.28, copper, 0, 'fbrl'); k.box((bx + 799.3) / 2, base + 0.5, (z0 + z1) / 2, 799.3 - bx, 1, z1 - z0, 0x8a5138)
  for (let y = base + 1.15; y < H(by) - 0.35; y += 0.2) k.box((bx + 799.2) / 2, y, (z0 + z1) / 2, 799.2 - bx - 0.1, 0.07, z1 - z0 - 0.1, 0xb9b7b2, 0, 'fblt')
  // Roof machines behind their screens.
  for (const [x0, a, x1, c, h] of [
    [800.2, 1167.1, 802.3, 1170.5, 23.4], [803, 1167.1, 806.6, 1170, 23.3], [805.9, 1165.7, 807.6, 1172.6, 23.65],
    [810.1, 1167.1, 812.9, 1174.4, 23.05], [813.1, 1173.2, 829, 1174.6, 22.18], [823.9, 1167.1, 826.3, 1170.5, 23.4],
    [827.1, 1167.1, 829.4, 1170.5, 23.39], [830, 1165, 832.5, 1173, 23.46], [832.7, 1165.5, 835.8, 1172.3, 23.31]
  ]) {
    k.box((x0 + x1) / 2, H((top + h) / 2), (a + c) / 2, x1 - x0, H(h - top), c - a, 0xb7c1c4, 0, 'fbrlt')
    for (let z = a + 0.5; z < c - 0.2; z += 0.62) k.box((x0 + x1) / 2, H(h) + 0.015, z, x1 - x0 - 0.3, 0.04, 0.22, 0x768187)
  }
  // The porch over Orange Mall: golden sheets above, steel slats below, on four slender posts.
  const [px0, pz0, px1, pz1] = [799.05, 1184.1, 810, 1201.2], y = 9.66 * M, cx = (px0 + px1) / 2, cz = (pz0 + pz1) / 2, q = (h) => [[px0, h, pz1], [px1, h, pz1], [px1, h, pz0], [px0, h, pz0]], steel = 0x6d6a66
  k.slope(q(y), 'perf', 0xe8c566); { const [a, b, c, d] = q(y - 0.2), s = 0.9 * M; k.quad('wall perf', b, a, d, c, 0xa39a86, [0, 0, (px1 - px0) / s, (pz1 - pz0) / s]) }
  k.box(cx, y - 0.12, cz, px1 - px0 + 0.1, 0.3, pz1 - pz0 + 0.1, 0x85817b, 0, 'fbrl')
  for (let x = px0 + 1.8; x < px1 - 0.5; x += 1.83) k.box(x, y - 0.21, cz, 0.05, 0.05, pz1 - pz0, 0x55524e, 0, 'rlu'); for (let z = pz0 + 0.76; z < pz1 - 0.3; z += 0.76) k.box(cx, y - 0.205, z, px1 - px0, 0.025, 0.03, 0x7a766f, 0, 'fbu')
  for (const z of [1188.8, 1197.2]) k.box(cx, y - 0.34, z, px1 - px0 - 1, 0.24, 0.12, steel); for (const x of [801.7, 807.4]) k.box(x, y - 0.34, cz, 0.12, 0.24, pz1 - pz0 - 1, steel)
  for (const [x, z] of mall.porch) { const f = elevation(x, z); k.post(x, z, f, y - 0.4, 0.11, 0xb4b1ab, 12); k.box(x + 0.13, (f + y) / 2 + 0.4, z, 0.05, y - f - 1.3, 0.2, 0x9b9892) }
}

// ---- University Club, the old science hall of 1909: brick, arched windows and tiled gables ----
function club(k, rows) {
  const id = 30406689, ring = rows[id][0][1][0], xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), base = ground(ring)
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), brick = 0xc4694a, sash = 0x4d564f, trim = 0xe9dfca, tile = 0xb0604a, eaves = 9.6
  const lo = { w: 1.35, h: 2.6, sill: 0.7, in: 0.3, frame: sash, rows: [0.5], reveal: 0x9a5438, sillHex: 0xc79478, bar: 0.09 }, up = { ...lo, h: 2.1, sill: 0.8 }
  // Two gabled wings run east to west; between them a set-back middle carries a steep roof with a flat top.
  const w = 4.6, inset = 0.35, o = { roof: tile, parapet: { h: 0.34, w: 0.5, out: 0.3, hex: trim } }, foot = { h: 1.2, mat: 'stone', hex: 0xa9785f }, wall = { type: 'open', mat: 'brick', hex: brick }, plain = [{ mat: 'brick', hex: brick }]
  const front = [foot, { h: 4.3, ...wall, storey: 4.3, count: 2, margin: 1.2, win: lo }, { ...wall, count: 1, rows: 1, win: [-0.2, 0, 0.2].map((at) => ({ ...up, w: 1.1, at })) }], long = [foot, { h: 4.3, ...wall, storey: 4.3, count: 8, win: lo }, { ...wall, count: 8, rows: 1, win: up }]
  const middle = [foot, { h: 4.3, ...wall, storey: 4.3, count: 5, margin: 0.4, win: { ...lo, w: 1.15 }, skip: (i) => i === 2 }, { ...wall, count: 6, margin: 0.4, rows: 1, win: { ...up, w: 1 } }]
  part(k, id, rect(x0, z0, x1, z0 + w), base, eaves, (e) => faces(e) === 'S' ? plain : faces(e) === 'N' ? long : front, o)
  part(k, id, rect(x0, z1 - w, x1, z1), base, eaves, (e) => faces(e) === 'N' ? plain : faces(e) === 'S' ? long : front, o)
  part(k, id, rect(x0 + inset, z0 + w, x1 - inset, z1 - w), base, eaves, (e) => 'NS'.includes(faces(e)) ? plain : middle, o)
  const y = base + eaves * M + 0.2, look = { tile, wall: brick, trim, over: 0.4, parapet: true }, rise = 15.9 * M - y
  for (const z of [z0, z1 - w]) gable(k, x0, z, x1, z + w, 'x', y, rise, look)
  const a = x0 + inset - 0.2, b = x1 - inset + 0.2, n = z0 + w * 0.72, m = z1 - w * 0.72, t = 14.9 * M, l = Math.hypot(1.75, t - y)
  k.quad('wall ribbed', [a, y, n], [a, y, m], [a + 1.75, t, m], [a + 1.75, t, n], tile, [0, 0, m - n, l]); k.quad('wall ribbed', [b, y, m], [b, y, n], [b - 1.75, t, n], [b - 1.75, t, m], tile, [0, 0, m - n, l])
  k.quad('paint', [a + 1.75, t, m], [b - 1.75, t, m], [b - 1.75, t, n], [a + 1.75, t, n], 0xa8604c)
  // Attic windows in the gables, and the small gabled dormers on the fronts.
  for (const e of k.edges.filter((e) => e.id === id && 'WE'.includes(faces(e)) && e.l < w + 0.1)) { k.on(e, e.l / 2, y + rise * 0.36, 0.02, 0.62, 0.95, 0.08, sash); k.pane(e, e.l / 2, y + rise * 0.36, 0.07, 0.48, 0.8) }
  const dorm = (e, u) => {
    k.on(e, u, y + 0.62, -0.5, 2.7, 1.3, 1.1, brick, 'frl'); for (const [v, h] of [[-0.85, 0.7], [0, 1], [0.85, 0.7]]) { k.on(e, u + v, y + 0.35 + h / 2, 0.07, 0.5, h, 0.04, sash, 'f'); k.pane(e, u + v, y + 0.35 + h / 2, 0.095, 0.38, h - 0.1) }
    const c = k.P(e, u, 0, -1.2), z = 'WE'.includes(faces(e))
    gable(k, c[0] - (z ? 1.3 : 1.35), c[2] - (z ? 1.35 : 1.3), c[0] + (z ? 1.3 : 1.35), c[2] + (z ? 1.35 : 1.3), z ? 'x' : 'z', y + 1.27, 1.05, { ...look, over: 0.15 })
  }
  const mid = (f) => k.edges.find((e) => e.id === id && faces(e) === f && e.l > w + 0.1), W = mid('W'), E = mid('E')
  dorm(W, W.l / 2); dorm(E, E.l / 2)
  // West front: round arched green doors under a brick hood, up a flight of steps.
  const u = W.l / 2, f = base + 1.2 * M
  k.on(W, u, f + 1.35, 0.1, 2.3, 2.9, 0.2, brick, 'frl'); k.on(W, u, f + 2.86, 0.25, 3.3, 0.26, 0.6, 0xb0573c); k.on(W, u, f + 3.1, 0.18, 2.4, 0.22, 0.4, brick)
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 8, r = 0.72, q = (j) => [u - Math.cos(j * Math.PI / 8) * r, f + 1.55 + Math.sin(j * Math.PI / 8) * r]; k.bar(W, ...q(i), ...q(i + 1), 0.24, 0.16, 0.1, 0x8f4a33, 'ftu'); k.on(W, u - Math.cos(a) * 0.32, f + 1.52 + Math.sin(a) * 0.3, 0.215, 0.36, 0.36, 0.02, 0x9fb7b4, 'f') }
  for (const s of [-1, 1]) { k.on(W, u + s * 0.33, f + 0.77, 0.22, 0.62, 1.52, 0.06, 0x5f7f78); k.on(W, u + s * 0.33, f + 1.15, 0.255, 0.4, 0.5, 0.02, 0xa9c0bd, 'f') }
  for (let i = 0; i < 6; i++) k.on(W, u, base + (6 - i) * 0.0625, 0.45 + i * 0.22, 2.5, (6 - i) * 0.125, 0.24, 0xb9a48e, 'frlt')
  k.sign(W, u, f + 2.86, 0.56, 2.9, 0.2, nameOf('UCLUB').toUpperCase(), '#f4e6cf', '#8f4a33')
  // Garden door in the north side.
  const N = k.edges.find((e) => e.id === id && faces(e) === 'N' && e.l > 10), p = N.l * 0.36; k.on(N, p, base + 0.35, 0.5, 2, 0.7, 1, 0xa9785f)
  k.on(N, p, f + 0.95, 0.04, 1.15, 1.9, 0.1, 0x5f7f78); k.pane(N, p, f + 1.3, 0.1, 0.85, 0.9, 'lobby')
}

// ---- Art Building: four storeys of ribbed aggregate panels with deep window slots ----
function art(k, rows) {
  const id = 28822379, wall = 0xc6b29c, cap = 0xece4d6, pale = 0xd3c3ad
  const slot = (e) => { const f = faces(e); return ('EW'.includes(f) && e.l < 6 && e.l > 1.5) || (f === 'N' && e.l > 10) }
  k.tower(rows[id][0], (e) => slot(e) ? [
    { h: 3.6, type: 'arcade', mat: 'concrete', hex: pale, in: 3, lintel: 0.5, col: { every: 30, w: 0.5, d: 3 }, back: { col: 1.5, lines: [0.7], frame: 0x3c352f, tint: 0x8d857b } },
    { type: 'open', mat: 'concrete', hex: pale, storey: 3.9, bay: 6.5, margin: 0.2, win: { w: 6, h: 1.5, sill: 1.7, in: 0.9, frame: 0x3c352f, cols: 6, reveal: 0xbfae97, tint: 0x948b80 }, bands: { h: 0.3, out: 0.7, hex: pale, first: 1, lift: -0.35 } }]
    : [{ mat: 'aggregate', hex: wall, fins: { every: 0.62, w: 0.2, out: 0.13, hex: 0xbba891, margin: 0.15 }, bands: { h: 0.09, out: 0.17, hex: 0x8d7b69, first: 1, last: 1 } }],
  { roof: 0xeeece6, storey: 5.2, parapet: { h: 1.1, w: 0.5, out: 0.2, hex: cap } })
  door(k, [id], 'ART', { wide: 4, frame: 0x3c352f, canopy: pale, sign: { fg: '#4b3b30', bg: '#e2d5c0' } })
}

// ---- Central Plant: louvred bays between concrete blades that curve out over brick ----
function plant(k, rows) {
  const id = 29215860, blade = 0xc7ad93, louvre = 0xd8c29a, brick = 0xc9a288
  const b = k.tower(rows[id][0], () => [{ h: 5.6, mat: 'brick', hex: brick }, { mat: 'paint', hex: 0x8a7458, louvres: { every: 0.42, h: 0.2, out: 0.3, gap: 0.45, hex: louvre } }], { main: 8.87, tiers: [], roof: 0x9c958b, parapet: { h: 0.7, w: 0.9, out: 0.95, hex: blade }, deck: { h: 6.3, w: 0.5, hex: 0xa99a80 } })
  const deck = 7.9 * M, unit = (x, z, w, d) => { // cooling tower: louvred casing, a raised fan deck and two fan rings
    const c = 0xb8b3a6; k.box(x, (deck + 13.2 * M) / 2, z, w, 13.2 * M - deck, d, c); for (let i = 1; i < 6; i++) k.box(x, deck + i * 0.55, z, w + 0.12, 0.08, d + 0.12, 0x8d887b)
    const long = w >= d; k.box(x, 14 * M, z, long ? w - 0.4 : 2.7, 1.6 * M, long ? 2.7 : d - 0.4, 0xa6a194); for (const s of [-1, 1]) k.lathe(x + (long ? s * w * 0.23 : 0), z + (long ? 0 : s * d * 0.23), [[1.05, 14.7 * M], [0.95, 15.25 * M], [0.8, 15.25 * M], [0.8, 14.85 * M], [0, 14.85 * M]], 0x6f6c65, 18)
  }
  for (const [x, z] of [[818.8, 1136], [836.2, 1136.6], [819.4, 1143.6], [826.2, 1143.6], [818.7, 1151.7], [825.3, 1151.7], [834, 1151.7], [847.2, 1151.6]]) unit(x, z, 6.6, 5.2)
  unit(843.7, 1136.8, 3.8, 6.7); unit(848.2, 1136.8, 3.8, 6.7)
  // Lower service deck and the pipes between the banks of cooling towers.
  for (const [x0, z0, x1, z1, h] of [
    [805.6, 1133, 814.7, 1155.8, 11.2], [806.5, 1133.5, 813.3, 1138.3, 13.15], [806.6, 1142.3, 813.3, 1147.6, 12.75],
    [807, 1149.4, 813.1, 1154, 12.1], [840.1, 1132.5, 850.2, 1140.2, 12.5]
  ]) k.box((x0 + x1) / 2, (deck + h * M) / 2, (z0 + z1) / 2, x1 - x0, h * M - deck, z1 - z0, 0xb5ab98)
  for (const z of [1138.8, 1146.45]) for (let i = 0; i < 4; i++) k.box(822.1, 11.85 * M, z + i * 0.64, 12.1, 0.31, 0.46, 0xb8b5af)
  for (const x of [807.5, 811.5]) { k.box(x, 12 * M, 1140, 0.5, 1.4 * M, 12, 0x8f9a96); k.box(x, 10.2 * M, 1152, 0.5, 1.5 * M, 6, 0x8f9a96) }
  for (let i = 0; i < 3; i++) k.box(829, deck + 0.5 + i * 0.45, 1147.8 + i * 0.35, 40, 0.28, 0.28, [0x7f9a8a, 0x93a0a8, 0xa88a6a][i])
  for (const e of k.edges.filter((e) => e.id === id && !e.level)) {
    const n = Math.round(e.l / (3 * M)), mid = b.high + 5.6 * M, top = b.main + 0.45
    k.on(e, e.l / 2, mid, 0.25, e.l, 0.3, 0.5, blade)
    for (let i = 0; i <= n; i++) {
      const u = Math.min(e.l - 0.15, Math.max(0.15, (i * e.l) / n)), on = (y0, y1, out) => k.on(e, u, (y0 + y1) / 2, out / 2, 0.26, y1 - y0, out, blade, 'frlu')
      on(b.high - 0.1, b.high + 0.35, 0.75); on(b.high + 0.35, b.high + 0.7, 0.5); on(b.high + 0.7, mid - 0.75, 0.35); on(mid - 0.75, mid - 0.4, 0.5); on(mid - 0.4, mid, 0.72); on(mid, top, 0.98)
    }
  }
  door(k, [id], 'CP', { wide: 3, canopy: 0, lamps: false, frame: 0x6d5f50, sign: { out: 0.6, fg: '#4b3b30', bg: '#e2d5c0' } })
}

// A volume held clear of the ground: walls, soffit and roof, with nothing drawn underneath.
function float(k, id, ring, base, lo, hi, zones, { roof = 0xd9d3c8, soffit = 0xcfc5b6, parapet, storey = 3.9 } = {}) {
  const y0 = base + lo * M, y1 = base + hi * M, out = k.sides([ring])
  for (const e of out) {
    const list = [zones(e)].flat(), used = list.reduce((s, z) => s + (z.h || 0) * M, 0); let y = y0
    for (const z of list) { const t = z.h ? y + z.h * M : y + y1 - y0 - used; k.zone(e, y, t, { storey, ...z }); y = t }
    const p = { h: 0.6, w: 0.3, out: 0.05, hex: 0x4a4642, ...parapet }
    k.on(e, e.l / 2, y1 + p.h * M / 2, (p.out - p.w / 2) * M, e.l + p.out * 2 * M, p.h * M, p.w * M, p.hex, 'fbtu')
    k.edges.push(Object.assign(e, { id, y0, y1, base, floor: storey * M, level: lo ? y0 : 0, bays: 1 })); e.bw = e.l
  }
  k.cap([ring], y1, roof)
  // Soffit: the same outline, wound to face down.
  const c = ring.reduce((s, p) => [s[0] + p[0] / ring.length, s[1] + p[1] / ring.length], [0, 0])
  if (lo) for (const e of out) k.quad('paint', [e.a[0], y0, e.a[1]], [c[0], y0, c[1]], [c[0], y0, c[1]], [e.d[0], y0, e.d[1]], soffit, [0, 0, 1, 1], 0.85)
  return out
}
const span = (e, a, b, axis = 0) => [(a - e.a[axis]) * e.t[axis], (b - e.a[axis]) * e.t[axis]].sort((p, q) => p - q)

// ---- Memorial Union: buff brick boxes over glass, green steel, and the folded canopy on the north ----
function union(k, rows) {
  // Kept together under its own name, as the other campus landmarks are, so the scene can find it.
  const build = k.build.bind(k); k.build = (root) => { const g = new Group(); g.name = 'Memorial Union'; root.add(g); return build(g) }
  const id = 28822637, base = ground(rows[id][0][1][0]), brick = 0xe2bd8b, green = 0x52695d, white = 0xe9e6de, roof = 0xe9e5dd, dark = 0x3a3733
  const cap = { roof, parapet: { h: 0.35, w: 0.4, out: 0.06, hex: 0xd9c3a5 } }, wall = { mat: 'brick', hex: brick }
  const glass = (o) => ({ type: 'curtain', col: 1.5, frame: white, tint: 0xd5dfe4, ...o })
  const slit = { type: 'open', ...wall, bay: 3.2, win: { w: 2.5, h: 1.7, sill: 1.2, in: 0.35, cols: 2, frame: white, sillHex: 0xb99470 } }
  const P = (ring, top, z) => part(k, id, ring, base, top, z, cap)
  // North-west dining block: two storeys of white framed glass between brick ends.
  P(rect(756, 1206, 765, 1218.2), 9.5, (e) => 'N'.includes(faces(e)) ? [{ h: 5, ...glass({ lines: [0.68] }) }, { h: 0.8, mat: 'paint', hex: green }, { h: 2.9, ...glass({ lines: [0.45] }) }, wall]
    : faces(e) === 'S' ? [{ h: 5.2, ...slit, storey: 5.2 }, { ...slit, bands: { h: 0.3, out: 1.2, hex: white, at: 'top' } }] : [wall])
  // Signed entrance hall. Dark green steel, glass from floor to roof, brick above.
  P([[764.5, 1209.4], [776.8, 1209.2], [776.8, 1234.6], [764.5, 1234.6]], 9.2, (e) => faces(e) === 'N' ? [{ h: 7.9, type: 'curtain', col: 1.75, rows: 1, lines: [0.27, 0.5, 0.75], frame: green, tint: 0xcdd9dc, mw: 0.11 }, wall]
    : faces(e) === 'W' ? [{ h: 5, type: 'curtain', col: 3, frame: 0xd8d2c5, mw: 0.4, out: 0.3, tint: 0xb8c4c8 }, { h: 0.6, mat: 'paint', hex: green }, { h: 2.6, ...glass({}) }, wall] : [wall])
  // Blank brick hall east of the entrance, its ground floor open to the terrace under a green beam.
  P(rect(776.8, 1205.2, 790, 1226.8), 11.9, (e) => faces(e) === 'N' ? [{ h: 5, type: 'arcade', mat: 'paint', hex: green, in: 4.5, lintel: 0.7, soffit: 0xe6dfcf, col: { every: 6.4, w: 0.45, hex: green }, back: { col: 1.6, lines: [0.65], frame: white } }, wall]
    : [{ h: 5, ...glass({ lines: [0.65] }) }, wall])
  // Boxes on the roofs behind them.
  const on = (ring, lo, hi, z = () => [wall], o = {}) => part(k, id, ring, base, hi, z, { ...cap, base: base + lo * M, ...o }), panel = () => [{ mat: 'panel', hex: 0xcfcbc1 }]
  P(rect(776.8, 1226.8, 790, 1234.6), 9.6, () => [wall]); on(rect(781, 1226.8, 786, 1231.6), 9.6, 12.2); on(rect(768, 1222, 776.8, 1226.8), 9.2, 12.6); on(rect(769, 1231, 773.3, 1247.7), 9.2, 13)
  // North-east: a glass dining room under a roof terrace with shade sails, and the outside stair up to it.
  const deck = base + 5 * M, metal = 0xc9cdce, sheet = 0xe3e6e5, line = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0); return { a: [x0, z0], t: [(x1 - x0) / l, (z1 - z0) / l], n: [(z1 - z0) / l, -(x1 - x0) / l], l } }
  const kerb = { roof: 0xcfc6b6, parapet: { h: 0.1, w: 0.3, out: 0.06, hex: white } }
  part(k, id, rect(790, 1209.3, 801.8, 1234.6), base, 5, (e) => [{ h: 4.1, ...glass({ lines: [0.65], frame: white, tint: 0xb9c6c4 }) }, { mat: 'paint', hex: green }], kerb)
  for (let z = 1210; z < 1234; z += 4.8) k.box(802, base + 2 * M, z, 0.4, 4.4 * M, 0.4, green); for (let x = 791; x < 801; x += 4.6) k.box(x, base + 2 * M, 1209.1, 0.4, 4.4 * M, 0.4, green)
  on(rect(790, 1225.2, 798.6, 1234.6), 5, 8.6, (e) => 'NE'.includes(faces(e)) ? [glass({ lines: [0.7], frame: white })] : [wall])
  const rail = (x0, z0, x1, z1, y = deck) => { const E = line(x0, z0, x1, z1), n = Math.max(1, Math.round(E.l / 1.3)); for (const h of [0.14, 0.27, 0.4, 0.53, 0.66]) k.on(E, E.l / 2, y + h, 0, E.l, 0.03, 0.03, metal); for (let i = 0; i <= n; i++) k.on(E, i * E.l / n, y + 0.34, 0, 0.05, 0.68, 0.05, metal) }
  rail(801.6, 1218.6, 801.6, 1234.4); rail(790.2, 1209.5, 801.6, 1209.5); rail(801.6, 1209.5, 801.6, 1214.3); for (let z = 1227; z < 1234; z += 2.1) k.lathe(800.7, z, [[0.16, deck], [0.42, deck + 0.34], [0.38, deck + 0.38], [0, deck + 0.33]], 0xd2cbbd, 12)
  const beam = deck + 3.8 * M, cloth = 0xcfae6a
  for (const x of [790.3, 801.2]) { k.box(x, beam, 1217.2, 0.16, 0.24, 16, white); for (const z of [1209.4, 1214.6, 1219.8, 1225]) k.box(x, (deck + beam) / 2, z, 0.16, beam - deck, 0.16, white) }
  for (const z of [1209.4, 1217.2, 1225]) k.box(795.75, beam, z, 10.9, 0.24, 0.16, white); for (const x of [792.5, 794.7, 796.8, 799]) k.box(x, beam + 0.05, 1217.2, 0.07, 0.07, 15.6, 0xb9b09c)
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) { // each cloth hangs in a swag between two cables
    const f = (t) => [1209.6 + (i + t) * 1.28, beam - 0.12 - 0.42 * (1 - (2 * t - 1) ** 2)], [a, b] = [f(j / 4), f((j + 1) / 4)], sh = [0.9, 1.04, 1.04, 0.9][j]
    k.quad('paint', [790.4, b[1], b[0]], [801.1, b[1], b[0]], [801.1, a[1], a[0]], [790.4, a[1], a[0]], cloth, [0, 0, 1, 1], sh); k.quad('paint', [790.4, a[1], a[0]], [801.1, a[1], a[0]], [801.1, b[1], b[0]], [790.4, b[1], b[0]], cloth, [0, 0, 1, 1], sh * 0.78)
  }
  const steps = 15, sx = [803.1, 806.8], up0 = [1208.5, base], up1 = [1214.4, deck], at = (t) => [up0[0] + (up1[0] - up0[0]) * t, up0[1] + (up1[1] - up0[1]) * t]
  for (let i = 0; i < steps; i++) { const [z, y] = at((i + 0.5) / steps); k.box((sx[0] + sx[1]) / 2, y + 0.04, z, sx[1] - sx[0], (up1[1] - base) / steps + 0.06, 5.9 / steps + 0.03, 0xc4c0b6) }
  for (const x of sx) for (const s of [0, 1]) { const [p, q] = [at(0), at(1)], o = x + (s ? -0.02 : 0.02), v = [[o, p[1] - 0.1, p[0]], [o, q[1] - 0.1, q[0]], [o, q[1] + 0.68, q[0]], [o, p[1] + 0.68, p[0]]]; k.quad('wall perf', ...(s ? v : [v[1], v[0], v[3], v[2]]), sheet, [0, 0, 4, 1]) }
  k.box(804.4, deck - 0.12, 1216.5, 5, 0.24, 4.2, 0xc4c0b6); for (const [x, z] of [[802.3, 1218.3], [806.6, 1218.3], [806.6, 1214.7], [803.3, 1214.7]]) k.box(x, (base + deck) / 2 - 0.2, z, 0.26, deck - base + 0.2, 0.26, green)
  for (const [a, b, c, d] of [[806.8, 1214.4, 806.8, 1218.5], [806.8, 1218.5, 801.9, 1218.5]]) for (const E of [line(a, b, c, d), line(c, d, a, b)]) k.face(E, 0, E.l, deck, deck + 0.68, 'wall perf'.slice(5), sheet, 0.01)
  // West wing, centre hall, and the big south blocks.
  P(rect(755.8, 1231, 770, 1248), 9.2, (e) => faces(e) === 'W' ? [{ h: 1.4, ...wall }, { ...slit, h: 3.4, storey: 3.4, bay: 3.6, skip: (i, j, n) => i > n - 2, win: { ...slit.win, h: 1.6, sill: 0.9 } }, { ...slit, h: 3.6, storey: 3.6, skip: (i, j, n) => i < 1, win: { ...slit.win, sill: 0.7 } }, wall]
    : [{ h: 4.6, ...glass({ col: 1.9, lines: [0.5], frame: green }) }, { h: 0.5, mat: 'paint', hex: green }, { h: 2.6, ...glass({}) }, wall])
  P([[770, 1234.6], [802.3, 1234.6], [802.3, 1247.6], [793.5, 1247.6], [793.5, 1261], [780, 1261], [780, 1247.6], [770, 1247.6]], 11.1, (e) => faces(e) === 'E' ? [{ ...slit, bay: 5 }] : [wall])
  // South-east: a brick top floor on tall round columns over an open forecourt; the wall below steps back and is cut at the corner.
  const high = 9.85, big = [[793.5, 1247.3], [807, 1247.3], [807, 1274.4], [781.8, 1274.4], [781.8, 1261], [793.5, 1261]], pier = 0xc9a176, foot = 0xddd8cc
  const top = float(k, id, big, base, high, 14.95, (e) => [{ h: 0.65, mat: 'paint', hex: white }, 'SE'.includes(faces(e)) ? { type: 'open', ...wall, count: Math.round(e.l / 1.34), margin: 0.5, storey: 4.45, win: { w: 1.1, h: 1.25, sill: 1.95, in: 0.22, frame: 0xd9c9ae, sillHex: 0xe2d3b8 } } : wall], { roof, soffit: white, parapet: cap.parapet })
  on(rect(774, 1261, 782, 1269.4), 9.8, 14.9); on(rect(773.8, 1265, 777.8, 1269.4), 14.9, 18.5); on(rect(796, 1248.8, 800.5, 1251.2), 14.95, 17.3, panel)
  for (const [x, z] of unionCourt.columns) { k.lathe(x, z, [[0.31, base + 0.55], [0.31, base + (high - 0.45) * M]], pier, 16); k.lathe(x, z, [[0.34, base - 0.3], [0.34, base + 0.55], [0.31, base + 0.55]], foot, 16); k.lathe(x, z, [[0.31, base + (high - 0.45) * M], [0.35, base + (high - 0.4) * M], [0.35, base + high * M]], foot, 16) }
  for (const [x, z] of unionCourt.columns.slice(0, 4)) k.box(x, base + high * M - 0.12, (z + 1268) / 2, 0.7, 0.24, z - 1268, white, 0, 'frlu'); for (const [x, z] of unionCourt.columns.slice(4, 7)) k.box((x + 800.3) / 2, base + high * M - 0.12, z, x - 800.3, 0.24, 0.7, white, 0, 'frlu')
  k.quad('paint', [781.8, base + high * M - 0.01, 1261], [807, base + high * M - 0.01, 1261], [807, base + high * M - 0.01, 1274.4], [781.8, base + high * M - 0.01, 1274.4], white, [0, 0, 1, 1], 0.92)
  for (const e of k.sides([[[781.8, 1249], [800.3, 1249], [800.3, 1264.6], [796.9, 1268], [781.8, 1268]]])) {
    if (e.n[0] + e.n[1] < 0.5) continue
    const n = e.l < 6 ? 1 : Math.round(e.l / 3.8), b = e.l / n, mid = 0.86 * M / b, y = (h) => base + h * M, pane = (sill) => [-1, 1].map((q) => ({ at: q * mid, w: 1.32, h: 1.3, sill, in: 0.12, frame: 0xe2ddd0, tint: 0xc3d9cc }))
    k.zone(e, y(-0.3), y(3.6), { type: 'arcade', ...wall, in: 2.2, lintel: 0.02, soffit: 0xd8d3c6, col: { every: b * 1.6 / 2, w: 0.78, hex: pier, round: true }, back: { col: 1.55, lines: [0.64, 0.82], frame: 0xd6d9da, tint: 0x9fa9ac } })
    k.zone(e, y(3.6), y(4.45), { mat: 'paint', hex: white }); k.zone(e, y(4.45), y(7.3), { type: 'open', ...wall, count: n, margin: 0, storey: 2.85, win: pane(1.42) }); k.zone(e, y(7.3), y(7.55), { mat: 'paint', hex: 0xe2ddd0 }); k.zone(e, y(7.55), y(high), { type: 'open', ...wall, count: n, margin: 0, storey: 2.3, win: pane(0.12) })
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * b; k.on(e, u, y((4.45 + high) / 2), 0.03, 0.27, (high - 4.45) * M, 0.06, 0xe2ddd0, 'frl'); for (const h of [4, 7.42]) k.on(e, u, y(h), 0.05, 0.24, 0.24, 0.06, 0x47605a, 'frltu') }
    k.edges.push(Object.assign(e, { id, y0: base, y1: y(high), base, floor: 3.9 * M, level: 0, bays: n })); e.bw = b
    const doors = faces(e) === 'S' ? [e.l - 3.9, e.l - 2.75] : e.l < 6 ? [1.35, 3.5] : [3.2]
    for (const u of doors) { k.on(e, u, base + 0.72, -1.34, 1.08, 1.5, 0.08, 0xe4e6e6, 'frlt'); for (const q of [-1, 1]) k.pane(e, u + q * 0.26, base + 0.76, -1.29, 0.4, 1.2, 'lobby') }
  }
  // A drum of glass block holds the stair on the east side.
  k.lathe(unionCourt.drum[0], unionCourt.drum[1], [[1.3, base - 0.3], [1.3, base + high * M]], 0xb4c6c6, 28); for (let i = 1; i < 16; i++) k.lathe(unionCourt.drum[0], unionCourt.drum[1], [[1.31, base + i * 0.39], [1.31, base + i * 0.39 + 0.045]], 0xe6ecea, 28)
  const sign = top.find((e) => faces(e) === 'S'); letters(k, sign, span(sign, 797.6, 797.6)[0], base + (high + 0.66) * M, 0.12, 9.4, 0.62, 'MEMORIAL UNION', 0xcfd0cc)
  // Black perforated steel wraps the open stair between the two halls, with a pale screen at its foot.
  on(rect(802.1, 1242.2, 808, 1247.3), 0, 13.7, () => [{ mat: 'perf', hex: 0x3b3738 }], { roof: 0x4a4748, parapet: { h: 0.1, hex: 0x232122 } })
  for (const e of k.sides([rect(802.1, 1242.2, 808, 1247.3)])) { const n = Math.round(e.l / 1.45); for (let i = 0; i <= n; i++) k.on(e, i * e.l / n, base + 6.85 * M, 0.05, 0.1, 13.7 * M, 0.1, 0x201e1f, 'frl'); for (let i = 1; i < 6; i++) k.on(e, e.l / 2, base + i * 2.3 * M, 0.05, e.l, 0.1, 0.1, 0x201e1f, 'ftu') }
  P(rect(802.3, 1236.6, 806, 1242.2), 2.3, () => [{ mat: 'perf', hex: sheet }])
  // South-west block: brick floats on mosaic columns in front of cast coffered walls, and comes down to the ground on the south.
  const lower = 4.6, west1 = 768.8
  float(k, id, rect(756, 1250.8, west1, 1276.4), base, lower, 9.8, () => [{ h: 0.4, mat: 'paint', hex: green }, wall], { roof, soffit: 0xe8e2d4, parapet: cap.parapet })
  P(rect(west1, 1250.8, 781.8, 1276.4), 9.8, (e) => faces(e) === 'S' ? [{ h: 1.9, ...wall }, { type: 'open', ...wall, storeys: 2, storey: 2.35, count: 7, skip: (i) => i > 3, win: { w: 0.8, h: 1.35, sill: 0.3, in: 0.14, rows: [0.5], frame: 0xd9d4c8, sillHex: 0xcfae86 } }, wall] : [wall])
  on(rect(762, 1261.2, 774, 1269.6), 9.8, 15.2, () => [wall], { deck: { h: 3.6, w: 0.35, hex: 0xc9ad88 } }); on(rect(757, 1258.6, 762.6, 1261.7), 9.8, 15)
  for (const [x, z, w, d, h] of [[765, 1265.4, 3, 5.4, 12], [769.6, 1265.4, 3.4, 5, 13], [772.4, 1264.6, 1.6, 3, 12.6]]) { k.box(x, base + (11.4 + h) / 2 * M, z, w, (h - 11.4) * M, d, 0x9aa3a4); k.box(x, base + (h + 0.15) * M, z, w * 0.6, 0.3 * M, d * 0.5, 0x5d6466) }
  const inner = k.sides([rect(757.9, 1252.7, west1, 1274.1)])
  for (const e of inner) {
    k.face(e, 0, e.l, base - 0.3, base + lower * M, 'paint', 0xd8c6a4)
    if (faces(e) === 'E' || faces(e) === 'N') continue
    const n = Math.round(e.l / 0.82), w = e.l / n, h = lower * M / 4
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
      const u = (i + 0.5) * w, y = base + (j + 0.5) * h, a = w * 0.44, b = h * 0.45, c = w * 0.24, d = h * 0.33, q = (x, z, o) => k.P(e, u + x, y + z, o)
      // Each cast unit is a shallow funnel around a dark slot.
      for (const [p0, p1, r1, r0, sh] of [[[-a, -b], [a, -b], [c, -d], [-c, -d], 1.04], [[a, -b], [a, b], [c, d], [c, -d], 0.86], [[a, b], [-a, b], [-c, d], [c, d], 0.7], [[-a, b], [-a, -b], [-c, -d], [-c, d], 0.95]]) k.quad('paint', q(...p0, 0.16), q(...p1, 0.16), q(...r1, 0.03), q(...r0, 0.03), 0xdccbaa, [0, 0, 1, 1], sh)
      if ((i + j) % 3 === 0) k.on(e, u + c * 0.3, y, 0.035, 0.07, d * 1.3, 0.02, dark, 'f')
    }
  }
  const col = (x, z) => { k.lathe(x, z, [[0.33, base - 0.3], [0.33, base + lower * M]], 0x7b6a3e, 14); for (let i = 1; i < 15; i++) k.lathe(x, z, [[0.338, base + i * 0.19], [0.338, base + i * 0.19 + 0.05]], i % 2 ? 0x4f4630 : 0xa08a4c, 14) }
  for (const z of [1251.4, 1255.6, 1259.6, 1264, 1268.4, 1272.6, 1275.8]) col(756.6, z)
  for (const x of [761.6, 766.6]) col(x, 1275.8)
  // Tall framed windows standing out from the brick, over the west and south doors.
  const frame = (e, u, w, nx) => {
    const y0 = base + 4.75 * M, y1 = base + 10.35 * M, hex = 0xe6e0d2, ny = 6
    for (const s of [-1, 1]) k.on(e, u + s * (w - 0.18) / 2, (y0 + y1) / 2, 0.42, 0.18, y1 - y0, 0.94, hex); for (const y of [y0 + 0.09, y1 - 0.09]) k.on(e, u, y, 0.42, w, 0.18, 0.94, hex); k.on(e, u, (y0 + y1) / 2, 0.03, w - 0.2, y1 - y0 - 0.2, 0.04, dark, 'f')
    const W = w - 0.36, H = y1 - y0 - 0.36, a = u - W / 2, b = y0 + 0.18
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) k.glazed(e, a + (i * W) / nx, a + ((i + 1) * W) / nx, b + (H * j) / ny, b + (H * (j + 1)) / ny, 0.5, 0xdccba4, i, j)
    for (let i = 1; i < nx; i++) k.on(e, a + (i * W) / nx, b + H / 2, 0.58, 0.07, H, 0.18, dark, 'frl'); for (let j = 1; j < ny; j++) k.on(e, u, b + (H * j) / ny, 0.56, W, 0.06, 0.14, dark, 'ftu')
  }
  const up = (n) => k.edges.filter((e) => e.id === id && faces(e) === n && Math.abs(e.y0 - base - lower * M) < 0.01)[0], W = up('W'), S = up('S')
  frame(W, span(W, 1261.8, 1261.8, 1)[0], 2.4, 6); frame(S, span(S, 768, 768)[0], 1.45, 4)
  // Below each window: a white hood with turned-down ends over the doors.
  const porch = (e, u, name, w) => { const y = base; for (const s of [-1, 1]) k.on(e, u + s * w / 2, y + 2.15, 0.9, 0.2, 0.75, 1.9, 0xe6e0d2); k.on(e, u, y + 2.5, 0.9, w + 0.2, 0.2, 1.9, 0xe6e0d2); k.entrance(e, u, { name, wide: w * 0.86, high: 2, canopy: 0, lamps: false, frame: dark, sign: { out: 1.88, lift: 0.62, w: w * 0.8, h: 0.24, fg: '#5a3a26', bg: '#e6e0d2' } }) }
  const west = inner.find((e) => faces(e) === 'W'), south = inner.find((e) => faces(e) === 'S')
  porch({ ...west, id }, span(west, 1261.8, 1261.8, 1)[0], 'WEST ENTRANCE', 3); porch({ ...south, id }, span(south, 767.6, 767.6)[0], '', 1.9)
  // A second pair of doors in dark glass further along the west side.
  { const u = span(west, 1268.2, 1268.2, 1)[0]; k.on(west, u, base + 1.4, 0.2, 2.5, 2.8, 0.12, 0x2c2f33, 'frlt'); k.on(west, u, base + 0.95, 0.28, 1.3, 1.9, 0.06, 0xe4e6e6, 'frlt'); for (const q of [-1, 1]) k.pane(west, u + q * 0.31, base + 0.95, 0.33, 0.48, 1.6, 'lobby') }
  part(k, id, rect(760, 1247.8, 781.2, 1251), base, 9.8, () => [{ h: 4.4, type: 'curtain', col: 1.5, frame: dark }, wall], cap)
  // The plaza basins: bronze plate filled to the rim, a low drum in the middle that spills over, and a ring of pebbles.
  for (const [x, z] of plazaBasins) { const y = elevation(x, z), bronze = 0x8d6c3f; k.lathe(x, z, [[2.45, y + 0.02], [1.78, y + 0.03]], 0x8f8c86, 32); k.lathe(x, z, [[1.78, y - 0.3], [1.78, y + 0.52], [1.52, y + 0.52], [1.52, y + 0.4]], bronze, 32); k.lathe(x, z, [[1.52, y + 0.45], [0, y + 0.45]], 0x4d5f5a, 32); k.lathe(x, z, [[0.64, y + 0.4], [0.64, y + 0.82], [0.56, y + 0.85], [0, y + 0.83]], 0x9ea7a6, 24) }
  // Blue lounge chairs beside the first basin.
  for (const [x, z, a] of [[802.6, 1280.4, 0.5], [803.4, 1281.3, 0.7], [804.1, 1282.3, 0.9]]) {
    const y = elevation(x, z), c = Math.cos(a), s = Math.sin(a), q = (l, h, w) => [x + c * l - s * w, y + h, z + s * l + c * w], line = [[-0.62, 0.2], [-0.3, 0.3], [0.12, 0.2], [0.55, 0.62]]
    for (let i = 0; i < 3; i++) { const [l0, h0] = line[i], [l1, h1] = line[i + 1]; for (const t of [0, 0.07]) { const v = [q(l0, h0 - t, 0.22), q(l1, h1 - t, 0.22), q(l1, h1 - t, -0.22), q(l0, h0 - t, -0.22)]; k.quad('paint', ...(t ? v.reverse() : v), 0x4f86c6) } }
    k.box(x - c * 0.1, y + 0.08, z - s * 0.1, 0.5, 0.18, 0.4, 0x4f86c6)
  }
  // Red standpipes of the fire supply against the south wall.
  { const q = up('S') && { a: [west1, 1276.4], t: [1, 0], n: [0, 1], l: 13 }, y = elevation(772, 1277.4), hex = 0xa5432f; k.on(q, 3.4, y + 0.3, 0.62, 0.34, 0.6, 0.34, hex); k.on(q, 3.4, y + 0.72, 0.62, 0.2, 0.3, 0.2, hex); for (const u of [4, 4.4, 4.8]) { k.on(q, u, y + 0.24, 0.62, 0.12, 0.48, 0.12, hex); k.on(q, u, y + 0.5, 0.62, 0.2, 0.1, 0.2, hex) } k.on(q, 4.1, y + 0.16, 0.62, 1.8, 0.12, 0.12, hex) }
  // Everyday west door into the food court wing, where the map puts the building's entrance.
  door(k, [id], 'mu', { name: '', wide: 3, high: 2.1, canopy: green, frame: dark })
  // North entrance. The paired aluminium leaves sit between the canopy posts.
  const F = k.edges.find((e) => e.id === id && faces(e) === 'N' && Math.abs(e.mid[1] - 1209.3) < 0.2 && Math.abs(e.mid[0] - 771) < 1), y = base + 4.55 * M, folds = 5, [c0] = span(F, 767.1, 776.7), cl = 9.6, w = cl / folds, deep = 2.4, cm = c0 + cl / 2
  for (let i = 0; i < folds; i++) for (const s of [0, 1]) {
    const u0 = c0 + (i + s / 2) * w, u1 = u0 + w / 2, a = y + (s ? 0.42 : 0), b = y + (s ? 0 : 0.42), q = (u, h, o) => k.P(F, u, h, o)
    k.quad('paint', q(u0, a + 0.1, deep), q(u1, b + 0.1, deep), q(u1, b + 0.1, 0), q(u0, a + 0.1, 0), 0xb9b4a6); k.quad('paint', q(u0, a, 0), q(u1, b, 0), q(u1, b, deep), q(u0, a, deep), 0x7d7666)
    k.quad('paint', q(u0, a - 0.02, deep + 0.01), q(u1, b - 0.02, deep + 0.01), q(u1, b + 0.14, deep + 0.01), q(u0, a + 0.14, deep + 0.01), 0xaeb0aa)
    for (let rib = 1; rib < 6; rib++) {
      const t = rib / 6
      k.on(F, u0 + (u1 - u0) * t, a + (b - a) * t - 0.016, deep / 2, 0.025, 0.04, deep, 0x555853)
    }
  }
  for (let i = 0; i <= folds; i++) k.on(F, c0 + i * w, base + 2.27 * M, 0.35, 0.16, 4.54 * M, 0.16, green)
  k.on(F, cm, y + 0.58, deep - 0.25, cl * 0.92, 0.07, 0.1, white)
  letters(k, F, cm, y + 0.66, deep - 0.22, cl * 0.88, 0.7, 'MEMORIAL UNION', 0xf4f2ec)
  const aluminium = 0xbfc2bf
  for (let i = 0; i < folds; i++) {
    const mid = c0 + (i + 0.5) * w
    // A continuous transom and narrow vertical lights let the glazing read as one wall.
    k.on(F, mid, base + 1.5, 0.18, w - 0.15, 0.065, 0.06, aluminium)
    for (const s of [-1, 1]) {
      const u = mid + s * 0.325
      k.pane(F, u, base + 0.77, 0.18, 0.59, 1.34, 'lobby')
      for (const side of [-1, 1]) k.on(F, u + side * 0.306, base + 0.76, 0.2, 0.038, 1.45, 0.044, aluminium)
      k.on(F, u, base + 0.075, 0.2, 0.64, 0.12, 0.04, aluminium)
      k.on(F, mid + s * 0.1, base + 0.68, 0.245, 0.022, 0.35, 0.035, 0x414747)
    }
  }
}
// ---- Coor Hall: a blue glass box on round columns, raw concrete stairs and sloping walls ----
function coor(k, rows) {
  const id = 12350155, wing = 900000030, base = ground(rows[id][0][1][0]), conc = 0xd3cdc2, white = 0xe9e8e6, frame = 0x4a6f8c, lift = 6.2, top = 27
  const blue = [0x6fb4dc, 0x4f97c8, 0x86c4e2, 0x3f82b4, 0x5aa6cf, 0x9bd0e6], box = rect(575.4, 1111, 645.2, 1126.2)
  const out = float(k, id, box, base, lift, top, () => [], { roof: 0xcfccc4, soffit: 0xc9c2b5, parapet: { h: 0.5, w: 0.25, hex: 0x7ba4bd } })
  const pick = (a, b) => { const v = Math.sin(a * 12.99 + b * 78.2) * 43758.5; return v - Math.floor(v) }
  for (const e of out) {
    const cols = Math.round(e.l / (1.55 * M)), w = e.l / cols, rows = 7, h = (top - lift) * M / rows, y0 = base + lift * M
    for (let j = 0; j < rows; j++) {
      // Each storey is a tall row of panes over a short one, in shuffled blues.
      for (let i = 0; i < cols; i++) for (const [a, b, r] of [[0, 0.34, 0], [0.34, 1, 1]]) k.glazed(e, i * w, (i + 1) * w, y0 + (j + a) * h, y0 + (j + b) * h, 0, blue[Math.floor(pick(i + e.i * 31, j * 2 + r) * 6)], i * 3 + r, j * 7)
      k.on(e, e.l / 2, y0 + j * h, 0.05, e.l, 0.1, 0.1, frame, 'ftu'); k.on(e, e.l / 2, y0 + (j + 0.34) * h, 0.03, e.l, 0.04, 0.06, frame, 'ftu')
    }
    for (let i = 0; i <= cols; i++) k.on(e, i * w, y0 + (top - lift) * M / 2, 0.03, 0.045, (top - lift) * M, 0.06, frame, 'frl')
  }
  // Open ground floor: columns near the edge, glazed lobby set far back.
  for (const e of k.sides([rect(579, 1115, 632, 1126)])) k.zone(e, base - 0.2, base + lift * M, { type: 'curtain', rows: 1, col: 1.6, lines: [0.55], frame: 0x6d7174 })
  for (let x = 578; x < 645; x += 5.6) for (const z of [1112.6, 1124.7]) k.post(x, z, elevation(x, z) - 0.2, base + lift * M, 0.42, conc, 16)
  k.post(643.6, 1118.6, elevation(643.6, 1118.6) - 0.2, base + lift * M, 0.42, conc, 16)
  // South side: white metal walls behind the glass, the concrete lift tower with louvred slots and two lower steps.
  const metal = [{ h: 6, mat: 'concrete', hex: conc }, { mat: 'panel', hex: white, bands: { h: 0.1, out: 0.02, hex: 0x8d9296, first: 1 } }], pale = { roof: 0xdad7d0, parapet: { h: 0.25, hex: white } }
  part(k, id, rect(603.4, 1126, 621.4, 1130.8), base, 27.1, () => metal, pale); part(k, id, rect(610.3, 1130.8, 621.4, 1134.3), base, 22, () => metal, pale); part(k, id, rect(603, 1130.8, 610.3, 1135), base, 24.9, () => [{ mat: 'concrete', hex: conc }], { roof: conc, parapet: { h: 0.2, hex: conc } })
  part(k, id, rect(604.5, 1127.4, 610.4, 1135.2), base, 30.9, (e) => [{ h: 6, mat: 'concrete', hex: conc }, { type: 'open', mat: 'concrete', hex: conc, storey: 4.4, count: e.l > 5 ? 2 : 1, win: { w: 3.6, h: 2.7, sill: 0.9, in: 0.5, cols: 5, bar: 0.22, frame: conc, tint: 0x4e5357, reveal: 0xbdb6aa } }], { roof: conc, parapet: { h: 0.3, hex: conc } })
  part(k, id, rect(586.4, 1106.7, 589.4, 1111.2), base, 31, () => [{ mat: 'concrete', hex: conc }], { roof: conc, parapet: { h: 0.2, hex: conc } })
  // Open steel stairs in the two corners beside them, with the metal wall behind.
  for (const [x0, x1] of [[597.2, 603.4], [621.4, 627.6]]) {
    const S = { a: [x0, 1126.2], t: [1, 0], n: [0, 1], l: x1 - x0 }; k.zone(S, base, base + 27.1 * M, metal[1])
    for (let j = 0; j < 7; j++) { const y = base + (3.6 + j * 3.4) * M; k.on(S, S.l / 2, y, 2, S.l, 0.16, 3.9, 0x4a4b4c, 'fbtu'); for (const h of [0.35, 0.65]) k.on(S, S.l / 2, y + h, 3.9, S.l, 0.04, 0.04, 0x3b3c3d); k.bar(S, 0.6, y - 3.4 * M, S.l - 0.6, y, 2.6, 0.2, 1, 0x3f4041, 'fbtu') }
    for (const u of [0.15, S.l - 0.15]) k.on(S, u, base + 13.5 * M, 3.85, 0.2, 27 * M, 0.2, 0x3b3c3d)
  }
  // North stair: a raw concrete blade, white panels, and open flights with railings.
  const N = out.find((e) => faces(e) === 'N'), [n0, n1] = span(N, 621, 627)
  k.on(N, n0 + 0.4, base + 13.8 * M, 1, 0.5, 27.6 * M, 2, conc); k.on(N, n1 - 0.4, base + 14.4 * M, 1, 0.8, 28.8 * M, 2, white)
  for (let j = 0; j < 7; j++) { const y = base + (3.6 + j * 3.2) * M; k.on(N, (n0 + n1) / 2, y, 1, n1 - n0 - 1.2, 0.16, 1.9, 0x5d5c5a); for (const h of [0.3, 0.6]) k.on(N, (n0 + n1) / 2, y + h, 1.95, n1 - n0 - 1.2, 0.04, 0.04, 0x3b3c3d); k.bar(N, n0 + 1, y - 3.2 * M, n1 - 1, y, 1.4, 0.2, 0.9, 0x4c4b49, 'fbtu') }
  // Lecture halls: board-marked concrete under one roof plane that climbs away from the glass to the south.
  const plane = (z) => (5 + 0.187 * (z - 1126)) * M, wall = (x0, z0, x1, z1, over = 0.55) => {
    const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 3)), nx = (z1 - z0) / l, nz = -(x1 - x0) / l
    for (let i = 0; i < n; i++) {
      const f = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [a, b] = [f(i / n), f((i + 1) / n)], ya = plane(a[1]) + over * M, yb = plane(b[1]) + over * M, bot = Math.min(elevation(...a), elevation(...b)) - 0.4, t = 0.22
      k.quad('wall concrete', [a[0], bot, a[1]], [b[0], bot, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]], conc, [i, 0, i + 1, (ya - bot) / 3])
      k.quad('paint', [a[0], ya, a[1]], [b[0], yb, b[1]], [b[0] + nx * t, yb, b[1] + nz * t], [a[0] + nx * t, ya, a[1] + nz * t], 0xdedad1); k.quad('paint', [b[0] + nx * t, yb - 0.6, b[1] + nz * t], [a[0] + nx * t, ya - 0.6, a[1] + nz * t], [a[0] + nx * t, ya, a[1] + nz * t], [b[0] + nx * t, yb, b[1] + nz * t], conc)
    }
  }
  const deck = (x0, z0, x1, z1) => k.quad('paint', [x0, plane(z1), z1], [x1, plane(z1), z1], [x1, plane(z0), z0], [x0, plane(z0), z0], 0xd8d3c9), loop = (...p) => p.forEach((a, i) => wall(...a, ...p[(i + 1) % p.length]))
  deck(576.4, 1126.1, 597.2, 1132.8); deck(576.4, 1132.8, 588.2, 1134.4); deck(576.4, 1134.4, 610.3, 1141.4); loop([576.4, 1141.4], [610.3, 1141.4], [610.3, 1134.4], [588.2, 1134.4], [588.2, 1132.8], [597.2, 1132.8], [597.2, 1126.1], [576.4, 1126.1])
  deck(615.5, 1134.4, 638.2, 1141.4); loop([615.5, 1141.4], [638.2, 1141.4], [638.2, 1134.4], [615.5, 1134.4]); deck(628.9, 1126.4, 638.2, 1132.5); loop([628.9, 1132.5], [638.2, 1132.5], [638.2, 1126.4], [628.9, 1126.4])
  // The long east wall runs on across the passage between them and carries the name.
  wall(638.25, 1134.5, 638.25, 1132.4); wall(637.7, 1132.4, 637.7, 1134.5)
  const sg = { a: [638.25, 1141.4], t: [0, -1], n: [1, 0], l: 15 }, sy = elevation(638.4, 1138) + 1.75
  letters(k, sg, 4.3, sy, 0.05, 6.4, 0.42, 'LATTIE F COOR HALL', 0xd9dadb); letters(k, sg, 4.3, sy + 0.55, 0.05, 6.2, 0.22, 'ARIZONA STATE UNIVERSITY', 0xc9cacb)
  k.on(sg, 13.2, elevation(638.4, 1128) + 0.75, 0.04, 0.75, 1.5, 0.08, 0x8c7a5c, 'frlt'); k.pane(sg, 13.2, elevation(638.4, 1128) + 0.75, 0.09, 0.6, 1.35, 'lobby')
  const E = out.find((e) => faces(e) === 'E')
  const s = place('COOR'), f = k.facing([id], s.x, s.y); if (f) k.entrance(...f, { name: nameOf('COOR'), wide: 4, canopy: conc, frame: 0x5b5f61, sign: { fg: '#3d4042', bg: '#d8d3c8' } })
  // Row of squat concrete bollards along the walk.
  for (let i = 0; i < 8; i++) { const x = 647, z = 1112.5 + i * 1.9; if (clear(x, z, 0.3)) k.post(x, z, elevation(x, z), elevation(x, z) + 0.42, 0.28, conc, 12) }
  return E
}

// ---- Fulton Center: brick grid, sheer glass to the south, and a wide floating roof ----
function fulton(k, rows) {
  const id = 18100432, ring = rows[id][0][1][0], base = ground(ring), brick = 0xd08662, frame = 0x4f7672, sea = 0xa5d2cc, metal = 0xc9c8c3, top = 25.4
  const plan = fultonWalls, sq = { w: 2.5, h: 2.2, sill: 0.95, in: 0.3, cols: 2, rows: [0.68], frame, tint: sea, reveal: 0xa9654a }
  part(k, id, plan, base, top, (e) => {
    const notch = (e.mid[0] < 770 && e.mid[1] > 926) && faces(e) !== 'S' || (faces(e) === 'S' && e.l < 20)
    if (notch) return [{ h: 4.4, type: 'curtain', col: 1.5, frame, tint: sea }, { type: 'curtain', col: 1.5, storey: 4.1, frame, tint: sea, spandrel: { h: 1, hex: 0xa9b7b3 } }]
    if (faces(e) === 'S') return [{ h: 4.4, type: 'arcade', mat: 'brick', hex: brick, in: 2, col: { every: 8, w: 1.4 }, back: { col: 1.6, frame, tint: sea } }, { type: 'curtain', col: 1.6, storey: 3.6, lines: [0.33], frame: 0x55707e, tint: 0x9fc4da, mw: 0.05, out: 0.06 }]
    return [{ h: 4.4, type: 'open', mat: 'brick', hex: brick, bay: 4.4, storey: 4.4, win: { ...sq, w: 2.6, h: 3.7, sill: 0.1, in: 0.9 } }, { h: 17.6, type: 'open', mat: 'brick', hex: brick, bay: 4.4, storey: 4.4, win: sq, bands: { h: 0.12, out: 0.05, hex: 0xb06a4c, first: 1 } }, { type: 'curtain', col: 1.5, frame, tint: sea, lines: [0.4] }]
  }, { roof: 0xdedbd4, parapet: { h: 0.4, hex: metal } })
  // Roof plate, held above the top storey and reaching far past the walls. Its edge is the mapped outline.
  const y = base + (top + 0.6) * M, X = [752.2, 797.9], Z = [909.7, 938.6]
  const plate = (x0, z0, x1, z1) => { k.box((x0 + x1) / 2, y + 0.3, (z0 + z1) / 2, x1 - x0, 0.6, z1 - z0, metal) }
  // Seven square openings let the sun through the north overhang.
  const holes = [757.5, 763.3, 769.1, 774.8, 780.5, 786.2, 791.9], s0 = 0.75
  plate(X[0], Z[0], X[1], 910); plate(X[0], 911.5, X[1], 927.5)
  for (let i = 0; i <= holes.length; i++) plate(i ? holes[i - 1] + s0 : X[0], 910, i < holes.length ? holes[i] - s0 : X[1], 911.5)
  // Four strips leave the opening over the corner court.
  plate(760.5, 927.5, X[1], Z[1]); plate(X[0], 927.5, 755.4, Z[1]); plate(755.4, 935.5, 760.5, Z[1])
  k.box(774.8, y + 0.66, 920, 32.4, 0.16, 8.4, 0xe4e1da); k.box(777.8, y + 0.66, 927.4, 26, 0.16, 6.4, 0xe4e1da)
  // Free glass wing that carries the south wall past the court.
  const S = { a: [755.4, 936.4], t: [1, 0], n: [0, 1], l: 7 }, B = { a: [762.4, 936.36], t: [-1, 0], n: [0, -1], l: 7 }
  for (const e of [S, B]) k.zone(e, base + 7 * M, y, { type: 'curtain', col: 1.6, storey: 3.6, lines: [0.33], frame: 0x55707e, tint: 0x9fc4da, mw: 0.05, out: 0.06 })
  k.post(754.4, 935.8, elevation(754.4, 935.8) - 0.2, y, 0.2, 0x8f9a9c, 12)
  // Rooftop rooms, from the June 2025 aerial.
  for (const [x0, z0, x1, z1, h] of [[771.7, 920.4, 777.4, 926.3, 2.2], [777.4, 920.4, 787.7, 926.3, 1.5]]) k.box((x0 + x1) / 2, y + 0.6 + h / 2, (z0 + z1) / 2, x1 - x0, h, z1 - z0, 0xd9d5cc)
  door(k, [id], 'FULTN', { wide: 6, high: 2.4, frame, canopy: metal, sign: { fg: '#f6efe2', bg: '#6d3b2a' } })
}

// ---- School of Human Evolution and Social Change: two buff brick wings round an east court ----
// Roofs, court, stair and planters from the laser survey of 2020-21, the court front from ASU's photo, the south side from
// Street View of March 2017; the north side repeats it (seen in a photo there), the west side is estimated.
function evolution(k, rows) {
  const id = 29216912, H = (h) => h * M, brick = 0xe4b785, cream = 0xeadfc6, trim = 0xe6d5ac, line2 = 0xc99a68, sash = 0xd9dad6, foot = 4.1, eaves = 13.2, roof = 14.6
  const ring = [[701.6, 1027.9], [708.3, 1027.9], [708.3, 1027.55], [724.1, 1027.55], [724.1, 1027.9], [729.1, 1027.9], [729.1, 1036.1], [718.4, 1036.1], [718.4, 1045.8], [729.1, 1045.8], [729.1, 1053.7], [724.1, 1053.7], [724.1, 1054.05], [708.3, 1054.05], [708.3, 1053.7], [701.6, 1053.7], [701.6, 1045.9], [704.3, 1045.9], [704.3, 1036.3], [701.6, 1036.3]]
  const S = volume(k, id, ring, 0, 0.3, roof, () => ({ type: 'none' }), { roof: 0xe9dfca, rim: { h: 0.12, w: 0.4, out: 0.06, hex: 0xd9b487 } })
  const long = [703.2, 704.9, 706.7, 710.1, 711.5, 712.75, 714, 715.2, 716.8, 717.95, 719.15, 720.4, 721.75, 725.15, 726.4, 727.7], glass = { frame: sash, cols: 2, bar: 0.08, tint: 0x66757c, in: 0.2, reveal: 0xd2a978, rows: [] }
  for (const e of S) {
    const f = faces(e), portico = f === 'E' && e.a[0] < 720, court = e.l > 9 && !portico && (Math.abs(e.a[1] - 1036.1) < 0.1 || Math.abs(e.a[1] - 1045.8) < 0.1)
    const spots = e.l < 1 ? [] : court ? [728.2, 726.95, 725.7, 724.4, 723.1, 721.8].map((x) => along(e, x, e.a[1])) : 'NS'.includes(f) ? long.map((x) => along(e, x, e.a[1])).filter((u) => u > 0.6 && u < e.l - 0.6) : portico ? [] : Array.from({ length: Math.round(e.l / 1.65) }, (_, i, a = Math.round(e.l / 1.65)) => e.l / 2 + (i - (a - 1) / 2) * 1.2)
    const hall = 'NSEW'.includes(f) && e.l < 5 && f === 'W' ? [] : spots, w = court ? 1.2 : 1.45
    // Cream base with deep-set windows, buff brick with two storeys of tall windows, a double line of brick and a stepped cornice.
    pierce(k, e, H(0.3), H(foot), 'stucco', cream, court || portico ? [] : hall.map((u) => ({ u: u / M, w: 1.2, v: [[1.35, 3.2]] })), { ...glass, cols: 1, in: 0.35, tint: 0x3f4648, frame: 0x5c564c, reveal: cream })
    k.on(e, e.l / 2, H(foot + 0.04), 0.02, e.l + 0.04, H(0.1), 0.05, 0xd8c6a2, 'ftu')
    const v = [[4.85 - foot, 7.05 - foot], [9 - foot, 11.2 - foot]]
    const extra = portico ? [[1045.35, 0.75, [v[1][0] - 0.2, v[1][1] - 0.35]], [1036.55, 0.75, [v[1][0] - 0.2, v[1][1] - 0.35]], ...[1043.73, 1041, 1038.35].map((z) => [z, 2.05, [8.65 - foot, 11 - foot]])].map(([z, wide, o]) => ({ u: along(e, 718.4, z) / M, w: wide, v: z === 1043.73 || z === 1038.35 ? [[0.02, 6.45 - foot], o] : z === 1041 ? [[0.02, 6.95 - foot], o] : [o] })) : []
    pierce(k, e, H(foot), H(roof), 'brick', brick, portico ? extra : hall.map((u, i) => ({ u: u / M, w, v, o: { cols: (i * 7 + e.i) % 5 < 2 ? 2 : 1 } })), glass)
    for (const u of hall) for (const [lo, hi] of v) { k.on(e, u, H(foot + lo) - 0.04, 0.03, w * M + 0.12, 0.08, 0.08, 0xcfa271, 'frltu'); k.on(e, u, H(foot + hi) + 0.05, 0.012, w * M + 0.14, 0.07, 0.03, line2, 'ftu') }
    for (const y of [12, 12.22]) k.on(e, e.l / 2, H(y), 0.015, e.l + 0.03, 0.05, 0.035, line2, 'ftu')
    for (const [lo, hi, out] of [[eaves, 13.42, 0.09], [13.42, 13.66, 0.2], [13.66, 13.9, 0.36]]) k.on(e, e.l / 2, H((lo + hi) / 2), out / 2, e.l + (court ? 0.02 : out * 2), H(hi - lo), out, trim, 'frltu')
    if (portico) front(k, e, { H, trim, brick, cream })
  }
  // Attic behind the pediment and the two white plant rooms.
  volume(k, id, [[713.5, 1035.9], [718.3, 1035.9], [718.3, 1046], [713.5, 1046]], 0, 13.9, 17.6, () => ({ mat: 'brick', hex: brick }), { roof: 0xe9dfca, level: 1, rim: { h: 0.12, w: 0.3, out: 0.06, hex: 0xd9b487 } })
  for (const [x0, z0, x1, z1] of [[711.5, 1032, 716.8, 1035.2], [713.4, 1047, 718.3, 1050.1]]) volume(k, id, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0, 14.3, 17.25, () => ({ mat: 'panel', hex: 0xf0efea }), { roof: 0xf4f3ee, level: 1 })
  builtGround(k, 'Human Evolution', { wall: (d) => d.top?.[4] === 'block' && d.top[5] > 4 ? 0xe9d7b5 : cream, mat: 'stucco', low: 0xcdb9a4, tread: 0xa9a49a, edge: undefined, rails: false, rim: 9 })
}
// Court front: four engaged columns, frieze, cornice and pediment over the doors, lamps and the cheeks of the stair.
function front(k, e, { H, trim, brick, cream }) {
  const at = (z) => along(e, 718.4, z), mid = at(1041), stone = 0xeedfb8, half = 4.75
  for (const z of [1045.07, 1042.38, 1039.69, 1037]) { const [x, , y] = k.P(e, at(z), 0, 0.14); k.lathe(x, y, [[0.36, H(3.6)], [0.36, H(3.75)], [0.29, H(3.9)], [0.255, H(4)], [0.255, H(7)], [0.215, H(13.3)], [0.27, H(13.4)], [0.33, H(13.6)], [0.33, H(13.8)]], stone, 16) }
  k.on(e, mid, H(14.5), 0.22, half * 2 - 0.35, H(1.4), 0.44, 0xe3c79b, 'frlu'); k.on(e, mid, H(14.1), 0.23, half * 2 - 0.33, 0.05, 0.46, trim, 'fu')
  for (const [lo, hi, o] of [[15.15, 15.32, 0.5], [15.32, 15.55, 0.66]]) k.on(e, mid, H((lo + hi) / 2), o / 2, half * 2 + (o - 0.5) * 2, H(hi - lo), o, trim, 'frltu')
  const top = 17.45, P = (u, h, w) => k.P(e, mid + u, H(h), w)
  k.quad('wall brick', P(-half + 0.4, 15.55, 0.4), P(half - 0.4, 15.55, 0.4), P(0, top - 0.25, 0.4), P(0, top - 0.25, 0.4), brick, [0, 0, 5, 1])
  for (const s of [-1, 1]) k.bar(e, s < 0 ? mid - half - 0.1 : mid, H(s < 0 ? 15.6 : top), s < 0 ? mid : mid + half + 0.1, H(s < 0 ? top : 15.6), 0.33, 0.16, 0.7, trim, 'fbtu')
  // White double doors with side leaves and a transom, one lamp on each side.
  const [u0, u1] = [mid - 0.82, mid + 0.82]
  k.glazed(e, u0, u1, H(3.62), H(6.9), 0.03, 0xc9a765, 2); for (const u of [u0 + 0.05, mid - 0.42, mid, mid + 0.42, u1 - 0.05]) k.on(e, u, H(4.9), 0.05, u === mid ? 0.1 : 0.09, H(2.6), 0.08, 0xf4f3ee, 'frl')
  for (const [y, t] of [[3.7, 0.1], [6.12, 0.1], [6.9, 0.09]]) k.on(e, mid, H(y), 0.05, u1 - u0, t, 0.08, 0xf4f3ee, 'ftu')
  for (const s of [-1, 1]) k.on(e, mid + s * 1.12, H(5.75), 0.12, 0.13, 0.26, 0.16, 0xffdf9a, 'frltu')
  // Sloping cheeks of the stair, and rails on the lower steps.
  for (const z of [1039.72, 1041.88]) { const c = line([719.6, z], [723.6, z]); for (const w of [-0.24, 0.24]) k.poly(w < 0 ? line([723.6, z], [719.6, z]) : c, w < 0 ? [[0, H(1.3)], [4, H(1.3)], [4, H(4)], [3.6, H(4)], [0.25, H(1.85)], [0, H(1.85)]] : [[0, H(1.3)], [4, H(1.3)], [4, H(1.85)], [3.75, H(1.85)], [0.4, H(4)], [0, H(4)]], 'stucco', cream, 0.24)
    k.quad('paint', [720, H(4), z + 0.24], [723.35, H(1.85), z + 0.24], [723.35, H(1.85), z - 0.24], [720, H(4), z - 0.24], 0xf3e9d2); k.box(719.8, H(3.99), z, 0.4, 0.02, 0.48, 0xf3e9d2); k.box(723.47, H(1.84), z, 0.25, 0.02, 0.48, 0xf3e9d2) }
  for (const z of [1039.6, 1042]) { const r = line([723.7, z], [726, z]); k.bar(r, 0, H(1.4) + 0.56, 1.1, H(1.4) + 0.56, 0, 0.035, 0.035, 0xb9b1a0, 'fbtu'); k.bar(r, 1.1, H(1.4) + 0.56, 2.25, H(0.6) + 0.56, 0, 0.035, 0.035, 0xb9b1a0, 'fbtu'); for (const [x, h] of [[723.72, 1.4], [724.8, 1.4], [725.95, 0.6]]) k.post(x, z, H(h), H(h) + 0.57, 0.02, 0xb9b1a0, 6) }
}

// ---- Music Building: Wesley Peters' ribbed drum, its brick wing, and the pink arcade on Gammage Parkway ----
function music(k, rows) {
  const id = 28822215, base = ground(rows[id][0][1][0]), clay = 0xe0a477, brick = 0xcf8560, buff = 0xdcc79f, roof = 0xcdb9a9, dark = 0x2c2a2e
  const cx = 526, cz = 1214, R = 12.9, N = 56, H = 20.6, skirt = 3.5, step = 4.02, top = 19.4
  // Half-moon openings hang below a straight line, each inside a raised lip.
  const moon = (e, u, y, w, r, hex, open) => {
    const n = 7, P = (t, s = 1) => [u - r * s * Math.cos(t), y - r * 0.62 * s * Math.sin(t)]
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI, b = ((i + 1) / n) * Math.PI, p = P(a), q = P(b), p2 = P(a, 1.32), q2 = P(b, 1.32)
      if (!open) k.quad('paint', k.P(e, p[0], y, w + 0.02), k.P(e, p[0], p[1], w + 0.02), k.P(e, q[0], q[1], w + 0.02), k.P(e, q[0], y, w + 0.02), dark)
      k.quad('paint', k.P(e, ...p2, w + 0.14), k.P(e, ...q2, w + 0.14), k.P(e, ...q, w + 0.14), k.P(e, ...p, w + 0.14), hex)
      k.quad('paint', k.P(e, ...p2, w), k.P(e, ...q2, w), k.P(e, ...q2, w + 0.14), k.P(e, ...p2, w + 0.14), hex, [0, 0, 1, 1], 0.72)
      k.quad('paint', k.P(e, ...p, w + 0.14), k.P(e, ...q, w + 0.14), k.P(e, ...q, w), k.P(e, ...p, w), hex, [0, 0, 1, 1], 1.05)
    }
  }
  const ring = Array.from({ length: N }, (_, i) => { const t = (i / N) * Math.PI * 2; return [cx + R * Math.sin(t), cz - R * Math.cos(t)] })
  const drum = k.sides([ring]), y0 = base + skirt * M, y1 = base + top * M
  for (const e of drum) {
    const u = e.l / 2, r = e.l * 0.4, n = 6, drop = 0.42
    // Lower hem and the open crown are both cut to the same curve.
    for (let i = 0; i < n; i++) {
      const f = (t, y, d) => y - d * Math.sin(Math.PI * t), a = i / n, b = (i + 1) / n
      k.quad('paint', k.P(e, a * e.l, f(a, y0, drop), 0), k.P(e, b * e.l, f(b, y0, drop), 0), k.P(e, b * e.l, f(b, y1, 0.55), 0), k.P(e, a * e.l, f(a, y1, 0.55), 0), clay)
      k.quad('paint', k.P(e, a * e.l, f(a, y1, 0.55), 0), k.P(e, b * e.l, f(b, y1, 0.55), 0), k.P(e, b * e.l, f(b, y1, 0.55), -0.3), k.P(e, a * e.l, f(a, y1, 0.55), -0.3), clay)
    }
    for (let j = 0; j < 4; j++) moon(e, u, base + (skirt + 0.55 + j * step + (j ? 0 : 0.35)) * M + 0.35, 0, r, clay)
    k.on(e, 0, (y0 + y1) / 2 + 0.2, 0.09, 0.14, y1 - y0 + 0.4, 0.26, clay, 'frl')
    k.on(e, u, base + (H - 0.45) * M, 0.02, e.l + 0.05, 0.8 * M, 0.44, clay, 'fbtu')
    k.on(e, 0, y1 + 0.02, -0.1, 0.2, 0.6, 0.3, clay, 'frlb')
  }
  k.edges.push(...drum.map((e) => Object.assign(e, { id, y0: base, y1, base, floor: 3.9 * M, level: 0, bays: 1 })))
  k.lathe(cx, cz, [[R - 0.35, base + 19.3 * M], [0, base + 19.3 * M]].map(([r, y]) => [r, y]), roof, N)
  k.lathe(cx, cz, [[R - 0.3, y0 - 0.05], [R - 2.6, y0 - 0.05]].reverse(), 0xb58a74, N)
  k.lathe(527.2, 1206.4, [[2.2, base + 19.2 * M], [2.2, base + 22.1 * M], [0, base + 22.1 * M]], 0xe3d8ca, 20); k.lathe(533.4, 1213, [[2, base + 19.2 * M], [2, base + 22.1 * M], [0, base + 22.1 * M]], 0xe3d8ca, 20); k.box(532.9, base + 20.65 * M, 1216.6, 1.8, 2.9 * M, 3.4, 0xe3d8ca)
  // Recessed ground floor: dark brick and glass doors.
  const inner = k.sides([Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return [cx + (R - 2.4) * Math.sin(t), cz - (R - 2.4) * Math.cos(t)] })])
  inner.forEach((e, i) => k.zone(e, base - 0.4, y0, i % 4 === 1 ? { type: 'curtain', rows: 1, col: 1.2, frame: 0x4a3a32 } : { mat: 'brick', hex: 0xa9694c }))
  // Brick recital wing with three scalloped courses, the highest open to the sky.
  const wing = part(k, id, [[527.1, 1195.4], [532.9, 1195.3], [544.3, 1206.6], [544.2, 1212.4], [536, 1212.4], [527.1, 1204]], base, 7.35, () => [{ mat: 'brick', hex: brick }], { roof, parapet: { h: 2.4 * M, w: 0.25, out: 0, hex: brick } })
  for (const e of wing.edges) {
    const n = Math.max(1, Math.round(e.l / 1.15)), b = e.l / n
    if (faces(e) === 'S' || faces(e) === 'W' && e.l < 9) continue
    for (let i = 0; i < n; i++) { for (const y of [1.35, 5.7]) moon(e, (i + 0.5) * b, base + y * M, 0.05, b * 0.36, clay); moon(e, (i + 0.5) * b, base + 9.6 * M, 0.02, b * 0.36, clay) }
    for (const y of [1.55, 5.9, 9.8]) k.on(e, e.l / 2, base + y * M, 0.05, e.l + 0.2, 0.24, 0.3, clay)
  }
  // Practice-room blocks in buff stucco, with a brick-backed arcade the length of the street front.
  const cap = { roof, parapet: { h: 0.35, w: 0.35, out: 0.05, hex: buff } }, slot = { w: 0.95, h: 1.4, sill: 1.5, in: 0.3, cols: 1, frame: 0x3b3f42, reveal: 0xc2ad86 }, st = { mat: 'stucco', hex: buff }
  const walls = (e) => faces(e) === 'S' ? [{ h: 4.5, type: 'arcade', ...st, in: 3, lintel: 0.5, soffit: 0xcdb98f, col: { every: 4.1, w: 1.5, d: 1.3 }, back: { type: 'open', mat: 'brick', hex: 0xc0704f, bay: 4.1, storey: 4.5, win: { w: 1.5, h: 2.9, sill: 0.5, frame: 0x3b3330, cols: 2, rows: [0.7] }, bands: { at: 'base', h: 0.5, out: 0.5, hex: 0xb9785c } } }, { type: 'open', ...st, bay: 4.1, storey: 3.4, win: slot }]
    : [{ h: 4.4, ...st }, { type: 'open', ...st, bay: 3.6, storey: 3.4, win: slot }]
  part(k, id, rect(480, 1197.7, 506.5, 1235.7), base, 7.7, walls, cap)
  part(k, id, rect(506.5, 1229.7, 539.9, 1235.7), base, 7.7, walls, cap)
  // Taller rooms over them and the link to the round hall.
  part(k, id, rect(506.4, 1207.7, 514.6, 1218.7), base, 11.5, () => [{ type: 'open', ...st, bay: 4, storey: 4, win: slot }], cap)
  part(k, id, rect(481.7, 1201.4, 488.3, 1227.3), base, 11.7, () => [st], cap); part(k, id, rect(488.3, 1208.4, 506.5, 1219.8), base, 11.5, () => [st], cap); part(k, id, rect(488.3, 1202.2, 502.4, 1208.4), base, 10.5, () => [st], cap)
  const S = k.edges.filter((e) => e.id === id && faces(e) === 'S' && Math.abs(e.mid[1] - 1235.7) < 0.1)
  for (const e of S) {
    const n = Math.round(e.l / (4.1 * M)), b = e.l / n
    // Recessed squares under the parapet, buttress piers, and a pipe rail on brackets.
    for (let i = 0; i <= n; i++) if (Math.abs(e.a[0] + i * b - 508.5) > 2.4) k.on(e, Math.min(e.l - 0.45, Math.max(0.45, i * b)), base + 3.1 * M - 0.35, 0.12, 0.85, 6.2 * M + 0.7, 0.34, buff, 'frltu')
    k.on(e, e.l / 2, base + 6.65 * M, 0.42, e.l, 0.1, 0.1, 0x3d3a38); for (let i = 0; i <= n; i++) k.on(e, i * b, base + 6.55 * M, 0.3, 0.07, 0.2, 0.3, 0x3d3a38)
    for (let i = 0; i < n; i++) k.on(e, (i + 0.5) * b, base + 7.15 * M, 0.02, b * 0.5, 0.45, 0.05, 0xc9b48c, 'f')
  }
  // Round pavilion on the corner, open below on four piers.
  const px = 477.9, pz = 1235, r = 2.95, g = base, q = 28
  k.lathe(px, pz, [[r, g + 4.4 * M], [r, g + 8 * M], [r + 0.12, g + 8.05 * M], [r + 0.12, g + 10.4 * M], [r - 0.3, g + 10.4 * M], [r - 0.3, g + 9.8 * M], [0, g + 9.8 * M]], buff, q)
  k.lathe(px, pz, [[0, g + 4.38 * M], [r, g + 4.4 * M]].reverse().map(([a, y]) => [a, y]), buff, q)
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.26, x = px + (r - 0.35) * Math.sin(t), z = pz + (r - 0.35) * Math.cos(t); k.box(x, g + 2.1 * M, z, 1.25, 4.7 * M, 0.7, buff, t) }
  k.lathe(px, pz, [[1.5, g - 0.3], [1.5, g + 4.4 * M]], 0xc0704f, 20)
  for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2 + 0.2; k.box(px + r * Math.sin(t), g + 6.6 * M, pz + r * Math.cos(t), 0.4, 1.7 * M, 0.06, 0x3f4b57, t) }
  // Street entrance: battered piers, a bowed wall with one tall window, and the name.
  const e = S.find((e) => Math.abs(e.mid[0] - 508.5) < e.l / 2), u = span(e, 508.5, 508.5)[0]
  for (const s of [-1, 1]) { k.on(e, u + s * 1.95, base + 4.7 * M - 0.35, 0.5, 1.1, 9.4 * M + 0.7, 1, buff); k.on(e, u + s * 2.5, base + 0.4, 1.5, 1.05, 2.2, 1.1, buff) }
  k.on(e, u, base + 7.4 * M, 0.35, 2.4, 5.6 * M, 0.6, buff); k.on(e, u, base + 7.9 * M, 0.68, 0.62, 3 * M, 0.06, 0x3f4b57, 'frlt')
  k.sign(e, u, base + 5.4 * M, 0.67, 1.9, 0.42, 'MUSIC', '#5b4a34', '#dcc79f')
  k.entrance({ ...e, id }, u, { name: '', wide: 2.7, high: 2.4, canopy: 0, lamps: false, frame: 0x51453f })
}

// ---- Neeb Hall: fluted brown concrete under a smooth pale band ----
function neeb(k, rows) {
  const id = 28822368, conc = 0xaea89f, pale = 0xdedbd4
  k.tower(rows[id][0], () => [{ h: 1.3, mat: 'concrete', hex: 0xb3aca2, bands: { h: 0.12, out: 0.12, hex: 0xb3aca2, at: 'top' } }, { mat: 'concrete', hex: conc, fins: { every: 0.36, w: 0.16, out: 0.1, hex: 0xbab4aa } }, { h: 1, mat: 'concrete', hex: pale, bands: { h: 1, out: 0.22, hex: pale, at: 'base' } }], { roof: 0xddd8cf, main: 8.7 * M, tiers: [], parapet: { h: 0.12, w: 0.4, out: 0.24, hex: pale }, plinth: 0xa59584 })
  door(k, [id], 'NEEB', { wide: 4, canopy: pale, frame: 0x54483f, sign: { fg: '#4a4037', bg: '#d9d4ca' } })
}

// ---- Murdock Lecture Hall: blank buff brick, concrete stair towers and coffered decks ----
function murdock(k, rows) {
  const id = 554566585, base = ground(rows[id][0][1][0]), brick = 0xdba874, conc = 0xd2c6b4, rail = 0x3c3a38, cap = { roof: 0xe6e2da, parapet: { h: 0.12, w: 0.3, out: 0.01, hex: brick } }
  part(k, id, [[846.6, 1166.9], [861, 1166.9], [861, 1169.2], [862, 1169.2], [862, 1182], [861, 1182], [861, 1184.2], [846.6, 1184.2]], base, 11.8, () => [{ mat: 'brick', hex: brick }], cap)
  for (const z of [1164.2, 1184.2]) part(k, id, rect(846.6, z, 849, z + 2.8), base, 13.6, () => [{ mat: 'concrete', hex: conc }], { roof: conc, parapet: { h: 0.05, hex: conc } })
  // Coffered slab: a deep edge beam and a grid of ribs seen from below.
  const slab = (x0, z0, x1, z1, y, h) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; k.box(cx, y + h - 0.1, cz, x1 - x0, 0.2, z1 - z0, conc, 0, 'frlbtu')
    for (const z of [z0 + 0.12, z1 - 0.12]) k.box(cx, y + h / 2, z, x1 - x0, h, 0.24, conc); for (const x of [x0 + 0.12, x1 - 0.12]) k.box(x, y + h / 2, cz, 0.24, h, z1 - z0, conc)
    for (let x = x0 + 0.95; x < x1 - 0.3; x += 0.9) k.box(x, y + h / 2 + 0.05, cz, 0.14, h - 0.12, z1 - z0 - 0.4, 0xbfb19c); for (let z = z0 + 0.95; z < z1 - 0.3; z += 0.9) k.box(cx, y + h / 2 + 0.05, z, x1 - x0 - 0.4, h - 0.12, 0.14, 0xbfb19c)
  }
  const guard = (x0, z0, x1, z1, y) => { for (const [cx, cz, w, d] of [[(x0 + x1) / 2, z0 + 0.09, x1 - x0, 0.18], [(x0 + x1) / 2, z1 - 0.09, x1 - x0, 0.18], [x0 + 0.09, (z0 + z1) / 2, 0.18, z1 - z0]]) { k.box(cx, y + 0.28, cz, w, 0.56, d, conc); k.box(cx, y + 0.63, cz, w, 0.09, d, rail) } }
  const deck = 4.1 * M, top = 9 * M
  for (const [x0, z0, x1, z1] of [[840, 1180.4, 846.6, 1183.7], [840, 1168.2, 846.6, 1171.3]]) { slab(x0, z0, x1, z1, base + deck - 0.6, 0.6); guard(x0, z0, x1, z1, base + deck); slab(x0 - 0.4, z0 - 0.4, x1, z1 + 0.4, base + top, 0.62); for (const x of [x0 + 1, x1 - 0.8]) for (const z of [z0 + 1, z1 - 1]) k.box(x, base + top / 2 - 0.2, z, 0.4, top + 0.4, 0.4, conc) }
  slab(843, 1171.2, 846.6, 1179.8, base + deck - 0.6, 0.6); guard(843, 1171.2, 846.6, 1179.8, base + deck); slab(843, 1171.2, 846.6, 1179.8, base + top, 0.62)
  // Open concrete frame over the south-west court, beside the deck.
  for (const [x, z, w, d] of [[843.4, 1187.2, 6.8, 0.3], [840.15, 1185.5, 0.3, 3.6]]) k.box(x, base + top + 0.31, z, w, 0.62, d, conc)
  for (const [x, z] of [[840.4, 1187], [846.2, 1187]]) k.box(x, base + top / 2, z, 0.5, top, 0.5, conc)
  door(k, [id], 'hall', { name: 'MURDOCK HALL', wide: 3.4, high: 2.1, canopy: conc, frame: rail, sign: { fg: '#3c3a38', bg: '#d2c6b4' } })
  // Ground-floor walls behind the decks, and a straight flight up from the west walk.
  part(k, id, rect(843.4, 1166, 846.6, 1185), base, 3, (e) => faces(e) === 'W' ? [{ type: 'open', mat: 'concrete', hex: 0xb9ab98, bay: 5, storey: 3, win: { w: 1.9, h: 2.3, sill: 0.05, in: 0.3, frame: rail, cols: 2 } }] : [{ mat: 'concrete', hex: 0xb9ab98 }], { roof: conc, parapet: { h: 0.02, hex: conc } })
  for (let i = 0; i < 14; i++) k.box(840.6 + i * 0.2, base + ((i + 1) / 14) * deck / 2, 1175.5, 0.21, ((i + 1) / 14) * deck, 2, 0xc9bdab)
  // Solid sloping parapets with a dark handrail on both sides of the flight.
  for (const z of [1174.4, 1176.6]) for (let i = 0; i < 28; i++) { const h = ((i + 1) / 28) * deck + 0.5; k.box(840.55 + i * 0.1, base + h / 2, z, 0.11, h, 0.2, conc); k.box(840.55 + i * 0.1, base + h + 0.05, z, 0.12, 0.13, 0.12, rail) }
}

// ---- Student Health: brick bars behind bronze slatted bays with lifted canopies ----
function health(k, rows) {
  const id = 30406705, base = ground(rows[id][0][1][0]), brick = 0xb87058, bronze = 0x2f2e33, roof = 0xddd9d0, glassy = { type: 'curtain', col: 1.6, frame: 0x6f6c69, tint: 0xb9c6ca }
  const win = { w: 1.1, h: 2, sill: 0.9, in: 0.22, rows: [0.35], frame: 0x4d4a47 }, wall = { type: 'open', mat: 'brick', hex: brick, bay: 3.4, storey: 4.2, win }, cap = { roof, parapet: { h: 0.3, w: 0.3, out: 0.04, hex: bronze } }
  k.block(id, [[847.1, 970.7], [870.4, 970.7], [870.4, 982], [847.2, 982]], 9.1, () => [wall], cap)
  k.block(id, [[846.5, 990.8], [867, 990.8], [867, 1006.4], [846.5, 1006.4]], 10.9, () => [wall], cap); k.block(id, rect(863.5, 987, 867, 991), 10.9, () => [wall], cap)
  k.block(id, rect(863.5, 981.9, 867.4, 987.2), 9.1, (e) => faces(e) === 'E' ? [{ ...glassy, lines: [0.5] }] : [wall], cap); k.block(id, rect(848.7, 981.9, 863.6, 991), 6, () => [wall], cap)
  k.block(id, rect(853.2, 985.8, 861, 988.6), 9.4, () => [{ mat: 'ribbed', hex: 0x8f8b86 }], { base: 6 * M, roof, parapet: { h: 0.05, hex: bronze } })
  // North gallery: a deep bronze roof on square posts, two storeys high.
  const deep = (x0, z0, x1, z1, y, lift, side) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = Math.round((x1 - x0 + z1 - z0) / 3); const P = (x, z, h) => [x, y + h + (side === 'E' ? (x - x0) / (x1 - x0) : side === 'S' ? (z - z0) / (z1 - z0) : side === 'N' ? (z1 - z) / (z1 - z0) : 0) * lift, z], q = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]
    k.quad('paint', ...q.map((p) => P(...p, 0.24)), 0x8f8b86); k.quad('paint', ...[...q].reverse().map((p) => P(...p, 0)), 0xb4b9bf)
    // Pale corrugated deck seen from below, on black ribs that run up the slope.
    const rib = (a, b, c, d, w, h, hex) => { const r = [[a, d], [b, d], [b, c], [a, c]]; k.quad('paint', ...[...r].reverse().map((p) => P(...p, -h)), hex); if (h > 0.05) r.forEach((p, i) => { const s = r[(i + 1) % 4]; k.quad('paint', P(...p, -h), P(...s, -h), P(...s, 0), P(...p, 0), hex) }) }
    const long = side === 'E', m = Math.max(2, Math.round((long ? z1 - z0 : x1 - x0) / 1.5)), g = Math.round((long ? x1 - x0 : z1 - z0) / 0.16)
    for (let i = 0; i < g; i += 2) { const s = 0.16 * i; if (long) rib(x0 + s, x0 + s + 0.16, z0, z1, 0, 0.012, 0x8f959c); else rib(x0, x1, z0 + s, z0 + s + 0.16, 0, 0.012, 0x8f959c) }
    for (let i = 0; i <= m; i++) { const c = (long ? z0 : x0) + 0.09 + (i * ((long ? z1 - z0 : x1 - x0) - 0.18)) / m; if (long) rib(x0, x1, c - 0.08, c + 0.08, 0, 0.24, bronze); else rib(c - 0.08, c + 0.08, z0, z1, 0, 0.24, bronze) }
    q.forEach((p, i) => { const r = q[(i + 1) % 4]; k.quad('paint', P(...p, 0), P(...r, 0), P(...r, 0.24), P(...p, 0.24), bronze) }) ; return [cx, cz, n] }
  deep(846.6, 968.3, 870.8, 971, 9 * M, 0, 'N'); for (let x = 847.4; x < 870.4; x += 3.75) k.box(x, (base + 9 * M) / 2 - 0.1, 969.1, 0.34, 9 * M - base + 0.2, 0.34, 0x3a393e)
  // East bays: glass, slatted screens, and a canopy rising away from the wall.
  const bay = (x0, z0, x1, z1, h) => { part(k, id, rect(x0, z0, x1, z1), base, h, (e) => faces(e) === 'E' || faces(e) === 'S' || faces(e) === 'N' ? [{ ...glassy, lines: [0.33, 0.66] }] : [{ mat: 'brick', hex: brick }], { roof, parapet: { h: 0.1, hex: bronze } }); deep(x0 - 1, z0 - 0.8, x1 + 0.9, z1 + 0.9, base + (h + 0.2) * M - 0.2, 0.3, 'E') }
  const slats = (e, u0, u1, y0, y1, w, gaps) => { const n = Math.round((y1 - y0) / 0.14); for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * (y1 - y0) / n; if (!gaps) { k.on(e, (u0 + u1) / 2, y, w, u1 - u0, 0.1, 0.08, bronze, 'ftu'); continue } let u = u0; while (u < u1 - 0.05) { const r = Math.abs(Math.sin(i * 7.3 + u * 3.1)), l = Math.min(u1 - u, 0.7 + r * 1.5); if (r > 0.2) k.on(e, u + l / 2, y, w, l, 0.105, 0.08, bronze, 'ftu'); u += l } } for (const u of [u0, u1]) k.on(e, u, (y0 + y1) / 2, w, 0.1, y1 - y0, 0.12, bronze) }
  for (const [x0, z0, x1, z1] of [[867, 990.6, 869.5, 994.5], [867, 997.7, 869.5, 1002]]) { bay(x0, z0, x1, z1, 7.4); const e = k.edges.filter((e) => e.id === id && faces(e) === 'E' && Math.abs(e.mid[0] - x1) < 0.05 && Math.abs(e.mid[1] - (z0 + z1) / 2) < 0.1).at(-1); if (e) slats(e, e.l * 0.32, e.l, base + 0.1, base + 7.2 * M, 0.25) }
  // South-east porch: two sides of open slatwork on steel posts under the largest canopy.
  const X = [864.7, 869.5], Z = [1005, 1008.8], hi = 9.2 * M - base, wx = X[1] - X[0], wz = Z[1] - Z[0]
  for (const x of X) for (const z of Z) k.box(x, base + hi / 2, z, 0.26, hi + 0.4, 0.26, bronze)
  slats({ a: [X[0], Z[1]], t: [1, 0], n: [0, 1], l: wx }, 0.1, wx - 0.1, base + 0.5, base + hi - 0.4, 0, 1); slats({ a: [X[1], Z[1]], t: [0, -1], n: [1, 0], l: wz }, 0.1, wz - 0.1, base + 0.5, base + hi - 0.4, 0, 1)
  k.box((X[0] + X[1]) / 2, base + 4.2 * M, (Z[0] + Z[1]) / 2, wx - 0.2, 0.24, wz - 0.2, 0x7b7672); deep(X[0] - 0.9, Z[0] - 0.8, X[1] + 0.9, Z[1] + 0.9, base + hi, 0.3, 'S')
  // Steel pergola over the walk to the east door.
  const steel = 6.1 * M; for (const x of [868.2, 872.4]) for (const z of [982.6, 986.6]) k.box(x, (elevation(x, z) + steel) / 2, z, 0.3, steel - elevation(x, z), 0.3, bronze)
  for (const z of [982.6, 984.6, 986.6]) k.box(870.1, steel, z, 5.6, 0.32, 0.18, bronze); for (let i = 0; i <= 12; i++) k.box(867.6 + i * 0.42, steel + 0.22, 984.6, 0.09, 0.12, 5, bronze)
  // Three screened window bays under small canopies on the south wall, seen in the photo and the aerial.
  for (const [a, b] of [[847.9, 850], [851.9, 856.1], [857.5, 861.8]]) {
    const y1 = base + 7.4 * M
    for (const x of [a, b]) k.box(x, base + 3.7 * M, 1007.3, 0.16, 7.4 * M, 0.16, bronze)
    slats({ a: [a, 1007.3], t: [1, 0], n: [0, 1], l: b - a }, 0.08, b - a - 0.08, base + 0.9, y1 - 0.5, 0, 1)
    deep(a - 0.5, 1006.4, b + 0.5, 1008.2, y1, 0.3, 'S')
  }
  door(k, [id], 'HSB', { wide: 3.4, canopy: bronze, frame: 0xb7b5b0, sign: { fg: '#f2ede4', bg: '#544f4b' } })
}

// ---- College of Design: sand-coloured split-face block, red steel, barrel vaults and the bridge ----
function design(k, rows) {
  const N = 28822451, S = 28822457, B = 1125253247, block = 0xe2c89c, joint = 0xb7a57c, red = 0xa8503a, pale = 0xdcd6cb, teal = 0x4e9a98, sky = 0xa9c7da, roof = 0xd9d3cc
  const base = ground(rows[N][0][1][0]), sb = ground(rows[S][0][1][0])
  const joints = (e, y0, y1) => { const s = 0.62, n = Math.max(1, Math.round(e.l / s)); for (let y = y0 + s / 1.6; y < y1; y += s / 1.6) k.face(e, 0, e.l, y, y + 0.03, 'paint', joint, 0.012); for (let i = 1; i < n; i++) k.face(e, (i * e.l) / n - 0.012, (i * e.l) / n + 0.012, y0, y1, 'paint', joint, 0.011) }
  const st = { mat: 'paint', hex: block }, wide = { w: 2.7, h: 2.3, sill: 0.95, in: 0.3, cols: 3, rows: [0.62], frame: 0xe6e4da, tint: sky, reveal: 0xc4b286 }, small = { w: 0.75, h: 0.75, sill: 1.6, in: 0.2, cols: 2, rows: [0.5], frame: 0xeeeade, tint: 0x9aa6ad, reveal: 0xc4b286 }
  const cap = { roof, parapet: { h: 0.35, w: 0.35, out: 0.08, hex: block } }, P = (ring, h, z, o) => part(k, N, ring, base, h, z, { ...cap, ...o })
  const main = P([[606.4, 960], [640.3, 960], [640.3, 990], [635, 990], [635, 987.1], [615.2, 987.1], [615.2, 983.7], [606.4, 983.7]], 14.5, (e) => e.l < 6 ? [st] : [{ h: 5, type: 'open', ...st, bay: 4.9, storey: 5, win: { ...wide, h: 3, w: 2.6 } }, { type: 'open', ...st, bay: 4.9, storey: 4.95, win: wide }])
  P(rect(609, 983.6, 615.3, 990.6), 19.1, (e) => faces(e) === 'S' ? [st] : [{ type: 'open', ...st, count: 1, storey: 4, win: small, skip: (i, j) => j === 3 }])
  // Terrace over the south entrance: glass between block piers, then a trellis on square columns.
  P(rect(615.3, 987, 635.1, 990.3), 5.2, (e) => faces(e) === 'S' ? [{ h: 3.7, type: 'arcade', ...st, in: 0.8, lintel: 0.3, col: { every: 3.2, w: 1.1 }, back: { col: 1.1, lines: [0.72], frame: 0x3f6b61, tint: 0xa8b7b5 } }, st] : [st])
  for (const e of k.edges.filter((e) => e.id === N)) joints(e, e.y0, e.y1)
  const F = { a: [615.3, 990.3], t: [1, 0], n: [0, 1], l: 19.8 }, y1 = base + 5.2 * M, steel = 0x4b7d72
  letters(k, F, 10, base + 4.05 * M, 0.06, 2.6, 0.36, 'DESIGN', 0x6d6a62)
  for (let i = 0; i < 7; i++) { const u = 0.6 + i * 3.15; k.on(F, u, y1 + 1.35, -0.5, 0.85, 2.7, 0.85, block); if (i < 6) for (const h of [0.35, 0.6]) k.on(F, u + 1.57, y1 + h, -0.2, 2.3, 0.05, 0.05, steel) ; k.bar(F, u - 0.35, y1 + 2.7, u + 0.35, y1 + 2.7, -1, 0.16, 4.2, steel) }
  for (let i = 0; i < 22; i++) k.on(F, 9.9, y1 + 2.86 + i * 0.012, -3 + i * 0.2, 20.4, 0.05, 0.1, 0xd9cf95)
  // Two long barrel vaults run north to south over the studios.
  const vault = (x0, x1, z0, z1, y, hex) => { const r = (x1 - x0) / 2, c = (x0 + x1) / 2, n = 12, p = (i) => { const t = Math.PI * (1 - i / n); return [c + r * Math.cos(t), y + r * 0.8 * Math.sin(t)] }; for (let i = 0; i < n; i++) { const [a, ya] = p(i), [b, yb] = p(i + 1); k.quad('paint', [a, ya, z1], [b, yb, z1], [b, yb, z0], [a, ya, z0], hex); k.quad('paint', [a, y, z1], [b, y, z1], [b, yb, z1], [a, ya, z1], block); k.quad('paint', [b, y, z0], [a, y, z0], [a, ya, z0], [b, yb, z0], block) } }
  const top = main.main; for (const x of [619.8, 630.6]) { k.box(x + 1.85, top + 0.45, 976.9, 3.7, 0.9, 15.2, block); vault(x, x + 3.7, 969.3, 984.5, top + 0.9, 0xb3c6a4) }
  for (let i = 0; i < 7; i++) for (const z of [963.6, 967]) vault(608 + i * 4.6, 610.6 + i * 4.6, z - 0.6, z + 0.6, top + 0.02, 0xb3c6a4)
  // Red egg-crate sunscreens hang over the upper windows.
  const crate = (e, u, y, w, h) => { const d = 0.75; for (let i = 0; i <= 5; i++) k.on(e, u - w / 2 + (i * w) / 5, y + h / 2, d / 2 + 0.1, 0.07, h, d, red, 'frltb'); for (let j = 0; j <= Math.round(h / 0.42); j++) k.on(e, u, y + (j * h) / Math.round(h / 0.42), d / 2 + 0.1, w, 0.06, d, red) }
  for (const e of main.edges) if (e.l > 25) { const n = Math.round((e.l - 1.2 * M) / (4.9 * M)), b = (e.l - 1.2 * M) / n; for (let i = 1; i < n - 1; i += 2) crate(e, 0.6 * M + (i + 0.5) * b, base + 6.6 * M, 1.7, 7.9 * M) }
  // Design South: smooth pale walls, square windows set in turquoise frames.
  part(k, S, rows[S][0][1][0], sb, 13.7, (e) => e.l < 4 ? [{ mat: 'concrete', hex: pale }] : [{ h: 4.6, type: 'open', mat: 'concrete', hex: pale, bay: 4.4, storey: 4.6, win: { w: 2, h: 2.3, sill: 0.8, in: 0.25, cols: 2, frame: teal, tint: sky, bar: 0.1 } }, { type: 'open', mat: 'concrete', hex: pale, bay: 4.4, storey: 4.5, win: { w: 1.7, h: 1.7, sill: 1.1, in: 0.25, frame: teal, tint: sky, bar: 0.12, hood: { h: 0.1, out: 0.1, hex: pale } } }], { roof, parapet: { h: 0.4, hex: pale } })
  for (const x of [611.2, 617.2]) k.lathe(x, 1001.6, [[0.75, sb - 0.3], [0.75, sb + 14.4 * M], [0, sb + 14.4 * M]], pale, 22)
  // Bridge over the mall: block walls, red steel at the foot, and a bowed red canopy.
  const X = [610.3, 616.8], Z = [990.5, 1002.2], lo = 5, hi = 13.9
  float(k, B, rect(X[0], Z[0], X[1], Z[1]), base, lo, hi, (e) => /E|W/.test(faces(e)) ? [{ h: 0.6, mat: 'paint', hex: red }, { h: 3.3, type: 'open', ...st, count: 4, storey: 3.3, win: { ...wide, w: 2.4, h: 2 } }, { type: 'open', ...st, count: 4, storey: 3.5, win: { ...wide, w: 1.7, h: 1.4 } }] : [st], { roof, soffit: 0xc9bfa8, parapet: { h: 0.2, hex: block } })
  for (const e of k.edges.filter((e) => e.id === B && /E|W/.test(faces(e)))) {
    joints(e, base + 5.6 * M, base + hi * M)
    k.on(e, e.l / 2, base + (lo + 0.35) * M, 0.12, e.l, 0.42, 0.24, red); k.on(e, e.l / 2, base + (lo + hi) / 2 * M, 0.12, 0.5, (hi - lo) * M, 0.22, block)
    const n = 14, f = (i) => [e.l * i / n, base + (hi - 0.2) * M + 1.05 * Math.sin(Math.PI * i / n)]
    for (let i = 0; i < n; i++) { const [a, ya] = f(i), [b, yb] = f(i + 1); k.quad('paint', k.P(e, a, base + hi * M - 0.3, 0.01), k.P(e, b, base + hi * M - 0.3, 0.01), k.P(e, b, yb, 0.01), k.P(e, a, ya, 0.01), block); k.quad('paint', k.P(e, a, ya, 1.1), k.P(e, b, yb, 1.1), k.P(e, b, yb, -1.4), k.P(e, a, ya, -1.4), red); k.quad('paint', k.P(e, a, ya - 0.14, -1.4), k.P(e, b, yb - 0.14, -1.4), k.P(e, b, yb - 0.14, 1.1), k.P(e, a, ya - 0.14, 1.1), 0x86402f); k.quad('paint', k.P(e, a, ya - 0.14, 1.1), k.P(e, b, yb - 0.14, 1.1), k.P(e, b, yb, 1.1), k.P(e, a, ya, 1.1), red) }
    for (const u of [0.31, 0.69]) crate(e, e.l * u, base + (hi - 1.7) * M, 2.2, 0.8)
  }
  for (const x of [611.1, 616]) for (const z of [991.4, 1001.3]) k.post(x, z, elevation(x, z) - 0.2, base + lo * M, 0.4, 0xcfc8bb, 16)
  // Stone spheres on block plinths beside the walk.
  for (const [x, z] of [[619, 992.4], [633.5, 992.4], [608.6, 992.4], [621, 1000.6]]) if (clear(x, z, 0.8)) { const y = elevation(x, z); k.box(x, y + 0.35, z, 1.3, 0.7, 1.3, block); k.lathe(x, z, Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * Math.PI; return [0.55 * Math.sin(t), y + 1.24 - 0.55 * Math.cos(t)] }), 0xd8cfbd, 20) }
  door(k, [N], 'CDN', { wide: 4, canopy: red, frame: 0x3f6b61 }); door(k, [S], 'CDS', { wide: 4, canopy: pale, frame: teal })
}

// ---- Stauffer: three tiers of fluted cream concrete lifted over a recessed ground floor ----
function stauffer(k, rows) {
  const id = 28822362, base = ground(rows[id][0][1][0]), cream = 0xe8e0cb, shade = 0xd6cdb6, dark = 0x3b3835, lift = 4.3
  const flute = (e, y, h, seed) => {
    const n = Math.max(1, Math.round(e.l / 0.62)), w = e.l / n
    for (let i = 0; i < n; i++) {
      const u = i * w, f = 0.17, q = (a, y0, o) => k.P(e, u + a * w, y0, o), t = y + h
      // Each precast plank is a shallow V with a tongue that hangs below the floor line.
      k.quad('paint', q(0, y, 0.02), q(0.22, y - 0.1, f), q(0.22, t, f), q(0, t, 0.02), cream, [0, 0, 1, 1], 0.86); k.quad('paint', q(0.22, y - 0.1, f), q(0.78, y - 0.1, f), q(0.78, t, f), q(0.22, t, f), cream); k.quad('paint', q(0.78, y - 0.1, f), q(1, y, 0.02), q(1, t, 0.02), q(0.78, t, f), cream, [0, 0, 1, 1], 0.94)
      k.quad('paint', q(0.22, y - 0.1, 0), q(0.78, y - 0.1, 0), q(0.78, y - 0.1, f), q(0.22, y - 0.1, f), shade)
      if ((i * 5 + seed * 7) % 11 < 2) k.on(e, u + w / 2, y + h * 0.52, f + 0.006, 0.17, h * 0.5, 0.012, dark, 'f')
    }
  }
  const A = rect(628.6, 1077, 643.6, 1102.2), out = float(k, id, A, base, lift, 16.2, () => [{ mat: 'paint', hex: shade }], { roof: 0xe2ddd2, soffit: 0xd9d0bc, parapet: { h: 0.25, w: 0.3, out: 0.12, hex: cream } })
  const h = (16.2 - lift - 0.5) * M / 3
  for (const e of out) { k.on(e, e.l / 2, base + (lift + 0.25) * M, 0.1, e.l + 0.2, 0.5 * M, 0.3, cream); for (let j = 0; j < 3; j++) flute(e, base + (lift + 0.5) * M + j * h + 0.06, h - 0.06, j + e.i * 3) }
  const lobby = k.sides([staufferPlan.lobby])
  for (const e of lobby) k.zone(e, base - 0.3, base + lift * M, { type: 'open', mat: 'aggregate', hex: 0x9a6e52, bay: 2.3, storey: 4.6, win: { w: 0.36, h: 3.6, sill: 0.12, in: 0.12, frame: dark, reveal: dark, tint: 0x8b9195 } })
  for (const [x, z, w, d] of staufferPlan.piers) k.box(x, base + lift * M / 2 - 0.1, z, w, lift * M + 0.3, d, cream)
  k.lathe(632.6, 1099, [[1.7, base - 0.3], [1.7, base + lift * M]], cream, 24)
  k.box(636.4, base + 17.1 * M, 1098.3, 6.4, 1.9 * M, 5.8, cream); gable(k, 633.2, 1095.4, 639.6, 1101.2, 'z', base + 18.05 * M, 1.6 * M, { tile: 0xd8d0be, wall: cream, over: 0.05, trim: cream })
  // Lattice radio mast on the roof, 42 m above map zero in the laser survey.
  const [mx, mz, my0, my1, n] = [635.9, 1083.2, base + 16.4 * M, 42 * M, 11], leg = (i, t) => { const r = 0.62 - 0.3 * t, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [mx + q[0] * r, mz + q[1] * r] }
  for (let j = 0; j < n; j++) for (let i = 0; i < 4; i++) { const t0 = j / n, t1 = (j + 1) / n, a = leg(i, t0), b = leg(i + 1, t0), e = line(a, b), y0 = my0 + (my1 - my0) * t0, y1 = my0 + (my1 - my0) * t1; k.bar(e, 0, y0, 0, y1, 0, 0.055, 0.055, 0xb9bcbd, 'fbrl'); if ((i + j) % 2) k.bar(e, 0, y0, e.l, y1, 0, 0.03, 0.03, 0xb9bcbd, 'fb'); else k.bar(e, 0, y1, e.l, y0, 0, 0.03, 0.03, 0xb9bcbd, 'fb'); k.bar(e, 0, y1, e.l, y1, 0, 0.03, 0.03, 0xb9bcbd, 'fbt') }
  // West studio block, lower and mostly blank, joined by a glazed link.
  part(k, id, rect(598.1, 1079.4, 625.4, 1106.6), base, 8.9, (e) => faces(e) === 'W' ? [{ h: 3.6, type: 'open', mat: 'stucco', hex: cream, bay: 6, storey: 3.6, win: { w: 1.8, h: 2.3, sill: 0.1, in: 0.3, frame: dark } }, { mat: 'stucco', hex: cream }] : [{ mat: 'stucco', hex: cream }], { roof: 0xe6e1d7, parapet: { h: 0.35, hex: shade } })
  part(k, id, rect(611.9, 1088.45, 619.9, 1098), base, 13.1, () => [{ mat: 'stucco', hex: shade }], { roof: 0xe6e1d7, parapet: { h: 0.2, hex: shade } })
  part(k, id, rect(625.3, 1080, 628.8, 1101.4), base, 4.1, () => [{ type: 'curtain', col: 1.5, frame: dark }], { roof: 0xd9d2c4, parapet: { h: 0.3, hex: cream } })
  for (let i = 0; i < 9; i++) k.box(627, base + 4.9 * M, 1081.5 + i * 2.35, 3.4, 0.3, 0.2, cream)
  // Separate housings at the studio and tower roof levels. Preserve the open air between them.
  for (const [x0, z0, x1, z1, low, top] of [
    [612.8, 1092.5, 620, 1095, 14, 15.15], [621, 1087.8, 624.8, 1094.5, 9.7, 11.5],
    [635, 1089.2, 638.2, 1092, 17, 21.3], [625.5, 1094, 628.5, 1096.8, 4.9, 8.77]
  ]) k.box((x0 + x1) / 2, (low + top) * M / 2, (z0 + z1) / 2, x1 - x0, (top - low) * M, z1 - z0, 0xc7c1b2)
  const east = lobby.find(e => faces(e) === 'E')
  k.entrance(east, east.a[1] - 1087.3, { name: nameOf('STAUF'), wide: 3.6, high: 1.92, canopy: 0, frame: dark, sign: { out: 0.19, lift: 0.34, h: 0.32 } })
  // ASU tour of the west entry. Coloured discs hang below a steel grid.
  const { e, u, y } = door(k, [id], 'STAUF245', { wide: 3, canopy: 0, frame: dark, sign: { out: 0.13, lift: 0.22, h: 0.29 } })
  const discs = [0xa74e4a, 0x70884f, 0x795579, 0xd39249, 0x588584]
  for (let j = 0; j <= 3; j++) k.on(e, u, y + 2.83, j * 0.88, 6.16, 0.075, 0.075, dark, 'fbrltu')
  for (let i = 0; i <= 7; i++) {
    k.on(e, u + (i - 3.5) * 0.88, y + 2.83, 1.32, 0.075, 0.075, 2.64, dark, 'fbrltu')
    if (i < 7) for (let j = 0; j < 3; j++) {
      const [x, , z] = k.P(e, u + (i - 3) * 0.88, y, 0.44 + j * 0.88)
      k.lathe(x, z, [[0, y + 2.72], [0.33, y + 2.72], [0.33, y + 2.79], [0, y + 2.79]], discs[(i + j * 3) % discs.length], 14)
    }
  }
}

// ---- Wilson Hall as rebuilt in 2024: tall brick panels over a glazed base, with a glass hall between the wings ----
function wilson(k, rows) {
  const id = 1484828002, base = ground(rows[id][0][1][0]), brick = 0xbd7c58, screen = 0x857a6c, dark = 0x2c2a28, wood = 0x9b8468, gold = 0xd2a24c
  const body = [[651.4, 1198.8], [657.2, 1169.4], [680, 1173.2], [680, 1170.2], [715, 1170.2], [715, 1188], [681, 1187.8], [674.2, 1186.6], [671, 1203]], out = float(k, id, body, base, 8.8, 21.4, () => [{ mat: 'paint', hex: dark }], { roof: 0xe3dfd8, soffit: wood, parapet: { h: 0.35, w: 0.5, out: 0.3, hex: 0x3f3b38 } })
  const y0 = base + 8.8 * M, y1 = base + 21.4 * M, h = (y1 - y0) / 3
  for (const e of out) {
    if (e.l < 7.5 && e.n[1] > 0.7) { // the glass hall, three storeys high under a timber ceiling
      k.zone(e, y0, y1, { type: 'curtain', col: 1.5, rows: 3, lines: [0.5], frame: dark, tint: 0x9db4c0 }, 0.02)
      k.on(e, e.l / 2, y1 - 0.15, 0.9, e.l, 0.3, 1.7, wood, 'fbrl'); continue
    }
    // Brick from soffit to roof, then a strip of glass and pierced metal whose windows step from floor to floor.
    const n = Math.max(1, Math.round(e.l / 5.6)), w = e.l / n, g = 0.09
    for (let i = 0; i < n; i++) {
      const u = i * w, a = u + w * 0.5, b = a + w * 0.13, c = b + w * 0.185, d = u + w
      k.face(e, u, a, y0, y1, 'brick', brick, g); k.on(e, a, (y0 + y1) / 2, g / 2, 0.05, y1 - y0, g + 0.05, gold, 'frl'); k.on(e, u + 0.02, (y0 + y1) / 2, g / 2, 0.04, y1 - y0, g + 0.02, dark, 'frl')
      for (let j = 0; j < 3; j++) {
        const p = y0 + j * h, q = p + h, m = p + h * 0.55
        k.glazed(e, a, b, p, q, 0.02, 0x7f939d, i, j); k.on(e, (a + b) / 2, q - 0.03, 0.04, b - a, 0.06, 0.05, dark, 'f')
        // Two screen columns: a window takes the lower part of one and the upper part of the other.
        const s = (i + j) % 2
        k.face(e, b, c, s ? m : p, s ? q : m, 'perf', screen, 0.05); k.glazed(e, b, c, s ? p : m, s ? m : q, 0.02, 0x7f939d, i, j + 3)
        k.face(e, c, d, p, q, 'perf', screen, 0.05)
        if ((i + j) % 3 === 0) k.glazed(e, c + 0.06, d - 0.06, p + 0.05, m, 0.06, 0x7f939d, i, j + 6)
        k.on(e, (b + d) / 2, p, 0.05, d - b, 0.07, 0.06, dark, 'f')
      }
      for (const v of [b, c]) k.on(e, v, (y0 + y1) / 2, 0.05, 0.05, y1 - y0, 0.06, dark, 'f')
    }
    k.on(e, e.l / 2, y0, 0.08, e.l, 0.14, 0.2, dark)
  }
  const low = [[654, 1196.4], [659, 1172], [682, 1175.4], [682, 1172.4], [712.6, 1172.4], [712.6, 1188.2], [680, 1185.4], [671.8, 1184.6], [669, 1200]]
  part(k, id, low, base, 8.8, () => [{ h: 4.8, type: 'curtain', col: 1.6, lines: [0.6], frame: dark, tint: 0xb9c6ca }, { h: 0.7, mat: 'paint', hex: dark }, { type: 'curtain', col: 1.4, frame: dark, tint: 0xa9bac2 }], { roof: 0xd9d3c8 })
  for (const [x, z] of [[652.6, 1197.6], [658, 1170.6], [669.9, 1201.4], [681, 1171.2], [713.8, 1171.4], [713.8, 1187]]) k.post(x, z, elevation(x, z) - 0.2, base + 8.8 * M, 0.36, 0x6f4a38, 4)
  // Brick teaching block: smooth walls cut by full-height slits, each with one cheek folded inwards.
  for (const e of part(k, id, [[682.6, 1187.6], [711.2, 1187.6], [711.2, 1196.8], [686.2, 1196.8]], base, 6.2, () => [{ mat: 'brick', hex: brick }], { roof: 0xcfc6ba, parapet: { h: 0.3, hex: dark } }).edges) {
    if (e.n[0] < -0.5 || e.n[1] < -0.5) continue
    const n = Math.max(1, Math.round(e.l / 2.7)), w = e.l / n, top = base + 6 * M
    for (let i = 0; i < n; i++) { const u = (i + 0.5 + (i % 2 ? -0.16 : 0.16)) * w, y = base + 0.05; k.on(e, u, (y + top) / 2, 0.015, 1.05, top - y, 0.03, dark, 'f'); k.glazed(e, u - 0.36, u + 0.12, y, top, 0.04, 0x7f939d, i); k.quad('paint', k.P(e, u + 0.12, y, 0.045), k.P(e, u + 0.42, y, 0.16), k.P(e, u + 0.3, top, 0.1), k.P(e, u + 0.12, top, 0.045), 0x9a5f45, [0, 0, 1, 1]) }
  }
  // Outside stair climbing the slanted flank of the brick block to the terrace.
  const t = k.edges.find((e) => e.id === id && e.n[0] < -0.7 && Math.abs(e.mid[0] - 684.4) < 1.2)
  if (t) { const rise = 4.6 * M, steps = 18; for (let i = 0; i < steps; i++) k.on(t, t.l * (0.95 - 0.9 * (i + 0.5) / steps), base + rise * (i + 0.5) / steps, 0.55, t.l * 0.9 / steps, 0.1, 1, 0x8d8378, 'frltu'); for (const w of [0.08, 1.02]) for (const o of [0, 0.62]) k.bar(t, t.l * 0.95, base + 0.05 + o, t.l * 0.05, base + rise + o, w, 0.05, o ? 0.05 : 0.2, 0x5a463b) }
  door(k, [id], 'WLSN', { wide: 4, frame: dark, canopy: wood })
}

// ---- University Gateway on Mill Avenue, 2024: folded bronze panels, a grey and white box and a sun canopy ----
function gateway(k, rows) {
  const id = 1123220741, base = ground(rows[id][0][1][0]), bronze = 0xb57d57, tan = 0xd5bb99, dark = 0x383733, x0 = 469, x1 = 492.2
  const cut = [1093.4, 1105.9], entry = place('UGB'), retailIn = gatewayArcade.inset
  const retail = { rows: 1, col: 1.45, lines: [0.65], frame: dark, tint: 0xa5b4b6 }
  const lower = (e) => faces(e) === 'W' ? [{ type: 'arcade', in: retailIn, back: retail, mat: 'brick', hex: tan, lintel: 0.64, col: gatewayArcade.column }] : [
    { type: 'open', mat: 'brick', hex: tan, bay: 9, rows: 1, win: { w: 5.6, h: 3.4, sill: 0.1, in: 0.4, frame: dark, cols: 4, rows: [0.72], tint: 0x9aa7ab } }
  ]
  const street = part(k, id, rect(gatewayArcade.west, gatewayArcade.north, x1, gatewayArcade.south), base, 5.4, lower, { roof: 0xcfc6ba, parapet: { h: 0.1, hex: tan } }).edges.find((e) => faces(e) === 'W')
  const inset = { ...street, a: [street.a[0] + retailIn * M, street.a[1]] }
  const lobby = span(inset, entry.y, entry.y, 1)[0]
  k.entrance(inset, lobby, { wide: 4.2, high: 2.28, frame: dark, canopy: 0, lamps: false })

  for (const [z0, z1] of [[1059.4, cut[0]], [cut[1], 1131.2]]) for (const e of float(k, id, rect(x0, z0, x1, z1), base, 5.2, 21.6, () => [{ mat: 'paint', hex: bronze }], { roof: 0xd9d4ca, soffit: 0x6e5444, parapet: { h: 0.3, w: 0.3, out: 0.02, hex: 0x8c654a } })) {
    const lo = base + 5.2 * M, h = 16.4 * M / 4, n = Math.max(1, Math.round(e.l / 3.75)), w = e.l / n
    const depth = faces(e) === 'W' ? 0.7 : 0.42
    for (let i = 0; i < n; i++) {
      const u = i * w, P = (a, y, o) => k.P(e, u + a * w, y, o)
      // The Mill Avenue folds project furthest beside the middle floors, shading the window stacks.
      for (const [y0, y1, o0, o1] of [[lo, lo + 2 * h, 0.02, depth], [lo + 2 * h, lo + 4 * h, depth, 0.05]]) {
        const r0 = o0 < o1 ? 0.6 : 0.78, r1 = o0 < o1 ? 0.78 : 0.6
        k.quad('paint', P(0.46, y0, 0.01), P(r0, y0, o0), P(r1, y1, o1), P(0.46, y1, 0.01), bronze, [0, 0, 1, 1], 0.79)
        k.quad('paint', P(r0, y0, o0), P(1, y0, 0.01), P(1, y1, 0.01), P(r1, y1, o1), bronze, [0, 0, 1, 1], 1.06)
      }
      for (let j = 0; j < 4; j++) {
        const y = lo + (j + 0.52) * h, at = u + w * 0.27
        k.on(e, at, y, 0.03, w * 0.36, h * 0.58, 0.08, dark, 'frlt'); k.glazed(e, at - w * 0.155, at + w * 0.155, y - h * 0.26, y + h * 0.26, 0.075, 0xa9c4c4, i, j)
        k.on(e, u + w * 0.25, lo + (j + 1) * h, 0.012, w * 0.5, 0.03, 0.01, 0x7f5b43, 'f')
      }
    }
  }
  // Recessed middle: two storeys of brick, glass above.
  part(k, id, rect(x0 + 1.8, cut[0] - 0.2, x1 - 0.4, cut[1] + 0.2), base, 17, () => [{ h: 9, type: 'open', mat: 'brick', hex: tan, bay: 3.4, rows: 2, win: { w: 2, h: 2, sill: 1.4, in: 0.3, frame: dark, tint: 0xa9c4c4 } }, { type: 'curtain', col: 1.6, rows: 2, frame: dark, tint: 0x8fa6ad }], { roof: 0xcfc9be, parapet: { h: 0.4, hex: dark } })
  for (const e of float(k, id, rect(x0 - 0.9, cut[0] + 0.2, x0 + 7, cut[1] - 0.2), base, 9, 18, () => [{ mat: 'paint', hex: 0xd9d8d4 }], { roof: 0xcfc9be, soffit: 0x4a3f38, parapet: { h: 0.12, w: 0.2, out: 0.02, hex: 0xd9d8d4 } })) {
    const n = Math.round(e.l / 0.52), w = e.l / n, y = base + 9 * M, H = 9 * M / 6
    for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const v = Math.sin(i * 12.99 + ((j + (i % 3)) >> 1) * 78.2 + e.i * 7) * 43758.5, q = v - Math.floor(v); k.face(e, i * w + 0.012, (i + 1) * w - 0.012, y + j * H, y + (j + 1) * H, 'paint', q < 0.24 ? 0x77787c : q < 0.45 ? 0xb3b4b5 : 0xe9e8e4, 0.012) }
    for (const j of [0, 1]) for (const f of [0.2, 0.36, 0.6, 0.7, 0.88]) { const u = e.l * f, c = y + (1.6 + j * 2.9) * H; k.on(e, u, c, 0.03, 0.62, H * 1.7, 0.08, dark, 'frlt'); k.glazed(e, u - 0.26, u + 0.26, c - H * 0.78, c + H * 0.78, 0.075, 0x9cc0c4, j, u) }
    k.on(e, e.l / 2, base + 18.65 * M, 0.02, e.l, 1.1 * M, 0.03, 0xaebcc0, 'fb')
  }
  k.post(...gatewayArcade.post, base - 0.2, base + 9 * M, 0.4, 0x4a3f38, 12)
  // The terrace canopy tapers towards 10th Street in the 2025 aerial.
  const north = 1093.8, south = 1104.9, back = 473.4, steel = 0x666b6d
  const front = (z) => 464.7 + 3.7 * (z - north) / (south - north)
  const yAt = (x) => base + (23.2 - (x - front(north)) * 0.29) * M
  const point = (z, t) => { const x = front(z) + t * (back - front(z)); return [x, yAt(x), z] }
  for (let i = 0; i < 18; i++) {
    const a = (i + 0.12) / 18, b = (i + 0.83) / 18, panel = [point(south, a), point(south, b), point(north, b), point(north, a)]
    k.quad('paint', ...panel, 0xc3c4bc)
    k.quad('paint', ...[...panel].reverse(), steel, [0, 0, 1, 1], 0.8)
  }
  for (const z of [north, (north + south) / 2, south]) {
    const tip = front(z), beam = { a: [tip, z], t: [1, 0], n: [0, 1] }
    k.bar(beam, 0, yAt(tip) - 0.1, back - tip, yAt(back) - 0.1, 0, 0.2, 0.16, steel, 'fbrltu')
    for (const x of [470.2, 472.8]) k.post(x, z, base + 18 * M, yAt(x), 0.12, steel, 8)
  }
}

// ---- Piper Writers House, the 1907 President's House ----
function piper(k, rows) {
  const id = 30406737, base = ground(rows[id][0][1][0]), brick = 0xd29468, trim = 0x5c6660, shingle = 0x937a66, eave = base + 6.4 * M
  const win = { w: 1, h: 1.75, sill: 0.95, in: 0.16, rows: [0.5], frame: trim, tint: 0xa9adab, sillHex: 0xb9a48a, bar: 0.1, reveal: trim }, wall = { type: 'open', mat: 'brick', hex: brick, storey: 3.2, bay: 2.6, win }, X = [855.2, 862.6], Z = [1041.5, 1048]
  const slabs = { roof: shingle, parapet: { h: 0.02, hex: trim } }
  part(k, id, rect(X[0], Z[0], X[1], Z[1]), base, 6.4, (e) => faces(e) === 'S' ? [{ h: 3.2, mat: 'brick', hex: brick }, { ...wall, h: 3.2, count: 3, skip: (i) => i === 1, win: { ...win, w: 2.6, cols: 3 } }] : [wall], slabs)
  part(k, id, rect(852.7, 1041, X[0] + 0.05, 1045.3), base, 3.4, () => [{ ...wall, count: 2, storey: 3.4 }], { roof: 0xe4dfd6, parapet: { h: 0.16, w: 0.4, out: 0.2, hex: trim } })
  part(k, id, rect(853.7, 1037.2, 857, 1041.6), base, 3.2, () => [{ ...wall, count: 1, storey: 3.4 }], { roof: 0xe4dfd6, parapet: { h: 0.3, hex: brick } })
  // Low hipped roof with wide bracketed eaves.
  const hip = (x0, z0, x1, z1, y, rise) => { const h = (z1 - z0) / 2, r = Math.min(h, (x1 - x0) / 2), cz = (z0 + z1) / 2, a = [x0 + r, y + rise, cz], b = [x1 - r, y + rise, cz], p = [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]
    k.quad('paint', p[0], p[1], b, a, shingle); k.quad('paint', p[2], p[3], a, b, shingle); k.quad('paint', p[1], p[2], b, b, shingle, [0, 0, 1, 1], 0.94); k.quad('paint', p[3], p[0], a, a, shingle, [0, 0, 1, 1], 0.94)
    k.quad('paint', p[3], p[2], p[1], p[0], 0x7b837c, [0, 0, 1, 1], 0.8); k.box((x0 + x1) / 2, y - 0.02, z1, x1 - x0, 0.14, 0.05, trim); k.box((x0 + x1) / 2, y - 0.02, z0, x1 - x0, 0.14, 0.05, trim); k.box(x0, y - 0.02, cz, 0.05, 0.14, z1 - z0, trim); k.box(x1, y - 0.02, cz, 0.05, 0.14, z1 - z0, trim)
    // Shingle courses on the two long slopes.
    for (let i = 1; i <= 8; i++) for (const s of [-1, 1]) k.box((x0 + x1) / 2, y + (rise * i) / 9 + 0.012, cz + s * h * (1 - i / 9), x1 - x0 - (2 * r * i) / 9, 0.02, 0.03, 0x7a6353) }
  hip(X[0] - 0.75, Z[0] - 0.75, X[1] + 0.75, Z[1] + 0.75, eave + 0.1, 1.65)
  for (let i = 0; i <= 9; i++) for (const z of [Z[1] + 0.36, Z[0] - 0.36]) k.box(X[0] + 0.1 + i * 0.81, eave + 0.03, z, 0.13, 0.13, 0.72, trim)
  // Dormer, chimney, and a deep porch on square posts with brick newels and planters.
  const cx = 859.4; k.box(cx, eave + 0.95, Z[1] - 0.9, 2.6, 0.8, 1.6, 0x7b837c); k.box(cx, eave + 0.98, Z[1] - 0.09, 2.1, 0.4, 0.04, 0x45494a); hip(cx - 1.8, Z[1] - 2.4, cx + 1.8, Z[1] + 0.3, eave + 1.35, 0.55)
  k.box(862, eave + 1.7, 1043.4, 0.55, 2.4, 0.7, brick); k.box(862, eave + 2.95, 1043.4, 0.68, 0.14, 0.84, 0xb98a68)
  const F = { a: [X[0], Z[1]], t: [1, 0], n: [0, 1], l: X[1] - X[0], id }, u = cx - X[0], py = base + 3.05 * M
  k.on(F, F.l / 2, base + 0.1, 1.05, F.l + 0.6, 0.2, 2.1, 0xb9a892); k.on(F, F.l / 2, py, 1.1, F.l + 1.2, 0.22, 2.5, trim); k.on(F, F.l / 2, py + 0.13, 1.1, F.l + 1.3, 0.05, 2.6, 0x8d8577)
  for (const v of [0, 0.31, 0.69, 1]) k.on(F, 0.1 + v * (F.l - 0.2), base + py / 2 - base / 2 + 0.05, 1.95, 0.17, py - base - 0.1, 0.17, trim)
  for (const s of [-1, 1]) { k.on(F, u + s * 1.15, base + 0.35, 2.2, 0.62, 0.72, 0.62, brick); k.on(F, u + s * 1.15, base + 0.74, 2.2, 0.72, 0.08, 0.72, 0xcdbfa8); k.on(F, u + s * 1.15, base + 0.9, 2.2, 0.36, 0.26, 0.36, 0xb5653f); k.on(F, u + s * 2.5, base + 1.15, 0.04, 1.5, 1.15, 0.06, trim); k.on(F, u + s * 2.5, base + 1.15, 0.075, 1.32, 0.97, 0.02, 0x8b908f, 'f') }
  k.on(F, u, base + 3.35 * M + 1.35, 0.02, 0.95, 0.42, 0.05, trim); k.on(F, u, base + 3.35 * M + 1.35, 0.05, 0.78, 0.26, 0.02, 0x45494a, 'f')
  k.entrance(F, u, { name: '', wide: 1.5, high: 2.2, canopy: 0, lamps: false, frame: trim })
  door(k, [id], 'PWH', { name: '', wide: 1.4, high: 2.1, canopy: 0, frame: trim })
}

// ---- University Center: rust-red wings that meet at round corners of glass block ----
function center(k, rows) {
  const brick = 0xa3695b, glass = 0xc5dbe0, dark = 0x3a3634
  for (const [id, corner] of [[30421471, [1567.6, 877]], [257009013, [1575.4, 876.4]]]) {
    const row = rows[id][0], base = ground(row[1][0]), top = 12.1
    part(k, id, row[1][0], base, top, (e) => e.l < 4.5 ? [{ mat: 'brick', hex: brick }] : [{ h: 3.7, type: 'open', mat: 'brick', hex: brick, bay: 4.6, storey: 3.7, win: { w: 3.2, h: 2.3, sill: 0.6, in: 0.5, cols: 3, frame: dark, tint: 0x9aa9ad, reveal: 0x96604f } }, { type: 'open', mat: 'brick', hex: brick, count: 1, storey: 4.2, margin: 1.6, win: { w: 99, h: 1.7, sill: 1.2, in: 0.9, cols: Math.max(2, Math.round(e.l / 1.1)), frame: dark, tint: 0x9aa9ad, reveal: 0x96604f } }], { roof: 0xe6e2da, parapet: { h: 0.4, hex: brick } })
    // Tall round stair: red drum over a cylinder of glass block.
    const [x, z] = corner; k.lathe(x, z, [[2, base + 8.6 * M], [2, base + 13.4 * M], [1.8, base + 13.4 * M], [0, base + 13.4 * M]], 0xb67a63, 30)
    k.lathe(x, z, [[1.86, base - 0.3], [1.86, base + 8.6 * M]], glass, 30); for (let i = 0; i < 18; i++) k.lathe(x, z, [[1.875, base + i * 0.3], [1.875, base + i * 0.3 + 0.03]], 0xe9f1f1, 30)
    for (let i = 0; i < 30; i++) { const t = (i / 30) * Math.PI * 2; k.box(x + 1.87 * Math.sin(t), base + 4.3 * M, z + 1.87 * Math.cos(t), 0.03, 8.6 * M, 0.03, 0xe9f1f1, t) }
  }
  door(k, [30421471], 'UNCTRB', { wide: 4, canopy: brick, frame: dark }); door(k, [257009013], 'UNCTRC', { wide: 4, canopy: brick, frame: dark })
}

// ---- Campus garages: open decks with real depth, so daylight shows between the floors ----
export function decks(k, id, ring, base, floors, storey, { hex, mat = 'concrete', rail = 1.15, col = 7, colHex = hex, skin }) {
  const s = storey * M, deep = 5, out = k.sides([ring])
  for (const e of out) {
    const n = Math.max(1, Math.round(e.l / (col * M)))
    k.face(e, 0, e.l, base - 0.5, base + 0.05, 'paint', 0x9d9184)
    for (let j = 0; j <= floors; j++) { const y = base + j * s; if (j) { k.on(e, e.l / 2, y + rail * M / 2 - 0.25, -0.12, e.l, rail * M + 0.5, 0.24, hex, 'fbtu'); if (mat) k.face(e, 0, e.l, y - 0.5, y + rail * M, mat, hex, 0.004) }
      const q = (u, w) => k.P(e, u, y, w), a = Math.min(deep, e.l / 2 - 0.1)
      if (j < floors) k.quad('paint', q(0, 0), q(e.l, 0), q(e.l - a, -a), q(a, -a), 0xa39b90); if (j) k.quad('paint', k.P(e, a, y - 0.3, -a), k.P(e, e.l - a, y - 0.3, -a), k.P(e, e.l, y - 0.3, 0), k.P(e, 0, y - 0.3, 0), 0xaaa197, [0, 0, 1, 1], 0.7)
      if (j < floors && e.l > deep * 2 + 1) k.quad('paint', k.P(e, a, y, -a), k.P(e, e.l - a, y, -a), k.P(e, e.l - a, y + s, -a), k.P(e, a, y + s, -a), 0x4d4843) }
    for (let i = 0; i <= n; i++) k.on(e, Math.min(e.l - 0.3, Math.max(0.3, (i * e.l) / n)), base + floors * s / 2, -0.4, 0.5, floors * s, 0.5, colHex, 'fbrl')
    if (skin) k.on(e, e.l / 2, base + floors * s / 2, 0.3, e.l, 0.05, 0.05, skin)
    k.edges.push(Object.assign(e, { id, y0: base, y1: base + floors * s, base, floor: s, level: 0, bays: 1 }))
  }
  k.cap([ring], base + floors * s, 0xb9b2a7); return out
}
// Rows of tilted solar panels on a steel frame above the top deck.
export function solar(k, x0, z0, x1, z1, y, h, steel, rowsN, axis = 'x', truss) {
  const alongX = axis === 'x', L = alongX ? z1 - z0 : x1 - x0, d = L / rowsN, mid = (x0 + x1) / 2, mz = (z0 + z1) / 2
  for (let i = 0; i < rowsN; i++) { const a = (alongX ? z0 : x0) + i * d, b = a + d * 0.82, t = y + h, r = 0.55, P = (s, o) => alongX ? [s ? x1 : x0, t + (o === a ? r : 0), o] : [o, t + (o === a ? r : 0), s ? z1 : z0]
    const q = alongX ? [P(0, b), P(1, b), P(1, a), P(0, a)] : [P(1, a), P(1, b), P(0, b), P(0, a)]
    k.quad('paint', ...q, 0x34445c); k.quad('paint', ...[...q].reverse().map((p) => [p[0], p[1] - 0.06, p[2]]), 0x9a9ea0)
    k.box(alongX ? mid : a, t - 0.05, alongX ? a : mz, alongX ? x1 - x0 : 0.12, 0.14, alongX ? 0.12 : z1 - z0, steel) }
  for (const s of [0.02, 0.35, 0.65, 0.98]) for (let i = 0; i <= 4; i++) { const x = alongX ? x0 + (x1 - x0) * s : x0 + (L * i) / 4, z = alongX ? z0 + (L * i) / 4 : z0 + (z1 - z0) * s; k.box(x, y + h / 2, z, 0.16, h, 0.16, steel) }
  if (truss) for (const s of [0.02, 0.98]) { const n = Math.round(L / 2.2); for (let i = 0; i < n; i++) { const e = alongX ? { a: [x0 + (x1 - x0) * s, z0], t: [0, 1], n: [1, 0] } : { a: [x0, z0 + (z1 - z0) * s], t: [1, 0], n: [0, 1] }; k.bar(e, (i * L) / n, y + (i % 2 ? h : h - 1), ((i + 1) * L) / n, y + (i % 2 ? h - 1 : h), 0, 0.09, 0.09, steel) } }
}
function garages(k, rows) {
  const R = (id) => rows[id][0][1][0]
  { // Fulton Center garage: ribbed tan panels, red steel, green glass stair.
    const id = 30407351, b = ground(R(id)), tan = 0xbfae99; decks(k, id, R(id), b, 4, 3.25, { hex: tan, colHex: 0xa99a85 })
    for (const e of k.edges.filter((e) => e.id === id)) for (let j = 1; j <= 4; j++) for (let i = 0; i < 6; i++) k.face(e, 0, e.l, b + j * 3.25 * M - 0.45 + i * 0.19, b + j * 3.25 * M - 0.41 + i * 0.19, 'paint', 0x9f8f7b, 0.012)
    solar(k, 761.6, 844.5, 797.3, 900.9, b + 13 * M, 7.68 * M - b, 0x7c3a30, 16, 'z', true)
    const e = k.edges.find((e) => e.id === id && faces(e) === 'S' && e.l < 20 && e.mid[0] > 798); if (e) { k.on(e, e.l * 0.45, b + 7.6 * M, 0.25, e.l * 0.62, 12.6 * M, 0.5, 0x5f9b92, 'rltu'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) k.glazed(e, e.l * (0.14 + i * 0.103), e.l * (0.14 + (i + 1) * 0.103) - 0.05, b + (1.3 + j * 2.1) * M, b + (3.3 + j * 2.1) * M, 0.51, 0x8fd0c4, i, j) } }
  { // 10th Street: rose concrete with a framed glass stair tower on the east.
    const id = 28822327, b = ground(R(id)), rose = 0xd19a7c; decks(k, id, R(id), b, 3, 3.45, { hex: rose })
    part(k, id, rect(590.6, 1063.6, 594.2, 1068.4), b, 15.9, () => [{ type: 'curtain', col: 1.7, storey: 3.9, frame: rose, mw: 0.55, out: 0.45, tint: 0x7f8d96 }], { roof: rose, parapet: { h: 0.8, w: 0.5, out: 0.3, hex: rose } })
    solar(k, 573, 1035, 592, 1096, b + 10.4 * M, 6.4 * M - b, 0x9da0a0, 22) }
  { // Packard Drive South: grey steel behind woven mesh, a red stair tower and a raw concrete one.
    const id = 28740179, b = ground(R(id)), grey = 0xa7a8a6, ring = rect(1085.2, 661.5, 1131.4, 737); decks(k, id, ring, b, 5, 3.4, { hex: grey, mat: 0, rail: 0.5, colHex: 0x7b8387 })
    for (const e of k.edges.filter((e) => e.id === id)) { const n = Math.round(e.l / 5); for (let i = 0; i <= n; i++) k.on(e, (i * e.l) / n, b + 9 * M, 0.4, 0.22, 18 * M, 0.22, 0x737c80); for (let j = 1; j <= 5; j++) { k.on(e, e.l / 2, b + j * 3.4 * M, 0.4, e.l, 0.14, 0.14, 0x737c80); 
      // Louvred grey panels fill each floor, with a dark joint between them; the way in is open on the south side.
      const lo = b + (j - 1) * 3.4 * M + (j === 1 ? 0.1 : 0.35), hi = b + j * 3.4 * M - 0.12, open = faces(e) === 'S' && j === 1
      for (const [p, q] of open ? [[0, 1110.2 - 1085.2], [1125.5 - 1085.2, e.l]] : [[0, e.l]]) { k.face(e, p, q, lo, hi, 'ribbed', j === 1 ? 0x8f8e8b : 0xaeadaa, 0.36); for (let y = lo + 0.2; y < hi; y += 0.21) k.on(e, (p + q) / 2, y, 0.365, q - p, 0.035, 0.01, 0x77777a, 'f'); for (let u = p + 1.05; u < q; u += 1.05) k.on(e, u, (lo + hi) / 2, 0.37, 0.05, hi - lo, 0.02, 0x4e5254, 'f') } } }
    // The carports follow the parking aisles and stop at the ramps.
    for (const [x0, z0, x1, z1] of [
      [1085.5, 665, 1089.6, 735], [1127.3, 665, 1131.5, 735], [1116.1, 670, 1123.6, 728],
      [1094, 670, 1100.7, 691], [1094, 691, 1098.8, 706], [1094, 711, 1100.7, 728],
      [1105.4, 670, 1111.6, 691], [1108, 691, 1111.6, 706], [1105.4, 711, 1111.6, 728]
    ]) solar(k, x0, z0, x1, z1, b + 17 * M, 3.2 * M, 0x7b8387, 2, 'z')
    part(k, id, rect(1090.6, 736.2, 1095, 741), b, 23.4, () => [{ mat: 'panel', hex: 0xb9614c }], { roof: 0xb9614c, parapet: { h: 0.05, hex: 0xb9614c } })
    part(k, id, rect(1086.4, 736.6, 1090.7, 740.8), b, 20, () => [{ type: 'open', mat: 'concrete', hex: 0xb7b3ab, count: 2, storey: 3.6, win: { w: 0.9, h: 1.3, sill: 1.2, in: 0.4, frame: 0x55565a, tint: 0x6d7478 }, skip: (i, j) => (i * 3 + j) % 3 === 1 }], { roof: 0xb7b3ab, parapet: { h: 0.3, hex: 0xb7b3ab } }) }
  { // Tyler Street, photo of October 2025: cream decks, brick below and toward the south end, a white steel frame
    // holding 24 rows of panels over the whole roof, and open stairs outside the walls.
    const id = 29736099, b = ground(R(id)), cream = 0xe8dfd0, brick = 0xb0654a, white = 0xe9e7e2
    for (const e of decks(k, id, R(id), b, 3, 2.95, { hex: cream })) {
      if (e.l < 8) continue
      k.face(e, 0, e.l, b - 0.4, b + 0.75, 'brick', brick, 0.02)
      if (faces(e) !== 'W') continue
      const u = (z) => (z - e.a[1]) * e.t[1], [p, q] = [u(1038.6), u(1050.6)].map((v) => Math.min(e.l, Math.max(0, v))).sort((x, y) => x - y)
      for (let j = 1; j <= 3; j++) k.face(e, p, q, b + j * 2.95 * M - 0.25, b + (j * 2.95 + 1) * M, 'brick', brick, 0.03)
    }
    solar(k, 1109.6, 1011, 1162.8, 1050.6, b + 8.85 * M, 2.5, white, 24, 'x', true)
    for (const [x0, z0, x1, z1] of [[1112.6, 1007.6, 1117.6, 1010.9], [1113, 1050.7, 1117.8, 1053.6], [1141.6, 1050.5, 1146, 1053.6]]) part(k, id, rect(x0, z0, x1, z1), b, 11.4, () => [{ type: 'open', mat: 'concrete', hex: cream, count: 1, storey: 2.95, win: { w: 1.9, h: 1.5, sill: 1.1, in: 0.5, frame: 0x6a645c, tint: 0x4d4843 } }], { roof: cream, parapet: { h: 0.2, hex: cream } }) }
  { // Mill Avenue: rust blade screens north and south, a bare concrete frame east, brick at the corners.
    const id = 1327767000, b = ground(R(id)), conc = 0xc3bdb3, tan = 0xc79a78, rust = [0x9c5a40, 0x864a35, 0xb06a4b], ring = R(id), top = 18.6
    for (const e of decks(k, id, ring, b, 6, 3.1, { hex: conc, col: 5 })) {
      const side = faces(e)
      if (side === 'E') for (const u of [1, e.l - 1]) k.on(e, u, b + (top + 1) * M / 2, 0.02, 2, (top + 1) * M, 0.6, tan)
      if (side !== 'N' && side !== 'S') continue
      const drive = side === 'S' ? span(e, 505.8, 514.6) : null, header = b + 2.33
      const n = Math.round(e.l / 0.29), crest = b + (top + 0.84) * M
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) * e.l / n
        const lo = !drive ? b + 3.28 * M : u > drive[0] && u < drive[1] ? header + 0.22 : b + 0.14
        const angle = Math.sin(i * 0.42) * 0.7, c = Math.cos(angle), s = Math.sin(angle)
        const width = e.t.map((t, axis) => (t * c + e.n[axis] * s) * 0.029)
        const depth = e.n.map((v, axis) => (v * c - e.t[axis] * s) * 0.105)
        k.brick(k.P(e, u, (lo + crest) / 2, 0.23), [width[0], 0, width[1]], [0, (crest - lo) / 2, 0], [depth[0], 0, depth[1]], rust[Math.floor(i / 4) % rust.length], 'fbrl')
      }
      if (drive) {
        const [a, z] = drive, u = (a + z) / 2
        k.on(e, u, header, 0.29, z - a, 0.44, 0.27, 0x58453a)
        k.sign(e, u, header, 0.434, 5.4, 0.3, 'MILL AVE PARKING', '#efe4d3', '#58453a')
      }
    }
    const x1 = Math.max(...ring.map((p) => p[0])), z1 = Math.max(...ring.map((p) => p[1])), cap = (hex) => ({ roof: conc, parapet: { h: 0.3, hex } })
    part(k, id, rect(x1 - 4.6, z1 - 3.4, x1 + 0.1, z1 + 0.15), b, 21.3, () => [{ mat: 'brick', hex: tan }], cap(tan))
    part(k, id, rect(x1 - 5, z1, x1 - 0.6, z1 + 2.2), b, 17.6, () => [{ mat: 'paint', hex: 0x6a4030, fins: { every: 0.45, w: 0.14, out: 0.2, hex: rust[0] } }], cap(rust[1]))
  }
  { // University Towers: cream decks, rose stair towers, a trellis of panels.
    const id = 30420080, b = ground(R(id)), cream = 0xd9cdb9; decks(k, id, R(id), b, 3, 3.1, { hex: cream })
    for (const [x, z] of [[698.4, 748], [698.4, 759]]) part(k, id, rect(x, z - 2, x + 3.2, z + 2), b, 11.6, () => [{ type: 'open', mat: 'brick', hex: 0xd08c78, count: 1, storey: 3.6, win: { w: 1.1, h: 1.2, sill: 1.4, in: 0.3, frame: 0x574a46, tint: 0x747a7e } }], { roof: 0xd08c78, parapet: { h: 0.2, hex: 0xd08c78 } })
    solar(k, 662, 743, 699, 764, b + 9.3 * M, 2, 0xb5b3ac, 9) }
}

const commons = (t) => 'https://commons.wikimedia.org/wiki/File:' + t.replaceAll(' ', '_')
const pinter = (n) => commons(`Architecture, Arizona State University, Tempe, AZ - David Pinter, davidpinter.com - panoramio (${n}).jpg`)
const campus = (n) => commons(`Architecture, Arizona State University Campus, Tempe, Arizona - panoramio (${n}).jpg`)
// { ids, name, match: 'matched' | 'approximate', refs: [photo pages], build(k, rows) }
export const buildings = [
  { ids: [28930749], name: 'Durham Hall', match: 'matched', refs: ['https://ayerssaintgross.com/work/project/arizona-state-university-durham-hall/', 'https://news.asu.edu/20220428-university-news-hailing-reborn-hall'], build: durham },
  { ids: [554566584], name: 'Student Pavilion', match: 'matched', refs: ['https://archello.com/nl/project/arizona-state-university-student-pavilion', 'https://hga.com/projects/arizona-state-university-student-pavilion/'], build: pavilion },
  { ids: [30406689], name: 'University Club', match: 'matched', refs: [commons('2021 Arizona State University, Tempe Campus, University Club.jpg'), campus(152), campus(325)], build: club },
  { ids: [28822379], name: 'Art Building', match: 'matched', refs: [commons('Arizona State University, Tempe Main Campus, Tempe, AZ - panoramio (133).jpg'), pinter(14), pinter(17), pinter(19)], build: art },
  { ids: [29215860], name: 'Central Plant', match: 'matched', refs: [commons('Arizona State University Campus, Tempe, Arizona - panoramio (76).jpg')], build: plant },
  { ids: [28822637], name: 'Memorial Union', match: 'matched', refs: ['https://tours.asu.edu/tempe/memorial-union', 'https://commons.wikimedia.org/wiki/Category:Memorial_Union_(Arizona_State_University)'], build: union },
  { ids: [12350155, 900000030], name: 'Coor Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Lattie_F._Coor_Hall'], build: coor },
  { ids: [18100432], name: 'Fulton Center', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Fulton_Center_(Arizona_State_University)'], build: fulton },
  { ids: [29216912], name: 'School of Human Evolution and Social Change', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/File:Industrial_Arts_Building_(Tempe,_Arizona).jpg'], build: evolution },
  { ids: [28822215], name: 'Music Building', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Music_Building_(Arizona_State_University)'], build: music },
  { ids: [12350154], name: 'Nelson Fine Arts Center', match: 'matched', refs: ['https://tours.asu.edu/tempe/nelson-fine-arts-center', 'https://sah-archipedia.org/buildings/AZ-01-013-0011-05', 'https://commons.wikimedia.org/wiki/Category:Arizona_State_University_Art_Museum'], build: nelson },
  { ids: [28822368], name: 'Neeb Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Tempe_Main_Campus,_Tempe,_AZ_-_panoramio_(93).jpg'], build: neeb },
  { ids: [554566585], name: 'Murdock Lecture Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Murdock_Lecture_Hall'], build: murdock },
  { ids: [30406705], name: 'Student Health Services', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Health_Service_Building_(Arizona_State_University)'], build: health },
  { ids: [28822451, 28822457, 1125253247], name: 'College of Design', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:College_of_Design_North'], build: design },
  { ids: [28822362], name: 'Stauffer Communication Arts', match: 'matched', refs: ['https://tours.asu.edu/tempe/stauffer-communication-arts', 'https://commons.wikimedia.org/wiki/Category:Stauffer_Communication_Arts_Building'], build: stauffer },
  { ids: [1484828002], name: 'Wilson Hall', match: 'matched', refs: ['https://news.asu.edu/20250114-university-news-new-facilities-focus-enhancing-university-experience'], build: wilson },
  { ids: [1123220741], name: 'University Gateway', match: 'approximate', refs: ['https://news.asu.edu/20250114-university-news-new-facilities-focus-enhancing-university-experience', 'https://www.dfdg.com/our-work/project/asu-university-gateway-building', 'https://cfo.asu.edu/tempe-academic-office-space'], build: gateway },
  { ids: [30406737], name: 'Piper Writers House', match: 'matched', refs: ["https://commons.wikimedia.org/wiki/Category:Virginia_G._Piper_Writers_House"], build: piper },
  { ids: [30421471, 257009013], name: 'University Center', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:University_Center_(Arizona_State_University)'], build: center },
  { ids: [30407351, 28822327, 28740179, 29736099, 30420080, 1327767000], name: 'Campus garages', match: 'matched', refs: ['https://azbigmedia.com/real-estate/mccarthy-completes-mill-avenue-parking-structure-for-asu/', 'https://cfo.asu.edu/mill-ave-parking-structure', 'https://www.dfdg.com/our-work/project/asu-mill-avenue-parking-garage', 'https://acppubs.com/RMC/article/325F0E0B-mccarthy-completes-university-gateway-building-at-arizona-state-university', 'https://commons.wikimedia.org/wiki/Category:Parking_garages_at_Arizona_State_University_Tempe_campus'], build: garages },
]
