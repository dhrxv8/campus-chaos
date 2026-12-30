// Sports halls east of the stadium: Mullett Arena, the practice dome, Weatherup Center, Performing & Media Arts.
import { M, faces } from './kit.js'
import { cleared } from '../../../geo/additions.js'
import { decks, solar, gable } from './arts.js'
import { hip } from './mill.js'
import { elevation } from '../../../geo/navigation.js'
const each = (ids, rows, fn) => { for (const id of ids) for (const row of rows[id] || []) fn(row, id) }
const pick = (i, list) => list[Math.floor((Math.sin(i * 91.7 + 3.1) * 0.5 + 0.5) * 9973) % list.length]
const at = (e, x) => (x - e.a[0]) / e.t[0]

// Mullett Arena. Photo of the south side, October 2022: brick foot, two fields of upright metal panels in
// white, greys and taupe, a green window ribbon between red lines, and a red-framed entrance block with a
// taupe screen and a video wall over recessed glass doors.
const mullett = 1125289643
function arena(k, rows) {
  const white = 0xe6e2d9, red = 0x8f2a2e, brick = 0x94776a, taupe = 0x7d7068, shades = [white, white, white, 0xc4c3bf, 0xc4c3bf, 0x97958f, taupe]
  each([mullett], rows, (row) => k.tower(row, () => [
    { h: 2.1, mat: 'brick', hex: brick }, { h: 0.55, type: 'curtain', col: 2.4, rows: 1, frame: 0x4b5553, tint: 0x8fb3a8 }, { h: 2.6, mat: 'ribbed', hex: white },
    { h: 0.18, mat: 'paint', hex: red }, { h: 1.7, type: 'curtain', col: 2.2, rows: 1, frame: 0x3e4644, tint: 0xa9d6c2 }, { h: 0.18, mat: 'paint', hex: red }, { mat: 'paint', hex: white }],
  { roof: 0xf2f1ec, parapet: { h: 0.35, w: 0.3, hex: 0xcfccc4 } }))
  const sides = k.edges.filter((e) => e.id === mullett)
  for (const e of sides) {
    // Panels between 0.9 and 2 m wide.
    for (let u = 0, i = Math.round(e.a[0] + e.a[1]); u < e.l; i++) {
      const w = (pick(i * 3 + 1, [0.9, 1.4, 1.4, 2])) * M, v = Math.min(e.l, u + w), hex = pick(i, shades)
      k.face(e, u, v, e.y0 + 2.65 * M, e.y0 + 5.25 * M, 'paint', hex, 0.02); k.face(e, u, v, e.y0 + 7.31 * M, e.y1, 'paint', hex, 0.02)
      k.on(e, v, (e.y0 + 7.31 * M + e.y1) / 2, 0.03, 0.03, e.y1 - e.y0 - 7.31 * M, 0.04, 0x8b8983, 'f'); u = v
    }
  }
  const s = sides.filter((e) => faces(e) === 'S').sort((a, b) => b.l - a.l)[0], y = (h) => s.y0 + h * M, X0 = 1132.7, L = 28, O = 0.45
  const span = (a, b) => { const p = at(s, X0 + a * L), q = at(s, X0 + b * L); return [(p + q) / 2, Math.abs(q - p)] }
  const slab = (a, b, h0, h1, out, hex, faces_ = 'frltu') => { const [u, w] = span(a, b); k.on(s, u, (y(h0) + y(h1)) / 2, out / 2, w, y(h1) - y(h0), out, hex, faces_) }
  slab(0, 1, 3.9, 14.3, O, red)
  { const [u, w] = span(0, 0.529); k.face(s, u - w / 2, u + w / 2, y(7.3), y(14.55), 'ribbed', taupe, O + 0.14); slab(0, 0.529, 7.3, 14.55, O + 0.13, taupe) }
  slab(0.57, 0.782, 4.4, 14.5, O + 0.06, white); { const [u] = span(0.676, 0.676); for (const d of [-0.33, 0, 0.33]) k.on(s, u + d * 0.212 * L, (y(4.4) + y(14.5)) / 2, O + 0.07, 0.03, y(14.5) - y(4.4), 0.03, 0xb9b5ac, 'f') }
  { const [u, w] = span(0.79, 1); k.face(s, u - w / 2 + 0.7, u + w / 2 - 0.1, y(8.2), y(14.2), 'ribbed', taupe, O + 0.02) }
  // Window ribbon through the red band, video wall and name.
  { const [u, w] = span(0.01, 0.468), n = 14; for (let i = 0; i < n; i++) { const a = u - w / 2 + (i * w) / n; k.glazed(s, a + 0.05, a + w / n - 0.05, y(5.5), y(6.9), O + 0.02, 0xa9d6c2, i) } }
  { const [u, w] = span(0.1, 0.3); k.on(s, u, y(11.1), O + 0.3, w + 0.3, 5.3 * M, 0.3, 0x24262a); k.face(s, u - w / 2, u + w / 2, y(8.7), y(13.5), 'paint', 0xb3222b, O + 0.46); k.sign(s, u, y(11.1), O + 0.47, w * 0.8, 1.5, 'GAME NIGHT', '#ffffff', '#a81e2a') }
  { const [u, w] = span(0.365, 0.485); k.sign(s, u, y(10.6), O + 0.2, w, 1.9, 'MULLETT ARENA', '#f2f0ea', '#33363b') }
  // Glass lobby set back under the red block, with a long thin canopy.
  { const [u, w] = span(0.03, 1), n = 22; k.on(s, u, y(1.95), 0.02, w, 3.9 * M, 0.04, 0x2c3032, 'f'); for (let i = 0; i < n; i++) { const a = u - w / 2 + (i * w) / n; k.glazed(s, a + 0.04, a + w / n - 0.04, y(0.1), y(3.7), 0.06, 0x9fb8b6, i); if (i % 3 === 0) k.on(s, a, y(1.9), 0.3, 0.18, 3.8 * M, 0.18, 0x55595a) }
    k.on(s, u, y(4.05), 1.5, w + 0.8, 0.22, 3, 0x8d8a86, 'frltub'); for (let i = 0; i <= 5; i++) { const p = k.P(s, u - w / 2 + (i * w) / 5, 0, 2.7); k.post(p[0], p[2], elevation(p[0], p[2]) - 0.1, y(4), 0.1, 0x6b6d6e, 8) } }
  // Raised roof over the rink, from the June 2025 aerial.
  k.box(1133.8, s.y1 + 0.9, 620.8, 44.6, 1.8, 35.6, 0xeceae4)
  for (const [x, z, w, d] of [[1121, 599.8, 7, 1.6], [1132.5, 599.8, 7, 1.6], [1109.5, 620, 1.4, 4], [1109.5, 636.5, 1.4, 4], [1157.6, 627, 1.6, 5], [1157.6, 609.5, 1.6, 6]]) k.box(x, s.y1 + 0.6, z, w, 1.2, d, 0xc9c8c3)
}

