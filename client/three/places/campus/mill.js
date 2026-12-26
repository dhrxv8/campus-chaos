// Mill Avenue landmarks, rebuilt from published photographs on the surveyed outlines and heights:
// the 5th Street corner with its turret and porches, the 1890s brick fronts, Hayden Square,
// the Brickyard and the Centerpoint offices. Shop names come from the game's own place list.
import { M, faces } from './kit.js'
const wiki = 'https://commons.wikimedia.org/wiki/File:'
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
// A run seen from outside, left end first.
const run = (a, d) => { const l = Math.hypot(d[0] - a[0], d[1] - a[1]), t = [(d[0] - a[0]) / l, (d[1] - a[1]) / l]; return { a, d, l, t, n: [-t[1], t[0]] } }
const block = (k, id, ring, main, zones, o = {}) => { const from = k.edges.length; k.tower([id, [ring], 5], zones, { main, tiers: [], ...o }); return k.edges.slice(from) }
const on = (list, side) => list.filter((e) => faces(e) === side).sort((a, b) => b.l - a.l)[0]

// Wall-coloured corners that turn the top of a square opening into an arch, with a raised ring.
function arch(k, e, u0, u1, y1, hex, mat = 'brick', { rise = 1, ring, w = 0.012 } = {}) {
  const r = (u1 - u0) / 2, c = u0 + r, R = r * rise, N = 8
  for (let i = 0; i < N; i++) {
    const f = (t) => { const a = Math.PI * (1 - t / N); return [c + r * Math.cos(a), y1 - R + R * Math.sin(a)] }, [p, q] = [f(i), f(i + 1)]
    k.quad('wall ' + mat, k.P(e, p[0], p[1], w), k.P(e, q[0], q[1], w), k.P(e, q[0], y1 + 0.01, w), k.P(e, p[0], y1 + 0.01, w), hex, [p[0], p[1], q[0], y1])
    if (ring) k.bar(e, p[0] + (p[0] - c) * 0.1, p[1] + 0.05, q[0] + (q[0] - c) * 0.1, q[1] + 0.05, w + 0.03, 0.12, 0.08, ring)
  }
}
// Sloping cloth or metal awning with a short front edge.
function awning(k, e, u0, u1, y, hex, out = 0.85, drop = 0.5, lip = 0.12) {
  const P = (u, h, w) => k.P(e, u, h, w), q = (a, b, c, d, s = 1) => k.quad('paint', a, b, c, d, hex, [0, 0, 1, 1], s)
  q(P(u0, y - drop, out), P(u1, y - drop, out), P(u1, y, 0.03), P(u0, y, 0.03)); q(P(u1, y - drop, out), P(u0, y - drop, out), P(u0, y, 0.03), P(u1, y, 0.03), 0.6)
  q(P(u0, y - drop - lip, out), P(u1, y - drop - lip, out), P(u1, y - drop, out), P(u0, y - drop, out), 0.9)
  q(P(u0, y - drop, 0.03), P(u0, y - drop, out), P(u0, y, 0.03), P(u0, y, 0.03), 0.8); q(P(u1, y - drop, out), P(u1, y - drop, 0.03), P(u1, y, 0.03), P(u1, y, 0.03), 0.8)
}
// Hipped standing-seam roof over a rectangle. gable: ends that stay upright.
export function hip(k, x0, z0, x1, z1, y, h, hex, gable = '') {
  const long = x1 - x0 > z1 - z0, half = Math.min(x1 - x0, z1 - z0) / 2, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, s = 1 / M / 1.6
  const A = long ? [x0 + (gable.includes('W') ? 0 : half), y + h, cz] : [cx, y + h, z0 + (gable.includes('N') ? 0 : half)], B = long ? [x1 - (gable.includes('E') ? 0 : half), y + h, cz] : [cx, y + h, z1 - (gable.includes('S') ? 0 : half)]
  const q = (a, b, c, d) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]); k.quad('wall ribbed', a, b, c, d, hex, [0, 0, l * s, 1]) }
  const nw = [x0, y, z0], ne = [x1, y, z0], sw = [x0, y, z1], se = [x1, y, z1]
  if (long) { q(sw, se, B, A); q(ne, nw, A, B); q(nw, sw, A, A); q(se, ne, B, B) } else { q(sw, se, B, B); q(ne, nw, A, A); q(nw, sw, B, A); q(se, ne, A, B) }
}
const shopfront = (n, o = {}) => ({ h: 4.2, type: 'open', mat: 'brick', count: n, margin: 0.3, rows: 1, win: { w: 40, h: 3.3, sill: 0.35, in: 0.5, cols: 4, rows: [0.74], frame: 0x2f2b2a, tint: 0x7d888c, reveal: 0x6b5a4e }, ...o })

