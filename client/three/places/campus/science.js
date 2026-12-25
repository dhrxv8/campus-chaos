// Noble Library, engineering, Wexler, physical and life sciences, ISTB and Biodesign.
import { geo } from '../../../geo/tempe.js'
import { massing } from '../../../geo/massing.js'
import { elevation, contains } from '../../../geo/navigation.js'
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
// Surveyed upper roofs of a building, [y, rings], optionally filtered.
const roofs = (row, keep = () => true) => (massing[geo.buildings.indexOf(row)]?.[1] || []).filter(keep)
// True where another building stands against the middle of this side.
const joined = (e, at = 0.5) => { const x = e.a[0] + e.t[0] * e.l * at + e.n[0] * 0.45, z = e.a[1] + e.t[1] * e.l * at + e.n[1] * 0.45; return geo.buildings.some((b) => b[0] !== e.id && Math.abs(b[1][0][0][0] - x) < 90 && Math.abs(b[1][0][0][1] - z) < 90 && contains(x, z, b[1])) }
// One storey-high column of windows in a pale upright strip, from y0 to y1.
function strip(k, e, m, w, y0, y1, rows, { mat = 'concrete', hex = 0xe9e4da, frame = 0x3a3a3c, h = 1.9, sill = 0.9, glass = 0.7, out = 0.06 } = {}) {
  const s = part(e, m - w / 2, m + w / 2), f = (y1 - y0) / rows
  block(k, e, m - w / 2, m + w / 2, y0, y1, 0, out, mat, hex)
  for (let j = 0; j < rows; j++) k.hole(s, s.l * (0.5 - glass / 2), s.l * (0.5 + glass / 2), y0 + j * f + sill * M, y0 + j * f + (sill + h) * M, out * M + 0.02, { in: 0.02, frame, bar: 0.05 })
}
// Outdoor switchback stair in front of a wall: flights of `run` metres rising one floor each pair.
function stair(k, e, m, y0, floors, h, { run = 5, wide = 1.4, off = 0.3, hex = 0xefece4, rail = 0xefece4 } = {}) {
  const half = (h / 2) * M, U = m * M, R = run * M
  for (let i = 0; i < floors * 2; i++) {
    const up = i % 2 === 0, lane = (off + wide * (up ? 0.5 : 1.55)) * M, a = up ? U : U + R, b = up ? U + R : U, y = y0 + i * half
    k.bar(e, Math.min(a, b), up ? y : y + half, Math.max(a, b), up ? y + half : y, lane, 0.14, wide * M, hex, 'ftub')
    for (const q of [-0.5, 0.5]) for (const t of [0.35, 0.66]) k.bar(e, Math.min(a, b), (up ? y : y + half) + t, Math.max(a, b), (up ? y + half : y) + t, lane + q * wide * M, 0.035, 0.035, rail, 'fbtu')
    for (let n = 0; n <= 6; n++) k.on(e, a + ((b - a) * n) / 6, y + (half * n) / 6 + 0.33, lane + (wide * M) / 2, 0.03, 0.68, 0.03, rail, 'fbrl')
    const L = up ? b + 0.45 : b - 0.45
    k.on(e, L, y + half, (off + wide * 1.02) * M, 0.95, 0.14, wide * 2.15 * M, hex, 'fbrltu')
    k.on(e, L, y + half + 0.66, (off + wide * 2.1) * M, 0.95, 0.04, 0.04, rail, 'fbtu'); k.on(e, L + (up ? 0.45 : -0.45), y + half + 0.66, (off + wide) * M, 0.04, 0.04, wide * 2.1 * M, rail, 'rltu')
  }
  k.on(e, U + R + 0.8, y0 + floors * h * M / 2, (off + wide) * M, 0.22, floors * h * M, 0.22, hex, 'fbrl')
}
// Flat lettering on a wall or canopy.
const letters = (k, e, m, y, w, text, wide, o = {}) => k.sign(e, m * M, y, w * M + 0.02, wide * M, (o.h || wide / 9) * M, text, o.fg || '#3a3330', o.bg || '#cfc2ae')
// One plain volume on any outline, from the ground to y1. Its walls are drawn by the caller, per side.
const vol = (k, id, shape, y1, o = {}) => k.tower([id, shape], () => none, { main: y1, tiers: [], ...o })
const flush = { h: 0.01, w: 0.02, out: 0, hex: 0xd9d3c8 }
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