// Practice dome. Its builder lists 225 by 460 feet and 66 feet high, held up by air. Street photo November 2025.
const dome = 30421119
function bubble(k) {
  const x0 = 1280.8, x1 = 1367.8, z0 = 709.3, z1 = 752.5, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, a = (x1 - x0) / 2, b = (z1 - z0) / 2, H = 20.1 * M, base = elevation(cx, cz) - 0.1
  const P = (u, v) => [cx + u * a, base + H * Math.sqrt(Math.max(0, (1 - Math.abs(u) ** 4.5) * (1 - v * v))), cz + v * b]
  const U = 56, V = 28, us = Array.from({ length: U + 1 }, (_, i) => { const t = -1 + (2 * i) / U; return Math.sin((t * Math.PI) / 2) * 0.5 + t * 0.5 }), vs = Array.from({ length: V + 1 }, (_, i) => -Math.cos((i / V) * Math.PI))
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) k.quad('paint', P(us[i], vs[j + 1]), P(us[i + 1], vs[j + 1]), P(us[i + 1], vs[j]), P(us[i], vs[j]), 0xf3f3f0, [0, 0, 1, 1], 1)
  // Seams between the fabric strips: over the middle from side to side, and up the two rounded ends.
  const seam = (f, n) => { for (let j = 0; j < n; j++) { const q = [f(j / n, 1), f((j + 1) / n, 1), f((j + 1) / n, -1), f(j / n, -1)]; for (const r of [q, [...q].reverse()]) k.quad('paint', ...r.map(([u, v]) => { const p = P(u, v), d = [(p[0] - cx) / a, (p[2] - cz) / b]; return [p[0] + d[0] ** 5 * 0.06, p[1] + 0.035, p[2] + d[1] * 0.05] }), 0xb4b6b8, [0, 0, 1, 1], 1) } }
  for (let i = 3; i < 26; i++) seam((t, s) => [-1 + i / 14 + s * 0.0009, -Math.cos(t * Math.PI)], 24)
  for (const side of [-1, 1]) for (let i = 1; i < 12; i++) seam((t, s) => [side * (1 - 0.215 * (1 - Math.cos((t * Math.PI) / 2))), -1 + i / 6 + s * 0.0018], 10)
  // Entrance locks on the north side, block wall and plant yard on Rural Road.
  for (const [x, z, w, d] of [[1317.8, 707.5, 3.4, 5], [1361.5, 705.8, 3.4, 7]]) k.box(x, base + 1.4, z, w, 2.8, d, 0xeeeeea)
  const tan = 0xb79a80; k.box(1277.2, base + 0.95, 731, 0.4, 2.1, 27, tan); k.box(1277.4, base + 1.45, 709, 5, 3, 7, 0xbfa18a)
  for (const z of [717.8, 738]) k.box(1276.95, base + 0.95, z, 0.12, 1.9, 1, 0x7a2f33)
}