// ---- 5th Street corner: dark porches on two floors, a turret with a shingled cone, brick hall behind ----
const corner = 257051832
function laird(k) {
  const dark = 0x39443f, brick = 0xb0714f, tan = 0xb48e5c, x = 465.6, z = 711.5
  const hall = block(k, corner, box(474, z, 487.4, 721.8), 8.16, (e) => faces(e) === 'N'
    ? [{ h: 4.4, type: 'open', mat: 'brick', hex: brick, count: 4, rows: 1, win: { w: 3.6, h: 3.2, sill: 0.4, in: 0.4, cols: 4, rows: [0.72], frame: 0x24292b, tint: 0x8d979c } },
      { type: 'open', mat: 'brick', hex: brick, count: 4, rows: 2, storey: 4, win: { w: 3.8, h: 2.5, sill: 0.9, in: 0.35, cols: 4, rows: [0.6], frame: 0x24333a } }]
    : [{ mat: 'brick', hex: brick }], { roof: 0xe9e6dd, parapet: { h: 0.55, w: 0.5, out: 0.25, hex: 0x3c4a4a } })
  // The hall's upper wall carries on behind the corner porches (laser survey).
  block(k, corner, box(468.2, z + 1.6, 474, 721.9), 8.16, () => [{ mat: 'brick', hex: brick }], { roof: 0xe9e6dd, parapet: { h: 0.55, w: 0.5, out: 0.25, hex: 0x3c4a4a } })
  const n = on(hall, 'N'), m = k.bays(n, { count: 4 })
  for (const i of [0, 3]) { const c = m.m + (i + 0.5) * m.b, r = 1.9 * M, h = (n.y1 - n.y0 - 4.4 * M) / 2, y = n.y0 + 4.4 * M + h + 3.4 * M; arch(k, n, c - r, c + r, y, brick, 'brick', { rise: 0.3, ring: 0x3c4a4a }) }
  k.sign(n, n.l * 0.55, n.y1 - 0.42, 0.06, 6.2, 0.62, 'VARSITY TAVERN', '#f4efe4', '#4a352c')
  // Corner block with its dark parapet.
  const c = block(k, corner, [[x + 1.2, z], [474, z], [474, 722], [x, 722], [x, z + 1.3]], 6.5, () => [
    { h: 4.1, type: 'open', mat: 'panel', hex: dark, bay: 2.6, rows: 1, margin: 0.2, win: { w: 1.9, h: 3, sill: 0.3, in: 0.2, cols: 2, rows: [0.75], frame: 0x262d2b, tint: 0x9aa3a6 } },
    { h: 3.6, type: 'open', mat: 'brick', hex: 0x99614a, bay: 2.8, rows: 1, margin: 0.2, win: { w: 1.5, h: 2.7, sill: 0.1, in: 0.15, cols: 2, rows: [0.7], frame: dark } },
    { mat: 'panel', hex: dark, bands: [{ at: 'top', h: 0.25, out: 0.2, hex: dark }, { at: 'base', h: 0.2, out: 0.1, hex: 0x4a5650 }] }], { roof: 0x8f8a80, parapet: { h: 0.3, w: 0.4, out: 0.2, hex: dark } })
  // Porches: north along 5th Street, across the corner, then south along Mill.
  const y0 = c[0].y0, deck = y0 + 2.6, eave = y0 + 4.75, N = run([487.4, 709.9], [465.3, 709.9]), D = run(N.d, [463.6, 711.8]), W = run(D.d, [463.6, 722.4])
  for (const [e, count, depth] of [[N, 8, 1.6], [D, 1, 1.3], [W, 4, 2]]) {
    const b = e.l / count, off = -depth / 2
    k.on(e, e.l / 2, deck - 0.13, off, e.l + 0.1, 0.26, depth + 0.1, dark); k.on(e, e.l / 2, deck - 0.36, -0.06, e.l, 0.2, 0.1, dark)
    for (const h of [0.12, 0.62]) k.on(e, e.l / 2, deck + h, -0.06, e.l, 0.06, 0.08, dark)
    for (let u = 0.12; u < e.l; u += 0.17) k.on(e, u, deck + 0.37, -0.06, 0.035, 0.48, 0.035, dark, 'fbrl')
    for (let i = 0; i <= count; i++) {
      const u = Math.min(e.l - 0.06, Math.max(0.06, i * b)), roofed = e !== N || i * b > e.l - 8.6
      k.on(e, u, (y0 + deck) / 2, -0.07, 0.15, deck - y0, 0.15, dark, 'fbrl'); k.on(e, u, y0 + 0.16, -0.07, 0.24, 0.32, 0.24, 0x99938a)
      if (roofed) k.on(e, u, (deck + eave) / 2, -0.07, 0.13, eave - deck, 0.13, dark, 'fbrl')
      for (const [y, use] of [[deck - 0.28, true], [eave - 0.1, roofed]]) if (use) for (const s of [-1, 1]) if (u + s * 0.45 > 0 && u + s * 0.45 < e.l) k.bar(e, u, y - 0.42, u + s * 0.42, y, -0.07, 0.07, 0.06, dark, 'fbtu')
    }
    // Shingled skirt above the corner, seamed metal along the hall.
    const skirt = (u0, u1, y, up, hex, mat, lo = 0, hi = 0) => {
      const P = (u, h, w) => k.P(e, u, h, w), s = mat === 'ribbed' ? 1 : 0.6
      k.quad('wall ' + mat, P(u0, y, 0.18), P(u1, y, 0.18), P(u1 - hi, y + up, -depth), P(u0 + lo, y + up, -depth), hex, [u0 * s, 0, u1 * s, 1.6]); k.quad('paint', P(u1, y - 0.02, 0.18), P(u0, y - 0.02, 0.18), P(u0, y - 0.02, -depth), P(u1, y - 0.02, -depth), 0x5a5f58)
      k.on(e, (u0 + u1) / 2, y - 0.08, 0.14, u1 - u0, 0.18, 0.08, dark)
    }
    if (e === N) { skirt(e.l - 8.7, e.l, eave, 0.75, tan, 'block'); skirt(0, e.l - 12.4, y0 + 4.2, 0.7, 0x59625f, 'ribbed') } else skirt(0, e.l, eave, 0.75, tan, 'block')
  }
  const T = [466.6, 712.9]
  k.lathe(...T, [[1.15, 5.2], [1.15, 6.5], [1.32, 6.6], [1.32, 6.75], [1.15, 6.85], [1.15, 7.3], [1.4, 7.45], [1.4, 7.55]], [dark, 0x4a5650, 0x4a5650, 0x4a5650, dark, 0x4a5650, dark], 8, 0.39)
  for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; k.box(T[0] + Math.sin(a) * 1.22, 7.15, T[1] + Math.cos(a) * 1.22, 0.1, 0.16, 0.1, 0x56625b, a) }
  k.lathe(...T, [[1.45, 7.55], [0.95, 8.3], [0.5, 9.2], [0.06, 10.2], [0.05, 10.7], [0, 10.7]], [tan, 0xa5814f, tan, dark, dark], 8, 0.39)
  k.sign(W, 5, deck + 1.65, 0.02, 2.6, 0.34, 'PIANO BAR', '#ffd98c', '#241f22')
  // The old picture house next door: plain stucco and a lit marquee.
  const v = block(k, corner, box(463.6, 722.6, 486.3, 731.7), 4.45, (e) => faces(e) === 'W' ? [{ h: 4, type: 'open', mat: 'stucco', hex: 0xd2ab80, count: 3, rows: 1, win: { w: 2.6, h: 3, sill: 0.2, in: 0.8, cols: 2, rows: [0.75], frame: 0x4a2b26 } }, { mat: 'stucco', hex: 0xd2ab80 }] : [{ mat: 'stucco', hex: 0xcfae8a }], { roof: 0xeeebe4, parapet: { h: 0.5, w: 0.4, out: 0.1, hex: 0xe6cda8 } })
  const w = on(v, 'W'), y = w.y0 + 2.75
  k.on(w, w.l / 2, y, 0.95, 5.2, 0.85, 1.9, 0x7a2430); k.on(w, w.l / 2, y + 0.47, 0.95, 5.4, 0.1, 2.05, 0xf2d9a0); k.on(w, w.l / 2, y - 0.47, 0.95, 5.4, 0.1, 2.05, 0xf2d9a0)
  k.sign(w, w.l / 2, y, 1.92, 4.9, 0.66, 'NOW SHOWING: FINALS WEEK', '#2b2422', '#fbf3df')
}

