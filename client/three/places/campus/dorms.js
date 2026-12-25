// Best and Irish halls, the older dormitories south of Apache, drawn from the university's own tour photographs.
import { nameOf, place } from '../halls-kit.js'
import { M, faces } from './kit.js'
import { elevation } from '../../../geo/navigation.js'

const ground = (ring) => Math.max(...ring.map((p) => elevation(...p)))

// ---- Best Hall: brick boxes between thin concrete slabs, on posts, with lattice screens on the short ends ----
function best(k, rows) {
  const brick = 0xc98a5c, cast = 0xd5cbbb, white = 0xe6e1d6, dark = 0x35322f, storey = 3.2, foot = 2.9
  for (const [id, floors] of [[900000001, 2], [900000002, 2], [900000003, 4]]) {
    const ring = rows[id][0][1][0], base = ground(ring), top = foot + floors * storey
    const b = k.tower([id, [ring], 0, ''], () => [{ mat: 'brick', hex: brick }], { base, main: base + top * M, tiers: [], roof: 0xe2dcd0, parapet: { h: 0.35, w: 1.6, out: 1.25, hex: cast } })
    for (const e of b.edges) {
      const long = e.l > 20, Y = (j) => base + (foot + j * storey) * M
      // The ground floor sits in the shade of the first slab, behind a row of posts.
      k.on(e, e.l / 2, Y(0), 0.4, e.l + 1.5, 0.2, 0.9, cast, 'ftubrl')
      for (let i = 0, n = Math.round(e.l / 3.4); i <= n; i++) k.on(e, Math.min(e.l - 0.2, Math.max(0.2, i * e.l / n)), base + foot * M / 2 - 0.1, 0.62, 0.36, foot * M + 0.2, 0.3, white)
      if (long) {
        const n = Math.round(e.l / 2.7), w = e.l / n
        for (let i = 0; i < n; i++) for (let j = 0; j < floors; j++) {
          // One tall window strip to a room, under its own small slab.
          const u = (i + 0.72) * w, y = Y(j), h = storey * M
          k.on(e, u, y + h / 2, 0.03, 0.82, h - 0.1, 0.07, white, 'frl'); k.glazed(e, u - 0.33, u + 0.05, y + 0.42, y + h - 0.16, 0.07, 0x9aa7ad, i, j); k.glazed(e, u + 0.1, u + 0.33, y + 0.42, y + h - 0.16, 0.07, 0x7d8a90, i, j + 5)
          k.on(e, u, y + 0.2, 0.05, 0.7, 0.34, 0.06, 0xa79f94, 'f'); k.on(e, u, y + h, 0.42, 1.25, 0.16, 0.85, cast, 'frltu')
        }
      } else {
        const at = [[0.27, 0.43], [0.62, 0.76]]
        for (let j = 0; j < floors; j++) {
          const y = Y(j), h = storey * M
          k.on(e, e.l / 2, y + h, 0.5, e.l + 1.3, 0.18, 1, cast, 'frltu')
          for (const u of [0.3, e.l - 0.3]) k.on(e, u, y + h / 2, 0.05, 0.5, h, 0.12, white, 'frl')
          for (const [a, c] of at) {
            // White lattice in front of the stair and washroom landings, with a dark gap beside it.
            const u0 = a * e.l, u1 = c * e.l
            k.on(e, (u0 + u1) / 2 + 0.35, y + h / 2, 0.02, u1 - u0 + 0.7, h - 0.12, 0.05, dark, 'f')
            for (let i = 0; i <= 9; i++) k.on(e, u0 + (u1 - u0) * i / 9, y + h / 2, 0.55, 0.05, h - 0.1, 0.1, white, 'frl')
            for (let i = 0; i <= 8; i++) k.on(e, (u0 + u1) / 2, y + 0.08 + i * (h - 0.2) / 8, 0.55, u1 - u0, 0.05, 0.08, white, 'ftu')
          }
        }
      }
    }
  }
  // Red brick stair block with open galleries that joins the wings.
  const id = 900000004, ring = rows[id][0][1][0], base = ground(ring)
  const b = k.tower([id, [ring], 0, ''], () => [{ mat: 'brick', hex: 0xa8583f }], { base, main: base + 10 * M, tiers: [], roof: 0xd8d2c6, parapet: { h: 0.3, w: 0.8, out: 0.6, hex: cast } })
  for (const e of b.edges) if (e.l > 8) for (let j = 0; j < 3; j++) {
    const y = base + j * 3.2 * M
    if (j) { k.on(e, e.l / 2, y, 0.55, e.l, 0.14, 1.1, cast, 'frltu'); for (const h of [0.3, 0.6]) k.on(e, e.l / 2, y + h, 1.06, e.l, 0.05, 0.05, 0x5b5550, 'frltu') }
    for (let i = 0, n = Math.round(e.l / 2.6); i < n; i++) { const u = (i + 0.5) * e.l / n; k.on(e, u - 0.45, y + 0.72, 0.03, 0.6, 1.36, 0.05, 0x6f6a66, 'frl'); k.on(e, u + 0.45, y + 1, 0.03, 0.8, 0.5, 0.05, white, 'frltu'); k.glazed(e, u + 0.1, u + 0.8, y + 0.8, y + 1.2, 0.06, 0x8d9aa0, i, j) }
  }
}

