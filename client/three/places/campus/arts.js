// Memorial Union, Coor, languages, design and arts, University Club, Fulton Center, garages.
import { Group } from 'three'
import { elevation } from '../../../geo/navigation.js'
import { fultonWalls } from '../../../geo/additions.js'
import { find, nameOf, place, clear } from '../halls-kit.js'
import { Campus, M, faces } from './kit.js'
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
      const p = P(a, t, 0.06, 0.12), q = mid(a, rise + 0.14), n = alongX ? [s * 0.08, 0, 0] : [0, 0, s * 0.08], th = 0.16
      const F = [p, q, [q[0], q[1] + th, q[2]], [p[0], p[1] + th, p[2]]].map((v) => v.map((c, i) => c + n[i])), G = F.map((v) => v.map((c, i) => c - 4 * n[i])), front = t * turn < 0
      k.quad('paint', ...(front ? F : [F[1], F[0], F[3], F[2]]), trim); k.quad('paint', ...(front ? [G[1], G[0], G[3], G[2]] : G), trim); k.quad('paint', ...(front ? [F[3], F[2], G[2], G[3]] : [F[2], F[3], G[3], G[2]]), trim)
    }
  }
}

// ---- Durham Hall: brick re-clad of 2021 with ribbed metal stair towers ----
function durham(k) {
  const id = 28930749, row = find(id)[0], base = ground(row[1][0]), brick = 0xd29068, rib = 0xbd7650, metal = 0x57443f, dark = 0x2f2b2b
  const roof = 0xd9d3ca, eave = { h: 0.5, w: 1.3, out: 0.9, hex: 0x4a3c39 }, frame = 0x2d2c2e, tint = 0xb9c6cf
  const w = (o) => ({ in: 0.28, frame, reveal: 0x9c5638, tint, ...o })
  const ribs = (skip) => ({ every: 1.5, w: 0.32, out: 0.3, hex: rib, margin: 0.2, skip })
  const long = [
    { h: 3.7, type: 'open', mat: 'brick', hex: brick, bay: 6, storey: 3.7, win: w({ w: 0.7, h: 2.6, sill: 0.3, at: 0.24 }), fins: ribs((i) => i % 4 === 3) },
    { h: 3.7, type: 'open', mat: 'brick', hex: brick, bay: 6, storey: 3.7, win: w({ w: 0.75, h: 2.4, sill: 0.8, at: 0.24 }), fins: ribs((i) => i % 4 === 3) },
    { h: 3.7, type: 'open', mat: 'brick', hex: brick, bay: 6, storey: 3.7, win: [w({ w: 1.15, h: 2.5, sill: 0.7, at: -0.3, cols: 2 }), w({ w: 0.8, h: 2.5, sill: 0.7, at: 0 }), w({ w: 0.8, h: 2.5, sill: 0.7, at: 0.26 })], fins: ribs((i) => i % 4 === 1) },
    { type: 'open', mat: 'brick', hex: brick, bay: 6, rows: 1, win: [w({ w: 2.9, h: 2.6, sill: 0.45, at: -0.18, cols: 3 }), w({ w: 1.3, h: 2.6, sill: 0.45, at: 0.27, rows: [0.5] })] },
  ]
  part(k, id, rect(761.8, 981.3, 774.5, 1014.2), base, 14.9, (e) => faces(e) === 'S' ? [{ mat: 'brick', hex: brick }]
    : faces(e) === 'N' ? [{ mat: 'ribbed', hex: metal }] : long, { roof, parapet: eave })
  part(k, id, rect(763.6, 1001.3, 773.2, 1014.2), base + 14.9 * M, 4.2, () => [{ mat: 'ribbed', hex: metal }], { roof, parapet: { h: 0.2, hex: dark } })
  // The tower. Its west and east ends carry the metal stair screens.
  const slots = { type: 'open', mat: 'brick', hex: brick, storey: 3.75, count: 4, margin: 0.7, win: w({ w: 2.4, h: 0.75, sill: 2.9, cols: 2, in: 0.35 }) }
  part(k, id, rect(757.2, 1014.2, 784.3, 1025), base, 23.6, (e) => {
    const f = faces(e)
    if (f === 'W') return [{ mat: 'brick', hex: brick }]
    if (f === 'E') return [{ h: 4, type: 'curtain', col: 1.6, frame }, slots]
    return [{ mat: 'brick', hex: brick, fins: { every: 3.2, w: 0.3, out: 0.25, hex: rib, skip: (i, n) => i === 0 || i === n } }]
  }, { roof, parapet: { h: 0.45, w: 1, out: 0.45, hex: 0x4a3c39 } })
  const side = (n) => k.edges.filter((e) => e.id === id && !e.level && faces(e) === n && e.y1 > base + 22 * M).sort((a, b) => b.l - a.l)[0]
  const west = side('W'), top = base + 23.6 * M, half = west.l * 0.47
  // West end: the northern half is a ribbed screen that stands forward of a slotted stair wall.
  k.on(west, half / 2, (base + 3.7 * M + top) / 2, 0.32, half, top - base - 3.7 * M, 0.62, metal, 'rltu'); k.face(west, 0, half, base + 3.7 * M, top, 'ribbed', metal, 0.64)
  k.pane(west, half * 0.5, base + 1.9 * M, 0.05, half * 0.92, 3.1 * M, 'lobby')
  for (let j = 0; j < 5; j++) {
    const y = base + (5.6 + j * 3.75) * M
    k.on(west, half * 0.82, y, 0.66, half * 0.34, 0.55 * M, 0.05, 0x17191c, 'f')
    for (let i = 0; i < 2; i++) if (j) { const u = half + (west.l - half) * (0.42 + i * 0.32); k.on(west, u, y, 0.02, (west.l - half) * 0.29, 0.62 * M, 0.06, frame, 'f'); k.pane(west, u, y, 0.055, (west.l - half) * 0.26, 0.45 * M) }
  }
  for (const t of [0.04, 0.2, 0.25, 0.58, 0.95]) k.on(west, half + (west.l - half) * t, (base + top) / 2, 0.12, 0.2, top - base, 0.24, rib, 'frl')
  // Tall glass on the north flanks of both ends.
  const north = side('N'), glaze = (u0, u1) => {
    const y0 = base + 4.2 * M, y1 = top - 1.2 * M, n = Math.max(1, Math.round((u1 - u0) / (1.5 * M)))
    for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) k.glazed(north, u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n, y0 + ((y1 - y0) * j) / 5, y0 + ((y1 - y0) * (j + 1)) / 5, 0.06, 0x8ea3b2, i, j)
    for (let i = 0; i <= n; i++) k.on(north, u0 + ((u1 - u0) * i) / n, (y0 + y1) / 2, 0.1, 0.05, y1 - y0, 0.1, frame, 'frl')
    for (let j = 0; j <= 5; j++) k.on(north, (u0 + u1) / 2, y0 + ((y1 - y0) * j) / 5, 0.1, u1 - u0, j % 5 ? 0.16 : 0.08, 0.1, frame, 'ftu')
  }
  const at = (x) => (x - north.a[0]) * north.t[0]
  for (const [a, b] of [[758, 761.6], [775.6, 778.6], [780, 783.2]]) glaze(...[at(a), at(b)].sort((p, q) => p - q))
  // South wing: two storeys of ribbed brick under a metal clad roof storey.
  part(k, id, rect(762.2, 1025, 774.2, 1052.2), base, 9.6, () => [
    { h: 3.5, type: 'open', mat: 'brick', hex: brick, bay: 4.2, storey: 3.5, win: w({ w: 2.6, h: 2.3, sill: 0.5, cols: 2 }), fins: { every: 4.2, w: 0.4, out: 0.35, hex: rib } },
    { h: 3.4, type: 'open', mat: 'brick', hex: brick, bay: 4.2, storey: 3.4, win: [w({ w: 1.1, h: 2.3, sill: 0.5, at: -0.22 }), w({ w: 1.1, h: 2.3, sill: 0.5, at: 0.2 })], fins: { every: 1.4, w: 0.3, out: 0.28, hex: rib }, bands: { h: 0.35, out: 0.9, hex: 0x4a3c39, at: 'top' } },
    { mat: 'ribbed', hex: metal }], { roof, parapet: { h: 0.2, hex: dark } })
  // Long thin entrance canopy in the angle of the north wing and the tower.
  const wall = k.edges.find((e) => e.id === id && !e.level && faces(e) === 'W' && Math.abs(e.mid[1] - 997.7) < 1 && e.l > 30), f = (z) => (z - wall.a[1]) * wall.t[1]
  const y = base + 3.55 * M
  k.box(758.6, y, 1010.4, 6.6, 0.34, 21, metal); k.box(758.6, y - 0.19, 1010.4, 6.2, 0.03, 20.6, 0xd9c9b2)
  for (const z of [1001, 1006, 1011]) if (clear(756, z, 0.15)) k.post(756, z, elevation(756, z), y, 0.09, frame)
  k.entrance(wall, f(1008.5), { wide: 7, high: 2, canopy: 0, lamps: false, frame })
  const sg = { ...wall, a: [wall.a[0] - 6.3, wall.a[1]] }
  k.sign(sg, f(1006), y + 0.52, 0, 5.6, 0.66, 'DURHAM HALL', '#fff4dd', '#7d4632'); k.on(sg, f(1006), y + 0.52, -0.05, 5.7, 0.72, 0.08, 0x7d4632, 'btrl')
  door(k, [id], 'DH', { wide: 5, frame, canopy: metal, sign: { fg: '#fff4dd', bg: '#57443f' } })
}

