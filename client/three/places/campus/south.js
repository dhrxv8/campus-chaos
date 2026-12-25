// Fitness complex, Physical Education, W. P. Carey, Cady and Orange Mall south side, Farmer, Payne, Matthews, the old core.
import { elevation } from '../../../geo/navigation.js'
import { find, nameOf, place, clear } from '../halls-kit.js'
import { Campus, M, faces } from './kit.js'

// ---- helpers shared by this file ----
// One storey stack on its own outline, for buildings whose survey tiers hide the real volumes.
// Heights are metres above `base` (world units). side(e) gives zones from the bottom up, as in tower().
function volume(k, id, ring, base, from, to, side, { roof = 0xd9d3c8, soffit, rim, storey = 3.9, sunk = false, level = 0, plinth = 0x9d9184 } = {}) {
  const y0 = base + from * M, y1 = base + to * M, edges = k.sides([ring])
  for (const e of edges) {
    const list = [side(e) || []].flat()
    let y = y0
    const fixed = list.reduce((s, z) => s + (z.h ? z.h * M : 0), 0)
    for (const z of list) { const top = z === list.at(-1) ? y1 : y + (z.h ? z.h * M : Math.max(0, y1 - y0 - fixed)); if (z.type !== 'none') k.zone(e, y, top, { storey, ...z }); y = top }
    if (sunk) k.face(e, 0, e.l, Math.min(...ring.map((p) => elevation(...p))) - 0.4, y0, 'paint', plinth)
    const r = typeof rim === 'function' ? rim(e) : rim
    if (r) k.on(e, e.l / 2, y1 + r.h * M / 2, ((r.out ?? 0.05) - (r.w ?? 0.3) / 2) * M, e.l + (r.out ?? 0.05) * 2 * M, r.h * M, (r.w ?? 0.3) * M, r.hex, 'fbtu')
    k.edges.push(Object.assign(e, { id, y0, y1, base, level: level || from, floor: storey * M, bays: Math.max(1, Math.round(e.l / 1.79)) })); e.bw = e.l / e.bays
  }
  k.cap([ring], y1, roof)
  if (soffit !== undefined) under(k, ring, y0, soffit)
  return edges
}
// Ceiling seen from below.
function under(k, ring, y, hex) {
  const at = k.bin('paint'), n = at.pos.length
  k.cap([ring], y, hex)
  for (let i = n; i < at.pos.length; i += 9) for (let j = 0; j < 3; j++) { const t = at.pos[i + 3 + j]; at.pos[i + 3 + j] = at.pos[i + 6 + j]; at.pos[i + 6 + j] = t }
  for (let i = n + 1; i < at.nor.length; i += 3) at.nor[i] = -1
}
// Parapet that climbs along a side, from ha to hb metres above y1.
function crest(k, e, y, ha, hb, hex, mat = 'panel', cap = 0x3a3532) {
  const p = (u, h, w = 0) => k.P(e, u, y + h * M, w)
  k.quad(mat === 'paint' ? 'paint' : 'wall ' + mat, p(0, 0), p(e.l, 0), p(e.l, hb), p(0, ha), hex, [0, 0, e.l / 1.9, 0.4])
  k.quad('paint', p(e.l, 0, -0.18), p(0, 0, -0.18), p(0, ha, -0.18), p(e.l, hb, -0.18), hex)
  k.bar(e, 0, y + ha * M + 0.04, e.l, y + hb * M + 0.04, -0.07, 0.09, 0.28, cap, 'fbtu')
}
// Window set in a finished wall: dark frame standing proud, glass and mullions.
function framed(k, e, u, y, w, h, { out = 0.3, hex = 0x37322f, cols = 6, rows = [0.5], t = 0.14, tint = 0xffffff } = {}) {
  const W = w * M, H = h * M, o = out * M
  k.glazed(e, u - W / 2, u + W / 2, y, y + H, 0.02, tint)
  for (const s of [-1, 1]) k.on(e, u + s * W / 2, y + H / 2, o / 2, t, H + t, o, hex)
  for (const s of [0, 1]) k.on(e, u, y + s * H, o / 2, W + t, t, o, hex)
  for (let i = 1; i < cols; i++) k.on(e, u - W / 2 + (W * i) / cols, y + H / 2, 0.06, 0.05, H, 0.09, hex, 'frl')
  for (const r of rows) k.on(e, u, y + H * r, 0.06, W, 0.05, 0.08, hex, 'ftu')
}
const slats = (k, e, u0, u1, y0, y1, w, every, h, hex, d = 0.08) => { for (let y = y0; y <= y1 + 0.001; y += every) k.on(e, (u0 + u1) / 2, y, w, u1 - u0, h, d, hex, 'frltu') }
// Textured block standing out from a wall: front, both cheeks and a flat top. w0 is where it starts.
function bump(k, e, u, wide, y0, y1, out, mat, hex, w0 = 0) {
  const a = u - wide / 2, b = u + wide / 2, L = k.P(e, a, 0, w0), R = k.P(e, b, 0, w0 + out), m = (v) => [-v[0], -v[1]]
  k.face(e, a, b, y0, y1, mat, hex, w0 + out)
  k.face({ a: [L[0], L[2]], t: e.n, n: m(e.t) }, 0, out, y0, y1, mat, hex, 0, 0.96)
  k.face({ a: [R[0], R[2]], t: m(e.n), n: e.t }, 0, out, y0, y1, mat, hex, 0, 0.96)
  k.on(e, u, y1 - 0.03, w0 + out / 2, wide + 0.02, 0.06, out + 0.02, hex, 'frlt')
}
// The same wall frame moved out by w, for pieces fixed to a projecting block.
const ahead = (e, w) => ({ ...e, a: [e.a[0] + e.n[0] * w, e.a[1] + e.n[1] * w] })
const door = (k, ids, id, o = {}) => { const s = place(id), f = s && k.facing(ids, s.x, s.y); return f && k.entrance(...f, { name: nameOf(id), ...o }) }
// Wall from y0 to y1 with openings anywhere in it. cols: { u, w, v: [[from, to], ...], o } in metres,
// u is the centre along the side and v the heights above y0; o is passed to hole().
function pierce(k, e, y0, y1, mat, hex, cols, o = {}, w = 0) {
  let at = 0
  for (const c of [...cols].sort((a, b) => a.u - b.u)) {
    const u0 = Math.max(at, (c.u - c.w / 2) * M), u1 = Math.min(e.l, (c.u + c.w / 2) * M)
    if (u1 - u0 < 0.12) continue
    k.face(e, at, u0, y0, y1, mat, hex, w)
    let y = y0
    for (const [a, b, own] of c.v) {
      const p = Math.max(y, y0 + a * M), q = Math.min(y1, y0 + b * M)
      if (q - p < 0.1) continue
      k.face(e, u0, u1, y, p, mat, hex, w); k.hole(e, u0, u1, p, q, w, { ...o, ...c.o, ...own }); y = q
    }
    k.face(e, u0, u1, y, y1, mat, hex, w); at = u1
  }
  k.face(e, at, e.l, y0, y1, mat, hex, w)
}
const chance = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v) }
// Outdoor stair behind deep concrete parapets: landings joined by sloping flights.
function flights(k, e, u0, u1, y0, floors, h, { hex = 0xddd7ca, out = 1.7, wall = 1.05, flip = false } = {}) {
  const a = flip ? u1 : u0, b = flip ? u0 : u1, d = b - a, o = out * M, t = 0.12
  for (let j = 1; j <= floors; j++) {
    const y = y0 + j * h * M + (wall * M) / 2 - 0.12, low = y - h * M * 0.5
    k.on(e, b - d * 0.2, y, o - t / 2, Math.abs(d) * 0.4, wall * M, t, hex, 'fbrltu')
    k.on(e, b - d * 0.2, y - (wall * M) / 2 + 0.06, o / 2, Math.abs(d) * 0.4, 0.14, o, hex, 'frltu')
    k.on(e, a + d * 0.1, low, o - t / 2, Math.abs(d) * 0.2, wall * M, t, hex, 'fbrltu')
    k.on(e, a + d * 0.1, low - (wall * M) / 2 + 0.06, o / 2, Math.abs(d) * 0.2, 0.14, o, hex, 'frltu')
    const run = (p, q, r, s, w) => (p < r ? k.bar(e, p, q, r, s, w, wall * M * 0.93, t, hex, 'fbtu') : k.bar(e, r, s, p, q, w, wall * M * 0.93, t, hex, 'fbtu'))
    run(a + d * 0.2, low, b - d * 0.4, y, o - t / 2)
    run(a + d * 0.2, low, b - d * 0.4, y - h * M, o * 0.45)
  }
  for (const u of [Math.min(a, b) + Math.abs(d) * 0.33, Math.max(a, b) - 0.15]) k.on(e, u, y0 + (floors * h * M) / 2, o * 0.5, 0.36, floors * h * M, 0.36, hex, 'frl')
}
// Quad for free-form pieces: turned round when needed so that it faces the direction `out`.
function panel(k, a, b, c, d, hex, out, key = 'paint', uv) {
  const u = [0, 1, 2].map((i) => c[i] - a[i]), v = [0, 1, 2].map((i) => d[i] - b[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] >= 0) k.quad(key, a, b, c, d, hex, uv); else k.quad(key, b, a, d, c, hex, uv)
}
// Piece of a side as a side of its own, from u0 to u1.
const part = (e, u0, u1) => ({ ...e, a: [e.a[0] + e.t[0] * u0, e.a[1] + e.t[1] * u0], d: [e.a[0] + e.t[0] * u1, e.a[1] + e.t[1] * u1], l: u1 - u0 })
// Position along a side of a world point.
const along = (e, x, z) => (x - e.a[0]) * e.t[0] + (z - e.a[1]) * e.t[1]
const top = (ring) => Math.max(...ring.map((p) => elevation(...p)))

