// Old Main, 1898. Walls, eaves, ridges, dormers, stairs and the rear lift tower stand where the USGS lidar of
// 2020-21 has them; windows, stone, lattice and trim follow photographs. The plan is shared with collision
// (client/geo/landmark-plans.js). Positions along a wall are map units, sizes and heights are metres above the lawn.
import { oldMain as plan } from '../../../geo/landmark-plans.js'
import { fountain } from '../../../core/world.js'
import { elevation } from '../../../geo/navigation.js'
import { tiers } from '../../fountain.js'
import { M, faces, sheet, speck } from './kit.js'

const Y = (h) => (plan.lawn + h) * M
const brick = 0xc4714f, stone = 0xbc8468, trim = 0x5f2a26, ledge = 0x9c6148, tile = 0xc75a52, copper = 0x8dbba4, frame = 0x2b4a45, lattice = 0xa8593a, steel = 0x9c4038, crest = 0xcfc6c2
const EAVE = 13.5, DECK = 19.65

let ready = false
function sheets() {
  if (ready) return
  ready = true
  // Rock-faced sandstone: uneven courses, each block chipped to a lit top edge and a shadowed foot.
  sheet('rock', 3.4, (c, r) => {
    const rows = [58, 44, 66, 50, 60, 42, 62, 56, 74]
    c.fillStyle = '#8f8172'; c.fillRect(0, 0, 512, 512)
    let y = 0
    rows.forEach((h, j) => {
      let x = -((j * 47) % 90)
      while (x < 512) {
        const w = 62 + r() * 74, v = 0.8 + r() * 0.3, pink = r()
        for (const X of [x, x + 512]) {
          if (X > 512) continue
          c.fillStyle = `rgb(${226 * v},${(206 - pink * 18) * v},${(182 - pink * 20) * v})`; c.fillRect(X + 2, y + 2, w - 4, h - 4)
          for (let i = 0; i < 9; i++) { c.fillStyle = r() > 0.5 ? 'rgba(255,246,228,.2)' : 'rgba(58,38,26,.17)'; const a = X + 4 + r() * (w - 20), b = y + 4 + r() * (h - 16), q = 8 + r() * 22; c.beginPath(); c.moveTo(a, b); c.lineTo(Math.min(X + w - 3, a + q), b + 3 + r() * 6); c.lineTo(Math.min(X + w - 3, a + q * 0.7), Math.min(y + h - 3, b + 8 + r() * 14)); c.lineTo(a + q * 0.1, Math.min(y + h - 3, b + 6 + r() * 10)); c.fill() }
          c.fillStyle = 'rgba(255,248,232,.42)'; c.fillRect(X + 2, y + 2, w - 4, 3); c.fillStyle = 'rgba(48,30,20,.42)'; c.fillRect(X + 2, y + h - 7, w - 4, 5)
        }
        x += w
      }
      y += h
    })
    speck(c, r, 9000, 0.06)
  }, { roughness: 0.96 })
  // Pressed metal shingles: staggered tiles with a raised centre.
  sheet('shingle', 2.2, (c, r) => {
    for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) {
      const x = (i + (j % 2) * 0.5) * 64, y = j * 64, v = 224 + r() * 22, g = c.createLinearGradient(x, 0, x + 64, 0)
      g.addColorStop(0, `rgb(${v * 0.82},${v * 0.8},${v * 0.8})`); g.addColorStop(0.45, `rgb(${v},${v},${v})`); g.addColorStop(1, `rgb(${v * 0.86},${v * 0.84},${v * 0.84})`)
      c.fillStyle = g; c.fillRect(x + 1, y, 62, 64)
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(x + 32, y + 14); c.lineTo(x + 46, y + 32); c.lineTo(x + 32, y + 50); c.lineTo(x + 18, y + 32); c.fill()
      c.fillStyle = 'rgba(60,20,18,.5)'; c.fillRect(x, y + 57, 64, 7); c.fillRect(x, y, 2, 64)
    }
  }, { roughness: 0.5, metalness: 0.2 })
  // Terracotta lattice in the window heads and panels.
  sheet('lattice', 0.55, (c) => {
    c.fillStyle = '#e9e2dc'; c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 64 + (j % 2) * 32 + 32, y = j * 64 + 32; for (const X of [x, x - 512]) { c.fillStyle = '#3a2620'; c.beginPath(); c.moveTo(X, y - 24); c.lineTo(X + 20, y); c.lineTo(X, y + 24); c.lineTo(X - 20, y); c.fill(); c.fillStyle = 'rgba(255,250,240,.6)'; c.fillRect(X - 14, y + 24, 28, 3) } }
  })
}

// Wall between two plan points, left to right for someone facing it.
const side = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l]; return { a: [x0, z0], d: [x1, z1], l, t, n: [-t[1], t[0]] } }
// Round or flat arch as points from left to right.
const arc = (c, y, r, rise, n) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [c + r * Math.cos(a), Y(y + rise * Math.sin(a))] })
const curve = (o) => arc(o.c, o.y1, (o.w * M) / 2, o.rise, o.rise > 0.35 ? 10 : 5)