// ---- Irish Hall, 1940: two storeys of peach stucco, scored between brown steel windows ----
function irish(k, rows) {
  const ids = [900000005, 900000006, 900000007], wall = 0xe0bd9b, groove = 0xa98468, steel = 0x6e4a3b
  const z = { type: 'open', mat: 'stucco', hex: wall, bay: 3.5, margin: 0.8, rows: 2, win: { w: 1.75, h: 1.75, sill: 0.85, in: 0.16, cols: 3, rows: [0.25, 0.5, 0.75], frame: steel, reveal: 0xc79f80, tint: 0xaab2b0, bar: 0.05 } }
  for (const id of ids) {
    const [, rings] = rows[id][0], base = ground(rings[0]), high = 6.5 * M
    const b = k.tower([id, rings, 0, ''], () => [z], { base, main: base + high, tiers: [], roof: 0xe6dfd3, parapet: { h: 0.5, w: 0.3, out: 0.02, hex: wall } })
    for (const e of b.edges) {
      const { m, n, b: w } = k.bays(e, z), half = Math.min(w * 0.99, 1.75 * M) / 2
      for (let j = 0; j < 2; j++) for (let q = 0; q <= 5; q++) {
        const y = base + j * high / 2 + (0.85 + q * 0.35) * M; let from = 0
        for (let i = 0; i <= n; i++) { const c = i < n ? m + (i + 0.5) * w - half : e.l; if (c - from > 0.05) k.face(e, from, c, y - 0.014, y + 0.014, 'paint', groove, 0.012); from = c + half * 2 }
      }
    }
    // Rounded concrete hood over the main door on the longest side.
    const e = [...b.edges].filter((e) => 'WE'.includes(faces(e)) || id !== 900000007).sort((p, q) => q.l - p.l)[0]
    k.on(e, e.l / 2, base + 1.75, 0.55, 4.4, 0.12, 1.1, 0xd9cbb6, 'frltu'); k.on(e, e.l / 2, base + 0.8, 0.03, 2.2, 1.6, 0.05, 0x6b4c3d, 'f'); k.on(e, e.l / 2 + 1.7, base + 0.35, 0.6, 1.4, 0.7, 0.14, wall, 'frlt')
  }
}

// A thin box frame standing out from the wall around a window or a whole bay.
function surround(k, e, u0, u1, y0, y1, out, t, hex) {
  for (const y of [y0, y1]) k.on(e, (u0 + u1) / 2, y, out / 2, u1 - u0 + t, t, out, hex, 'frltu')
  for (const u of [u0, u1]) k.on(e, u, (y0 + y1) / 2, out / 2, t, y1 - y0, out, hex, 'frl')
}
const part = (e, u0, u1) => ({ ...e, a: [e.a[0] + e.t[0] * u0, e.a[1] + e.t[1] * u0], l: u1 - u0 })

