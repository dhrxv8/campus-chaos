// Memorial Union, Coor, languages, design and arts, University Club, Fulton Center, garages.
import { Group } from 'three'
import { elevation } from '../../../geo/navigation.js'
import { find, nameOf, place, clear } from '../halls-kit.js'
import { Campus, M, faces } from './kit.js'
const ground = (ring) => Math.max(...ring.map((p) => elevation(...p)))
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
// One volume of a building whose surveyed roof cells are too coarse. top is metres above base.
const part = (k, id, ring, base, top, zones, o = {}) => k.tower([id, [ring], 0, ''], zones, { base, main: base + top * M, tiers: [], ...o })
const door = (k, ids, id, o = {}) => { const s = place(id), f = s && k.facing(ids, s.x, s.y); return f && k.entrance(...f, { name: nameOf(id), ...o }) }
// Pitched roof over a plan rectangle, ridge along x or z, with masonry gables. Heights in units.
function gable(k, x0, z0, x1, z1, axis, y, rise, { tile, wall, mat = 'brick', over = 0.3, trim, parapet }) {
  const alongX = axis === 'x', c = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2, a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, h = (alongX ? z1 - z0 : x1 - x0) / 2, l = a1 - a0
  const P = (a, s, up, out = 0) => (alongX ? [a, y + up, c + s * (h + out)] : [c + s * (h + out), y + up, a]), drop = -over * rise / h, run = Math.hypot(h, rise)
  const mid = (a, up) => (alongX ? [a, y + up, c] : [c, y + up, a])
  for (const s of [-1, 1]) {
    const flip = alongX ? s < 0 : s > 0, A = a0 - (parapet ? 0 : over), B = a1 + (parapet ? 0 : over), e = [P(A, s, drop, over), P(B, s, drop, over), mid(B, rise), mid(A, rise)]
    const q = flip ? [e[1], e[0], e[3], e[2]] : e
    k.quad('wall ribbed', ...q, tile, [0, 0, l, run]); k.quad('paint', q[1], q[0], q[3], q[2], 0x6a4a3c)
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
  const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), brick = 0xc28862, sash = 0x4d564f, trim = 0xe9dfca, tile = 0xb0604a, eaves = 9.6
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
  const b = k.tower(rows[id][0], () => [{ h: 4.6, mat: 'brick', hex: brick }, { mat: 'paint', hex: 0x8a7458, louvres: { every: 0.42, h: 0.2, out: 0.3, gap: 0.45, hex: louvre } }], { roof: 0x9c958b, parapet: { h: 1.1, w: 0.9, out: 0.95, hex: blade } })
  for (const e of k.edges.filter((e) => e.id === id && !e.level)) {
    const n = Math.round(e.l / (3 * M)), mid = b.high + 4.6 * M, top = b.main + 0.9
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
const GLYPH = { A: '0010,1012,1202,1000.0:0006,4046,0646,0343', C: '0006,0040,0646', D: '0006,0030,0636,3141,3545,4145', E: '0006,0040,0646,0333', F: '0006,0646,0333', H: '0006,4046,0343', I: '2026', L: '0006,0040', M: '0006,4046,0623,4623', N: '0006,4046,0640', O: '0006,4046,0040,0646', R: '0006,0646,4643,0343,2340', S: '0040,4043,0343,0306,0646', T: '2026,0646', U: '0006,4046,0040', Y: '2023,0623,4623' }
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
  const id = 18100432, ring = rows[id][0][1][0], base = ground(ring), brick = 0xd08662, frame = 0x4f7672, sea = 0xa5d2cc, metal = 0xc9c8c3, top = 26.2
  const plan = [[798, 910], [798, 938.8], [762.4, 938.8], [762.4, 926.6], [752.2, 926.6], [752.2, 910]], sq = { w: 2.5, h: 2.2, sill: 0.95, in: 0.3, cols: 2, rows: [0.68], frame, tint: sea, reveal: 0xa9654a }
  part(k, id, plan, base, top, (e) => {
    const notch = (e.mid[0] < 770 && e.mid[1] > 926) && faces(e) !== 'S' || (faces(e) === 'S' && e.l < 20)
    if (notch) return [{ h: 4.4, type: 'curtain', col: 1.5, frame, tint: sea }, { type: 'curtain', col: 1.5, storey: 4.1, frame, tint: sea, spandrel: { h: 1, hex: 0xa9b7b3 } }]
    if (faces(e) === 'S') return [{ h: 4.4, type: 'arcade', mat: 'brick', hex: brick, in: 2, col: { every: 8, w: 1.4 }, back: { col: 1.6, frame, tint: sea } }, { type: 'curtain', col: 1.6, storey: 3.6, lines: [0.33], frame: 0x55707e, tint: 0x9fc4da, mw: 0.05, out: 0.06 }]
    return [{ h: 4.4, type: 'open', mat: 'brick', hex: brick, bay: 4.4, storey: 4.4, win: { ...sq, w: 2.6, h: 3.7, sill: 0.1, in: 0.9 } }, { h: 17.6, type: 'open', mat: 'brick', hex: brick, bay: 4.4, storey: 4.4, win: sq, bands: { h: 0.12, out: 0.05, hex: 0xb06a4c, first: 1 } }, { type: 'curtain', col: 1.5, frame, tint: sea, lines: [0.4] }]
  }, { roof: 0xdedbd4, parapet: { h: 0.4, hex: metal } })
  // Roof plate, held above the top storey and reaching far past the walls.
  const y = base + (top + 0.6) * M, o = 2.1, X = [752.2 - o, 798 + o], Z = [910 - o * 1.2, 938.8 + o * 1.2]
  const plate = (x0, z0, x1, z1) => { k.box((x0 + x1) / 2, y + 0.3, (z0 + z1) / 2, x1 - x0, 0.6, z1 - z0, metal); }
  // Four strips leave the opening over the corner court.
  plate(X[0], Z[0], X[1], 927.5); plate(761.4, 927.5, X[1], Z[1]); plate(X[0], 927.5, 754.6, Z[1]); plate(754.6, 936.8, 761.4, Z[1])
  k.box((X[0] + X[1]) / 2, y + 0.62, 918, X[1] - X[0] - 5, 0.3, 12, 0xe4e1da)
  // Square daylight panels in the north overhang.
  for (let i = 0; i < 9; i++) k.box(757 + i * 4.6, y - 0.008, Z[0] + 1.35, 1.7, 0.01, 1.3, 0xbfe0f2, 0, 'u')
  // Free glass wing that carries the south wall past the court.
  const S = { a: [755.4, 938.8], t: [1, 0], n: [0, 1], l: 7 }, B = { a: [762.4, 938.76], t: [-1, 0], n: [0, -1], l: 7 }
  for (const e of [S, B]) k.zone(e, base + 7 * M, y, { type: 'curtain', col: 1.6, storey: 3.6, lines: [0.33], frame: 0x55707e, tint: 0x9fc4da, mw: 0.05, out: 0.06 })
  k.post(754.4, 938, elevation(754.4, 938) - 0.2, y, 0.2, 0x8f9a9c, 12)
  // Penthouse from the survey.
  for (const [x0, z0, x1, z1] of [[772, 921, 780, 928], [784, 920, 789, 928]]) k.box((x0 + x1) / 2, y + 1.4, (z0 + z1) / 2, x1 - x0, 1.8, z1 - z0, 0xb9b8b2)
  door(k, [id], 'FULTN', { wide: 6, high: 2.4, frame, canopy: metal, sign: { fg: '#f6efe2', bg: '#6d3b2a' } })
}

// ---- School of Human Evolution and Social Change (Industrial Arts, 1914): buff brick and a portico ----
function evolution(k, rows) {
  const id = 29216912, row = rows[id][0], brick = 0xd4b083, stone = 0xeadbb9, sash = 0x8a8f8c, b0 = 2.2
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
  k.sign(e, u, y1 + 0.36, d + 0.02, 6.4, 0.42, 'HUMAN EVOLUTION & SOCIAL CHANGE', '#7a5f3c', '#e6d8b8')
  door(k, [id], 'SHESC', { wide: 3, frame: 0x6b5a45, canopy: stone, name: '' })
}

const commons = (t) => 'https://commons.wikimedia.org/wiki/File:' + t.replaceAll(' ', '_')
const pinter = (n) => commons(`Architecture, Arizona State University, Tempe, AZ - David Pinter, davidpinter.com - panoramio (${n}).jpg`)
const campus = (n) => commons(`Architecture, Arizona State University Campus, Tempe, Arizona - panoramio (${n}).jpg`)
// { ids, name, match: 'matched' | 'approximate', refs: [photo pages], build(k, rows) }
export const buildings = [
  { ids: [28930749], name: 'Durham Hall', match: 'approximate', refs: ['https://ayerssaintgross.com/work/project/arizona-state-university-durham-hall/', 'https://news.asu.edu/20220428-university-news-hailing-reborn-hall'], build: durham },
  { ids: [554566584], name: 'Student Pavilion', match: 'approximate', refs: ['https://archello.com/nl/project/arizona-state-university-student-pavilion', 'https://hga.com/projects/arizona-state-university-student-pavilion/'], build: pavilion },
  { ids: [30406689], name: 'University Club', match: 'approximate', refs: [commons('2021 Arizona State University, Tempe Campus, University Club.jpg'), campus(152), campus(325)], build: club },
  { ids: [28822379], name: 'Art Building', match: 'approximate', refs: [commons('Arizona State University, Tempe Main Campus, Tempe, AZ - panoramio (133).jpg'), pinter(14), pinter(17), pinter(19)], build: art },
  { ids: [29215860], name: 'Central Plant', match: 'approximate', refs: [commons('Arizona State University Campus, Tempe, Arizona - panoramio (76).jpg')], build: plant },
  { ids: [28822637], name: 'Memorial Union', match: 'approximate', refs: ['https://tours.asu.edu/tempe/memorial-union', 'https://commons.wikimedia.org/wiki/Category:Memorial_Union_(Arizona_State_University)'], build: union },
  { ids: [12350155], name: 'Coor Hall', match: 'approximate', refs: ['https://commons.wikimedia.org/wiki/Category:Lattie_F._Coor_Hall'], build: coor },
  { ids: [18100432], name: 'Fulton Center', match: 'approximate', refs: ['https://commons.wikimedia.org/wiki/Category:Fulton_Center_(Arizona_State_University)'], build: fulton },
  { ids: [29216912], name: 'School of Human Evolution and Social Change', match: 'approximate', refs: ['https://commons.wikimedia.org/wiki/File:Industrial_Arts_Building_(Tempe,_Arizona).jpg'], build: evolution },
]