// A strip of wall from lo to hi with openings cut through it. hi is a height or a roof line of [u, height].
function pierce(k, e, lo, hi, list, mat, hex, w = 0) {
  const line = typeof hi === 'number' ? [[0, hi], [e.l, hi]] : hi
  const top = (u) => { let i = 1; while (i < line.length - 1 && u > line[i][0]) i++; const [a, h] = line[i - 1], [b, g] = line[i]; return Y(h + ((g - h) * Math.min(1, Math.max(0, (u - a) / (b - a || 1))))) }
  const piece = (u0, u1, a, b, last) => {
    const us = [u0, ...line.map((p) => p[0]).filter((u) => last && u > u0 + 0.001 && u < u1 - 0.001), u1]
    for (let i = 1; i < us.length; i++) { const [p, q] = [us[i - 1], us[i]], A = a(p), B = a(q), C = Math.max(B, b(q)), D = Math.max(A, b(p)); if (q - p > 0.002 && (C - B > 0.003 || D - A > 0.003)) k.poly(e, [[p, A], [q, B], [q, C], [p, D]], mat, hex, w) }
  }
  let at = 0
  const low = () => Y(lo)
  for (const o of [...list].sort((a, b) => a.c - b.c)) {
    const r = (o.w * M) / 2, u0 = o.c - r, u1 = o.c + r
    piece(at, u0, low, top, true); piece(u0, u1, low, () => Y(o.y0))
    if (o.rise) { const c = curve(o); for (let i = 1; i < c.length; i++) k.poly(e, [c[i - 1], c[i], [c[i][0], top(c[i][0])], [c[i - 1][0], top(c[i - 1][0])]], mat, hex, w) } else piece(u0, u1, () => Y(o.y1), top, true)
    at = u1
  }
  piece(at, e.l, low, top, true)
}
// Glass from one pane of the shared window sheet, so blinds, rooms and evening lights match the campus.
function pane(k, e, pts, w, tint = 0xffffff) {
  const us = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const h = Math.abs(Math.sin((u0 + e.a[0]) * 91.7 + (y0 + e.a[1]) * 47.3) * 43758.5), i = Math.floor(h % 4), j = Math.floor((h * 7) % 2)
  const P = pts.map((p) => k.P(e, p[0], p[1], w)), t = pts.map((p) => [(i + 0.03 + (0.94 * (p[0] - u0)) / (u1 - u0)) / 4, (j + 0.03 + (0.94 * (p[1] - y0)) / (y1 - y0)) / 2])
  for (let a = 2; a < P.length; a++) k.tri('win', P[0], P[a - 1], P[a], tint, [t[0], t[a - 1], t[a]])
}
// Reveal, sashes and frame of one opening. head: height of a lattice panel above the glass, louvre: shutters.
function sash(k, e, o, w = 0) {
  const r = (o.w * M) / 2, u0 = o.c - r, u1 = o.c + r, deep = (o.in ?? 0.24) * M, back = w - deep, a = Y(o.y0), b = Y(o.y1), wood = o.frame ?? frame, bar = 0.075 * M
  const edge = [[u0, a], [u0, b], ...(o.rise ? curve(o).slice(1, -1) : []), [u1, b], [u1, a]]
  for (let i = 0; i < edge.length; i++) { const p = edge[i], q = edge[(i + 1) % edge.length]; k.quad('paint', k.P(e, ...p, w), k.P(e, ...p, back), k.P(e, ...q, back), k.P(e, ...q, w), o.reveal ?? 0x9a5a43, [0, 0, 1, 1], i === edge.length - 1 ? 1 : 0.86) }
  const glassTop = o.head ? b - o.head * M : b
  if (o.louvre) { k.poly(e, [...edge.slice(0, 1), ...edge.slice(-1), ...edge.slice(1, -1).reverse()], 'paint', 0x3a4744, back); for (let y = a + 0.05; y < b; y += 0.085) k.on(e, o.c, y, back + 0.03, u1 - u0, 0.035, 0.05, 0x5c6a65, 'fu') } else {
    const mid = a + (glassTop - a) * 0.5
    pane(k, e, [[u0, a], [u1, a], [u1, mid], [u0, mid]], back); pane(k, e, [[u0, mid], [u1, mid], [u1, glassTop], [u0, glassTop]], back)
    k.on(e, o.c, mid, back + 0.025, u1 - u0, bar, 0.05, wood, 'ftu')
  }
  const above = o.rise ? [[u0, glassTop], [u1, glassTop], ...(o.head ? [[u1, b]] : []), ...curve(o).slice(1, -1).reverse(), ...(o.head ? [[u0, b]] : [])] : o.head ? [[u0, glassTop], [u1, glassTop], [u1, b], [u0, b]] : null
  if (above && !o.louvre) { if (o.lattice) k.poly(e, above, 'lattice', lattice, back + 0.07); else pane(k, e, above, back) }
  if (above && o.lattice) k.on(e, o.c, glassTop, back + 0.05, u1 - u0, bar, 0.07, wood, 'ftu')
  k.on(e, u0 + bar / 2, (a + glassTop) / 2, back + 0.03, bar, glassTop - a, 0.06, wood, 'fr'); k.on(e, u1 - bar / 2, (a + glassTop) / 2, back + 0.03, bar, glassTop - a, 0.06, wood, 'fl')
  k.on(e, o.c, a + bar / 2, back + 0.03, u1 - u0, bar, 0.06, wood, 'ft'); if (!o.rise && !o.lattice) k.on(e, o.c, b - bar / 2, back + 0.03, u1 - u0, bar, 0.06, wood, 'fu')
  if (o.rise && !o.lattice) hoop(k, e, { ...o, w: o.w - 0.15, rise: o.rise - 0.075 }, 0.075, back + 0.03, 0.03, wood)
  if (o.sill) k.on(e, o.c, a - 0.05, w + 0.04, u1 - u0 + 0.16, 0.1, 0.12, o.sill, 'frltu')
}
// Band following an arch: thick, standing out from w.
function hoop(k, e, o, thick, w, out, hex, n = o.rise > 0.35 ? 10 : 5) {
  const inner = arc(o.c, o.y1, (o.w * M) / 2, o.rise, n), outer = arc(o.c, o.y1, (o.w / 2 + thick) * M, o.rise + thick, n), P = (p, v) => k.P(e, p[0], p[1], v)
  for (let i = 1; i <= n; i++) {
    const c = Array.isArray(hex) ? hex[i % hex.length] : hex
    k.quad('paint', P(inner[i - 1], w + out), P(inner[i], w + out), P(outer[i], w + out), P(outer[i - 1], w + out), c)
    k.quad('paint', P(outer[i - 1], w + out), P(outer[i], w + out), P(outer[i], w), P(outer[i - 1], w), c, [0, 0, 1, 1], 1.05); k.quad('paint', P(inner[i], w + out), P(inner[i - 1], w + out), P(inner[i - 1], w), P(inner[i], w), c, [0, 0, 1, 1], 0.7)
  }
}
const band = (k, e, y, h, out, hex, u0 = 0, u1 = e.l) => k.on(e, (u0 + u1) / 2, Y(y), (out * M) / 2, u1 - u0, h * M, out * M, hex, 'frltu')
// Projecting eave: a flat board, a row of brackets and the gutter.
function cornice(k, e, u0 = 0, u1 = e.l, far = [0, 0]) {
  band(k, e, 12.78, 0.36, 0.1, trim, u0, u1)
  const n = Math.max(1, Math.round((u1 - u0) / 0.36)), d = (u1 - u0) / n
  for (let i = 0; i < n; i++) k.on(e, u0 + (i + 0.5) * d, Y(13.05), 0.14, 0.11, 0.16, 0.28, 0x6d332d, 'frlu')
  band(k, e, 13.27, 0.24, 0.56, trim, u0 - far[0], u1 + far[1]); band(k, e, 13.43, 0.12, 0.64, 0x733630, u0 - far[0], u1 + far[1])
}
function finial(k, x, y, z, s = 1, hex = copper) {
  k.box(x, y + 0.2 * s, z, 0.34 * s, 0.4 * s, 0.34 * s, hex); k.box(x, y + 0.42 * s, z, 0.42 * s, 0.06 * s, 0.42 * s, hex)
  k.lathe(x, z, [[0.13, 0.45], [0.08, 0.55], [0.15, 0.66], [0.15, 0.74], [0.05, 0.84], [0.1, 0.92], [0.04, 1], [0.012, 1.3], [0, 1.32]].map(([r, h]) => [r * s, y + h * s]), hex, 8)
}
// Two roof planes on a ridge. axis 'z' runs north to south. Plan positions in units.
function ridge(k, axis, c, half, base, top, from, to, over = 0.12) {
  const P = (s, a, h) => (axis === 'z' ? [c + s * half, Y(h), a] : [a, Y(h), c + s * half]), back = Math.sign(from - to) * over
  for (const s of [-1, 1]) k.slope([P(s, from + back, base), P(s, to, base), P(0, to, top), P(0, from + back, top)], 'shingle', tile)
  // Pale metal cresting along the ridge.
  const len = Math.abs(to - from), mid = (from + to) / 2, n = Math.round(len / 0.3)
  axis === 'z' ? k.box(c, Y(top) + 0.03, mid, 0.2, 0.08, len, crest) : k.box(mid, Y(top) + 0.03, c, len, 0.08, 0.2, crest)
  for (let i = 0; i < n; i++) { const a = from + ((to - from) * (i + 0.5)) / n; axis === 'z' ? k.box(c, Y(top) + 0.13, a, 0.05, 0.14, 0.14, crest) : k.box(a, Y(top) + 0.13, c, 0.14, 0.14, 0.05, crest) }
}
// Raking board along both slopes of a gable, standing out from the wall.
function rake(k, e, c, half, base, top, w, wide, out, hex) {
  for (const s of [-1, 1]) {
    const a = [c + s * half, Y(base)], b = [c, Y(top)], t = wide * M, P = (p, d, v) => k.P(e, p[0], p[1] + d, v), q = s < 0 ? [a, b] : [b, a]
    k.quad('paint', P(q[0], -t, w + out), P(q[1], -t, w + out), P(q[1], 0, w + out), P(q[0], 0, w + out), hex); k.quad('paint', P(q[0], 0, w + out), P(q[1], 0, w + out), P(q[1], 0, w - 0.25), P(q[0], 0, w - 0.25), hex, [0, 0, 1, 1], 1.1)
    k.quad('paint', P(q[0], -t, w - 0.02), P(q[1], -t, w - 0.02), P(q[1], -t, w + out), P(q[0], -t, w + out), hex, [0, 0, 1, 1], 0.7)
  }
}
// Gabled dormer on the eave: brick front between corner piers, shingled cheeks and a pediment.
function dormer(k, e, c, half, top, wins, { front = 0, depth = 4.4, edge = trim, base = 17.05, from = EAVE - 0.1, face = 0x7d3a33, tip = copper, size = 0.8 } = {}) {
  const wall = half - 0.2, cut = side(...[k.P(e, c - wall, 0, front), k.P(e, c + wall, 0, front)].flatMap((p) => [p[0], p[2]])), list = wins.map((o) => ({ ...o, c: wall + o.at * M }))
  pierce(k, cut, from, base, list, 'brick', brick)
  for (const o of list) { sash(k, cut, o); hoop(k, cut, o, 0.13, 0, 0.05, ledge); }
  for (const s of [0, 1]) { const u = s ? cut.l - 0.12 : 0.12; k.on(cut, u, Y((from + base - 0.5) / 2), 0.04, 0.24, (base - 0.5 - from) * M, 0.08, brick, 'frl'); k.on(cut, u, Y(base - 0.55), 0.06, 0.3, 0.12, 0.14, ledge) }
  band(k, cut, base - 0.3, 0.34, 0.2, trim); band(k, cut, base - 0.05, 0.16, 0.36, trim, -0.2, cut.l + 0.2)
  for (const s of [-1, 1]) { const P = (d, h) => k.P(e, c + s * wall, Y(h), front - d), q = [P(0, from), P(depth, from), P(depth, base), P(0, base)]; k.quad('wall shingle', ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), tile, [0, 0, depth / 1.4, 1.6], 0.92) }
  // Pediment, set back a little from the raking boards.
  k.poly(cut, [[-0.1, Y(base)], [cut.l + 0.1, Y(base)], [cut.l / 2, Y(top - 0.12)]], 'paint', face, 0.02)
  for (let i = 1; i < 5; i++) { const t = i / 5, h = base + (top - base) * t * 0.9; k.on(cut, cut.l / 2, Y(h), 0.03, cut.l * (1 - t) * 0.92, 0.02, 0.03, 0x4f211d, 'fu') }
  rake(k, cut, cut.l / 2, half, base + 0.02, top + 0.06, 0.1, 0.24, 0.18, edge)
  const [x, , z] = k.P(cut, cut.l / 2, 0, 0.05), axis = Math.abs(e.n[1]) > 0.5 ? 'z' : 'x', a = axis === 'z' ? z : x, d = axis === 'z' ? e.n[1] : e.n[0]
  ridge(k, axis, axis === 'z' ? x : z, half, base, top, a, a - d * depth)
  if (tip !== null) finial(k, x, Y(top), z, size, tip)
}
// Hipped roof cut off at the deck.
function frustum(k, [x0, z0, x1, z1], [a0, b0, a1, b1]) {
  const lo = Y(EAVE), hi = Y(DECK), o = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], i = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]
  for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; k.slope([[o[n][0], lo, o[n][1]], [o[m][0], lo, o[m][1]], [i[m][0], hi, i[m][1]], [i[n][0], hi, i[n][1]]], 'shingle', tile) }
}

