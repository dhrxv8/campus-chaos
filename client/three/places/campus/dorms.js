// Best and Irish halls, the older dormitories south of Apache, drawn from the university's own tour photographs.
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

export const buildings = [
  { ids: [900000001, 900000002, 900000003, 900000004], name: 'Best Hall', match: 'approximate', refs: ['https://tours.asu.edu/tempe/best-hall'], build: best },
  { ids: [900000005, 900000006, 900000007], name: 'Irish Hall', match: 'approximate', refs: ['https://tours.asu.edu/tempe/irish-hall'], build: irish },
]