// ---- Cowden: amber brick, two-storey window bays in cream frames, four framed squares over a deep portal ----
function cowden(k, rows) {
  const row = rows[30406539][0], brick = 0xc99058, cream = 0xcdb99f, red = 0xa75a42, bar = 0xd9d8d2
  const b = k.tower(row, () => [{ type: 'none' }], { tiers: [], roof: 0xe4dfd5, parapet: { h: 0.35, w: 0.3, out: 0.04, hex: 0xbfb5a4 } }), lo = b.high, hi = b.main, mid = (lo + hi) / 2
  for (const e of b.edges) {
    if (faces(e) === 'S' && e.l > 9 && e.mid[1] < 1013) {
      const c = e.l / 2, w = 3.3, top = lo + 2.6
      k.zone(part(e, 0, c - w), lo, hi, { mat: 'brick', hex: brick }); k.zone(part(e, c + w, e.l), lo, hi, { mat: 'brick', hex: brick }); k.zone(part(e, c - w, c + w), top, hi, { mat: 'brick', hex: brick })
      const p = part(e, c - w, c + w); k.zone(p, lo, top, { type: 'solid', mat: 'brick', hex: red }, -1.1)
      k.quad('paint', k.P(p, 0, top, -1.1), k.P(p, p.l, top, -1.1), k.P(p, p.l, top, 0), k.P(p, 0, top, 0), cream, [0, 0, 1, 1], 0.8)
      for (const u of [0, p.l]) k.on(p, u, (lo + top) / 2, -0.4, 0.3, top - lo, 1.5, cream, 'frl'); k.on(p, p.l / 2, top + 0.1, -0.4, p.l + 0.3, 0.3, 1.5, cream, 'frltu')
      k.zone(part(p, w - 1.6, w + 1.6), lo, top, { type: 'curtain', col: 1.4, lines: [0.72], frame: 0x8f9292, tint: 0x6d7275 }, -1.05)
      for (let i = 0; i < 4; i++) { const u = c + (i - 1.5) * 1.95; k.glazed(e, u - 0.5, u + 0.5, mid + 0.75, mid + 1.7, 0.03, 0x9aa5a8, i, 1); surround(k, e, u - 0.55, u + 0.55, mid + 0.7, mid + 1.75, 0.22, 0.1, cream); for (const v of [-0.17, 0.17]) k.on(e, u + v, mid + 1.22, 0.05, 0.04, 0.95, 0.04, bar, 'f') }
    } else if (e.l > 9) {
      k.zone(e, lo, hi, { mat: 'brick', hex: brick })
      const n = Math.max(1, Math.round(e.l / 8.5)), w = e.l / n
      for (let i = 0; i < n; i++) {
        const u0 = i * w + 1, u1 = (i + 1) * w - 1, a = lo + 0.35, d = hi - 0.75
        k.on(e, (u0 + u1) / 2, (a + d) / 2, 0.02, u1 - u0, d - a, 0.04, cream, 'f'); surround(k, e, u0, u1, a, d, 0.3, 0.2, cream)
        for (const y of [a + 0.45, (a + d) / 2 + 0.35]) { const h = (d - a) / 2 - 0.75, q = Math.round((u1 - u0) / 0.75); for (let j = 0; j < q; j++) k.glazed(e, u0 + 0.12 + j * (u1 - u0 - 0.24) / q, u0 + 0.12 + (j + 1) * (u1 - u0 - 0.24) / q, y, y + h, 0.05, 0x8d999d, i + j, 2); for (let j = 0; j <= q; j++) k.on(e, u0 + 0.12 + j * (u1 - u0 - 0.24) / q, y + h / 2, 0.07, 0.05, h, 0.05, bar, 'f'); k.on(e, (u0 + u1) / 2, y + h * 0.7, 0.07, u1 - u0 - 0.24, 0.05, 0.05, bar, 'f') }
      }
    } else if (e.l > 4) k.zone(e, lo, hi, { type: 'open', mat: 'brick', hex: brick, rows: 2, bay: 5, win: { w: 1.6, h: 1.5, sill: 1.1, in: 0.1, cols: 3, frame: bar, reveal: cream } })
    else k.zone(e, lo, hi, { mat: 'brick', hex: brick })
  }
}