function build(k) {
  sheets()
  const W = plan.walls, all = W.map((p, i) => { const q = W[(i + 1) % W.length]; return side(...q, ...p) }), at = (f, x, z) => all.find((e) => faces(e) === f && Math.min(Math.abs(e.a[0] - x) + Math.abs(e.a[1] - z), Math.abs(e.d[0] - x) + Math.abs(e.d[1] - z)) < 0.01)
  const FLOOR = -0.75, BASE = 3.05, SILL = 4.12, HEAD = 7.3, MID = 8.95, TOP = 13.3
  // Window types, by storey.
  const cellar = (c, w = 1.1) => ({ c, w, y0: 0.35, y1: 1.75, rise: 0.42, reveal: 0x8d735c, sill: 0xa58a72 })
  const first = (c, w = 1.1) => ({ c, w, y0: SILL + 0.08, y1: HEAD, head: 0.62, lattice: true, sill: ledge })
  const firstArch = (c, w = 1.1) => ({ c, w, y0: SILL + 0.08, y1: 6.95, rise: 0.28, head: 0.32, lattice: true, sill: ledge })
  const upperArch = (c, w = 1.1) => ({ c, w, y0: 9.25, y1: 11.9, rise: 0.28, sill: ledge })
  const upperRound = (c, w = 1.1) => ({ c, w, y0: 9.15, y1: 11.75, rise: w / 2, head: 0, lattice: true })
  const upper = (c, w = 1.05) => ({ c, w, y0: 9.15, y1: 11.85, sill: ledge })
  // Three storeys, each cut on its own because windows stand above each other.
  const storeys = (e, cellars, low, up, way = []) => {
    pierce(k, e, FLOOR, BASE, cellars, 'rock', stone); pierce(k, e, BASE, 8.4, [...low, ...way], 'brick', brick); pierce(k, e, 8.4, TOP, up, 'brick', brick)
    for (const o of cellars) { sash(k, e, o); hoop(k, e, o, 0.34, 0, 0.05, [0xb8977a, 0xa88467]) }
    for (const o of [...low, ...up]) sash(k, e, o)
    band(k, e, BASE + 0.03, 0.17, 0.09, 0xa9674d); band(k, e, SILL - 0.05, 0.13, 0.08, ledge); band(k, e, MID + 0.05, 0.14, 0.09, ledge)
  }
  const panel = (e, o, y0, y1) => { k.poly(e, [[o.c - (o.w * M) / 2, Y(y0)], [o.c + (o.w * M) / 2, Y(y0)], [o.c + (o.w * M) / 2, Y(y1)], [o.c - (o.w * M) / 2, Y(y1)]], 'lattice', lattice, 0.012); for (const y of [y0, y1]) k.on(e, o.c, Y(y), 0.025, o.w * M + 0.05, 0.03, 0.05, ledge, 'ftu') }

  // ---- north wings: one steep with four equal bays, one broad with three arches between square windows ----
  const wing = (e, c, half, top, rows) => {
    const g = [[0, TOP], [c - half, TOP], [c, top], [c + half, TOP], [e.l, TOP]], attic = [-1, 0, 1].map((s) => ({ c: c + s * 1.42 * M, w: s ? 0.78 : 1.2, y0: 13.85, y1: s ? 15.35 : 15.42, rise: s ? 0.39 : 0.6 }))
    const low = rows.flat, up = rows.up
    // Attic windows sit over the ones below, so the wall is laid in three strips.
    pierce(k, e, FLOOR, BASE, rows.cellar, 'rock', stone); for (const o of rows.cellar) { sash(k, e, o); hoop(k, e, o, 0.36, 0, 0.05, [0xb8977a, 0xa88467]) }
    pierce(k, e, BASE, 8.4, low, 'brick', brick); pierce(k, e, 8.4, 13.55, up, 'brick', brick)
    pierce(k, e, 13.55, g.map(([u, h]) => [u, Math.max(h, 13.55)]), attic, 'brick', brick)
    for (const o of [...low, ...up]) sash(k, e, o)
    for (const o of attic) { sash(k, e, { ...o, frame: 0x33514c }); hoop(k, e, o, 0.3, 0, 0.07, [ledge, 0xa9694f]) }
    band(k, e, 13.75, 0.13, 0.12, ledge, c - 1.5, c + 1.5)
    band(k, e, BASE + 0.03, 0.17, 0.09, 0xa9674d); band(k, e, SILL - 0.05, 0.13, 0.08, ledge); band(k, e, MID + 0.05, 0.14, 0.09, ledge)
    for (const o of low) { panel(e, o, 3.32, 3.86); panel(e, o, 8.05, 8.72) }
    const l = low.map((o) => o.c), a = Math.min(...l) - 0.55, b = Math.max(...l) + 0.55
    band(k, e, HEAD + 0.27, 0.5, 0.07, 0xa8634a, a, b)
    // Hanging shingles under the peak, dark raking boards, kneelers and a copper finial.
    const tip = (top - 17.15) / (top - TOP); k.poly(e, [[c - half * tip, Y(17.15)], [c + half * tip, Y(17.15)], [c, Y(top)]], 'paint', 0x6e302a, 0.03)
    for (let i = 0; i < 6; i++) k.on(e, c, Y(17.2 + i * 0.27), 0.045, 2 * half * tip * (1 - i / 6.6), 0.02, 0.04, 0x481d1a, 'fu')
    band(k, e, 17.13, 0.1, 0.12, trim, c - half * tip, c + half * tip)
    rake(k, e, c, half + 0.12, TOP + 0.12, top + 0.22, 0.02, 0.3, 0.16, trim)
    for (const s of [-1, 1]) { const u = c + s * half; k.on(e, u, Y(13.2), 0.1, 0.42, 0.42, 0.34, trim, 'fbrltu') }
    const [x, , z] = k.P(e, c, 0, -0.05); finial(k, x, Y(top + 0.1), z, 1.05)
  }
  const west = at('N', 798.7, 1032.85), wc = 798.7 - 795.3, wm = 798.7 - 795.5, bays = [-1.73, -0.58, 0.58, 1.73].map((u) => wm + u)
  wing(west, wc, 3.02, 18.95, { cellar: bays.map((c) => cellar(c)), flat: bays.map((c) => first(c)), up: bays.map((c) => upperRound(c)) })
  // Arches over the four west windows spring from one impost.
  for (const c of bays) hoop(k, west, upperRound(c), 0.28, 0, 0.06, [ledge, 0xa9694f]); band(k, west, 11.72, 0.12, 0.07, ledge, bays[0] - 0.85, bays[3] + 0.85)
  const east = at('N', 814.15, 1032.85), ec = 814.15 - 810.1, five = [-2.5, -1.03, 0, 1.03, 2.5].map((u) => ec + u)
  wing(east, ec, 4.2, 18.95, { cellar: five.map((c) => cellar(c, 1)), flat: five.map((c) => first(c, 1)), up: five.map((c, i) => (i % 4 ? { ...upperRound(c, 1), y0: 9.05 } : upper(c, 1))) })
  for (const c of five.slice(1, 4)) hoop(k, east, upperRound(c, 1), 0.27, 0, 0.06, [ledge, 0xa9694f]); band(k, east, 11.72, 0.12, 0.07, ledge, five[1] - 0.55, five[3] + 0.55)
  for (const i of [0, 4]) band(k, east, 12.05, 0.36, 0.06, 0xa8634a, five[i] - 0.45, five[i] + 0.45)
  // Shallow ledge on corbels below the three arches.
  band(k, east, 8.82, 0.2, 0.42, ledge, ec - 1.85, ec + 1.85); for (let i = 0; i < 13; i++) k.on(east, ec - 1.74 + i * 0.29, Y(8.55), 0.11, 0.13, 0.2, 0.22, 0xa9694f, 'frlu')

  // ---- corner bays, side returns and the long walls ----
  const corner = (e, c) => { const a = first(c, 1), b = upper(c, 1); storeys(e, [cellar(c, 1)], [a], [b]); panel(e, a, 3.32, 3.86); panel(e, a, 8.05, 8.72); band(k, e, HEAD + 0.27, 0.5, 0.07, 0xa8634a, c - 0.45, c + 0.45); band(k, e, 12.05, 0.36, 0.06, 0xa8634a, c - 0.45, c + 0.45) }
  corner(at('N', 816.05, 1034.5), 0.95); corner(at('N', 792.3, 1034.5), 0.94)
  for (const [f, x, z] of [['E', 814.15, 1032.85], ['W', 792.3, 1032.85], ['E', 798.7, 1032.85], ['W', 805.9, 1032.85], ['S', 792.35, 1046.4], ['S', 816.05, 1046.4], ['W', 792.35, 1048.1], ['E', 814.15, 1048.1]]) storeys(at(f, x, z), [], [], [])
  const long = (e, us, door) => {
    const near = (u) => door !== undefined && Math.abs(u - door) < 0.8, cell = us.filter((u) => !near(u)).map((u) => ({ ...cellar(u, 1.05), y0: -0.1, y1: 1.9, rise: 0.3 })), low = us.filter((u) => !near(u)).map((u) => firstArch(u, 1.05)), up = us.map((u) => upperArch(u, 1.05))
    const way = door === undefined ? [] : [{ c: door, w: 1.7, y0: 3.45, y1: 5.9, rise: 0.8 }]
    storeys(e, cell, low, up, way)
    for (const o of [...low, ...up]) hoop(k, e, o, 0.24, 0, 0.03, 0xa9674d)
    for (const o of way) doors(e, o)
  }
  // Teal double doors with glass panels under an arched fanlight.
  const teal = 0x3b6a66
  function doors(e, o) {
    const r = (o.w * M) / 2, a = Y(o.y0), b = Y(o.y1), back = -0.2
    const edge = [[o.c - r, a], [o.c - r, b], ...curve(o).slice(1, -1), [o.c + r, b], [o.c + r, a]]
    for (let i = 0; i + 1 < edge.length; i++) k.quad('paint', k.P(e, ...edge[i], 0), k.P(e, ...edge[i], back), k.P(e, ...edge[i + 1], back), k.P(e, ...edge[i + 1], 0), 0x9a5a43, [0, 0, 1, 1], 0.86)
    pane(k, e, [[o.c - r, b], [o.c + r, b], ...curve(o).slice(1, -1).reverse()], back)
    for (const s of [-1, 1]) {
      const c = o.c + (s * r) / 2
      k.on(e, c, (a + b) / 2, back + 0.03, r - 0.02, b - a, 0.06, teal, 'ft'); pane(k, e, [[c - r * 0.32, a + (b - a) * 0.42], [c + r * 0.32, a + (b - a) * 0.42], [c + r * 0.32, b - 0.12], [c - r * 0.32, b - 0.12]], back + 0.066)
      k.on(e, c, a + (b - a) * 0.2, back + 0.065, r * 0.64, (b - a) * 0.24, 0.02, 0x4c7d78, 'ftu'); k.on(e, o.c + s * 0.05, a + (b - a) * 0.4, back + 0.1, 0.025, 0.2, 0.05, 0xc8a062)
    }
    k.on(e, o.c, b, back + 0.05, o.w * M, 0.09, 0.09, teal, 'ftu'); for (const s of [-0.5, 0, 0.5]) k.bar(e, o.c, b, o.c + Math.sin(s * 2) * r * 0.95, b + Math.cos(s * 2) * o.rise * M * 0.95, back + 0.03, 0.03, 0.03, teal, 'f')
    hoop(k, e, o, 0.3, 0, 0.06, [ledge, 0xa9694f])
  }
  const S = at('S', 792.35, 1048.1), Wd = at('W', 790.42, 1034.5), Ed = at('E', 816.05, 1046.4)
  const south = [1.42, 2.49, 3.57, 4.63, 6.64, 8.44, 10.24, 11.56, 15.4, 17.37, 18.43, 19.5, 20.57], sides = [2.33, 4.03, 5.4, 6.67, 8.96, 10.69]
  long(S, south); long(Wd, sides.map((u) => (u === 5.4 ? 4.95 : u === 6.67 ? 7.35 : u)).filter((u) => u !== 4.03), 6.15); long(Ed, sides.map((u) => Ed.l - u))
  // Cornice wherever the roof comes down to an eave; the gables break through it.
  cornice(k, S, 0, S.l, [0.35, 0.35]); cornice(k, Wd, 0, Wd.l, [0.3, 0.3]); cornice(k, Ed, 0, Ed.l, [0.3, 0.3])
  for (const [f, x, z] of [['N', 816.05, 1034.5], ['N', 792.3, 1034.5], ['S', 792.35, 1046.4], ['S', 816.05, 1046.4], ['W', 792.35, 1048.1], ['E', 814.15, 1048.1], ['E', 814.15, 1032.85], ['W', 792.3, 1032.85]]) cornice(k, at(f, x, z))
  // Rain pipes in the inner corners.
  for (const [x, z] of [[792.2, 1034.35], [814.25, 1034.35], [792.2, 1046.55], [814.3, 1046.55], [798.75, 1032.7], [805.85, 1032.7]]) k.post(x, z, Y(-0.5), Y(13.1), 0.055, 0x7c3530, 7)
  for (const u of [5.54, 16.4]) { const p = k.P(S, u, 0, 0.09); k.post(p[0], p[2], Y(-0.1), Y(12.9), 0.055, 0x7c3530, 7) }

  // ---- roofs ----
  frustum(k, [790.12, 1034.2, 816.35, 1046.7], [795.1, 1038.95, 811.45, 1042.1])
  frustum(k, [792.05, 1040, 814.45, 1048.4], [796.85, 1041, 809.75, 1043.85])
  ridge(k, 'z', 795.3, 3.1, TOP - 0.1, 18.85, 1032.95, 1039); ridge(k, 'z', 810.1, 4.28, TOP - 0.1, 18.85, 1032.95, 1039)
  const deck = [[795.1, 1038.95], [811.45, 1038.95], [811.45, 1042.1], [809.75, 1042.1], [809.75, 1043.85], [796.85, 1043.85], [796.85, 1042.1], [795.1, 1042.1]]
  k.cap([deck], Y(DECK + 0.02), 0xeeebe3)
  for (const e of k.sides([deck])) k.on(e, e.l / 2, Y(DECK + 0.05), 0, e.l + 0.1, 0.14, 0.16, 0x7d302c, 'fbrlt')
  // Chimney, vents, hatch and the flagpole on the deck.
  k.box(792.8, Y(19.4), 1041.6, 0.5, 1.7, 0.5, 0xa9423a); k.box(792.8, Y(20.75), 1041.6, 0.62, 0.12, 0.62, 0x8a342e)
  k.box(804.1, Y(20), 1042, 2, 0.35, 0.8, 0xb4746a); for (const [x, z] of [[799.3, 1040], [798.3, 1041.5], [806.4, 1041.6]]) { k.post(x, z, Y(DECK), Y(20.6), 0.16, 0xa9423a, 8); k.lathe(x, z, [[0.24, Y(20.5)], [0.2, Y(20.75)], [0, Y(20.8)]], 0x93372f, 8) }
  k.post(802.2, 1042.6, Y(DECK), Y(26.5), 0.03, 0xd9dbdc, 6)

  // ---- dormers: height of the pediment and ridge from the survey ----
  const N = at('N', 805.9, 1034.5), round = (n, w, gap, y0, y1, extra = {}) => Array.from({ length: n }, (_, i) => ({ at: (i - (n - 1) / 2) * gap, w, y0, y1, rise: w / 2, ...extra })), shut = { louvre: true }
  dormer(k, N, 805.9 - 802.15, 1.98, 18.95, round(3, 0.72, 1.14, 14, 15.45), { front: 0.92, from: 12.1, edge: copper, depth: 5.2, size: 0.85 })
  dormer(k, S, 802.9 - 792.35, 1.95, 19.2, round(3, 0.72, 1.14, 14.1, 15.5), { front: 0.05, edge: copper, size: 0.8 })
  dormer(k, S, 796.45 - 792.35, 1.45, 18.65, round(2, 0.85, 1.3, 14.1, 15.45, shut), { front: 0.05, tip: crest, size: 0.6 }); dormer(k, S, 810.25 - 792.35, 1.45, 18.65, round(2, 0.85, 1.3, 14.1, 15.45, shut), { front: 0.05, tip: crest, size: 0.6 })
  dormer(k, Wd, 1040.75 - 1034.5, 1.82, 19.1, round(2, 1, 1.6, 14.1, 15.4, shut), { front: 0.05, depth: 4.6, tip: crest, size: 0.75 }); dormer(k, Ed, 1046.4 - 1040.6, 1.82, 19, round(2, 1, 1.6, 14.1, 15.4, shut), { front: 0.05, depth: 4.6, tip: crest, size: 0.75 })

  porch(k, N, doors)
  stairs(k)
  annex(k, S)
  yard(k)
  // Louvred door in the shaded corner beside the south projection.
  const back = at('S', 792.35, 1046.4); k.on(back, 1.02, Y(1.15), 0.02, 0.62, 2.3 * M, 0.05, 0x2f3230); for (let i = 0; i < 12; i++) k.on(back, 1.02, Y(0.2 + i * 0.18), 0.05, 0.54, 0.03, 0.03, 0x464a47, 'fu')
  basin(k)
}