// ---- East side north of 5th: the Andre block and the two narrow fronts beside it ----
const andreId = 544822346
function andre(k) {
  const brick = 0xb27a60, trim = 0xcfcabd
  const s = block(k, andreId, box(462, 633.6, 473.7, 647.2), 6.1, (e) => faces(e) === 'W' ? [shopfront(4, { h: 4.3, hex: brick, win: { w: 4.6, h: 3.4, sill: 0.3, in: 0.7, cols: 3, rows: [0.76], frame: 0x3f4e58, tint: 0x7d888c, reveal: 0x6b5a4e } }), { mat: 'brick', hex: brick }] : [{ mat: 'brick', hex: 0xbb7857 }], { roof: 0xeeebe4, parapet: { h: 0.2, w: 0.5, out: 0.3, hex: trim } })
  const e = on(s, 'W'), y = e.y0 + 5.6 * M, h = 2.2 * M
  // Nine sash windows spaced as photographed, on the plain upper wall.
  for (const t of [0.085, 0.2, 0.33, 0.42, 0.475, 0.58, 0.73, 0.905]) { const u = t * e.l; k.hole(e, u - 0.3, u + 0.3, y, y + h, 0.09, { in: 0.05, cols: 1, rows: [0.5], frame: 0x3c4a55, sillHex: 0xb9ad9a }); k.on(e, u, y + h + 0.09, 0.05, 0.86, 0.16, 0.1, 0xa8644a) }
  const a = 0.27 * e.l, b = 0.66 * e.l, c = (a + b) / 2, top = e.y1
  for (const u of [a, a + 0.42, c - 1.05, c + 1.05, b - 0.42, b]) { k.on(e, u, (e.y0 + 4.5 * M + top - 0.3) / 2, 0.05, 0.24, top - 0.3 - e.y0 - 4.5 * M, 0.1, 0xb87050); k.on(e, u, top - 0.5, 0.08, 0.34, 0.14, 0.16, 0xc9805c) }
  for (const q of [0.35, 0.62]) k.on(e, c, top - q, 0.07, b - a + 0.4, 0.07, 0.14, 0xcb8461)
  k.on(e, c, top - 0.95, 0.06, 1.05, 0.34, 0.1, 0x9a7c66); k.sign(e, c, top - 0.95, 0.115, 0.95, 0.24, 'ANDRE', '#e8dcc4', '#7d6350')
  // Low brick gable above the cornice.
  const w = 0.02, g = (u, v) => k.P(e, u, v, w), G = (u, v) => k.P(e, u, v, -0.3), y1 = top + 0.18
  k.quad('wall brick', g(a, y1), g(b, y1), g(b, y1 + 0.55), g(a, y1 + 0.55), brick, [0, 0, (b - a) / 1.22, 0.45]); k.quad('wall brick', g(a, y1 + 0.55), g(b, y1 + 0.55), g(c, y1 + 1.15), g(c, y1 + 1.15), brick, [0, 0, 4, 0.5])
  k.quad('wall brick', G(b, y1), G(a, y1), G(a, y1 + 0.55), G(b, y1 + 0.55), brick); k.quad('wall brick', G(b, y1 + 0.55), G(a, y1 + 0.55), G(c, y1 + 1.15), G(c, y1 + 1.15), brick)
  k.bar(e, a - 0.1, y1 + 0.55, c, y1 + 1.18, -0.13, 0.12, 0.45, 0xb06a4c, 'fbtu'); k.bar(e, c, y1 + 1.18, b + 0.1, y1 + 0.55, -0.13, 0.12, 0.45, 0xb06a4c, 'fbtu')
  const bay = k.bays(e, { count: 4, margin: 0.3 }), hues = [0x31506b, 0xd2a63c, 0x31506b, 0x7c2d3a]
  for (let i = 0; i < 4; i++) { const u = bay.m + i * bay.b; k.on(e, u + bay.b / 2, e.y0 + 4 * M, 0.05, bay.b - 0.5, 0.42, 0.1, hues[i]); if (i > 1) awning(k, e, u + 0.3, u + bay.b - 0.3, e.y0 + 3.7 * M, hues[i]) }
  // Rock-faced stone front with one arched window and a tiled coping.
  const st = block(k, andreId, box(462.2, 647.3, 479, 652.6), 5.7, (q) => faces(q) === 'W' ? [shopfront(1, { mat: 'splitblock', hex: 0xb3a18c }), { type: 'open', mat: 'splitblock', hex: 0xb3a18c, count: 2, rows: 1, win: { w: 1.3, h: 2.6, sill: 0.8, in: 0.3, cols: 2, rows: [0.6], frame: 0x3d3430 } }] : [{ mat: 'brick', hex: 0xbb7857 }], { roof: 0xeeebe4, parapet: { h: 0.35, w: 0.7, out: 0.25, hex: 0xb2573a } }), q = on(st, 'W'), z = k.bays(q, { count: 2 })
  for (const i of [0, 1]) { const u = z.m + (i + 0.5) * z.b, r = 0.65 * M, y2 = q.y0 + (4.2 + 0.8 + 2.6) * M; arch(k, q, u - r, u + r, y2, 0xb3a18c, 'splitblock', { ring: 0x8f7d69 }) }
  awning(k, q, 0.4, q.l - 0.4, q.y0 + 3.7 * M, 0x9c2f33)
  // Grey-white stucco front with green arched windows either side of a deep door.
  const wall = 0xc9c5b8, green = 0x2f6b58
  const mx = block(k, andreId, box(462.2, 652.7, 477.5, 658.6), 4.3, (p) => faces(p) === 'W' ? [{ type: 'open', mat: 'stucco', hex: wall, count: 3, margin: 0.3, rows: 1, win: { w: 2, h: 3.9, sill: 1, in: 0.4, cols: 2, rows: [0.62], frame: green } }] : [{ mat: 'stucco', hex: wall }], { roof: 0xeeebe4, parapet: { h: 0.22, w: 0.55, out: 0.22, hex: 0xb2573a } }), p = on(mx, 'W'), t = k.bays(p, { count: 3, margin: 0.3 })
  for (const i of [0, 1, 2]) {
    const u = t.m + (i + 0.5) * t.b, r = M, y2 = p.y0 + 4.9 * M
    if (i === 1) { k.on(p, u, p.y0 + 4.2 * M, 0.1, 2.3, 0.75, 0.22, green); k.sign(p, u, p.y0 + 4.2 * M, 0.23, 2.1, 0.44, 'CASA SAGUARO', '#f6efe2', '#2b6350'); k.face(p, u - r, u + r, p.y0, p.y0 + 1.1 * M, 'paint', 0x3a2a26, 0.01) }
    else { arch(k, p, u - r, u + r, y2, wall, 'stucco', { ring: 0xb9b4a5 }); k.face(p, u - r, u + r, p.y0, p.y0 + 0.95 * M, 'tile', 0x4d6b64, 0.02) }
  }
  // Two plain brick bays to the corner.
  const br = block(k, andreId, [[462.1, 658.7], [477.5, 658.7], [477.5, 661.3], [482, 662], [482, 672.1], [462.1, 672.1]], 5.81, (o) => faces(o) === 'W' ? [shopfront(3, { hex: 0xa9705a }), { type: 'open', mat: 'brick', hex: 0xa9705a, count: 6, rows: 1, win: { w: 1, h: 2, sill: 0.9, in: 0.25, rows: [0.5], frame: 0xe5dcc8, sillHex: 0xcbb99c } }] : [{ mat: 'brick', hex: 0xa9705a }], { roof: 0xeeebe4, parapet: { h: 0.4, w: 0.4, out: 0.12, hex: 0xd6c6a8 } }), f = on(br, 'W')
  for (const [i, hex] of [[0, 0x2f6b58], [1, 0xe6dccb], [2, 0x9c2f33]]) awning(k, f, 0.3 + (i * f.l) / 3, ((i + 1) * f.l) / 3 - 0.3, f.y0 + 3.8 * M, hex)
}

