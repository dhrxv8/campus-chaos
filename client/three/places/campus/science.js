// Noble Library, engineering, Wexler, physical and life sciences, ISTB and Biodesign.
import { elevation } from '../../../geo/navigation.js'
import { find, nameOf, place, clear } from '../halls-kit.js'
import { Campus, M, faces } from './kit.js'

// ---- helpers: sizes in metres, heights y in world units unless noted ----
// Part of a side between two distances from its left end, as seen from outside.
const part = (e, m0, m1) => ({ ...e, a: [e.a[0] + e.t[0] * m0 * M, e.a[1] + e.t[1] * m0 * M], l: (m1 - m0) * M })
// The side seen when turning the corner of something that stands out from e, at u (units) and w (units).
const right = (e, u, w0, w1) => ({ a: [e.a[0] + e.t[0] * u + e.n[0] * w1, e.a[1] + e.t[1] * u + e.n[1] * w1], t: [-e.n[0], -e.n[1]], n: e.t, l: w1 - w0 })
const left = (e, u, w0, w1) => ({ a: [e.a[0] + e.t[0] * u + e.n[0] * w0, e.a[1] + e.t[1] * u + e.n[1] * w0], t: e.n, n: [-e.t[0], -e.t[1]], l: w1 - w0 })
// Textured block standing on a wall: m0..m1 along it, w0..w1 out from it.
function block(k, e, m0, m1, y0, y1, w0, w1, mat, hex, ends = 'ftu') {
  const [a, b, c, d] = [m0 * M, m1 * M, w0 * M, w1 * M]
  k.face(e, a, b, y0, y1, mat, hex, d)
  k.face(right(e, b, c, d), 0, d - c, y0, y1, mat, hex); k.face(left(e, a, c, d), 0, d - c, y0, y1, mat, hex)
  k.on(e, (a + b) / 2, (y0 + y1) / 2, (c + d) / 2, b - a, y1 - y0, d - c, hex, ends.replace('f', ''))
}
// Textured face over the plain parapet that tower() puts on every roof edge.
const rim = (k, b, h, mat, hex, out = 0.07, test) => { for (const e of b.edges) if (!test || test(e)) k.face(e, 0, e.l, e.y1 - 0.01, e.y1 + h * M, mat, hex, out * M) }
const none = [{ type: 'none' }]
const door = (k, ids, id, o = {}) => { const s = place(id), f = s && k.facing(ids, s.x, s.y); return f && k.entrance(...f, { name: nameOf(id), ...o }) }