// Fountain: brick basin with a pale coping, a wide blue bowl, a stone plinth, and a column with two small bowls.
function basin(k) {
  const { x, z } = fountain, g = elevation(x, z), t = tiers, h = (m) => g + m * M, ring = (r, n) => Array.from({ length: n }, (_, i) => { const a = (-i * 2 * Math.PI) / n; return [x + r * Math.cos(a), z + r * Math.sin(a)] })
  const turned = (list, hex, n) => k.lathe(x, z, list.map(([r, y]) => [r, h(y)]), hex, n)
  for (const e of k.sides([ring(2.46, 44)])) k.face(e, 0, e.l, h(-0.3), h(t.rim - 0.09), 'brick', 0xb9654a)
  turned([[2.49, t.rim - 0.1], [2.53, t.rim - 0.08], [2.53, t.rim - 0.02], [2.5, t.rim], [2.2, t.rim], [2.16, t.rim - 0.03], [2.16, t.rim - 0.1]], 0xd9c8ab, 56); turned([[2.17, t.rim - 0.06], [2.17, t.pool - 0.1]], 0x3f7fa6, 56)
  turned([[0.64, 0.3], [0.64, 1]], 0x2d4a4c, 8)
  turned([[0.6, 0.94], [0.98, 1.12], [1.24, t.bowl - 0.05]], 0x5b91ab, 8); turned([[1.24, t.bowl - 0.06], [1.28, t.bowl], [1.26, t.bowl + 0.04], [1.18, t.bowl + 0.04], [1.16, t.bowl - 0.03]], 0x6f4d36, 8)
  turned([[0.8, 1.24], [0.8, 1.55], [0.74, 1.62], [0.3, 1.64]], 0xa8845c, 8)
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + (i * Math.PI) / 2, X = x + Math.cos(a) * 0.66, Z = z + Math.sin(a) * 0.66; k.lathe(X, Z, [[0.17, h(1.6)], [0.19, h(1.68)], [0.13, h(1.76)], [0, h(1.8)]], 0xd8d5c6, 10) }
  turned([[0.36, 1.62], [0.33, 1.74], [0.28, 1.84], [0.27, 2.5], [0.31, 2.62], [0.42, 2.7], [0.48, 2.8], [0.46, 2.85], [0.4, 2.83]], 0x978b6d, 18)
  turned([[0.13, 2.78], [0.14, 2.92], [0.23, 3.01], [0.27, 3.1], [0.25, 3.13], [0, 3.1]], 0xa79a79, 16)
  // Rough standing stone at the foot of the palm lawn.
  const [sx, sz] = plan.stone, y = elevation(sx, sz); k.lathe(sx, sz, [[0.18, y - 0.05], [0.172, y + 0.16], [0.15, y + 0.4], [0.13, y + 0.455], [0, y + 0.47]], 0x857b6c, 9)
}