// ---- Student Pavilion: copper box over limestone piers and a slatted, recessed ground floor ----
function pavilion(k, rows) {
  const id = 554566584, copper = 0xa87450, deep = 0x74503c, lime = 0xe2d8c8, frame = 0x55585a, soffit = 0xb97a50
  const hi = 8.2
  const b = k.tower(rows[id][0], (e) => {
    const f = faces(e)
    if (f === 'S') return [
      { h: hi, type: 'arcade', mat: 'paint', hex: deep, in: 2.4, lintel: 0.7, soffit, col: { every: 8.2, w: 1.9, d: 1.3, hex: lime }, back: { col: 0.75, frame: 0x96583c, out: 0.34, mw: 0.16, tint: 0xd8b08a, lines: [0.45] } },
      { type: 'arcade', mat: 'ribbed', hex: deep, in: 3, lintel: 0.8, soffit, col: { every: 80, w: 0.45, d: 3, hex: copper }, back: { rows: 2, col: 1.6, frame, spandrel: { h: 0.9, hex: 0x9fb4ad }, tint: 0xd9e6ea } }]
    if (f === 'W') return [{ h: hi, type: 'curtain', col: 1.7, lines: [0.33, 0.66], frame, tint: 0xe4ddcc }, { mat: 'ribbed', hex: copper }]
    return [{ h: hi - 2.4, type: 'open', mat: 'stone', hex: lime, bay: 6.5, storey: 5.8, win: { w: 2.2, h: 3.4, sill: 0.5, in: 0.35, frame, cols: 2, reveal: lime } }, { mat: 'ribbed', hex: copper }]
  }, { roof: 0xd5cfc6, parapet: { h: 0.35, w: 0.4, hex: 0x4a322a }, plant: { mat: 'ribbed', hex: 0x8f8a82 } })
  const S = k.side(id, 180), E = k.side(id, 90), N = k.side(id, 0), W = k.side(id, 270), y0 = b.high + hi * M, y1 = b.main
  // Broad pale fins across the open front of the copper box.
  for (let i = 0; i < 8; i++) k.on(S, S.l * (i + 0.75) / 8.5, (y0 + y1) / 2 - 0.35, -0.55, 0.14, y1 - y0 - 0.9, 1.15, 0xe9e8e4, 'frl')
  k.on(S, S.l / 2, y0 + 0.75, -0.06, S.l - 0.5, 0.05, 0.05, frame)
  // East side: tall slots and a box window that stands out from the copper.
  for (const [u, w, h, t] of [[0.2, 0.9, 5, 0.5], [0.42, 0.55, 4, 0.55], [0.86, 0.9, 5.4, 0.5]]) { const y = y0 + (y1 - y0) * t; k.on(E, E.l * u, y, 0.02, w, h, 0.06, 0x3a2a24, 'f'); k.pane(E, E.l * u, y, 0.06, w - 0.12, h - 0.12) }
  k.on(E, E.l * 0.62, (y0 + y1) / 2 + 0.4, 1, 4.6, 5.2, 2, copper, 'rltu'); k.face(E, E.l * 0.62 - 2.3, E.l * 0.62 + 2.3, (y0 + y1) / 2 - 2.2, (y0 + y1) / 2 + 3, 'ribbed', copper, 2.003)
  k.on(E, E.l * 0.62 - 1.5, (y0 + y1) / 2 + 0.4, 2.02, 1.1, 4.4, 0.06, 0x3a2a24, 'f'); k.pane(E, E.l * 0.62 - 1.5, (y0 + y1) / 2 + 0.4, 2.06, 1, 4.3)
  for (let i = 1; i < 6; i++) { const u = (N.l * i) / 6; k.on(N, u, (y0 + y1) / 2, 0.02, 1, 4.4, 0.06, 0x3a2a24, 'f'); k.pane(N, u, (y0 + y1) / 2, 0.06, 0.88, 4.3) }
  // Perforated copper soffit and bright fascia under the measured entrance canopy.
  const c = [805, 1193.6], y = Math.max(elevation(800, 1186), elevation(810, 1201)) + 9 * M
  k.box(c[0], y - 0.32, c[1], 10.6, 0.1, 15.6, 0xb98a55); k.box(c[0], y - 0.12, c[1], 10.9, 0.3, 15.9, 0x9c9a94, 0, 'fbrl')
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) if ((i * 3 + j * 5) % 4) k.box(c[0] - 4.2 + j * 2.1, y - 0.38, c[1] - 6.6 + i * 2.2, 1.5, 0.01, 0.8, 0xf2ddb4, 0, 'u')
  door(k, [id], 'STPV', { wide: 6.4, high: 2.3, frame, canopy: 0xa9684a, sign: { fg: '#fff4e2', bg: '#6e4433' } })
  k.entrance(W, W.l * 0.8, { wide: 6, high: 2.2, frame, canopy: 0, lamps: false })
}