// Weatherup Center. Photo of the south entrance: dark standing-seam metal in the middle, tall glass with
// uneven bars over a red canopy, and practice courts behind stepped planes of dark brown block.
const weatherup = 257009022
function courts(k, rows) {
  const metal = 0x5d6166, block = 0x6f5a4e, mid = (e) => e.a[0] + (e.t[0] * e.l) / 2, wing = (e) => mid(e) < 1403.85 || mid(e) > 1426.85
  each([weatherup], rows, (row) => k.tower(row, (e) => wing(e) ? { mat: 'block', hex: block } : { mat: 'ribbed', hex: metal }, { roof: 0xe9e6de, parapet: { h: 0.5, w: 0.3 }, plinth: 0x5d5148 }))
  for (const e of k.edges.filter((q) => q.id === weatherup && !q.level)) {
    const y = (h) => e.y0 + h * M, side = faces(e)
    if (wing(e) && e.l > 12) { // stepped planes with a slot of glass between each pair
      const n = 4, w = e.l / n, west = mid(e) < 1410
      for (let i = 0; i < n; i++) {
        const x = west ? n - 1 - i : i, along = e.t[0] > 0 ? x : n - 1 - x, out = 1.5 - i * 0.42, top = e.y1 + 0.75 - i * 0.22, u = (along + 0.5) * w
        k.on(e, u, (e.y0 - 0.3 + top) / 2, out / 2, w - 0.5, top - e.y0 + 0.3, out, block, 'rltb'); k.face(e, u - w / 2 + 0.25, u + w / 2 - 0.25, e.y0 - 0.3, top, 'block', block, out)
        k.glazed(e, u + w / 2 - 0.25, u + w / 2 + 0.2, y(0.5), y(9.8), 0.03, 0x8fa9b4, i)
      }
    }
    if (!wing(e) && (side === 'S' || side === 'N') && e.l > 4) {
      const rib = (u0, u1, h0, h1) => { const n = Math.max(1, Math.round((u1 - u0) / 0.8)); k.on(e, (u0 + u1) / 2, (y(h0) + y(h1)) / 2, 0.03, u1 - u0 + 0.12, y(h1) - y(h0) + 0.12, 0.06, 0xb9bcbc, 'frltu'); for (let i = 0; i < n; i++) k.glazed(e, u0 + (i * (u1 - u0)) / n + 0.04, u0 + ((i + 1) * (u1 - u0)) / n - 0.04, y(h0), y(h1), 0.075, 0xa9c4c2, i) }
      if (e.l < 10) { rib(0.5, e.l - 0.5, 6, 7.4); rib(e.l * 0.2, e.l - 0.5, 0.3, 2.8) }
      if (side === 'S' && e.l > 10) {
        const c = at(e, 1413.6), w = 6.6, u0 = c - w / 2, U = [0, 0.09, 0.15, 0.27, 0.33, 0.45, 0.52, 0.6, 0.72, 0.78, 0.9, 1]
        for (let r = 0; r < 3; r++) for (let i = 0; i < U.length - 1; i++) k.glazed(e, u0 + U[i] * w, u0 + U[i + 1] * w, y(3 + r * 2.7), y(5.7 + r * 2.7), 0.05, 0xb5cdd2, i, r)
        for (const [i, t] of U.entries()) k.on(e, u0 + t * w, y(7), 0.08, i % 3 ? 0.05 : 0.09, 8.1 * M, 0.16, 0xc3c8c9)
        for (const h of [3, 5.7, 8.4, 11.05]) k.on(e, c, y(h), 0.08, w, 0.06, 0.14, 0xc3c8c9)
        for (let i = 0; i < 8; i++) { k.glazed(e, u0 + (i * w) / 8 + 0.05, u0 + ((i + 1) * w) / 8 - 0.05, y(0.1), y(2.6), 0.05, 0x7d8c86, i); k.on(e, u0 + (i * w) / 8, y(1.35), 0.07, 0.09, 2.7 * M, 0.12, 0xe4e4e0) }
        k.on(e, c + 1, y(2.95), 0.9, w + 3.4, 0.24, 1.8, 0x9c3b35, 'frltub'); rib(at(e, 1420.6) - (e.t[0] > 0 ? 2.7 : 0), at(e, 1420.6) + (e.t[0] > 0 ? 0 : 2.7), 6, 7.4)
        for (const [x, z, l] of [[1410.6, 757.6, 2], [1418.6, 757.4, 1.8]]) k.box(x, elevation(x, z) + 0.2, z, l, 0.4, 0.45, 0x8f7e6d)
      }
    }
  }
  for (let i = 0; i < 9; i++) { const x = 1415 + i * 1.5, z = 761.2, g = elevation(x, z); k.post(x, z, g - 0.05, g + 0.5, 0.07, 0x26272a, 8) }
  const top = k.edges.find((e) => e.id === weatherup).y1; for (const [x, z, w, d] of [[1416, 744, 14, 3.4], [1412, 748, 5, 2.4], [1420.5, 748, 6, 2.4]]) k.box(x, top + 0.8, z, w, 1.6, d, 0xbdbcb6)
}