// Two-storey porch between the wings: bowed front, iron posts and rails, a flat pale roof.
function porch(k, e, doors) {
  const c = 805.9 - 802.2, F1 = 3.45, F2 = 8.3
  const ways = [-2.7, 2.7].map((u) => ({ c: c + u, w: 1.8, y0: F1, y1: 6.15, rise: 0.9 })), blind = { c, w: 1.5, y0: 3.6, y1: 5.95, rise: 0.75 }
  const tall = [{ c: c - 2.62, w: 1.05, y0: F2, y1: 11.55 }, { c: c - 0.37, w: 1.05, y0: F2, y1: 11.55 }, { c: c + 0.37, w: 1.05, y0: F2, y1: 11.55 }, { c: c + 2.62, w: 1.05, y0: F2, y1: 11.55 }]
  pierce(k, e, -0.75, F1 - 0.1, [], 'rock', stone); pierce(k, e, F1 - 0.1, F2, ways, 'brick', 0xb4624a); pierce(k, e, F2, EAVE, tall, 'brick', 0xb4624a)
  for (const o of ways) doors(e, o)
  for (const o of tall) sash(k, e, { ...o, frame: 0x3b6a66, reveal: 0x8c4c3a })
  // Blind arch in the middle: the tablet of the old Normal School.
  k.poly(e, [[c - 0.47, Y(blind.y0)], [c + 0.47, Y(blind.y0)], [c + 0.47, Y(blind.y1)], ...curve(blind).slice(1, -1).reverse(), [c - 0.47, Y(blind.y1)]], 'paint', 0x9c5440, 0.012); hoop(k, e, blind, 0.24, 0, 0.09, [ledge, 0xa9694f])
  for (const s of [-1, 1]) k.on(e, c + s * 0.545, Y(4.78), 0.03, 0.15, 2.35 * M, 0.09, ledge, 'frl')
  ;['NORMAL', 'SCHOOL', '1894'].forEach((t, i) => k.sign(e, c, Y(5.35 - i * 0.42), 0.02, [0.62, 0.62, 0.4][i], 0.17, t, '#5d2a1f', '#96503d'))
  // Floors and roof share the bowed outline. Each front edge is a wall frame of its own.
  const rim = plan.porch, back = 1034.5, fronts = [0, 1, 2].map((i) => side(...rim[i], ...rim[i + 1]))
  const slab = (lo, hi, top, edge, out = 0) => {
    const ring = [...rim.map(([x, z]) => [x, z - out]), [798.7, back], [805.9, back]]
    k.cap([ring], Y(hi), top)
    const [a, b, d, f] = ring; for (const [p, q, r, s] of [[ring[5], a, b, ring[4]], [ring[4], b, d, ring[4]], [ring[4], d, f, ring[4]]]) k.quad('paint', [p[0], Y(lo), p[1]], [q[0], Y(lo), q[1]], [r[0], Y(lo), r[1]], [s[0], Y(lo), s[1]], edge, [0, 0, 1, 1], 0.6)
    for (const g of fronts) k.on(g, g.l / 2, Y((lo + hi) / 2), out - 0.04, g.l + 0.03, (hi - lo) * M, 0.1, edge, 'frltu')
  }
  slab(F2 - 0.42, F2 - 0.02, 0xa07a6c, trim); slab(11.55, 12.3, 0xeeebe3, trim, 0.12); slab(F1 - 0.24, F1, 0xb39a8c, 0xa9826e)
  for (const g of fronts) { k.on(g, g.l / 2, Y(12.28), 0.17, g.l + 0.12, 0.14, 0.24, 0x733630, 'frltu'); pierce(k, g, -0.75, F1 - 0.24, [], 'rock', stone, -0.03) }
  for (let i = 0; i < 9; i++) k.box(799.2 + i * 0.75, Y(F2 - 0.5), 1033.4, 0.08, 0.12, 2.1, 0x54241f)
  // Slim posts with rings, and rails of thin bars. The middle of the first floor is open to the stair.
  const post = (x, z, y0, y1) => { k.lathe(x, z, [[0.1, y0], [0.1, y0 + 0.1], [0.065, y0 + 0.16], [0.055, y1 - 0.26], [0.09, y1 - 0.2], [0.07, y1 - 0.12], [0.12, y1]].map(([r, h]) => [r, h]), 0x7a3a34, 9) }
  for (const [x, z] of [[805.75, 1032.92], [803.45, 1032.24], [800.75, 1032.24], [798.85, 1032.92]]) { post(x, z, Y(F1), Y(F2 - 0.42)); post(x, z, Y(F2), Y(11.55)) }
  const rail = (g, u0, u1, y) => { const l = u1 - u0; if (l < 0.1) return; const n = Math.round(l / 0.085); for (const h of [0.1, 0.86, 0.98]) k.on(g, (u0 + u1) / 2, Y(y + h), -0.13, l, 0.035, 0.05, 0x7a3a34, 'fbtu'); for (let i = 0; i <= n; i++) k.on(g, u0 + (l * i) / n, Y(y + 0.48), -0.13, 0.016, 0.76 * M, 0.02, 0x7a3a34, 'fbrl') }
  fronts.forEach((g, i) => { rail(g, 0.05, g.l - 0.05, F2); if (i !== 1) rail(g, 0.05, g.l - 0.05, F1) })
  // Lanterns between the doors.
  for (const [u, y] of [[c - 1.35, 6.4], [c + 1.35, 6.4], [c, 7.4], [c - 1.4, 11], [c + 1.4, 11]]) { k.on(e, u, Y(y), 0.22, 0.13, 0.24, 0.13, 0x2c2826); k.pane(e, u, Y(y), 0.29, 0.09, 0.17, 'lit'); k.on(e, u, Y(y) + 0.16, 0.12, 0.03, 0.03, 0.24, 0x2c2826) }
}