// ---- University Club, the old science hall of 1909: brick, arched windows and tiled gables ----
function club(k, rows) {
  const id = 30406689, ring = rows[id][0][1][0], xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), base = ground(ring)
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), brick = 0xc4694a, sash = 0x4d564f, trim = 0xe9dfca, tile = 0xb0604a, eaves = 9.6
  const lo = { w: 1.35, h: 2.6, sill: 0.7, in: 0.3, frame: sash, rows: [0.5], reveal: 0x9a5438, sillHex: 0xc79478, bar: 0.09 }, up = { ...lo, h: 2.1, sill: 0.8 }
  const zones = (count) => (e) => [{ h: 1.2, mat: 'stone', hex: 0xa9785f }, { h: 4.3, type: 'open', mat: 'brick', hex: brick, storey: 4.3, count, win: lo, skip: (i, j, n) => faces(e) === 'W' && i === (n >> 1) }, { type: 'open', mat: 'brick', hex: brick, count, rows: 1, win: up }]
  const w = (x1 - x0) * 0.34, inset = 1.5, o = { roof: tile, parapet: { h: 0.34, w: 0.5, out: 0.35, hex: trim } }, plain = [{ mat: 'brick', hex: brick }]
  part(k, id, rect(x0, z0, x0 + w, z1), base, eaves, (e) => faces(e) === 'E' ? plain : zones(faces(e) === 'W' ? 9 : 3)(e), o)
  part(k, id, rect(x1 - w, z0, x1, z1), base, eaves, (e) => faces(e) === 'W' ? plain : zones(faces(e) === 'E' ? 8 : 3)(e), o)
  part(k, id, rect(x0 + w, z0 + inset, x1 - w, z1 - inset), base, eaves, (e) => 'EW'.includes(faces(e)) ? plain : zones(3)(e), o)
  const y = base + eaves * M + 0.2, look = { tile, wall: brick, trim, over: 0.4, parapet: true }, rise = w / 2 * 1.05
  gable(k, x0, z0, x0 + w, z1, 'z', y, rise, look); gable(k, x1 - w, z0, x1, z1, 'z', y, rise, look)
  gable(k, x0 + w / 2, z0 + inset, x1 - w / 2, z1 - inset, 'x', y, rise, { ...look, trim: undefined })
  // Attic windows in the gables, and the small gabled dormers on the fronts.
  for (const e of k.edges.filter((e) => e.id === id && 'NS'.includes(faces(e)) && (e.mid[1] < z0 + 0.1 || e.mid[1] > z1 - 0.1))) { k.on(e, e.l / 2, y + rise * 0.36, 0.02, 0.62, 0.95, 0.08, sash); k.pane(e, e.l / 2, y + rise * 0.36, 0.07, 0.48, 0.8) }
  const dorm = (e, u) => {
    k.on(e, u, y + 0.62, -0.5, 2.7, 1.3, 1.1, brick, 'frl'); for (const [v, h] of [[-0.85, 0.7], [0, 1], [0.85, 0.7]]) { k.on(e, u + v, y + 0.35 + h / 2, 0.07, 0.5, h, 0.04, sash, 'f'); k.pane(e, u + v, y + 0.35 + h / 2, 0.095, 0.38, h - 0.1) }
    const c = k.P(e, u, 0, -1.2), z = 'WE'.includes(faces(e))
    gable(k, c[0] - (z ? 1.3 : 1.35), c[2] - (z ? 1.35 : 1.3), c[0] + (z ? 1.3 : 1.35), c[2] + (z ? 1.35 : 1.3), z ? 'x' : 'z', y + 1.27, 1.05, { ...look, over: 0.15 })
  }
  const W = k.side(id, 270), S = k.edges.find((e) => e.id === id && faces(e) === 'S' && Math.abs(e.mid[0] - (x0 + x1) / 2) < 0.5)
  dorm(W, W.l / 2); dorm(S, S.l / 2)
  // West front: round arched green doors under a brick hood, up a flight of steps.
  const u = W.l / 2, f = base + 1.2 * M
  k.on(W, u, f + 1.35, 0.1, 2.3, 2.9, 0.2, brick, 'frl'); k.on(W, u, f + 2.86, 0.25, 3.3, 0.26, 0.6, 0xb0573c); k.on(W, u, f + 3.1, 0.18, 2.4, 0.22, 0.4, brick)
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 8, r = 0.72, q = (j) => [u - Math.cos(j * Math.PI / 8) * r, f + 1.55 + Math.sin(j * Math.PI / 8) * r]; k.bar(W, ...q(i), ...q(i + 1), 0.24, 0.16, 0.1, 0x8f4a33, 'ftu'); k.on(W, u - Math.cos(a) * 0.32, f + 1.52 + Math.sin(a) * 0.3, 0.215, 0.36, 0.36, 0.02, 0x9fb7b4, 'f') }
  for (const s of [-1, 1]) { k.on(W, u + s * 0.33, f + 0.77, 0.22, 0.62, 1.52, 0.06, 0x5f7f78); k.on(W, u + s * 0.33, f + 1.15, 0.255, 0.4, 0.5, 0.02, 0xa9c0bd, 'f') }
  for (let i = 0; i < 6; i++) k.on(W, u, base + (6 - i) * 0.0625, 0.45 + i * 0.22, 2.5, (6 - i) * 0.125, 0.24, 0xb9a48e, 'frlt')
  k.sign(W, u, f + 2.86, 0.56, 2.9, 0.2, nameOf('UCLUB').toUpperCase(), '#f4e6cf', '#8f4a33')
  // South porch between the gables, up from the garden.
  const p = S.l / 2; k.on(S, p, base + 0.38, 0.75, 3, 0.76, 1.5, 0xa9785f); for (let i = 0; i < 6; i++) k.on(S, p, base + (6 - i) * 0.0625, 1.6 + i * 0.22, 2.2, (6 - i) * 0.125, 0.24, 0xb9a48e, 'frlt')
  k.on(S, p, f + 0.95, 0.04, 1.4, 1.9, 0.1, trim); k.pane(S, p, f + 0.9, 0.1, 1.1, 1.7, 'lobby')
  for (const s of [-1, 1]) { k.on(S, p + s * 1.35, f + 0.45, 0.75, 0.05, 0.06, 1.5, 0x33383a); k.on(S, p + s * 1.35, f + 0.2, 1.45, 0.05, 0.5, 0.05, 0x33383a) }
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
  const b = k.tower(rows[id][0], () => [{ h: 4.6, mat: 'brick', hex: brick }, { mat: 'paint', hex: 0x8a7458, louvres: { every: 0.42, h: 0.2, out: 0.3, gap: 0.45, hex: louvre } }], { main: 7.74, tiers: [], roof: 0x9c958b, parapet: { h: 0.7, w: 0.9, out: 0.95, hex: blade } })
  for (const e of k.edges.filter((e) => e.id === id && !e.level)) {
    const n = Math.round(e.l / (3 * M)), mid = b.high + 4.6 * M, top = b.main + 0.45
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
  P(rect(756, 1206, 765, 1218.2), 9.6, (e) => 'N'.includes(faces(e)) ? [{ h: 5, ...glass({ lines: [0.68] }) }, { h: 0.8, mat: 'paint', hex: green }, { h: 2.9, ...glass({ lines: [0.45] }) }, wall]
    : faces(e) === 'S' ? [{ h: 5.2, ...slit, storey: 5.2 }, { ...slit, bands: { h: 0.3, out: 1.2, hex: white, at: 'top' } }] : [wall])
  // Signed entrance hall. Dark green steel, glass from floor to roof, brick above.
  P([[764.5, 1209.4], [777.2, 1209.2], [777.2, 1232], [764.5, 1232]], 9.6, (e) => faces(e) === 'N' ? [{ h: 7.9, type: 'curtain', col: 1.75, rows: 1, lines: [0.27, 0.5, 0.75], frame: green, tint: 0xcdd9dc, mw: 0.11 }, wall]
    : faces(e) === 'W' ? [{ h: 5, type: 'curtain', col: 3, frame: 0xd8d2c5, mw: 0.4, out: 0.3, tint: 0xb8c4c8 }, { h: 0.6, mat: 'paint', hex: green }, { h: 2.6, ...glass({}) }, wall] : [wall])
  // Blank brick hall east of the entrance, its ground floor open to the terrace under a green beam.
  P(rect(777.2, 1205.2, 789.6, 1232), 11.2, (e) => faces(e) === 'N' ? [{ h: 5, type: 'arcade', mat: 'paint', hex: green, in: 4.5, lintel: 0.7, soffit: 0xe6dfcf, col: { every: 6.4, w: 0.45, hex: green }, back: { col: 1.6, lines: [0.65], frame: white } }, wall]
    : [{ h: 5, ...glass({ lines: [0.65] }) }, wall])
  P([[789.6, 1209.4], [807, 1209], [807, 1218.4], [802, 1218.4], [802, 1232], [789.6, 1232]], 5.6, () => [glass({ lines: [0.65], frame: green }), { h: 1, mat: 'paint', hex: green }])
  // West wing, centre hall, and the big south blocks.
  P(rect(755.8, 1231, 770, 1248), 9.6, (e) => faces(e) === 'W' ? [{ h: 1.4, ...wall }, { ...slit, h: 3.4, storey: 3.4, bay: 3.6, skip: (i, j, n) => i > n - 2, win: { ...slit.win, h: 1.6, sill: 0.9 } }, { ...slit, h: 3.6, storey: 3.6, skip: (i, j, n) => i < 1, win: { ...slit.win, sill: 0.7 } }, wall]
    : [{ h: 4.6, ...glass({ col: 1.9, lines: [0.5], frame: green }) }, { h: 0.5, mat: 'paint', hex: green }, { h: 2.6, ...glass({}) }, wall])
  P(rect(770, 1232, 802.3, 1248), 12.2, (e) => faces(e) === 'E' ? [{ ...slit, bay: 5 }] : [wall])
  P(rect(781, 1247, 807, 1274.2), 14.6, (e) => faces(e) === 'E' ? [{ h: 4.8, ...wall }, { ...slit, bay: 5.4 }] : faces(e) === 'S' ? [{ h: 4.8, type: 'open', ...wall, bay: 6.5, storey: 4.8, win: { w: 3.6, h: 3.4, sill: 0.05, in: 0.5, frame: dark, cols: 3 } }, wall] : [wall])
  // South-west block: brick floats on mosaic columns in front of cast coffered walls.
  const ring = rect(756, 1250.8, 781.2, 1276), lower = 4.6
  float(k, id, ring, base, lower, 11.4, () => [{ h: 0.4, mat: 'paint', hex: green }, wall], { roof, soffit: 0xe8e2d4, parapet: cap.parapet })
  const inner = k.sides([rect(757.9, 1252.7, 781.2, 1274.1)])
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
  for (let z = 1251.4; z < 1276; z += 4.8) col(756.6, z)
  for (let x = 761.4; x < 781; x += 4.8) col(x, 1275.4)
  // Tall framed windows standing out from the brick, over the west and south doors.
  const frame = (e, u, hex) => {
    const y0 = base + 4.9 * M, y1 = base + 11.9 * M, w = 2.9
    for (const s of [-1, 1]) k.on(e, u + s * w / 2, (y0 + y1) / 2, 0.42, 0.26, y1 - y0, 0.9, hex); for (const y of [y0, y1]) k.on(e, u, y, 0.42, w + 0.26, 0.26, 0.9, hex)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) k.glazed(e, u - w / 2 + (i * w) / 5, u - w / 2 + ((i + 1) * w) / 5, y0 + ((y1 - y0) * j) / 5, y0 + ((y1 - y0) * (j + 1)) / 5, 0.3, 0xdccba4, i, j)
    for (let i = 1; i < 5; i++) { k.on(e, u - w / 2 + (i * w) / 5, (y0 + y1) / 2, 0.4, 0.13, y1 - y0, 0.2, dark, 'frl'); k.on(e, u, y0 + ((y1 - y0) * i) / 5, 0.38, w, 0.1, 0.16, dark, 'ftu') }
  }
  const up = (n) => k.edges.filter((e) => e.id === id && faces(e) === n && Math.abs(e.y0 - base - lower * M) < 0.01)[0], W = up('W'), S = up('S')
  frame(W, span(W, 1258, 1258, 1)[0], 0xd8d3c6); frame(S, span(S, 774.5, 774.5)[0], 0x4b433d)
  const porch = (e, u, name) => { const y = base; for (const s of [-1, 1]) k.on(e, u + s * 1.75, y + 1.35, 0.75, 0.3, 2.7, 1.5, 0xe0dbcf); k.on(e, u, y + 2.55, 0.75, 3.8, 0.4, 1.6, 0xe0dbcf); k.entrance(e, u, { name, wide: 3.1, high: 2.1, canopy: 0, lamps: false, frame: dark, sign: { out: 1.62, lift: 0.45, w: 2.9, h: 0.3, fg: '#5a3a26', bg: '#e0dbcf' } }) }
  const west = inner.find((e) => faces(e) === 'W'), south = inner.find((e) => faces(e) === 'S')
  porch({ ...west, id }, span(west, 1258, 1258, 1)[0], 'WEST ENTRANCE'); porch({ ...south, id }, span(south, 774.5, 774.5)[0], '')
  part(k, id, rect(760, 1247.8, 781.2, 1251), base, 9.6, () => [{ h: 4.4, type: 'curtain', col: 1.5, frame: dark }, wall], cap)
  // Everyday west door into the food court wing, where the map puts the building's entrance.
  door(k, [id], 'mu', { name: '', wide: 3, high: 2.1, canopy: green, frame: dark })
  // The front itself: folded canopy, white letters standing on it, and five pairs of doors.
  const F = k.edges.find((e) => e.id === id && faces(e) === 'N' && Math.abs(e.mid[1] - 1209.3) < 0.2 && Math.abs(e.mid[0] - 771) < 1), y = base + 4.55 * M, folds = 5, w = F.l * 0.94 / folds, deep = 2.4
  for (let i = 0; i < folds; i++) for (const s of [0, 1]) {
    const u0 = F.l * 0.03 + (i + s / 2) * w, u1 = u0 + w / 2, a = y + (s ? 0.42 : 0), b = y + (s ? 0 : 0.42), q = (u, h, o) => k.P(F, u, h, o)
    k.quad('paint', q(u0, a + 0.1, deep), q(u1, b + 0.1, deep), q(u1, b + 0.1, 0), q(u0, a + 0.1, 0), 0xb9b4a6); k.quad('paint', q(u0, a, 0), q(u1, b, 0), q(u1, b, deep), q(u0, a, deep), 0x7d7666)
    k.quad('paint', q(u0, a - 0.02, deep + 0.01), q(u1, b - 0.02, deep + 0.01), q(u1, b + 0.14, deep + 0.01), q(u0, a + 0.14, deep + 0.01), 0x8f8a7c)
  }
  for (let i = 0; i <= folds; i++) k.on(F, F.l * 0.03 + i * w, base + 2.27 * M, 0.35, 0.16, 4.54 * M, 0.16, green)
  k.on(F, F.l / 2, y + 0.58, deep - 0.25, F.l * 0.86, 0.07, 0.1, white)
  letters(k, F, F.l / 2, y + 0.66, deep - 0.22, F.l * 0.8, 0.78, 'MEMORIAL UNION', 0xf4f2ec)
  for (let i = 0; i < 4; i++) { const u = F.l * (0.2 + i * 0.2); k.on(F, u, base + 0.95, 0.14, 1.75, 1.92, 0.08, white, 'frlt'); for (const s of [-1, 1]) { k.pane(F, u + s * 0.43, base + 0.94, 0.19, 0.76, 1.74, 'lobby'); k.on(F, u + s * 0.08, base + 0.85, 0.22, 0.03, 0.6, 0.04, 0xc9cbcb) } }
}
// Solid block letters, drawn as bars on a 4 by 6 grid so they stand free against the glass.
const GLYPH = { A: '0010,1012,1202,1000.0:0006,4046,0646,0343', C: '0006,0040,0646', D: '0006,0030,0636,3141,3545,4145', E: '0006,0040,0646,0333', F: '0006,0646,0333', G: '0006,0040,0646,4043,2343', H: '0006,4046,0343', I: '2026', L: '0006,0040', M: '0006,4046,0623,4623', N: '0006,4046,0640', O: '0006,4046,0040,0646', R: '0006,0646,4643,0343,2340', S: '0040,4043,0343,0306,0646', T: '2026,0646', U: '0006,4046,0040', Y: '2023,0623,4623' }
function letters(k, e, u, y, w, wide, high, text, hex) {
  const n = text.length, step = wide / n, sx = step * 0.62 / 4, sy = high / 6
  ;[...text].forEach((c, i) => {
    if (!GLYPH[c]) return
    const x = u - wide / 2 + (i + 0.19) * step
    for (const s of GLYPH[c].split(':').at(-1).split(',')) { const [a, b, p, q] = [...s].map(Number), t = sx * 1.05; if (a === p) k.on(e, x + a * sx, y + (b + q) / 2 * sy, w, t, (q - b) * sy + t, 0.1, hex); else if (b === q) k.on(e, x + (a + p) / 2 * sx, y + b * sy, w, (p - a) * sx + t, t, 0.1, hex); else k.bar(e, x + a * sx, y + b * sy, x + p * sx, y + q * sy, w, t, 0.1, hex, 'ftubrl') }
  })
}