// Performing & Media Arts at 970 East University. Street photo November 2025: orange-red brick arcade with
// low arches, dark glass behind, and a tall brown ribbed fascia.
const media = 30421445
function mediaArts(k, rows) {
  const brick = 0xb56a4c, brown = 0x8a7565, dark = 0x2f3436
  each([media], rows, (row) => k.tower(row, (e) => faces(e) === 'W' && e.l > 20 ? [{ mat: 'brick', hex: brick }] : [
    { type: 'open', mat: 'brick', hex: brick, bay: 4.9, rows: 1, win: { w: 3.6, h: 1.5, sill: 1, in: 0.5, cols: 2, frame: dark, tint: 0x6e7b80 } }],
  { main: (k.y = Math.max(...row[1][0].map((p) => elevation(...p)))) + 4 * M, tiers: [], roof: 0xeeece6, parapet: { h: 1, w: 0.5, out: 0.35, hex: brown }, plinth: 0xb5a593 }))
  const g = k.y
  for (const e of k.edges.filter((q) => q.id === media)) {
    k.face(e, -0.2, e.l + 0.2, e.y1, e.y1 + 1 * M, 'ribbed', brown, 0.24)
    if (faces(e) !== 'W' || e.l < 20) continue
    // Covered walk behind the arches: dark wall set in, then piers and arch heads in front.
    const n = 5, b = e.l / n, d = 2.2 * M, y = (h) => e.y0 + h * M, pier = 0.95 * M
    for (let i = 0; i < n; i++) {
      const a = i * b + pier / 2, c = (i + 1) * b - pier / 2, w = c - a, door = i === 1, N = 12
      const arch = (t) => 2.35 + 0.65 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))
      for (let j = 0; j < N; j++) { const p = j / N, q = (j + 1) / N; k.quad('wall brick', k.P(e, a + p * w, y(arch(p)), d), k.P(e, a + q * w, y(arch(q)), d), k.P(e, a + q * w, y(4), d), k.P(e, a + p * w, y(4), d), brick, [(a + p * w) / 1.95, y(arch(p)) / 1.95, (a + q * w) / 1.95, y(4) / 1.95], 1)
        k.quad('paint', k.P(e, a + p * w, y(arch(p)), d - 0.5), k.P(e, a + q * w, y(arch(q)), d - 0.5), k.P(e, a + q * w, y(arch(q)), d), k.P(e, a + p * w, y(arch(p)), d), 0x9c5b42, [0, 0, 1, 1], 0.75) }
      for (let j = 0; j < 3; j++) { const u0 = a + (j * w) / 3 + 0.08, u1 = a + ((j + 1) * w) / 3 - 0.08; k.glazed(e, u0, u1, y(door ? 0.1 : 1.05), y(2.75), 0.03, 0x66737a, i, j); k.on(e, u1 + 0.08, y(1.9), 0.05, 0.08, 1.9 * M, 0.08, dark) }
    }
    for (let i = 0; i <= n; i++) { const u = Math.min(e.l - pier / 2, Math.max(pier / 2, i * b)); k.face(e, u - pier / 2, u + pier / 2, y(0) - 0.3, y(4), 'brick', brick, d); k.on(e, u, y(2) - 0.15, d - pier / 2, pier, 4 * M + 0.3, pier, brick, 'rlb') }
    k.quad('paint', k.P(e, 0, e.y1, 0), k.P(e, e.l, e.y1, 0), k.P(e, e.l, e.y1, d), k.P(e, 0, e.y1, d), 0xbfa58f, [0, 0, 1, 1], 0.7)
    k.face(e, -0.2, e.l + 0.2, e.y1, e.y1 + 1 * M, 'ribbed', brown, d + 0.24); k.on(e, e.l / 2, e.y1 + 0.5 * M, d / 2 + 0.12, e.l + 0.4, M, d + 0.22, brown, 'rltu')
    k.sign(e, b * 1 - 0.1, y(2.9), d + 0.02, 1.1, 0.45, '970', '#3a2f2a', '#b56a4c')
  }
  // Pent roof that climbs from the arcade to the hall behind it.
  const top = g + 7.3 * M, lo = g + 4.6 * M; k.box(1372.2, (g + 4 * M + top) / 2, 838.7, 19.6, top - g - 4 * M, 31.6, 0xe6e3dc)
  k.quad('wall ribbed', [1353.4, lo, 854.6], [1362.4, top, 852], [1362.4, top, 832], [1353.4, lo, 830], brown, [0, 0, 15, 4], 0.9)
  for (const [x, z] of [[1369, 829], [1376, 831], [1369, 838], [1376, 840], [1369, 847], [1376, 849]]) k.box(x, top + 0.4, z, 1.6, 0.9, 1.6, 0xb9b8b2)
}

// Rural Road and Stadium garages. Street photos October 2025 and April 2013: rose-tan concrete rails with
// ribbed joints on grey columns, and a steel frame of solar panels high over the top deck.
const rural = 28878477, stadium = 28769223
function openDecks(k, rows) {
  const rose = 0xb98a72, grey = 0xa39d95
  for (const id of [rural, stadium]) {
    const ring = rows[id][0][1][0], b = Math.max(...ring.map((p) => elevation(...p))), s = 3.15 * M
    for (const e of decks(k, id, ring, b, 3, 3.15, { hex: rose, colHex: grey, col: 9.5 })) {
      const n = Math.max(1, Math.round(e.l / (9.5 * M)))
      for (let j = 1; j <= 3; j++) for (let i = 0; i <= n; i++) for (const d of [-0.16, 0.16]) k.on(e, Math.min(e.l - 0.2, Math.max(0.2, (i * e.l) / n)) + d, b + j * s + 0.11, 0.05, 0.2, 1.34, 0.14, 0xa87a63, 'frltu')
    }
    if (id === stadium) continue // its canopy is one of the mapped shade roofs
    const y = b + 3 * s; k.box(1196.1, y + 0.03, 1242.5, 2.8, 0.04, 73, 0x3d3a37)
    solar(k, 1161.3, 1225.2, 1194.2, 1291, y, 3, 0x8e8f8f, 26, 'x', true); solar(k, 1199, 1195.3, 1230.4, 1291, y, 3, 0x8e8f8f, 38, 'x', true)
  }
}

// University Services. Street photo of the north side, February 2019: grey-beige cast panels about 7.7 m
// wide with dark joints, one long window upstairs and two below, darker paint round the ground floor.
const services = 30408132
function universityServices(k, rows) {
  const pale = 0xbdb3a2, dark = 0x978d80, frame = 0xc9ccca, tint = 0x57646e
  each([services], rows, (row) => k.tower(row, () => [
    { h: 4.3, type: 'open', mat: 'render', hex: pale, bay: 3.85, rows: 1, margin: 0.2, win: { w: 2.7, h: 2, sill: 0.95, in: 0.2, cols: 2, frame, tint } },
    { type: 'open', mat: 'render', hex: pale, bay: 7.7, rows: 1, margin: 0.2, win: { w: 5.7, h: 1.75, sill: 1.05, in: 0.25, cols: 4, frame, tint } }], { roof: 0xc3c6b8, parapet: { h: 0.35, w: 0.3 } }))
  for (const e of k.edges.filter((q) => q.id === services && q.l > 4)) {
    const y = (h) => e.y0 + h * M, m = 0.2 * M, n = Math.max(1, Math.round((e.l - 2 * m) / (7.7 * M))), b = (e.l - 2 * m) / n
    for (let i = 0; i <= n; i++) { const u = m + i * b; k.on(e, u, (e.y0 + e.y1) / 2, 0.012, 0.07, e.y1 - e.y0, 0.03, 0x6d665c, 'f'); for (const d of [-0.5, 0.5]) if (u + d > 0.4 && u + d < e.l - 0.4) k.face(e, u + d - 0.42, u + d + 0.42, y(0), y(3.1), 'render', dark, 0.014) }
    for (let i = 0; i < n; i++) k.on(e, m + (i + 0.5) * b, y(7.35), 0.02, 5.9 * M, 0.3, 0.05, 0xc9c1b2, 'ftu')
    if (faces(e) === 'N') for (let i = 0; i < n; i += 2) { const u = m + (i + 0.5) * b; k.on(e, u, y(1.2), 0.03, 1.25, 2.4 * M, 0.07, 0xdedfdb); k.glazed(e, u - 0.5, u + 0.5, y(0.15), y(2.25), 0.07, 0x6c7a80, i) }
  }
  const top = k.edges.find((e) => e.id === services).y1
  k.box(1278.5, top + 0.1, 1655, 0.4, 0.2, 62, 0xa9705a); k.box(1306.5, top + 0.1, 1663.2, 56, 0.2, 0.4, 0xa9705a)
  for (let i = 0; i < 6; i++) k.box(1281.5, top + 0.35, 1626 + i * 11.6, 3.6, 0.7, 1.6, 0xd5d6d2); for (let i = 0; i < 5; i++) k.box(1306 + i * 5.8, top + 0.35, 1670.8, 1.7, 0.7, 1.7, 0xd5d6d2)
}