// ---- Sun Devil Fitness Complex ----
// 2013 addition by Studio Ma and Sasaki: a tall terracotta gym box over an open ground floor, a lower
// wing beside the pool with a deep roof over its south end, and a dark metal link on the north walk.
function fitnessEast(k, rows) {
  const id = 552634953, ring = rows[id][0][1][0], g = top(ring)
  const clay = 0xba7d68, peach = 0xd6936f, cream = 0xe0cc9f, grey = 0x716a67, dark = 0x37322f
  const lined = (every = 0.55) => ({ h: 0.035, out: 0.025, hex: 0x9a604d, every })
  // Gym box. Lines of shadow across the cladding, no windows except the two set in below.
  const box = [[947.5, 1369.6], [988.1, 1369.4], [988.3, 1373.1], [988.5, 1386.5], [986, 1396.5], [980.6, 1396.7], [947.5, 1396.7]]
  const sides = volume(k, id, box, g, 4.7, 16.3, (e) => ({ mat: 'panel', hex: clay, louvres: { every: lined().every, h: 0.035, out: 0.03, gap: 0, hex: 0x9d6350 } }), { roof: 0xe9e6df, soffit: 0xd9c49c, level: 1 })
  const peak = { 0: [0.3, 1.5], 1: [1.5, 1.2], 2: [1.2, 0.3], 3: [0.3, 0.9], 4: [0.9, 0.3], 5: [0.3, 0.3], 6: [0.3, 0.3] }
  for (const e of sides) { const [a, b] = peak[e.i], flip = Math.hypot(e.a[0] - box[e.i][0], e.a[1] - box[e.i][1]) > 0.1; crest(k, e, e.y1, flip ? b : a, flip ? a : b, clay) }
  const N = sides[0], E = sides[3], S = sides[4]
  // Standing at the wall, u runs left to right, so the east corner of the north face is at u = 0.
  framed(k, N, 8.2 * M, g + 6 * M, 8.2, 8, { out: 0.9, cols: 6 })
  // Woven slat window over McAllister Avenue: courses broken into five uneven columns.
  const w = [0, 1.7, 3.9, 4.6, 5.2, 6.4, 7.8]
  for (let c = 0; c < 6; c++) for (let r = 0; r < 22; r++) if ((r * 7 + c * 5) % 4) k.on(E, (4.6 + (w[c] + w[c + 1]) / 2) * M, g + (6.4 + r * 0.33) * M, 0.02, (w[c + 1] - w[c] - 0.06) * M, 0.17 * M, 0.05, (r * 3 + c) % 7 === 0 ? 0xd9b070 : 0x2f2a29)
  // South porch of the box: a dark hollow with louvres over a lit window.
  k.face(S, 0.3, S.l - 0.3, g + 5.2 * M, g + 15.4 * M, 'paint', 0x3a3433, 0.02)
  framed(k, S, S.l / 2, g + 5.4 * M, S.l / M - 1.4, 3, { cols: 4, rows: [0.7], out: 0.2 })
  slats(k, S, 0.4, S.l - 0.4, g + 9.4 * M, g + 13.6 * M, 0.08, 0.2, 0.05, 0x5b5653)
  for (const u of [0.18, S.l - 0.18]) k.on(S, u, g + 10.5 * M, 0.35, 0.36, 11.6 * M, 0.7, clay)
  k.on(S, S.l / 2, g + 15.8 * M, 0.35, S.l, 1.1 * M, 0.7, clay)
  // Ground floor well inside the box: glass on the walk, dark ribbed metal toward the street.
  const foot = [[949.5, 1373.4], [984.6, 1373.4], [986.7, 1375.4], [986.7, 1386.2], [983.4, 1388], [980.6, 1396.7], [949.5, 1396.7]]
  volume(k, id, foot, g, 0, 4.7, (e) => (e.i === 2 || e.i === 1 ? { mat: 'ribbed', hex: grey } : { type: 'curtain', col: 1.6, lines: [0.7], frame: dark, spandrel: { h: 0.4, hex: 0xb9b2a6 } }), { sunk: true })
  for (let x = 951; x < 987; x += 5) k.post(x, 1370.6, elevation(x, 1370.6) - 0.1, g + 4.7 * M, 0.2, 0x4d4744, 10)
  for (const [x, z] of [[985, 1391.5], [983.8, 1395.6]]) k.post(x, z, elevation(x, z) - 0.1, g + 4.7 * M, 0.2, 0x4d4744, 10)

  // Wing beside the pool. The roof runs on past the walls at the south-east corner.
  const roofRing = [[948.4, 1396.7], [980.6, 1396.7], [981.1, 1408.9], [975.9, 1432.5], [954.6, 1433.1], [954, 1427.8], [953, 1419.9], [952.6, 1396.7]].filter((p, i) => i)
  roofRing.push([952.6, 1396.7]); roofRing.pop()
  const body = [[952.6, 1396.7], [980.6, 1396.7], [981.1, 1408.9], [979.3, 1417], [977.2, 1417], [972.6, 1428.4], [955.4, 1428.8], [955.6, 1432.9], [954.6, 1433.1], [954, 1427.8], [953, 1419.9]]
  const lid = volume(k, id, roofRing, g, 7.7, 10.4, () => ({ mat: 'panel', hex: peach }), { roof: 0xeceae4, soffit: cream, level: 1 })
  const rise = { 0: [0.2, 0.2], 1: [0.2, 0.2], 2: [0.2, 1.3], 3: [1.3, 0.4], 4: [0.4, 0.3], 5: [0.3, 0.2], 6: [0.2, 0.2] }
  for (const e of lid) if (e.i && rise[e.i]) { const [a, b] = rise[e.i], p = roofRing[e.i], flip = Math.hypot(e.a[0] - p[0], e.a[1] - p[1]) > 0.1; crest(k, e, e.y1, flip ? b : a, flip ? a : b, peach) }
  const glass = { type: 'curtain', col: 1.5, frame: dark, spandrel: { h: 0.7, hex: 0xbdb7ac } }
  const walls = volume(k, id, body, g, 0, 7.7, (e) => ({ 1: { mat: 'panel', hex: peach }, 2: { mat: 'panel', hex: peach }, 3: glass, 4: { mat: 'panel', hex: cream }, 5: glass }[e.i] || { mat: 'panel', hex: peach }), { sunk: true, plinth: 0xbdb7ac })
  for (const e of walls) {
    if (e.i === 3 || e.i === 5) slats(k, e, 0, e.l, g + 1.1 * M, g + 4.4 * M, 0.35, 0.22, 0.07, dark, 0.14)
    if (e.i === 5) for (let u = 0.1; u < e.l; u += 1.9) k.on(e, u, g + 2.7 * M, 0.22, 0.08, 3.6 * M, 0.2, dark)
    // The glazed corner turns onto the east side for one bay.
    if (e.i === 4) { const s = Math.hypot(e.a[0] - 972.6, e.a[1] - 1428.4) < 0.2, u0 = s ? 0 : e.l - 2.1; k.face(e, u0, u0 + 2.1, g + 0.7 * M, g + 7.7 * M, 'paint', dark, 0.02); for (let i = 0; i < 3; i++) k.glazed(e, u0 + i * 0.7 + 0.04, u0 + i * 0.7 + 0.66, g + 0.75 * M, g + 7.6 * M, 0.04, 0xffffff); slats(k, e, u0 - 0.1, u0 + 2.1, g + 1.1 * M, g + 4.4 * M, 0.35, 0.22, 0.07, dark, 0.14) }
    if (e.i === 1) for (let i = 0; i < 9; i++) k.on(e, e.l - 1.2 - i * 0.62, g + (1.6 + (i % 3) * 0.2) * M, 0.02, 0.1, (2.2 + (i % 2) * 0.6) * M, 0.05, 0x2f2a29)
    if (e.i === 10 || e.i === 9) k.on(e, e.l / 2, g + 0.6 * M, 0.02, e.l, 1.2 * M, 0.06, 0xb9b4aa)
    if (e.i === 10) {
      framed(k, e, e.l * 0.42, g + 1.5 * M, e.l / M * 0.74, 2.5, { cols: 12, rows: [], out: 0.12 }); slats(k, e, e.l * 0.05, e.l * 0.42, g + 2.1 * M, g + 3.8 * M, 0.14, 0.2, 0.05, dark, 0.05)
      // Two rows of tall slots, set out of step like piano keys.
      for (const [u, r] of [[0.55, 0], [0.6, 0], [0.67, 0], [0.8, 0], [0.92, 0], [0.52, 1], [0.57, 1], [0.63, 1], [0.7, 1], [0.76, 1], [0.86, 1]]) k.on(e, e.l * u, g + (r ? 5.6 : 8) * M, 0.02, 0.55 * M, (r ? 2.1 : 2.4) * M, 0.05, 0x2c2827)
    }
  }
  // Link to the older building: dark metal shingles over an open ground floor.
  const link = [[933, 1370], [947.5, 1369.9], [947.5, 1395.4], [934.9, 1395.4], [934.9, 1383.6], [933, 1383.6]]
  const mid = volume(k, id, link, g, 4.3, 10.4, (e) => (e.i === 2 ? [{ h: 4.3, type: 'curtain', col: 1.4, lines: [0.5], frame: dark }, { mat: 'block', hex: grey }] : { mat: 'block', hex: grey }), { roof: 0xe0ddd6, soffit: 0xd59a55, level: 1, rim: { h: 0.5, hex: 0x5d5654 } })
  for (const e of mid) {
    if (e.i === 2) slats(k, e, 0.1, e.l - 0.1, g + 4.5 * M, g + 8.5 * M, 0.3, 0.24, 0.06, 0x4a4542, 0.12)
    if (e.i === 0) { framed(k, e, e.l / 2, g + 5 * M, 15, 3.4, { cols: 10, rows: [], out: 0.25 }); for (let u = e.l / 2 - 4.5; u <= e.l / 2 + 4.6; u += 0.45) k.on(e, u, g + 6.7 * M, 0.24, 0.05, 3.4 * M, 0.26, 0x6d5148, 'frl') }
  }
  const lobby = volume(k, id, [[934, 1374], [949.5, 1374], [949.5, 1392.5], [934.9, 1392.5], [934.9, 1383.6], [934, 1383.6]], g, 0, 4.3, () => ({ type: 'curtain', col: 1.6, lines: [0.68], frame: dark }), { sunk: true })
  for (const z of [1370.6, 1394.7]) for (const x of [937, 941.5, 946]) k.post(x, z, elevation(x, z) - 0.1, g + 4.3 * M, 0.17, 0x4d4744, 10)
  k.entrance(lobby[0], lobby[0].l * 0.5, { name: 'FITNESS COMPLEX', wide: 7, high: 2.3, canopy: 0, frame: dark, sign: { out: 0.3, lift: 0.22, fg: '#ffffff', bg: '#7c2338' } })
}
// The 1989 hall: red brick below, paler brick above, sea-green steel and glass at the entrance court.
function fitnessWest(k, rows) {
  const id = 30407778, row = rows[id][0], ring = row[1][0], g = top(ring)
  const red = 0xa87054, tan = 0xc49377, sea = 0x8fbdbb, white = 0xe6e8e6, deep = 0x54625f
  const hall = [[851, 1363.4], [874.5, 1363.4], [874.7, 1369.5], [874.7, 1414], [861, 1413.8], [861, 1404.8], [855.4, 1404.7], [855.1, 1392.1], [851.1, 1392.1]]
  const band = (hex) => ({ h: 0.22, out: 0.03, hex })
  // Window head and sill courses in paler brick run right round the red base.
  const brick = (z) => [{ h: 4.6, mat: 'brick', hex: red, bands: [{ ...band(0xc98c74), at: 'top' }], ...z }, { mat: 'brick', hex: tan, bands: [{ ...band(red), first: 1, last: 1 }] }]
  const open = { type: 'open', bay: 6, storey: 4.6, win: { w: 3, h: 2.3, sill: 1.1, in: 0.35, cols: 2, frame: 0x4f7f7d, reveal: 0x9c6350 } }
  volume(k, id, hall, g, 0, 11.4, (e) => (e.l > 6 && e.i !== 0 && e.i !== 2 ? brick(open) : brick()), { sunk: true, roof: 0xf0eee8, rim: { h: 0.7, hex: tan } })
  volume(k, id, [[874.7, 1380.7], [887.4, 1380.7], [896.4, 1380.7], [896.3, 1413.7], [894.7, 1419.1], [882.8, 1419.2], [874.7, 1414]], g, 0, 11.4, (e) => (e.i === 2 ? brick(open) : brick()), { sunk: true, roof: 0xeceae4, rim: { h: 0.7, hex: tan } })
  volume(k, id, [[878, 1381.5], [887.3, 1381.5], [887.3, 1416.5], [878, 1415.6]], g, 11.4, 13.7, () => ({ mat: 'panel', hex: 0xd9d4ca }), { roof: 0xf2f0ea, level: 1, rim: { h: 0.3, hex: 0xc9c4ba } })
  for (const r of [[[861, 1413.8], [869.2, 1414], [882.8, 1419.2], [876.4, 1419.8], [869.4, 1420.1], [869.2, 1414.2]], [[895.3, 1419.1], [897.5, 1414.4], [902.4, 1417.5], [902.3, 1425.1], [918.3, 1425], [918.1, 1428.5], [897, 1428.9], [895.3, 1425.2]]]) volume(k, id, r, g, 0, 4.1, () => ({ mat: 'brick', hex: red }), { sunk: true, rim: { h: 0.5, hex: red } })
  // Office wing toward the north walk. The upper floor steps back behind a terrace with white rails.
  const wing = [[886.1, 1373.2], [932.6, 1372], [932.6, 1383.6], [934.8, 1383.7], [934.8, 1394.2], [896.4, 1394.1], [896.4, 1380.7], [886.1, 1380.7]]
  const w = volume(k, id, wing, g, 0, 11.4, (e) => (e.i === 0 ? [{ h: 4.6, mat: 'brick', hex: red }, { type: 'open', mat: 'brick', hex: tan, storey: 6.8, bay: 5.6, win: { w: 4.3, h: 2.9, sill: 0.4, in: 0.4, cols: 3, rows: [0.7], frame: 0x4f7f7d, reveal: tan } }]
    : e.i === 4 ? [{ h: 4.6, type: 'curtain', col: 1.8, lines: [0.7], frame: 0x4f7f7d, spandrel: { h: 0.6, hex: red } }, { type: 'open', mat: 'brick', hex: tan, storey: 6.8, bay: 5.2, win: { w: 3, h: 2.4, sill: 1.4, in: 0.35, cols: 2, frame: 0x4f7f7d, reveal: tan } }] : [{ h: 4.6, mat: 'brick', hex: red }, { mat: 'brick', hex: tan }]), { sunk: true, roof: 0xe6e3dc, rim: { h: 0.7, hex: tan } })
  volume(k, id, [[913, 1376], [932, 1376], [932, 1389], [913, 1389]], g, 11.4, 13.7, () => ({ mat: 'panel', hex: 0xcfcac0 }), { level: 1 })
  // Red brick base standing forward, with big square windows and a tower at each end.
  const base = [[886.1, 1369.5], [932.5, 1368.2], [932.6, 1372], [886.1, 1373.2]]
  const b = volume(k, id, base, g, 0, 4.9, (e) => (e.i ? { mat: 'brick', hex: red } : { type: 'open', mat: 'brick', hex: red, storey: 4.9, bay: 8.2, win: { w: 4.6, h: 3, sill: 0.9, in: 0.5, cols: 2, rows: [0.6], frame: 0x4f7f7d, reveal: 0x96614a } }), { sunk: true, roof: 0xb9a392, rim: { h: 0.35, hex: red } })[0]
  for (const [u, l] of [[2.4, 4.8], [b.l - 2.2, 4.4]]) bump(k, b, u, l, g + 4.6 * M, g + 11.6 * M, 3.4, 'brick', tan, -3.6)
  for (const [u, l] of [[2.4, 1.2], [b.l - 2.2, 1.2]]) k.on(b, u, g + 7.6 * M, -0.19, l, 2.6 * M, 0.03, 0x4a3029)
  for (const h of [0.5, 0.75, 1, 1.25]) k.on(b, b.l / 2, g + (4.9 + h) * M, 0.06, b.l - 9.4, 0.035, 0.05, white, 'frltu')
  for (let u = 4.9; u < b.l - 4.5; u += 1.5) k.on(b, u, g + 5.5 * M, 0.06, 0.05, 1.25 * M, 0.05, white, 'frl')
  // Projecting brick bays rise past the terrace; the sea-green trellis hangs between white columns.
  for (const f of [0.33, 0.7]) { const u = b.l * f; bump(k, b, u, 5.2, g, g + 6.4 * M, 0.9, 'brick', red); framed(k, ahead(b, 0.9), u, g + 0.9 * M, 4.8, 3.2, { cols: 2, rows: [0.62], out: 0.1, hex: 0x4f7f7d }) }
  const y = g + 9.3 * M, a = 5.4, z = b.l - 5
  for (let u = a; u <= z; u += 5.1) { const p = k.P(b, u, 0, -0.5); k.post(p[0], p[2], g + 4.9 * M, y, 0.16, white, 10) }
  for (const o of [-1.7, -0.5, 0.7]) k.on(b, (a + z) / 2, y, o, z - a + 0.8, 0.13, 0.1, o === -0.5 ? white : sea)
  for (let u = a - 0.3; u <= z + 0.3; u += 0.42) k.on(b, u, y + 0.1, -0.5, 0.05, 0.12, 2.9, sea)
  // Glass entrance court in two steps, sea-green bars over a white pyramid porch.
  const court = { type: 'curtain', col: 1.9, frame: sea, mw: 0.16, out: 0.14, storey: 2.9, tint: 0xbfd6d4 }
  volume(k, id, [[874.7, 1372.5], [880.6, 1372.5], [880.6, 1370.2], [886.1, 1370.2], [886.1, 1380.7], [874.7, 1380.7]], g, 0, 11.6, () => court, { sunk: true, roof: 0xd8dedb, rim: { h: 0.3, hex: sea } })
  const cx = 880.4, cz = 1363, r = 3, gy = elevation(cx, cz), eave = g + 8.6 * M
  for (const i of [-1, 1]) for (const j of [-1, 1]) k.box(cx + i * 2.55, (gy - 0.2 + eave) / 2, cz + j * 2.55, 0.9, eave - gy + 0.2, 0.9, 0xeeeae0)
  k.box(cx, eave - 0.45, cz, 2 * r, 1.4, 2 * r, 0xf1ede4)
  k.lathe(cx, cz, [[r * 1.45, eave + 0.24], [0, eave + 2.9]], 0xe9e4d8, 4, Math.PI / 4)
  door(k, [id], 'gym', { wide: 6, high: 2.4, frame: 0x4f7f7d, canopy: 0xe9e6de, deep: 1.6, sign: { fg: '#ffffff', bg: '#3b3431' } })
}