// ---- Coor Hall: a blue glass box on round columns, raw concrete stairs and sloping walls ----
function coor(k, rows) {
  const id = 12350155, base = ground(rows[id][0][1][0]), conc = 0xd3cdc2, white = 0xe9e8e6, frame = 0x4a6f8c, lift = 6.2, top = 27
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
  // Concrete service tower on the south, with louvred slots, and pale metal walls beside it.
  part(k, id, rect(603.6, 1126, 610.4, 1134.2), base, 31, (e) => [{ h: 6, mat: 'concrete', hex: conc }, { type: 'open', mat: 'concrete', hex: conc, storey: 4.4, count: e.l > 5 ? 2 : 1, win: { w: 3.6, h: 2.7, sill: 0.9, in: 0.5, cols: 5, bar: 0.22, frame: conc, tint: 0x4e5357, reveal: 0xbdb6aa } }], { roof: conc, parapet: { h: 0.3, hex: conc } })
  part(k, id, rect(589, 1126, 603.6, 1130), base, 27.5, () => [{ h: 6, mat: 'concrete', hex: conc }, { mat: 'panel', hex: white, bands: { h: 0.1, out: 0.02, hex: 0x8d9296, first: 1 } }], { roof: 0xdad7d0, parapet: { h: 0.25, hex: white } })
  part(k, id, rect(586, 1107, 589.4, 1111.2), base, 31, () => [{ mat: 'concrete', hex: conc }], { roof: conc, parapet: { h: 0.2, hex: conc } })
  // North stair: a raw concrete blade, white panels, and open flights with railings.
  const N = out.find((e) => faces(e) === 'N'), [n0, n1] = span(N, 621, 627)
  k.on(N, n0 + 0.4, base + 13.8 * M, 1, 0.5, 27.6 * M, 2, conc); k.on(N, n1 - 0.4, base + 14.4 * M, 1, 0.8, 28.8 * M, 2, white)
  for (let j = 0; j < 7; j++) { const y = base + (3.6 + j * 3.2) * M; k.on(N, (n0 + n1) / 2, y, 1, n1 - n0 - 1.2, 0.16, 1.9, 0x5d5c5a); for (const h of [0.3, 0.6]) k.on(N, (n0 + n1) / 2, y + h, 1.95, n1 - n0 - 1.2, 0.04, 0.04, 0x3b3c3d); k.bar(N, n0 + 1, y - 3.2 * M, n1 - 1, y, 1.4, 0.2, 0.9, 0x4c4b49, 'fbtu') }
  // Lecture halls: long walls of board-marked concrete whose tops slope down to the walk.
  part(k, id, rect(575.8, 1126.2, 603.6, 1141.6), base, 6.4, (e) => faces(e) === 'S' ? [{ mat: 'concrete', hex: conc }] : [{ mat: 'concrete', hex: conc }], { roof: 0xd8d3c9, parapet: { h: 0.5, hex: conc } })
  const L = [615.6, 638.4], Z = [1134.2, 1141.4], at = (x) => base + (8.2 - 6 * (x - L[0]) / (L[1] - L[0])) * M, uv = (x, y) => [x / 3, y / 3]
  const wall = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 3)); for (let i = 0; i < n; i++) { const f = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [a, b] = [f(i / n), f((i + 1) / n)], ya = at(a[0]), yb = at(b[0]), bot = base - 0.4; k.quad('wall concrete', [a[0], bot, a[1]], [b[0], bot, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]], conc, [i, 0, i + 1, (ya - bot) / 3]) } }
  wall(L[0], Z[1], L[1], Z[1]); wall(L[1], Z[0], L[0], Z[0]); wall(L[0], Z[0], L[0], Z[1]); wall(L[1], Z[1], L[1], Z[0])
  k.quad('paint', [L[0], at(L[0]), Z[1]], [L[1], at(L[1]), Z[1]], [L[1], at(L[1]), Z[0]], [L[0], at(L[0]), Z[0]], 0xc9c3b8)
  const sg = { a: [L[0], Z[1]], t: [1, 0], n: [0, 1], l: L[1] - L[0] }
  letters(k, sg, 9.4, base + 2.1, 0.05, 9.6, 0.52, 'LATTIE F COOR HALL', 0x8c8c8a)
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

// ---- School of Human Evolution and Social Change (Industrial Arts, 1914): buff brick and a portico ----
function evolution(k, rows) {
  const id = 29216912, row = rows[id][0], brick = 0xe3c698, stone = 0xeee2c4, sash = 0x8a8f8c, b0 = 2.2
  const win = { w: 1.5, h: 2.5, sill: 1.1, in: 0.3, rows: [0.5], frame: 0xe8e0cc, tint: 0xa9adab, sillHex: stone, reveal: 0xb8946a, bar: 0.1 }
  const b = k.tower(row, (e) => {
    const w = e.l > 5 ? { type: 'open', mat: 'brick', hex: brick, bay: e.l > 15 ? 3.4 : 3 } : { mat: 'brick', hex: brick }
    return [{ h: b0, type: e.l > 5 ? 'open' : 'solid', mat: 'stucco', hex: stone, bay: 3.4, storey: b0, win: { w: 1.4, h: 0.9, sill: 0.8, in: 0.3, cols: 2, frame: sash, reveal: stone }, bands: { h: 0.18, out: 0.1, hex: stone, at: 'top' } }, { ...w, h: 4.4, storey: 4.4, win }, { ...w, h: 4.2, storey: 4.2, win: { ...win, h: 2.2 } }, { mat: 'brick', hex: brick, bands: { h: 0.45, out: 0.5, hex: stone, at: 'base' } }]
  }, { roof: 0xdad2c2, parapet: { h: 0.3, w: 0.5, out: 0.12, hex: stone }, plant: { mat: 'stucco', hex: 0xdccfb6 }, plinth: stone })
  // Court front: four round columns and a pediment over a long flight of steps.
  const e = b.edges.find((e) => !e.level && faces(e) === 'E' && e.l > 5 && e.mid[0] < 722), u = e.l / 2, f = b.high + b0 * M, y1 = f + 7.2 * M, d = 1.7
  k.on(e, u, b.high + b0 * M / 2, d / 2, 8, b0 * M, d, stone); k.on(e, u, y1 + 0.35, d / 2, 8.2, 0.7, d, stone)
  for (const s of [-1.5, -0.5, 0.5, 1.5]) { const p = k.P(e, u + s * 2.3, 0, d - 0.42); k.lathe(p[0], p[2], [[0.42, f], [0.42, f + 0.14], [0.33, f + 0.2], [0.33, f + 1.5], [0.27, y1 - 0.25], [0.4, y1 - 0.12], [0.4, y1]], 0xf0e4c6, 18) }
  const tri = (w, hex, k1) => { const a = k.P(e, u - 4.2 * k1, y1 + 0.7 + (1 - k1) * 0.3, w), c = k.P(e, u + 4.2 * k1, y1 + 0.7 + (1 - k1) * 0.3, w), t = k.P(e, u, y1 + 0.7 + 1.15 * k1 + (1 - k1) * 0.3, w), m = k.P(e, u, y1 + 0.7 + (1 - k1) * 0.3, w); k.quad('paint', a, m, t, t, hex); k.quad('paint', m, c, t, t, hex) }
  tri(d - 0.12, brick, 0.93)
  for (const s of [-1, 1]) k.bar(e, u + (s < 0 ? -4.35 : 0), y1 + (s < 0 ? 0.72 : 1.9), u + (s < 0 ? 0 : 4.35), y1 + (s < 0 ? 1.9 : 0.72), d / 2 + 0.05, 0.2, d + 0.2, stone, 'fbtu')
  k.on(e, u, f + 1.1, 0.06, 1.7, 2.2, 0.12, stone); k.pane(e, u, f + 1, 0.14, 1.3, 1.95, 'lobby')
  const n = 11, rise = b0 * M / n; for (let i = 0; i < n; i++) k.on(e, u, b.high + (n - i) * rise / 2, d + 0.13 + i * 0.26, 3, (n - i) * rise, 0.27, 0xcfc4b0, 'frlt')
  for (const s of [-1, 1]) { k.on(e, u + s * 1.75, b.high + 0.45, d + 1.4, 0.4, 0.9, 2.8, stone); k.bar(e, u + s * 1.2, b.high, u + s * 1.2, b.high + 0.01, d, 0.01, 0.01, sash) }
  door(k, [id], 'SHESC', { wide: 3, frame: 0x6b5a45, canopy: stone, name: '' })
}

// ---- Music Building: Wesley Peters' ribbed drum, its brick wing, and the pink arcade on Gammage Parkway ----
function music(k, rows) {
  const id = 28822215, base = ground(rows[id][0][1][0]), clay = 0xe0a477, brick = 0xcf8560, pink = 0xd0a795, roof = 0xcdb9a9, dark = 0x2c2a2e
  const cx = 526.4, cz = 1214.2, R = 12.8, N = 56, H = 19.5, skirt = 3.5, step = 3.75, top = 18.3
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
  k.lathe(cx, cz, [[R - 0.35, base + 17 * M], [0, base + 17 * M]].map(([r, y]) => [r, y]), roof, N)
  k.lathe(cx, cz, [[R - 0.3, y0 - 0.05], [R - 2.6, y0 - 0.05]].reverse(), 0xb58a74, N)
  for (const [x, z] of [[527.2, 1206.8], [533.8, 1213.4]]) k.lathe(x, z, [[2, base + 17 * M], [2, base + 22 * M], [0, base + 22 * M]], 0xe3d8ca, 20)
  // Recessed ground floor: dark brick and glass doors.
  const inner = k.sides([Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return [cx + (R - 2.4) * Math.sin(t), cz - (R - 2.4) * Math.cos(t)] })])
  inner.forEach((e, i) => k.zone(e, base - 0.4, y0, i % 4 === 1 ? { type: 'curtain', rows: 1, col: 1.2, frame: 0x4a3a32 } : { mat: 'brick', hex: 0xa9694c }))
  // Brick recital wing with three scalloped courses, the highest open to the sky.
  const wing = part(k, id, [[527.4, 1195.2], [533, 1195.2], [544, 1207], [544, 1212], [536, 1212], [527.4, 1204]], base, 10.4, () => [{ mat: 'brick', hex: brick }], { roof, parapet: { h: 0.02, hex: brick } })
  for (const e of wing.edges) {
    const n = Math.max(1, Math.round(e.l / 1.15)), b = e.l / n
    if (faces(e) === 'S' || faces(e) === 'W' && e.l < 9) continue
    for (let i = 0; i < n; i++) { for (const y of [1.35, 5.7]) moon(e, (i + 0.5) * b, base + y * M, 0.05, b * 0.36, clay); moon(e, (i + 0.5) * b, base + 10.95 * M, 0.02, b * 0.36, clay, true); k.on(e, i * b, base + 10.75 * M, -0.05, 0.2, 0.5, 0.3, clay, 'frlb') }
    for (const y of [1.55, 5.9, 11.15]) k.on(e, e.l / 2, base + y * M, 0.05, e.l + 0.2, 0.24, 0.3, clay)
  }
  // Practice-room blocks, stuccoed, with an arcade the length of the street front.
  const cap = { roof, parapet: { h: 0.35, w: 0.35, out: 0.05, hex: pink } }, slot = { w: 0.8, h: 1.7, sill: 1.1, in: 0.35, frame: 0x4d5157, reveal: 0xb78f7f }, st = { mat: 'stucco', hex: pink }
  const walls = (e) => faces(e) === 'S' ? [{ h: 4.5, type: 'arcade', ...st, in: 3, lintel: 0.5, soffit: 0xb58f80, col: { every: 4.1, w: 1.5, d: 1.3 }, back: { type: 'open', ...st, hex: 0xb9806c, bay: 4.1, storey: 4.5, win: { w: 1.9, h: 3.2, sill: 0.1, frame: 0x51453f, cols: 2, rows: [0.7] } } }, { type: 'open', ...st, bay: 4.1, storey: 4.2, win: slot, bands: { h: 0.12, out: 0.06, hex: pink, first: 1 } }]
    : [{ h: 4.4, ...st }, { type: 'open', ...st, bay: 3.6, storey: 4.2, win: slot }]
  part(k, id, rect(480, 1198, 506.5, 1235.7), base, 8.7, walls, cap)
  part(k, id, rect(506.5, 1230, 540.4, 1235.7), base, 8.7, walls, cap)
  part(k, id, rect(506.3, 1210.2, 515, 1219.2), base, 7.7, () => [{ type: 'open', ...st, bay: 4, win: slot }], cap)
  part(k, id, rect(483, 1202, 503.5, 1228), base, 11.4, () => [{ ...st }], cap)
  const S = k.edges.filter((e) => e.id === id && faces(e) === 'S' && Math.abs(e.mid[1] - 1235.7) < 0.1)
  for (const e of S) {
    const n = Math.round(e.l / (4.1 * M)), b = e.l / n
    // Recessed squares under the parapet, buttress piers, and a pipe rail on brackets.
    for (let i = 0; i <= n; i++) if (Math.abs(e.a[0] + i * b - 508.5) > 2.4) k.on(e, Math.min(e.l - 0.45, Math.max(0.45, i * b)), base + 3.3 * M - 0.35, 0.12, 0.85, 6.6 * M + 0.7, 0.34, pink, 'frltu')
    k.on(e, e.l / 2, base + 6.9 * M, 0.55, e.l, 0.09, 0.09, 0x8b7a6b); for (let i = 0; i <= n; i++) k.on(e, i * b, base + 6.75 * M, 0.42, 0.07, 0.3, 0.4, 0x8b7a6b)
    for (let i = 0; i < n; i++) k.on(e, (i + 0.5) * b, base + 7.75 * M, 0.02, b * 0.5, 0.5, 0.05, 0xbf9585, 'f')
  }
  // Round pavilion on the corner, open below on four piers.
  const px = 477.9, pz = 1235, r = 2.95, g = base, q = 28
  k.lathe(px, pz, [[r, g + 4.4 * M], [r, g + 8 * M], [r + 0.12, g + 8.05 * M], [r + 0.12, g + 10.4 * M], [r - 0.3, g + 10.4 * M], [r - 0.3, g + 9.8 * M], [0, g + 9.8 * M]], pink, q)
  k.lathe(px, pz, [[0, g + 4.38 * M], [r, g + 4.4 * M]].reverse().map(([a, y]) => [a, y]), pink, q)
  for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2 + 0.26, x = px + (r - 0.35) * Math.sin(t), z = pz + (r - 0.35) * Math.cos(t); k.box(x, g + 2.1 * M, z, 1.25, 4.7 * M, 0.7, pink, t) }
  k.lathe(px, pz, [[1.5, g - 0.3], [1.5, g + 4.4 * M]], 0xb9806c, 20)
  for (let i = 0; i < 8; i++) { const t = (i / 8) * Math.PI * 2 + 0.2; k.box(px + r * Math.sin(t), g + 6.6 * M, pz + r * Math.cos(t), 0.4, 1.7 * M, 0.06, 0x3f4b57, t) }
  // Street entrance: battered piers, a bowed wall with one tall window, and the name.
  const e = S.find((e) => Math.abs(e.mid[0] - 508.5) < e.l / 2), u = span(e, 508.5, 508.5)[0]
  for (const s of [-1, 1]) { k.on(e, u + s * 1.95, base + 4.7 * M - 0.35, 0.5, 1.1, 9.4 * M + 0.7, 1, pink); k.on(e, u + s * 2.5, base + 0.4, 1.5, 1.05, 2.2, 1.1, pink) }
  k.on(e, u, base + 7.4 * M, 0.35, 2.4, 5.6 * M, 0.6, pink); k.on(e, u, base + 7.9 * M, 0.68, 0.62, 3 * M, 0.06, 0x3f4b57, 'frlt')
  k.sign(e, u, base + 5.4 * M, 0.67, 1.9, 0.42, 'MUSIC', '#6d4b40', '#cda491')
  k.entrance({ ...e, id }, u, { name: '', wide: 2.7, high: 2.4, canopy: 0, lamps: false, frame: 0x51453f })
}