// ---- West side south of 5th: corner shop, Goodwin block, hardware store, low bank ----
const shop = 230623044, west = 257051833
function row(k) {
  const red = 0x8c3f38, roof = 0xb3aca2
  const c = block(k, shop, box(424.5, 712, 440, 732.8), 3.1, (e) => ['E', 'N'].includes(faces(e)) ? [{ type: 'open', mat: 'brick', hex: red, bay: 4.4, rows: 1, win: { w: 3, h: 2.9, sill: 0.4, in: 0.35, cols: 3, rows: [0.74], frame: 0x2f2b2a, tint: 0x7d888c, reveal: 0x6b2f2a } }] : [{ mat: 'brick', hex: red }], { roof, parapet: { h: 0.4, w: 0.35, out: 0.1, hex: 0x9b4a41 } })
  for (const e of c) {
    const f = faces(e); if (f !== 'E' && f !== 'N') continue
    const z = k.bays(e, { bay: 4.4 })
    for (let i = 0; i < z.n; i++) {
      const u = z.m + (i + 0.5) * z.b; awning(k, e, u - 1.05, u + 1.05, e.y0 + 3.5 * M, f === 'N' ? 0xb8332f : [0x2f6fa8, 0xb8332f][i % 2])
      if ((i + (f === 'N' ? 1 : 0)) % 2 === 0) for (const [w, h] of [[2.6, 0.4], [1.7, 0.75], [0.8, 1.05]]) k.on(e, u, e.y1 + 0.2 + h / 2, -0.03, w, h, 0.28, h > 1 ? 0xa35048 : 0x93443c, 'fbrlt') // stepped gables
    }
  }
  const buff = 0xc99e63, g = block(k, west, box(429, 733, 443.6, 749.3), 3.3, (e) => faces(e) === 'E' ? [shopfront(4, { hex: 0x8a4038 }), { mat: 'brick', hex: buff }] : [{ mat: 'brick', hex: buff }], { roof: 0xeeebe4, parapet: { h: 0.35, w: 0.35, out: 0.06, hex: 0xd2ab72 } }), e = on(g, 'E')
  awning(k, e, 0.15, e.l - 0.15, e.y0 + 4.2 * M, 0xc9a545, 1.55, 0.55); for (let i = 0; i <= 4; i++) k.on(e, 0.2 + (i * (e.l - 0.4)) / 4, e.y0 + 0.9, 0.12, 0.2, 1.8, 0.2, 0x9c3f36)
  // Tempe Hardware: three floors of orange brick, arched windows above, a stone arch in the middle.
  const brick = 0xb0694c, side = 0xc49062
  const h = block(k, west, box(424, 749.4, 443.6, 760.3), 7.45, (q) => faces(q) === 'E' ? [{ h: 4.2, mat: 'brick', hex: brick }, { mat: 'brick', hex: brick }] : faces(q) === 'W' ? [{ h: 4 }, { type: 'open', mat: 'brick', hex: side, bay: 3, rows: 2, win: { w: 1, h: 2, sill: 1, in: 0.2, rows: [0.5] } }].map((s) => ({ mat: 'brick', hex: side, ...s })) : [{ mat: 'brick', hex: side }], { roof: 0xeeebe4, parapet: { h: 0.5, w: 0.4, out: 0.12, hex: 0xb5603d } })
  const f = on(h, 'E'), y0 = f.y0, L = f.l, F = 4.2 * M, S = (f.y1 - y0 - F) / 2
  for (const [t, w] of [[0.1, 0.34], [0.21, 0.34], [0.32, 0.34], [0.445, 0.25], [0.555, 0.25], [0.68, 0.34], [0.79, 0.34], [0.9, 0.34]]) for (const j of [0, 1]) {
    const u = t * L, small = w < 0.3, a = y0 + F + j * S + 0.45, top = a + (j ? (small ? 1.05 : 1.3) : small ? 1 : 1.35)
    k.hole(f, u - w, u + w, a, top, 0.06, { in: 0.03, rows: [0.48], frame: 0x3b3330, sillHex: 0xa85a3b, tint: 0xd9dfe0 })
    if (j || small) arch(k, f, u - w, u + w, top, brick, 'brick', { w: 0.1, ring: 0xa85a3b })
  }
  for (const t of [0.02, 0.385, 0.615, 0.98]) k.on(f, t * L, (y0 + F + f.y1) / 2, 0.05, 0.3, f.y1 - y0 - F, 0.1, 0xb8633f)
  for (const [y, o] of [[F, 0.14], [F + S, 0.1], [f.y1 - y0 - 0.35, 0.16], [f.y1 - y0 - 0.12, 0.24]]) k.on(f, L / 2, y0 + y, o / 2, L, 0.12, o, 0xa95a3a)
  for (let i = 0; i < 26; i++) k.on(f, (i + 0.5) * L / 26, f.y1 - 0.24, 0.1, 0.16, 0.14, 0.2, 0xb8633f)
  for (const t of [0.03, 0.97]) k.on(f, t * L, f.y1 + 0.62, -0.05, 0.6, 0.5, 0.4, 0xb8633f, 'fbrlt')
  for (const [a, b, frame] of [[0.06, 0.36, 0xeceae4], [0.64, 0.94, 0x2c4b63]]) { k.hole(f, a * L, b * L, y0 + 0.2, y0 + F - 0.35, 0.05, { in: 0.03, cols: 5, rows: [0.7], frame, bar: 0.1, tint: 0x7d888c }); k.on(f, (a + b) / 2 * L, y0 + F - 0.2, 0.1, (b - a) * L, 0.26, 0.2, frame) }
  { const u = L / 2, r = 1.05, R = r + 0.42; k.hole(f, u - r, u + r, y0, y0 + 2.35, 0.05, { in: 0.03, cols: 2, rows: [0.62], frame: 0x3a2a24 }); arch(k, f, u - r, u + r, y0 + 2.35, brick, 'brick', { w: 0.08 })
    for (let i = 0; i < 9; i++) { const a = (Math.PI * (i + 0.5)) / 9, m = (r + R) / 2; k.bar(f, u - m * Math.cos(a - 0.15), y0 + 1.3 + m * Math.sin(a - 0.15), u - m * Math.cos(a + 0.15), y0 + 1.3 + m * Math.sin(a + 0.15), 0.12, 0.42, 0.24, i % 2 ? 0xb39a80 : 0xa38a72, 'frltu') } }
  for (const t of [0.02, 0.385, 0.615, 0.98]) for (let i = 0; i < 7; i++) k.on(f, t * L, y0 + 0.18 + i * 0.355, 0.09, 0.36, 0.33, 0.18, i % 2 ? 0xa8917a : 0xb5a08a)
  for (const s of ['N', 'S']) { const q = on(h, s), u = s === 'S' ? q.l - 4.2 : 4.2, y = q.y1 - 1.75; k.on(q, u, y, 0.02, 5.6, 2.5, 0.05, 0xe9dfcc); k.on(q, u, y, 0.04, 5.4, 2.3, 0.05, 0x7b2a2a); k.sign(q, u, y + 0.72, 0.07, 3, 0.56, 'TEMPE', '#f1e7d4', '#7b2a2a'); k.sign(q, u, y + 0.05, 0.07, 5, 0.62, 'HARDWARE', '#f1e7d4', '#7b2a2a'); k.sign(q, u, y - 0.62, 0.07, 4.6, 0.56, 'BUILDING', '#f1e7d4', '#7b2a2a') }
  const b = block(k, west, box(420.5, 760.4, 443.7, 770.7), 4.6, (q) => ['E', 'S'].includes(faces(q)) ? [{ h: 4.2, type: 'open', mat: 'stucco', hex: 0xc49c8c, bay: 5, rows: 1, win: { w: 4, h: 3.3, sill: 0.3, in: 0.6, cols: 3, rows: [0.75], frame: 0x2f2b2a } }, { mat: 'stucco', hex: 0xc49c8c, bands: { at: 'base', h: 0.3, out: 0.15, hex: 0xb58a7a } }] : [{ mat: 'stucco', hex: 0xc49c8c }], { roof: 0xeeebe4, parapet: { h: 0.4, w: 0.35, out: 0.08, hex: 0xd0aa9a } })
  k.sign(on(b, 'E'), 5, on(b, 'E').y0 + 3.7, 0.1, 4.2, 0.6, 'BUTTE SAVINGS', '#ffffff', '#2f5b7c')
}