// North stair: ten steps, a landing, ten more over the sunken walk. Parapets flare out to a pair of piers.
function stairs(k) {
  const { x, half, flare, run } = plan.stair, tread = 0xc6b8a4, coping = 0xc98a6c, wide = (z) => half + (flare - half) * Math.max(0, (1028.7 - z) / 2.2) ** 1.6
  const step = (z0, z1, h, w) => { k.box(x, Y(h) - 0.05, (z0 + z1) / 2, w * 2, 0.1, z1 - z0 + 0.02, tread, 0, 'ft'); k.box(x, Y(h - 0.09) - 0.06, z0 + 0.03, w * 2, 0.12, 0.05, 0xa89a88, 0, 'b') }
  const flight = (z0, h0, z1, h1, n) => { for (let i = 0; i < n; i++) step(z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n, h0 + ((h1 - h0) * (i + 1)) / n, wide(z0 + ((z1 - z0) * i) / n)) }
  flight(run[0][0], run[0][1], run[1][0], run[1][1], 10); step(run[1][0], run[2][0], run[1][1], half); flight(run[2][0], run[2][1], run[3][0], run[3][1], 10)
  const height = (z) => { let [a, h] = run[0]; if (z <= a) return h; for (const [b, g] of run.slice(1)) { if (z <= b) return h + ((g - h) * (z - a)) / (b - a); a = b; h = g } return h }
  // Parapet in short lengths, so it follows the curve and the slope. The sunken walk passes under its upper end.
  const zs = Array.from({ length: 23 }, (_, i) => 1026.5 + (i * 5.62) / 22)
  for (const s of [-1, 1]) for (let i = 1; i < zs.length; i++) {
    const [a, b] = [zs[i - 1], zs[i]], top = (z) => Y(height(z) + 0.72), low = (z) => (z > 1030.45 && z < 1031.95 ? Y(Math.max(1.2, height(z) - 1.1)) : Y(-0.7)), p = [x + s * wide(a), a], q = [x + s * wide(b), b], t = 0.34
    const face = (off, f) => { const e = f ? side(...[p, q].flatMap(([X, z]) => [X + s * off, z])) : side(...[q, p].flatMap(([X, z]) => [X + s * off, z])), [u, v] = f ? [a, b] : [b, a]; k.poly(e, [[0, low(u)], [e.l, low(v)], [e.l, top(v)], [0, top(u)]], 'rock', 0xbf9a7c) }
    face(0, s < 0 ? false : true); face(t, s < 0 ? true : false)
    const C = (X, z, d) => [X, top(z) + d, z], in0 = p[0] - s * 0.05, out0 = p[0] + s * (t + 0.05), in1 = q[0] - s * 0.05, out1 = q[0] + s * (t + 0.05), l = s < 0 ? [out0, in0, in1, out1] : [in0, out0, out1, in1]
    k.quad('paint', C(l[3], b, 0.09), C(l[2], b, 0.09), C(l[1], a, 0.09), C(l[0], a, 0.09), coping)
    for (const [X, X1, f] of [[in0, in1, s > 0], [out0, out1, s < 0]]) { const v = [C(X, a, -0.02), C(X1, b, -0.02), C(X1, b, 0.09), C(X, a, 0.09)]; k.quad('paint', ...(f ? v : [v[1], v[0], v[3], v[2]]), coping, [0, 0, 1, 1], 0.85) }
  }
  for (const s of [-1, 1]) { const X = x + s * (flare + 0.17), z = 1026.4, y = Y(0.2); k.box(X, y + 0.42, z, 0.44, 1.1, 0.44, 0xc08c70); k.box(X, y + 1, z, 0.54, 0.1, 0.54, coping); k.lathe(X, z, [[0.2, y + 1.05], [0.22, y + 1.16], [0.1, y + 1.24], [0.17, y + 1.36], [0.17, y + 1.46], [0.09, y + 1.56], [0, y + 1.6]], 0xc08c70, 12) }
  // Double stair on the west side, up to a small porch at the side door.
  const wall = (x0, z0, x1, z1, h0, h1) => {
    const ew = x1 - x0 > z1 - z0, t = 0.28
    if (ew) for (const [z, f] of [[z0, 'N'], [z0 + t, 'S']]) { const e = f === 'N' ? side(x1, z, x0, z) : side(x0, z, x1, z), [a, b] = f === 'N' ? [h1, h0] : [h0, h1]; k.poly(e, [[0, Y(-0.4)], [e.l, Y(-0.4)], [e.l, Y(b)], [0, Y(a)]], 'brick', brick) }
    else for (const [X, f] of [[x0, 'W'], [x0 + t, 'E']]) { const e = f === 'W' ? side(X, z0, X, z1) : side(X, z1, X, z0), [a, b] = f === 'W' ? [h0, h1] : [h1, h0]; k.poly(e, [[0, Y(-0.4)], [e.l, Y(-0.4)], [e.l, Y(b)], [0, Y(a)]], 'brick', brick) }
    const y = (h) => Y(h) + 0.05, a = ew ? [[x0 - 0.04, y(h0), z0 + t + 0.04], [x1, y(h1), z0 + t + 0.04], [x1, y(h1), z0 - 0.04], [x0 - 0.04, y(h0), z0 - 0.04]] : [[x0 - 0.04, y(h1), z1], [x0 + t + 0.04, y(h1), z1], [x0 + t + 0.04, y(h0), z0], [x0 - 0.04, y(h0), z0]]
    k.quad('paint', ...a, coping); k.quad('paint', ...a.map(([X, Yy, Z]) => [X, Yy - 0.09, Z]).reverse(), coping)
    for (let i = 0; i < 4; i++) { const p = a[i], q = a[(i + 1) % 4]; k.quad('paint', [p[0], p[1] - 0.09, p[2]], [q[0], q[1] - 0.09, q[2]], q, p, coping, [0, 0, 1, 1], 0.85) }
  }
  for (const z of [1036.66, 1038.06, 1042.66, 1044.06]) wall(787.2, z, 789.15, z + 0.28, 1.1, 2.5)
  for (const z of [1036.66, 1044.06]) wall(789.15, z, 790.4, z + 0.28, 2.5, 2.5)
  wall(788.92, 1038.06, 789.2, 1039.5, 2.75, 4.35); wall(788.92, 1039.5, 789.2, 1041.5, 4.35, 4.35); wall(788.92, 1041.5, 789.2, 1042.94, 4.35, 2.75)
  for (const [z0, z1] of [[1036.94, 1038.06], [1042.94, 1044.06]]) { for (let i = 0; i < 12; i++) k.box(787.38 + i * 0.151, Y(((i + 1) * 1.9) / 12) - 0.3, (z0 + z1) / 2, 0.155, 0.6, z1 - z0, tread, 0, 'lt'); k.box(789.78, Y(1.9) - 0.6, (z0 + z1) / 2, 1.26, 1.2, z1 - z0, tread, 0, 't') }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) k.box(789.78, Y(1.9 + ((i + 1) * 1.5) / 9) - 0.4, 1040.5 + s * (2.36 - i * 0.161), 1.2, 0.8, 0.165, tread, 0, s < 0 ? 'bt' : 'ft')
  k.box(789.78, Y(3.4) - 0.1, 1040.5, 1.2, 0.2, 2.02, tread, 0, 't')
}