// ---- Nelson Fine Arts Center: mauve stucco boxes, the fly tower, and the curved brick arcade ----
function nelson(k, rows) {
  const id = 12350154, row = rows[id][0], mauve = 0xac8d84, brick = 0xcf8560, st = { mat: 'stucco', hex: mauve }, roof = 0xcfc4bc, dark = 0x3a3335
  const arc = (e) => e.mid[1] > 1165.5 && e.mid[0] > 531 && e.mid[0] < 578.8 && e.n[1] > 0.05 && e.mid[1] < 1194.6
  const b = k.tower(row, (e, level) => {
    if (!level && arc(e)) return e.mid[0] > 541 ? [{ type: 'arcade', mat: 'brick', hex: brick, in: 3, lintel: 0.9, soffit: 0xc7a795, arch: 1, col: { every: 5.2, w: 1.1, d: 0.7 }, back: { type: 'open', ...st, bay: 0.95, storey: 0.85, margin: 0.3, win: { w: 0.4, h: 0.4, sill: 0.25, in: 0.12, frame: dark, tint: 0x6e6266 } } }] : [{ mat: 'brick', hex: brick }]
    return [st]
  }, { roof, parapet: { h: 0.12, w: 0.3, out: 0, hex: mauve }, plant: { mat: 'stucco', hex: mauve }, plinth: mauve })
  // Square punched openings in blocks of four by four.
  const grid = (e, u, y, n = 4, m = 4) => { for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) k.on(e, u + (i - (n - 1) / 2) * 0.62, y + j * 0.62, 0.012, 0.34, 0.34, 0.03, dark, 'f') }
  for (const e of b.edges) if (!arc(e) && e.l > 10 && !(faces(e) === 'N' && e.l > 30)) grid(e, e.l * 0.3, b.high + 1.1)
  const high = (n, y) => k.edges.filter((e) => e.id === id && e.level && faces(e) === n && e.y1 > b.high + y * M).sort((p, q) => q.l - p.l)[0]
  const w = high('E', 10); if (w) grid(w, w.l * 0.72, w.y0 + 0.9)
  const s = high('S', 10); if (s) grid(s, s.l * 0.8, s.y0 + 0.9)
  // The tower's west edge runs up into a blade.
  const t = b.tiers.find(([y]) => (y - b.high) * 1.6 > 20 && (y - b.high) * 1.6 < 26)
  if (t) { const q = t[1][0], x0 = Math.min(...q.map((p) => p[0])), z0 = Math.min(...q.map((p) => p[1])), z1 = Math.max(...q.map((p) => p[1])); const y = t[0], up = 5.6 * M, a = 1.1, P = (x, h, z) => [x, h, z]
    k.quad('paint', P(x0, y, z1), P(x0 + a, y, z1), P(x0 + a, y, z1), P(x0, y, z1), mauve)
    for (const [xx, d] of [[x0 - 0.01, -1], [x0 + a, 1]]) { const v = [P(xx, y, z1), P(xx, y, z0), P(xx, y + up, z0), P(xx, y + up * 0.2, z1)]; k.quad('paint', ...(d < 0 ? [v[1], v[0], v[3], v[2]] : v), mauve, [0, 0, 1, 1], d < 0 ? 0.95 : 1) }
    k.quad('paint', P(x0, y, z1), P(x0 + a, y, z1), P(x0 + a, y + up * 0.2, z1), P(x0, y + up * 0.2, z1), mauve); k.quad('paint', P(x0 + a, y, z0), P(x0, y, z0), P(x0, y + up, z0), P(x0 + a, y + up, z0), mauve)
    k.quad('paint', P(x0, y + up * 0.2, z1), P(x0 + a, y + up * 0.2, z1), P(x0 + a, y + up, z0), P(x0, y + up, z0), mauve, [0, 0, 1, 1], 1.05) }
  // Concrete gate over the museum steps: two sloped pylons joined by a steel truss.
  const M1 = k.edges.filter((e) => e.id === id && !e.level && faces(e) === 'E' && e.l > 14 && e.mid[0] < 525)[0], conc = 0xcfc7bb
  if (M1) {
    const y0 = b.high, at = (z) => (z - M1.a[1]) * M1.t[1], u = at(1172.4), top = 15 * M
    for (const sgn of [-1, 1]) { const c = u + sgn * 4.1; k.on(M1, c, y0 + 1.1, 0.75, 2.5, 7, 2, conc); k.on(M1, c, y0 + 3.7, 1.76, 1.2, 0.6, 0.03, dark, 'f')
      const i0 = c - sgn * 1.25, o0 = c + sgn * 1.25, i1 = i0, o1 = i0 + sgn * 0.45, yb = y0 + 4.6, yt = y0 + top
      const f = (w) => [k.P(M1, i0, yb, w), k.P(M1, o0, yb, w), k.P(M1, o1, yt, w), k.P(M1, i1, yt, w)], F = f(1.5), B = f(0.2), flip = sgn < 0
      k.quad('paint', ...(flip ? [F[1], F[0], F[3], F[2]] : F), conc); k.quad('paint', ...(flip ? B : [B[1], B[0], B[3], B[2]]), conc)
      k.quad('paint', ...(flip ? [B[1], F[1], F[2], B[2]] : [F[1], B[1], B[2], F[2]]), conc, [0, 0, 1, 1], 0.9); k.quad('paint', ...(flip ? [F[0], B[0], B[3], F[3]] : [B[0], F[0], F[3], B[3]]), conc, [0, 0, 1, 1], 0.85) }
    const a = u - 2.85, z = u + 2.85, steel = 0x7d5145, y1 = y0 + top - 0.15
    for (const y of [y1, y1 - 0.85]) k.on(M1, u, y, 0.8, z - a, 0.12, 0.12, steel)
    for (let i = 0; i < 6; i++) { const p = a + (i * (z - a)) / 6, q = a + ((i + 1) * (z - a)) / 6; k.bar(M1, p, i % 2 ? y1 : y1 - 0.85, q, i % 2 ? y1 - 0.85 : y1, 0.8, 0.09, 0.09, steel) }
      // Two flights fall east from the gate between walls with stepped tops, the wide one's south wall pierced with squares.
    const flight = (x0, x1, z0, z1, h, n) => {
      const y = (x) => elevation(x, (z0 + z1) / 2), up = (x) => h * (1 - (x - x0) / (x1 - x0)), d = (x1 - x0) / n
      for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * d, t = up(x0 + i * d); k.box(x, y(x) + t / 2 - 0.15, (z0 + z1) / 2, d + 0.01, t + 0.3, z1 - z0, i % 2 ? 0xd3cbbd : 0xc6beb0)
        for (const z of [z0 - 0.17, z1 + 0.17]) k.box(x, y(x) + (t + 0.5) / 2 - 0.15, z, d + 0.01, t + 0.8, 0.34, mauve) }
      return [y, up]
    }
    k.box(523.6, y0 + 1.95, 1172.4, 1.6, 3.9, 6, conc)
    const [gy, up] = flight(524.4, 535.8, 1170, 1174.5, 4, 26); flight(524.8, 531, 1176.5, 1177.7, 3.4, 18)
    for (let i = 0; i < 17; i++) for (let j = 0; j < 7; j++) { const x = 525 + i * 0.6, y = 0.45 + j * 0.5; if (y > up(x) - 0.05 || (i > 1 && i < 5 && j < 3) || (i < 5 && j === 3 && i % 2)) continue; k.box(x, gy(x) + y, 1174.85, 0.27, 0.27, 0.03, dark, 0, 'fb') }
    k.box(526.6, gy(526.6) + 0.72, 1174.86, 0.62, 1.44, 0.04, 0x8a5b48, 0, 'fb')
  }
  // Six white shade petals on masts over the lower court.
  for (const [x, z, a] of [[543.6, 1191.4, 0], [549, 1189.4, 0.35], [549, 1193, -0.25], [553, 1193, -0.8], [552.4, 1196.4, 0.6], [557.6, 1195.4, 0.35]]) {
    const y = elevation(x, z) + 3 + (a + 1) * 0.35, n = 20, c = Math.cos(a), t = Math.sin(a), P = (i, h, q = 1) => { const f = (i / n) * Math.PI * 2, r = 2.7 * q * Math.cos(f), v = 1.25 * q * Math.sin(f); return [x + r * c + v * t, y + h, z - r * t + v * c] }
    for (let i = 0; i < n; i++) { k.quad('paint', P(i + 1, 0.3), P(i, 0.3), [x, y, z], [x, y, z], 0xf3f1ec); k.quad('paint', P(i, 0.26), P(i + 1, 0.26), [x, y - 0.04, z], [x, y - 0.04, z], 0xe3e0d9, [0, 0, 1, 1], 0.9) }
    k.post(x, z, elevation(x, z) - 0.2, y, 0.09, 0xe8e6e1, 10)
  }
  door(k, [id], 'FAC', { wide: 4, canopy: mauve, frame: 0x5a4a48 })
  if (M1) k.entrance(M1, (1179.3 - M1.a[1]) * M1.t[1], { name: 'ART MUSEUM', wide: 2, high: 2.2, canopy: 0, frame: 0x5a4a48, sign: { out: 0.12, fg: '#4a3b39', bg: '#c9b7b3' } })
}