// ---- Hayden Square: brick pair with pale green seamed roofs, and the blue glass office behind ----
const pair = [938426894, 938426895], glass = 544823454, mint = 0x8fc2aa
function square(k, rows) {
  const brick = 0xb8714e
  for (const [id, z0, z1] of [[pair[0], 577.5, 588.3], [pair[1], 594.2, 604]]) {
    const s = block(k, id, box(416.6, z0, 432.7, z1), 5.9, (e) => [
      { h: 4.2, type: 'open', mat: 'brick', hex: brick, bay: 4.2, rows: 1, win: { w: 3, h: 2.9, sill: 0.4, in: 0.4, cols: 3, rows: [0.72], frame: 0x24483d }, bands: { at: 'top', h: 0.25, out: 0.08, hex: 0xd6c3a2 } },
      { type: 'open', mat: 'brick', hex: brick, bay: 4.2, rows: 1, win: { w: 2.4, h: 2.4, sill: 1.1, in: 0.3, cols: 3, rows: [0.6], frame: 0x24483d, sillHex: 0xd6c3a2 } }], { roof: 0xe8e6e0, parapet: { h: 0.12, w: 0.1, hex: mint } })
    // Roof slopes on four sides round a flat white well.
    const x0 = 416, x1 = 433.3, a = z0 - 0.6, b = z1 + 0.6, y = 5.85, i = 3, top = 7.45, q = (p, r, u, v) => k.quad('wall ribbed', p, r, u, v, mint, [0, 0, Math.hypot(r[0] - p[0], r[2] - p[2]), 1])
    q([x0, y, b], [x1, y, b], [x1 - i, top, b - i], [x0 + i, top, b - i]); q([x1, y, a], [x0, y, a], [x0 + i, top, a + i], [x1 - i, top, a + i]); q([x1, y, b], [x1, y, a], [x1 - i, top, a + i], [x1 - i, top, b - i]); q([x0, y, a], [x0, y, b], [x0 + i, top, b - i], [x0 + i, top, a + i])
    k.cap([box(x0 + i, a + i, x1 - i, b - i)], top, 0xe9e7e1); k.cap([box(x0 + 0.05, a + 0.05, x1 - 0.05, b - 0.05)], y - 0.02, mint)
    for (let n = 0; n < 4; n++) k.box(x0 + i + 1.5 + n * 2.4, top + 0.25, (z0 + z1) / 2, 1.5, 0.5, 1.6, 0xc5c2ba)
    // Low pavilion towards the avenue, with a stepped brick gable and a round sign.
    const pz0 = id === pair[0] ? 577.5 : 597.3, pz1 = id === pair[0] ? 585.4 : 604, mid = (pz0 + pz1) / 2
    const p = on(block(k, id, box(432.7, pz0, 441.6, pz1), 3.5, () => [{ type: 'open', mat: 'brick', hex: brick, bay: 3.6, rows: 1, win: { w: 2.6, h: 3, sill: 0.4, in: 0.35, cols: 3, rows: [0.72], frame: 0x24483d } }], { roof: mint, parapet: { h: 0.12, w: 0.1, hex: mint } }), 'E')
    hip(k, 432.4, pz0 - 0.45, 442, pz1 + 0.45, 3.45, 1.7, mint); hip(k, 435, mid - 1.6, 442.2, mid + 1.6, 3.6, 1.55, mint, 'E')
    const c = p.l / 2; for (const [w, h] of [[3.5, 0.75], [2.4, 1.3], [1.2, 1.85]]) k.on(p, c, p.y1 + h / 2, 0.55, w, h, 0.3, h > 1.8 ? 0xc27a55 : brick, 'fbrlt')
    k.on(p, c, p.y1 + 1.9, 0.55, 1.4, 0.1, 0.4, 0xd6c3a2)
    for (const e of s) if (faces(e) === 'E' || faces(e) === 'S') { const n = k.bays(e, { bay: 4.2 }); for (let j = 0; j < n.n; j++) { const u = n.m + (j + 0.5) * n.b; if (e.n[0] > 0.5 && e.a[1] - u > pz0 - 1 && e.a[1] - u < pz1 + 1) continue; awning(k, e, u - 1, u + 1, e.y0 + 3.5 * M, 0x2b7a57) } }
    const pb = k.bays(p, { bay: 3.6 }); for (let j = 0; j < pb.n; j++) awning(k, p, pb.m + j * pb.b + 0.2, pb.m + (j + 1) * pb.b - 0.2, p.y0 + 3.5 * M, 0x2b7a57)
  }
  for (const r of rows[glass]) {
    const wall = 0xb07a5e, m = 12.87
    k.tower(r, () => [{ h: 4.6, type: 'open', mat: 'brick', hex: wall, bay: 5, rows: 1, win: { w: 3.4, h: 2.6, sill: 0.6, in: 0.4, cols: 3, rows: [0.7], frame: 0x2d3a36 } }, { type: 'curtain', col: 2.4, rows: 5, frame: 0x24506e, mw: 0.04, out: 0.03, tint: 0x4fb4ff, spandrel: { h: 1.45, hex: 0x3b8fd0 } }], { main: m, tiers: [], roof: 0xeeebe4, parapet: { h: 0.35, w: 0.2, out: 0.03, hex: 0x3a80ae } })
    for (const s of ['N', 'S']) { // brick stair bay with a gable, curved balconies and green awnings
      const z = s === 'N' ? 579.5 : 598, b = block(k, glass, s === 'N' ? box(385.6, 578.6, 393.6, 582) : box(386, 595, 394, 598.7), 13.6, (e) => e.l < 4 ? [{ mat: 'brick', hex: wall }] : [{ type: 'open', mat: 'brick', hex: wall, count: 3, rows: 6, win: { w: 1.9, h: 2.1, sill: 0.8, in: 0.5, cols: 2, frame: 0x2d3a36 } }], { roof: wall, parapet: { h: 0.2, w: 0.3, hex: 0xc9a88c } }), e = on(b, s), H = (e.y1 - e.y0) / 6
      hip(k, e.n[1] < 0 ? 385.6 : 386, s === 'N' ? 578.6 : 595, e.n[1] < 0 ? 393.6 : 394, s === 'N' ? 582 : 598.7, 13.7, 1, wall, 'EW')
      k.quad('wall brick', k.P(e, 0, 13.6, 0.01), k.P(e, e.l, 13.6, 0.01), k.P(e, e.l / 2, 15.6, 0.01), k.P(e, e.l / 2, 15.6, 0.01), wall, [0, 0, 6, 1.5])
      for (let j = 1; j < 6; j++) {
        const y = e.y0 + j * H + 0.35, rad = [0, 3.7, 2.4, 2.1, 0, 0][j]
        if (rad) for (let i = 0; i < 10; i++) { const f = (t) => { const a = Math.PI * (1 - t / 10); return [e.l / 2 + rad * Math.cos(a), 0.1 + rad * 0.42 * Math.sin(a)] }, [p, q] = [f(i), f(i + 1)]; k.quad('paint', k.P(e, p[0], y - 0.35, p[1]), k.P(e, q[0], y - 0.35, q[1]), k.P(e, q[0], y + 0.4, q[1]), k.P(e, p[0], y + 0.4, p[1]), 0xe9dcc0); k.quad('paint', k.P(e, q[0], y - 0.35, q[1]), k.P(e, p[0], y - 0.35, p[1]), k.P(e, p[0], y - 0.35, 0), k.P(e, q[0], y - 0.35, 0), 0xb9ab90); k.quad('paint', k.P(e, p[0], y - 0.3, 0), k.P(e, p[0], y - 0.3, p[1]), k.P(e, q[0], y - 0.3, q[1]), k.P(e, q[0], y - 0.3, 0), 0xd8cab0) }
        if (j > 2) awning(k, e, e.l / 2 - 1.9, e.l / 2 + 1.9, y + 1.75, 0x256b4d, 0.6, 0.35)
      }
    }
  }
}