// Lift tower of 2000: pale glass panels in a red steel frame, a tiled shaft and open stairs, joined by bridges.
function annex(k, S) {
  const [x0, z0, x1, z1] = plan.tower, beam = (e, y, h = 0.36, out = 0.12) => k.on(e, e.l / 2, Y(y), out / 2 - 0.02, e.l + 0.1, h * M, out, steel, 'frltu'), levels = [3.3, 8.05, 12.45]
  const box = [side(x1, z1, x1, z0), side(x1, z0, x0, z0), side(x0, z0, x0, z1), side(x0, z1, x1, z1)]
  for (const e of box) {
    for (let i = 0; i < 2; i++) {
      const lo = levels[i] + 0.18, hi = levels[i + 1] - 0.18, g = 0.62
      k.face(e, g, e.l - g, Y(lo), Y(hi), 'tile', 0xeef2ee, 0.01)
      for (const u of [0, e.l - g]) { pane(k, e, [[u + 0.06, Y(lo)], [u + g - 0.06, Y(lo)], [u + g - 0.06, Y(hi)], [u + 0.06, Y(hi)]], 0, 0xc9dcd8); for (const y of [lo + (hi - lo) * 0.3, lo + (hi - lo) * 0.78]) k.on(e, u + g / 2, Y(y), 0.02, g, 0.05, 0.05, 0x4c6a68, 'ftu'); k.on(e, u ? u : g, Y((lo + hi) / 2), 0.02, 0.05, (hi - lo) * M, 0.05, 0x4c6a68, 'frl') }
    }
    for (const y of levels) beam(e, y)
    // Screened rail round the roof.
    k.face(e, 0, e.l, Y(12.65), Y(13.45), 'perf', 0x6d7490, 0.02); for (const y of [12.7, 13.48]) k.on(e, e.l / 2, Y(y), 0.02, e.l, 0.06, 0.07, steel, 'fbtu'); for (let i = 0; i <= 4; i++) k.on(e, (e.l * i) / 4, Y(13.05), 0.02, 0.06, 0.55, 0.07, steel, 'fbrl')
  }
  k.cap([[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]], Y(12.55), 0xefece4); k.quad('paint', [x0, Y(3.12), z0], [x1, Y(3.12), z0], [x1, Y(3.12), z1], [x0, Y(3.12), z1], 0xe6e2d8)
  k.box(809.2, Y(13), 1054.8, 1.9, 0.75, 1, 0xb77a6a)
  for (const [x, z] of [[x0 + 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1], [x1 - 0.1, z1 - 0.1], [x0 + 0.1, z1 - 0.1]]) k.box(x, Y(6), z, 0.24, 13.2 * M, 0.24, steel)
  const [a, b, c, d] = plan.core, core = [side(c, d, c, b), side(c, b, a, b), side(a, b, a, d), side(a, d, c, d)]
  for (const e of core) k.face(e, 0, e.l, Y(-0.3), Y(3.12), 'tile', 0xb7694c); const E = core[0]; k.on(E, 0.75, Y(1.15), 0.02, 0.86, 1.4, 0.05, 0xb9bdbe); k.on(E, 0.75, Y(1.15), 0.05, 0.02, 1.36, 0.02, 0x6d7274)
  const [p, q, r, s] = plan.shaft, shaft = [side(r, s, r, q), side(r, q, p, q), side(p, q, p, s), side(p, s, r, s)]
  for (const e of shaft) { k.face(e, 0, e.l, Y(-0.3), Y(14.9), 'tile', 0xbd7151); k.on(e, e.l / 2, Y(14.98), 0, e.l + 0.08, 0.12, 0.14, 0x9d5a40, 'fbt') } k.cap([[[p, q], [r, q], [r, s], [p, s]]], Y(14.85), 0xe9e5dc)
  // Bridges at each floor from the south wall, past the shaft, with the red roof the survey shows.
  const deck = (y) => { k.box(805.3, Y(y) - 0.1, 1052.2, 1.8, 0.2, 8, 0xc9c0b2, 0, 'tu'); for (const x of [804.4, 806.2]) k.box(x, Y(y) - 0.12, 1052.2, 0.1, 0.3, 8.1, steel) }
  deck(3.45); deck(8.3); k.box(805.3, Y(12.85), 1052.2, 2, 0.16, 8.1, 0xa8433c)
  for (const y of [3.45, 8.3]) for (const [x, u0, u1] of [[804.45, 1048.3, 1051.1], [806.15, 1048.3, 1051.3]]) { for (const h of [0.5, 1.05]) k.box(x, Y(y + h), (u0 + u1) / 2, 0.05, 0.05, u1 - u0, steel); for (let i = 0; i <= 6; i++) k.box(x, Y(y + 0.52), u0 + ((u1 - u0) * i) / 6, 0.035, 0.66, 0.035, steel) }
  for (const y of [3.45, 8.3]) { const u = 805.3 - 792.35; k.on(S, u, Y(y + 1.25), 0.05, 1.1, 2.5 * M, 0.08, 0x3b6a66); for (const t of [-1, 1]) pane(k, S, [[u + t * 0.27 - 0.2, Y(y + 0.9)], [u + t * 0.27 + 0.2, Y(y + 0.9)], [u + t * 0.27 + 0.2, Y(y + 2.3)], [u + t * 0.27 - 0.2, Y(y + 2.3)]], 0.1) }
  // Open steel stair in two lanes west of the bridge.
  const lane = [1054.8, 1055.95], from = 804.3, to = 801.7
  ;[[0, 1.72, 1, 1], [1.72, 3.45, 0, -1], [3.45, 5.88, 1, 1], [5.88, 8.3, 0, -1]].forEach(([h0, h1, l, w]) => {
    const z = lane[l], a = w > 0 ? from : to, b = w > 0 ? to : from, n = 11
    for (let i = 0; i < n; i++) k.box(a + ((b - a) * (i + 0.5)) / n, Y(h0 + ((h1 - h0) * (i + 1)) / n) - 0.03, z, Math.abs(b - a) / n + 0.03, 0.05, 1, 0xb7aea2)
    for (const t of [-0.52, 0.52]) { const e = side(Math.min(a, b), z + t, Math.max(a, b), z + t), [l0, l1] = a < b ? [h0, h1] : [h1, h0]; k.bar(e, 0, Y(l0) - 0.1, e.l, Y(l1) - 0.1, 0, 0.2, 0.06, steel, 'fbtu'); for (const h of [0.55, 1.05]) k.bar(e, 0, Y(l0 + h), e.l, Y(l1 + h), 0, 0.045, 0.045, steel, 'fbtu'); for (let i = 0; i <= 5; i++) k.on(e, (e.l * i) / 5, Y(l0 + ((l1 - l0) * i) / 5 + 0.5), 0, 0.035, 0.66, 0.035, steel, 'fbrl') }
    k.box(b + (w > 0 ? -0.3 : 0.05), Y(h1) - 0.05, 1055.37, 0.7, 0.1, 2.2, 0xb7aea2)
  })
  for (const [x, z] of [[801.2, 1054.3], [801.2, 1056.45], [804.45, 1056.45]]) k.box(x, Y(4.2), z, 0.16, 9.2 * M, 0.16, steel)
}
// Walled service yard at the south-east corner, with the plant inside it.
function yard(k) {
  const [x0, z0, x1, z1] = plan.yard, t = 0.24, runs = [[x0, z0, x1, z0 + t], [x1 - t, z0, x1, z1], [814.3, z1 - t, x1, z1]]
  for (const [a, b, c, d] of runs) { const o = [side(c, d, c, b), side(c, b, a, b), side(a, b, a, d), side(a, d, c, d)]; for (const e of o) k.face(e, 0, e.l, Y(-0.3), Y(2.6), 'block', 0xb98a6d); k.box((a + c) / 2, Y(2.66), (b + d) / 2, c - a + 0.08, 0.09, d - b + 0.08, 0xc7a088) }
  k.box(818, Y(1.4), 1045.9, 1.1, 2.8 * M, 2.6, 0xaeb3b2); for (let i = 0; i < 5; i++) k.box(818, Y(0.5 + i * 0.45), 1045.9, 1.13, 0.04, 2.63, 0x7f8685); k.box(816.9, Y(1.2), 1043.3, 0.6, 2.4 * M, 1, 0x8d9391)
}

export const buildings = [{ name: 'Old Main', ids: [plan.id], build }]