// ---- W. P. Carey: Business Administration ----
// Ribbed precast block over sea-green glass on the north, and a three-storey brick office wing with
// white concrete ledges and outdoor stairs on the south.
function carey(k, rows) {
  const id = 28821988, g = top(rows[id][0][1][0]), cast = 0xdcd5c7, blue = 0x2d4886, brick = 0xc89673, teal = 0xa5d3c8
  const ribs = (e, u0, u1, y0, y1) => {
    k.face(e, u0, u1, y0, y1, 'concrete', cast, 0.05)
    const n = Math.max(1, Math.round((u1 - u0) / (2.9 * M))), b = (u1 - u0) / n
    for (let i = 0; i < n; i++) {
      const u = u0 + (i + 0.5) * b
      k.on(e, u, (y0 + y1) / 2, 0.07, 0.24, y1 - y0 - 0.4, 0.04, blue, 'frl')
      for (const [o, d] of [[-0.2, 0.3], [0.24, 0.3], [b * 0.5 - 0.06, 0.16]]) k.on(e, u + o, (y0 + y1) / 2 + 0.1, 0.05 + d / 2, 0.11, y1 - y0 + 0.2, d, cast, 'frltu')
    }
    k.on(e, (u0 + u1) / 2, y0 - 0.1, 0.3, u1 - u0 + 0.2, 0.35, 0.7, cast, 'frltu')
    for (let u = u0 + b / 2; u < u1; u += b) k.on(e, u, y0 - 0.4, 0.3, 0.22, 0.3, 0.66, cast, 'frlu')
  }
  const shop = { h: 4.6, type: 'curtain', col: 1.5, lines: [0.16], frame: 0x6d8a86, tint: teal, spandrel: { h: 0.35, hex: cast } }
  const north = [[784.3, 1289.2], [784.2, 1312.8], [784.2, 1336], [768.8, 1336], [768.8, 1312.5], [768.9, 1289.2]]
  const N = volume(k, id, north, g, 0, 16.8, (e) => (e.i === 2 || e.i === 1 || e.i === 3 ? { mat: 'concrete', hex: cast } : [shop, { mat: e.i === 5 ? 'brick' : 'concrete', hex: e.i === 5 ? brick : cast }]), { sunk: true, roof: 0xe9e5dc, rim: { h: 0.45, hex: cast } })
  const y0 = g + 4.9 * M, y1 = g + 16.8 * M
  for (const e of N) {
    if (e.i === 0) ribs(e, 0, e.l, y0, y1)
    if (e.i === 4) { ribs(e, 0, e.l - 7.6, y0, y1); k.face(e, e.l - 7.6, e.l, y0, y1, 'brick', brick, 0.02) }
    if (e.i === 5) { ribs(e, 0, e.l * 0.62, y0, y1); k.on(e, e.l - 0.2, (g + y1) / 2, 0.1, 0.4, y1 - g, 0.3, cast); flights(k, e, e.l * 0.64, e.l - 0.3, g, 3, 4.1, { hex: cast }) }
  }
  const south = [[756.1, 1312.5], [784.2, 1312.8], [788.1, 1312.9], [788, 1341.3], [756, 1341.2]], h = 12.4 / 3
  const S = volume(k, id, south, g, 0, 12.4, (e) => (e.i === 1 ? { mat: 'brick', hex: brick } : { type: 'open', mat: 'brick', hex: brick, storey: h, bay: 4.1, win: { w: 1.05, h: 2.5, sill: 0.75, in: 0.3, cols: 2, frame: 0x3b3a3a, reveal: 0xe6e0d4 }, skip: (i, j, n) => e.i === 4 && (i < n * 0.36 || i > n * 0.62) && j === 0 }), { sunk: true, roof: 0xd6d0c4, storey: h })
  for (const e of S) {
    if (e.i === 1) continue
    const plain = e.i === 4, a = plain ? e.l * 0.34 : 0, b = plain ? e.l * 0.66 : e.l
    // Twin ledges at each floor on short brackets, and an open trellis past the roof edge.
    if (e.i === 2 || e.i === 3) for (let j = 1; j < 3; j++) {
      const y = g + j * h * M
      k.on(e, e.l / 2, y + 0.16, 0.42, e.l + 1.2, 0.3, 0.84, cast, 'frltu'); k.on(e, e.l / 2, y - 0.34, 0.24, e.l + 0.5, 0.2, 0.48, cast, 'frltu')
      for (let u = 0.6; u < e.l; u += 2.55) k.on(e, u, y - 0.12, 0.4, 0.26, 0.34, 0.76, cast, 'frlu')
    }
    if (e.i === 2 || e.i === 3) for (let u = 0.2; u <= e.l; u += 5.1) k.on(e, u, g + 1.6 * M, 0.35, 0.4, 3.4 * M, 0.4, cast, 'frl')
    if (plain) { ribs(e, a, b, g + 4.6 * M, g + 12.4 * M); k.face(e, a, b, g, g + 4.4 * M, 'paint', 0x3d5a58, 0.03); for (let i = 0; i < 6; i++) k.glazed(e, a + ((b - a) * i) / 6 + 0.04, a + ((b - a) * (i + 1)) / 6 - 0.04, g + 0.3, g + 4.2 * M, 0.05, teal); flights(k, e, 0.3, a - 0.3, g, 3, h, { hex: cast }); flights(k, e, b + 0.3, e.l - 0.3, g, 3, h, { hex: cast, flip: true }) }
    if (e.i === 0) flights(k, e, 0.6, 5.6, g, 3, h, { hex: cast })
    k.on(e, e.l / 2, g + 12.5 * M, 0.06, e.l + 0.2, 0.5, 0.3, cast, 'frltu')
    k.on(e, e.l / 2, g + 12.7 * M, 1.12, e.l + 2.3, 0.3, 0.2, cast, 'fbrltu')
    for (let u = 0.2; u <= e.l; u += 0.85) k.on(e, u, g + 12.7 * M, 0.56, 0.16, 0.24, 1.1, cast, 'rltu')
  }
  const sign = { fg: '#ffffff', bg: '#7c2338', edge: 0x5a1a29 }
  k.entrance(N[0], N[0].l * 0.45, { name: 'W. P. CAREY SCHOOL', wide: 6, high: 2.4, frame: 0x4a4f50, canopy: 0x3b3431, deep: 1.1, sign: { ...sign, lift: 0.1, w: 4.8, h: 0.5 } })
  k.entrance(N[4], N[4].l - 3.6, { name: nameOf('BA'), wide: 4.6, high: 2.4, frame: 0xe2ded4, canopy: 0x3b3431, deep: 1.1, sign: { ...sign, lift: 0.1, w: 4.2, h: 0.42 } })
}