// University Center A. Street photo March 2018: one low storey, a deep plain brick band over dark glass
// set back between square brick piers.
const centerA = 30421459
function universityCenterA(k, rows) {
  const brick = 0xb0674a
  each([centerA], rows, (row) => k.tower(row, (e) => e.l < 3.5 ? [{ mat: 'brick', hex: brick }] : [
    { h: 2.65, type: 'arcade', in: 1.7, lintel: 0.05, mat: 'brick', hex: brick, soffit: 0x9f8a78, col: { every: 5.4, w: 0.75, d: 0.75, hex: brick }, back: { type: 'curtain', col: 1.6, rows: 1, frame: 0x34302d, tint: 0x5c666b } },
    { mat: 'brick', hex: brick }], { roof: 0xeee9df, parapet: { h: 0.12, w: 0.35, hex: 0x8c8078 } }))
  const top = k.edges.find((e) => e.id === centerA).y1
  for (const [x, z, w, d] of [[1484, 847, 13, 3], [1500.5, 866, 3.5, 18], [1490, 888, 15, 6.4], [1477, 871.5, 2.6, 8]]) { k.box(x, top + 0.45, z, w, 0.9, d, 0xe2d6c4); k.box(x, top + 0.91, z, w - 0.8, 0.02, d - 0.8, 0x8f8a83) }
}

// University Center B and C. Street photo July 2018: a mirrored pair of three-storey brick offices with long
// recessed window bands, a shaded ground floor between brick piers, blank stair towers with the house
// number, and round brick drums over curved glass where the two meet.
const centers = [30421471, 257009013]
function universityCenters(k, rows) {
  const brick = 0xb5694b, joint = 0x96543c, frame = 0x3b3431
  each(centers, rows, (row, id) => {
    const first = id === centers[0]
    k.tower(row, (e) => e.l < 6 ? [{ mat: 'brick', hex: brick }] : [
      { h: 3.4, type: 'arcade', in: 2.2, lintel: 0.05, mat: 'brick', hex: brick, soffit: 0x8f6a58, col: { every: 7.8, w: 1.1, d: 0.9, hex: brick }, back: { type: 'curtain', col: 1.7, rows: 1, frame, tint: 0x4f5a60 } },
      { h: 7.4, type: 'open', mat: 'brick', hex: brick, bay: 7.8, rows: 2, margin: 0.4, win: { w: 6.8, h: 1.75, sill: 1.9, in: 0.9, cols: 5, frame, tint: 0x6d7c86, reveal: 0x9c5a41 } },
      { mat: 'brick', hex: brick }], { main: Math.max(...row[1][0].map((p) => elevation(...p))) + 12.4 * M, tiers: [], roof: 0xf1e9dc, parapet: { h: 0.12, w: 0.35, hex: joint } })
    const own = k.edges.filter((e) => e.id === id && !e.level), top = own[0].y1, y0 = own[0].y0
    for (const e of own) for (const h of [3.5, 7.2]) k.on(e, e.l / 2, y0 + h * M, 0.012, e.l, 0.05, 0.02, joint, 'f')
    // Curved glass stair in the gap, brick above it.
    const [x, z] = first ? [1567.4, 874.6] : [1573.9, 874.6], ring = Array.from({ length: 14 }, (_, i) => [x + 2.7 * Math.cos((i * Math.PI) / 7), z + 2.7 * Math.sin((i * Math.PI) / 7)])
    for (const e of k.sides([ring])) { k.zone(e, y0, y0 + 9.6 * M, { type: 'curtain', col: 1.2, rows: 7, frame: 0xd9dcd6, tint: 0x9db0a8 }); k.zone(e, y0 + 9.6 * M, top + 0.2, { mat: 'brick', hex: brick }) }
    k.cap([ring], top + 0.2, 0xf1e9dc)
    // House number on the tower toward University Drive.
    const [tx, tz] = first ? [1540.9, 866.6] : [1602.2, 866.4], t = own.filter((e) => e.l > 2.5 && e.l < 6 && e.n[1] > 0).sort((p, q) => Math.hypot(p.mid[0] - tx, p.mid[1] - tz) - Math.hypot(q.mid[0] - tx, q.mid[1] - tz))[0]
    if (t) k.sign(t, t.l / 2, top - 1, 0.03, 1.9, 0.7, first ? '1130' : '1150', '#e9e2d6', '#b5694b')
  })
}