// ---- Engineering Center G: precast panels with tall slits over an open glass ground floor ----
function engineeringG(k, rows) {
  const id = 29216259, row = rows[id][0], tan = 0xe3b985, grey = 0xc2bdb4, brick = 0xb8714f, dark = 0x33302e
  const top = roofs(row, (t) => t[0] > 8 && t[0] < 9)[0][0], body = roofs(row, (t) => t[0] === top)[0][1]
  // The two short south wings are one storey high; the long bar stands clear of them.
  vol(k, id, row[1], 3.37, { roof: 0xe4ddd0, parapet: flush }).edges.filter((e) => [1, 2, 3, 5, 6, 7].includes(e.i)).forEach((e) => { k.zone(e, e.y0, e.y1, { type: 'open', mat: 'brick', hex: brick, storey: 9, bay: 3, win: { w: 1.7, h: 1.5, sill: 1.1, in: 0.2, frame: 0xe4e1da, cols: 2 } }); k.on(e, e.l / 2, 3.37 + 0.1, -0.05, e.l + 0.1, 0.3, 0.25, grey, 'fbtrl') })
  const b = vol(k, id, body, top, { tiers: roofs(row, (t) => t[0] > 10), roof: 0xe4ddd0, parapet: { h: 0.35, w: 0.4, out: 0.1, hex: grey }, plant: { mat: 'panel', hex: 0xcfc8ba } })
  const y0 = b.high, y1 = y0 + 4.2 * M
  const upper = { type: 'open', mat: 'stucco', hex: tan, storey: 99, bay: 2.4, margin: 0.1, win: { w: 0.98, h: 6.5, sill: 0.35, in: 0.42, rows: [0.34, 0.67], frame: 0xe4e1da, reveal: 0xc99c68, bar: 0.05, tint: 0xb9c2cc },
    fins: { every: 2.4, w: 0.3, out: 0.16, hex: 0xd3a672, margin: 0.1 }, bands: [{ at: 'top', h: 0.35, out: 0.2, hex: 0xd3a672 }, { at: 'base', h: 0.3, out: 0.12, hex: 0xd3a672 }] }
  for (const e of b.edges) {
    const l = e.l / M
    k.zone(e, y1, top, l > 4 ? upper : { mat: 'stucco', hex: tan })
    if (l > 11) {
      k.zone(e, y0, y1, { type: 'arcade', mat: 'concrete', hex: grey, in: 3, lintel: 0.95, col: { every: 12, w: 0.7, d: 0.7, hex: 0xd0cbc2 }, soffit: 0xb3aca0, back: { col: 1.6, lines: [0.74], frame: dark, tint: 0xb9b6ae } })
      const n = Math.max(1, Math.round(l / 12))
      for (let i = 0; i <= n; i++) { const u = Math.min(e.l - 0.35 * M, Math.max(0.35 * M, (i * e.l) / n)); for (const [w, h] of [[2.6, 0.25], [1.8, 0.5], [1.2, 0.75]]) k.on(e, u, y1 - (0.95 + h / 2) * M, -0.5 * M, w * M, h * M, 0.9 * M, 0xd0cbc2, 'fbrl') }
    } else k.zone(e, y0, y1, { mat: 'concrete', hex: grey })
  }
  // White stair near Palm Walk, the blue doorway and brick infill of the student centre.
  const n = b.edges.find((e) => !e.level && faces(e) === 'N' && e.l > 40), L = n.l / M
  stair(k, n, L - 21, y0, 2, 3.9, { run: 5.4 })
  const back = { ...n, a: [n.a[0] - n.n[0] * 2.96 * M, n.a[1] - n.n[1] * 2.96 * M] }
  k.on(back, (L * 0.52) * M, y0 + 1.62 * M, 0.05, 4.2 * M, 3.2 * M, 0.12, 0x2f5f94)
  k.entrance(back, (L * 0.52) * M, { wide: 2.6, high: 1.7, canopy: 0, lamps: false, frame: 0xd6d6d4 })
  k.face(back, (L * 0.56) * M, (L * 0.56 + 7) * M, y0, y1, 'brick', brick, 0.06)
  letters(k, n, L * 0.52, y1 - 0.45 * M, 0.02, nameOf('ECG') || 'ENGINEERING CENTER', 7, { bg: '#b8b3aa', h: 0.6 })
}
// ---- Engineering Center A to F: long low brick laboratories joined side by side ----
function engineeringLabs(k, rows) {
  const brick = 0xd1a071, white = 0xeeeae0, spandrel = 0xc98d6c
  for (const id of [29216420, 29216480, 29216547, 29216548, 29216549, 29216555]) {
    const row = rows[id][0], A = id === 29216420
    const wall = (e) => joined(e) || e.l < 3 ? [{ mat: 'brick', hex: brick }] : [{ type: 'open', mat: 'brick', hex: brick, storey: A ? 3.6 : 9, rows: A ? undefined : 1, bay: 4.2, win: { w: 3.3, h: A ? 2.2 : 2.4, sill: 0.8, in: 0.14, cols: 2, rows: [0.78], frame: white, bar: 0.09, reveal: white, panel: { h: 0.2, hex: spandrel }, tint: 0xc9c9ae } }]
    const style = { roof: 0xf0ede6, parapet: { h: 0.7, w: 0.35, out: 0.04, hex: white }, plant: { mat: 'panel', hex: 0xc9c5bc } }
    if (A) {
      // The survey's main roof of A is only its low east strip; the body is a storey higher.
      const [top, shape] = roofs(row)[0]
      for (const e of vol(k, id, row[1], 5.38, { ...style, parapet: flush }).edges) if (e.i === 9) k.zone(e, e.y0, e.y1, { mat: 'brick', hex: brick })
      const a = vol(k, id, shape, top, style)
      for (const e of a.edges) k.zone(e, e.y0, e.y1, wall(e)[0])
      rim(k, a, 0.4, 'brick', brick, 0.05); continue
    }
    const b = k.tower(row, (e, level) => level ? [{ mat: 'panel', hex: 0xd5d0c6 }] : wall(e), style)
    rim(k, b, 0.4, 'brick', brick, 0.05)
  }
  for (const s of ['eng', 'ECB', 'ECC', 'ECD', 'ECF']) door(k, [29216420, 29216480, 29216547, 29216548, 29216549, 29216555], s, { wide: 3.6, frame: 0x5a5a58, canopy: 0xd8d3c8, sign: { fg: '#4a3a30', bg: '#e4dccd' } })
}
// ---- Wexler Hall: eight-storey tower in brick piers and concrete grids, with a low brick wing ----
function wexler(k, rows) {
  const brick = 0xdc9a68, pale = 0xe6dcc9, cast = 0xd9cdb7, dark = 0x3a3431, T = 30407101, W = 30407086
  const low = rows[W][0], high = rows[T][0]
  const shafts = roofs(low, (t) => t[0] > 10 && t[0] < 11), core = roofs(low, (t) => t[0] > 20)
  const w = k.tower(low, (e, level) => {
    if (level || e.l < 5) return [{ mat: 'brick', hex: brick }]
    return [{ mat: 'brick', hex: brick, storey: 3.77, bands: [{ h: 0.26, out: 0.05, hex: pale, first: 1, last: 1 }, { at: 'top', h: 0.9, out: 0.06, hex: pale }] }]
  }, { main: 8.46, tiers: [...shafts.filter((t) => Math.max(...t[1][0].map((p) => p[0])) < 910.5 || Math.min(...t[1][0].map((p) => p[1])) > 1040), ...core], roof: 0xe9dcc6, plant: { mat: 'brick', hex: brick }, parapet: { h: 0.3, w: 0.4, out: 0.07, hex: pale } })
  for (const e of w.edges) if (!e.level && e.l / M > 9 && !joined(e)) for (const m of [1.6, e.l / M - 1.6]) strip(k, e, m, 1.5, w.high, 8.46 - 0.02, 3, { mat: 'stucco', hex: pale, frame: dark, h: 2.3, sill: 0.7 })
  // Slits in the brick shafts at the corners.
  for (const e of w.edges) if (!e.level && e.l / M > 5 && e.l / M < 8 && faces(e) !== 'N') k.zone(part(e, e.l / M / 2 - 0.35, e.l / M / 2 + 0.35), w.high + 2 * M, 10.1, { type: 'curtain', col: 1, frame: dark, tint: 0x8d959c, out: 0.05 }, 0.03)
  const t = k.tower(high, () => none, { roof: 0xe9dcc6, plant: { mat: 'brick', hex: brick }, parapet: { h: 0.9, w: 0.4, out: 0.05, hex: brick } })
  const y0 = t.high, y1 = y0 + 4 * M, rowsN = 7
  for (const e of t.edges) {
    const l = e.l / M
    if (e.level) continue
    if (l < 20) { k.zone(e, y0, t.main, { mat: 'brick', hex: brick }); continue }
    const inset = 1.3
    for (const [a, c] of [[0, inset], [l - inset, l]]) k.zone(part(e, a, c), y0, t.main, { mat: 'brick', hex: brick })
    const g = part(e, inset, l - inset)
    k.zone(g, y0, y1, { type: 'arcade', mat: 'stucco', hex: cast, in: 2, lintel: 0.7, col: { every: (l - 2 * inset) / 6, w: 0.9, hex: brick }, back: { col: 1.4, lines: [0.7], frame: dark }, soffit: cast })
    k.zone(g, y1, t.main, { type: 'open', mat: 'stucco', hex: cast, rows: rowsN, count: 6, margin: 0, win: { w: 2.3, h: 2, sill: 1.1, in: 0.75, cols: 2, frame: dark, reveal: 0xc6b89f, tint: 0x9aa3a8 }, bands: { h: 0.32, out: 0.22, hex: 0xe5dac6, first: 0, lift: 0.85, last: 1 },
      fins: [{ every: (l - 2 * inset) / 6, w: 0.9, out: 0.5, hex: brick, over: 0.9 }, { every: (l - 2 * inset) / 6, half: true, w: 0.12, out: 0.12, hex: 0xc6b89f }] })
    for (let i = 0; i <= 6; i++) { const c = inset + ((l - 2 * inset) * i) / 6; block(k, e, Math.max(0, c - 0.47), Math.min(l, c + 0.47), y1, t.main + 0.9 * M, 0, 0.52, 'brick', brick) }
  }
  rim(k, t, 0.9, 'brick', brick)
  door(k, [W, T], 'WXLR', { wide: 4.4, frame: dark, canopy: pale, sign: { fg: '#4b3527', bg: '#e6dcc9' } })
}
// ---- Engineering Research Center: seven storeys of brick with framed walls of dark glass ----
function research(k, rows) {
  const id = 29216331, row = rows[id][0], brick = 0xbe7350, cast = 0xd8bfa2, dark = 0x2e2c2c
  const body = roofs(row, (t) => t[0] === 18.2), pent = roofs(row, (t) => t[0] > 18.3)
  const o = { roof: 0xb9b3a8, parapet: { h: 0.9, w: 0.4, out: 0.05, hex: brick }, plant: { mat: 'brick', hex: brick } }
  const b = vol(k, id, body[0][1], body[0][0], { ...o, tiers: pent })
  // The two-storey annex on the west side.
  const annex = vol(k, id, row[1], 7.77, { ...o, parapet: flush }).edges.filter((e) => [4, 5, 6].includes(e.i))
  const y0 = b.high, top = body[0][0]
  const glass = (z = {}) => ({ type: 'curtain', col: 1.5, rows: 20, frame: 0x9a9592, tint: 0x6a7284, out: 0.08, mw: 0.045, ...z })
  const slits = { type: 'open', mat: 'brick', hex: brick, storey: 99, bay: 7.6, win: { w: 1.1, h: (top - b.high) / M - 3.2, sill: 1.8, in: 0.45, frame: dark, rows: [0.17, 0.33, 0.5, 0.67, 0.83], reveal: 0x9a5a3e, tint: 0x8b939d } }
  for (const e of annex) { k.zone(e, y0, e.y1, e.l > 12 ? { ...slits, win: { ...slits.win, h: 7.6, sill: 1.6, rows: [0.5] } } : { mat: 'brick', hex: brick }); k.on(e, e.l / 2, e.y1 + 0.15, -0.05, e.l + 0.1, 0.4, 0.25, brick, 'fbtrl') }
  for (const e of b.edges) {
    const l = e.l / M, f = faces(e), [lo, hi] = [y0, top]
    if (f === 'S' && l > 20) {
      // Brick frame round a full wall of glass, which mirrors the concrete prow of ISTB 1.
      k.zone(part(e, 0, 2), lo, hi, { mat: 'brick', hex: brick }); k.zone(part(e, l - 2, l), lo, hi, { mat: 'brick', hex: brick })
      k.zone(part(e, 2, l - 2), lo, hi - 1.2 * M, glass({ rows: 20 }), -0.35)
      k.zone(e, hi - 1.2 * M, hi, { mat: 'brick', hex: brick }, 0.02)
      for (const [m, s] of [[2, left], [l - 2, right]]) { const q = s(e, m * M, -0.35, 0); k.face(q, 0, q.l, lo, hi, 'brick', brick) }
    } else if (f === 'N' && l < 7 && e.mid[1] < 1080) k.zone(e, lo, hi, glass({ rows: 17, frame: 0x4a4a4e, tint: 0x7d8890 }))
    else k.zone(e, lo, hi, l > 12 ? slits : { mat: 'brick', hex: brick })
  }
  rim(k, b, 0.9, 'brick', brick)
  // North entrance in the notch: concrete canopy beam with the name, glass lobby below.
  const n = b.edges.filter((e) => faces(e) === 'N' && e.mid[0] < 954 && e.mid[1] < 1080).sort((p, q) => q.l - p.l)[0]
  const f = { ...n, a: [n.a[0] + n.n[0] * 3.4 * M, n.a[1] + n.n[1] * 3.4 * M] }, l = n.l / M
  block(k, n, -1.2, l, y0 + 4 * M, y0 + 6.1 * M, 0, 3.6, 'stucco', cast)
  k.zone(f, y0, y0 + 4 * M, { type: 'curtain', col: 1.5, lines: [0.7], frame: dark, tint: 0xb7a893 })
  k.entrance(f, n.l / 2, { wide: 3, high: 2.1, canopy: 0, lamps: false, frame: dark, tone: 'lobby' })
  letters(k, n, l / 2 - 0.4, y0 + 5 * M, 3.62, 'ENGINEERING RESEARCH CENTER', 5.4, { h: 0.6, bg: '#cdb497' })
}