// ---- W. P. Carey: C Wing ----
// Seven-storey brick square turned 45 degrees. Ribbon windows step down at every fourth pane.
function careyC(k, rows) {
  const id = 28821973, g = top(rows[id][0][1][0]), brick = 0xbc7a60, cast = 0xd8d2c6, white = 0xe3e4e2, dark = 0x35312f
  const N = [809.2, 1304.9], W = [793.9, 1320.1], S = [811, 1337.4], E = [827.8, 1320.1], ring = [N, E, S, W]
  // Side 0 looks to McCord Hall, 1 to the street corner, 2 to the south-west walk, 3 to the plaza.
  const stepped = (n) => ({ type: 'open', mat: 'brick', hex: brick, h: 3.75, bay: 10, margin: 1.2, win: [{ at: -0.33, w: 2.6, h: 1.4, sill: 1.55, in: 0.35, cols: 2, frame: dark, reveal: cast, sillHex: cast }, { at: 0.17, w: 5.4, h: 0.75, sill: 2.2, in: 0.35, cols: 5, frame: dark, reveal: cast, sillHex: cast }], skip: (i) => i < n })
  const thin = (n) => ({ ...stepped(n), h: 5.4, win: [{ at: 0.05, w: 7.6, h: 0.8, sill: 3, in: 0.35, cols: 6, frame: dark, reveal: cast, sillHex: cast }] })
  const base = { h: 4.7, type: 'arcade', mat: 'brick', hex: brick, in: 5, lintel: 0.25, soffit: 0x9a9088, col: { every: 9.5, w: 1.5, d: 2.2, hex: 0xa1684f }, back: { col: 1.9, lines: [0.6], frame: dark, tint: 0x9aa4a4 } }
  const walls = volume(k, id, ring, g, 0, 27, (e) => {
    const lower = e.i === 3 ? { ...stepped(0), h: 5.4, win: stepped(0).win.map((w) => ({ ...w, sill: w.sill + 1 })) } : thin(0)
    return [e.i === 0 ? { h: 4.7, mat: 'brick', hex: brick } : base, lower, e.i === 2 ? { h: 3.75, mat: 'brick', hex: brick } : e.i === 3 ? stepped(0) : { ...thin(0), h: 3.75, win: [{ ...thin(0).win[0], sill: 2.2 }] }, stepped(0), stepped(0), stepped(0), { mat: 'brick', hex: brick }]
  }, { sunk: true, roof: 0xe7e3da, rim: { h: 0.4, hex: brick } })
  // Stair towers at the north and south points: brick frame, concrete parapets, dark mesh behind.
  for (const [i, atStart] of [[3, false], [1, false]]) {
    const e = walls[i], away = Math.hypot(e.a[0] - (i === 3 ? N : S)[0], e.a[1] - (i === 3 ? N : S)[1]) < 1, w = 8.6 * M, u0 = away ? 0 : e.l - w, y0 = g + 0.2, y1 = g + 27 * M
    k.face(e, u0, u0 + w, y0, y1 + 0.2, 'paint', 0x3b3a3a, 0.04)
    for (const u of [u0 + 0.35, u0 + w - 0.35]) bump(k, e, u, 0.7, g - 0.4, y1 + 0.25, 0.6, 'brick', brick)
    k.on(e, u0 + w / 2, y1 - 0.3, 0.3, w - 1.38, 1.1, 0.59, brick, 'frltu')
    for (let j = 1; j < 7; j++) {
      const y = g + (j * 3.75 + 0.6) * M, a = u0 + 0.7, b = u0 + w - 0.7
      k.on(e, (a + b) / 2, y, 0.42, b - a, 1.15 * M, 0.14, cast, 'fbtu'); k.on(e, (a + b) / 2, y - 0.55 * M, 0.25, b - a, 0.12, 0.4, cast, 'fu')
      if (i === 1) k.bar(e, a, y - 1.9 * M, b, y - 0.3 * M, 0.2, 0.55, 0.12, cast, 'ftu')
      for (let u = a + 0.3; u < b; u += 0.32) k.on(e, u, y + 1.6 * M, 0.3, 0.035, 2.4 * M, 0.035, 0x5a5654, 'frl')
    }
  }
  // Two tall blades of pale metal split the square along its north-south line.
  for (const [c, s, h] of [[S, 1, 31], [N, -1, 31]]) {
    const y0 = g - 0.4, tip = [c[0], c[1] + 2.4 * s], p = [c[0] - 1.35 * s, c[1] - 1.35 * s], q = [c[0] + 0.7 * s, c[1] - 0.7 * s], hi = g + h * M, lo = g + 28.2 * M, V = (a, y) => [a[0], y, a[1]]
    for (const [a, b] of [[p, tip], [tip, q], [q, p]]) {
      const ya = a === tip ? hi : lo, yb = b === tip ? hi : lo, l = Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.9
      k.quad('wall panel', V(a, y0), V(b, y0), V(b, yb), V(a, ya), white, [0, y0 / 1.9, l, hi / 1.9])
    }
    k.quad('paint', V(p, lo), V(tip, hi), V(q, lo), V(q, lo), white)
  }
  // Double-deck bridge to the office wing, on round columns, with the school's name on its side.
  const a = [784.4, 1310.6], b = [795.6, 1318.4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
  for (const s of [1, -1]) {
    const n = [-t[1] * s, t[0] * s], o = s > 0 ? a : b, e = { a: [o[0] + n[0] * 1.3, o[1] + n[1] * 1.3], t: [t[0] * s, t[1] * s], n, l }
    for (const [j, y] of [[0, 4.6], [1, 8.75]]) {
      k.on(e, l / 2, g + (y + 0.35) * M, -0.08, l, 1.5 * M, 0.16, cast, 'fbtu')
      if (s > 0) k.on(e, l / 2, g + (y - 0.25) * M, -1.3, l, 0.16, 2.5, 0xc9c2b4, 'tu')
      if (j) for (const r of [1.25, 1.5]) k.on(e, l / 2, g + (y + r) * M, -0.08, l, 0.05, 0.05, 0x2d3540, 'fbtu')
    }
    k.sign(e, l / 2, g + 5.05 * M, 0.02, 5.6, 0.62, 'W. P. CAREY SCHOOL OF BUSINESS', '#8b8a86', '#d9d3c6')
    for (const u of [l * 0.33, l * 0.42]) { const p = k.P(e, u, 0, -0.3); k.post(p[0], p[2], elevation(p[0], p[2]) - 0.1, g + 8.7 * M, 0.17, 0xe2ddd1, 12) }
  }
  door(k, [id], 'BAC', { wide: 5, high: 2.4, frame: dark, canopy: 0, sign: { out: 0.25, lift: 0.3 } })
}

// ---- McCord Hall ----
// Two curved brick wings under one roof: scattered slot windows with brick ribs, a round hole in the
// roof over the north gate, louvred glass at the points, and a floating south end on round columns.
function mccord(k, rows) {
  const id = 339043001, R = rows[id][0][1][0], g = top(R), brick = 0xb06a4d, dark = 0x3a3432, steel = 0x55524f, warm = 0xd8a766
  const H = 19, lip = 16.4, slotGlass = { in: 0.3, bar: 0.04, frame: dark, reveal: 0x7d4a38, tint: 0xc3d3dc }
  // One curved brick wall: columns 1.25 m apart hold a tall slot, two short ones, brick ribs or nothing.
  const slots = (e, from, to, seed) => {
    const y0 = g + from * M, H0 = to - from, n = Math.max(1, Math.floor(e.l / M / 1.3)), b = e.l / M / n, cols = []
    for (let i = 0; i < n; i++) {
      const r = chance(e.a[0] + e.a[1] * 1.7 + i, seed), q = chance(e.a[1] + i * 3.1, seed + 2), u = (i + 0.5) * b
      if (r < 0.4) { const tall = 3.8 + q * 2.4, v = []; for (let y = 0.8 + ((q * 7) % 1) * 2.2; y + 1.4 < H0; y += tall + 1.6 + r * 4) v.push([y, Math.min(H0 - 0.5, y + (r < 0.2 ? tall : 2.1))]); cols.push({ u, w: 0.6, v }) }
      else if (r > 0.78) for (const o of [-0.36, 0, 0.36]) { const y = q * H0 * 0.45, h = H0 * (0.35 + q * 0.2); k.on(e, (u + o) * M, y0 + (y + h / 2) * M, 0.03, 0.09, h * M, 0.09, 0x9a5a42, 'frltu') }
    }
    pierce(k, e, y0, g + to * M, 'brick', brick, cols, slotGlass)
  }
  const cut = [[866.2, 1284.7], [857.3, 1289.6]]
  const east = [cut[1], [857.3, 1291.4], [858, 1294.7], [858.1, 1302.5], [855.5, 1310.9], [851.7, 1317.6], [845.6, 1324.7], [840.1, 1327.8], [842.8, 1339], [844.6, 1338], [849.1, 1335.3], [854.1, 1331.5], [857.7, 1328], [861.1, 1323.8], [863.9, 1319.3], [865.6, 1315.1], [867.2, 1310.9], [868.4, 1305.5], [868.8, 1300.8], [868.4, 1295.4], [866.2, 1284.7]]
  const none = { type: 'none' }
  // East wing. The street side is brick to the ground; the court side and the south end float.
  const up = volume(k, id, east, g, 0, lip, () => none, { roof: 0xd8d2c6, storey: 4.4 })
  for (const e of up) {
    const inner = e.i < 7, end = e.i === 7, lift = inner ? 7.4 : end || e.i === 8 || e.i === 9 ? 7.6 : 0
    slots(e, lift, lip, 3)
    if (!lift) k.face(e, 0, e.l, g - 1, g, 'paint', 0x9d9184)
  }
  under(k, [...east], g + 7.45 * M, 0xb8ad9f)
  const court = [[857.6, 1291], [861.5, 1296], [861.2, 1303.5], [858.6, 1312], [854.6, 1319], [848.5, 1326.2], [845.2, 1329], [846.6, 1333.6], [849.1, 1335.2], [854.1, 1331.4], [857.7, 1327.9], [861, 1323.7], [863.8, 1319.2], [865.5, 1315], [867.1, 1310.8], [868.3, 1305.4], [868.7, 1300.7], [868.3, 1295.5], [866.1, 1284.8]]
  volume(k, id, court, g, 0, 7.45, (e) => (e.i < 5 ? [{ h: 3.6, type: 'curtain', col: 1.7, lines: [0.7], frame: dark }, { type: 'curtain', col: 1.7, frame: dark, tint: 0xd9c9ad, spandrel: { h: 0.5, hex: 0x8d8781 } }] : e.i === 6 || e.i === 5 || e.i === 7 ? { mat: 'brick', hex: brick } : none), { sunk: true })
  // Balcony round the court at the first floor.
  for (const e of k.edges.filter((q) => q.id === id && q.i < 5 && q.y1 < g + 8 * M)) { k.on(e, e.l / 2, g + 3.9 * M, 0.8, e.l + 1.2, 0.8 * M, 1.6, 0x9b928b, 'frltu') }
  for (const [x, z] of [[842, 1330.5], [843.6, 1336.4], [848, 1334.8], [846.2, 1326.2]]) k.post(x, z, elevation(x, z) - 0.1, g + 7.5 * M, 0.3, 0xa39a90, 14)

  // West wing: brick drum over a louvred glass storey, over a set-back gold-lit ground floor.
  const west = [[824.6, 1293.2], [824.5, 1302.8], [829.7, 1302.8], [837.4, 1301.1], [845.1, 1297.3], [851.2, 1291.6], [852.6, 1279.2]]
  const wing = volume(k, id, west, g, 0, lip, () => none, { roof: 0xd8d2c6, storey: 4.4 })
  for (const e of wing) {
    const curl = e.i >= 1 && e.i <= 4
    slots(e, curl ? 8.6 : 0, lip, 5)
    if (!curl) { k.face(e, 0, e.l, g - 1, g, 'paint', 0x9d9184); continue }
    k.zone(e, g + 3.9 * M, g + 8.6 * M, { type: 'curtain', col: 1.6, frame: dark, spandrel: { h: 0.3, hex: steel } })
    for (let y = 4; y < 9.3; y += 0.3) k.on(e, e.l / 2, g + y * M, 0.55, e.l + 0.5, 0.05, 0.12, y > 8.9 ? 0x9a9694 : steel, 'frltu')
    for (let u = 0.3; u < e.l; u += 1.9) k.on(e, u, g + 6.5 * M, 0.42, 0.07, 5.3 * M, 0.14, steel, 'frl')
  }
  under(k, west, g + 3.9 * M, 0xc9b08a)
  volume(k, id, [[825, 1293.6], [825, 1300.6], [829.5, 1300.6], [836.6, 1299], [843.9, 1295.4], [850, 1290.6], [851.6, 1280.6]], g, 0, 3.9, (e) => (e.i > 0 && e.i < 5 ? { type: 'curtain', col: 1.7, lines: [0.7], frame: dark, tint: warm } : none), { sunk: true })

  // One roof over both wings and the gate between them, with the round opening.
  const eye = [856.6, 1281.8], r = 3, hole = Array.from({ length: 28 }, (_, i) => [eye[0] + r * Math.sin((i * Math.PI) / 14), eye[1] + r * Math.cos((i * Math.PI) / 14)]), slab = [R, hole], y0 = g + lip * M, y1 = g + H * M
  for (const e of k.sides(slab)) {
    if (e.ring) { k.face(e, 0, e.l, y0, y1, 'paint', 0xcfd6da); continue }
    if (e.i === 13) continue
    k.face(e, 0, e.l, y0, y1, 'brick', brick)
    k.on(e, e.l / 2, y1 + 0.03, 0.02, e.l + 0.06, 0.08, 0.1, dark, 'frltu')
  }
  k.cap(slab, y1, 0xe6e2d9)
  const bin = k.bin('paint'), n = bin.pos.length
  k.cap(slab, y0, 0x5f463c)
  for (let i = n; i < bin.pos.length; i += 9) for (let j = 0; j < 3; j++) [bin.pos[i + 3 + j], bin.pos[i + 6 + j]] = [bin.pos[i + 6 + j], bin.pos[i + 3 + j]]
  for (let i = n + 1; i < bin.nor.length; i += 3) bin.nor[i] = -1
  // Bridges crossing the gate, and the grey fin band under the roof beside it.
  const gate = up.find((e) => e.i === 20), side = wing.find((e) => e.i === 5)
  if (gate) { const e = gate; k.face(e, 0, e.l, g + 12.4 * M, g + lip * M, 'paint', steel, 0.03); for (let u = 0.1; u < e.l; u += 0.3) k.on(e, u, g + 14.4 * M, 0.1, 0.05, 4 * M, 0.14, 0x8d8a88, 'frl') }
  for (const y of [4.4, 8.6, 12.8]) k.box(854.4, g + y * M, 1289.6, 6.6, 0.5, 2, 0x77706b, 0.12)
  // Louvred glass prow on the west side of the gate.
  if (side) { const u = side.l * 0.72; framed(k, side, u, g + 0.6 * M, 5, 15.4, { out: 0.8, cols: 4, rows: [0.2, 0.4, 0.6, 0.8], hex: steel }); for (let y = 1; y < 16; y += 0.42) k.on(side, u, g + y * M, 0.6, 5.2 * M, 0.05, 0.14, steel, 'frltu') }
  // Glass bay wrapped round the south-east corner of the floating end.
  const end = up.find((e) => e.i === 7)
  if (end) {
    const near = Math.hypot(end.a[0] - 842.8, end.a[1] - 1339) < 0.1, w = 5.4 * M, u0 = near ? 0 : end.l - w, a = g + 8.4 * M, b = g + 17.4 * M
    framed(k, end, u0 + w / 2, a, 5.4, 9, { out: 0.5, cols: 4, rows: [0.25, 0.5, 0.75], hex: steel })
    for (let y = a; y < b; y += 0.28) k.on(end, u0 + w / 2, y, 0.5, w + 0.9, 0.04, 0.08, steel, 'frltu')
    for (const i of [8, 9]) { const e = up.find((q) => q.i === i), l = Math.min(e.l, i === 8 ? 2.1 : 1.6), v = Math.hypot(e.a[0] - (i === 8 ? 842.8 : 844.6), e.a[1] - (i === 8 ? 1339 : 1338)) < 0.1 ? l / 2 : e.l - l / 2; framed(k, e, v, a, l / M, 9, { out: 0.5, cols: 2, rows: [0.25, 0.5, 0.75], hex: steel }); for (let y = a; y < b; y += 0.28) k.on(e, v, y, 0.5, l + 0.3, 0.04, 0.08, steel, 'frltu') }
  }
  door(k, [id], 'MCRD', { wide: 5, high: 2.3, frame: dark, canopy: 0x55504b })
}

// ---- Sun Devil Hall (Physical Education West) ----
// Cream walls with long steel-framed windows on the north, tan brick beside them, a canted concrete
// porch, and a grooved terracotta block at the Palm Walk corner.
function peWest(k, rows) {
  const id = 28878211, g = top(rows[id][0][1][0]), tan = 0xd0a074, cream = 0xeadcc6, steel = 0x8fa3a4, cast = 0xb09a86
  const lights = { type: 'open', mat: 'render', hex: cream, storey: 4.1, bay: 9, margin: 1, win: { w: 8.7, h: 2.5, sill: 1, in: 0.18, cols: 9, rows: [0.33, 0.66], frame: steel, reveal: cream, bar: 0.05 } }
  const north = volume(k, id, [[845.5, 1204.4], [868.2, 1204.2], [868.2, 1210.6], [845.5, 1210.6]], g, 0, 8.2, (e) => (e.i === 0 ? lights : { mat: 'render', hex: cream }), { sunk: true, roof: 0xeeebe3, rim: { h: 0.35, hex: cream } })
  volume(k, id, [[836.3, 1206.2], [845.5, 1206.1], [845.5, 1216.2], [836.4, 1216.2]], g, 0, 8.6, (e) => (e.i === 1 ? { mat: 'brick', hex: tan } : { type: 'open', mat: 'brick', hex: tan, storey: 4.3, bay: 4.4, win: { w: 1.1, h: 1, sill: 1.6, in: 0.25, cols: 1, frame: steel, reveal: 0x8d6b52 }, skip: (i, j) => !j }), { sunk: true, roof: 0xeeebe3, rim: { h: 0.35, hex: cast } })
  const hall = [[842.2, 1210.6], [871.3, 1210.4], [871.7, 1247.2], [871, 1247.3], [843.3, 1247.3], [842.4, 1247.3]]
  const body = volume(k, id, hall, g, 0, 12.2, (e) => (faces(e) === 'E' && e.l > 5 ? [{ h: 4.2, type: 'open', mat: 'brick', hex: tan, storey: 4.2, bay: 5.2, win: { w: 2.6, h: 1.3, sill: 2, in: 0.25, cols: 3, frame: steel, reveal: 0x8d6b52 } }, { mat: 'render', hex: cream }]
    : faces(e) === 'W' && e.l > 5 ? [{ h: 8.2, type: 'open', mat: 'brick', hex: tan, storey: 4.1, bay: 5.2, win: { w: 2.6, h: 1.5, sill: 1.5, in: 0.25, cols: 3, frame: steel, reveal: 0x8d6b52 } }, { mat: 'brick', hex: tan }] : { mat: 'render', hex: cream }), { sunk: true, roof: 0xf0eee8, rim: { h: 0.45, hex: cream } })
  for (const r of [[[845.3, 1219.4], [862.5, 1219.2], [862.5, 1227.4], [845.3, 1227.4]], [[845.6, 1231.4], [862.6, 1231.2], [862.6, 1239.3], [845.6, 1239.3]]]) volume(k, id, r, g, 12.2, 15.2, (e) => ({ type: faces(e) === 'N' || faces(e) === 'S' ? 'open' : 'solid', mat: 'render', hex: cream, storey: 3, bay: 4.5, win: { w: 3, h: 0.8, sill: 1.3, in: 0.15, cols: 4, frame: steel } }), { roof: 0xf2f0ea, level: 1 })
  volume(k, id, [[843.3, 1247.3], [871, 1247.3], [871.1, 1253.9], [862.8, 1254], [862.9, 1261.1], [851.3, 1261.3], [851.2, 1254.8], [843.3, 1254.2]], g, 0, 4.8, (e) => (faces(e) === 'S' ? { type: 'open', mat: 'brick', hex: tan, storey: 4.8, bay: 5, win: { w: 2, h: 1.4, sill: 1.6, in: 0.25, cols: 2, frame: steel, reveal: 0x8d6b52 } } : { mat: 'brick', hex: tan }), { sunk: true, roof: 0xe9e5dc, rim: { h: 0.4, hex: cast } })
  // Cream box floating over the Palm Walk door, with narrow louvred slots.
  const E = body.find((e) => faces(e) === 'E' && e.l > 5), at = (z) => along(E, 871.4, z), mid = at(1220), wide = 17 * M
  bump(k, E, mid, wide, g + 3.6 * M, g + 12.6 * M, 1, 'render', cream)
  const F = ahead(E, 1), side = Math.sign(at(1230) - at(1220))
  for (const [h, w] of [[5.4, 8], [8.4, 8]]) { framed(k, F, mid + side * 1.4, g + h * M, w, 1.1, { cols: 4, rows: [], out: 0.12, hex: 0x4a4744 }) }
  for (const h of [6.9, 7.2, 7.5, 9.9, 10.2, 10.5]) k.on(F, mid - side * 2.6, g + h * M, 0.12, 2.2, 0.06, 0.24, 0x4a4340, 'frltu')
  k.face(E, mid - wide / 2, mid + wide / 2, g, g + 3.6 * M, 'paint', 0x5d5149, 0.03)
  for (let i = 0; i < 6; i++) k.pane(E, mid - 1.6 + i * 0.66, g + 1.05, 0.06, 0.6, 2, i % 2 ? 'glass' : 'lobby')
  // Grooved block: courses of terracotta with deep shadow lines, on both outer faces.
  const block = volume(k, id, [[867.4, 1204.6], [872, 1204.6], [872, 1213], [867.4, 1213]], g, 0, 9.6, () => ({ mat: 'paint', hex: 0xc9996a, louvres: { every: 0.26, h: 0.15, out: 0.09, gap: 0, hex: 0xd3a676 } }), { sunk: true, roof: 0xc9996a })
  block.forEach((e) => { e.level = 1 })
  // Porch of bent concrete ribs under a thin tilted slab, by the north-west door.
  const x0 = 838, x1 = 845.2, z = 1206.15, y = elevation(841, 1204), P = (x, h, d) => [x, y + h * M, z - d * M]
  for (let i = 0; i < 4; i++) { const x = x0 + 0.25 + (i * (x1 - x0 - 0.5)) / 3; for (const s of [-0.16, 0.16]) { panel(k, P(x + s, -0.3, 1.5), P(x + s, 2.9, 1.1), P(x + s, 2.9, 2.0), P(x + s, -0.3, 2.1), cast, [s, 0, 0]); panel(k, P(x + s, 2.7, 0), P(x + s, 3.5, 0), P(x + s, 3.9, 4.6), P(x + s, 3.6, 4.6), cast, [s, 0, 0]) } panel(k, P(x - 0.16, -0.3, 2.1), P(x + 0.16, -0.3, 2.1), P(x + 0.16, 2.9, 2), P(x - 0.16, 2.9, 2), cast, [0, 0, -1]); panel(k, P(x - 0.16, 2.7, 0), P(x + 0.16, 2.7, 0), P(x + 0.16, 3.6, 4.6), P(x - 0.16, 3.6, 4.6), 0x8e7b6b, [0, -1, 0]) }
  for (const [h, n] of [[3.72, 1], [3.5, -1]]) panel(k, P(x0, h, 0), P(x1, h, 0), P(x1, h + 0.4, 5), P(x0, h + 0.4, 5), cast, [0, n, 0])
  panel(k, P(x0, 3.9, 5), P(x1, 3.9, 5), P(x1, 4.12, 5), P(x0, 4.12, 5), 0x9c8672, [0, 0, -1]); for (const x of [x0, x1]) panel(k, P(x, 3.5, 0), P(x, 3.72, 0), P(x, 4.12, 5), P(x, 3.9, 5), cast, [x - 841, 0, 0])
  const wall = k.edges.find((e) => e.id === id && faces(e) === 'N' && Math.abs(e.mid[0] - 841) < 1)
  if (wall) k.entrance(wall, along(wall, 841.6, 1206), { name: nameOf('SDH'), wide: 5, high: 2.1, frame: 0x6d5b4d, canopy: 0, lamps: false, sign: { out: 0.2, lift: 2.2, fg: '#5a3a2c', bg: '#dbb58c' } })
}

// ---- Creativity Commons ----
// Four storeys: a grey block arcade, red brick above with square blue windows under green lintels,
// and curved steel balconies over Palm Walk and on the south front.
function creativity(k, rows) {
  const id = 28878239, ring = rows[id][0][1][0], g = top(ring), brick = 0xc07a5a, dark = 0xa35f47, block = 0xb9a596, green = 0x4f9187, pale = 0xcfd9d2, blue = 0x9fb4e0
  const win = { w: 1.35, h: 1.4, sill: 1, in: 0.22, frame: 0x44505a, reveal: 0x8d5a45, tint: blue, bar: 0.05, hood: { h: 0.16, out: 0.08, wider: 0.35, hex: 0x7fb0a4 } }
  const floors = (bay, extra = {}) => [{ h: 3.75, type: 'open', mat: 'brick', hex: brick, bay, win, bands: { at: 'base', h: 0.85, out: 0.03, hex: dark }, ...extra }, { h: 3.6, type: 'open', mat: 'brick', hex: brick, bay, win, ...extra }, { h: 3.6, type: 'open', mat: 'brick', hex: brick, bay, win, bands: { at: 'base', h: 0.7, out: 0.03, hex: dark }, ...extra }, { mat: 'brick', hex: brick }]
  const arch = { h: 5, type: 'arcade', mat: 'block', hex: block, in: 3.4, lintel: 0.9, arch: true, col: { every: 5.8, w: 1.3, d: 1.1, hex: 0xa08f82 }, back: { col: 1.9, lines: [0.65], frame: green, tint: 0x9fb0b4, spandrel: { h: 1, hex: 0xa98a72 } }, soffit: 0x95867a }
  const shape = [[908.7, 1208], [900.6, 1208], [900.5, 1210.6], [889.9, 1210.9], [890, 1208], [881.7, 1208.2], [882.3, 1254], [891.4, 1253.9], [891.4, 1250.4], [900.9, 1250.4], [901.1, 1253.8], [909.2, 1253.8]]
  const w = volume(k, id, shape, g, 0, 17, (e) => (e.l < 5 ? [{ h: 5, mat: 'block', hex: block }, { mat: 'brick', hex: brick }]
    : e.i === 8 || e.i === 2 ? { type: 'curtain', col: 1.6, storey: 4.2, frame: 0x44606a, spandrel: { h: 0.9, hex: 0x7f948f } }
    : e.i === 5 ? [arch, ...floors(3.3, { skip: (i, j, n) => Math.abs(i - (n - 1) / 2) < 1.1 })] : e.i === 11 ? [arch, ...floors(3.3)] : [{ h: 5, mat: 'block', hex: block }, ...floors(3)]), { sunk: true, roof: 0xcdb99f, rim: { h: 2.2, hex: brick, w: 0.35 } })
  for (const e of w) { k.on(e, e.l / 2, g + 19.25 * M, 0, e.l + 0.2, 0.1, 0.4, 0xb98468, 'fbrltu'); if (e.l > 5 && e.i !== 8 && e.i !== 2) k.on(e, e.l / 2, g + 16.9 * M, 0.02, e.l, 0.5, 0.05, dark, 'ftu') }
  volume(k, id, [[887, 1227.2], [905, 1227.2], [905, 1236], [887, 1236]], g, 17, 23.3, () => ({ mat: 'panel', hex: 0xc9b9a6 }), { level: 1, roof: 0xb9b3a8 })
  volume(k, id, [[890, 1229.3], [901.9, 1229.3], [901.9, 1233.5], [890, 1233.5]], g, 23.3, 25, () => ({ mat: 'panel', hex: 0xb9b5ac }), { level: 1 })
  // Balcony whose edge is a shallow arc, wide floors tapering back to the wall at both ends.
  const bow = (e, u, half, depth, y, { rail = true, face = 0.42 } = {}) => {
    const N = 14, at = (t) => [u - half + (2 * half * t) / N, depth * Math.sin((Math.PI * t) / N) ** 0.8]
    for (let i = 0; i < N; i++) {
      const [a, p] = at(i), [b, q] = at(i + 1), V = (s, o, h) => k.P(e, s, h, o)
      k.quad('paint', V(a, p, y - face), V(b, q, y - face), V(b, q, y - 0.08), V(a, p, y - 0.08), pale); k.quad('paint', V(a, p, y - 0.08), V(b, q, y - 0.08), V(b, q, y), V(a, p, y), green)
      panel(k, V(a, 0, y), V(b, 0, y), V(b, q, y), V(a, p, y), 0xb7aa9b, [0, 1, 0]); panel(k, V(a, 0, y - face), V(b, 0, y - face), V(b, q, y - face), V(a, p, y - face), 0xa07a66, [0, -1, 0])
      if (rail && i > 2 && i < N - 3) { for (let s = 0; s < 4; s++) { const f = (s + 0.5) / 4; k.on(e, a + (b - a) * f, y + 0.32, p + (q - p) * f - 0.05, 0.03, 0.64, 0.03, 0xc9c5bd, 'frl') } panel(k, V(a, p - 0.05, y + 0.62), V(b, q - 0.05, y + 0.62), V(b, q - 0.05, y + 0.68), V(a, p - 0.05, y + 0.68), 0xd6d2ca, [e.n[0], 0, e.n[1]]); panel(k, V(a, p, y + 0.68), V(b, q, y + 0.68), V(b, q - 0.08, y + 0.68), V(a, p - 0.08, y + 0.68), 0xd6d2ca, [0, 1, 0]) }
    }
  }
  const W = w[5], c = along(W, 882, 1230.6), S = w[8]
  for (const [h, half] of [[5, 6.4], [8.75, 7.4], [12.35, 6.2]]) {
    k.face(W, c - 2.6, c + 2.6, g + h * M, g + (h + 2.9) * M, 'paint', 0x4d3a33, 0.03); k.pane(W, c - 1.2, g + (h + 1.3) * M, 0.05, 1.8, 2.5 * M, 'lobby')
    bow(W, c, half, 1.7, g + h * M + 0.02)
  }
  bow(W, c, 5, 1.5, g + 16.2 * M, { rail: false })
  // South front: grey block piers, two bowed balconies and a green arched canopy.
  const C = ahead(S, 0.4), m = S.l / 2
  for (const u of [0.9, S.l - 0.9]) bump(k, S, u, 1.5, g - 0.3, g + 15.6 * M, 2.4, 'block', block)
  bow(C, m, 3.9, 2.9, g + 5.2 * M); bow(C, m, 3.9, 2.9, g + 9.2 * M); bow(C, m, 3.9, 2.9, g + 13 * M, { rail: false, face: 0.3 })
  for (let i = 0; i < 12; i++) { // segmental arch over the balconies
    const f = (t) => [m - 3.9 + (7.8 * t) / 12, g + (14 + 2.4 * Math.sin((Math.PI * t) / 12)) * M], [a, p] = f(i), [b, q] = f(i + 1)
    panel(k, k.P(S, a, p, 0), k.P(S, b, q, 0), k.P(S, b, q, 2.9), k.P(S, a, p, 2.9), green, [0, 1, 0]); panel(k, k.P(S, a, p - 0.1, 0), k.P(S, b, q - 0.1, 0), k.P(S, b, q - 0.1, 2.9), k.P(S, a, p - 0.1, 2.9), 0x7fa39b, [0, -1, 0]); panel(k, k.P(S, a, p - 0.4, 2.9), k.P(S, b, q - 0.4, 2.9), k.P(S, b, q + 0.05, 2.9), k.P(S, a, p + 0.05, 2.9), green, [S.n[0], 0, S.n[1]])
  }
  door(k, [id], 'CRTVC', { wide: 5, high: 2.2, frame: green, canopy: 0, sign: { fg: '#ffffff', bg: '#3f7a70', out: 0.2, lift: 0.3 } })
}

// ---- Campus store ---- low brick sheds with a maroon metal skirt roof and a glass-roofed porch.
function campusStore(k, rows) {
  const id = 28878276, ring = rows[id][0][1][0], g = top(ring), brick = 0xb57a5c, maroon = 0x8c4a4a, dark = 0x54504c
  const low = volume(k, id, ring, g, 0, 4.2, (e) => (e.i === 12 ? { type: 'curtain', col: 1.6, lines: [0.68], frame: 0xd9d5cc, spandrel: { h: 0.4, hex: brick } } : e.l > 12 ? { type: 'open', mat: 'brick', hex: brick, storey: 4.2, bay: 8, win: { w: 3, h: 1.6, sill: 1.5, in: 0.25, cols: 3, frame: dark, reveal: 0x8b6250 }, skip: (i) => e.i === 17 && i % 2 } : { mat: 'brick', hex: brick }), { sunk: true, roof: 0xe9e5dc, rim: { h: 0.35, hex: 0xd6ccbe } })
  const core = [[917, 1216.6], [937.4, 1216.6], [937.4, 1249], [928, 1254], [917, 1254]]
  volume(k, id, core, g, 4.2, 6.6, () => ({ mat: 'panel', hex: 0xcdbfae }), { roof: 0xf0eee8, level: 1, rim: { h: 0.3, hex: 0xe2ddd3 } })
  for (const [x0, x1, z0, z1] of [[917, 911.3, 1223.5, 1247], [937.4, 943.4, 1222.4, 1239]]) { panel(k, [x0, g + 6 * M, z0], [x0, g + 6 * M, z1], [x1, g + 4.4 * M, z1], [x1, g + 4.4 * M, z0], maroon, [0, 1, 0]); for (let z = z0; z <= z1; z += 0.9) panel(k, [x0, g + 6 * M + 0.06, z], [x0, g + 6 * M + 0.06, z + 0.07], [x1, g + 4.4 * M + 0.06, z + 0.07], [x1, g + 4.4 * M + 0.06, z], 0x733a3c, [0, 1, 0]); for (const z of [z0, z1]) panel(k, [x0, g + 4.2 * M, z], [x0, g + 6 * M, z], [x1, g + 4.4 * M, z], [x1, g + 4.2 * M, z], maroon, [0, 0, z === z0 ? -1 : 1]) }
  for (const z of [1207.3]) volume(k, id, [[917.8, 1207.6], [921.4, 1207.6], [921.4, 1216.6], [917.8, 1216.6]], g, 0, 7.1, () => ({ mat: 'brick', hex: brick }), { rim: { h: 0.3, hex: 0xd6ccbe }, level: 1 })
  // Steel porch: slatted glass roof on grey posts, maroon wall beside the door.
  const N = low[12], y = g + 4.1 * M
  for (let x = 922.4; x < 935; x += 0.62) k.box(x, y + 0.15, 1205.4, 0.5, 0.05, 7.6, 0xc9d6d8)
  for (const z of [1201.8, 1205.4, 1209]) k.box(928.6, y, z, 13, 0.16, 0.12, 0x8d9295)
  for (const x of [922.6, 928.6, 934.6]) { k.box(x, y - 0.02, 1205.4, 0.12, 0.2, 7.6, 0x8d9295); if (clear(x, 1202, 0.1)) k.post(x, 1202, elevation(x, 1202) - 0.05, y, 0.09, 0x8d9295, 8) }
  k.entrance(N, N.l * 0.45, { name: 'SUN DEVIL CAMPUS STORE', wide: 6, high: 2.1, frame: 0xd9d5cc, canopy: 0, sign: { fg: '#ffd27a', bg: '#7c2338', out: 0.2, lift: 0.18 } })
}

// ---- Bulldog Hall (Physical Education East) ---- brick hall with a pale fascia and an open porch.
function peEast(k, rows) {
  const id = 28878299, g = top(rows[id][0][1][0]), brick = 0xb47c62, cast = 0xcdbfae, dark = 0x4b4643
  const slit = { type: 'open', mat: 'brick', hex: brick, storey: 4.6, bay: 5.4, win: { w: 0.8, h: 3, sill: 0.8, in: 0.3, frame: dark, reveal: 0x8c5d4c, rows: [0.5] } }
  volume(k, id, [[1014.2, 1204.5], [992.5, 1204.6], [992.5, 1210], [987.4, 1210], [987.8, 1254.7], [1014.8, 1254.4]], g, 0, 8.2, (e) => (faces(e) === 'N' && e.l > 8 ? [slit, { mat: 'brick', hex: brick }] : e.l > 8 && faces(e) !== 'W' ? [{ ...slit, bay: 7 }, { mat: 'brick', hex: brick }] : { mat: 'brick', hex: brick }), { sunk: true, roof: 0xf0eee8, rim: { h: 0.9, w: 0.35, out: 0.35, hex: cast } })
  volume(k, id, [[987.4, 1210], [987.4, 1207.5], [986, 1206.6], [968.1, 1206.7], [964.7, 1207.7], [964.7, 1221.4], [987.4, 1221.4]], g, 0, 8.2, (e) => (faces(e) === 'N' && e.l > 8 ? [slit, { mat: 'brick', hex: brick }] : { mat: 'brick', hex: brick }), { sunk: true, roof: 0xf0eee8, rim: { h: 0.9, w: 0.35, out: 0.35, hex: cast } })
  volume(k, id, [[962.8, 1218.4], [964.7, 1218.4], [964.7, 1221.4], [987.4, 1221.4], [987.8, 1254.8], [963, 1254.9]], g, 0, 4.6, (e) => (e.l > 8 ? { ...slit, win: { ...slit.win, w: 1.6, h: 1.4, sill: 1.8, cols: 2, rows: [] } } : { mat: 'brick', hex: brick }), { sunk: true, roof: 0xe9e5dc, rim: { h: 0.6, w: 0.35, out: 0.2, hex: cast } })
  // Porch: brick piers, a deep slab, and a stepped pale crown holding a louvre.
  const x = 989.9, z = 1201, y = elevation(x, z), up = y + 3.7 * M
  for (const i of [-1, 1]) for (const d of [-7.4, -2.5, 2.5, 7.4]) k.box(x + i * 2.5, (y - 0.2 + up) / 2, z + d * 0.8, 0.5, up - y + 0.2, 0.9, 0xa3654f)
  k.box(x, up + 0.17, z, 6.6, 0.5, 14.6, 0xd6c9b8); k.box(x, up + 0.62, z, 6, 0.45, 13.6, cast); for (const i of [-1, 1]) k.box(x + i * 2.8, up + 1.05, z, 0.3, 0.75, 13.6, cast)
  k.box(x, up + 1.15, z, 2.9, 1.1, 13.7, cast); k.box(x, up + 1.12, z - 6.86, 2.3, 0.72, 0.04, 0x8b7f73); for (let i = 0; i < 6; i++) k.box(x, up + 0.84 + i * 0.12, z - 6.9, 2.3, 0.05, 0.08, 0xb5a897)
  k.box(x, (y + up) / 2 - 0.1, z - 5.8, 2.4, up - y + 0.2, 1.4, 0xd3c6b5); for (let i = -4; i <= 4; i++) k.box(x + i * 0.27, (y + up) / 2, z - 6.52, 0.035, up - y, 0.02, 0xb0a292)
  door(k, [id], 'BDH', { wide: 4, high: 2.1, frame: dark, canopy: 0, sign: { fg: '#4b3a30', bg: '#ddd0bf', out: 0.2, lift: 0.25 } })
}

// ---- Armstrong Hall ----
// Two drums with walls that lean and flare at the foot between tall cream ribs, linked by low wings.
function armstrong(k, rows) {
  const id = 28878404, R = rows[id][0][1][0], g = top(R), tan = 0xd9b48c, brick = 0xcf9f74, pink = 0xd3aa92, cream = 0xeadfc8, dark = 0x3c3a39
  const ribbon = (h, sill) => ({ type: 'open', mat: 'render', hex: tan, bay: 5.4, margin: 0.8, storey: 4.2, win: { w: 4.6, h, sill, in: 0.35, cols: 4, frame: dark, reveal: 0xb79674 } })
  const low = [{ h: 3.4, type: 'open', mat: 'brick', hex: brick, storey: 3.4, bay: 5.4, win: { w: 1.1, h: 2.3, sill: 0.5, in: 0.25, frame: dark, reveal: 0xa17d5d } }, { mat: 'render', hex: tan }]
  const tall = (e) => (e.l > 6 ? [{ h: 3.7, mat: 'brick', hex: brick }, ribbon(1.35, 1.9)] : [{ h: 3.7, mat: 'brick', hex: brick }, { mat: 'render', hex: tan }])
  const o = { sunk: true, roof: 0xf0eee8, rim: { h: 0.35, hex: tan } }, P = (i) => R[i]
  volume(k, id, [P(15), P(16), P(17), P(18), [1053.7, 1235], [1056.4, 1229], [1054.3, 1220], P(14)], g, 0, 4.5, (e) => (e.l > 6 ? low : { mat: 'brick', hex: brick }), o)
  volume(k, id, [P(0), P(41), P(40), P(39), [1077.4, 1237.4], [1077, 1228], [1079.9, 1220], P(1)], g, 0, 4.5, (e) => (e.l > 6 ? low : { mat: 'brick', hex: brick }), o)
  volume(k, id, [P(19), P(20), P(21), P(22), [1057.8, 1236], [1049.5, 1235.1]], g, 0, 8.4, tall, o)
  volume(k, id, [P(35), P(36), [1084.5, 1237.3], [1077.6, 1236], P(31), P(32), P(34)], g, 0, 8.4, tall, o)
  // Centre and the glazed links beside the drums.
  const link = { type: 'curtain', col: 1.4, frame: dark, storey: 4.2, spandrel: { h: 1.1, hex: tan } }
  volume(k, id, [[1054.3, 1215], [1080, 1215], [1079, 1226], [1077.2, 1230], [1078, 1247], [1057, 1251], [1056, 1230], [1055, 1222]], g, 0, 8.3, () => link, { ...o, rim: { h: 0.6, hex: tan } })
  k.lathe(1067.3, 1229.4, [[2.4, g + 8.3 * M], [2.4, g + 8.8 * M], [1.6, g + 9.5 * M], [0, g + 9.9 * M]], [0x9aa8ae, 0xb9cbd3, 0xc9d8de], 20)
  for (const [cx, cz, s] of [[1067, 1214.3, -1], [1067, 1246.2, 1]]) {
    const foot = 9.05, head = 8.35, N = 48, y1 = g + 8.6 * M, prof = [[foot + 0.15, g - 0.5], [foot, g + 0.2], [foot - 0.42, g + 2.2 * M], [foot - 0.6, g + 5 * M], [head, y1]]
    for (let i = 0; i < N; i++) { // lean of the wall, in brick-sized aggregate
      const a = (i * 2 * Math.PI) / N, b = ((i + 1) * 2 * Math.PI) / N, V = (t, [r, y]) => [cx + r * Math.sin(t), y, cz + r * Math.cos(t)]
      for (let j = 1; j < prof.length; j++) k.quad('wall aggregate', V(a, prof[j - 1]), V(b, prof[j - 1]), V(b, prof[j]), V(a, prof[j]), pink, [i * 0.63, prof[j - 1][1] / 1.9, (i + 1) * 0.63, prof[j][1] / 1.9])
    }
    k.lathe(cx, cz, [[head, y1], [head + 0.1, y1 + 0.12], [head - 0.3, y1 + 0.14], [6.6, g + 9.7 * M], [3.4, g + 10.5 * M], [0, g + 10.8 * M]], [0xd9c4a8, 0xd9c4a8, 0xf2f0ea, 0xf4f2ec, 0xf4f2ec], 40)
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) * Math.PI) / 8, d = [Math.sin(a), Math.cos(a)], t = [d[1], -d[0]], w = 0.2
      const V = (r, y, q) => [cx + d[0] * r + t[0] * q, y, cz + d[1] * r + t[1] * q], line = [[foot + 0.62, g - 0.4], [foot + 0.1, g + 2.4 * M], [foot - 0.18, g + 5.2 * M], [foot - 0.12, y1 + 0.55]], back = 7.9
      for (let j = 1; j < 4; j++) { const [r, y] = line[j - 1], [q, h] = line[j]; panel(k, V(r, y, -w), V(r, y, w), V(q, h, w), V(q, h, -w), cream, [d[0], 0, d[1]]); for (const z of [-w, w]) panel(k, V(back, y, z), V(r, y, z), V(q, h, z), V(back, h, z), cream, [t[0] * z, 0, t[1] * z]) }
      panel(k, V(back, y1 + 0.55, -w), V(back, y1 + 0.55, w), V(line[3][0], y1 + 0.55, w), V(line[3][0], y1 + 0.55, -w), cream, [0, 1, 0]); panel(k, V(back, y1, -w), V(back, y1, w), V(back, y1 + 0.55, w), V(back, y1 + 0.55, -w), cream, [-d[0], 0, -d[1]])
      for (let j = 0; j < 14; j++) { const y = g + 0.3 + (j * (y1 - g)) / 14, r = y < g + 2.4 * M ? foot + 0.62 - (0.52 * (y - g + 0.4)) / (2.4 * M + 0.4) : foot - 0.1; k.box(cx + d[0] * (r + 0.03) + t[0] * (j % 2 ? 0.05 : -0.05), y, cz + d[1] * (r + 0.03) + t[1] * (j % 2 ? 0.05 : -0.05), 0.13, 0.2, 0.05, 0xb9aa8f, a, 'frltu') }
      const m = (i * Math.PI) / 8, q = [Math.sin(m), Math.cos(m)], l = [q[1], -q[0]], U = (r, y, z) => [cx + q[0] * r + l[0] * z, y, cz + q[1] * r + l[1] * z] // pale joint halfway
      for (let j = 1; j < prof.length; j++) panel(k, U(prof[j - 1][0] + 0.02, prof[j - 1][1], -0.05), U(prof[j - 1][0] + 0.02, prof[j - 1][1], 0.05), U(prof[j][0] + 0.02, prof[j][1], 0.05), U(prof[j][0] + 0.02, prof[j][1], -0.05), 0xe2cfb6, [q[0], 0.1, q[1]])
    }
    // Doors under a boxed window on the outer face of each drum; a dark service door on the north one.
    const e = { a: [cx - 4 * s, cz + (foot - 0.35) * s], t: [s, 0], n: [0, s], l: 8, base: g }, u = 4
    if (s > 0) {
      framed(k, e, u, g + 0.05, 3.4, 2.6, { cols: 4, rows: [0.8], out: 0.75, hex: cream, t: 0.2 }); framed(k, e, u, g + 4.2 * M, 3.4, 2.6, { cols: 2, rows: [], out: 0.75, hex: cream, t: 0.28 })
      for (const o of [-4.9, -3.6]) { const p = k.P(e, u + o * 0.8, 0, -1.2 - Math.abs(o) * 0.1); k.box(p[0], g + 5.2 * M, p[2], 0.32, 1.1, 0.5, dark, -o * 0.09) }
      k.sign(e, u, g + 3.35 * M, 0.5, 3.4, 0.42, nameOf('ARM'), '#5a3a2c', '#e6cfae')
    } else { k.on(e, u, g + 1.7 * M, 0.2, 2, 3.4 * M, 0.5, dark); for (let i = -2; i < 2; i++) k.on(e, u + (i + 0.5) * 1.3, g + 0.75, 1.5, 1.2, 0.7, 0.08, 0xd9bd97, 'fbrltu') }
  }
  door(k, [id], 'ARM', { wide: 4.4, high: 2.2, frame: dark, canopy: tan, sign: { fg: '#5a3a2c', bg: '#e6cfae' } })
}

