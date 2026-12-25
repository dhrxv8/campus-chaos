// Memorial Union, Coor, languages, design and arts, University Club, Fulton Center, garages.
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
]