// { ids, name, match: 'matched' | 'approximate', refs: [photo pages], build(k, rows) }
export const buildings = [
  { ids: [157628503], name: 'Noble Library', match: 'approximate', refs: ['https://tours.asu.edu/tempe/noble-library', 'https://lib.asu.edu/locations/noble'], build: noble },
  { ids: [29216259], name: 'Engineering Center G', match: 'approximate', refs: ['https://tours.asu.edu/tempe/engineering-center'], build: engineeringG },
  { ids: [30407086, 30407101], name: 'Wexler Hall', match: 'approximate', refs: ['https://tours.asu.edu/tempe/charles-wexler-hall'], build: wexler },
  { ids: [29216331], name: 'Engineering Research Center', match: 'approximate', refs: ['https://tours.asu.edu/tempe/engineering-research-center', 'https://commons.wikimedia.org/wiki/File:Architecture,_Arizona_State_University_Campus,_Tempe,_Arizona_-_panoramio_(35).jpg', 'https://commons.wikimedia.org/wiki/File:Architecture,_Arizona_State_University_Campus,_Tempe,_Arizona_-_panoramio_(36).jpg'], build: research },
  { ids: [29216420, 29216480, 29216547, 29216548, 29216549, 29216555], name: 'Engineering Center A to F', match: 'approximate', refs: ['https://commons.wikimedia.org/wiki/File:Architecture,_Arizona_State_University_Campus,_Tempe,_Arizona_-_panoramio_(5).jpg', 'https://commons.wikimedia.org/wiki/File:Architecture,_Arizona_State_University_Campus,_Tempe,_Arizona_-_panoramio_(6).jpg'], build: engineeringLabs },
]