// ---- Brickyard: red brick, stone-framed blue windows, a grey arcaded top floor under a deep cornice ----
const yard = 157628480
function brickyard(k, rows) {
  const brick = 0xa56552, stone = 0xb9ac99, grey = 0xa49a8b, blue = 0x4f8fc4
  const win = { w: 3.4, h: 2.5, sill: 0.8, in: 0.35, cols: 3, rows: [0.7], frame: 0x3c4650, tint: blue, reveal: stone, hood: { h: 0.25, out: 0.08, hex: stone }, sillHex: stone }
  for (const r of rows[yard]) {
    k.tower(r, (e, level) => !level
      ? [{ h: 5, type: 'open', mat: 'brick', hex: brick, bay: 5, rows: 1, win: { w: 3.8, h: 3.7, sill: 0.4, in: 0.7, cols: 3, rows: [0.72], frame: 0x2f2b2a, tint: 0x7d888c, reveal: 0x8a4a3c }, bands: { at: 'top', h: 0.45, out: 0.12, hex: stone } }, { type: 'open', mat: 'brick', hex: brick, bay: 5, rows: 2, win }]
      : level > 18 ? [{ mat: 'panel', hex: grey }]
        : level > 12 ? [{ type: 'open', mat: 'brick', hex: brick, bay: 5, storeys: 2, storey: 3.9, win }, { type: 'open', mat: 'stucco', hex: grey, bay: 5 / 3, rows: 1, win: { w: 1.05, h: 2.5, sill: 0.6, in: 0.4, rows: [0.7], frame: 0x3c4650, tint: blue }, bands: { at: 'base', h: 0.3, out: 0.15, hex: stone } }]
          : [{ mat: 'brick', hex: brick }], { storey: 3.9, roof: 0xb7ab97, parapet: { h: 0.35, w: 0.3, out: 0.1, hex: stone }, plant: { mat: 'panel', hex: grey } })
    // Deep bracketed cornice round the top floor.
    for (const e of k.edges) if (e.id === yard && Math.abs(e.y1 - 17.33) < 0.05 && e.l > 2) {
      k.on(e, e.l / 2, e.y1 + 0.02, 0.55, e.l + 1.1, 0.3, 1.1, grey); k.on(e, e.l / 2, e.y1 + 0.26, 0.62, e.l + 1.24, 0.2, 1.24, 0x958b7d)
      for (let i = 0, n = Math.round(e.l / 1.05); i < n; i++) k.on(e, ((i + 0.5) * e.l) / n, e.y1 - 0.22, 0.4, 0.14, 0.24, 0.8, 0x958b7d)
    }
    // Corner of Mill and 7th: a round glass turret with pale rings and a pale cap, over a cut-away
    // ground floor, and a metal canopy with a rail along both streets (street photos, November 2025).
    const cx = 466.7, cz = 848.9, R = 2.5, base = 7.4, Q = 24, white = 0xe6e2d9, steel = 0xb9bdc0
    const ring = (y0, y1, r, hex) => k.lathe(cx, cz, [[0, y0 + 0.001], [r, y0], [r, y1], [0, y1 + 0.001]], hex, Q)
    for (let i = 0; i < Q; i++) {
      const p = (t, r = R) => [cx + r * Math.cos((t * 2 * Math.PI) / Q), cz + r * Math.sin((t * 2 * Math.PI) / Q)], a = p(i + 1), b = p(i), l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], mid = p(i + 0.5, 1), n = [mid[0] - cx, mid[1] - cz]
      const e = { a, b, l, t, n }
      for (let y = base; y < 17.3; y += 2.48) k.glazed(e, 0, l, y, Math.min(17.4, y + 2.48), 0, 0x4a86bd, i, y)
      k.on(e, 0, (base + 17.4) / 2, 0.02, 0.07, 17.4 - base, 0.08, 0x5d6c78, 'frl')
    }
    for (const y of [base, base + 2.48, base + 4.96, base + 7.44]) ring(y - 0.12, y + 0.14, R + 0.06, white)
    ring(17.4, 19.2, R + 0.02, white); ring(19.2, 19.45, R + 0.3, white); k.lathe(cx, cz, [[R + 0.3, 19.45], [R * 0.7, 20], [0, 20.2]], white, Q)
    for (const e of k.edges) if (e.id === yard && e.level === 0 && e.l > 1 && (e.n[0] < -0.3 || e.n[1] > 0.3)) {
      const y = e.y0 + 3.3
      k.on(e, e.l / 2, y, 0.8, e.l + 0.7, 0.2, 1.6, 0xd8d2c6, 'fbrltu'); k.on(e, e.l / 2, y + 0.02, 1.62, e.l + 0.9, 0.34, 0.07, 0x5a6f93, 'frltu')
      for (const h of [0.35, 0.5, 0.65]) k.on(e, e.l / 2, y + h, 1.5, e.l + 0.8, 0.035, 0.035, steel, 'fbtu')
      for (let i = 0, q = Math.max(1, Math.round(e.l / 1.2)); i <= q; i++) k.on(e, (i * e.l) / q, y + 0.36, 1.5, 0.04, 0.62, 0.04, steel, 'fbrl')
    }
  }
}