// San Pablo Hall, the low classroom block beside the dorm. Street photo, undated and soft: tan block, five
// tall slots in the west wall and a deep dark doorway in the south one.
const sanPablo = 30420472
function sanPabloHall(k, rows) {
  const tan = 0xc9a982, dark = 0x33302d
  each([sanPablo], rows, (row) => {
    k.tower(row, () => [{ mat: 'splitblock', hex: tan }], { main: 4.45, tiers: [], roof: 0xd9dad8, parapet: { h: 0.06, w: 0.3, hex: 0xb5956f } })
    for (const e of k.edges.filter((q) => q.id === sanPablo)) {
      if (e.n[0] < -0.7) for (let i = 0; i < 5; i++) { const u = e.l * 0.42 + i * 0.75; k.hole(e, u, u + 0.32, e.y0 + 0.3, e.y0 + 1.65, 0.02, { in: 0.02, cols: 1, frame: dark, tint: 0x3f474b }) }
      if (e.n[1] > 0.9 && e.l > 5) { const u = e.l * 0.72; k.face(e, u, u + 1.7, e.y0, e.y0 + 1.75, 'paint', 0x4a3c31, 0.02); k.hole(e, u + 0.3, u + 1.4, e.y0, e.y0 + 1.45, 0.03, { in: 0.02, cols: 2, frame: dark, tint: 0x4b5357 }) }
      if (e.l > 5) k.on(e, e.l * 0.3, e.y0 + 2.2, 0.08, 0.3, 0.16, 0.16, 0x4a4038)
    }
  })
}

// Northern Chiller Plant beside Tooker. Street photo February 2019: tan block with tall dark windows, and
// above it a high screen of long metal planks in copper, rust, silver and charcoal.
const chiller = 945073158
function chillerPlant(k, rows) {
  const block = 0xa8967d, planks = [0xb5714c, 0xa8603d, 0xc08258, 0x9b5a40, 0xc9b9a6, 0xb8aea2, 0x4a4746, 0x5a5452]
  each([chiller], rows, (row) => {
    const b = Math.max(...row[1][0].map((p) => elevation(...p)))
    k.tower(row, () => ({ mat: 'block', hex: block }), { main: b + 4.7 * M, tiers: [], roof: 0x77736d, parapet: { h: 0.1, hex: 0x4c4a48 } })
    k.cap([row[1][0]], 9.31 * M, 0x77736d)
    for (const e of k.edges.filter((q) => q.id === chiller)) {
      const y0 = b + 4.75 * M, y1 = b + 14.6 * M, n = 32, h = (y1 - y0) / n
      k.on(e, e.l / 2, y0 - 0.06, 0.16, e.l + 0.3, 0.16, 0.34, 0x4c4a48, 'frltub')
      k.quad('paint', k.P(e, e.l, y0, 0.1), k.P(e, 0, y0, 0.1), k.P(e, 0, y1, 0.1), k.P(e, e.l, y1, 0.1), 0x6a6662, [0, 0, 1, 1], 0.8)
      for (let j = 0; j < n; j++) for (let u = -0.1, i = 0; u < e.l + 0.1; i++) {
        const w = pick(j * 7 + i * 3 + Math.round(e.a[0]), [1.5, 2.2, 3, 3.6]) * 0.9, v = Math.min(e.l + 0.1, u + w), c = Math.sin(j * 1.7 + 0.4) > 0.72 && i % 3 ? planks[6 + (i % 2)] : pick(j * 13 + i * 31 + Math.round(e.a[1]), planks.slice(0, 6))
        k.face(e, u + 0.012, v - 0.012, y0 + j * h + 0.012, y0 + (j + 1) * h - 0.008, 'paint', c, 0.22); u = v
      }
      k.face(e, -0.1, e.l + 0.1, y0, y1, 'paint', 0x46413e, 0.21)
      // Windows in the block foot, four panes high.
      for (const t of e.l > 9 ? [0.12, 0.4, 0.68, 0.9] : [0.82]) { const u = e.l * t; k.on(e, u, b + 2.2 * M, 0.02, 1.16, 4.2 * M, 0.05, 0x33383b, 'f'); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) k.glazed(e, u - 0.54 + i * 0.55, u - 0.02 + i * 0.55, b + (0.2 + j * 1.02) * M, b + (1.16 + j * 1.02) * M, 0.05, 0x56646a, i, j) }
    }
    k.box(921, 13.65 * M, 824.5, 4.2, 8.7 * M, 3.7, 0xd2d4d2, -0.8)
    k.box(917, 10.3 * M, 820, 6.6, 2 * M, 3.7, 0xe6e6e2, -0.8)
  })
}

// Central Plant South. Street photo November 2025: tan block with one rose band, a rolling door in the notch.
const plantSouth = 30408166
function southPlant(k, rows) {
  const tan = 0xb8a48f, rose = 0xa9765f
  each([plantSouth], rows, (row) => k.tower(row, () => [{ h: 4, mat: 'block', hex: tan }, { h: 0.8, mat: 'block', hex: rose }, { mat: 'block', hex: tan }], { roof: 0xc8ccca, parapet: { h: 0.12, w: 0.3 } }))
  const e = k.edges.find((q) => q.id === plantSouth && faces(q) === 'N' && q.l > 6 && q.l < 8 && q.a[1] > 1683); if (!e) return
  const y = (h) => e.y0 + h * M; k.on(e, e.l * 0.42, y(1.7), 0.03, 3, 3.4 * M, 0.08, 0x8b9293); for (let i = 1; i < 14; i++) k.on(e, e.l * 0.42, y(i * 0.24), 0.08, 2.9, 0.03, 0.02, 0x74797a, 'f')
  k.on(e, e.l * 0.84, y(1.1), 0.03, 0.65, 2.2 * M, 0.08, 0x6f5a4a)
}