// ---- Center for Family Studies: plain pink stucco with small white sash windows and a thin flat hood ----
function family(k, rows) {
  const row = rows[28822952][0], pink = 0xddb9a2, white = 0xf1ede2
  const b = k.tower(row, (e) => e.l < 4.5 ? [{ mat: 'stucco', hex: pink }] : [{ type: 'open', mat: 'stucco', hex: pink, storey: 3.1, bay: 3.6, margin: 0.8, win: { w: 1.25, h: 1.45, sill: 0.95, in: 0.1, cols: 2, rows: [0.5], frame: white, reveal: 0xcaa58f, tint: 0xa9b3ae } }], { roof: 0xe6ded2, parapet: { h: 0.25, w: 0.3, out: 0.05, hex: 0xe6cbb8 } })
  const e = b.edges.filter((e) => faces(e) === 'W').sort((p, q) => q.l - p.l)[0], u = e.l * 0.35
  k.on(e, u, b.high + 1.62, 0.5, 2.3, 0.1, 1, white, 'frltu'); for (const v of [-1.02, 1.02]) k.on(e, u + v, b.high + 0.8, 0.92, 0.08, 1.6, 0.08, white, 'frl')
  k.on(e, u, b.high + 0.72, 0.03, 0.7, 1.44, 0.05, white, 'f'); k.on(e, u, b.high + 0.95, 0.06, 0.4, 0.6, 0.03, 0x6d7a7c, 'f')
}

// ---- McClintock Hall: the old buff brick court with paired sashes, and a plain later wing along Forest Mall ----
function mcclintock(k, rows) {
  const row = rows[56414][0], buff = 0xd9bc8c, white = 0xeae5d8
  const later = (e) => e.mid[0] < 668 && (faces(e) === 'W' || faces(e) === 'S') && !e.ring
  const b = k.tower(row, (e) => later(e) ? [{ type: 'none' }] : [{ type: 'open', mat: 'brick', hex: buff, rows: 2, bay: 3.4, margin: 1, win: { w: 1.35, h: 1.75, sill: 0.85, in: 0.12, cols: 2, rows: [0.5], frame: 0x8b7a66, reveal: 0xcdb288, tint: 0x9ba39f } }], { tiers: [], roof: 0xe3ddd1, parapet: { h: 0.4, w: 0.35, out: 0.05, hex: buff } })
  for (const e of b.edges) {
    if (!later(e)) { k.on(e, e.l / 2, b.main - 0.12, 0.09, e.l + 0.1, 0.16, 0.2, 0xe0cfae, 'frltu'); continue }
    const lo = b.high, hi = b.main, mid = (lo + hi) / 2
    k.zone(e, lo, hi, { mat: 'brick', hex: buff })
    // Continuous glass under the white roof edge, and a shorter strip low on the ground floor.
    for (const [y0, y1, a, c] of [[hi - 0.85, hi - 0.05, 0.02, 0.98], [lo + 0.75, lo + 1.4, 0.06, e.l > 9 ? 0.94 : 0.8]]) {
      const u0 = a * e.l, u1 = c * e.l, n = Math.max(2, Math.round((u1 - u0) / 0.85))
      for (let i = 0; i < n; i++) k.glazed(e, u0 + i * (u1 - u0) / n, u0 + (i + 1) * (u1 - u0) / n, y0, y1, 0.03, 0x8fa3b0, i, 3)
      for (let i = 0; i <= n; i++) k.on(e, u0 + i * (u1 - u0) / n, (y0 + y1) / 2, 0.05, 0.05, y1 - y0, 0.05, 0x9a9a94, 'f')
    }
    k.on(e, e.l / 2, hi + 0.12, 0.25, e.l + 0.6, 0.26, 0.6, white, 'frltu')
  }
  const s = place('MCL'), f = k.facing([56414], s.x, s.y); if (f) k.entrance(...f, { name: nameOf('MCL'), wide: 3, frame: 0x6b5a48, canopy: 0xe0cfae, deep: 0.9 })
}

export const buildings = [
  { ids: [30406539], name: 'Cowden Family Resources', match: 'approximate', refs: ['https://tours.asu.edu/tempe/cowden-family-resources'], build: cowden },
  { ids: [28822952], name: 'Center for Family Studies', match: 'approximate', refs: ['https://tours.asu.edu/tempe/center-family-studies'], build: family },
  { ids: [56414], name: 'McClintock Hall', match: 'approximate', refs: ['https://tours.asu.edu/tempe/mcclintock-hall'], build: mcclintock },
  { ids: [900000001, 900000002, 900000003, 900000004], name: 'Best Hall', match: 'approximate', refs: ['https://tours.asu.edu/tempe/best-hall'], build: best },
  { ids: [900000005, 900000006, 900000007], name: 'Irish Hall', match: 'approximate', refs: ['https://tours.asu.edu/tempe/irish-hall'], build: irish },
]