// ---- Centerpoint offices: striped brick, square blue windows, ribbon glass at the corners, teal roofs ----
const offices = [543997788, 543997792]
function centerpoint(k, rows) {
  const brick = 0xa1553f, cream = 0xe3d5b8, blue = 0x5b9ccb, teal = 0x3f94a3
  for (const id of offices) for (const r of rows[id]) {
    k.tower(r, (e, level) => {
      const ribbon = e.l < 8, up = { type: 'open', mat: 'brick', hex: brick, storey: 4.2, bay: 3.2, win: { w: 2, h: 1.9, sill: 1, in: 0.2, cols: 2, frame: 0x26343d, tint: blue, sillHex: cream, hood: { h: 0.18, out: 0.06, hex: cream, wider: 0.3 }, cheeks: { w: 0.16, out: 0.06, hex: cream } }, bands: { h: 0.14, out: 0.03, hex: cream, first: 1 } }
      if (ribbon) Object.assign(up, { count: 1, margin: 0.05, win: { w: e.l * 1.6 - 0.2, h: 2.2, sill: 1, in: 0.12, cols: Math.max(1, Math.round(e.l / 0.85)), frame: 0x26343d, tint: blue }, bands: [{ h: 0.16, out: 0.03, hex: cream, first: 1, lift: 0.95 }, { h: 0.16, out: 0.03, hex: 0x7f3d30, first: 0, lift: 0.5 }] })
      return level ? [up] : [{ h: 6.2, type: 'open', mat: 'brick', hex: brick, bay: 6, rows: 1, win: { w: 4.6, h: 3.5, sill: 0.4, in: 0.7, cols: 4, rows: [0.78], frame: 0x4a2b30, tint: 0x7d888c, reveal: 0x7a4538 }, bands: { at: 'top', h: 0.6, out: 0.08, hex: cream } }, up]
    }, { storey: 4.2, roof: 0xe9e3d3, parapet: { h: 0.7, w: 0.35, out: 0.08, hex: cream }, plant: { mat: 'brick', hex: brick }, shafts: false })
    for (const e of k.edges) if (e.id === id && !e.level && e.l > 5) { const z = k.bays(e, { bay: 6 }); for (let i = 0; i < z.n; i++) { const u = z.m + (i + 0.5) * z.b; awning(k, e, u - z.b * 0.42, u + z.b * 0.42, e.y0 + 4.5 * M, 0x6f7678, 1, 0.7, 0.16) } }
    if (id === offices[0]) { hip(k, 388, 800, 398.6, 825, 13.6, 2.2, teal, 'N'); hip(k, 392, 812, 419.5, 825, 13.6, 2.2, teal, 'E') }
    else { hip(k, 390.5, 882, 407, 934, 16.95, 2.3, teal, 'N'); hip(k, 396, 917, 419, 931, 16.95, 2.3, teal, 'E') }
  }
}
export const buildings = [
  { ids: [corner], name: 'Laird and Dines corner, 5th and Mill', match: 'matched', refs: [wiki + 'Laird_and_Dines_Building_in_Tempe.jpg', wiki + 'Fackler_Square,_Tempe,_AZ,_2013_-_panoramio.jpg'], build: laird },
  { ids: [andreId], name: 'Andre Building and neighbours, Mill Avenue', match: 'matched', refs: [wiki + 'Andre_Building.jpg', wiki + 'Vienna_Bakery_(Tempe,_Arizona).jpg'], build: andre },
  { ids: [shop, west], name: 'Tempe Hardware, Goodwin and corner shop', match: 'matched', refs: [wiki + 'Tempe_Hardware_Building_(Tempe,_Arizona).jpg', wiki + 'Goodwin_Building_(Tempe,_Arizona).jpg', wiki + 'View_S,_Fackler_Square,_Mill_Avenue,_Tempe,_AZ_-_panoramio.jpg'], build: row },
  { ids: [...pair, glass], name: 'Hayden Square', match: 'matched', refs: [wiki + 'Tempe,_AZ,_USA_-_panoramio_(5).jpg', wiki + 'Hayden_Square,_Tempe,_AZ.jpg'], build: square },
  { ids: [yard], name: 'Brickyard on Mill', match: 'matched', refs: [wiki + 'View_S,_5th_and_Mill,_Tempe,_AZ_2013_-_panoramio.jpg', wiki + 'View_S,_Fackler_Square,_Mill_Avenue,_Tempe,_AZ_-_panoramio.jpg'], build: brickyard },
  { ids: offices, name: 'Centerpoint offices', match: 'matched', refs: [wiki + 'Arizona_State_University,_Tempe_Main_Campus,_Tempe,_AZ_-_panoramio_(177).jpg', wiki + 'Arizona_State_University,_Tempe_Main_Campus,_Tempe,_AZ_-_panoramio_(181).jpg'], build: centerpoint },
]