// ---- Ross-Blakley Hall ----
// Pale slab with a round shoulder and leaning glass slits, a low dome, and a metal shell on the east.
function rossBlakley(k, rows) {
  const id = 28878390, R = rows[id][0][1][0], g = top(R), wall = 0xccb7ab, joint = 0xa89488, glass = 0x9fd0c4, dark = 0x46504f, metal = 0xb9bbb9, ochre = 0xd9b26c
  const slab = [[1032.4, 1259.7], [1042.6, 1259.6], [1042.9, 1263.6], [1043.3, 1295.9], [1032.5, 1295.9]]
  const sq = (n, at) => ({ h: 3.9, type: 'open', mat: 'render', hex: wall, bay: 4.2, win: { w: 0.95, h: 1.1, sill: 1.5, in: 0.6, frame: dark, reveal: 0xb39c90, tint: glass }, skip: (i) => (i * 7 + at) % n === 0 })
  const strip = { h: 3.9, type: 'open', mat: 'render', hex: wall, bay: 12, win: { w: 9.5, h: 1.05, sill: 1.6, in: 0.6, cols: 5, frame: dark, reveal: 0xa58e82, tint: glass } }
  const long = (e) => [{ h: 4.6, type: 'open', mat: 'render', hex: wall, storey: 4.6, bay: 9, win: { w: 3.4, h: 2.6, sill: 0.4, in: 0.7, cols: 3, frame: dark, reveal: 0xa58e82, tint: glass } }, sq(3, 0), strip, sq(4, 1), { mat: 'render', hex: wall }]
  const S = volume(k, id, slab, g, 0, 19.4, (e) => (e.l > 20 ? long(e) : { mat: 'render', hex: wall }), { sunk: true, roof: 0xe9e5dc })
  for (const e of S) {
    if (e.l < 6) continue
    if (e.l > 20) { k.face(e, 0, e.l, e.y1, g + 21.8 * M, 'render', wall); k.on(e, e.l / 2, g + 21.8 * M, -0.12, e.l, 0.1, 0.3, joint, 'fbtu'); for (const h of [4.7, 12.4, 19.3]) k.on(e, e.l / 2, g + h * M, 0.01, e.l, 0.03, 0.02, joint, 'f'); continue }
    // End walls: a straight part beside the slit, and a part whose top is a round shoulder.
    const out = [e.n[0], 0, e.n[1]], north = e.n[1] < 0, flip = (u) => (north ? u : e.l - u), y = g + 19.4 * M, V = (u, h) => k.P(e, flip(u), h, 0)
    const B = (u, h, w) => k.P(e, flip(u), g + h * M, w)
    // u is counted from the outer (east) end, so the two ends mirror each other.
    const cu = 3.9, r = 2.35, hc = 19.6
    const crown = (u) => (u < 1.2 ? 14.5 : u < cu - r ? 17.6 : u < cu + r ? Math.max(19.4, hc + (Math.sqrt(Math.max(0, r * r - (u - cu) ** 2)) / M) * 0.62) : 19.4)
    for (let i = 0; i < 40; i++) { const a = (i * e.l) / 40, b = ((i + 1) * e.l) / 40, high = b > e.l * 0.7; panel(k, V(a, y), V(b, y), V(b, high ? g + 21.8 * M : g + Math.max(19.4, crown(b)) * M), V(a, high ? g + 21.8 * M : g + Math.max(19.4, crown(a)) * M), wall, out, 'wall render', [a / 2.5, 0, b / 2.5, 0.6]) }
    for (const [w0, w1, tint, w] of [[0.62, 0.72, 0x5b6664, 0.03]]) panel(k, B(e.l * w0 + 0.75, 1.2, w), B(e.l * w1 + 0.35, 1.2, w), B(e.l * w1, 21.4, w), B(e.l * w0, 21.4, w), tint, out)
    for (let j = 0; j < 9; j++) { const h0 = 1.6 + j * 2.2, h1 = h0 + 2, f = (h) => 0.75 * (1 - (h - 1.2) / 20.2), g2 = (h) => 0.35 * (1 - (h - 1.2) / 20.2); panel(k, B(e.l * 0.62 + f(h0) + 0.08, h0, 0.05), B(e.l * 0.72 + g2(h0) - 0.08, h0, 0.05), B(e.l * 0.72 + g2(h1) - 0.08, h1, 0.05), B(e.l * 0.62 + f(h1) + 0.08, h1, 0.05), j % 3 ? 0x8fc4d8 : 0xc4e2e6, out, 'glass') }
    for (const h of [6.4, 12.6]) k.on(e, e.l / 2, g + h * M, 0.01, e.l, 0.03, 0.02, joint, 'f')
    if (north) {
      // Leaning glass porch, a square window and a letterbox beside it.
      panel(k, B(0.6, 0, 0.04), B(6, 0, 0.04), B(4.9, 4.4, 0.04), B(0.9, 4.7, 0.04), 0x4b4340, out)
      for (let i = 0; i < 4; i++) panel(k, B(1.1 + i * 1.08, 0.2, 0.07), B(2.1 + i * 1.08, 0.2, 0.07), B(1.95 + i * 0.88, 3.7, 0.07), B(1.2 + i * 0.88, 3.7, 0.07), 0xffffff, out, 'glass')
      framed(k, e, flip(1.5), g + 6.8 * M, 2.4, 2.3, { cols: 1, rows: [], out: 0.06, hex: 0xa58e82, tint: glass }); framed(k, e, flip(4.4), g + 6.9 * M, 4, 0.6, { cols: 2, rows: [], out: 0.06, hex: 0xa58e82, tint: glass })
    } else { k.on(e, flip(1), g + 14.6 * M, 0.02, 1, 3.6 * M, 0.05, 0x8d7a70, 'f'); k.on(e, flip(1.7), g + 18 * M, 0.02, 2.4, 3 * M, 0.05, 0xdcc3ae, 'f') }
  }
  // Library block between slab and shell, with leaning glass on the north court.
  const mid = [[1043.3, 1264], [1046.5, 1265.4], [1050.6, 1267], [1054.6, 1268.2], [1060.5, 1269.5], [1060.5, 1274.6], [1063, 1276.4], [1062.8, 1287.5], [1061.4, 1294.2], [1059.1, 1296.5], [1056.3, 1299], [1045.4, 1298.9], [1045.6, 1295.9], [1043.3, 1295.9]]
  const lean = { h: 6.4, type: 'curtain', col: 2, lines: [0.33, 0.72], frame: 0xb9c4c0, tint: glass }
  const M1 = volume(k, id, mid, g, 0, 9.1, (e) => (e.i < 4 ? [lean, { mat: 'render', hex: wall }] : e.i === 5 || e.i === 4 ? { mat: 'render', hex: ochre } : [{ h: 5, mat: 'render', hex: wall }, { type: 'curtain', col: 1.6, frame: dark, tint: glass, h: 1.6 }, { mat: 'render', hex: wall }]), { sunk: true, roof: 0xe9e5dc, rim: { h: 0.4, hex: wall } })
  for (const e of M1) if (e.i < 4) { // canted fascia and struts over the glass
    const V = (u, h, w) => k.P(e, u, g + h * M, w); panel(k, V(-0.1, 6.4, 1.5), V(e.l + 0.1, 6.4, 1.5), V(e.l + 0.1, 9.5, 0.3), V(-0.1, 9.5, 0.3), wall, [e.n[0], 0, e.n[1]]); panel(k, V(-0.1, 6.4, 0), V(e.l + 0.1, 6.4, 0), V(e.l + 0.1, 6.4, 1.5), V(-0.1, 6.4, 1.5), 0x9b897e, [0, -1, 0])
    for (const u of [0.1, e.l - 0.1]) { const a = V(u, 0, 0.2), b = V(u, 6.4, 1.3), d = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2]; k.brick([a[0] + d[0], a[1] + d[1], a[2] + d[2]], [e.t[0] * 0.09, 0, e.t[1] * 0.09], d, [e.n[0] * 0.12, 0, e.n[1] * 0.12], 0xcdd3d0, 'fbrl') }
  }
  k.lathe(1054, 1288, [[8.4, g + 9.1 * M], [8.4, g + 11.4 * M], [8.8, g + 11.5 * M], [8.8, g + 11.9 * M], [7.2, g + 13 * M], [4.4, g + 13.8 * M], [0, g + 14.2 * M]], [wall, 0x9b897e, metal, metal, metal, metal], 40)
  // Metal shell: rises from the ground along McAllister Avenue and folds up to a ridge.
  const footing = [[1071.1, 1301.4], [1073.7, 1296], [1075.3, 1291], [1076.8, 1284.8], [1077.4, 1278.2], [1077, 1268.9]], ridge = [[1062.6, 1296.6], [1064.6, 1292], [1066.6, 1287], [1068.6, 1281.6], [1070.6, 1276], [1073.6, 1270.6]], peak = [8.4, 10, 11.2, 11.7, 11.6, 11.2], n = 7
  const X = (i, t) => { const s = 1 - (1 - t) ** 2.1, p = footing[i], q = ridge[i]; return [p[0] + (q[0] - p[0]) * t, g - 0.4 + (peak[i] * M + 0.4) * s, p[1] + (q[1] - p[1]) * t] }
  for (let i = 0; i < 5; i++) for (let j = 0; j < n; j++) panel(k, X(i, j / n), X(i + 1, j / n), X(i + 1, (j + 1) / n), X(i, (j + 1) / n), (i + j) % 2 ? metal : 0xb2b4b2, [1, 0.6, 0.3], 'wall panel', [i * 2, j / 2, i * 2 + 2, (j + 1) / 2])
  const west = [[1061.3, 1296.3], [1061.8, 1291.8], [1062.6, 1287], [1063, 1280], [1063, 1272.7], [1070, 1272.6]], flat = 8.4
  for (let i = 0; i < 5; i++) { const p = west[i], q = west[i + 1]; panel(k, X(i, 1), X(i + 1, 1), [q[0], g + flat * M, q[1]], [p[0], g + flat * M, p[1]], 0xe6e2d9, [-0.3, 1, 0]) }
  // Gable walls closing the shell at both ends, with a tall leaning window in the north one.
  for (const [i, inner, out] of [[0, [1061.3, 1296.3], [-0.45, 0, 0.89]], [5, [1063, 1272.7], [0.2, 0, -1]]]) {
    for (let j = 0; j < n; j++) { const a = X(i, j / n), b = X(i, (j + 1) / n), d = 0; panel(k, [a[0], g - 0.4, a[2] + d], [b[0], g - 0.4, b[2] + d], [b[0], b[1], b[2] + d], [a[0], a[1], a[2] + d], wall, out) }
    const r = ridge[i]; panel(k, [r[0], g - 0.4, r[1]], [inner[0], g - 0.4, inner[1]], [inner[0], g + flat * M, inner[1]], [r[0], g + peak[i] * M, r[1]], wall, out)
  }
  const N = { a: [1074, 1270.3], t: [-0.98, 0.21], n: [-0.21, -0.98], l: 10 }; for (let i = 0; i < 4; i++) panel(k, k.P(N, 2 + i * 1.3, g + 0.6, 0.35), k.P(N, 3.2 + i * 1.3, g + 0.6, 0.35), k.P(N, 3 + i * 1.2, g + (5.4 + i * 0.5) * M, 0.35), k.P(N, 1.9 + i * 1.2, g + (5.4 + i * 0.5) * M, 0.35), 0xffffff, [N.n[0], 0, N.n[1]], 'glass')
  volume(k, id, [[1061.3, 1296.3], [1061.8, 1291.8], [1063, 1287], [1063, 1272.7], [1062.4, 1272.7], [1062, 1287], [1060.8, 1292], [1060.4, 1296]], g, 0, 8.4, () => ({ mat: 'render', hex: wall }), { sunk: true, roof: 0xe6e2d9, level: 1 })
  door(k, [id], 'RBHL', { wide: 4.4, high: 2.3, frame: dark, canopy: 0xb9bbb9, deep: 1.6, sign: { fg: '#5a3a2c', bg: '#e2cfc2' } })
}