// Engineering Annex. No street photo shows it. Concrete floors and a pale blue roof read from the aerial.
const annex = 29216442
function engineeringAnnex(k, rows) {
  each([annex], rows, (row) => k.tower(row, (e) => e.l > 12 ? [{ type: 'open', mat: 'concrete', hex: 0xb9ad9b, bay: 2.4, storeys: 2, storey: 3.6, win: { w: 1.9, h: 1.9, sill: 0.9, in: 0.25, cols: 2, frame: 0xcfcac0, tint: 0x6d7474 }, bands: { at: 'floor', h: 0.35, out: 0.15, hex: 0xc4baa9 } }, { mat: 'concrete', hex: 0xb9ad9b }] : [{ mat: 'concrete', hex: 0xb9ad9b }], { roof: 0xb4c4c6, parapet: { h: 0.25, w: 0.7, hex: 0xeae4d6 } }))
}

// Metal training halls and service sheds. Gymnastics and wrestling follow a street photo of February 2019:
// white corrugated walls, low green gables, brick-red doors and a white sail between them.
const wrestling = 30421249, gymnastics = 30421241, performance = 30420981, materials = 942159628, grounds = 942159626, locker = 30420830
const extent = (ring) => { const x = ring.map((p) => p[0]), z = ring.map((p) => p[1]); return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)] }
function sheds(k, rows) {
  const white = 0xe9eaea, green = 0x8fb795, red = 0x9c3f3c, low = { h: 0.01, w: 0.02, out: 0, hex: 0xd5d6d4 }, shed = (id, eave, wall, zones) => {
    const row = rows[id][0], b = Math.max(...row[1][0].map((p) => elevation(...p)))
    k.tower(row, zones || (() => ({ mat: 'ribbed', hex: wall })), { main: b + eave * M, tiers: [], roof: wall, parapet: low })
    return [b, ...extent(row[1][0]), k.edges.filter((e) => e.id === id)]
  }
  const leaf = (e, u, w, h, hex) => { k.on(e, u, e.y0 + (h * M) / 2, 0.02, w, h * M, 0.06, 0xd5d6d4, 'frlt'); k.face(e, u - w / 2 + 0.05, u + w / 2 - 0.05, e.y0 + 0.02, e.y0 + (h - 0.1) * M, 'paint', hex, 0.06) }
  {
    const eave = 3.74
    const [b, x0, z0, x1, z1, es] = shed(wrestling, eave, white), s = es.find((e) => faces(e) === 'S')
    gable(k, x0, z0, x1, z1, 'z', b + eave * M, 2.2 * M, { tile: green, wall: white, mat: 'ribbed', over: 0.15 })
    leaf(s, s.l * 0.72, 1.2, 2.3, red); k.on(s, s.l * 0.3, s.y0 + 1.9 * M, 0.03, 3.2, 0.75, 0.05, 0x3f4649); k.glazed(s, s.l * 0.3 - 1.5, s.l * 0.3 + 1.5, s.y0 + 1.55 * M, s.y0 + 2.3 * M, 0.06, 0x66757b, 3)
  }
  {
    const eave = 6.1
    const [b, x0, z0, x1, z1, es] = shed(gymnastics, eave, white), w = es.find((e) => faces(e) === 'W')
    gable(k, x0, z0, x1, z1, 'x', b + eave * M, 3 * M, { tile: green, wall: white, mat: 'ribbed', over: 0.15 })
    leaf(w, w.l * 0.42, 2.2, 2.6, 0x6b777c); leaf(w, w.l * 0.75, 1.1, 2.3, red)
    // Shade sail of the entrance court, from the June 2025 aerial.
    const y = elevation(1402, 651), P = [[1395.4, 647.4, 2.9], [1399.3, 645.3, 3.5], [1408.2, 652, 2.9], [1407.2, 656.2, 3.3], [1401.3, 656.6, 2.7], [1396.6, 652.4, 3.3]], c = [1402, y + 2.6, 651.6]
    P.forEach(([x, z, h], i) => {
      k.post(x, z, y, y + h, 0.07, 0x9aa09f); const [X, Z, H] = P[(i + 1) % 6], m = [(x + X) / 2 * 0.86 + c[0] * 0.14, y + (h + H) / 2 - 0.25, (z + Z) / 2 * 0.86 + c[2] * 0.14]
      for (const [p, q] of [[[x, y + h, z], m], [m, [X, y + H, Z]]]) { k.quad('paint', p, q, c, c, 0xf1f1ee); k.quad('paint', q, p, c, c, 0xd9dcdc) }
    })
  }
  { // Sun Devil Sports Performance: only its roofs could be seen, over the hedge and from the air.
    const eave = 3.6, [b, x0, z0, x1, z1] = shed(performance, eave, 0xd9d6cd)
    const end = 1420.4, south = 790.8, ridge = 779.8, wall = 0xd3d2ca, over = 0.15
    const foot = b + eave * M, roofHeight = (z) => (9.43 - 0.024 * (z - ridge) ** 2) * M
    // The survey shows a curved roof that falls more steeply on the longer south side.
    const profile = [z0, 777, ridge, 782, 784, 786, 788, south]
    const cuts = [z0 - over, ...profile, south + over]
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], c = cuts[i], y = roofHeight(a), Y = roofHeight(c)
      k.slope([[x0 - over, y, a], [end + over, y, a], [end + over, Y, c], [x0 - over, Y, c]], 'ribbed', 0xb7beb8)
    }
    for (const e of k.sides([[[x0, z0], [end, z0], [end, south], [x0, south]]])) {
      if (e.t[1] === 0) k.face(e, 0, e.l, foot, roofHeight(e.a[1]), 'ribbed', wall)
      else {
        const top = profile.map((z) => [Math.abs(z - e.a[1]), roofHeight(z)]).sort((a, b) => b[0] - a[0])
        k.poly(e, [[0, foot], [e.l, foot], ...top], 'ribbed', wall)
      }
    }
    k.box((end + x1) / 2, foot + 0.015, (z0 + z1) / 2, x1 - end - 0.4, 0.04, z1 - z0 - 0.6, 0xf2f0ea)
  }
  { // Material Services: long white shed, street photo of November 2025 from the south.
    const [b, x0, z0, x1, z1, es] = shed(materials, 4.7, 0xe4e4df), s = es.find((e) => faces(e) === 'S'), at = (x) => (x - s.a[0]) / s.t[0]
    gable(k, x0, z0 + 0.4, x1, z1 - 0.4, 'x', b + 4.7 * M, 0.7 * M, { tile: 0xc3cbc9, wall: 0xe4e4df, mat: 'ribbed', over: 0.1 })
    for (const [x, w] of [[1272, 13], [1303, 9.6]]) { k.on(s, at(x), b + 3.4 * M, 1.3, w, 0.12, 2.6, 0xd9dddb, 'frltub'); for (const d of [-1, 1]) { const p = k.P(s, at(x + d * (w / 2 - 0.2)), 0, 2.5); k.post(p[0], p[2], b, b + 3.4 * M, 0.07, 0xa7acab) } }
    for (const x of [1284, 1300, 1306, 1314]) leaf(s, at(x), 2.6, 3, 0xaeb3b2); leaf(s, at(1270), 1.1, 2.2, 0x5f6a6e)
    for (let i = 0; i < 6; i++) k.box(1268 + i * 9.4, b + 5.8 * M, 1724 + (i % 2) * 4, 1.4, 0.8, 1.2, 0xb8bbb8)
  }
  { // Grounds Maintenance: tan walls under a grey shingled hip roof, street photo of November 2025.
    const [b, x0, z0, x1, z1] = shed(grounds, 3.12, 0xc9bda3), o = 0.7
    k.box((x0 + x1) / 2, b + 3.14 * M, (z0 + z1) / 2, x1 - x0 + 2 * o, 0.12, z1 - z0 + 2 * o, 0x5b554d); hip(k, x0 - o, z0 - o, x1 + o, z1 + o, b + 3.18 * M, 2.08 * M, 0x7b7872)
  }
  // North Locker, from the aerial only: brown roof and a pale canopy along the inner curve.
  const row = rows[locker][0]; k.tower(row, () => ({ mat: 'block', hex: 0xb7a48e }), { main: 6.77 * M, tiers: [], roof: 0x7d6e6b, parapet: { h: 0.25, w: 0.4, hex: 0x6d5f5b } })
  const side = k.side(locker, 180), y = side.y0
  k.on(side, side.l / 2, y + 2.1, 0.94, side.l + 0.3, 0.17, 2, 0xe4decc, 'frltu')
  for (const t of [0.04, 0.32, 0.68, 0.96]) k.on(side, side.l * t, y + 0.9, 1.7, 0.14, 2.3, 0.14, 0xa99682, 'fbrl')
  for (const t of [0.18, 0.5, 0.82]) {
    k.on(side, side.l * t, y + 0.75, 0.03, 1.9, 1.5, 0.08, 0x4c4441)
    for (const d of [-0.44, 0.44]) k.glazed(side, side.l * t + d - 0.4, side.l * t + d + 0.4, y + 0.27, y + 1.43, 0.08, 0x596a71, 0, 0)
  }
}

