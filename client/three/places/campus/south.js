// Fitness complex, Physical Education, W. P. Carey, Cady and Orange Mall south side, Farmer, Payne, Matthews, the old core.
import { elevation } from '../../../geo/navigation.js'
import { services } from '../../../geo/landmark-plans.js'
import { planters } from '../../../geo/plazas.js'
import { find, nameOf, place, clear } from '../halls-kit.js'
import * as T from 'three'
import { Campus, M, faces, sheet, wallMats } from './kit.js'
import { builtGround, line } from './ground.js'
import { letters } from './letters.js'

// ---- helpers shared by this file ----
// One storey stack on its own outline, for buildings whose survey tiers hide the real volumes.
// Heights are metres above `base` (world units). side(e) gives zones from the bottom up, as in tower().
export function volume(k, id, ring, base, from, to, side, { roof = 0xd9d3c8, soffit, rim, deck, storey = 3.9, sunk = false, level = 0, plinth = 0x9d9184 } = {}) {
  const y0 = base + from * M, y1 = base + to * M, edges = k.sides([ring])
  for (const e of edges) {
    const list = [side(e) || []].flat()
    let y = y0
    const fixed = list.reduce((s, z) => s + (z.h ? z.h * M : 0), 0)
    for (const z of list) { const top = z === list.at(-1) ? y1 : y + (z.h ? z.h * M : Math.max(0, y1 - y0 - fixed)); if (z.type !== 'none') k.zone(e, y, top, { storey, ...z }); y = top }
    if (sunk) k.face(e, 0, e.l, Math.min(...ring.map((p) => elevation(...p)), ...dips(k, e)) - 0.4, y0, 'paint', plinth)
    const r = typeof rim === 'function' ? rim(e) : rim
    if (r) k.on(e, e.l / 2, y1 + r.h * M / 2, ((r.out ?? 0.05) - (r.w ?? 0.3) / 2) * M, e.l + (r.out ?? 0.05) * 2 * M, r.h * M, (r.w ?? 0.3) * M, r.hex, 'fbtu')
    k.edges.push(Object.assign(e, { id, y0, y1, base, level: level || from, floor: storey * M, bays: Math.max(1, Math.round(e.l / 1.79)) })); e.bw = e.l / e.bays
  }
  k.cap([ring], deck ? k.well(edges, y1, { hex: roof, ...deck }) : y1, roof) // deck: roof lies below the wall tops
  if (soffit !== undefined) under(k, ring, y0, soffit)
  return edges
}
// Ground just outside a side, sampled along it.
const dips = (k, e) => Array.from({ length: Math.ceil(e.l) + 1 }, (_, i) => { const p = k.P(e, Math.min(e.l, i), 0, 0.2); return elevation(p[0], p[2]) })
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
export function pierce(k, e, y0, y1, mat, hex, cols, o = {}, w = 0) {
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
export const along = (e, x, z) => (x - e.a[0]) * e.t[0] + (z - e.a[1]) * e.t[1]
const top = (ring) => Math.max(...ring.map((p) => elevation(...p)))

// ---- Sun Devil Fitness Complex ----
// 2013 addition by Studio Ma and Sasaki: a tall terracotta gym box over an open ground floor, a lower
// wing beside the pool with a deep roof over its south end, and a dark metal link on the north walk.
function fitnessEast(k, rows) {
  const id = 552634953, ring = rows[id][0][1][0], g = top(ring)
  const clay = 0x6a5b4e, peach = 0x76665a, cream = 0xc2a47c, grey = 0x716a67, dark = 0x37322f
  const lined = (every = 0.55) => ({ h: 0.035, out: 0.025, hex: 0x9a604d, every })
  // Gym box. Lines of shadow across the cladding, no windows except the two set in below.
  const box = [[947.5, 1369.6], [988.1, 1369.4], [988.3, 1373.1], [988.5, 1386.5], [986, 1396.5], [980.6, 1396.7], [947.5, 1396.7]]
  const sides = volume(k, id, box, g, 4.7, 16.3, (e) => ({ mat: 'panel', hex: clay, louvres: { every: 0.24, h: 0.09, out: 0.07, gap: 0, hex: 0x453b34 } }), { roof: 0xe9e6df, soffit: 0xd9c49c, level: 1 })
  const peak = { 0: [0.3, 1.5], 1: [1.5, 1.2], 2: [1.2, 0.3], 3: [0.3, 0.9], 4: [0.9, 0.3], 5: [0.3, 0.3], 6: [0.3, 0.3] }
  for (const e of sides) { const [a, b] = peak[e.i], flip = Math.hypot(e.a[0] - box[e.i][0], e.a[1] - box[e.i][1]) > 0.1; crest(k, e, e.y1, flip ? b : a, flip ? a : b, clay) }
  const N = sides[0], E = sides[3], S = sides[4]
  // Standing at the wall, u runs left to right, so the east corner of the north face is at u = 0.
  framed(k, N, 8.2 * M, g + 6 * M, 8.2, 8, { out: 0.9, cols: 6 })
  // Street photos: the box is wrapped in dark bronze slats, with one large tan panel set in on McAllister.
  const tanPanel = (e, u, y, w, h) => { k.face(e, u - (w * M) / 2, u + (w * M) / 2, y, y + h * M, 'panel', 0xc2a47c, 0.09); for (const s of [-1, 1]) { k.on(e, u + (s * w * M) / 2, y + (h * M) / 2, 0.08, 0.09, h * M, 0.16, 0x3b322c); k.on(e, u, y + ((1 + s) * h * M) / 2, 0.08, w * M, 0.09, 0.16, 0x3b322c, 'ftu') } }
  tanPanel(E, E.l * 0.55, g + 6.4 * M, 8.4, 7)
  tanPanel(N, N.l * 0.68, g + 6.2 * M, 9, 6.6)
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
  const slim = { every: 0.24, h: 0.09, out: 0.07, gap: 0, hex: 0x453b34 }
  const lid = volume(k, id, roofRing, g, 7.7, 10.4, () => ({ mat: 'panel', hex: peach, louvres: slim }), { roof: 0xeceae4, soffit: cream, level: 1 })
  const rise = { 0: [0.2, 0.2], 1: [0.2, 0.2], 2: [0.2, 1.3], 3: [1.3, 0.4], 4: [0.4, 0.3], 5: [0.3, 0.2], 6: [0.2, 0.2] }
  for (const e of lid) if (e.i && rise[e.i]) { const [a, b] = rise[e.i], p = roofRing[e.i], flip = Math.hypot(e.a[0] - p[0], e.a[1] - p[1]) > 0.1; crest(k, e, e.y1, flip ? b : a, flip ? a : b, peach) }
  const glass = { type: 'curtain', col: 1.5, frame: dark, spandrel: { h: 0.7, hex: 0xbdb7ac } }
  const walls = volume(k, id, body, g, 0, 7.7, (e) => ({ 1: { mat: 'panel', hex: peach, louvres: slim }, 2: { mat: 'panel', hex: peach, louvres: slim }, 3: glass, 4: { mat: 'panel', hex: cream }, 5: glass }[e.i] || { mat: 'panel', hex: peach, louvres: slim }), { sunk: true, plinth: 0xbdb7ac })
  { const e = walls.filter((e) => e.i === 1 || e.i === 2).sort((a, b) => b.l - a.l)[0]; if (e && e.l > 6) tanPanel(e, e.l * 0.5, g + 1.6 * M, 6.5, 5) }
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
  const id = 28821988, g = top(rows[id][0][1][0]), cast = 0xdcd5c7, blue = 0x2d4886, brick = 0xc39a68, teal = 0xa5d3c8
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
  const id = 28821973, g = top(rows[id][0][1][0]), brick = 0xb8895f, cast = 0xd8d2c6, white = 0xe3e4e2, dark = 0x35312f
  const N = [809.2, 1304.9], W = [793.9, 1320.1], S = [811, 1337.4], E = [827.8, 1320.1], ring = [N, E, S, W]
  // Side 0 looks to McCord Hall, 1 to the street corner, 2 to the south-west walk, 3 to the plaza.
  const stepped = (n) => ({ type: 'open', mat: 'brick', hex: brick, h: 3.75, bay: 10, margin: 1.2, win: [{ at: -0.33, w: 2.6, h: 1.4, sill: 1.55, in: 0.35, cols: 2, frame: dark, reveal: cast, sillHex: cast }, { at: 0.17, w: 5.4, h: 0.75, sill: 2.2, in: 0.35, cols: 5, frame: dark, reveal: cast, sillHex: cast }], skip: (i) => i < n })
  const thin = (n) => ({ ...stepped(n), h: 5.4, win: [{ at: 0.05, w: 7.6, h: 0.8, sill: 3, in: 0.35, cols: 6, frame: dark, reveal: cast, sillHex: cast }] })
  const base = { h: 4.7, type: 'arcade', mat: 'brick', hex: brick, in: 5, lintel: 0.25, soffit: 0x9a9088, col: { every: 9.5, w: 1.5, d: 2.2, hex: 0xa87b55 }, back: { col: 1.9, lines: [0.6], frame: dark, tint: 0x9aa4a4 } }
  const walls = volume(k, id, ring, g, 0, 27, (e) => {
    const lower = e.i === 3 ? { ...stepped(0), h: 5.4, win: stepped(0).win.map((w) => ({ ...w, sill: w.sill + 1 })) } : thin(0)
    return [e.i === 0 ? { h: 4.7, mat: 'brick', hex: brick } : e.i === 3 ? { ...base, in: 8 } : base, lower, e.i === 2 ? { h: 3.75, mat: 'brick', hex: brick } : e.i === 3 ? stepped(0) : { ...thin(0), h: 3.75, win: [{ ...thin(0).win[0], sill: 2.2 }] }, stepped(0), stepped(0), stepped(0), { mat: 'brick', hex: brick }]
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
  // White cafe tables in the covered plaza under the west side, and tan planters in the court.
  {
    const e = walls[3]
    for (let u = 3.4; u < e.l - 6.4; u += 2.7) for (const d of [-1.1, -3]) {
      const [x, , z] = k.P(e, u + (d < -2 ? 0.9 : 0), 0, d)
      k.post(x, z, g, g + 0.46, 0.03, white, 6); k.post(x, z, g + 0.46, g + 0.49, 0.32, white, 14)
      for (const [i, j] of [[0.5, 0], [-0.5, 0.1], [0, -0.5]]) { k.box(x + i, g + 0.26, z + j, 0.24, 0.03, 0.24, white); k.box(x + i * 1.25, g + 0.42, z + j * 1.25, i ? 0.03 : 0.24, 0.3, i ? 0.24 : 0.03, white); k.post(x + i, z + j, g, g + 0.26, 0.02, 0x9a9a9a, 5) }
    }
    for (const [x0, z0, x1, z1] of planters) {
      const y = elevation((x0 + x1) / 2, (z0 + z1) / 2), h = 0.42, w = 0.16, tan = 0xd3c19c
      for (const [x, z, a, b] of [[(x0 + x1) / 2, z0, x1 - x0 + w, w], [(x0 + x1) / 2, z1, x1 - x0 + w, w], [x0, (z0 + z1) / 2, w, z1 - z0], [x1, (z0 + z1) / 2, w, z1 - z0]]) k.box(x, y + h / 2 - 0.1, z, a, h + 0.2, b, tan)
      k.box((x0 + x1) / 2, y + 0.1, (z0 + z1) / 2, x1 - x0 - w, 0.44, z1 - z0 - w, 0x7a624a)
    }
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
    const y0 = g + from * M, H0 = to - from, n = Math.max(1, Math.floor(e.l / M / 1.2)), b = e.l / M / n, cols = []
    for (let i = 0; i < n; i++) {
      const r = chance(e.a[0] + e.a[1] * 1.7 + i, seed), q = chance(e.a[1] + i * 3.1, seed + 2), u = (i + 0.5) * b
      // Tall dark slots of 4 to 9 m, now and then with a small square one near the ground (photo, March 2017).
      if (r < 0.52) { const tall = 4 + q * 5, v = []; let y = 0.8 + ((q * 7) % 1) * 3
        if (((q * 13) % 1) < 0.35) { v.push([0.7, 1.9]); y = 3.4 + ((q * 7) % 1) * 2 }
        for (; y + 1.6 < H0; y += tall + 1.4 + r * 3) v.push([y, Math.min(H0 - 0.5, y + tall)]); cols.push({ u, w: 0.56, v })
        // The pale metal lining of each slot only shows from along the wall.
        for (const [c, d] of v) k.on(e, (u + 0.32) * M, y0 + ((c + d) / 2) * M, 0.05, 0.035, (d - c) * M, 0.1, i % 4 ? 0x5a5350 : 0xb9b4ad, 'frltu') }
      else if (r > 0.66) for (const o of [-0.45, -0.15, 0.15, 0.45]) { const y = q * H0 * 0.45, h = H0 * (0.35 + q * 0.2); k.on(e, (u + o) * M, y0 + (y + h / 2) * M, 0.03, 0.09, h * M, 0.09, 0x9a5a42, 'frltu') }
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
  under(k, [...east], g + 7.45 * M, 0x5f5f62)
  const court = [[857.6, 1291], [861.5, 1296], [861.2, 1303.5], [858.6, 1312], [854.6, 1319], [848.5, 1326.2], [845.2, 1329], [846.6, 1333.6], [849.1, 1335.2], [854.1, 1331.4], [857.7, 1327.9], [861, 1323.7], [863.8, 1319.2], [865.5, 1315], [867.1, 1310.8], [868.3, 1305.4], [868.7, 1300.7], [868.3, 1295.5], [866.1, 1284.8]]
  volume(k, id, court, g, 0, 7.45, (e) => (e.i < 5 ? [{ h: 3.6, type: 'curtain', col: 1.7, lines: [0.7], frame: dark, tint: 0x6d757a }, { type: 'curtain', col: 1.7, frame: dark, tint: 0x747577, spandrel: { h: 0.5, hex: 0x8d8781 } }] : e.i === 6 || e.i === 5 || e.i === 7 ? { mat: 'brick', hex: brick } : none), { sunk: true })
  // Balcony round the court at the first floor.
  for (const e of k.edges.filter((q) => q.id === id && q.i < 5 && q.y1 < g + 8 * M)) { k.on(e, e.l / 2, g + 4.1 * M, 1.15, e.l + 1.7, 1.25 * M, 2.3, 0x8b8682, 'fbrltu') }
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
  if (wall) k.entrance(wall, along(wall, 841.6, 1206), { name: nameOf('SDH'), wide: 5, high: 2.1, frame: 0x6d5b4d, canopy: 0, lamps: false, sign: { out: 0.2, lift: 0.3, w: 2.6, fg: '#5a3a2c', bg: '#dbb58c' } })
}

// ---- Creativity Commons ----
// Four storeys: a grey block arcade, red brick above with square blue windows under green lintels,
// and curved steel balconies over Palm Walk and on the south front.
function creativity(k, rows) {
  const id = 28878239, ring = rows[id][0][1][0], g = top(ring), brick = 0xb27a66, dark = 0x9a6352, block = 0xa89e94, green = 0x4f9187, pale = 0xcfd9d2, blue = 0x9fb4e0
  const win = { w: 1.35, h: 1.4, sill: 1, in: 0.22, frame: 0x44505a, reveal: 0x8d5a45, tint: blue, bar: 0.05, hood: { h: 0.16, out: 0.08, wider: 0.35, hex: 0x7fb0a4 } }
  const floors = (bay, extra = {}) => [{ h: 3.75, type: 'open', mat: 'brick', hex: brick, bay, win, bands: { at: 'base', h: 0.85, out: 0.03, hex: dark }, ...extra }, { h: 3.6, type: 'open', mat: 'brick', hex: brick, bay, win, ...extra }, { h: 3.6, type: 'open', mat: 'brick', hex: brick, bay, win, bands: { at: 'base', h: 0.7, out: 0.03, hex: dark }, ...extra }, { mat: 'brick', hex: brick }]
  const arch = { h: 5, type: 'arcade', mat: 'block', hex: block, in: 3.4, lintel: 0.9, arch: true, col: { every: 5.8, w: 1.3, d: 1.1, hex: 0xa08f82 }, back: { col: 1.9, lines: [0.65], frame: green, tint: 0x9fb0b4, spandrel: { h: 1, hex: 0xa98a72 } }, soffit: 0x95867a }
  const shape = [[908.7, 1208], [900.6, 1208], [900.5, 1210.6], [889.9, 1210.9], [890, 1208], [881.7, 1208.2], [882.3, 1254], [891.4, 1253.9], [891.4, 1250.4], [900.9, 1250.4], [901.1, 1253.8], [909.2, 1253.8]]
  const w = volume(k, id, shape, g, 0, 17, (e) => (e.l < 5 ? [{ h: 5, mat: 'block', hex: block }, { mat: 'brick', hex: brick }]
    : e.i === 8 || e.i === 2 ? { type: 'curtain', col: 1.6, storey: 4.2, frame: 0x44606a, spandrel: { h: 0.9, hex: 0x7f948f } }
    : e.i === 5 ? [arch, ...floors(3.3, { skip: (i, j, n) => Math.abs(i - (n - 1) / 2) < 1.1 })] : e.i === 11 ? [arch, ...floors(3.3)] : [{ h: 5, mat: 'block', hex: block }, ...floors(3)]), { sunk: true, roof: 0xcdb99f, rim: { h: 2.2, hex: brick, w: 0.35 } })
  for (const e of w) { k.on(e, e.l / 2, g + 19.25 * M, 0, e.l + 0.2, 0.1, 0.4, 0xb98468, 'fbrltu'); if (e.l > 5 && e.i !== 8 && e.i !== 2) k.on(e, e.l / 2, g + 16.9 * M, 0.02, e.l, 0.5, 0.05, dark, 'ftu') }
  k.cap([shape], g + 19 * M, 0xcdb99f)
  volume(k, id, [[882.6, 1224.6], [907.6, 1224.6], [907.6, 1237], [882.6, 1237]], g, 17, 23.1, () => ({ mat: 'panel', hex: 0xc9b9a6 }), { level: 1, roof: 0xb9b3a8 })
  volume(k, id, [[888, 1228], [901.9, 1228], [901.9, 1234], [888, 1234]], g, 23.1, 24.9, () => ({ mat: 'panel', hex: 0xb9b5ac }), { level: 1 })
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
  // North front on Orange Street: a grey block portal in a dark glass recess, four glass floors between
  // its piers, a bowed balcony on top and a shallow arch over that (street photo, April 2025).
  const N = w[2], n = N.l / 2, F = ahead(N, 1.7)
  for (const s of [-1, 1]) bump(k, N, n + s * 2.75, 0.85, g - 0.3, g + 15.2 * M, 2.72, 'block', block)
  for (const h of [4.6, 7.9, 11.1]) k.on(N, n, g + h * M, 0.75, 4.7, 1 * M, 1.5, 0xb3a79b, 'fbtu')
  k.on(N, n, g + 14.1 * M, 0.8, 6.4, 1.3 * M, 1.66, block, 'frltu')
  for (const [a, b] of [[0.3, 4.1], [5.1, 7.4], [8.4, 10.6], [11.6, 13.4]]) k.zone({ ...N, a: k.P(N, n - 2.35, 0, 0).filter((_, i) => i !== 1), l: 4.7 }, g + a * M, g + b * M, { type: 'curtain', col: 1.5, storey: 99, lines: [0.5], frame: 0x3c4a54, tint: 0x7fa3cf }, 0.9)
  bow(ahead(N, 1.6), n, 3.5, 1.1, g + 15.2 * M, { face: 0.5 })
  for (let i = 0; i < 12; i++) {
    const f = (t) => [n - 3 + (6 * t) / 12, g + (17.5 + 1.1 * Math.sin((Math.PI * t) / 12)) * M], [a, p] = f(i), [b, q] = f(i + 1)
    panel(k, k.P(N, a, p, 0), k.P(N, b, q, 0), k.P(N, b, q, 2), k.P(N, a, p, 2), 0xb9b4aa, [0, 1, 0]); panel(k, k.P(N, a, p - 0.14, 0), k.P(N, b, q - 0.14, 0), k.P(N, b, q - 0.14, 2), k.P(N, a, p - 0.14, 2), 0x8e8a82, [0, -1, 0]); panel(k, k.P(N, a, p - 0.42, 2), k.P(N, b, q - 0.42, 2), k.P(N, b, q + 0.05, 2), k.P(N, a, p + 0.05, 2), 0xb3a79b, [N.n[0], 0, N.n[1]])
  }
  for (const s of [-1, 1]) k.on(N, n + s * 2.6, g + 16.6 * M, 1.6, 0.35, 2.6 * M, 0.35, 0xb3a79b, 'frl')
  door(k, [id], 'CRTVC', { wide: 5, high: 2.2, frame: green, canopy: 0, sign: { fg: '#ffffff', bg: '#3f7a70', out: 0.2, lift: 0.3 } })
}

// ---- Campus store ---- low brick sheds with a maroon metal skirt roof and a glass-roofed porch.
function campusStore(k, rows) {
  const id = 28878276, ring = rows[id][0][1][0], g = top(ring), brick = 0xb57a5c, maroon = 0x8c4a4a, dark = 0x54504c
  const low = volume(k, id, ring, g, 0, 4.2, (e) => (e.i === 12 ? { type: 'curtain', col: 1.6, lines: [0.68], frame: 0xd9d5cc, spandrel: { h: 0.4, hex: brick } } : e.l > 12 ? { type: 'open', mat: 'brick', hex: brick, storey: 4.2, bay: 8, win: { w: 3, h: 1.6, sill: 1.5, in: 0.25, cols: 3, frame: dark, reveal: 0x8b6250 }, skip: (i) => e.i === 17 && i % 2 } : { mat: 'brick', hex: brick }), { sunk: true, roof: 0xe9e5dc, rim: { h: 0.35, hex: 0xd6ccbe } })
  const core = [[917, 1216.6], [937.4, 1216.6], [937.4, 1244.6], [917, 1244.6]]
  // Heights from the laser survey: low sides, taller brick ends, the hall in the middle.
  for (const r of [[[911.5, 1244.7], [940.6, 1244.7], [940.6, 1252.2], [928.3, 1254.9], [928.3, 1260.4], [911.6, 1260.5]], [[914.6, 1210], [936.8, 1210], [936.8, 1216.5], [914.6, 1216.5]]]) volume(k, id, r, g, 4.2, 5.1, () => ({ mat: 'brick', hex: brick }), { roof: 0xe9e5dc, level: 1, rim: { h: 0.3, hex: 0xd6ccbe } })
  volume(k, id, core, g, 4.2, 6.1, () => ({ mat: 'panel', hex: 0xcdbfae }), { roof: 0xf0eee8, level: 1, rim: { h: 0.3, hex: 0xe2ddd3 } })
  for (const [x0, x1, z0, z1] of [[917, 911.3, 1223.5, 1247], [937.4, 943.4, 1222.4, 1239]]) { panel(k, [x0, g + 5.6 * M, z0], [x0, g + 5.6 * M, z1], [x1, g + 4.4 * M, z1], [x1, g + 4.4 * M, z0], maroon, [0, 1, 0]); for (let z = z0; z <= z1; z += 0.9) panel(k, [x0, g + 5.6 * M + 0.06, z], [x0, g + 5.6 * M + 0.06, z + 0.07], [x1, g + 4.4 * M + 0.06, z + 0.07], [x1, g + 4.4 * M + 0.06, z], 0x733a3c, [0, 1, 0]); for (const z of [z0, z1]) panel(k, [x0, g + 4.2 * M, z], [x0, g + 5.6 * M, z], [x1, g + 4.4 * M, z], [x1, g + 4.2 * M, z], maroon, [0, 0, z === z0 ? -1 : 1]) }
  for (const z of [1207.3]) volume(k, id, [[917.8, 1207.6], [921.4, 1207.6], [921.4, 1216.6], [917.8, 1216.6]], g, 0, 7.1, () => ({ mat: 'brick', hex: brick }), { rim: { h: 0.3, hex: 0xd6ccbe }, level: 1 })
  // Steel porch: slatted glass roof on grey posts, maroon wall beside the door.
  const N = low[12], y = g + 4.1 * M
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) k.box(921.7 + i * 1.65, y + 0.15, 1203.2 + j * 1.86, 1.45, 0.05, 1.7, 0xeeebe4)
  for (const z of [1202.3, 1205.9, 1209.4]) k.box(925.8, y, z, 10, 0.16, 0.12, 0x8d9295)
  for (const x of [921, 925.8, 930.6]) { k.box(x, y - 0.02, 1205.4, 0.12, 0.2, 7.6, 0x8d9295); if (clear(x, 1202.4, 0.1)) k.post(x, 1202.4, elevation(x, 1202.4) - 0.05, y, 0.09, 0x8d9295, 8) }
  k.entrance(N, N.l * 0.45, { name: 'SUN DEVIL CAMPUS STORE', wide: 6, high: 2.1, frame: 0xd9d5cc, canopy: 0, sign: { fg: '#e9e2d2', bg: '#5e2230', out: 0.2, lift: 0.18 } })
}

// ---- Bulldog Hall (Physical Education East) ---- brick hall with a pale fascia and an open porch.
function peEast(k, rows) {
  const id = 28878299, g = top(rows[id][0][1][0]), brick = 0xb0866c, hall = 0xcb9271, cast = 0xcdbfae, dark = 0x4b4643
  const slit = { type: 'open', mat: 'brick', hex: brick, storey: 4.6, bay: 5.4, win: { w: 0.8, h: 3, sill: 0.8, in: 0.3, frame: dark, reveal: 0x8c5d4c, rows: [0.5] } }
  // North range: slit windows under a pale slab edge. The hall behind it is blank brick (street photos).
  volume(k, id, [[1014.2, 1204.5], [992.5, 1204.6], [992.5, 1210], [987.4, 1210], [987.5, 1217.5], [1014.4, 1217.5]], g, 0, 8.2, (e) => (faces(e) === 'N' && e.l > 8 ? [slit, { mat: 'brick', hex: brick }] : { mat: 'brick', hex: brick }), { sunk: true, roof: 0xf0eee8, deck: { h: 0.93 }, rim: { h: 0.9, w: 0.35, out: 0.35, hex: cast } })
  volume(k, id, [[987.5, 1217.5], [1014.4, 1217.5], [1014.8, 1254.4], [987.8, 1254.7]], g, 0, 8.4, () => ({ mat: 'brick', hex: hall }), { sunk: true, roof: 0xf0eee8, rim: { h: 0.35, w: 0.35, out: 0.05, hex: 0xb5694b } })
  volume(k, id, [[987.4, 1210], [987.4, 1207.5], [986, 1206.6], [968.1, 1206.7], [964.7, 1207.7], [964.7, 1221.4], [987.4, 1221.4]], g, 0, 8.2, (e) => (faces(e) === 'N' && e.l > 8 ? [slit, { mat: 'brick', hex: brick }] : { mat: 'brick', hex: brick }), { sunk: true, roof: 0xf0eee8, deck: { h: 0.93 }, rim: { h: 0.9, w: 0.35, out: 0.35, hex: cast } })
  // Low south-west range: an open walk on square brick piers below a flat pale roof edge.
  volume(k, id, [[962.8, 1218.4], [964.7, 1218.4], [964.7, 1221.4], [987.4, 1221.4], [987.8, 1254.8], [963, 1254.9]], g, 0, 4.2, (e) => (e.l > 8 && 'SW'.includes(faces(e)) ? [{ h: 3.6, type: 'arcade', mat: 'brick', hex: hall, in: 2.6, lintel: 0.2, col: { every: 4.6, w: 0.8, hex: hall }, soffit: 0xd9cdbb, back: { col: 2.3, lines: [0.72], frame: dark, tint: 0x6b7478 } }, { mat: 'render', hex: cast }] : { mat: 'brick', hex: hall }), { sunk: true, roof: 0xe9e5dc, rim: { h: 0.45, w: 0.35, out: 0.3, hex: cast } })
  volume(k, id, [[966.5, 1221.4], [987.6, 1221.4], [987.7, 1252.4], [966.5, 1252.4]], g, 4.2, 4.52, () => ({ mat: 'brick', hex: hall }), { roof: 0xf0eee8, rim: { h: 0.35, w: 0.3, out: 0.05, hex: 0xb5694b } })
  // Car park side: two pale doors. South side: two vents, and a white stair with rust rails up to a landing.
  for (const z of [1228.6, 1231]) { k.box(1014.62, g + 1.1 * M, z, 0.12, 2.2 * M, 0.72, 0xd6d3cb); k.box(1014.6, g + 2.26 * M, z, 0.14, 0.08, 0.86, dark) }
  k.box(1003, g + 5.6 * M, 1254.62, 0.8, 0.3, 0.12, dark); k.box(1002.4, g + 1.7 * M, 1254.62, 0.5, 0.45, 0.12, 0x8d857c)
  const deck = g + 3.1 * M, z = 1255.6, rust = 0x9a5a48
  k.box(986.3, deck, z, 4.6, 0.26, 1.6, 0xeeeae2); for (const x of [984.4, 988]) k.box(x, (g + deck) / 2 - 0.1, z + 0.45, 0.6, deck - g, 0.6, hall)
  for (let i = 0; i < 16; i++) k.box(988.75 + i * 0.29, deck - (i + 0.5) * (deck - g) / 16, z, 0.32, 0.17, 1.3, i % 2 ? 0xe9e4da : 0xdfd9ce)
  k.box(987.3, deck + 1.05 * M, 1254.75, 0.8, 2.1 * M, 0.1, 0xd6d3cb)
  for (const s of [-0.66, 0.66]) {
    const e = { a: [988.6, z + s], t: [1, 0], n: [0, 1], l: 4.7 }
    for (const h of [0.4, 0.75]) k.bar(e, 0, deck + h, 4.65, g + h, 0, 0.05, 0.05, rust)
    for (let u = 0; u < 4.7; u += 0.93) k.on(e, u, deck - (u / 4.65) * (deck - g) + 0.36, 0, 0.05, 0.76, 0.05, rust, 'fbrl')
  }
  for (const h of [0.3, 0.68]) { k.box(986.3, deck + h, z + 0.75, 4.6, 0.05, 0.05, rust); k.box(984.05, deck + h, z, 0.05, 0.05, 1.5, rust) }
  for (let x = 984.1; x < 988.7; x += 0.9) k.box(x, deck + 0.35, z + 0.75, 0.05, 0.7, 0.05, rust)
  {
  // Porch: brick piers, a deep slab, and a stepped pale crown holding a louvre.
  const x = 989.9, z = 1201, y = elevation(x, z), up = y + 3.7 * M
  for (const i of [-1, 1]) for (const d of [-7.4, -2.5, 2.5, 7.4]) k.box(x + i * 2.5, (y - 0.2 + up) / 2, z + d * 0.8, 0.5, up - y + 0.2, 0.9, 0xa3654f)
  k.box(x, up + 0.17, z, 6.6, 0.5, 14.6, 0xd6c9b8); k.box(x, up + 0.62, z, 6, 0.45, 13.6, cast); for (const i of [-1, 1]) k.box(x + i * 2.8, up + 1.05, z, 0.3, 0.75, 13.6, cast)
  k.box(x, up + 1.15, z, 2.9, 1.1, 13.7, cast); k.box(x, up + 1.12, z - 6.86, 2.3, 0.72, 0.04, 0x8b7f73); for (let i = 0; i < 6; i++) k.box(x, up + 0.84 + i * 0.12, z - 6.9, 2.3, 0.05, 0.08, 0xb5a897)
  k.box(x, (y + up) / 2 - 0.1, z - 5.8, 2.4, up - y + 0.2, 1.4, 0xd3c6b5); for (let i = -4; i <= 4; i++) k.box(x + i * 0.27, (y + up) / 2, z - 6.52, 0.035, up - y, 0.02, 0xb0a292)
  }
  door(k, [id], 'BDH', { wide: 4, high: 2.1, frame: dark, canopy: 0, sign: { fg: '#4b3a30', bg: '#ddd0bf', out: 0.2, lift: 0.25 } })
}

// ---- Armstrong Hall ----
// Two drums with walls that lean and flare at the foot between tall cream ribs, linked by low wings.
function armstrong(k, rows) {
  const id = 28878404, R = rows[id][0][1][0], g = top(R), tan = 0xc3a48c, brick = 0xa88f7e, pink = 0x9f8b7e, cream = 0xd8cdbc, dark = 0x3c3a39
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
      for (let j = 1; j < prof.length; j++) panel(k, U(prof[j - 1][0] + 0.02, prof[j - 1][1], -0.05), U(prof[j - 1][0] + 0.02, prof[j - 1][1], 0.05), U(prof[j][0] + 0.02, prof[j][1], 0.05), U(prof[j][0] + 0.02, prof[j][1], -0.05), 0xc9bcab, [q[0], 0.1, q[1]])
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
  k.cap([slab], g + 21.75 * M, 0xe9e5dc) // the roof is level with the walls in the laser survey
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

// ---- helpers for the older core ----
// Slab round a building at roof level, standing out over the walls.
const eave = (k, ring, y, out, h, hex) => { for (const e of k.sides([ring])) if (e.l > 0.3) k.on(e, e.l / 2, y + h * M / 2, out * M / 2 - 0.02, e.l + 2 * out * M, h * M, out * M + 0.04, hex, 'frltu') }
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
// Brick triangle of a gable on top of side e.
function pediment(k, e, y, rise, mat, hex, w = 0) {
  const m = e.l / 2, h = rise * M, P = (u, v) => k.P(e, u, y + v, w), s = 1.22
  k.quad('wall ' + mat, P(0, 0), P(m, 0), P(m, h), P(0, 0.01), hex, [0, 0, m / s, h / s]); k.quad('wall ' + mat, P(m, 0), P(e.l, 0), P(e.l, 0.01), P(m, h), hex, [0, 0, m / s, h / s])
}
// Pitched roof over a level rectangle, ridge along 'x' or 'z'.
function pitched(k, x0, z0, x1, z1, y, rise, over, hex, axis, trim = 0xe9e2d2) {
  const o = over * M, h = rise * M, along = axis === 'z', half = (along ? x1 - x0 : z1 - z0) / 2, drop = (h * o) / half, [a, b] = along ? [z0 - o, z1 + o] : [x0 - o, x1 + o], c = along ? (x0 + x1) / 2 : (z0 + z1) / 2
  const V = (r, s, v) => (along ? [c + s, y + v, r] : [r, y + v, c + s])
  for (const s of [-1, 1]) {
    const out = along ? [s, 1, 0] : [0, 1, s], low = s * (half + o)
    panel(k, V(a, low, -drop + 0.1), V(b, low, -drop + 0.1), V(b, 0, h + 0.1), V(a, 0, h + 0.1), hex, out)
    panel(k, V(a, low, -drop), V(b, low, -drop), V(b, 0, h), V(a, 0, h), trim, out.map((v) => -v))
    panel(k, V(a, low, -drop - 0.06), V(b, low, -drop - 0.06), V(b, low, -drop + 0.1), V(a, low, -drop + 0.1), trim, along ? [s, 0, 0] : [0, 0, s])
    for (const r of [a, b]) panel(k, V(r, low, -drop - 0.1), V(r, 0, h - 0.12), V(r, 0, h + 0.1), V(r, low, -drop + 0.1), trim, along ? [0, 0, r - c] : [r === a ? -1 : 1, 0, 0])
  }
}
const sash = (w, h, sill, o = {}) => ({ w, h, sill, in: 0.14, cols: 2, rows: [0.5], frame: 0xf1ebde, bar: 0.1, reveal: 0xe6dac4, sillHex: 0xe2d5be, ...o })
// Round column with base and capital.
function column(k, x, z, y0, y1, r, hex) {
  k.lathe(x, z, [[r * 1.35, y0], [r * 1.35, y0 + 0.12], [r * 1.05, y0 + 0.2], [r * 1.02, y0 + (y1 - y0) * 0.35], [r * 0.86, y1 - 0.24], [r * 1.1, y1 - 0.2], [r * 1.1, y1 - 0.14]], hex, 12)
  k.box(x, y1 - 0.07, z, r * 2.7, 0.14, r * 2.5, hex)
}
function rail(k, e, u0, u1, y, w, h, hex, every = 0.32) {
  for (const t of [0.12, 1]) k.on(e, (u0 + u1) / 2, y + h * M * t, w, u1 - u0, 0.035, 0.035, hex, 'fbt')
  const n = Math.max(1, Math.round((u1 - u0) / every)); for (let i = 0; i <= n; i++) k.on(e, u0 + ((u1 - u0) * i) / n, y + h * M / 2, w, 0.025, h * M, 0.025, hex, 'fb')
}
// Rounded corners where the legs of a concrete frame meet its beam. u is the inner face of the leg.
function haunch(k, e, u, s, y, r, w, hex) {
  const P = (a) => k.P(e, u + s * r * (1 - Math.cos(a)), y - r * (1 - Math.sin(a)), w), corner = k.P(e, u, y, w)
  for (let i = 0; i < 4; i++) { const a = P((i * Math.PI) / 8), b = P(((i + 1) * Math.PI) / 8); panel(k, a, b, corner, corner.map((v, j) => v + (j === 1 ? 0.002 : 0)), hex, [e.n[0], 0, e.n[1]]) }
}
// Covered walk: concrete frames with rounded corners under a flat roof.
function walk(k, x0, z0, x1, z1, axis, high, hex, open) {
  const y0 = Math.max(elevation(x0, z0), elevation(x1, z1)), y = y0 + high * M, long = axis === 'z' ? z1 - z0 : x1 - x0, n = Math.max(1, Math.round(long / 4.4))
  const e = axis === 'z' ? { a: [x0, z1], t: [1, 0], n: [0, 1], l: x1 - x0 } : { a: [x0, z0], t: [0, 1], n: [-1, 0], l: z1 - z0 }
  for (let i = 0; i <= n; i++) {
    const w = -(long - 0.5) * (i / n), t = 0.26
    for (const u of [t / 2, e.l - t / 2]) { const p = k.P(e, u, 0, w - 0.25); k.on(e, u, (elevation(p[0], p[2]) - 0.2 + y) / 2, w - 0.25, t, y - elevation(p[0], p[2]) + 0.2, 0.5, hex, 'fbrl') }
    k.on(e, e.l / 2, y - 0.16, w - 0.25, e.l, 0.32, 0.5, hex, 'fbu')
    for (const [q, back] of [[w, 0], [w - 0.5, 1]]) { const f = back ? { ...e, n: [-e.n[0], -e.n[1]] } : e, v = back ? -q : q; haunch(k, f, t, 1, y - 0.32, 0.8, v + 0.004, hex); haunch(k, f, e.l - t, -1, y - 0.32, 0.8, v + 0.004, hex) }
  }
  for (let r = 0; r < (open || 0); r += 0.62) k.on(e, e.l / 2, y + 0.06, -(long - r), e.l + 0.3, 0.12, 0.34, 0xe9e4d8)
  k.on(e, e.l / 2, y + 0.08, -(long - (open || 0)) / 2 + 0.15, e.l + 0.5, 0.22, long - (open || 0) + 0.3, hex, 'fbrltu')
}

// ---- Social Sciences: two brick storeys over a ground floor behind pierced concrete screens ----
// Roofs, screen walls and the two paths from the laser survey of 2020-21, windows from Street View of March 2017 (north
// side), entrances and the screen pattern from ASU's photo of the west side and a Commons photo of the north-east corner.
let pierced = false
function socialSciences(k, rows) {
  if (!pierced) {
    pierced = true
    // Blocks of 0.33 by 0.41 m with one diagonal each: four of them make an eight-pointed star. The gaps are open.
    sheet('breeze', 0.66, (c) => {
      c.clearRect(0, 0, 512, 512); c.lineCap = 'butt'
      for (const [w, tone] of [[62, '#b9b0a2'], [44, '#f4f1ea']]) {
        c.strokeStyle = tone; c.lineWidth = w; c.beginPath()
        for (const v of [0, 256, 512]) { c.moveTo(v, 0); c.lineTo(v, 512); c.moveTo(0, v); c.lineTo(512, v) }
        c.moveTo(0, 0); c.lineTo(512, 512); c.moveTo(512, 0); c.lineTo(0, 512); c.stroke()
      }
    }, { alphaTest: 0.5, side: T.DoubleSide })
  }
  Object.assign(k.m, wallMats())
  const id = 56415, R = rows[id][0][1][0], H = (h) => h * M, brick = 0xcb7f52, conc = 0xc9bda9, screen = 0xd9ceba, base = 0xb99f87, white = 0xeeebe4, dark = 0x33353a, foot = 4.35, roof = 12
  const lace = (e, u0, u1, y0, y1, w) => { const s = 0.66 * M; k.quad('wall breeze', k.P(e, u0, y0, w), k.P(e, u1, y0, w), k.P(e, u1, y1, w), k.P(e, u0, y1, w), screen, [0, 0, Math.round((u1 - u0) / s * 2) / 2, Math.round((y1 - y0) / (0.82 * M) * 2) / 2]) }
  const S = volume(k, id, R, 0, foot, roof, () => ({ type: 'none' }), { roof: 0xf0ede6, soffit: 0x8d8475, rim: { h: 0.27, w: 0.45, out: 0.12, hex: white } })
  for (const e of S) {
    const ew = faces(e) === 'E' || faces(e) === 'W', c = e.l / 2, pairs = (ew ? [-2, -1, 1, 2] : [-2, -1, 0, 1, 2]).map((n) => c + n * 5.4), low = H(1), y0 = H(foot), y1 = H(roof), in0 = -0.16
    // Ground floor, set back a little: concrete panels beside the entrances, a band of dark windows on the other sides.
    const open = ew ? [[0, c - 1.68], [c + 1.68, e.l]] : [[0, e.l]]
    for (const [u0, u1] of open) {
      if (ew) { k.face(e, u0, u1, low, y0, 'concrete', conc, in0); const n = Math.round((u1 - u0) / 0.9); for (let i = 1; i < n; i++) k.on(e, u0 + ((u1 - u0) * i) / n, (low + y0) / 2, in0, 0.025, y0 - low, 0.012, 0x7d7365, 'f') } else {
        k.face(e, u0, u1, low, H(2.6), 'concrete', conc, in0); const n = Math.round((u1 - u0) / 1.1)
        for (let i = 0; i < n; i++) { k.glazed(e, u0 + ((u1 - u0) * i) / n, u0 + ((u1 - u0) * (i + 1)) / n, H(2.6), y0, in0 - 0.05, 0x66727a, i); k.on(e, u0 + ((u1 - u0) * i) / n, (H(2.6) + y0) / 2, in0, 0.05, y0 - H(2.6), 0.08, white, 'frl') }
      }
    }
    // Brick with narrow window strips in pairs: glass in the storeys, dark plates between them, a concrete blade in the middle.
    const strip = { frame: 0xe9e7e2, bar: 0.05, in: 0.22, reveal: 0xe3ddd2, tint: 0xa9bfd0, rows: [0.1446, 0.439, 0.577, 0.875] }
    pierce(k, e, y0, y1, 'brick', brick, [...pairs.flatMap((u) => [-1, 1].map((s) => ({ u: u / M + s * 0.7, w: 1.04, v: [[0.11, 7.65]] }))), ...(ew ? [{ u: c / M, w: 2.64, v: [[0.55, 7.5]], o: { rows: [], in: 0.5, tint: 0x3a3a3c, frame: 0x2c2b2a, reveal: 0x9a8f80 } }] : [])], strip, 0.02)
    k.on(e, c, y0 + 0.02, 0.03, e.l, 0.06, 0.06, 0xa69a88, 'fu')
    for (const p of pairs) {
      for (const s of [-1, 1]) for (const [a, b] of [[4.46, 5.55], [7.77, 8.81], [11.06, 12]]) k.on(e, p + s * 0.7 * M, H((a + b) / 2), -0.1, 1.04 * M - 0.06, H(b - a) - 0.06, 0.02, dark, 'f')
      k.on(e, p, (H(ew ? 1.6 : foot) + H(12.3)) / 2, 0.08, 0.35 * M, H(12.3) - H(ew ? 1.6 : foot), 0.24, 0xd8d2c6, 'frlt')
    }
    if (!ew) continue
    lace(e, c - 1.32 * M, c + 1.32 * M, H(4.9), H(11.87), -0.03); lace(e, c - 1.32 * M, c + 1.32 * M, H(4.9), H(11.87), -0.16)
    k.on(e, c, H(4.77), 0.04, 2.7 * M, H(0.26), 0.14, conc, 'ft')
    // Entrance: a flat canopy, and a deep dark lobby with glass doors behind it.
    const cy = 4.62, wide = 1.68, deep = 1.5, floor = faces(e) === 'W' ? 1.35 : 1.52, back = { ...e, a: [e.a[0] + e.t[0] * (c - wide) - e.n[0] * deep, e.a[1] + e.t[1] * (c - wide) - e.n[1] * deep], l: wide * 2 }
    k.on(e, c, H(cy - 0.1), 0.7, 3.9, H(0.2), 1.6, 0xb7ab99, 'frlt'); k.on(e, c, H(cy - 0.21), 0.7, 3.84, 0.02, 1.54, 0xf1eee6, 'u')
    for (const s of [-1, 1]) k.on(e, c + s * (wide + 0.13), (H(floor - 0.3) + H(cy - 0.2)) / 2, 0.05, 0.26, H(cy - 0.2) - H(floor - 0.3), 0.3, 0xbcb1a0, 'frl')
    k.quad('paint', k.P(e, c - wide, H(floor) + 0.01, 0), k.P(e, c + wide, H(floor) + 0.01, 0), k.P(e, c + wide, H(floor) + 0.01, -deep), k.P(e, c - wide, H(floor) + 0.01, -deep), 0xa89d8d, [0, 0, 1, 1], 0.8)
    k.quad('paint', k.P(e, c - wide, H(4.2), -deep), k.P(e, c + wide, H(4.2), -deep), k.P(e, c + wide, H(4.2), 0), k.P(e, c - wide, H(4.2), 0), 0xf1eee6, [0, 0, 1, 1], 0.8)
    k.on(e, c, H(4.3), 0, wide * 2, H(0.24), 0.04, 0xc7bcab, 'f')
    for (const s of [-1, 1]) { const u = c + s * wide, p = [k.P(e, u, H(floor), 0), k.P(e, u, H(floor), -deep), k.P(e, u, H(4.2), -deep), k.P(e, u, H(4.2), 0)]; k.quad('paint', ...(s < 0 ? p : [p[1], p[0], p[3], p[2]]), 0x8f8778, [0, 0, 1, 1], 0.8) }
    for (let i = 0; i < 6; i++) { k.glazed(back, (i * back.l) / 6, ((i + 1) * back.l) / 6, H(floor), H(4.2), 0, 0x59636a, i); k.on(back, (i * back.l) / 6, H((floor + 4.2) / 2), 0.02, 0.05, H(4.2 - floor), 0.06, 0x2c2d2f, 'frl') }
    k.on(back, back.l / 2, H(floor + 2.2), 0.02, back.l, 0.07, 0.06, 0x2c2d2f, 'ftu'); for (const u of [0.44, 0.56]) k.on(back, back.l * u, H(floor + 1.05), 0.05, 0.025, 0.5, 0.04, 0xd8d5cf, 'frl')
    for (const [u, w] of [[-0.9, 0.35], [0.9, 0.35], [-0.9, 1.05], [0.9, 1.05]]) k.on(e, c + u, H(cy - 0.23), w, 0.16, 0.02, 0.16, 0xffe9bd, 'u')
    if (faces(e) === 'E') k.sign(e, c, H(cy + 0.02) + 0.13, 1.42, 3.2, 0.24, nameOf('SS'), '#5a3a2c', '#d8cbb4')
  }
  // Terrace all round, inside the screens: low walls and planters of exposed aggregate, pierced blocks on top, square posts.
  builtGround(k, 'Social Sciences', { wall: base, mat: 'aggregate', low: base, tread: 0xb6a591, edge: undefined, rails: false, rim: 9 })
  const post = (x, z) => k.box(x, H((1.87 + 3.9) / 2), z, 0.27, H(3.9 - 1.87), 0.27, 0xcfc4b1, 0, 'fbrlt')
  const fence = (x0, z0, x1, z1) => { const e = line([x0, z0], [x1, z1]); for (const w of [-0.075, 0.075]) lace(e, 0.13, e.l - 0.13, H(1.87), H(3.87), w); k.on(e, e.l / 2, H(3.875), 0, e.l - 0.26, 0.02, 0.15, screen, 't'); post(x0, z0); post(x1, z1) }
  const [w, n, x, z] = [755.18, 1066.68, 791.92, 1104.82]
  fence(w, n, x, n); fence(w, z, x, z); for (const [a, inward] of [[w, 1], [x, -1]]) for (const [z0, z1, q] of [[n, inward > 0 ? 1079.62 : 1080.02, 1], [inward > 0 ? 1091.88 : 1091.58, z, 0]]) { fence(a, z0, a, z1); fence(a, q ? z1 : z0, a + inward, q ? z1 : z0) }
  // White plant rooms round the roof of the inner court.
  volume(k, id, [[762.5, 1074.4], [784.5, 1074.4], [784.5, 1081.6], [786, 1081.6], [786, 1091.2], [784.5, 1091.2], [784.5, 1096.6], [762.5, 1096.6]], 0, roof, 15.4, () => ({ mat: 'panel', hex: white }), { roof: 0xf2f0ea, level: 1, rim: { h: 0.15, w: 0.25, hex: white } })
  k.box(774.3, H(15.55), 1086, 10.6, H(0.3), 10.4, 0xe9ecea, 0, 'fbrlt'); k.post(774.3, 1086, H(15.6), H(16.1), 0.45, 0xb9b9b4, 12)
}

// ---- Farmer Education Building ----
// Pale concrete screens in three staggered rows over a brick base, under a wide flat roof.
function farmer(k, rows) {
  const id = 56412, R = rows[id][0][1][0], g = top(R), brick = 0xd4a586, fin = 0xcfc5b3, warm = 0xc79c7e, stone = 0xd2c3a8
  const S = volume(k, id, R, g, 0, 15, (e) => [{ h: 3.9, mat: 'brick', hex: brick }, { mat: 'block', hex: 0xab8f73 }], { sunk: true, roof: 0xe4dfd4 })
  const y0 = g + 3.9 * M, h = 3.7 * M
  k.edges.filter((e) => e.id === id).forEach((e) => {
    const n = Math.max(2, Math.round((e.l * 1.6) / 10.6)), b = e.l / n
    const at = place('ED'), du = faces(e) === 'S' && at ? along(e, at.x, at.y) : -99
    k.on(e, e.l / 2, y0, 0.12, e.l + 0.4, 0.2, 0.26, warm)
    for (let i = 0; i <= n; i++) { const u = Math.min(e.l - 0.17, Math.max(0.17, i * b)), low = Math.abs(u - du) < 2 ? 3.9 : 0; k.on(e, u, g + (7.5 + low / 2) * M, 0.2, 0.36, (15 - low) * M, 0.44, warm, 'frlu') }
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) {
      const q = 4, c = (b - 0.4) / q, off = j % 2 ? c * 0.36 : 0
      for (let s = 0; s < q; s++) for (let r = 0; r < 3; r++) { const u = i * b + 0.2 + s * c + off + (r + 0.5) * c * 0.21; if (u < (i + 1) * b - 0.3) k.on(e, u, y0 + (j + 0.5) * h + 0.02, r % 2 ? 0.17 : 0.12, c * 0.205, h - 0.14, r % 2 ? 0.34 : 0.24, r % 2 ? fin : 0xc4b9a6, 'frltu') }
    }
    for (const j of [1, 2]) k.on(e, e.l / 2, y0 + j * h, 0.04, e.l, 0.12, 0.1, 0xa58c73, 'ftu')
    // Long low windows between brick piers of the base.
    for (let i = 0; i < n; i++) if (i % 2 && Math.abs((i + 0.5) * b - du) > 4.4) framed(k, e, (i + 0.5) * b, g + 0.9 * M, 4.6, 2.2, { cols: 4, rows: [], out: 0.08 })
  })
  eave(k, R, g + 15 * M, 1.5, 0.7, stone)
  k.cap([R], g + 15.7 * M, 0xe4dfd4); for (const e of k.sides([R])) k.face(e, 0, e.l, g + 15 * M, g + 15.7 * M, 'paint', stone)
  k.box(613.2, g + 16.2 * M, 1216, 11.8, 0.5, 11.8, 0xf4f3ee, 0, 'fbrlt') // white cover over the court
  walk(k, 614.4, 1168.6, 617.8, 1201.6, 'z', 4.6, stone, 19)
  door(k, [id], 'ED', { wide: 5, high: 2.1, canopy: stone, deep: 2, sign: { fg: '#5a3a2c', bg: '#e4d6bd' } })
}

// ---- Payne Hall ----
// Tower of folded concrete fins on rounded frames filled with brick, with a low wing to the west.
function payne(k, rows) {
  const id = 28822195, g = top(rows[id][0][1][0]) + 0.38, brick = 0xd3a07d, stone = 0xd6cbb7, dark = 0x34383c, T = rect(615.2, 1149.6, 640.5, 1168), L = rect(585.5, 1149.9, 615.2, 1168)
  const base = (e) => ({ type: 'arcade', mat: 'paint', hex: stone, in: 1.5, lintel: 0.9, col: { every: 6.7, w: 0.8, hex: stone }, back: { type: 'solid', mat: 'brick', hex: brick }, soffit: 0xc9bca6 })
  const low = volume(k, id, L, g, 0, 4.6, (e) => (faces(e) === 'E' ? { type: 'none' } : base(e)), { sunk: true, roof: 0xd9cdb9, rim: { h: 0.4, out: 0.1, hex: stone } })
  const foot = volume(k, id, T, g, 0, 5, (e) => (faces(e) === 'W' ? { type: 'none' } : base(e)), { sunk: true })
  for (const e of [...low, ...foot]) if (!(low.includes(e) ? faces(e) === 'E' : faces(e) === 'W')) {
    const n = Math.max(1, Math.round(e.l / (6.7 * M))), y = e.y1 - 0.9 * M
    for (let i = 0; i <= n; i++) { const u = Math.min(e.l - 0.25, Math.max(0.25, (i * e.l) / n)); if (i < n) haunch(k, e, u + 0.25, 1, y, 0.75, 0.004, stone); if (i) haunch(k, e, u - 0.25, -1, y, 0.75, 0.004, stone) }
    for (let i = 0; i < n; i++) if (i % 3 === 1) framed(k, ahead(e, -1.5 * M), ((i + 0.5) * e.l) / n, g + 0.06, 3, 2.7, { cols: 4, rows: [0.75], out: 0.1 })
  }
  // Fins run from the frames to above the roof; slots of glass and dark lattice lie between them.
  const up = volume(k, id, T, g, 5, 19.4, (e) => ({ type: 'open', mat: 'paint', hex: 0xc3b7a3, bay: 1.55, margin: 0, rows: 4, win: { w: 0.62, h: 2.7, sill: 0.35, in: 0.04, bar: 0.05, frame: dark, reveal: 0x9f927e, rows: [0.5] }, skip: (i, j) => chance(i + Math.round(e.a[0]), j) < 0.36, fins: [{ every: 1.55, w: 0.24, out: 0.6, from: -0.1, over: 0.35, hex: stone }, { every: 1.55, w: 0.52, out: 0.36, from: -0.1, over: 0.35, hex: 0xcbbfaa }] }), { soffit: 0xb7aa94, level: 1, roof: 0xe1d8c8, deck: { h: 2.05, w: 0.5, hex: stone } })
  for (const e of up) {
    const n = Math.max(1, Math.round(e.l / (1.55 * M))), b = e.l / n, h = (14.4 * M) / 4
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) if (chance(i + Math.round(e.a[0]), j) < 0.36) k.face(e, (i + 0.5) * b - 0.2, (i + 0.5) * b + 0.2, e.y0 + j * h + 0.22, e.y0 + j * h + 1.9, 'splitblock', 0x7e6b57, 0.012)
    k.on(e, e.l / 2, e.y0 + 0.02, 0.2, e.l + 0.6, 0.2, 0.44, stone)
  }
  // Roof: plant room, flat solar racks over it and a tilted array down to the south edge.
  volume(k, id, rect(618.4, 1154.5, 636, 1162.5), g, 17.3, 22.7, () => ({ mat: 'panel', hex: 0xb9b0a2 }), { level: 1, roof: 0xd8d0c2 }); volume(k, id, rect(636, 1154, 640, 1158.4), g, 17.3, 19.7, () => ({ mat: 'panel', hex: 0xb9b0a2 }), { level: 1, roof: 0xd8d0c2 })
  const q = (x, y, z) => [x, g + y * M, z], solar = (a, b, y0, y1) => { const c = [q(620.3, y0, a), q(635.6, y0, a), q(635.6, y1, b), q(620.3, y1, b)]; panel(k, ...c, 0x3a4656, [0, 1, 0]); panel(k, ...c.map((p) => [p[0], p[1] - 0.12, p[2]]), 0x8b8d8e, [0, -1, 0]) }
  for (let i = 0; i < 4; i++) solar(1154.7 + i * 1.95, 1156.5 + i * 1.95, 24, 23.6)
  solar(1162.6, 1168.1, 23, 20.2); for (const x of [621, 628, 635]) for (const [z, y0, t] of [[1155.4, 22.7, 23.8], [1161.6, 22.7, 23.7], [1163, 17.3, 22.8], [1167, 17.3, 20.7]]) k.post(x, z, g + y0 * M, g + t * M, 0.08, 0x8b8d8e, 6)
  // Brick lift tower and stair at the west end, with stacked balconies.
  const W = up.find((e) => faces(e) === 'W')
  volume(k, id, rect(614.9, 1154.3, 619.3, 1158.3), g, 4.6, 24.1, () => ({ mat: 'brick', hex: brick }), { level: 1, roof: 0xd8d0c2, rim: { h: 0.3, hex: stone } }); volume(k, id, rect(614.9, 1158.3, 618.4, 1162.7), g, 17.3, 20.2, () => ({ mat: 'brick', hex: brick }), { level: 1, roof: 0xd8d0c2 })
  for (let j = 0; j < 4; j++) { const y = g + (5.4 + j * 3.6) * M; k.box(614.2, y, 1161.5, 2, 0.18, 6, 0xece7dc); k.box(613.26, y + 0.35, 1161.5, 0.12, 0.62, 6, 0xece7dc); for (const z of [1158.5, 1164.5]) k.box(614.2, y + 0.35, z, 2, 0.62, 0.12, 0xece7dc); k.face(W, along(W, 615.2, 1158.6), along(W, 615.2, 1164.4), y + 0.1, y + 1.8, 'paint', dark, 0.62) }
  const [d, u] = opening(k, id, 'EDB'); k.entrance(ahead(d, -1.5 * M), bayAt(d, u, Math.max(1, Math.round(d.l / (6.7 * M)))), { name: nameOf('EDB'), wide: 3.4, high: 1.95, canopy: 0, lamps: false, frame: dark, sign: { out: 1.5 * M + 0.05, w: 2.4, h: 0.3, lift: 1, fg: '#5a3a2c', bg: '#e4d6bd' } })
}

// ---- Student Services ----
// Brick block with an open loggia at the north end and a glass drum under a brick ring on the east.
function studentServices(k, rows) {
  const { id, block, curve, pier, posts, columns } = services
  const g = top(rows[id][0][1][0]), brick = 0xc88156, cream = 0xe6dcc0, pink = 0xdba58a, dark = 0x3c4a4c, teal = 0x398b88, blue = 0xa9c9e6
  builtGround(k, 'Student Services', { rails: false, tread: 0xe4d3b8 })
  const glassy = { type: 'curtain', col: 1.6, frame: dark, tint: blue, h: 2.3 }, wall = (h) => ({ mat: 'brick', hex: brick, h })
  const porch = { h: 4.2, type: 'arcade', in: 2.2, lintel: 0.35, mat: 'brick', hex: brick, col: { every: 8.5, w: 1.1, round: true, hex: pink }, back: { col: 1.7, lines: [0.35, 0.7], frame: dark }, soffit: cream }
  volume(k, id, block, g, 0, 14.5, (e) => {
    if (e.l < 3) return [wall()]
    if (faces(e) === 'N') return [wall()]
    return [porch, wall(1.5), glassy, wall(1.9), { ...glassy, h: 1.9 }, wall()]
  }, { sunk: true, roof: 0xe6e2d8, rim: { h: 0.25, out: 0.06, hex: 0x7fae9f } })
  for (const e of k.edges.filter((q) => q.id === id && q.l > 6)) for (const h of [5.4, 13.2]) k.on(e, e.l / 2, g + h * M, 0.01, e.l, 0.07, 0.04, 0x96604a, 'f')
  // Brick piers break the glass bands on the street side; louvred bays at the south end.
  for (const e of k.edges.filter((q) => q.id === id && faces(q) === 'W')) for (let u = 5.6; u < e.l - 2; u += 5.6) k.face(e, u - 0.5, u + 0.5, g + 4.2 * M, g + 14.4 * M, 'brick', brick, 0.13)
  // Loggia: brick frame, round columns and a row of round skylights over a curved wall.
  const roof = [[658.2, 1253.8], [677.6, 1253.7], [677.6, 1262], [658.2, 1262]]
  volume(k, id, roof, g, 11.4, 14.5, (e) => (faces(e) === 'S' ? { type: 'none' } : { mat: 'brick', hex: brick }), { soffit: cream, level: 1, roof: 0xe6e2d8, rim: { h: 0.25, out: 0.06, hex: 0x7fae9f } })
  volume(k, id, pier, g, 0, 11.4, () => ({ mat: 'brick', hex: brick }), { sunk: true })
  for (const x of [662.4, 667, 671, 675]) k.lathe(x, 1256.8, [[0, g + 11.36 * M], [1.15, g + 11.36 * M]].reverse(), 0xc4dff0, 20), k.lathe(x, 1256.8, [[1.15, g + 11.38 * M], [1.15, g + 11.3 * M], [1.28, g + 11.3 * M]].reverse(), 0xf4efe0, 20), k.lathe(x, 1256.8, [[1.2, g + 14.5 * M], [1.2, g + 14.75 * M], [0, g + 14.8 * M]], 0x9fc0d2, 20)
  for (const [x, z] of posts) k.post(x, z, g - 0.3, g + 11.4 * M, 0.34, pink, 14)
  volume(k, id, curve, g, 0, 11.4, (e) => (e.i === 10 ? { type: 'none' } : [wall(3.4), { ...glassy, col: 1.2, h: 2.4 }, wall(2.2), { ...glassy, col: 1.2, h: 2.3 }, wall()]), { sunk: true, level: 1 })
  // The ground-floor glass is uninterrupted between the two doors. The
  // continuous turquoise trim follows the curve on both sides of the brick band.
  const ring = volume(k, id, services.ring, g, 6.2, 9.4, e => e.i === 26 ? { type: 'none' } : wall(), { soffit: 0xe9e2d0, level: 1, roof: 0xd8d0c0 })
  const inner = volume(k, id, services.lobby, g, 0, 6.2, e => e.i === 22 ? { type: 'none' } : [
    { type: 'curtain', col: 1.25, frame: 0x427671, mw: 0.045, tint: 0x677977, h: 2.9 }, wall(1.08),
    { ...glassy, col: 1.2, tint: 0x9dafa6, mw: 0.045 },
  ], { sunk: true, level: 0.001 })
  for (const e of ring) if (e.i < 26) {
    for (const h of [0.35, 0.6, 0.85, 1.1]) k.on(e, e.l / 2, e.y1 + h * M, -0.1, e.l + 0.02, 0.03, 0.03, 0x8fb7b1, 'fbt')
    k.on(e, 0, e.y1 + 0.55 * M, -0.1, 0.05, 1.1 * M, 0.05, 0x8fb7b1, 'fbrl')
  }
  for (const [x, z] of columns) {
    k.post(x, z, elevation(x, z) - 0.2, g + 6.2 * M, 0.31, pink, 16)
    for (const h of [2.1, 4.25]) k.lathe(x, z, [[0.32, g + h * M], [0.32, g + (h + 0.045) * M]], 0x976d57, 16)
  }
  for (const e of inner) if (e.i < 22) {
    for (const h of [0.04, 2.9, 3.98]) k.on(e, e.l / 2, g + h * M, 0.085, e.l + 0.02, 0.04, 0.035, teal, 'fbt')
    if (e.i % 4 === 1 || e.i % 4 === 2) {
      for (let i = 1; i < 16; i++) k.on(e, e.l * i / 16, g + 5.08 * M, 0.018, 0.021, 2.12 * M, 0.015, 0x858274, 'f')
    }
  }
  // A double door spans more than one segment of the curved glass.
  for (const i of [4, 12]) {
    const e = inner[i], half = 1.3
    const tangent = { ...e, a: e.mid.map((v, j) => v - half * e.t[j]), l: 2 * half }
    k.entrance(tangent, half, { wide: 2.28, high: 1.72, deep: 0.16, canopy: 0, frame: teal, lamps: false, tone: 'glass' })
    if (i === 12) k.sign(e, e.l / 2, g + 3.43 * M, 0.06, 2.45, 0.28, nameOf('SSV'), '#f6efe2', '#7a4634')
  }
}

// ---- Interdisciplinary A and B ----
// Tan stack-bonded brick, thin concrete posts and a flat concrete roof carried past the walls.
const tan = 0xcda274, conc = 0xc3b8a6
const strip = (n) => Array.from({ length: n }, () => [{ h: 1.35, mat: 'brick', hex: tan }, { h: 2.05, type: 'curtain', col: 1.6, frame: 0x6c665e, mw: 0.05, lines: [0.68] }, { h: 0.35, mat: 'paint', hex: conc }]).flat()
const posts = (k, e, y0, y1, every, out = 0.6) => { const n = Math.round((e.l * 1.6) / every); for (let i = 0; i <= n; i++) k.on(e, Math.min(e.l - 0.11, Math.max(0.11, (i * e.l) / n)), (y0 + y1) / 2, out * M / 2, 0.22, y1 - y0, out * M, conc, 'frlt') }
// Centre of the bay, out of n on a side, that holds a door.
const bayAt = (e, u, n) => { const b = e.l / n; return (Math.min(n - 1, Math.max(0, Math.floor(u / b))) + 0.5) * b }
// Square spirals cast into the concrete edge of the roof, as seen on photos of both buildings.
let keyed = false
function fascia(k, e, y0, y1, out, hex) {
  if (!keyed) { keyed = true; sheet('meander', 0.95, (c) => { c.strokeStyle = 'rgba(86,72,58,.62)'; c.lineWidth = 40; c.beginPath(); for (const [x, y] of [[96, 440], [96, 90], [420, 90], [420, 380], [232, 380], [232, 214], [312, 214]]) c.lineTo(x, y); c.stroke() }) }
  Object.assign(k.m, wallMats()); const n = Math.round(e.l / ((y1 - y0) * 1.05))
  k.quad('wall meander', k.P(e, 0, y0, out), k.P(e, e.l, y0, out), k.P(e, e.l, y1, out), k.P(e, 0, y1, out), hex, [0, 0, n, 1])
}
const opening = (k, id, name) => { const s = place(name); return k.facing([id], s.x, s.y) }
function interA(k, rows) {
  const id = 28822089, R = rows[id][0][1][0], g = top(R)
  const S = volume(k, id, R, g, 0, 7.9, (e) => (e.l < 5 ? [{ mat: 'brick', hex: tan }] : faces(e) === 'N' || faces(e) === 'S' ? [{ h: 3.7, type: 'curtain', col: 1.7, lines: [0.7] }, ...strip(1), { mat: 'paint', hex: conc }]
    : [{ h: 3.7, type: 'arcade', in: 1.6, lintel: 0.3, mat: 'paint', hex: conc, col: { every: 999, w: 0.3, hex: conc }, back: { col: 1.6, lines: [0.7], frame: 0x55504a, spandrel: { h: 0.9, mat: 'brick', hex: tan } }, soffit: 0xd9ceb9 }, ...strip(1), { mat: 'paint', hex: conc }]), { sunk: true, roof: 0xe9e5db })
  for (const e of S) if (e.l > 8) posts(k, e, g, g + 7.9 * M, 4.9, 0.7)
  eave(k, R, g + 7.9 * M, 1.3, 0.4, 0xcfc4b0); k.cap([R], g + 8.3 * M, 0xe9e5db)
  for (const e of S) if (e.l > 8) fascia(k, e, g + 7.92 * M, g + 8.28 * M, 1.3 * M + 0.012, 0xd9cfbd)
  for (const x of [712.6, 719.4]) k.box(x, g + 8.75 * M, 1243.5, 0.5, 0.55, 30.5, 0xe4e0d6) // the two low ridges along the roof
  for (const e of S) if (e.l > 12) for (let u = 0.4; u < e.l; u += 0.77) k.on(e, u, g + 7.75 * M, 0.42, 0.1, 0.2, 0.75, conc, 'frlu')
  const [d, u] = opening(k, id, 'INTDSA'); k.entrance(ahead(d, -1.6 * M), bayAt(d, u, Math.round((d.l * 1.6) / 4.9)), { name: nameOf('INTDSA'), wide: 2.7, high: 1.95, canopy: 0, lamps: false, frame: 0xe8e4da, sign: { out: 1.6 * M + 0.06, w: 2.6, h: 0.28, lift: 0.36, fg: '#5a3a2c', bg: '#e2d5be' } })
}
function interB(k, rows) {
  const id = 28822061, R = rows[id][0][1][0], g = top(R)
  const box = rect(682.1, 1266.4, 732.6, 1281.8), S = volume(k, id, box, g, 0, 11.4, (e) => (e.l > 20 ? [...strip(3), { mat: 'paint', hex: conc }] : { type: 'none' }), { sunk: true, roof: 0xe9e5db })
  const small = { in: 0.35, reveal: 0xb9ad9a, frame: 0x4b4640, bar: 0.05, rows: [0.5], tint: 0x8c9aa3 }, v = [[0.5, 1.3], [3.4, 4.2], [6.3, 7.1], [9.2, 10]]
  for (const e of S) if (e.l > 20) {
    posts(k, e, g, g + 11.4 * M, 5, 0.7)
    // Plain brick ends with a column of square windows.
    for (const s of [0, 1]) { const p = s ? part(e, e.l - 2.2, e.l) : part(e, 0, 2.2); k.face(p, 0, p.l, g, g + 11.4 * M, 'brick', tan, 0.46); k.on(p, s ? 0 : p.l, g + 5.7 * M, 0.23, 0.02, 11.4 * M, 0.46, tan, 'rl'); for (const [a, b] of v) { k.on(p, 1.1, g + ((a + b) / 2) * M, 0.46, 0.62, 0.62, 0.06, 0xb9ad9a, 'frltu'); k.glazed(p, 0.85, 1.35, g + (a + 0.05) * M, g + (b - 0.05) * M, 0.5, 0x7f8d96) } }
  } else {
    pierce(k, e, g, g + 11.4 * M, 'brick', tan, (faces(e) === 'E' ? [1.6, 3.9, 6.2, 18, 20.4, 22.8] : [2.2, 5, 7.8, 10.6]).map((u) => ({ u, w: 0.8, v })), small)
    for (const u of faces(e) === 'E' ? [1.6, 3.9, 6.2, 18, 20.4, 22.8] : [2.2, 5, 7.8, 10.6]) for (const [a, b] of v) { for (const q of [a, b]) k.on(e, u * M, g + q * M, 0.03, 0.64, 0.07, 0.1, 0xb9ad9a); for (const s of [-1, 1]) k.on(e, (u + s * 0.4) * M, g + ((a + b) / 2) * M, 0.03, 0.07, 0.5, 0.1, 0xb9ad9a) }
    if (faces(e) === 'E') { bump(k, e, 7.9, 5.4, g - 0.3, g + 11.8 * M, 1.75, 'brick', tan); volume(k, id, rect(732, 1270.4, 734.2, 1272.9), g, 11.3, 14.9, () => ({ mat: 'brick', hex: tan }), { level: 1, roof: 0xd9d2c3 }) } // stair tower
    k.on(e, e.l / 2, g + 11.6 * M, 0, e.l, 0.3, 0.16, 0xd9d2c3)
  }
  for (const e of S) if (e.l > 20) { k.on(e, e.l / 2, g + 11.6 * M, 0.45, e.l, 0.36, 1.1, 0xcfc4b0); fascia(k, e, g + 11.6 * M - 0.17, g + 11.6 * M + 0.17, 1.012, 0xd9cfbd) }
  k.cap([box], g + 11.72 * M, 0xe9e5db)
  volume(k, id, rect(682.1, 1266.4, 684, 1278.3), g, 11.4, 13.8, () => ({ mat: 'brick', hex: tan }), { level: 1, rim: { h: 0.2, hex: conc } })
  const [d, u] = opening(k, id, 'INTDSB'); k.entrance(d, bayAt(d, u, Math.round((d.l * 1.6) / 5)), { name: nameOf('INTDSB'), wide: 2.7, high: 1.95, canopy: conc, lamps: false, frame: 0x6c665e, sign: { w: 2.6, h: 0.3, fg: '#5a3a2c', bg: '#e2d5be' } })
}

// ---- Discovery Hall ----
// Grey-tan concrete of the 1930s: piers between stacked windows, a round bay with three tall lights of glass block over
// a terrace, and a higher back block. Heights are the laser survey's, in metres above map zero.
function discovery(k, rows) {
  const id = 28822011, g = 0.55 * M, wall = 0xd8c7b4, deep = 0xc3b1a0, rail = 0xb7a48f, light = 0xd9c3b0, blue = 0xc4d8e6, H = (h) => h * M, up = (h) => h - 0.55
  const wings = [[732.8, 1318], [693.3, 1318], [693.2, 1329.8], [709.6, 1329.8], [709.6, 1324.3], [717.1, 1324.3], [717.1, 1330.1], [732.9, 1330.3]], floors = [[1.75, 3.2], [4.65, 6.85], [8.3, 10.5]]
  const S = volume(k, id, wings, g, 0, up(12), () => ({ type: 'none' }), { sunk: true, plinth: deep, roof: 0xe4dccf, rim: { h: 0.35, w: 0.7, out: 0.02, hex: wall } }), long = 0.28 * M
  // Eight windows in each wing, 3 m apart, between piers that stand forward of the wall.
  const front = Array.from({ length: 8 }, (_, i) => 717.8 + i * 1.872), both = [...front, ...front.map((x) => 1426.2 - x)]
  for (const e of S) {
    const n = faces(e), y1 = e.y1, lines = () => { for (const h of [3.95, 7.6, 11.2]) k.on(e, e.l / 2, H(h), 0.005, e.l, 0.03, 0.02, 0xa79686, 'f') }
    if ((n === 'N' || n === 'S') && e.l > 8) {
      const at = (x) => (x - e.a[0]) * e.t[0], here = both.map(at).filter((u) => u > 0.7 && u < e.l - 0.7).sort((p, q) => p - q), w = 2 * M
      const cols = here.map((u) => ({ u: u / M, w: 2, v: floors.map(([a, b]) => [up(a), up(b)]) }))
      pierce(k, e, g, y1, 'render', deep, cols, { in: 0.16, reveal: deep, frame: rail, bar: 0.05, cols: 3, rows: [0.17, 0.83], tint: blue }); k.face(e, 0, e.l, H(10.62), y1, 'render', wall, long); k.on(e, e.l / 2, H(10.62) + 0.01, long / 2, e.l, 0.02, long, deep, 'u')
      const mid = (n === 'N' ? 713.1 : -1), gaps = [0, ...here.flatMap((u) => [u - w / 2, u + w / 2]), e.l]
      for (let i = 0; i < gaps.length; i += 2) if (gaps[i + 1] - gaps[i] > 0.05) bump(k, e, (gaps[i] + gaps[i + 1]) / 2, gaps[i + 1] - gaps[i], g, H(10.64), long, 'render', wall)
      for (const u of here) { if (Math.abs(e.a[0] + e.t[0] * u - mid) < 4) continue; k.on(e, u, H(7.58), 0.03, 0.28, 0.28, 0.05, light, 'frltu'); k.on(e, u, H(3.95), 0.012, 0.62, 0.09, 0.02, 0x9d8c7e, 'f') }
      continue
    }
    if (e.l > 8) { // plain ends, one bay of windows toward the front
      const q = along(e, e.n[0] > 0 ? 732.8 : 693.3, 1318) * 1.6, dir = q > 5 ? -1 : 1
      pierce(k, e, g, y1, 'render', wall, [{ u: q + dir * 2.6, w: 2.2, v: floors.map(([a, b]) => [up(a), up(b)]) }], { in: 0.3, reveal: deep, frame: rail, cols: 3, rows: [0.17, 0.83], tint: blue }); lines()
      for (let i = 0; i < 5; i++) k.on(e, (q + dir * (6.5 + i * 2.2)) * M, H(11.3), 0.02, 0.6, 0.12, 0.04, 0x8d7d6f, 'f')
    } else k.face(e, 0, e.l, g, y1, 'render', wall)
  }
  // Higher back block: a stack of four slots over a curved hood.
  for (const e of volume(k, id, [[709.8, 1324.3], [717.1, 1324.3], [717.1, 1335], [709.8, 1335]].reverse(), g, 0, up(13.45), () => ({ type: 'none' }), { sunk: true, plinth: deep, roof: 0xe4dccf, rim: { h: 0.3, w: 0.6, out: 0.02, hex: wall } })) {
    if (faces(e) !== 'S') { k.face(e, 0, e.l, g, e.y1, 'render', wall); continue }
    pierce(k, e, g, e.y1, 'render', wall, [{ u: 2.4, w: 1.7, v: [[4, 4.9], [5.9, 6.8], [7.8, 8.7], [9.6, 10.5]], o: { rows: [] } }, { u: 8.6, w: 2.4, v: [[1, 3.2], [4.8, 7.2], [8.4, 10.6]] }], { in: 0.4, reveal: deep, frame: rail, cols: 2, tint: blue })
    k.on(e, 2.4 * M, g + 1.2 * M, 0.02, 1.3, 2.4 * M, 0.06, 0x5b4a3e); for (let i = 0; i < 9; i++) { const u = 2.4 * M - 1.4 + (i + 0.5) * 0.311, d = 1.1 * Math.sqrt(1 - ((i - 4) / 5.2) ** 2); k.on(e, u, g + 2.9 * M, d / 2, 0.312, 0.24, d, wall) }
  }
  // Round entrance bay: three deep openings, each with doors, a square relief and glass block above.
  const cx = 713.1, cz = 1320.4, r = 4.1, half = [0, 0.122, 0.29, 0.41, 0.53, 0.64, 0.75, 0.86, 0.98], turns = [...half.slice(1).reverse().map((a) => -a), ...half.slice(1)], n = turns.length - 1, pt = (q, i) => [cx + q * Math.sin(turns[i]), cz - q * Math.cos(turns[i])], top = H(13.75), floor = H(1.17)
  const lit = (i) => { const a = Math.abs((turns[i] + turns[i + 1]) / 2); return i >= 0 && i < n && (a < 0.12 || (a > 0.29 && a < 0.53)) }
  for (let i = 0; i < n; i++) {
    const p = pt(r, i), q = pt(r, i + 1), l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(p[0] - q[0]) / l, (p[1] - q[1]) / l], e = { a: q, d: p, t, n: [-t[1], t[0]], l }
    if (!lit(i)) k.face(e, 0, l, g - 0.5, top, 'render', wall)
    else {
      k.face(e, 0, l, H(10.8), top, 'render', wall); k.face(e, 0, l, H(3.24), H(4.89), 'render', deep, -0.2); k.quad('paint', k.P(e, 0, H(10.8), -0.3), k.P(e, l, H(10.8), -0.3), k.P(e, l, H(10.8), 0), k.P(e, 0, H(10.8), 0), deep)
      const m = l > 0.7 ? 4 : 2; k.glazed(e, 0, l, H(4.89), H(10.8), -0.26, 0xa9bfc6); for (let j = 0; j <= 20; j++) k.on(e, l / 2, H(4.89 + (5.91 * j) / 20), -0.24, l, 0.022, 0.04, 0x7f8f95, 'f'); for (let j = 0; j <= m; j++) k.on(e, (l * j) / m, H(7.85), -0.24, 0.022, H(5.91), 0.04, 0x7f8f95, 'f')
      k.face(e, 0, l, floor, H(3.24), 'paint', 0x3b342f, -0.4); k.glazed(e, 0.04, l - 0.04, floor + 0.05, H(3.1), -0.38, 0x9c8f80); k.on(e, l / 2, floor + 0.62, -0.34, 0.03, 0.45, 0.05, 0xd8c08a, 'f')
      if (m > 2 || lit(i + 1)) k.on(e, m > 2 ? l / 2 : 0, H(4.05), -0.17, 0.52, 0.56, 0.05, light, 'f')
      for (const [u, f] of [[l, 1], [0, -1]]) if (!lit(i - f)) panel(k, k.P(e, u, floor, 0), k.P(e, u, floor, -0.4), k.P(e, u, H(10.8), -0.4), k.P(e, u, H(10.8), 0), wall, [-e.t[0] * f, 0, -e.t[1] * f])
    }
    for (let j = 0, c = Math.max(1, Math.round(l / 0.22)); j < c; j++) k.on(e, (l * (j + 0.5)) / c, top + 0.06, 0.02, 0.13, 0.16, 0.18, wall, 'fbrlt')
  }
  k.cap([[...Array.from({ length: n + 1 }, (_, i) => pt(r, i)), [716.4, 1321.5], [709.8, 1321.5]]], top, 0xe4dccf)
  k.face({ a: [709.8, 1321.5], t: [1, 0], n: [0, 1], l: 6.6 }, 0, 6.6, H(12), top, 'render', wall)
  for (const [x, f] of [[716.5, 1], [709.7, -1]]) k.quad('wall render', ...(f > 0 ? [[x, H(12), 1321.5], [x, H(12), 1318], [x, top, 1318], [x, top, 1321.5]] : [[x, H(12), 1318], [x, H(12), 1321.5], [x, top, 1321.5], [x, top, 1318]]), wall, [0, 0, 1, 0.5])
  // Raised letters round the bay, and the terrace.
  ;[...'SCIENCES'].forEach((c, i) => { const a = 0.36 - i * 0.103, p = [cx + r * Math.sin(a), cz - r * Math.cos(a)], t = [-Math.cos(a), -Math.sin(a)]; letters(k, { a: p, t, n: [Math.sin(a), -Math.cos(a)], l: 1 }, 0, H(12.1), 0.02, 0.4, 0.42, c, 0x7d6e62, 0.5) })
  builtGround(k, 'Discovery Hall', { wall, low: deep, tread: 0xcbbca9, edge: undefined, rails: false })
}

// ---- Moeur Building ----
// Adobe-coloured hall with four tall door bays, wood grilles above them and low wings.
function moeur(k, rows) {
  const id = 28822110, g = top(rows[id][0][1][0]), adobe = 0xe6c7a9, deep = 0xd0ae92, teal = 0x3f8088, wood = 0xa06e42
  const lined = (e, y1) => { for (const h of [0.45, 0.75, 1.05]) k.on(e, e.l / 2, y1 - h * M, 0.01, e.l, 0.04, 0.05, deep, 'fu') }
  const steel = { w: 2, h: 2.5, sill: 0.9, in: 0.22, cols: 4, rows: [0.2, 0.4, 0.6, 0.8], frame: teal, bar: 0.045, reveal: deep, tint: 0x9fb2b8 }
  for (const [x0, x1] of [[658.8, 665.9], [685.4, 692.5]]) for (const e of volume(k, id, rect(x0, 1211.1, x1, 1234.4), g, 0, 5.5, (e) => ({ type: 'open', mat: 'render', hex: adobe, rows: 1, bay: faces(e) === 'E' || faces(e) === 'W' ? 5.2 : 5.6, win: steel }), { sunk: true, plinth: deep, roof: 0xe6ddcf, rim: { h: 0.35, hex: adobe } })) lined(e, e.y1)
  // The hall: tall blind walls hide an arched roof; the north front has four doorways under glass and carved wood screens.
  const H = volume(k, id, rect(665.9, 1215.1, 685.4, 1233.5), g, 0, 10.1, (e) => ({ type: 'none' }), { sunk: true, plinth: deep, roof: 0xe6ddcf, deck: { h: 2.6, w: 0.6, hex: adobe } })
  for (const e of H) {
    lined(e, e.y1)
    if (faces(e) !== 'N') { k.face(e, 0, e.l, g, e.y1, 'render', adobe); if (faces(e) !== 'S') for (let i = 0; i < 5; i++) framed(k, e, ((i + 0.5) * e.l) / 5, g + 6.6 * M, 2, 1.2, { cols: 3, rows: [0.5], out: 0.05, hex: teal }); continue }
    const c = e.l * 0.8, up = 0.32, bays = [-4.5, -1.5, 1.5, 4.5]
    pierce(k, e, g, e.y1, 'render', adobe, [{ u: c - 9.4, w: 1.6, v: [[1.9, 3.9]], o: { cols: 4, rows: [0.33, 0.66] } }, ...bays.map((b) => ({ u: c + b, w: 2, v: [[up, 2.3 + up, { cols: 2, rows: [], tint: 0x6fa9b0 }], [2.4 + up, 6, { cols: 4, rows: [0.2, 0.4, 0.6, 0.8], tint: 0xd8e2e0 }], [6.1, 9.1, { cols: 1, rows: [], tint: 0x8a5a34, frame: wood }]] })), { u: c + 9.4, w: 1.6, v: [[1.9, 3.9]], o: { cols: 4, rows: [0.33, 0.66] } }], { in: 0.45, reveal: deep, frame: teal, bar: 0.07 })
    for (const b of bays) {
      const u = (c + b) * M
      for (const s of [-1, 1]) k.on(e, u + s * 0.3, g + 0.7 + up * M, -0.2, 0.54, 1.34, 0.06, teal, 'f'), k.glazed(e, u + s * 0.3 - 0.18, u + s * 0.3 + 0.18, g + 0.95, g + 1.45, -0.155, 0xb9cdd0), k.on(e, u + s * 0.06, g + 0.86, -0.15, 0.03, 0.34, 0.04, 0xd8c08a, 'f')
      for (let i = 0; i < 7; i++) k.on(e, u - 0.54 + i * 0.18, g + 7.6 * M, -0.2, 0.09, 2.9 * M, 0.08, wood, 'frl'); for (const t of [6.4, 7.6, 8.8]) k.on(e, u, g + t * M, -0.17, 1.24, 0.07, 0.06, wood, 'ftu')
    }
    for (const b of [-6, -3, 0, 3, 6]) { const u = (c + b) * M; k.on(e, u, g + 4.7 * M, 0.06, 0.6, 9.4 * M, 0.14, adobe, 'frl'); for (let i = -2; i <= 2; i++) k.on(e, u + i * 0.125, g + 9.5 * M, 0.1, 0.09, 0.62, 0.2, 0xe9ccb3, 'frlt') }
    k.on(e, c * M, g + 0.06, 0.6, 14 * M, 0.3, 1.2, 0xd8cbb8, 'frlt'); k.on(e, (c + 7.6) * M, g + 0.8, 0.12, 0.2, 0.3, 0.16, 0x3f4346)
  }
  // Barrel roof behind the walls, from the survey.
  const arch = [[1216, 8.1], [1219.5, 8.5], [1221.2, 8.7], [1222.5, 9.3], [1224, 9.9], [1226.2, 10.2], [1228.5, 10], [1230, 9.5], [1231.5, 8.8], [1232.9, 8.2]]
  for (let i = 0; i < arch.length - 1; i++) { const [a, p] = arch[i], [b, q] = arch[i + 1]; k.quad('paint', [666.6, q * M, b], [684.7, q * M, b], [684.7, p * M, a], [666.6, p * M, a], 0xe2d8c8) }
  volume(k, id, rect(671.5, 1233.5, 680.1, 1236.4), g, 0, 7.5, () => ({ mat: 'render', hex: adobe }), { sunk: true, plinth: deep, roof: 0xe6ddcf, rim: { h: 0.4, hex: adobe } }).forEach((e) => lined(e, e.y1))
  door(k, [id], 'MOEUR', { wide: 3.4, high: 1.9, canopy: adobe, frame: teal, sign: { fg: '#5a3a2c', bg: '#ecd3bd' } })
}

// ---- Matthews Center ----
// The old library: brick with a slate roof and a columned porch, and later book stacks behind a concrete grid.
function matthewsCenter(k, rows) {
  const id = 28822889, g = top(rows[id][0][1][0]), brick = 0xd3a36f, stone = 0xe6d8bf, slate = 0x7d8b93, clay = 0xdfb07f, dark = 0x474341
  const W = 9.1, old = rect(717.3, 1068.3, 727.7, 1102.9), win = sash(1.7, 2.4, 0.95, { cols: 4, rows: [0.25, 0.5, 0.75], bar: 0.06, frame: 0xf4efe4, hood: { h: 0.18, out: 0.08, hex: stone } })
  const O = volume(k, id, old, g, 0, W, (e) => (faces(e) === 'W' ? { mat: 'brick', hex: brick } : { type: 'open', mat: 'brick', hex: brick, rows: 2, bay: faces(e) === 'E' ? 4.6 : 4.4, margin: faces(e) === 'E' ? 1 : 0.6, win, skip: (i, j, n) => faces(e) === 'E' && Math.abs(((i + 0.5) / n) * e.l - 26) < 3.4, bands: [{ at: 'top', h: 0.7, out: 0.1, hex: stone }, { at: 'base', h: 0.6, out: 0.06, hex: 0xcdbb9f }] }), { sunk: true })
  pitched(k, 717.3, 1068.3, 727.7, 1102.9, g + W * M, 3.4, 0.5, slate, 'z', 0xf0e9da); k.box(719.1, g + 10 * M, 1084, 2.6, 2 * M, 31, 0xd9d2c4) // flat duct run along the west slope
  for (const e of O) if (faces(e) === 'N' || faces(e) === 'S') { pediment(k, e, g + W * M, 3.4, 'brick', brick); for (const [r, hex, o] of [[0.42, stone, 0.03], [0.33, 0x6d655c, 0.05]]) k.poly(e, Array.from({ length: 18 }, (_, i) => [e.l / 2 + Math.cos((i * Math.PI) / 9) * r, g + 10.1 * M + Math.sin((i * Math.PI) / 9) * r]), 'paint', hex, o) }
  // Porch: four Ionic columns, entablature and an iron rail.
  const E = O.find((e) => faces(e) === 'E'), c = along(E, 727.7, 1076.9), H = 7.15
  k.face(E, c - 2.75, c + 2.75, g, g + H * M, 'brick', brick, 0.08)
  for (const s of [-1, 0, 1]) {
    framed(k, ahead(E, 0.08), c + s * 1.7, g + 0.3, 1.5, 2.5, { cols: 3, rows: [0.25, 0.5, 0.75], out: 0.08, hex: 0xf4efe4, t: 0.1 }); framed(k, ahead(E, 0.08), c + s * 1.7, g + 5 * M, 1.5, 2.5, { cols: 4, rows: [0.25, 0.5, 0.75], out: 0.08, hex: 0xf4efe4, t: 0.09 })
    if (!s) { const p = k.P(E, c, g + 0.34 + 2.5 * M, 0.1); for (let i = 0; i < 7; i++) { const a = (i * Math.PI) / 7, b = ((i + 1) * Math.PI) / 7, q = (t, r) => k.P(E, c + Math.cos(t) * r, p[1] + 0.08 + Math.sin(t) * r, 0.14); panel(k, k.P(E, c, p[1] + 0.08, 0.14), q(a, 0.62), q(b, 0.62), q(b, 0.61), i % 2 ? stone : 0xcfbfa5, [1, 0, 0]) } }
  }
  k.on(E, c, g + 0.1, 0.95, 6, 0.5, 1.9, 0xd9cdb8, 'frlt'); for (const i of [0, 1]) k.on(E, c, g - 0.06 + i * -0.14, 2.05 + i * 0.3, 6 + i * 0.3, 0.18, 0.4, 0xd9cdb8, 'frlt')
  for (const u of [-2.55, -0.85, 0.85, 2.55]) { const p = k.P(E, c + u, 0, 1.4); column(k, p[0], p[2], g + 0.34, g + H * M, 0.27, 0xdcc5a8); for (const s of [-1, 1]) k.on(E, c + u + s * 0.27, g + H * M - 0.24, 1.4, 0.17, 0.2, 0.6, 0xe4d0b5, 'fbrlu') }
  for (const u of [-2.55, 2.55]) k.on(E, c + u, g + H * M / 2, 0.14, 0.42, H * M, 0.12, 0xdcc5a8, 'frl')
  k.on(E, c, g + (H + 0.5) * M, 0.88, 5.9, 1 * M, 1.72, 0xe0ccae); k.on(E, c, g + (H + 1.15) * M, 0.95, 6.3, 0.3 * M, 2, 0xece0c8); for (let i = 0; i < 24; i++) k.on(E, c - 2.88 + i * 0.25, g + (H + 0.9) * M, 1.79, 0.13, 0.12, 0.1, 0xece0c8, 'frlu')
  k.quad('paint', k.P(E, c - 3, g + H * M - 0.01, 0), k.P(E, c + 3, g + H * M - 0.01, 0), k.P(E, c + 3, g + H * M - 0.01, 1.7), k.P(E, c - 3, g + H * M - 0.01, 1.7), 0xd9cdb8)
  rail(k, E, c - 3, c + 3, g + (H + 1.3) * M, 1.8, 0.95, 0x34363a, 0.2)
  // Later wings: plain brick with ribbon windows and a pale top band.
  const rib = { in: 0.18, frame: dark, bar: 0.06, cols: 4, rows: [], reveal: stone, tint: 0xaebfc8 }
  volume(k, id, rect(703.4, 1068.4, 717.3, 1099.6), g, 0, 9.3, (e) => (faces(e) === 'E' ? { type: 'none' } : { type: 'open', mat: 'brick', hex: brick, rows: 2, bay: 6.2, margin: 1.4, win: { w: 4, h: 1.5, sill: 1.7, ...rib }, bands: [{ at: 'top', h: 0.8, out: 0.08, hex: stone }] }), { sunk: true, roof: 0xe9e1d2, rim: { h: 0.35, w: 0.5, out: 0.2, hex: 0xf0e9da } })
  // Book stacks: five decks of deep concrete cells with glass block.
  const T = volume(k, id, [[703.1, 1077.8], [714.4, 1077.8], [714.4, 1089.5], [703.1, 1089.5]], g, 0, 15, () => ({ mat: 'render', hex: clay }), { sunk: true, roof: 0xe9e1d2 }), w = T.find((e) => faces(e) === 'W')
  const cols = 5, floors = 5, b = w.l / cols, h = (14.2 * M) / floors
  k.face(w, 0, w.l, g, g + 14.2 * M, 'paint', 0xbdb196, 0.03)
  for (let j = 0; j < floors; j++) for (let i = 0; i < cols; i++) {
    const u0 = i * b + 0.12, u1 = (i + 1) * b - 0.12, y0 = g + j * h + 0.1, y1 = g + (j + 1) * h - 0.05
    for (let q = 0; q < 6; q++) for (let r = 0; r < 4; r++) if (chance(i * 6 + q, j * 4 + r) < 0.6) k.on(w, u0 + ((q + 0.5) * (u1 - u0)) / 6, y0 + ((r + 0.5) * (y1 - y0)) / 4, 0.045, (u1 - u0) / 6 - 0.05, (y1 - y0) / 4 - 0.05, 0.01, [0x9aa7a8, 0xc9b98f, 0x8e9fae, 0xd8cda6][Math.floor(chance(q, i + j * 7 + r) * 4)], 'f')
    for (const s of [0.3, 0.7]) framed(k, ahead(w, 0.04), u0 + (u1 - u0) * s, y0 + (y1 - y0) * 0.42, 0.7, 0.7, { cols: 1, rows: [], out: 0.05, hex: 0xe9e4d8, t: 0.05, tint: 0x7d8c93 })
  }
  for (let j = 0; j <= floors; j++) k.on(w, w.l / 2, g + j * h, 0.5, w.l + 0.1, 0.16, 1, clay, 'frltu')
  for (let i = 0; i <= cols; i++) k.on(w, Math.min(w.l - 0.12, Math.max(0.12, i * b)), g + 7.3 * M, 0.55, 0.26, 14.6 * M, 1.1, 0xe5b988, 'frlt')
  k.on(w, w.l / 2, g + 14.6 * M, 0.5, w.l, 0.8 * M, 1, clay, 'fbrltu')
  k.box(715.2, g + 17.4 * M, 1081.2, 2.4, 5.1 * M, 4, 0xded6c8); k.box(709.7, g + 10.4 * M, 1073.8, 2.6, 2 * M, 4.6, 0xd9d2c4); k.box(712.8, g + 10.4 * M, 1093.5, 1.8, 2 * M, 4.4, 0xd9d2c4)
  const s = place('MCENT'); if (s) k.entrance(ahead(w, 0.1), bayAt(w, along(w, s.x, s.y), cols), { name: nameOf('MCENT'), wide: 2.1, high: 1.55, canopy: 0, frame: 0x6b5a48, lamps: false, sign: { out: 1.08, lift: 0.3, h: 0.3, w: 2.2, fg: '#5a3a2c', bg: '#ecd3a9' } })
}

// ---- Matthews Hall ----
// Buff brick on a white base, deep white eaves, banks of white windows where the sleeping porches were.
function matthewsHall(k, rows) {
  const id = 28822867, g = top(rows[id][0][1][0]), buff = 0xd3b283, white = 0xf0ebde, H = 7.85
  const w = sash(1.15, 1.7, 1.45, { cols: 1, frame: white }), base = { at: 'base', h: 0.95, out: 0.06, hex: white }
  const wall = (o = {}) => ({ type: 'open', mat: 'brick', hex: buff, rows: 2, bay: 3.4, margin: 0.8, win: w, bands: [base], ...o })
  // Long two-storey house and the one-storey porch that crosses its middle, both flat-roofed.
  const long = rect(662, 1069, 693.9, 1077.3), mid = rect(672.9, 1066, 684.8, 1080.1), porch = 3.55
  const L = volume(k, id, long, g, 0, H, () => wall(), { sunk: true, plinth: white, roof: 0xe9e4d8 })
  const C = volume(k, id, mid, g, 0, porch, () => wall({ rows: 1, bay: 2.4, margin: 0.4, win: sash(1.7, 1.6, 1.2, { cols: 2, frame: white }) }), { sunk: true, plinth: white, roof: 0xe9e4d8 })
  for (const [r, y] of [[long, H], [mid, porch]]) { eave(k, r, g + y * M, 0.95, 0.3, white); eave(k, r, g + (y - 0.5) * M, 0.22, 0.5, white) }
  // Two-storey window bays: on both ends and beside the middle block.
  const bay = (e, u, wide, out) => {
    const f = ahead(e, out * M), a = u - wide * M / 2, b = u + wide * M / 2, y = g + (H - 0.9) * M
    bump(k, e, u, wide * M, g - 0.3, y, out * M, 'brick', buff); k.on(e, u, g + 0.2, out * M / 2, wide * M + 0.08, 0.95 * M, out * M + 0.08, white, 'frl'); k.on(e, u, y + 0.08, out * M / 2 + 0.1, wide * M + 0.5, 0.3, out * M + 0.3, white)
    for (const j of [0, 1]) { const s = g + (j ? 4.5 : 1.3) * M, n = Math.max(2, Math.round(wide / 1.1)); framed(k, f, u, s, wide - 0.5, 1.75, { cols: n, rows: [0.5], out: 0.1, hex: white, t: 0.12 }); for (const q of [-1, 1]) { const L = q < 0 ? { a: [k.P(e, a, 0, 0)[0], k.P(e, a, 0, 0)[2]], t: e.n, n: [-e.t[0], -e.t[1]], l: out * M } : { a: [k.P(e, b, 0, out * M)[0], k.P(e, b, 0, out * M)[2]], t: [-e.n[0], -e.n[1]], n: e.t, l: out * M }; if (out > 1.4) framed(k, L, L.l / 2, s, out - 0.5, 1.75, { cols: 2, rows: [0.5], out: 0.08, hex: white, t: 0.1 }) } }
  }
  for (const e of L) {
    if (e.l > 25) { const u = (x) => (x - e.a[0]) * e.t[0]; for (const [x, w] of [[668.7, 5.4], [673.8, 4.6], [682.6, 4.6], [688.4, 5.4]]) bay(e, u(x), w, 1.75) }
    else bay(e, e.l / 2, 6.4, 1.6)
  }
  const S = C.find((e) => faces(e) === 'S'); k.entrance(S, S.l / 2, { name: nameOf('MHALL'), wide: 3, high: 1.75, canopy: 0, frame: 0xe9e4d8, lamps: true, sign: { out: 0.42, lift: 0.42, h: 0.28, w: 2.4, fg: '#5a3a2c', bg: '#efe6d3' } })
}

// ---- West Hall and Dixie Gammage Hall ----
const buff = 0xe3b07f, courtWhite = 0xf1ede4
const buffWall = (o = {}) => ({ type: 'open', mat: 'brick', hex: buff, rows: 2, h: 6.7, bay: 4.4, margin: 0.7, win: sash(2, 1.7, 1.1, { cols: 4, rows: [0.5], bar: 0.07 }), bands: [{ at: 'base', h: 0.55, out: 0.06, hex: 0xd8cbb4 }], ...o })
const buffTop = [{ h: 0.4, mat: 'paint', hex: 0xefe7d6, bands: [{ at: 'top', h: 0.2, out: 0.18, hex: 0xf4eee0 }] }, { mat: 'brick', hex: buff }]
// The four ranges stand round a court whose sides are painted white.
const yard = (e) => { const x = (e.a[0] + e.d[0]) / 2 + e.n[0], z = (e.a[1] + e.d[1]) / 2 + e.n[1]; return x > 671 && x < 692 && z > 1127 && z < 1160 }, inYard = (list) => list.map((z) => (z.mat === 'brick' ? { ...z, mat: 'render', hex: courtWhite } : z))
function westHall(k, rows) {
  const id = 28822716, R = rows[id][0][1][0], g = top(R), white = 0xf4f0e6
  const main = R.filter((p, i) => i !== 3 && i !== 4 && i !== 15 && i !== 16 && i !== 2 && i !== 5 && i !== 14 && i !== 17)
  const S = volume(k, id, main, g, 0, 7.8, (e) => (yard(e) ? inYard : (v) => v)(e.l < 2 ? [{ mat: 'brick', hex: buff }] : [buffWall(e.l > 28 && e.n[0] > 0.9 ? { skip: (i, j, n) => Math.abs(i - (n - 1) / 2) < 2 } : {}), ...buffTop]), { sunk: true, plinth: 0xd8cbb4, roof: 0xf2f0ea, rim: { h: 0.25, out: 0.12, hex: white } })
  volume(k, id, [[687, 1138.7], [691.2, 1138.7], [691.2, 1147.8], [687.2, 1147.8]], g, 0, 4.4, (e) => (faces(e) === 'E' ? { type: 'none' } : { ...buffWall({ rows: 1, h: 4.4 }), mat: 'render', hex: courtWhite }), { sunk: true, roof: 0xf2f0ea, rim: { h: 0.25, out: 0.12, hex: white } })
  // Porch over the lawn: four pairs of white columns, three doors with broken pediments, iron rail above.
  const e = S.filter((q) => q.l > 28 && q.n[0] > 0.9).sort((a, b) => b.a[0] - a.a[0])[0], c = along(e, 698.2, 1143.05), L = 9.5, D = 2.5, H = 6.5
  k.on(e, c, g + 0.02, D / 2, L + 0.3, 0.24, D + 0.2, 0xd9cdb8, 'frlt'); k.on(e, c, g - 0.12, D / 2 + 0.3, L * 0.5, 0.2, D + 0.4, 0xd9cdb8, 'frlt')
  for (const i of [-1.5, -0.5, 0.5, 1.5]) for (const s of [-0.27, 0.27]) { const p = k.P(e, c + i * (L - 0.95) / 3 + s, 0, D - 0.3); column(k, p[0], p[2], g + 0.14, g + H * M, 0.19, white) }
  for (const s of [-1, 1]) for (const w of [0.12, 1]) { const p = k.P(e, c + s * (L / 2 - 0.25), 0, w); column(k, p[0], p[2], g + 0.14, g + H * M, 0.19, white) }
  k.on(e, c, g + (H + 0.45) * M, D / 2, L + 0.2, 0.9 * M, D, white); k.on(e, c, g + (H + 1.05) * M, D / 2 + 0.08, L + 0.6, 0.3 * M, D + 0.3, 0xfaf6ec); for (let i = 0; i < 30; i++) k.on(e, c - L / 2 + 0.05 + i * 0.325, g + (H + 0.83) * M, D + 0.04, 0.15, 0.12, 0.1, 0xfaf6ec, 'frlu')
  rail(k, e, c - L / 2, c + L / 2, g + (H + 1.2) * M, D - 0.05, 1, 0x3b4046, 0.24)
  for (const i of [-1, 0, 1]) {
    const u = c + i * 2.95; k.on(e, u, g + 1.55 * M, 0.06, 1.7, 3.1 * M, 0.12, white, 'frlt'); k.on(e, u, g + 3.2 * M, 0.16, 2, 0.16, 0.32, white); for (const s of [-1, 1]) k.bar(e, u + (s < 0 ? -0.95 : 0.2), g + (s < 0 ? 3.3 : 3.7) * M, u + (s < 0 ? -0.2 : 0.95), g + (s < 0 ? 3.7 : 3.3) * M, 0.14, 0.12, 0.26, white, 'frltu')
    framed(k, ahead(e, 0.12), u, g + 0.18, 1.6, 2.3, { cols: 4, rows: [0.25, 0.5, 0.75], out: 0.05, hex: white, t: 0.08 }); framed(k, e, u, g + 4.3 * M, 2, 1.8, { cols: 4, rows: [0.5], out: 0.08, hex: white, t: 0.1 })
    const p = k.P(e, u, 0, D - 0.7); k.box(p[0], g + 5 * M, p[2], 0.18, 0.34, 0.18, 0x33302d); k.box(p[0], g + 5.7 * M, p[2], 0.02, 0.75, 0.02, 0x33302d)
  }
  k.sign(e, c, g + (H + 0.42) * M, D + 0.015, 2.6, 0.32, nameOf('WHALL'), '#6a5644', '#efe9dc')
}
function dixie(k, rows) {
  const id = 28822719, R = rows[id][0][1][0], g = top(R), white = 0xf4f0e6, stone = 0xe3d5bb
  const S = volume(k, id, R, g, 0, 7.8, (e) => (yard(e) ? inYard : (v) => v)(e.l < 2 ? [{ mat: 'brick', hex: buff }] : [buffWall(e.l > 35 ? { skip: (i, j, n) => !j && Math.abs(i - (n - 1) / 2) < 0.6 } : {}), ...buffTop]), { sunk: true, plinth: 0xd8cbb4, roof: 0xf2f0ea, rim: { h: 0.25, out: 0.12, hex: white } })
  const e = S.find((q) => q.l > 35), c = e.l / 2, D = 1.5
  k.on(e, c, g + 0.02, D / 2 + 0.1, 4, 0.24, D + 0.3, 0xd9cdb8, 'frlt'); k.on(e, c, g - 0.1, D / 2 + 0.4, 3.6, 0.2, D + 0.4, 0xd9cdb8, 'frlt')
  for (const u of [-1.55, -1.1, 1.1, 1.55]) { const p = k.P(e, c + u, 0, D - 0.2); column(k, p[0], p[2], g + 0.14, g + 3.7 * M, 0.16, stone) }
  k.on(e, c, g + 4 * M, D / 2, 3.7, 0.6 * M, D, stone); k.on(e, c, g + 4.4 * M, D / 2 + 0.06, 4, 0.22 * M, D + 0.2, white); rail(k, e, c - 1.8, c + 1.8, g + 4.5 * M, D - 0.05, 0.9, 0x3b4046, 0.2)
  k.entrance(e, c, { name: nameOf('GHALL'), wide: 2.5, high: 1.95, canopy: 0, frame: 0xe9e4d8, lamps: false, sign: { out: D + 0.05, lift: 0.52, h: 0.26, w: 3, fg: '#5a3a2c', bg: '#e8dbc3' } })
}

// ---- Lyceum Theatre ----
// White front hall with steel windows, a grey auditorium with sloping sides, and a pale stage tower.
function lyceum(k, rows) {
  const id = 28822944, g = top(rows[id][0][1][0]), white = 0xf0ede6, grey = 0xaba49f, pale = 0xdfdad3, stage = 0xe9e6e0, dark = 0x45494c
  const steel = { w: 1.7, h: 2, sill: 1.1, in: 0.14, cols: 4, rows: [0.25, 0.5, 0.75], frame: dark, bar: 0.045, reveal: white, tint: 0xa9bcc4 }
  const F = volume(k, id, rect(657.9, 1048.8, 668.4, 1058.2), g, 0, 4, (e) => (faces(e) === 'N' ? { type: 'none' } : { type: 'open', mat: 'render', hex: white, rows: 1, bay: 4.8, win: steel, skip: (i, j, n) => faces(e) === 'S' && n === 3 && i === 1 }), { sunk: true, plinth: 0xd5d0c7, roof: 0xe9e6df })
  eave(k, rect(657.9, 1048.8, 668.4, 1058.2), g + 4 * M, 0.5, 0.25, 0xf6f3ec)
  volume(k, id, rect(659.1, 1048.6, 665.3, 1058.3), g, 0, 6.3, (e) => (faces(e) === 'S' ? { type: 'none' } : { mat: 'render', hex: white }), { level: 1, roof: 0xe9e6df })
  const s = k.edges.filter((e) => e.id === id).find((e) => faces(e) === 'S' && e.y1 > g + 6 * M); k.face(s, 0, s.l, g, g + 6.3 * M, 'render', white); eave(k, rect(659.1, 1048.6, 665.3, 1058.3), g + 6.3 * M, 0.45, 0.25, 0xf6f3ec)
  framed(k, s, s.l / 2, g + 3.7 * M, 4.6, 2, { cols: 8, rows: [0.33, 0.66], out: 0.08, hex: dark, t: 0.07 })
  k.entrance(s, s.l / 2, { name: 'LYCEUM', wide: 3.6, high: 1.7, canopy: 0xf6f3ec, deep: 1.3, frame: dark, sign: { lift: 0.32, h: 0.3, w: 2, fg: '#ffffff', bg: '#7c2338' } })
  // Auditorium sides climb toward the stage; pale panels and round vents are set into the grey.
  const A = volume(k, id, rect(657.8, 1039.3, 667.5, 1048.6), g, 0, 13.8, (e) => (faces(e) === 'N' ? { type: 'none' } : { mat: 'render', hex: grey }), { sunk: true, roof: 0xe4e0d8, rim: { h: 0.2, hex: 0xb7b0ab } })
  for (const e of A) if (faces(e) === 'E' || faces(e) === 'W') {
    const north = along(e, e.n[0] > 0 ? 667.5 : 657.8, 1039.3) > 1, a = north ? 0 : e.l, b = north ? e.l : 0
    for (let i = 0; i < 3; i++) { const u = a + (b - a) * (0.24 + i * 0.27), h = 6.6 + i * 1.3; k.face(e, u - 1.05, u + 1.05, g + 1.4 * M, g + (1.4 + h) * M, 'render', pale, 0.03); for (const q of [-1, 1]) k.on(e, u + q * 1.08, g + (1.4 + h / 2) * M, 0.05, 0.08, h * M, 0.1, 0x8f8883, 'frl'); const o = k.P(e, u, g + (3 + h) * M, 0.03), N = 12; for (let t = 0; t < N; t++) { const f = (v, r) => k.P(e, u + Math.cos(v) * r, o[1] + Math.sin(v) * r, 0.03), p = (t * 2 * Math.PI) / N, w = ((t + 1) * 2 * Math.PI) / N; panel(k, k.P(e, u, o[1], 0.03), f(p, 0.3), f(w, 0.3), f(w, 0.299), 0x625c58, [e.n[0], 0, e.n[1]]) } }
  }
  const T = volume(k, id, rect(656.9, 1032.6, 667.3, 1039.3), g, 0, 19.4, () => ({ mat: 'render', hex: stage }), { sunk: true, roof: 0xe9e6df, level: 1, rim: { h: 0.3, hex: 0xf4f1ea } })
  for (const e of T) for (const u of e.l > 8 ? [0.18, 0.5, 0.82] : [0.27, 0.73]) { const w = e.l * (e.l > 8 ? 0.26 : 0.38), h = 16.6; for (const q of [-1, 1]) k.on(e, e.l * u + q * w / 2, g + (1.4 + h / 2) * M, 0.03, 0.09, h * M, 0.08, 0xd2cdc4, 'frl'); for (const v of [0, h]) k.on(e, e.l * u, g + (1.4 + v) * M, 0.03, w, 0.09, 0.08, 0xd2cdc4, 'ftu') }
  const B = volume(k, id, rect(657.5, 1028.7, 666.5, 1032.6), g, 0, 6.3, (e) => (faces(e) === 'S' ? { type: 'none' } : { mat: 'render', hex: pale }), { sunk: true, roof: 0xe9e6df, rim: { h: 0.3, hex: white } }), n = B.find((e) => faces(e) === 'N')
  k.on(n, n.l / 2, g + 1.7 * M, 0.02, 2.2, 3.4 * M, 0.06, 0x8b8680); for (const u of [0.2, 0.8]) k.on(n, n.l * u, g + 1.1 * M, 0.02, 0.65, 2.2 * M, 0.06, 0x8b8680)
}

// ---- Danforth Chapel ----
// Small buff brick chapel: the ridge runs over the arched light in the front, the south slope reaches down over
// an aisle, a low vestry fills the south-east corner, and a square tower with a dark lantern stands between them.
function danforth(k, rows) {
  const id = 28822660, R = rows[id][0][1][0], g = top(R), brick = 0xc79a72, wood = 0x55392f, dark = 0x3a2f2a, tile = 0x7a5a4c, wall = { mat: 'brick', hex: brick }
  const z0 = 1181.2, ridge = 1183.4, z1 = 1188.1, cut = 1186, Y = (z) => (8.25 - 0.52 * Math.abs(z - ridge)) * M, slit = { in: 0.25, frame: dark, bar: 0.06, cols: 2, rows: [0.33, 0.66], reveal: brick, sillHex: 0xb98a62, tint: 0x9a8fa8 }
  const nave = volume(k, id, [[722, z0], [728.8, z0], [728.8, cut], [726.4, cut], [726.4, z1], [722, z1]], g, 0, 4.9, () => ({ type: 'none' }), { sunk: true })
  volume(k, id, [...R.slice(0, 7), [723, 1185.3], [723, 1181.6]], g, 0, 6.9, () => wall, { sunk: true, roof: tile, level: 1 })
  volume(k, id, rect(726.4, cut, 728.8, z1), g, 0, 3.5, () => wall, { sunk: true, roof: tile, level: 1 }); k.box(727.65, g + 3.55 * M, 1187.1, 3.1, 0.22, 2.7, wood)
  for (const e of nave) {
    const n = faces(e)
    if (n === 'N' || n === 'S') { const h = Y(e.a[1]); if (e.l > 3) pierce(k, e, g, h, 'brick', brick, (n === 'N' ? [2, 5.5, 9] : [1.8, 5]).map((u) => ({ u, w: 0.9, v: [[1.7, n === 'N' ? 4.4 : 3.6]] })), slit); else k.face(e, 0, e.l, g, h, 'brick', brick); continue }
    const zs = [e.a[1], e.a[1] + e.t[1] * e.l], pts = [[0, g], [e.l, g], [e.l, Y(zs[1])]]
    if ((zs[0] - ridge) * (zs[1] - ridge) < 0) pts.push([Math.abs(ridge - zs[0]), Y(ridge)]); pts.push([0, Y(zs[0])]); k.poly(e, pts, 'brick', brick)
    if (n !== 'E' || e.a[0] < 728) continue
    // Arched stained-glass light under its lettering, with small square panes in the brick beside it.
    const c = (ridge - e.a[1]) * e.t[1], y0 = g + 3.5 * M, y1 = g + 5.3 * M, r = 0.36, P = (u, y, w = 0.03) => k.P(e, u, y, w)
    k.quad('win', P(c - r, y0), P(c + r, y0), P(c + r, y1), P(c - r, y1), 0x8f7fa6, [0.02, 0.02, 0.23, 0.48])
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 8, b = ((i + 1) * Math.PI) / 8, q = (t, s, w) => P(c + Math.cos(t) * s, y1 + Math.sin(t) * s, w); panel(k, P(c, y1), q(a, r), q(b, r), q(b, r - 0.002), 0x6d6488, [1, 0, 0]); panel(k, q(a, r, 0.05), q(a, r + 0.2, 0.05), q(b, r + 0.2, 0.05), q(b, r, 0.05), 0xb0805a, [1, 0, 0]) }
    for (const s of [-1, 1]) k.on(e, c + s * (r + 0.03), (y0 + y1) / 2, 0.04, 0.06, y1 - y0, 0.06, dark, 'frl'); k.on(e, c, (y0 + y1) / 2, 0.045, 0.035, y1 - y0, 0.03, dark, 'f'); for (const t of [0.25, 0.5, 0.75, 1]) k.on(e, c, y0 + (y1 - y0) * t, 0.045, 2 * r, 0.03, 0.03, dark, 'f'); k.on(e, c, y0 - 0.06, 0.08, 1, 0.12, 0.18, 0xb98a62)
    for (const s of [-1, 1]) for (const [u, y] of [[0.8, 4], [0.8, 5.1], [1.1, 4.55]]) k.on(e, c + s * u, g + y * M, 0.006, 0.17, 0.17, 0.012, 0x8d9499, 'f')
    const text = 'DANFORTH CHAPEL'; [...text].forEach((ch, i) => { const a = Math.PI * (0.94 - (0.88 * i) / (text.length - 1)); if (ch !== ' ') k.on(e, c + Math.cos(a) * 0.72, y1 + Math.sin(a) * 0.72, 0.03, 0.055, 0.1, 0.02, dark, 'f') })
    // Flat porch on two brick piers.
    const wide = 3.3, d = 1.6
    for (const s of [-1, 1]) { const u = c + s * (wide / 2 - 0.35), q = part(e, 0, e.l); bump(k, ahead(q, d - 0.5), u, 0.45, g - 0.4, g + 2.75 * M, 0.42, 'brick', brick); k.on(e, u, g + 1.1 * M, d - 0.5, 0.45, 3.4 * M, 0.02, brick, 'b') }
    k.on(e, c, g + 2.85 * M, d / 2 + 0.1, wide, 0.26, d + 0.4, wood); k.on(e, c, g + 2.98 * M, d / 2 + 0.1, wide - 0.16, 0.06, d + 0.24, 0x8a6655, 'frlt')
    k.on(e, c, g + 0.02, d / 2 + 0.1, wide - 0.2, 0.14, d + 0.3, 0xa87358, 'frlt')
    k.on(e, c, g + 1.15 * M, 0.03, 1.5, 2.3 * M, 0.1, dark); for (const s of [-1, 1]) { k.on(e, c + s * 0.34, g + 1.1 * M, 0.09, 0.62, 2.1 * M, 0.04, 0x54382c, 'f'); for (const y of [0.5, 1.1, 1.7]) k.on(e, c + s * 0.34, g + y * M, 0.12, 0.42, 0.26, 0.03, 0x684738, 'f'); k.on(e, c + s * 0.07, g + 1.05 * M, 0.15, 0.03, 0.2, 0.05, 0xd8b878) }
  }
  // Roof planes with dark eaves boards.
  const flap = (x0, x1, za, zb) => { const h = (z) => Y(z) + 0.14; k.plate(za > zb ? [[x0, h(za), za], [x1, h(za), za], [x1, h(zb), zb], [x0, h(zb), zb]] : [[x0, h(zb), zb], [x1, h(zb), zb], [x1, h(za), za], [x0, h(za), za]], 0.2, tile, { side: wood }) }
  flap(721.7, 729.15, ridge, z0 - 0.35); flap(726.4, 729.15, ridge, cut + 0.1); flap(721.7, 726.4, ridge, z1 + 0.35)
  volume(k, id, rect(725, 1184.9, 726.6, 1186.5), g, 0, 8.6, () => wall, { sunk: true, level: 1, roof: wood })
  k.box(725.8, g + 8.65 * M, 1185.7, 1.8, 0.12, 1.8, 0xb98a62); k.box(725.8, g + 9.1 * M, 1185.7, 0.8, 0.5, 0.8, dark); k.lathe(725.8, 1185.7, [[0.72, g + 9.4 * M], [0.72, g + 9.46 * M], [0, g + 10 * M]], 0x4c3a33, 4, Math.PI / 4)
}

// { ids, name, match: 'matched' | 'approximate', refs: [photo pages], build(k, rows) }
export const buildings = [
  { ids: [552634953], name: 'Sun Devil Fitness Complex addition', match: 'matched', refs: ['https://www.sasaki.com/projects/arizona-state-university-sun-devil-fitness-complex/', 'https://www.architectmagazine.com/project-gallery/arizona-state-university-sun-devil-fitness-complex', 'https://commons.wikimedia.org/wiki/Category:Sun_Devil_Fitness_Complex'], build: fitnessEast },
  { ids: [30407778], name: 'Sun Devil Fitness Complex', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Sun_Devil_Fitness_Complex'], build: fitnessWest },
  { ids: [28821988], name: 'Business Administration', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Business_Administration_building_(Arizona_State_University)'], build: carey },
  { ids: [28821973], name: 'Business Administration C Wing', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Business_Administration_C_Wing', 'https://commons.wikimedia.org/wiki/Category:McCord_Hall'], build: careyC },
  { ids: [339043001], name: 'McCord Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:McCord_Hall'], build: mccord },
  { ids: [28878211], name: 'Sun Devil Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Sun_Devil_Hall', 'https://tours.asu.edu/tempe/sun-devil-hall'], build: peWest },
  { ids: [28878239], name: 'Creativity Commons', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Creativity_Commons_(Arizona_State_University)'], build: creativity },
  { ids: [28878276], name: 'Campus Store', match: 'matched', refs: ['https://tours.asu.edu/tempe/sun-devil-campus-stores'], build: campusStore },
  { ids: [28878299], name: 'Bulldog Hall', match: 'matched', refs: ['https://tours.asu.edu/tempe/bulldog-hall'], build: peEast },
  { ids: [28878404], name: 'Armstrong Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Armstrong_Hall_(Arizona_State_University)', 'https://tours.asu.edu/tempe/armstrong-hall'], build: armstrong },
  { ids: [28878390], name: 'Ross-Blakley Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Ross-Blakley_Hall', 'https://tours.asu.edu/tempe/ross-blakley-hall'], build: rossBlakley },
  { ids: [56415], name: 'Social Sciences', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Social_Sciences_Building_(Arizona_State_University)'], build: socialSciences },
  { ids: [56412], name: 'Farmer Education Building', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Farmer_Education_Building'], build: farmer },
  { ids: [28822195], name: 'Payne Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Payne_Hall'], build: payne },
  { ids: [28822055], name: 'Student Services', match: 'matched', refs: ['https://tours.asu.edu/tempe/student-services-building', 'https://commons.wikimedia.org/wiki/Category:Student_Services_Building_(Arizona_State_University)'], build: studentServices },
  { ids: [28822089], name: 'Interdisciplinary A', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Interdisciplinary_A_(Arizona_State_University)'], build: interA },
  { ids: [28822061], name: 'Interdisciplinary B', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Interdisciplinary_B_(Arizona_State_University)'], build: interB },
  { ids: [28822011], name: 'Discovery Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Discovery_Hall_(Arizona_State_University)'], build: discovery },
  { ids: [28822110], name: 'Moeur Building', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:B._B._Moeur_Activity_Building'], build: moeur },
  { ids: [28822889], name: 'Matthews Center', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Matthews_Center_(Arizona_State_University)'], build: matthewsCenter },
  { ids: [28822867], name: 'Matthews Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Matthews_Hall_(Arizona_State_University)'], build: matthewsHall },
  { ids: [28822716], name: 'West Hall', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:West_Hall_(Arizona_State_University)', 'https://tours.asu.edu/tempe/west-hall'], build: westHall },
  { ids: [28822719], name: 'Dixie Gammage Hall', match: 'matched', refs: ['https://tours.asu.edu/tempe/dixie-gammage-hall'], build: dixie },
  { ids: [28822944], name: 'Lyceum Theatre', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Lyceum_Theatre_(Arizona_State_University)'], build: lyceum },
  { ids: [28822660], name: 'Danforth Chapel', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Danforth_Meditation_Chapel_(Arizona_State_University)'], build: danforth },
]