// ---- Noble Library ----
// Three brick storeys. The top one has long deep window slots; the lower two sit back behind brick
// piers at the north entrance. The library's own floor plan gives the recess and the window boxes.
function noble(k, rows) {
  const brick = 0xd39a70, shade = 0xb5794f, dark = 0x2f2b29, id = 157628503
  const slot = { type: 'open', mat: 'brick', hex: brick, storey: 99, win: { w: 6.1, h: 1.9, sill: 2.1, in: 1.15, cols: 4, frame: dark, reveal: shade } }
  const b = k.tower(rows[id][0], () => none, { roof: 0xe9e0d0, parapet: { h: 1, w: 0.5, out: 0.02, hex: brick }, plant: { mat: 'ribbed', hex: 0xb9c6ca } })
  const y0 = b.high, y2 = y0 + 7.3 * M, y3 = b.main, L = (e) => e.l / M
  const plain = (e, m0, m1, a = y0, t = y3) => k.zone(part(e, m0, m1), a, t, { mat: 'brick', hex: brick })
  // Lower two storeys set back behind piers: glass, a brick band and glass again.
  const porch = (e, m0, m1, n, deep) => {
    const s = part(e, m0, m1), w = m1 - m0
    k.zone(s, y0, y2, { type: 'arcade', mat: 'brick', hex: brick, in: deep, lintel: 0.05, col: { every: w / n, w: 0.3 }, soffit: 0xd8cdbc, back: { type: 'none' } })
    k.zone(s, y0, y0 + 3 * M, { type: 'curtain', col: 1.6, lines: [0.72], frame: dark, storey: 99 }, -deep * M)
    k.face(s, 0, s.l, y0 + 3 * M, y0 + 4.5 * M, 'brick', brick, -deep * M)
    k.zone(s, y0 + 4.5 * M, y2, { type: 'curtain', col: 1.6, lines: [0.5], frame: dark, storey: 99 }, -deep * M)
    for (let i = 0; i <= n; i++) { const c = Math.min(w - 0.45, Math.max(0.45, (i * w) / n)); block(k, s, c - 0.6 + 0.15, c + 0.6 - 0.15, y0 - 0.1, y2, -1.5, 0.012, 'brick', brick, 'f') }
  }
  // Brick wall with projecting box windows on the ground floor, set in shallow bays.
  const boxes = (e, m0, m1, n) => {
    const s = part(e, m0, m1), w = (m1 - m0) / n
    k.zone(s, y0, y2, { type: 'arcade', mat: 'brick', hex: brick, in: 1.3, lintel: 0.05, col: { every: w, w: 0.3 }, soffit: 0xd8cdbc, back: { type: 'none' } })
    k.face(s, 0, s.l, y0, y0 + 4.5 * M, 'brick', brick, -1.3 * M)
    k.zone(s, y0 + 4.5 * M, y2, { type: 'curtain', col: 1.6, lines: [0.5], frame: dark, storey: 99 }, -1.3 * M)
    for (let i = 0; i <= n; i++) { const c = Math.min(n * w - 0.45, Math.max(0.45, i * w)); block(k, s, c - 0.45, c + 0.45, y0 - 0.1, y2, -1.3, 0.012, 'brick', brick, 'f') }
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * w
      block(k, s, c - 2.5, c + 2.5, y0 + 0.5 * M, y0 + 3.1 * M, -1.3, -0.1, 'brick', brick)
      k.hole(s, (c - 2.2) * M, (c + 2.2) * M, y0 + 1.1 * M, y0 + 2.8 * M, -0.1 * M + 0.02, { in: 0.02, cols: 3, frame: dark })
    }
  }
  for (const e of b.edges) {
    const f = faces(e), l = L(e)
    if (e.level) continue
    if (f === 'N' && l > 40) {
      // From the left (east): three boxes, three entrance bays, then the solid west bay.
      boxes(e, 0, 25.5, 3); porch(e, 25.5, 50.2, 3, 5); plain(e, 50.2, l, y0, y2)
      k.zone(part(e, 0, 50.2), y2, y3, { ...slot, count: 6, margin: 0 }); plain(e, 50.2, l, y2)
    } else if (e.i === 8) { boxes(e, 0, l, 1); k.zone(e, y2, y3, { ...slot, count: 1, margin: 0 }) }
    else if (f === 'E' && l > 30) {
      const m = l - 14.5
      k.zone(part(e, 0, m), y0, y2, { ...slot, storey: 99, count: 3, margin: 0, win: { ...slot.win, w: 1.4, h: 5.6, sill: 0.9, cols: 1, rows: [0.33, 0.66], in: 0.9 } }); plain(e, m, l, y0, y2)
      k.zone(e, y2, y3, { ...slot, count: 4, margin: 1 })
    } else if (f === 'W' && l > 40) {
      // Service court under the west side, seen past the corner bay in the photo.
      const c = l - 5
      plain(e, 0, 24, y0, y2); plain(e, c, l, y0, y2)
      k.zone(part(e, 24, c), y0, y0 + 4.6 * M, { type: 'arcade', mat: 'brick', hex: brick, in: 5, lintel: 0.05, col: { every: 8, w: 0.9 }, soffit: 0xb5aa9a, back: { type: 'solid', mat: 'brick', hex: shade } })
      plain(e, 24, c, y0 + 4.6 * M, y2)
      k.zone(e, y2, y3, { ...slot, count: 6, margin: 4, win: { ...slot.win, w: 2.2, cols: 1 } })
    } else if (f === 'S' && l > 14) { plain(e, 0, l, y0, y2); k.zone(e, y2, y3, { ...slot, count: Math.round(l / 7.9), margin: 0 }) }
    else plain(e, 0, l)
  }
  rim(k, b, 1, 'brick', brick)
  // Sawtooth metal roof over the plant court.
  const [, shape] = b.tiers[0] || []
  if (shape) for (let i = 0; i < 6; i++) k.box(988.2 + 7.3, b.tiers[0][0] + 0.12, 1079.4 + i * 2.4, 14.4, 0.05, 2.3, 0xbccbd0, 0)
  const n = k.edges.find((e) => e.id === id && !e.level && faces(e) === 'N' && e.l > 25)
  const back = part(n, 25.5, 50.2); back.a = [back.a[0] - back.n[0] * 5 * M, back.a[1] - back.n[1] * 5 * M]
  k.entrance(back, 12.4 * M, { wide: 5.5, high: 1.8, frame: dark, canopy: 0, lamps: false })
  // The mapped door on the south plaza.
  door(k, [id], 'lab', { wide: 4.6, frame: dark, canopy: 0x5a4a42, sign: { fg: '#f3e9da', bg: '#4a3a33' } })
}

// { ids, name, match: 'matched' | 'approximate', refs: [photo pages], build(k, rows) }
export const buildings = [
  { ids: [157628503], name: 'Noble Library', match: 'approximate', refs: ['https://tours.asu.edu/tempe/noble-library', 'https://lib.asu.edu/locations/noble'], build: noble },
]