export const buildings = [
  { ids: [wrestling, gymnastics, performance, materials, grounds, locker], name: 'Gymnastics, wrestling and service sheds', match: 'approximate', refs: ['https://cfo.asu.edu/wrestling-training-facility', 'https://cfo.asu.edu/womens-gymnastics-training-facilities', 'https://thesundevils.com/facilities-venues/sun-devil-sports-performance-center', 'https://portal.opentopography.org/usgsDataset?dsid=AZ_MaricopaPinal_1_2020'], build: sheds },
  { ids: cleared, name: 'Cleared lots', match: 'matched', refs: [], build() {} },
  { ids: [chiller], name: 'Northern Chiller Plant', match: 'matched', refs: [], build: chillerPlant },
  { ids: [plantSouth], name: 'Central Plant South', match: 'matched', refs: [], build: southPlant },
  { ids: [annex], name: 'Engineering Annex', match: 'approximate', refs: [], build: engineeringAnnex },
  { ids: [rural, stadium], name: 'Rural Road and Stadium garages', match: 'matched', refs: [], build: openDecks },
  { ids: [services], name: 'University Services', match: 'matched', refs: [], build: universityServices },
  { ids: [centerA], name: 'University Center A', match: 'matched', refs: [], build: universityCenterA },
  { ids: centers, name: 'University Center B and C', match: 'matched', refs: [], build: universityCenters },
  { ids: [sanPablo], name: 'San Pablo Hall', match: 'approximate', refs: [], build: sanPabloHall },
  { ids: [mullett], name: 'Mullett Arena', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/File:Mullett_Arena_South_Entrance.jpg'], build: arena },
  { ids: [dome], name: 'Verde Dickey Dome', match: 'matched', refs: ['https://yeadondomes.com/?p=469'], build: bubble },
  { ids: [weatherup], name: 'Weatherup Center', match: 'matched', refs: ['https://www.mortenson.com/projects/arizona-state-university-weatherup-center'], build: courts },
  { ids: [media], name: 'Performing & Media Arts', match: 'matched', refs: [], build: mediaArts },
]