// ---- Neeb Hall: fluted brown concrete under a smooth pale band ----
function neeb(k, rows) {
  const id = 28822368, conc = 0xaea89f, pale = 0xdedbd4
  k.tower(rows[id][0], () => [{ h: 1.3, mat: 'concrete', hex: 0xb3aca2, bands: { h: 0.12, out: 0.12, hex: 0xb3aca2, at: 'top' } }, { mat: 'concrete', hex: conc, fins: { every: 0.36, w: 0.16, out: 0.1, hex: 0xbab4aa } }, { h: 1, mat: 'concrete', hex: pale, bands: { h: 1, out: 0.22, hex: pale, at: 'base' } }], { roof: 0xddd8cf, main: ground(rows[id][0][1][0]) + 8.2 * M, tiers: [], parapet: { h: 0.12, w: 0.4, out: 0.24, hex: pale }, plinth: 0xa59584 })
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
  part(k, id, rect(847, 969.3, 870, 982.4), base, 8.7, () => [wall], cap); part(k, id, rect(846, 991, 867.2, 1006.4), base, 8.7, () => [wall], cap)
  part(k, id, rect(849, 982.2, 869, 991.2), base, 7.2, (e) => faces(e) === 'E' ? [{ ...glassy, lines: [0.5] }] : [wall], cap)
  // North gallery: a deep bronze roof on square posts, two storeys high.
  const deep = (x0, z0, x1, z1, y, lift, side) => { const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = Math.round((x1 - x0 + z1 - z0) / 3); const P = (x, z, h) => [x, y + h + (side === 'E' ? (x - x0) / (x1 - x0) : side === 'S' ? (z - z0) / (z1 - z0) : side === 'N' ? (z1 - z) / (z1 - z0) : 0) * lift, z], q = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]
    k.quad('paint', ...q.map((p) => P(...p, 0.24)), 0x8f8b86); k.quad('paint', ...[...q].reverse().map((p) => P(...p, 0)), 0xb4b9bf)
    // Pale corrugated deck seen from below, on black ribs that run up the slope.
    const rib = (a, b, c, d, w, h, hex) => { const r = [[a, d], [b, d], [b, c], [a, c]]; k.quad('paint', ...[...r].reverse().map((p) => P(...p, -h)), hex); if (h > 0.05) r.forEach((p, i) => { const s = r[(i + 1) % 4]; k.quad('paint', P(...p, -h), P(...s, -h), P(...s, 0), P(...p, 0), hex) }) }
    const long = side === 'E', m = Math.max(2, Math.round((long ? z1 - z0 : x1 - x0) / 1.5)), g = Math.round((long ? x1 - x0 : z1 - z0) / 0.16)
    for (let i = 0; i < g; i += 2) { const s = 0.16 * i; if (long) rib(x0 + s, x0 + s + 0.16, z0, z1, 0, 0.012, 0x8f959c); else rib(x0, x1, z0 + s, z0 + s + 0.16, 0, 0.012, 0x8f959c) }
    for (let i = 0; i <= m; i++) { const c = (long ? z0 : x0) + 0.09 + (i * ((long ? z1 - z0 : x1 - x0) - 0.18)) / m; if (long) rib(x0, x1, c - 0.08, c + 0.08, 0, 0.24, bronze); else rib(c - 0.08, c + 0.08, z0, z1, 0, 0.24, bronze) }
    q.forEach((p, i) => { const r = q[(i + 1) % 4]; k.quad('paint', P(...p, 0), P(...r, 0), P(...r, 0.24), P(...p, 0.24), bronze) }) ; return [cx, cz, n] }
  deep(845.4, 966.6, 871.6, 969.8, base + 8 * M, 0.35, 'N'); for (let x = 846; x < 871.5; x += 3.55) k.box(x, base + 4 * M, 967.3, 0.34, 8 * M + 0.3, 0.34, 0x3a393e)
  // East bays: glass, slatted screens, and a canopy rising away from the wall.
  const bay = (x0, z0, x1, z1, h) => { part(k, id, rect(x0, z0, x1, z1), base, h, (e) => faces(e) === 'E' || faces(e) === 'S' || faces(e) === 'N' ? [{ ...glassy, lines: [0.33, 0.66] }] : [{ mat: 'brick', hex: brick }], { roof, parapet: { h: 0.1, hex: bronze } }); deep(x0 - 1, z0 - 0.9, x1 + 1.4, z1 + 0.9, base + (h + 0.4) * M, 0.75, 'E') }
  const slats = (e, u0, u1, y0, y1, w, gaps) => { const n = Math.round((y1 - y0) / 0.14); for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * (y1 - y0) / n; if (!gaps) { k.on(e, (u0 + u1) / 2, y, w, u1 - u0, 0.1, 0.08, bronze, 'ftu'); continue } let u = u0; while (u < u1 - 0.05) { const r = Math.abs(Math.sin(i * 7.3 + u * 3.1)), l = Math.min(u1 - u, 0.7 + r * 1.5); if (r > 0.2) k.on(e, u + l / 2, y, w, l, 0.105, 0.08, bronze, 'ftu'); u += l } } for (const u of [u0, u1]) k.on(e, u, (y0 + y1) / 2, w, 0.1, y1 - y0, 0.12, bronze) }
  for (const [x0, z0, x1, z1] of [[867, 991.6, 869.6, 995.6], [867, 998, 869.6, 1002.6]]) { bay(x0, z0, x1, z1, 7.4); const e = k.edges.filter((e) => e.id === id && faces(e) === 'E' && Math.abs(e.mid[0] - x1) < 0.05 && Math.abs(e.mid[1] - (z0 + z1) / 2) < 0.1).at(-1); if (e) slats(e, e.l * 0.32, e.l, base + 0.1, base + 7.2 * M, 0.25) }
  // South-east porch: two sides of open slatwork on steel posts under the largest canopy.
  const X = [864.6, 870.8], Z = [1002.8, 1008.6], hi = 8.6 * M
  for (const x of X) for (const z of Z) k.box(x, base + hi / 2, z, 0.26, hi + 0.4, 0.26, bronze)
  slats({ a: [X[0], Z[1]], t: [1, 0], n: [0, 1], l: 6.2 }, 0.1, 6.1, base + 0.5, base + hi - 0.4, 0, 1); slats({ a: [X[1], Z[1]], t: [0, -1], n: [1, 0], l: 5.8 }, 0.1, 5.7, base + 0.5, base + hi - 0.4, 0, 1)
  k.box((X[0] + X[1]) / 2, base + 4.2 * M, (Z[0] + Z[1]) / 2, 6, 0.24, 5.6, 0x7b7672); deep(X[0] - 1.5, Z[0] - 1.4, X[1] + 1.6, Z[1] + 1.5, base + hi, 0.8, 'S')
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
  const main = P([[606, 960.3], [640, 960.3], [640, 990], [636, 990], [636, 985.2], [616, 985.2], [616, 971.5], [606, 971.5]], 14.9, (e) => e.l < 6 ? [st] : [{ h: 5, type: 'open', ...st, bay: 4.9, storey: 5, win: { ...wide, h: 3, w: 2.6 } }, { type: 'open', ...st, bay: 4.9, storey: 4.95, win: wide }])
  P(rect(606, 971.4, 616.1, 984), 5, () => [{ type: 'open', ...st, bay: 3, win: small }], { roof: 0x7f8a72 })
  P(rect(609, 983.9, 616.1, 990), 20, (e) => faces(e) === 'S' ? [st] : [{ type: 'open', ...st, count: 1, storey: 4, win: small, skip: (i, j) => j === 3 }])
  // Terrace over the south entrance: glass between block piers, then a trellis on square columns.
  P(rect(616, 985, 636.1, 989.6), 5.2, (e) => faces(e) === 'S' ? [{ h: 3.7, type: 'arcade', ...st, in: 0.8, lintel: 0.3, col: { every: 3.2, w: 1.1 }, back: { col: 1.1, lines: [0.72], frame: 0x3f6b61, tint: 0xa8b7b5 } }, st] : [st])
  for (const e of k.edges.filter((e) => e.id === N)) joints(e, e.y0, e.y1)
  const F = { a: [616, 989.6], t: [1, 0], n: [0, 1], l: 20.1 }, y1 = base + 5.2 * M, steel = 0x4b7d72
  letters(k, F, 10, base + 4.05 * M, 0.06, 2.6, 0.36, 'DESIGN', 0x6d6a62)
  for (let i = 0; i < 7; i++) { const u = 0.6 + i * 3.15; k.on(F, u, y1 + 1.35, -0.5, 0.85, 2.7, 0.85, block); if (i < 6) for (const h of [0.35, 0.6]) k.on(F, u + 1.57, y1 + h, -0.2, 2.3, 0.05, 0.05, steel) ; k.bar(F, u - 0.35, y1 + 2.7, u + 0.35, y1 + 2.7, -2, 0.16, 4.8, steel) }
  for (let i = 0; i < 22; i++) k.on(F, 10, y1 + 2.86 + i * 0.012, -4.3 + i * 0.24, 20.6, 0.05, 0.1, 0xd9cf95)
  // Two long barrel vaults run north to south over the studios.
  const vault = (x0, x1, z0, z1, y, hex) => { const r = (x1 - x0) / 2, c = (x0 + x1) / 2, n = 12, p = (i) => { const t = Math.PI * (1 - i / n); return [c + r * Math.cos(t), y + r * 0.8 * Math.sin(t)] }; for (let i = 0; i < n; i++) { const [a, ya] = p(i), [b, yb] = p(i + 1); k.quad('paint', [a, ya, z1], [b, yb, z1], [b, yb, z0], [a, ya, z0], hex); k.quad('paint', [a, y, z1], [b, y, z1], [b, yb, z1], [a, ya, z1], block); k.quad('paint', [b, y, z0], [a, y, z0], [a, ya, z0], [b, yb, z0], block) } }
  const top = main.main; for (const x of [620.4, 631.3]) { k.box(x + 2.2, top + 0.8, 976.7, 4.4, 1.6, 15, block); vault(x, x + 4.4, 969.2, 984.2, top + 1.6, 0xb3c6a4) }
  for (let i = 0; i < 7; i++) for (const z of [963.6, 967]) vault(608 + i * 4.6, 610.6 + i * 4.6, z - 0.6, z + 0.6, top + 0.02, 0xb3c6a4)
  // Red egg-crate sunscreens hang over the upper windows.
  const crate = (e, u, y, w, h) => { const d = 0.75; for (let i = 0; i <= 5; i++) k.on(e, u - w / 2 + (i * w) / 5, y + h / 2, d / 2 + 0.1, 0.07, h, d, red, 'frltb'); for (let j = 0; j <= Math.round(h / 0.42); j++) k.on(e, u, y + (j * h) / Math.round(h / 0.42), d / 2 + 0.1, w, 0.06, d, red) }
  for (const e of main.edges) if (e.l > 25) { const n = Math.round((e.l - 1.2 * M) / (4.9 * M)), b = (e.l - 1.2 * M) / n; for (let i = 1; i < n - 1; i += 2) crate(e, 0.6 * M + (i + 0.5) * b, base + 6.6 * M, 1.7, 7.9 * M) }
  // Design South: smooth pale walls, square windows set in turquoise frames.
  part(k, S, rows[S][0][1][0], sb, 13.7, (e) => e.l < 4 ? [{ mat: 'concrete', hex: pale }] : [{ h: 4.6, type: 'open', mat: 'concrete', hex: pale, bay: 4.4, storey: 4.6, win: { w: 2, h: 2.3, sill: 0.8, in: 0.25, cols: 2, frame: teal, tint: sky, bar: 0.1 } }, { type: 'open', mat: 'concrete', hex: pale, bay: 4.4, storey: 4.5, win: { w: 1.7, h: 1.7, sill: 1.1, in: 0.25, frame: teal, tint: sky, bar: 0.12, hood: { h: 0.1, out: 0.1, hex: pale } } }], { roof, parapet: { h: 0.4, hex: pale } })
  for (const x of [611.2, 617.2]) k.lathe(x, 1001.6, [[0.75, sb - 0.3], [0.75, sb + 14.4 * M], [0, sb + 14.4 * M]], pale, 22)
  // Bridge over the mall: block walls, red steel at the foot, and a bowed red canopy.
  const X = [611.6, 616.8], Z = [989.9, 1002.2], lo = 5, hi = 12.4
  float(k, B, rect(X[0], Z[0], X[1], Z[1]), base, lo, hi, (e) => /E|W/.test(faces(e)) ? [{ h: 0.6, mat: 'paint', hex: red }, { h: 3.3, type: 'open', ...st, count: 4, storey: 3.3, win: { ...wide, w: 2.4, h: 2 } }, { type: 'open', ...st, count: 4, storey: 3.5, win: { ...wide, w: 1.7, h: 1.4 } }] : [st], { roof, soffit: 0xc9bfa8, parapet: { h: 0.2, hex: block } })
  for (const e of k.edges.filter((e) => e.id === B && /E|W/.test(faces(e)))) {
    joints(e, base + 5.6 * M, base + hi * M)
    k.on(e, e.l / 2, base + (lo + 0.35) * M, 0.12, e.l, 0.42, 0.24, red); k.on(e, e.l / 2, base + (lo + hi) / 2 * M, 0.12, 0.5, (hi - lo) * M, 0.22, block)
    const n = 14, f = (i) => [e.l * i / n, base + (hi - 0.4) * M + 1.15 * Math.sin(Math.PI * i / n)]
    for (let i = 0; i < n; i++) { const [a, ya] = f(i), [b, yb] = f(i + 1); k.quad('paint', k.P(e, a, base + hi * M - 0.3, 0.01), k.P(e, b, base + hi * M - 0.3, 0.01), k.P(e, b, yb, 0.01), k.P(e, a, ya, 0.01), block); k.quad('paint', k.P(e, a, ya, 1.1), k.P(e, b, yb, 1.1), k.P(e, b, yb, -1.4), k.P(e, a, ya, -1.4), red); k.quad('paint', k.P(e, a, ya - 0.14, -1.4), k.P(e, b, yb - 0.14, -1.4), k.P(e, b, yb - 0.14, 1.1), k.P(e, a, ya - 0.14, 1.1), 0x86402f); k.quad('paint', k.P(e, a, ya - 0.14, 1.1), k.P(e, b, yb - 0.14, 1.1), k.P(e, b, yb, 1.1), k.P(e, a, ya, 1.1), red) }
    for (const u of [0.31, 0.69]) crate(e, e.l * u, base + (hi - 1.7) * M, 2.2, 0.8)
  }
  for (const x of [612.3, 616.1]) for (const z of [990.8, 1001.3]) k.post(x, z, elevation(x, z) - 0.2, base + lo * M, 0.4, 0xcfc8bb, 16)
  // Stone spheres on block plinths beside the walk.
  for (const [x, z] of [[619, 991.6], [633.5, 991.6], [609.4, 992], [621, 1000.6]]) if (clear(x, z, 0.8)) { const y = elevation(x, z); k.box(x, y + 0.35, z, 1.3, 0.7, 1.3, block); k.lathe(x, z, Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * Math.PI; return [0.55 * Math.sin(t), y + 1.24 - 0.55 * Math.cos(t)] }), 0xd8cfbd, 20) }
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
  for (const e of k.sides([rect(631.2, 1079.6, 641, 1099.6)])) k.zone(e, base - 0.3, base + lift * M, { type: 'open', mat: 'stucco', hex: 0xd3c7ae, bay: 3.6, storey: 4.6, win: { w: 1.6, h: 3, sill: 0.35, in: 0.3, frame: dark, tint: 0x8b9195 } })
  for (const x of [629.4, 634.1, 638.8, 642.8]) for (const z of [1077.9, 1101.4]) k.box(x, base + lift * M / 2 - 0.1, z, 0.5, lift * M + 0.3, 0.9, cream)
  for (const z of [1084, 1090, 1096]) for (const x of [629.4, 642.8]) k.box(x, base + lift * M / 2 - 0.1, z, 0.9, lift * M + 0.3, 0.5, cream)
  k.lathe(632.6, 1099, [[1.7, base - 0.3], [1.7, base + lift * M]], cream, 24)
  k.box(636.5, base + 17.3 * M, 1098, 7, 2.2 * M, 6, cream)
  // West studio block, lower and mostly blank, joined by a glazed link.
  part(k, id, rect(598.1, 1079.4, 625.4, 1106.6), base, 8.9, (e) => faces(e) === 'W' ? [{ h: 3.6, type: 'open', mat: 'stucco', hex: cream, bay: 6, storey: 3.6, win: { w: 1.8, h: 2.3, sill: 0.1, in: 0.3, frame: dark } }, { mat: 'stucco', hex: cream }] : [{ mat: 'stucco', hex: cream }], { roof: 0xe6e1d7, parapet: { h: 0.35, hex: shade } })
  part(k, id, rect(612, 1086, 621, 1100), base, 12.8, () => [{ mat: 'stucco', hex: shade }], { roof: 0xe6e1d7, parapet: { h: 0.2, hex: shade } })
  part(k, id, rect(625.3, 1080, 628.8, 1101.4), base, 4.1, () => [{ type: 'curtain', col: 1.5, frame: dark }], { roof: 0xd9d2c4, parapet: { h: 0.3, hex: cream } })
  for (let i = 0; i < 9; i++) k.box(627, base + 4.9 * M, 1081.5 + i * 2.35, 3.4, 0.3, 0.2, cream)
  door(k, [id], 'STAUF', { wide: 3.6, canopy: 0, frame: dark }); door(k, [id], 'STAUF245', { wide: 3, canopy: shade, frame: dark })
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
  const id = 1123220741, base = ground(rows[id][0][1][0]), bronze = 0xb08d6a, tan = 0xd3ab84, dark = 0x3a322d, x0 = 469, x1 = 492.2, cut = [1086.5, 1099]
  const lower = (e) => [{ h: 5, type: 'open', mat: 'brick', hex: tan, bay: 9, storey: 5, win: { w: 5.6, h: 3.4, sill: 0.1, in: 0.4, frame: dark, cols: 4, rows: [0.72], tint: 0x9aa7ab } }]
  part(k, id, rect(x0 + 0.3, 1059.6, x1, 1131), base, 5.4, lower, { roof: 0xcfc6ba, parapet: { h: 0.1, hex: tan } })
  for (const [z0, z1] of [[1059.4, cut[0]], [cut[1], 1131.2]]) for (const e of float(k, id, rect(x0, z0, x1, z1), base, 5.2, 21.6, () => [{ mat: 'paint', hex: bronze }], { roof: 0xd9d4ca, soffit: 0x6e5444, parapet: { h: 0.3, w: 0.3, out: 0.02, hex: 0x8c654a } })) {
    const lo = base + 5.2 * M, h = 16.4 * M / 4, n = Math.max(1, Math.round(e.l / 3.75)), w = e.l / n
    for (let i = 0; i < n; i++) {
      const u = i * w, P = (a, y, o) => k.P(e, u + a * w, y, o)
      // One long fold beside each stack of windows, flat at the foot and standing out at the roof.
      for (const [a, b, c, y0, y1, o0, o1] of [[0.5, 0.72, 1, lo, lo + 2 * h, 0.02, 0.42], [0.5, 0.86, 1, lo + 2 * h, lo + 4 * h, 0.42, 0.05]]) {
        const r0 = o0 < o1 ? 0.6 : 0.78, r1 = o0 < o1 ? 0.78 : 0.6
        k.quad('paint', P(a, y0, 0.01), P(r0, y0, o0), P(r1, y1, o1), P(a, y1, 0.01), bronze, [0, 0, 1, 1], 0.84); k.quad('paint', P(r0, y0, o0), P(c, y0, 0.01), P(c, y1, 0.01), P(r1, y1, o1), bronze, [0, 0, 1, 1], 1.06)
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
  k.post(x0 - 0.2, cut[0] + 1.2, base - 0.2, base + 9 * M, 0.4, 0x4a3f38, 12)
  // Sun canopy tipped up towards the avenue.
  const X = [x0 - 2, x0 + 9], Y = [base + 23.5 * M, base + 20.5 * M], Z = [cut[0] - 1.5, cut[1] + 1.5], steel = 0x5f646a, yAt = (x) => Y[0] + (Y[1] - Y[0]) * (x - X[0]) / (X[1] - X[0])
  for (let i = 0; i < 22; i++) { const a = X[0] + (i + 0.12) * (X[1] - X[0]) / 22, b = X[0] + (i + 0.8) * (X[1] - X[0]) / 22, c = [[a, yAt(a), Z[1]], [b, yAt(b), Z[1]], [b, yAt(b), Z[0]], [a, yAt(a), Z[0]]]; k.quad('paint', ...c, 0x4d5a70, [0, 0, 1, 1]); k.quad('paint', ...[...c].reverse(), steel, [0, 0, 1, 1], 0.8) }
  for (const z of [Z[0], (Z[0] + Z[1]) / 2, Z[1]]) { for (let i = 0; i < 11; i++) { const x = X[0] + i + 0.5; k.box(x, yAt(x) - 0.12, z, 1.02, 0.24, 0.16, steel) } for (const x of [x0 + 1, x0 + 7.5]) k.post(x, Math.min(cut[1] - 0.6, Math.max(cut[0] + 0.6, z)), base + 17 * M, yAt(x), 0.12, steel, 8) }
}

// ---- Piper Writers House, the 1907 President's House ----
function piper(k, rows) {
  const id = 30406737, base = ground(rows[id][0][1][0]), brick = 0xd29468, trim = 0x5c6660, shingle = 0x937a66, eave = base + 6.4 * M
  const win = { w: 1, h: 1.75, sill: 0.95, in: 0.16, rows: [0.5], frame: trim, tint: 0xa9adab, sillHex: 0xb9a48a, bar: 0.1, reveal: trim }, wall = { type: 'open', mat: 'brick', hex: brick, storey: 3.2, bay: 2.6, win }, X = [855.6, 863.1], Z = [1040.9, 1048.4]
  const slabs = { roof: shingle, parapet: { h: 0.02, hex: trim } }
  part(k, id, rect(X[0], Z[0], X[1], Z[1]), base, 6.4, (e) => faces(e) === 'S' ? [{ h: 3.2, mat: 'brick', hex: brick }, { ...wall, h: 3.2, count: 3, skip: (i) => i === 1, win: { ...win, w: 2.6, cols: 3 } }] : [wall], slabs)
  part(k, id, rect(853, 1041.4, X[0] + 0.05, 1045.4), base, 6.4, () => [{ ...wall, count: 1 }], slabs)
  part(k, id, rect(854, 1037, 857, 1041), base, 3.4, () => [{ ...wall, count: 1, storey: 3.4 }], { roof: 0xe4dfd6, parapet: { h: 0.3, hex: brick } })
  // Low hipped roof with wide bracketed eaves.
  const hip = (x0, z0, x1, z1, y, rise) => { const h = (z1 - z0) / 2, r = Math.min(h, (x1 - x0) / 2), cz = (z0 + z1) / 2, a = [x0 + r, y + rise, cz], b = [x1 - r, y + rise, cz], p = [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]
    k.quad('paint', p[0], p[1], b, a, shingle); k.quad('paint', p[2], p[3], a, b, shingle); k.quad('paint', p[1], p[2], b, b, shingle, [0, 0, 1, 1], 0.94); k.quad('paint', p[3], p[0], a, a, shingle, [0, 0, 1, 1], 0.94)
    k.quad('paint', p[3], p[2], p[1], p[0], 0x7b837c, [0, 0, 1, 1], 0.8); k.box((x0 + x1) / 2, y - 0.02, z1, x1 - x0, 0.14, 0.05, trim); k.box((x0 + x1) / 2, y - 0.02, z0, x1 - x0, 0.14, 0.05, trim); k.box(x0, y - 0.02, cz, 0.05, 0.14, z1 - z0, trim); k.box(x1, y - 0.02, cz, 0.05, 0.14, z1 - z0, trim)
    // Shingle courses on the two long slopes.
    for (let i = 1; i <= 8; i++) for (const s of [-1, 1]) k.box((x0 + x1) / 2, y + (rise * i) / 9 + 0.012, cz + s * h * (1 - i / 9), x1 - x0 - (2 * r * i) / 9, 0.02, 0.03, 0x7a6353) }
  hip(X[0] - 1, Z[0] - 1, X[1] + 1, Z[1] + 1, eave + 0.14, 1.75); hip(852.2, 1040.8, 857, 1046, eave + 0.12, 0.9)
  for (let i = 0; i <= 9; i++) for (const z of [Z[1] + 0.45, Z[0] - 0.45]) k.box(X[0] + 0.1 + i * 0.81, eave + 0.03, z, 0.13, 0.13, 0.95, trim)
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
    solar(k, 764, 846, 796, 900, b + 13 * M, 2.6, 0x7c3a30, 11, 'x', true)
    const e = k.edges.find((e) => e.id === id && faces(e) === 'S' && e.l < 20 && e.mid[0] > 798); if (e) { k.on(e, e.l * 0.45, b + 7.6 * M, 0.25, e.l * 0.62, 12.6 * M, 0.5, 0x5f9b92, 'rltu'); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) k.glazed(e, e.l * (0.14 + i * 0.103), e.l * (0.14 + (i + 1) * 0.103) - 0.05, b + (1.3 + j * 2.1) * M, b + (3.3 + j * 2.1) * M, 0.51, 0x8fd0c4, i, j) } }
  { // 10th Street: rose concrete with a framed glass stair tower on the east.
    const id = 28822327, b = ground(R(id)), rose = 0xd19a7c; decks(k, id, R(id), b, 3, 3.45, { hex: rose })
    part(k, id, rect(590.6, 1063.6, 594.2, 1068.4), b, 15.9, () => [{ type: 'curtain', col: 1.7, storey: 3.9, frame: rose, mw: 0.55, out: 0.45, tint: 0x7f8d96 }], { roof: rose, parapet: { h: 0.8, w: 0.5, out: 0.3, hex: rose } })
    solar(k, 574, 1037, 590, 1097, b + 10.4 * M, 2.2, 0x9da0a0, 12) }
  { // Packard Drive South: grey steel behind woven mesh, a red stair tower and a raw concrete one.
    const id = 28740179, b = ground(R(id)), grey = 0xa7a8a6, ring = rect(1085.2, 661.5, 1131.4, 737); decks(k, id, ring, b, 5, 3.4, { hex: grey, mat: 0, rail: 0.5, colHex: 0x7b8387 })
    for (const e of k.edges.filter((e) => e.id === id)) { const n = Math.round(e.l / 5); for (let i = 0; i <= n; i++) k.on(e, (i * e.l) / n, b + 9 * M, 0.4, 0.22, 18 * M, 0.22, 0x737c80); for (let j = 1; j <= 5; j++) { k.on(e, e.l / 2, b + j * 3.4 * M, 0.4, e.l, 0.14, 0.14, 0x737c80); 
      // Louvred grey panels fill each floor, with a dark joint between them; the way in is open on the south side.
      const lo = b + (j - 1) * 3.4 * M + (j === 1 ? 0.1 : 0.35), hi = b + j * 3.4 * M - 0.12, open = faces(e) === 'S' && j === 1
      for (const [p, q] of open ? [[0, 1110.2 - 1085.2], [1125.5 - 1085.2, e.l]] : [[0, e.l]]) { k.face(e, p, q, lo, hi, 'ribbed', j === 1 ? 0x8f8e8b : 0xaeadaa, 0.36); for (let y = lo + 0.2; y < hi; y += 0.21) k.on(e, (p + q) / 2, y, 0.365, q - p, 0.035, 0.01, 0x77777a, 'f'); for (let u = p + 1.05; u < q; u += 1.05) k.on(e, u, (lo + hi) / 2, 0.37, 0.05, hi - lo, 0.02, 0x4e5254, 'f') } } }
    solar(k, 1086, 662, 1131, 735, b + 17 * M, 1.7, 0x7b8387, 5, 'z')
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
      if (/N|S/.test(faces(e))) { const n = Math.round(e.l / 0.3); for (let i = 0; i < n; i++) for (let j = 1; j < 6; j++) { const v = Math.sin(i * 12.9 + j * 4.1) * 43758.5, q = v - Math.floor(v); if (q < 0.14) continue; k.on(e, (i + 0.5) * e.l / n, b + (j + 0.5) * 3.1 * M, 0.16 + q * 0.16, 0.05 + q * 0.13, 3.02 * M, 0.1 + (1 - q) * 0.18, rust[i * j % 3], 'frl') } }
      if (faces(e) === 'E') for (const u of [1, e.l - 1]) k.on(e, u, b + (top + 1) * M / 2, 0.02, 2, (top + 1) * M, 0.6, tan)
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
  { ids: [12350155], name: 'Coor Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Lattie_F._Coor_Hall'], build: coor },
  { ids: [18100432], name: 'Fulton Center', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Fulton_Center_(Arizona_State_University)'], build: fulton },
  { ids: [29216912], name: 'School of Human Evolution and Social Change', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/File:Industrial_Arts_Building_(Tempe,_Arizona).jpg'], build: evolution },
  { ids: [28822215], name: 'Music Building', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Music_Building_(Arizona_State_University)'], build: music },
  { ids: [12350154], name: 'Nelson Fine Arts Center', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Arizona_State_University_Art_Museum'], build: nelson },
  { ids: [28822368], name: 'Neeb Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Tempe_Main_Campus,_Tempe,_AZ_-_panoramio_(93).jpg'], build: neeb },
  { ids: [554566585], name: 'Murdock Lecture Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Murdock_Lecture_Hall'], build: murdock },
  { ids: [30406705], name: 'Student Health Services', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Health_Service_Building_(Arizona_State_University)'], build: health },
  { ids: [28822451, 28822457, 1125253247], name: 'College of Design', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:College_of_Design_North'], build: design },
  { ids: [28822362], name: 'Stauffer Communication Arts', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Stauffer_Communication_Arts_Building'], build: stauffer },
  { ids: [1484828002], name: 'Wilson Hall', match: 'matched', refs: ['https://news.asu.edu/20250114-university-news-new-facilities-focus-enhancing-university-experience'], build: wilson },
  { ids: [1123220741], name: 'University Gateway', match: 'approximate', refs: ['https://news.asu.edu/20250114-university-news-new-facilities-focus-enhancing-university-experience'], build: gateway },
  { ids: [30406737], name: 'Piper Writers House', match: 'matched', refs: ["https://commons.wikimedia.org/wiki/Category:Virginia_G._Piper_Writers_House"], build: piper },
  { ids: [30421471, 257009013], name: 'University Center', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:University_Center_(Arizona_State_University)'], build: center },
  { ids: [30407351, 28822327, 28740179, 29736099, 30420080, 1327767000], name: 'Campus garages', match: 'matched', refs: ['https://azbigmedia.com/real-estate/mccarthy-completes-mill-avenue-parking-structure-for-asu/', 'https://commons.wikimedia.org/wiki/Category:Parking_garages_at_Arizona_State_University_Tempe_campus'], build: garages },
]