// { ids, name, match: 'matched' | 'approximate', refs: [photo pages], build(k, rows) }
export const buildings = [
  { ids: [552634953], name: 'Sun Devil Fitness Complex addition', match: 'matched', refs: ['https://www.sasaki.com/projects/arizona-state-university-sun-devil-fitness-complex/', 'https://www.architectmagazine.com/project-gallery/arizona-state-university-sun-devil-fitness-complex', 'https://commons.wikimedia.org/wiki/Category:Sun_Devil_Fitness_Complex'], build: fitnessEast },
  { ids: [30407778], name: 'Sun Devil Fitness Complex', match: 'approximate', refs: ['https://commons.wikimedia.org/wiki/Category:Sun_Devil_Fitness_Complex'], build: fitnessWest },
  { ids: [28821988], name: 'Business Administration', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Business_Administration_building_(Arizona_State_University)'], build: carey },
  { ids: [28821973], name: 'Business Administration C Wing', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Business_Administration_C_Wing', 'https://commons.wikimedia.org/wiki/Category:McCord_Hall'], build: careyC },
  { ids: [339043001], name: 'McCord Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:McCord_Hall'], build: mccord },
  { ids: [28878211], name: 'Sun Devil Hall', match: 'approximate', refs: ['https://commons.wikimedia.org/wiki/Category:Sun_Devil_Hall', 'https://tours.asu.edu/tempe/sun-devil-hall'], build: peWest },
  { ids: [28878239], name: 'Creativity Commons', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Creativity_Commons_(Arizona_State_University)'], build: creativity },
  { ids: [28878276], name: 'Campus Store', match: 'approximate', refs: ['https://tours.asu.edu/tempe/sun-devil-campus-stores'], build: campusStore },
  { ids: [28878299], name: 'Bulldog Hall', match: 'approximate', refs: ['https://tours.asu.edu/tempe/bulldog-hall'], build: peEast },
  { ids: [28878404], name: 'Armstrong Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Armstrong_Hall_(Arizona_State_University)', 'https://tours.asu.edu/tempe/armstrong-hall'], build: armstrong },
  { ids: [28878390], name: 'Ross-Blakley Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Ross-Blakley_Hall', 'https://tours.asu.edu/tempe/ross-blakley-hall'], build: rossBlakley },
]
