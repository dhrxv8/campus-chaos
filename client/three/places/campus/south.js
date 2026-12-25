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

// { ids, name, match: 'matched' | 'approximate', refs: [photo pages], build(k, rows) }
export const buildings = [
  { ids: [552634953], name: 'Sun Devil Fitness Complex addition', match: 'matched', refs: ['https://www.sasaki.com/projects/arizona-state-university-sun-devil-fitness-complex/', 'https://www.architectmagazine.com/project-gallery/arizona-state-university-sun-devil-fitness-complex', 'https://commons.wikimedia.org/wiki/Category:Sun_Devil_Fitness_Complex'], build: fitnessEast },
  { ids: [30407778], name: 'Sun Devil Fitness Complex', match: 'approximate', refs: ['https://commons.wikimedia.org/wiki/Category:Sun_Devil_Fitness_Complex'], build: fitnessWest },
  { ids: [28821988], name: 'Business Administration', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Business_Administration_building_(Arizona_State_University)'], build: carey },
  { ids: [28821973], name: 'Business Administration C Wing', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Business_Administration_C_Wing', 'https://commons.wikimedia.org/wiki/Category:McCord_Hall'], build: careyC },
  { ids: [339043001], name: 'McCord Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:McCord_Hall'], build: mccord },
]
