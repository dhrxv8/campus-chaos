// Noble Library, engineering, Wexler, physical and life sciences, ISTB and Biodesign.
import { lifeBridge, greenhouse, linkRoof } from './life-sciences.js'
import { lifeC } from '../../../geo/landmark-plans.js'
import { builtGround, line } from './ground.js'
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
  const brick = 0xd0915f, shade = 0xb0703f, dark = 0x2f2b29, id = 157628503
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
    } else if (f === 'S' && l > 14) {
      // Street photo April 2025: a blank brick bay, then long deep windows on all three floors.
      if (e.mid[1] < 1102) { plain(e, 0, l, y0, y2); plain(e, l - 8, l, y2); k.zone(part(e, 0, l - 8), y2, y3, { ...slot, count: 1, margin: 0 }); continue }
      const m = 15; plain(e, 0, m)
      const s = part(e, m, l), n = Math.max(1, Math.round((l - m) / 7.6))
      for (const [a, t, h, sill] of [[y0, y0 + 4.2 * M, 2.7, 0.5], [y0 + 4.2 * M, y0 + 8.2 * M, 1.5, 1.6], [y0 + 8.2 * M, y3, 1.4, 1.5]]) k.zone(s, a, t, { ...slot, count: n, margin: 0, win: { ...slot.win, h, sill, in: 0.6 } })
    }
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
  const d = place('lab'), at = k.facing([id], d.x, d.y)
  if (at) k.entrance(at[0], at[1] - 1.7, { name: nameOf('lab'), wide: 2.4, high: 1.6, frame: dark, canopy: 0, lamps: false, sign: { w: 3, h: 0.36, fg: '#f3e9da', bg: '#4a3a33' } })
}

// ---- Engineering Center G: precast panels with tall slits over an open glass ground floor ----
function engineeringG(k, rows) {
  const id = 29216259, row = rows[id][0], tan = 0xe2b272, grey = 0xc2bdb4, brick = 0xb8714f, dark = 0x33302e
  const top = roofs(row, (t) => t[0] > 8 && t[0] < 9)[0][0], body = roofs(row, (t) => t[0] === top)[0][1]
  // The two short south wings are one storey high; the long bar stands clear of them.
  vol(k, id, row[1], 3.37, { roof: 0xe4ddd0, parapet: flush }).edges.filter((e) => [1, 2, 3, 5, 6, 7].includes(e.i)).forEach((e) => { k.zone(e, e.y0, e.y1, { type: 'open', mat: 'brick', hex: brick, storey: 9, bay: 3, win: { w: 1.7, h: 1.5, sill: 1.1, in: 0.2, frame: 0xe4e1da, cols: 2 } }); k.on(e, e.l / 2, 3.37 + 0.1, -0.05, e.l + 0.1, 0.3, 0.25, grey, 'fbtrl') })
  const b = vol(k, id, body, top, { tiers: roofs(row, (t) => t[0] > 10), roof: 0xe4ddd0, parapet: { h: 0.35, w: 0.4, out: 0.1, hex: grey }, plant: { mat: 'panel', hex: 0xcfc8ba } })
  const y0 = b.high, y1 = y0 + 4.2 * M
  const upper = { type: 'open', mat: 'stucco', hex: tan, storey: 99, bay: 2.4, margin: 0.1, win: { w: 1.16, h: 6.5, sill: 0.35, in: 0.5, rows: [0.34, 0.67], frame: 0xe4e1da, reveal: 0xc99c68, bar: 0.05, tint: 0xb9c2cc },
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
// 3DEP roof surfaces in metres above the campus datum, checked against the 2025 aerial.
const engineeringRoof = { 29216480: 6.34, 29216547: 5.85, 29216548: 6.24, 29216549: 5.77, 29216555: 6.1 }
const engineeringCRoof = [[[899.7, 1134.73], [928.45, 1134.03], [928.45, 1146.84], [899.7, 1146.7]]]
const engineeringFRoof = [[
  [896.4, 1098.8], [924.6, 1098.8], [924.8, 1106.35],
  [930.7, 1106.35], [930.7, 1107.75], [901.85, 1107.75], [901.85, 1108.58],
  [898.9, 1108.58], [898.9, 1107.75], [896.4, 1106.65],
]]
// Bounds of rooftop mechanical runs and groups. The boxwork follows their mass in the survey.
const engineeringPlant = {
  29216480: [
    [882.55, 1152.15, 886.95, 1153.95, 7.79],
    [906.5, 1152, 911.25, 1153.4, 7.77],
    [912.45, 1149.95, 917.35, 1151.4, 7.78],
    [912.8, 1152.1, 918.1, 1153.75, 7.75],
    [920.25, 1151.95, 924.65, 1153.4, 7.72],
    [925.2, 1152.32, 930.65, 1153.42, 7.73],
    [909.85, 1147.7, 911.25, 1157.5, 7.51],
    [918.65, 1147.55, 919.35, 1154.7, 7.5],
    [924, 1147.65, 924.85, 1152.6, 7.51],
    [911.75, 1153.4, 912.65, 1155.8, 7.52],
    [916.1, 1152.1, 919.4, 1154.7, 7.42],
    [921.75, 1156.1, 929.4, 1157.35, 7.85],
  ],
  29216547: [
    [895.35, 1139.6, 898.65, 1141.55, 7.84],
    [904.9, 1136.95, 906.55, 1138.2, 8.32],
    [913.7, 1139.65, 916.9, 1141.6, 8.99],
    [920.15, 1139.65, 922.35, 1141.6, 8.99],
    [915.35, 1144.9, 916.9, 1145.95, 8.44],
    [923.05, 1144.85, 924.4, 1145.9, 8.45],
  ],
  29216548: [
    [881.75, 1132.05, 904.85, 1132.86, 7.76],
    [904.85, 1132.05, 914.6, 1132.86, 7.36],
    [908.6, 1122.21, 926.85, 1122.96, 7.52],
    [907.8, 1122.35, 908.63, 1125.73, 7.62],
    [894.85, 1127.55, 899.25, 1128.83, 7.84],
    [888.6, 1127.93, 891.25, 1129.4, 8.54],
    [897.1, 1128.55, 898.55, 1132.1, 7.52],
    [902.8, 1128.5, 904.18, 1131.65, 7.67],
    [912.15, 1127.45, 919.2, 1128.2, 7.78],
    [919.05, 1123.8, 919.88, 1128.2, 7.58],
    [921.75, 1124.15, 926.8, 1125.17, 7.67],
    [923.3, 1126.2, 925.85, 1128.18, 10.28],
    [923.45, 1129.7, 925.82, 1131.43, 10.26],
  ],
  29216549: [
    [894.95, 1113.42, 896.85, 1115.25, 7.86],
    [899.1, 1110.05, 900.9, 1116.68, 7.85],
    [906.75, 1116.66, 913.05, 1119.85, 8.83],
  ],
  29216555: [
    [882.05, 1102.0, 884.65, 1104.2, 8.18],
    [926.05, 1102.38, 929.35, 1104.32, 8.2],
  ],
}
function engineeringLabs(k, rows) {
  const white = 0xeeeae0, spandrel = 0xc98d6c
  const roofStep = (shape, low, high, wall, roof) => {
    for (const e of k.sides(shape)) k.face(e, 0, e.l, low * M, high * M, 'panel', wall)
    k.cap(shape, high * M, roof)
  }
  for (const id of [29216420, 29216480, 29216547, 29216548, 29216549, 29216555]) {
    const row = rows[id][0], A = id === 29216420, brick = A ? 0xd1a071 : 0xc27b5a
    const style = { roof: 0xf0ede6, parapet: { h: 0.35, w: 0.35, out: 0.04, hex: white }, plant: { mat: 'panel', hex: 0xc9c5bc } }
    if (A) {
      // The survey's main roof of A is only its low east strip; the body is a storey higher.
      const [top, shape] = roofs(row)[0]
      const low = vol(k, id, row[1], 5.38, { ...style, parapet: flush })
      const east = low.edges.find((e) => e.i === 9)
      k.zone(east, east.y0, east.y1, { mat: 'brick', hex: brick })
      const a = vol(k, id, shape, top, { ...style, parapet: { ...style.parapet, h: 0.7 } })
      // Street photos April 2025: unbroken window bands over wine-red panels, deep ribbed concrete ledges
      // over each floor, and plain brick at both ends.
      for (const e of a.edges) {
        if (joined(e) || e.l < 12 || /E|W/.test(faces(e))) { k.zone(e, e.y0, e.y1, { mat: 'brick', hex: brick }); continue }
        k.zone(e, e.y0, e.y1, { type: 'curtain', rows: 3, col: 1.9, frame: 0xd8d6cf, mw: 0.09, out: 0.1, tint: 0x8a7c64, spandrel: { h: 0.85, hex: 0x8d5a55 }, lines: [0.72] })
        for (let j = 1; j <= 3; j++) { const y = e.y0 + ((e.y1 - e.y0) * j) / 3, n = Math.round(e.l / 0.95)
          k.on(e, e.l / 2, y - 0.02, 0.45, e.l, 0.16, 0.9, 0xb7afa3, 'frltu'); k.on(e, e.l / 2, y - 0.1, 0.86, e.l, 0.34, 0.1, 0xb7afa3, 'frltu')
          for (let i = 1; i < n; i++) k.on(e, (i * e.l) / n, y - 0.17, 0.45, 0.12, 0.16, 0.8, 0xa59d92, 'frlu') }
      }
      // On the Palm Walk end, the 2025 aerial and 3DEP show the low cover next to A's north court.
      k.box(883.62, 5.2 * M - 0.1, 1175.2, 4.08, 0.2, 7.65, 0xd4c9b7)
      rim(k, a, 0.4, 'brick', brick, 0.05)
      continue
    }
    // Street photo March 2017: B, D and F turn a blank brick wall on a concrete foot to Palm Walk.
    const blank = (e) => faces(e) === 'W' && e.mid[0] < 883
    const C = id === 29216547, E = id === 29216549, F = id === 29216555
    const main = engineeringRoof[id]
    const wall = { mat: 'brick', hex: brick }
    const windowBand = { ...wall, type: 'open', rows: 1, bay: 4.2, win: { w: 3.3, h: 2.4, sill: 0.8, in: 0.14, cols: 2, rows: [0.78], frame: white, bar: 0.09, reveal: white, panel: { h: 0.2, hex: spandrel }, tint: 0xc9c9ae } }
    // F's west roof touches the north court's trees. Their returns are part of the survey's tall tiers.
    const tiers = F || E ? [] : roofs(row, ([y]) => y * 1.6 < 10)
    const b = k.tower(row, (e) => {
      if (blank(e)) return [{ h: 1, mat: 'concrete', hex: 0xb9b0a3 }, wall]
      return joined(e) || e.l < 3 ? wall : windowBand
    }, { ...style, main: main * M, tiers })
    if (C) roofStep(engineeringCRoof, main, 6.91, 0xd5d1c5, style.roof)
    if (F) {
      roofStep(engineeringFRoof, main, 7.8, 0xa8a29a, 0x65676b)
      // The current aerial shows four dark rows at the east end of the raised roof.
      for (let i = 0; i < 4; i++) {
        k.box(920.05, 7.8 * M + 0.09, 1099.65 + i * 1.2, 7.25, 0.12, 0.83, 0x3d4955)
      }
      k.box(911.35, 9.1 * M, 1100.8, 5.25, 2.6 * M, 2.45, 0xd2cfc3)
    }
    for (const [x0, z0, x1, z1, height] of engineeringPlant[id]) {
      k.box((x0 + x1) / 2, (main + height) * M / 2, (z0 + z1) / 2,
        x1 - x0, (height - main) * M, z1 - z0, 0xd3cfc4, 0, 'fbrlt')
    }
    // C and E stand behind the approximately 4.4 m Palm Walk covers. Their posts stay off the approach.
    if (C || E) {
      const e = b.edges.find((edge) => faces(edge) === 'W')
      const top = 4.42 * M, depth = C ? 1.18 : 1.75
      k.on(e, e.l / 2, top - 0.09, depth / 2, e.l - 0.2, 0.18, depth, white, 'fbrltu')
      k.on(e, e.l / 2, top - 0.17, depth - 0.06, e.l - 0.2, 0.13, 0.12, 0x946b57)
      for (const fraction of [0.06, 0.28, 0.72, 0.94]) {
        const [x, , z] = k.P(e, e.l * fraction, 0, depth - 0.13)
        k.post(x, z, elevation(x, z) - 0.05, top - 0.16, 0.068, 0x795444, 6)
      }
    }
    rim(k, b, 0.29, 'brick', brick, 0.05)
  }
  for (const [site, id] of [['eng', 29216420], ['ECD', 29216548], ['ECF', 29216555]]) {
    door(k, [id], site, { wide: 3.6, frame: 0x5a5a58, canopy: 0xd8d3c8, sign: { fg: '#4a3a30', bg: '#e4dccd' } })
  }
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
  for (const e of w.edges) if (!e.level && e.l / M > 9 && !joined(e)) for (const m of faces(e) === 'S' ? [e.l / M * 0.38, e.l / M * 0.6] : [1.6, e.l / M - 1.6]) strip(k, e, m, faces(e) === 'S' ? 1.25 : 1.5, w.high, 8.46 - 0.02, 3, { mat: 'stucco', hex: pale, frame: dark, h: 2.3, sill: 0.7 })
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
    // Each window box: dark glass on the left, a cast panel splayed back to it on the right.
    const bw = ((l - 2 * inset) / 6) * M, fh = (t.main - y1) / rowsN
    for (let i = 0; i < 6; i++) for (let j = 0; j < rowsN; j++) { const c = inset * M + (i + 0.5) * bw, a = y1 + j * fh + 1.1 * M, d = a + 2 * M; k.quad('paint', k.P(e, c - 0.02, a, -0.44), k.P(e, c + 1.14 * M, a, -0.02), k.P(e, c + 1.14 * M, d, -0.02), k.P(e, c - 0.02, d, -0.44), 0xb9ab93) }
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
    } else if (f === 'E' && l > 30) {
      // Service side: plain brick with louvred openings at the south end, then a concrete grid with brick infill.
      const S = e.t[1] > 0 ? [l - 13, l] : [0, 13], G = e.t[1] > 0 ? [0, l - 13] : [13, l], s = part(e, ...S), g = part(e, ...G)
      k.zone(s, lo, hi, { mat: 'brick', hex: brick })
      for (let j = 0; j < 6; j++) { const y = lo + (2.4 + j * 4.5) * M, u = s.l / 2, w = 1.9 * M, h = (j ? 2.2 : 3.4) * M; if (y + h / 2 > hi) break; k.on(s, u, y, 0.015, w, h, 0.03, dark, 'f'); for (let q = 0; q < 9; q++) k.on(s, u, y - h / 2 + (q + 0.5) * h / 9, 0.05, w, 0.05, 0.05, 0x7a7168, 'ftu') }
      k.zone(g, lo, hi, { type: 'open', mat: 'concrete', hex: cast, storey: 4.5, bay: 4.2, margin: 0.4, win: { w: 2.7, h: 3, sill: 0.35, in: 0.6, cols: 2, frame: dark, reveal: 0xc9b295, tint: 0x5f6a72, panel: { h: 0.36, hex: 0xb98a66 } } }, 0.18)
      for (let u = 0; u <= g.l; u += 4.2 * 2 * M) k.on(g, Math.min(g.l - 0.3, u + 0.3), (lo + hi) / 2, 0.26, 0.75, hi - lo, 0.16, cast, 'frl')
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

// ---- Goldwater Center: brick towers with loggias, white ribbon-window walls, grey panel fields ----
function goldwater(k, rows) {
  const id = 30407135, row = rows[id][0], brick = 0xcf8f6a, grey = 0xdcdcd8, white = 0xeceeed, dark = 0x33363a
  const b = k.tower(row, () => none, { tiers: [], roof: 0xe9e9e6, parapet: { h: 0.7, w: 0.4, out: 0.06, hex: 0xe6dcd0 } })
  const y0 = b.high, y1 = b.main, f = (y1 - y0) / 7
  const ribbon = { type: 'open', mat: 'panel', hex: white, storey: 99, count: 2, margin: 0.5, win: { w: 6.9, h: 1.75, sill: 1.5, in: 0.12, cols: 5, frame: 0xc3cacf, tint: 0xa9bccb } }
  // The long east side: white panel strips the full height of the wall, standing clear of the brick between them,
  // so the wall reads as almost all white from McAllister (street photos April 2013 and April 2025).
  const field = (e, m0, m1, wins) => {
    const s = part(e, m0, m1), out = 0.7 * M
    for (let j = 0; j < 7; j++) k.zone(s, y0 + j * f, y0 + (j + 1) * f, { type: 'open', mat: 'panel', hex: white, storey: 99, count: wins, margin: 0, win: { w: 1.25, h: 1.9, sill: 1.1, in: 0.6, frame: dark, reveal: 0xd9d9d6, tint: 0x8d979f } }, out)
    k.face(right(s, s.l, 0, out), 0, out, y0, y1, 'panel', white); k.face(left(s, 0, 0, out), 0, out, y0, y1, 'panel', white)
    k.on(s, s.l / 2, y1 + 0.03, out / 2, s.l, 0.06, out, white, 'fu')
  }
  const east = (e) => {
    const l = e.l / M, n = Math.round(l / 13), w = l / n
    for (let i = 0; i < n; i++) {
      const o = i * w
      for (const [a, c] of [[0, 1], [6, 8], [11.4, w]]) k.zone(part(e, o + a, o + c), y0, y1, { mat: 'brick', hex: brick })
      for (let j = 0; j < 7; j++) k.hole(e, (o + 6.55) * M, (o + 7.45) * M, y0 + j * f + 2 * M, y0 + j * f + 2.95 * M, 0.02, { in: 0.02, frame: dark })
      field(e, o + 1, o + 6, 2); field(e, o + 8, o + 11.4, 2)
    }
  }
  // White upright strips holding one small window per floor, on the plain brick west side.
  const west = (e, at) => { k.zone(e, y0, y1, { mat: 'brick', hex: brick }); for (const m of at) for (let j = 1; j < 7; j++) { if ((j + Math.round(m)) % 4 === 0) continue; strip(k, e, m, 0.95, y0 + j * f, y0 + (j + 1) * f - 0.5 * M, 1, { mat: 'panel', hex: white, h: 1.9, sill: 0.7, frame: dark }) } }
  const loggia = (e, m0, m1, js) => {
    k.zone(part(e, m0, m0 + 0.9), y0, y1, { mat: 'brick', hex: brick }); k.zone(part(e, m1 - 0.9, m1), y0, y1, { mat: 'brick', hex: brick })
    const s = part(e, m0 + 0.9, m1 - 0.9)
    for (let j = 0; j < 7; j++) {
      const a = y0 + j * f
      if (!js.includes(j)) { k.zone(s, a, a + f, { mat: 'brick', hex: brick }); continue }
      k.zone(s, a, a + 0.6 * M, { mat: 'brick', hex: brick }); k.zone(s, a + f - 0.5 * M, a + f, { mat: 'brick', hex: brick })
      k.zone(s, a + 0.6 * M, a + f - 0.5 * M, { type: 'arcade', in: 2.2, lintel: 0.02, hex: brick, col: { every: 99, w: 0.05 }, soffit: 0xb98a70, back: { type: 'solid', mat: 'panel', hex: 0xb9b6b0 } })
      k.on(s, s.l * 0.5, a + f * 0.5, -1.2 * M, 1.5 * M, f - 1.1 * M, 0.25, 0xe8e6e0)
      for (const t of [0.2, 0.42, 0.64]) k.on(s, s.l / 2, a + (0.6 + t * 1.6) * M, -0.15, s.l, 0.03, 0.03, 0xdcdcdc, 'fbtu')
    }
  }
  for (const e of b.edges) {
    const F = faces(e), l = e.l / M, z = e.mid[1]
    if (F === 'E' && l > 20) east(e)
    else if (F === 'N' && l < 10 && e.mid[0] > 1010) {
      k.zone(e, y0, y1, { mat: 'brick', hex: brick })
      for (let j = 0; j < 7; j++) strip(k, e, l - 1.7, 2, y0 + j * f + 0.5 * M, y0 + (j + 1) * f - 0.5 * M, 1, { mat: 'panel', hex: white, h: 1.8, sill: 0.6, frame: dark, glass: 0.55, out: 0.12 })
    }
    else if (F === 'W' && l > 20) {
      if (z > 1028) { loggia(e, l - 6.6, l, [2, 4, 6]); west(part(e, 0, l - 6.6), [6.5, 14.5, 16.3, 23.5, 25.3]); k.face(e, (l - 5.6) * M, (l - 1.2) * M, y0 + 0.2, y0 + 3 * M, 'tile', 0xb8b4ad, 0.03) } else west(e, [8, 9.8, 17, 18.8, 27, 28.8, 35])
    } else if ((F === 'S' || F === 'N') && l > 12) {
      const g = y0 + 4.4 * M
      if (F === 'S') { k.zone(e, y0, g, { type: 'arcade', mat: 'panel', hex: white, in: 2.6, lintel: 0.9, col: { every: l / 2, w: 0.9 }, back: { col: 1.5, lines: [0.72], frame: dark, tint: 0xc7bba2 } }) } else k.zone(e, y0, g, { mat: 'brick', hex: brick })
      k.zone(e, g, y1, { ...ribbon, storey: (y1 - g) / 6 / M })
    } else if (F === 'S' && z > 1052 && e.mid[0] < 1002) loggia(e, 0, l, [1, 3, 5])
    else if (F === 'S' && z > 1052) k.zone(e, y0, y1, { type: 'open', mat: 'brick', hex: brick, rows: 7, count: 1, shift: () => -0.3, margin: 0.2, win: { w: 1.4, h: 2.1, sill: 1.2, in: 0.8, frame: dark, reveal: white } })
    else if (F === 'N' && z < 1001 && e.mid[0] < 1003) loggia(e, 0, l, [2, 4, 6])
    else k.zone(e, y0, y1, { mat: 'brick', hex: brick })
  }
  rim(k, b, 0.55, 'brick', brick, 0.075, (e) => !((faces(e) === 'S' || faces(e) === 'N') && e.l / M > 12))
  // White plant storey with a bowed east side, set back from the west edge.
  const bow = [[1000.4, 1004.6], [1012.6, 1004.6], [1014.6, 1010], [1015.9, 1018], [1016.3, 1027], [1015.9, 1036], [1014.6, 1044], [1012.6, 1050.4], [1000.4, 1050.4]]
  for (const e of k.sides([bow])) { k.face(e, 0, e.l, y1, 22.08, 'panel', white); k.on(e, e.l / 2, 22.12, 0, e.l + 0.15, 0.25, 0.25, 0xdfe3e4) }
  k.cap([bow], 22.08, 0xf1f1ee)
  const s = b.edges.find((e) => e.i === 1), back = { ...s, a: [s.a[0] - s.n[0] * 2.55 * M, s.a[1] - s.n[1] * 2.55 * M] }
  k.entrance(back, s.l * 0.72, { wide: 3.2, high: 2, canopy: 0, lamps: false, frame: 0xc9ccce })
  letters(k, s, s.l / M / 2, y0 + 3.95 * M, 0.02, 'GOLDWATER CENTER FOR SCIENCE AND ENGINEERING', 9.4, { h: 0.62, bg: '#dfe1e0', fg: '#4c4a48' })
  door(k, [id], 'GWC', { wide: 3, frame: dark, canopy: 0x9b9b98, name: '' })
}
// ---- Schwada: peach brick boxes under white concrete roof beams with a coral edge ----
function schwada(k, rows) {
  const id = 28866501, row = rows[id][0], brick = 0xd8936c, band = 0xb06a48, white = 0xf2efe8, coral = 0xd9785a, stone = 0xbdb09c, dark = 0x322f2e
  const [top, shape] = roofs(row)[0], opt = { base: 1.35, plinth: 0xc7bfb2, roof: 0xefeae0 }
  const box = (e, y0, y1) => { k.zone(e, y0, y1, { mat: 'brick', hex: brick }); k.on(e, e.l / 2, y0 + (y1 - y0) * 0.45, 0.012, e.l, 0.22, 0.03, band, 'ftu'); k.on(e, e.l / 2, y1 - 0.35, 0.012, e.l, 0.26, 0.03, band, 'ftu') }
  for (const e of vol(k, id, row[1], 4.98, { ...opt, parapet: flush }).edges) if ([18, 19, 20, 21, 22, 0].includes(e.i)) { box(e, 1.35, 4.98); k.on(e, e.l / 2, 5.05, 0, e.l + 0.1, 0.2, 0.3, white) }
  const b = vol(k, id, shape, top, { ...opt, tiers: roofs(row, (t) => t[0] > 10), parapet: flush, plant: { mat: 'panel', hex: 0xe5e1d8 } })
  const y0 = b.high
  for (const e of b.edges) {
    const l = e.l / M, F = faces(e), z = e.mid[1]
    const block2 = (F === 'S' && z > 1168 && z < 1170) || (e.i === undefined)
    if (block2 || (l < 5)) { box(e, y0, top + 0.6); k.on(e, e.l / 2, top + 0.66, -0.1, e.l + 0.12, 0.16, 0.4, white, 'fbtrl'); if (block2) k.cap([[[1014.6, 1160], [1018.4, 1160], [1018.4, 1168.8], [1014.6, 1168.8]]], top + 0.6, 0xefeae0); continue }
    // Two storeys: brick, a pebble band, brick, then a shadow gap of glass under the eaves.
    const g0 = l < 16 && F === 'S'
    if (g0) k.zone(e, y0, top - 0.75, { type: 'open', mat: 'aggregate', hex: stone, rows: 2, bay: 2.6, margin: 0, win: { w: 1.9, h: 3.6, sill: 0.9, in: 0.6, frame: dark, rows: [0.4], tint: 0x7c848a }, fins: { every: 2.6, w: 0.55, out: 0.5, hex: 0xd9a07a } })
    else {
      const long = F !== 'S' && l > 30
      k.zone(e, y0, y0 + 3.3 * M, long ? { type: 'open', mat: 'brick', hex: brick, storey: 99, bay: 7.4, win: { w: 1.2, h: 2.4, sill: 0.6, in: 0.3, frame: dark } } : { mat: 'brick', hex: brick })
      k.face(e, 0, e.l, y0 + 3.3 * M, y0 + 4.5 * M, 'aggregate', stone, 0.03); k.on(e, e.l / 2, y0 + 3.9 * M, 0.01, e.l, 1.2 * M, 0.03, stone, 'tu')
      k.zone(e, y0 + 4.5 * M, top - 0.75, { mat: 'brick', hex: brick }); k.on(e, e.l / 2, y0 + 5 * M, 0.012, e.l, 0.2, 0.03, band, 'ftu')
    }
    k.zone(e, top - 0.75, top, { type: 'curtain', col: 1.6, frame: dark, tint: 0x70767a, storey: 99 }, -0.3)
    k.on(e, e.l / 2, top - 0.75, -0.15, e.l, 0.03, 0.32, stone, 't')
    // Overhanging roof: slab, coral cap, and the white beam ends below it.
    k.on(e, e.l / 2, top - 0.02, 0.5, e.l + 2, 0.28, 1.35, white); k.on(e, e.l / 2, top + 0.17, 0.5, e.l + 2.05, 0.12, 1.42, coral)
    const n = Math.max(1, Math.round(l / 3))
    for (let i = 0; i <= n; i++) k.on(e, (i * e.l) / n, top - 0.38, 0.42, 0.28, 0.46, 1.4, white, 'frlu')
  }
  // Long white ramp wall on the south-east.
  const s = b.edges.filter((e) => faces(e) === 'S' && e.l / M > 12 && e.l / M < 17)[0]
  if (s) { k.on(s, s.l * 0.5, 1.9, 1.7, s.l + 0.6, 1.5, 0.25, 0xe3ded4); k.on(s, s.l * 0.5, 2.7, 1.7, s.l + 0.7, 0.1, 0.35, white) }
  door(k, [id], 'SCOB', { wide: 4.6, frame: dark, canopy: 0xd9d2c5, sign: { fg: '#5a3a2a', bg: '#efe6d8' } })
}
// ---- ISTB 1: concrete box of louvred windows with a steel plant roof, beside a wedge-shaped wing ----
function istb1(k, rows) {
  const id = 28866562, row = rows[id][0], cast = 0xbfbbb0, soft = 0xaca79c, steel = 0xaab4bb, dark = 0x3a4348
  const b = k.tower(row, () => none, { tiers: [], roof: 0xeceae5, parapet: { h: 0.6, w: 0.5, out: 0.03, hex: cast } })
  const y0 = b.high, y1 = b.main, g = y0 + 4.6 * M, f = (y1 - g) / 3
  // Three window rows; next to each window a bay of white louvres between fins.
  const louvred = (e, m0, m1, y, n3 = 3, blades = 10) => {
    const s = part(e, m0, m1), n = Math.max(1, Math.round((m1 - m0) / 2.9)), w = s.l / n
    k.zone(s, y, y + n3 * f, { type: 'open', mat: 'concrete', hex: cast, rows: n3, count: n, margin: 0, win: { w: 2.9, h: 3, sill: 0.75, in: 0.5, cols: 2, frame: dark, reveal: soft, tint: 0x8fa0ab } })
    for (let j = 0; j < n3; j++) for (let i = 0; i < n; i++) {
      const c = (i + 0.27) * w, y2 = y + j * f + 0.75 * M
      for (let q = 0; q < blades; q++) k.on(s, c, y2 + ((q + 0.5) * 3 * M) / blades, -0.05, 1.35 * M, 0.05, 0.16, steel, 'ftu')
      for (const u of [c - 0.7 * M, c + 0.7 * M]) k.on(s, u, y2 + 1.5 * M, 0.03, 0.05, 3 * M, 0.34, steel, 'frl')
    }
  }
  const under = (e, deep = 2.4, every = 7) => k.zone(e, y0, g, { type: 'arcade', mat: 'concrete', hex: cast, in: deep, lintel: 0.5, col: { every, w: 0.75, round: true, hex: soft }, soffit: 0xc9c1b2, back: { col: 1.7, lines: [0.68], frame: 0x9aa3a6, tint: 0x9fb0a6 } })
  for (const e of b.edges) {
    const l = e.l / M, F = faces(e)
    if (e.i === 7) { // long east side
      under(e); k.zone(part(e, 0, 9), g, y1, { mat: 'concrete', hex: cast }); louvred(e, 9, l, g)
    } else if (e.i === 6 || e.i === 4) { // open concrete box end with glass and sunshades
      under(e, 2.4, 7)
      if (l < 8) { k.zone(e, g, y1, { mat: 'concrete', hex: cast }); continue }
      const s = part(e, 0.6, l - 0.6), d = -1.1 * M
      k.zone(s, g + 0.5 * M, y1 - 0.5 * M, { type: 'curtain', rows: 3, col: 1.75, lines: [0.22, 0.8], frame: 0xaab6bc, spandrel: { h: 0.5, mat: 'concrete', hex: soft }, tint: 0xa9bfcb }, d)
      for (const [a, c] of [[0, 0.6], [l - 0.6, l]]) k.face(e, a * M, c * M, g, y1, 'concrete', cast)
      k.face(e, 0, e.l, g, g + 0.5 * M, 'concrete', cast); k.face(e, 0, e.l, y1 - 0.5 * M, y1, 'concrete', cast)
      k.face(right(s, 0, d, 0), 0, -d, g, y1, 'concrete', soft); k.face(left(s, s.l, d, 0), 0, -d, g, y1, 'concrete', soft)
      k.on(s, s.l / 2, g + 0.5 * M - 0.02, d / 2, s.l, 0.04, -d, soft, 't'); k.on(s, s.l / 2, y1 - 0.5 * M + 0.02, d / 2, s.l, 0.04, -d, soft, 'u')
      for (let j = 0; j < 3; j++) { const y = g + 0.5 * M + (j + 0.28) * f * 0.93; for (let q = 0; q < 6; q++) k.on(s, s.l / 2, y, 0.1 + q * 0.13, s.l, 0.03, 0.09, steel, 'fbtu'); for (let q = 0; q <= 4; q++) k.on(s, (s.l * q) / 4, y, 0.05, 0.05, 0.1, 1.5, steel) }
    } else if (e.i === 11) { // the court side of the wedge: louvred windows, then the blank prow wall with the name
      const p = l - 9
      k.zone(part(e, p, l), y0 - 0.2, y1 + 0.55, { mat: 'concrete', hex: cast }, 0.05); under(part(e, 0, p)); louvred(e, 0, p, g)
      letters(k, e, l - 4.6, y0 + 4.6 * M, 0.06 * 1.6, 'INTERDISCIPLINARY SCIENCE AND TECHNOLOGY BUILDING 1', 6.6, { h: 0.5, bg: '#c5beb1', fg: '#4a4845' })
    } else if ([12, 13, 14, 15].includes(e.i)) {
      if (e.i !== 12) { under(e); louvred(e, 0, l, g, 3, 8); continue }
      // Street side: the edge of the prow, three glass-railed balconies in a deep recess, then windows.
      const q = 0.7, p = 7.6
      k.zone(part(e, 0, q), y0, y1 + 0.55, { mat: 'concrete', hex: cast }); under(part(e, p, l)); louvred(e, p, l, g, 3, 8)
      const s = part(e, q, p)
      k.zone(s, y0, y1 - 0.4 * M, { type: 'curtain', rows: 4, col: 1.9, lines: [0.7], frame: 0x9aa3a6, tint: 0x8d9c98 }, -2.2 * M)
      k.face(e, q * M, p * M, y1 - 0.6 * M, y1, 'concrete', cast); k.face(right(s, 0, -2.2 * M, 0), 0, 2.2 * M, y0, y1, 'concrete', soft); k.face(left(s, s.l, -2.2 * M, 0), 0, 2.2 * M, y0, y1, 'concrete', soft)
      for (let j = 0; j < 3; j++) {
        const y = g + j * f
        k.on(s, s.l / 2, y, -0.4, s.l, 0.28, 2.6, cast, 'fbrltu'); k.pane(s, s.l / 2, y + 0.5, 0.88, s.l, 0.7, 'glass'); k.on(s, s.l / 2, y + 0.86, 0.88, s.l, 0.05, 0.06, steel, 'fbtu')
        if (j < 2) { k.bar(s, 0, y + f - 0.1, s.l * 0.7, y, 0.55, 0.22, 0.5, cast, 'fbtu'); k.bar(s, 0, y + f + 0.5, s.l * 0.7, y + 0.6, 0.82, 0.05, 0.05, steel, 'fbtu') }
      }
    } else if (F === 'W' && l > 30) { k.zone(e, y0, g, { type: 'open', mat: 'concrete', hex: soft, storey: 99, bay: 7, win: { w: 3, h: 2.8, sill: 0.4, in: 0.3, frame: dark } }); louvred(e, 0, l, g, 3, 6) }
    else if (l > 12) { k.zone(e, y0, g, { mat: 'concrete', hex: soft }); louvred(e, 0, l, g, 3, 6) } else k.zone(e, y0, y1, { mat: 'concrete', hex: cast })
  }
  // Ribbed steel plant roof: its east and south faces lean back from the parapet.
  const lo = y1 + 0.3, hi = 17.62, A = [[939, 1182], [951.3, 1182], [951, 1143.4], [939, 1143.4]], B = [[939.2, 1181], [949.6, 1181], [949.4, 1143.6], [939.2, 1143.6]]
  for (let i = 0; i < 4; i++) { const n = (i + 1) % 4, w = Math.hypot(A[i][0] - A[n][0], A[i][1] - A[n][1]); k.quad('wall ribbed', [A[i][0], lo, A[i][1]], [A[n][0], lo, A[n][1]], [B[n][0], hi, B[n][1]], [B[i][0], hi, B[i][1]], steel, [0, 0, 3, w / 1]) }
  k.cap([[...B]], hi, 0xe6e8e8)
  // The laser survey shows the north block one plant storey higher too.
  const north = [[938.9, 1133.1], [957.6, 1133.1], [957.4, 1143.4], [938.9, 1143.4]]
  for (const e of k.sides([north])) k.face(e, 0, e.l, y1, 17.5, 'ribbed', steel)
  k.cap([north], 17.5, 0xe6e8e8)
  for (let i = 0; i < 5; i++) { k.post(953 + (i % 2) * 1.6, 1137 + i * 1.5, 17.5, 18.8, 0.55, 0xd3d6d8, 14) }
  door(k, [id], 'ISTB1', { wide: 4.4, frame: 0x9aa3a6, canopy: 0, name: '', lamps: false })
}
// ---- ISTB 2: two block bays behind rust louvres, with stacked concrete slabs at the ends ----
function istb2(k, rows) {
  const id = 28866736, row = rows[id][0], block1 = 0xb9aa9e, cast = 0xd2cec4, rust = 0x75423a, dark = 0x33383d
  const top = 8.91, plan = [[1034.1, 1007.2], [1035, 1007.2], [1035, 1012.1], [1034.1, 1012.1], [1034.1, 1019.5], [1082.5, 1019.5], [1082.5, 1012.1], [1081.6, 1012.1], [1081.6, 1007.2], [1082.5, 1007.2], [1082.5, 999.9], [1034.1, 999.9]]
  // Walls stand back under the roof slabs. Slab edges and heights are from the lidar, the rest from street
  // photos of October 2025 and March 2017. The west end is the east end turned half round.
  const b = k.tower([id, [plan], ...row.slice(2)], () => none, { main: top, tiers: [], roof: 0xefeeea, parapet: flush })
  const y0 = b.high, h1 = y0 + 5 * M, deck = 6.1
  const slab = (x0, x1, z0, z1, y, deep = 0.3) => {
    k.box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, deep, z1 - z0, cast)
    // Dark holes along the edge of the hollow-core planks.
    for (const z of [z0 - 0.012, z1 + 0.012]) for (let x = x0 + 0.25; x < x1 - 0.1; x += 0.42) k.box(x, y, z, 0.2, 0.13, 0.02, 0x5c554d, 0, 'fb')
    for (const x of [x0 - 0.012, x1 + 0.012]) for (let z = z0 + 0.25; z < z1 - 0.1; z += 0.42) k.box(x, y, z, 0.02, 0.13, 0.2, 0x5c554d, 0, 'rl')
  }
  for (const e of b.edges) {
    const F = faces(e), l = e.l / M
    if ((F === 'S' || F === 'N') && l > 40) {
      k.zone(e, y0, h1, { type: 'open', mat: 'block', hex: block1, storey: 99, bay: 7.4, win: { w: 1.5, h: 3.6, sill: 0.05, in: 0.35, frame: dark, reveal: 0x4b4a4a, tint: 0x5b5f62, rows: [0.62] } })
      k.zone(e, h1, top, { type: 'curtain', col: 1.5, frame: dark, tint: 0x7e8a92, storey: 99 })
      const lo = h1 - 0.9 * M, hi = top - 0.75 * M, n = 17
      for (let i = 0; i < n; i++) k.on(e, e.l / 2, lo + ((i + 0.5) * (hi - lo)) / n, 1.05 * M, e.l - 0.8, ((hi - lo) / n) * 0.68, 0.16, i % 2 ? rust : 0x6a3a33, 'frltu')
      k.on(e, e.l / 2, (lo + hi) / 2, 0.86 * M, e.l - 0.9, hi - lo, 0.02, 0x3f2824, 'fb')
      for (let u = 1.2; u < e.l; u += 4.6) { k.on(e, u, (y0 + h1) / 2, 0.8 * M, 0.16, h1 - y0, 0.16, dark, 'frlb'); k.on(e, u, h1 - 0.3, 0.45 * M, 0.12, 0.25, 0.9 * M, dark) }
      k.on(e, e.l / 2, top - 0.02, 0.5 * M, e.l + 0.2, 0.24, 1.1 * M, cast)
    } else if ((F === 'E' || F === 'W') && l > 10) {
      k.zone(e, y0, deck, { mat: 'block', hex: block1 }); k.zone(e, deck, top, { type: 'curtain', col: 1.1, frame: dark, tint: 0x8794a0, storey: 99 })
    } else k.zone(e, y0, top, { mat: 'block', hex: block1 })
  }
  // The taller spine: rust louvres at both ends and a long grey roof.
  const spine = [[1035, 1007.25], [1081.7, 1007.25], [1081.7, 1012.05], [1035, 1012.05]]
  for (const e of k.sides([spine])) {
    const end = e.l < 10
    k.face(e, 0, e.l, end ? 4.2 : top, 11.38, 'ribbed', end ? 0x3f2824 : 0x7d868c, 0.05)
    if (!end) continue
    for (let y = 4.4; y < 11.3; y += 0.3) k.on(e, e.l / 2, y, 0.16, e.l, 0.17, 0.14, rust)
    k.zone(e, y0, 4.2, { type: 'curtain', col: 1.8, frame: dark, tint: 0x4a4f52, storey: 99 }, 0.05)
  }
  k.cap([spine], 11.38, 0x77858d)
  for (const out of [1, -1]) {
    const X = (x) => (out > 0 ? x : 2116.6 - x), Z = (z) => (out > 0 ? z : 2019.4 - z)
    const box = (x0, x1, z0, z1, a, c, hex) => k.box((X(x0) + X(x1)) / 2, (a + c) / 2, (Z(z0) + Z(z1)) / 2, x1 - x0, c - a, z1 - z0, hex)
    const plank = (x0, x1, z0, z1, y, deep) => slab(Math.min(X(x0), X(x1)), Math.max(X(x0), X(x1)), Math.min(Z(z0), Z(z1)), Math.max(Z(z0), Z(z1)), y - deep / 2, deep)
    const g = y0 - 0.3, rail = (x, z0, z1) => { box(x - 0.02, x + 0.02, z0, z1, deck + 0.68, deck + 0.73, 0x4a4e52); for (let z = z0; z <= z1; z += 0.42) box(x - 0.015, x + 0.015, z - 0.015, z + 0.015, deck, deck + 0.7, 0x4a4e52) }
    // Narrow bar: the lower slab reaches past the roof and rests on three concrete panels.
    plank(1082.3, 1084.6, 999.7, 1007.3, top + 0.02, 0.3); plank(1082.3, 1085.9, 999.7, 1007.3, deck, 0.26); rail(1084.4, 1000, 1007)
    for (const z of [1000.5, 1002.1, 1003.7]) box(1084.7, 1085.05, z, z + 1.3, g, deck - 0.6, cast)
    box(1084.75, 1085, 999.9, 1007.2, deck - 0.6, deck - 0.26, dark); box(1083.9, 1084.1, 999.9, 1007.2, top - 0.6, top - 0.28, dark)
    // Wide bar: one tall concrete wall carries the roof, with a balcony beside it.
    plank(1082.3, 1085.9, 1012.1, 1019.7, top + 0.02, 0.3); plank(1082.3, 1084.9, 1012, 1016, deck, 0.26); rail(1084.7, 1012.2, 1015.8)
    box(1082.3, 1085.5, 1016, 1016.35, g, top - 0.28, cast); box(1084.9, 1085.1, 1012.1, 1019.6, top - 0.62, top - 0.28, dark); box(1084.4, 1084.6, 1012.1, 1016, deck - 0.55, deck - 0.26, dark)
    k.post(X(1084.5), Z(1012.8), g, top - 0.3, 0.12, dark, 8)
    box(1082.48, 1082.56, 1014.2, 1015.8, y0, y0 + 1.6, 0x4a5561)
    // Thin canopy over the doors, and the free-standing concrete slab in front of the louvres.
    plank(1082.3, 1083.5, 1006.9, 1015, 4.25, 0.14); box(1082.1, 1083.7, 1008.4, 1010, g, 9.35, cast); box(1083.7, 1083.8, 1008.72, 1008.82, y0, 9.2, 0xd9a545); box(1083.7, 1083.78, 1009.15, 1010, y0 + 1, y0 + 1.75, 0x5c2d22)
    k.sign({ id, a: [X(1083.8), Z(1010)], t: [0, -out], n: [out, 0], l: 0.85 }, 0.42, y0 + 1.4, 0, 0.78, 0.2, 'SCI & TECH 2', '#e9c169', '#5c2d22')
  }
  door(k, [id], 'ISTB2', { wide: 3.4, frame: dark, canopy: 0, name: '', lamps: false })
}
// ---- ISTB 5: pebble panels between white concrete columns, with a mauve stepped wing behind ----
function istb5(k, rows) {
  const id = 30407117, row = rows[id][0], white = 0xefece5, pebble = 0xb99c7a, brick = 0xbd744f, mauve = 0xc49a83, dark = 0x33302f
  const b = k.tower(row, () => none, { tiers: roofs(row, (t) => t[1][0].length < 10), roof: 0xd8d2c6, parapet: { h: 0.4, w: 0.4, out: 0.04, hex: white }, plant: { mat: 'panel', hex: 0xcfc5b6 } })
  const y0 = b.high, y1 = b.main, g = y0 + 4.6 * M, wing = roofs(row, (t) => t[1][0].length === 33)[0]
  const front = (e) => {
    const l = e.l / M, n = Math.max(1, Math.round(l / 4.4)), w = l / n
    k.zone(e, y0, g, { type: 'arcade', mat: 'stucco', hex: white, in: 2.4, lintel: 0.35, col: { every: w, w: 0.1 }, soffit: 0xe0dcd3, back: { type: 'open', mat: 'brick', hex: brick, storey: 99, bay: 2.2, win: { w: 0.55, h: 2.8, sill: 0.5, in: 0.15, frame: white, tint: 0x66706f } } })
    k.zone(e, g, y1, { mat: 'stucco', hex: white })
    for (let i = 0; i < n; i++) {
      block(k, e, i * w + 0.5, (i + 1) * w - 0.5, g + 0.35 * M, y1 - 0.25 * M, 0, 0.42, 'aggregate', pebble)
      if (i % 4 === 2) { k.zone(part(e, i * w, (i + 1) * w), y0, g - 0.35 * M, { type: 'open', mat: 'stucco', hex: white, storey: 99, count: 2, margin: 0.4, win: { w: 0.35, h: 2.2, sill: 0.8, in: 0.2, frame: dark } }, -0.25) }
    }
    for (let i = 0; i <= n; i++) { const c = Math.min(l - 0.28, Math.max(0.28, i * w)); block(k, e, c - 0.28, c + 0.28, y0 - 0.1, y1 + 0.4 * M, -0.5, 0.6, 'stucco', white, 'ftub') }
  }
  for (const e of b.edges) {
    const l = e.l / M, F = faces(e)
    if (e.n[0] < -0.9 && Math.abs(e.mid[0] - 967.7) < 0.3 && l > 12) {
      // Street photo April 2025: a mirrored glass wall bows out of grey render with scored diagonals.
      const grey = 0xb9b5b0, top = y0 + 5.2 * M, pts = [[1.05, 0], [1.7, 0.2], [2.4, 0.42], [3.2, 0.72], [4.2, 1.2], [5.2, 1.42], [6.3, 1.4], [7.4, 1.1], [8.4, 0.6], [9.2, 0]]
      k.zone(e, y0, y1, { mat: 'stucco', hex: grey }); k.zone(e, y1, wing ? wing[0] : y1, { mat: 'stucco', hex: grey }, 0.02)
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const u = 1.2 + i * 2.1 + (j % 2) * 0.5, y = top + 0.75 + j * 1.75; if (y > (wing ? wing[0] : y1) - 0.6) continue; k.on(e, u, y, 0.03, 0.42, 0.42, 0.06, 0xe8e6e1, 'frltu'); k.pane(e, u, y, 0.07, 0.32, 0.32, 'glass') }
      for (const [a, c] of [[0, 3.6], [3.2, 7], [6.2, 9.4]]) k.bar(e, a, top + 0.1, c, y1 + 0.6, 0.03, 0.03, 0.02, 0x98948f, 'f')
      const P = pts.map(([u, w]) => { const q = k.P(e, u, 0, w); return [q[0], q[2]] })
      for (const g of k.sides([P])) { if (g.i === P.length - 1 || g.l > 4) continue; k.zone(g, y0 - 0.1, top, { type: 'curtain', col: 9, lines: [0.67], frame: 0xb8bcc0, tint: 0xc4d2de, storey: 99 }); k.on(g, g.l / 2, top + 0.05, 0, g.l + 0.05, 0.12, 0.14, 0xc9ccce) }
      k.cap([P], top + 0.05, 0xc9c6c0)
      k.sign(e, 0.55, y0 + 1.7, 0.05, 0.85, 0.24, 'ISTB 5', '#3a3330', '#cfc9c0')
      continue
    }
    if ([31, 32, 30, 29, 28].includes(e.i) && l > 8) front(e)
    else if (F === 'W' || e.i === 18 || e.i === 23 || e.i === 20 || e.i === 25) k.zone(e, y0, wing[0], { type: 'curtain', col: 1.5, rows: 3, frame: 0xb7a595, tint: 0xb9c6cf, out: 0.05 })
    else if (l > 4) k.zone(e, y0, y1, { type: 'open', mat: 'stucco', hex: mauve, rows: 2, bay: 3.6, win: { w: 2.3, h: 2.3, sill: 1, in: 0.4, cols: 3, rows: [0.4], frame: dark, reveal: 0xa67f6b } })
    else k.zone(e, y0, y1, { mat: 'stucco', hex: mauve })
  }
  if (wing) { for (const e of k.sides([wing[1][0]])) { k.face(e, 0, e.l, y1, wing[0], 'stucco', mauve, -0.02); k.on(e, e.l / 2, wing[0] + 0.05, -0.05, e.l, 0.2, 0.2, 0xd5b6a2) } k.cap(wing[1], wing[0], 0xd8d2c6) }
}

// Pseudo-random number that is always the same for the same two numbers.
const pick = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v) }
// Side moved out (or in, when negative) by w metres.
const moved = (e, w) => ({ ...e, a: [e.a[0] + e.n[0] * w * M, e.a[1] + e.n[1] * w * M] })
// Upright fins and level blades in front of a stretch of glass; every size in metres, y in units.
function screen(k, e, m0, m1, y0, y1, w, { fins = 1.5, blades = 0, fin = 0.35, blade = 0.25, t = 0.08, hex = 0xc9ced2 } = {}) {
  const l = m1 - m0
  if (fins) for (let i = 0, n = Math.round(l / fins); i <= n; i++) k.on(e, (m0 + (i * l) / n) * M, (y0 + y1) / 2, w * M, t * M, y1 - y0, fin * M, hex, 'frl')
  if (blades) for (let j = 0, n = Math.round((y1 - y0) / M / blades); j <= n; j++) k.on(e, ((m0 + m1) / 2) * M, y0 + (j * (y1 - y0)) / n, w * M, l * M, 0.05 * M, blade * M, hex, 'ftu')
}
// ---- ISTB 4: finned glass box, louvred west front and tall folded brick walls ----
function istb4(k, rows) {
  const id = 221569489, row = rows[id][0], brick = 0xb2644a, red = 0xc4694a, metal = 0x68676c, white = 0xe2e4e8, cast = 0xb9b7b0, teal = 0x9fc4c8, aqua = 0xb4dce2
  const zones = (e, level) => (level ? [{ mat: level > 27 ? 'panel' : 'brick', hex: level > 27 ? 0x9b9da2 : brick }] : none)
  const b = k.tower(row, zones, { roof: 0xeceae6, parapet: { h: 0.5, w: 0.4, out: 0.03, hex: metal }, plant: { mat: 'panel', hex: 0x9b9da2 } })
  const y0 = b.high, y1 = b.main, g = y0 + 5.4 * M, f = (y1 - g) / 6
  const wallOf = (e, m0, m1, mat, hex, a = y0, t = y1) => k.zone(part(e, m0, m1), a, t, { mat, hex })
  // Laboratory front: dark panels and a concrete field with small slots, glass corner, brick above.
  const lab = (e, L, flip) => {
    const at = (a, c) => (flip ? [L - c, L - a] : [a, c]), top = g + 5 * f, w = [0, 5, 13, 26, L - 5, L]
    k.zone(part(e, ...at(w[0], w[1])), y0, top, { type: 'curtain', rows: 6, col: 1.6, lines: [0.5], frame: 0xd6dadd, tint: teal })
    const small = (a, c, mat, hex, o = {}) => k.zone(part(e, ...at(a, c)), y0, top, { type: 'open', mat, hex, rows: 6, bay: 2.3, margin: 0.5, win: { w: 0.62, h: 1.5, sill: 1.6, in: 0.2, frame: 0x2f2f33, tint: 0x6a7378, reveal: 0x3a3a3e }, ...o })
    small(w[1], w[2], 'panel', metal); small(w[2], w[3], 'concrete', cast, { skip: (i, j) => j < 3 }); small(w[3], w[4], 'panel', metal)
    k.zone(part(e, ...at(w[4], w[5])), y0, y1, { mat: 'brick', hex: brick }); k.zone(part(e, ...at(w[0], w[4])), top, y1, { mat: 'brick', hex: brick })
    for (let j = 1; j <= 6; j++) for (const [a, c] of [[w[0], w[2]], [w[3], w[4]]]) { const [p, q] = at(a, c); block(k, e, p, q, y0 + (j * (top - y0)) / 6 - 0.2, y0 + (j * (top - y0)) / 6 + 0.12, 0, 0.35, 'panel', white) }
  }
  for (const e of b.edges) {
    const l = e.l / M
    if (e.i === 16) {
      // North: glass wall behind tall fins in a dark metal frame, over an open glass foyer.
      k.zone(e, y0, g, { type: 'arcade', mat: 'panel', hex: metal, in: 5, lintel: 0.5, col: { every: 8, w: 0.8, round: true, hex: 0xd8d5cd }, soffit: 0x5a595d, back: { col: 1.8, lines: [0.6], frame: 0x55555a, tint: teal } })
      k.zone(part(e, 1.1, l - 1.1), g + 0.9 * M, y1 - 0.9 * M, { type: 'curtain', rows: 12, col: 1.5, frame: 0x59666e, tint: 0x94aeb8 }, -0.25)
      for (const [a, c] of [[0, 1.1], [l - 1.1, l]]) k.face(e, a * M, c * M, g, y1, 'panel', metal)
      k.face(e, 0, e.l, g, g + 0.9 * M, 'panel', metal); k.face(e, 0, e.l, y1 - 0.9 * M, y1, 'panel', metal)
      screen(k, e, 2, l - 2, g + 0.9 * M, y1 - 0.9 * M, 0.1, { fins: 1.5, fin: 0.7, t: 0.14, hex: 0xb9c2c8 })
      k.on(e, e.l / 2 + 0.3, y1 + 0.35, 0.5, e.l + 1.6, 0.32, 2.6, 0xa9abae)
    } else if (e.i === 17) {
      // Open balconies at the north-west corner, then the louvred front begins.
      const s = part(e, 0, 4.2)
      k.zone(s, y0, g, { mat: 'brick', hex: red }); k.zone(s, g, y1, { type: 'curtain', rows: 6, col: 2, frame: 0x55555a, tint: teal }, -1.4)
      for (let j = 0; j <= 6; j++) k.on(s, s.l / 2, g + j * f, -0.65, s.l, 0.3, 1.5, white, 'fbtulr')
      for (let j = 0; j < 6; j++) { k.on(s, s.l / 2, g + j * f + 0.8, 0.04, s.l, 0.05, 0.05, white, 'fbtu'); for (let u = 0.2; u < s.l; u += 0.35) k.on(s, u, g + j * f + 0.45, 0.04, 0.03, 0.7, 0.03, white, 'fbrl') }
      k.post(...(({ a, t, n }) => [a[0] + t[0] * 1.2 - n[0] * 0.5, a[1] + t[1] * 1.2 - n[1] * 0.5])(s), g, y1, 0.3, 0xd8d5cd, 12)
      k.face(right(s, 0, -1.4, 0), 0, 1.4, g, y1, 'panel', metal); k.face(left(s, s.l, -1.4, 0), 0, 1.4, g, y1, 'panel', metal)
      front(part(e, 4.2, l), l - 4.2)
    } else if (e.i === 18) {
      const p = l - 11
      front(part(e, 0, p), p); wallOf(e, p, l - 3, 'panel', 0x85858a, g); k.zone(part(e, p, l - 3), y0, g, { mat: 'ribbed', hex: 0xc3c7ca })
      k.zone(part(e, l - 3, l), y0, y1 + 1.4, { type: 'curtain', rows: 14, col: 0.8, frame: 0xd0dfe2, tint: aqua }, 0.08)
    } else if ([12, 13, 14, 15].includes(e.i)) k.zone(e, y0, y1 + 1.4, { type: 'curtain', rows: 14, col: 0.85, frame: 0xd0dfe2, tint: aqua }, 0.08)
    else if (e.i === 7) lab(e, l, true)
    else if (e.i === 6) lab(e, l, false)
    else { k.zone(e, y0, y1 + 1.6, { mat: 'brick', hex: brick }, 0.02) }
  }
  function front(e, l) {
    k.zone(e, g, y1, { type: 'curtain', rows: 6, col: 1.5, lines: [0.75], frame: 0x4f6468, tint: teal })
    for (let j = 0; j < 6; j++) { screen(k, e, 0.2, l - 0.2, g + (j + 0.05) * f, g + (j + 0.42) * f, 0.75, { fins: 3, blades: 0.26, fin: 0.12, t: 0.06, blade: 0.18, hex: 0xc3c8cc }); k.on(e, e.l / 2, g + (j + 1) * f - 0.12, 0.2 * M, e.l, 0.2, 0.4 * M, 0x7c7d82, 'ftu') }
    k.zone(e, y0, g, { mat: 'splitblock', hex: red })
    // Folded red blocks of the lecture hall push out under a flat dark canopy.
    for (let m = 0, i = 0; m < l - 2; m += 4.3, i++) block(k, e, m, Math.min(l, m + 4.1), y0 - 0.1, y0 + (2.6 + pick(i, l) * 1.7) * M, 0, 0.5 + pick(l, i) * 0.9, 'splitblock', red)
    k.on(e, e.l / 2, g, 0.55, e.l, 0.3, 1.5, 0x6d6c70)
  }
  k.lathe(1118, 1208, [[0.2, 26.3], [0.3, 27.2], [1.5, 27.9], [0.2, 27.5]], 0xe9e9e6, 16)
  door(k, [id], 'ISTB4', { wide: 4.4, frame: 0x55555a, canopy: 0, name: 'ISTB 4', sign: { w: 1.7, h: 0.34 }, lamps: false })
}
// ---- Biodesign A and B: long brick laboratories with one glass garden front ----
function biodesign(k, rows) {
  const A = 30407331, B = 30407279, brick = 0xc2714b, deep = 0xb5633f, steel = 0xc6ccd1, green = 0xa9c4bd, frame = 0x7f8d92
  const zones = (e, level) => (level ? [{ mat: 'brick', hex: level > 15 ? deep : brick }] : none)
  const o = { roof: 0xf0efeb, parapet: { h: 0.35, w: 0.35, out: 0.04, hex: 0xd98f63 }, plant: { mat: 'brick', hex: deep } }
  const a = k.tower(rows[A][0], zones, o), b = k.tower(rows[B][0], zones, o)
  const ribbon = (e, y0, top) => k.zone(e, y0, top, { type: 'open', mat: 'brick', hex: brick, rows: 3, bay: 9.4, margin: 1, skip: (i, j) => j === 0, win: { w: 7.6, h: 0.95, sill: 2, in: 0.15, cols: 6, frame: 0x8d979b, reveal: 0xa95c3d } })
  // Glass garden front: three storeys of glass with close level lines, steel edge fins and a sun shelf.
  const garden = (e, y0, top) => {
    const l = e.l / M
    k.zone(e, y0, top, { type: 'curtain', rows: 3, col: 2.4, lines: [0.22, 0.42, 0.8], frame, tint: green })
    screen(k, e, 0, l, y0 + 0.6, top - 0.3, 0.16, { fins: 4.8, blades: 1.3, fin: 0.3, blade: 0.16, t: 0.07, hex: steel })
    for (let q = 0; q < 5; q++) k.on(e, e.l / 2, top + 0.1, 0.25 + q * 0.17, e.l, 0.04, 0.1, steel, 'fbtu')
    for (let u = 0.2; u < e.l; u += 4.8 * M) k.on(e, u, top + 0.03, 0.5, 0.07, 0.12, 1.1, steel)
  }
  // Second skin of steel fins and blades hung in front of glass, open at the foot.
  const veil = (e, m0, m1, y0, top, dense) => {
    const s = part(e, m0, m1), l = m1 - m0
    k.zone(s, y0, top, { type: 'curtain', rows: 3, col: 1.8, lines: [0.35, 0.7], frame, tint: 0xa7bac0 })
    screen(k, s, 0, l, y0 + 3.8 * M, top + 0.5, 1.15, { fins: dense ? 1.5 : 1.8, blades: dense ? 0.34 : 0.9, fin: 0.4, blade: dense ? 0.3 : 0.12, t: 0.1, hex: dense ? 0xaeb4b8 : steel })
    k.on(s, s.l / 2, y0 + 3.7 * M, 0.6 * M, s.l, 0.1, 1.2 * M, steel); k.on(s, s.l / 2, top + 0.5, 0.6 * M, s.l, 0.06, 1.2 * M, steel, 'fbtu')
  }
  for (const [t, isA] of [[a, true], [b, false]]) for (const e of t.edges) {
    const F = faces(e), l = e.l / M, y0 = t.high, top = t.main
    if (joined(e) && l < 20) continue
    if (F === 'E' && l > 30) garden(e, y0, top)
    else if (isA && e.i === 4) veil(e, 0, l, y0, top, false)
    else if (isA && e.i === 5) {
      veil(e, 0, 4, y0, top, false); k.zone(part(e, 4, 37), y0, top, { mat: 'brick', hex: brick })
      k.zone(part(e, 9, 32), y0 + 1.4 * M, top - 2.4 * M, { mat: 'brick', hex: deep }, 0.05); veil(e, 37, l, y0, top, true)
    } else if (!isA && e.i === 8) {
      // North end: patterned pale glass louvres over the entrance, blue glass to the west, glass parapet.
      const h = y0 + 4.4 * M, m = l * 0.56
      k.zone(part(e, 0, m), y0, h, { type: 'arcade', mat: 'panel', hex: steel, in: 4, lintel: 0.2, col: { every: 6.4, w: 0.7, hex: 0xcfcac0 }, soffit: 0xc9ccd0, back: { col: 1.8, lines: [0.7], frame, tint: 0x9aa6a4 } })
      k.zone(part(e, 0, m), h, top, { type: 'curtain', rows: 2, col: 1.4, frame: 0xa9b1b3, tint: 0xd8d2bb })
      for (let j = 0; j < 8; j++) for (let i = 0, n = Math.round(m / 0.75); i < n; i++) if (pick(i, j) > 0.1) k.on(e, (i + 0.5) * (m / n) * M, h + ((j + 0.5) * (top - h)) / 8, 0.12, 0.62 * M, ((top - h) / 8) * 0.9, 0.03, pick(j, i) > 0.5 ? 0xe4dcc0 : 0xd2cbb4, 'f')
      k.zone(part(e, m, l), y0, top, { type: 'curtain', rows: 3, col: 1.7, lines: [0.3, 0.65], frame: 0x8fa0aa, tint: 0xa8bfd0 })
      k.on(e, m * M / 2, h, 0.9, m * M + 0.6, 0.22, 2.2, 0xe3e5e6); k.zone(e, top, top + 1.5 * M, { type: 'curtain', col: 1.8, frame: steel, tint: 0xb4cbd6, storey: 99 }, 0.55)
      k.on(e, e.l / 2, top + 0.02, 0.27, e.l + 0.2, 0.14, 0.6, steel); k.on(e, e.l / 2, top + 1.5 * M, 0.5, e.l + 0.2, 0.07, 0.12, steel, 'fbtu')
      k.on(e, m * M, (y0 + top) / 2, 0.06, 0.4, top - y0, 0.2, steel, 'frl')
    } else if (!isA && e.i === 7) { k.zone(e, y0, top, { type: 'curtain', rows: 6, col: 1.4, frame: 0xa9b1b3, tint: 0xd8d2bb }); k.on(e, e.l - 0.6, (y0 + top) / 2, 0.1, 1.2, top - y0 + 0.4, 0.25, 0xd3d7da, 'frltb'); k.zone(e, top, top + 1.5 * M, { type: 'curtain', col: 1.8, frame: steel, tint: 0xb4cbd6, storey: 99 }, 0.3) }
    else if (!isA && e.i === 19) { // glazed bridge above the service gate
      k.zone(e, y0 - 0.4, y0 + 4 * M, { mat: 'concrete', hex: 0xb9b1a5 }); k.face(e, e.l * 0.2, e.l * 0.8, y0 - 0.4, y0 + 2.9 * M, 'ribbed', 0x4a4644, 0.03)
      k.on(e, e.l / 2, y0 + 3.2 * M, 0.2, e.l, 0.5, 0.4, 0xe6e6e4); k.zone(e, y0 + 4 * M, top, { type: 'curtain', rows: 2, col: 1.6, lines: [0.25, 0.75], frame, tint: green })
    } else if (F === 'W' && l > 8 && !(isA && e.i === 4)) ribbon(e, y0, top)
    else k.zone(e, y0, top, { mat: 'brick', hex: brick })
  }
  door(k, [A], 'BDA', { wide: 4, frame, canopy: 0xd7dadc, name: 'Biodesign A', sign: { w: 2.2, h: 0.34 } })
  door(k, [B], 'BDB', { wide: 4, frame, canopy: 0xd7dadc, name: 'Biodesign B', sign: { w: 2.2, h: 0.34 } })
}
// ---- Biodesign C: three copper-clad blocks parted by dark glass, raised on leaning columns ----
function biodesignC(k, rows) {
  const id = 561567562, row = rows[id][0], top = 19.72, brick = 0xa86a54, dark = 0x2e2d30
  const copper = [0x65564f, 0x5a4c47, 0x6e5e56, 0x524742, 0x625a57, 0x575050, 0x6a605b, 0x73604f]
  const b = vol(k, id, row[1], top, { roof: 0xe6e2da, deck: { h: 5.15, w: 0.64, hex: 0x716b65 }, parapet: { h: 0.3, w: 0.25, out: 0.02, hex: 0x5f4a42 } })
  // The copper wall wraps a much lower service deck. Only the centre slopes up past its rim.
  const ring = [[1172.8, 1076.3], [1199.8, 1070.65], [1199.8, 1088.3], [1184, 1093.25], [1172.8, 1093.25]]
  const rise = (x) => (33.02 - 0.069 * (x - 1173)) * M, deck = top - 5.15 * M
  k.slope(ring.map(([x, z]) => [x, rise(x), z]), 'panel', 0xe6e4dd)
  for (const e of k.sides([ring])) k.poly(e, [[0, deck], [e.l, deck], [e.l, rise(e.d[0])], [0, rise(e.a[0])]], 'ribbed', 0xcbc9c0)
  for (const [x0, z0, x1, z1, h] of [
    [1200.5, 1072, 1204, 1087.3, 30.35], [1205, 1072.2, 1210, 1086.8, 30.75], [1211, 1072, 1213, 1086.7, 30.45],
    [1213.5, 1072, 1216, 1087, 30.38], [1217, 1074, 1219.8, 1079, 28.3], [1161, 1084, 1169, 1086, 27.6]
  ]) {
    k.box((x0 + x1) / 2, (deck + h * M) / 2, (z0 + z1) / 2, x1 - x0, h * M - deck, z1 - z0, 0xb1b2ae)
    for (let z = z0 + 0.4; z < z1; z += 1.7) k.box((x0 + x1) / 2, h * M, z, x1 - x0 - 0.2, 0.1, 0.34, 0x777c7e)
  }
  const y0 = b.high, g = y0 + 6.7 * M, f = (top - g) / 4.4
  const skin = (e, m0, m1, seed, [b0, b1] = [0, 0]) => {
    const l = m1 - m0, n = Math.max(1, Math.round(l / 1.45)), w = l / n, r = 9
    for (let i = 0; i < n; i++) for (let j = 0; j < r; j++) k.face(e, (m0 + i * w) * M, (m0 + (i + 1) * w) * M, g + (j * (top + 0.3 - g)) / r, g + ((j + 1) * (top + 0.3 - g)) / r, 'panel', copper[Math.floor(pick(i * 1.7 + seed, Math.floor(j / 1.5)) * copper.length)], 0.02)
    if (l < 5) return
    // Three rows of tall windows, single, paired or in fours, each with a copper blade at one side.
    for (let j = 0; j < 3; j++) for (let i = 1; i < n - 1;) {
      const p = pick(seed + i, j * 3 + 1), c = p > 0.93 && i < n - 3 ? 3 : p > 0.8 && i < n - 2 ? 2 : 1, at = m0 + i * w
      if (p < 0.24 || (j > 0 && at + c * w > b0 && at < b1)) { i++; continue }
      const u0 = (m0 + i * w + 0.25) * M, u1 = (m0 + (i + c) * w - 0.35) * M, a = g + (j + 0.32) * f
      k.hole(e, u0, u1, a, a + f * 0.72, 0.04, { in: 0.01, cols: c, frame: dark, tint: 0x8c9aa0 })
      k.on(e, u1 + 0.03, a + f * 0.36, 0.16, 0.05, f * 0.78, 0.3, 0x5e4238, 'frltu'); k.on(e, (u0 + u1) / 2, a + f * 0.74, 0.12, u1 - u0, 0.05, 0.2, dark, 'ftu')
      i += c + (pick(j, i + seed) > 0.4 ? 1 : 0)
    }
  }
  // Two-storey window with steel fins in the north fronts.
  const big = (e, m0, m1) => { const s = part(e, m0, m1), a = g + 1.25 * f, t = g + 3.1 * f; k.zone(s, a, t, { type: 'curtain', rows: 2, col: 1.6, frame: 0x9aa0a4, tint: 0xa0b0b8 }, 0.06); screen(k, s, 0, m1 - m0, a, t, 0.35, { fins: 1.6, fin: 0.5, t: 0.1, hex: 0xb7bcbf }); for (const y of [a, t]) k.on(s, s.l / 2, y, 0.16, s.l + 0.2, 0.12, 0.35, 0x6e4e42) }
  const slot = (e, m0, m1) => k.zone(part(e, m0, m1), y0, top - 0.4, { type: 'curtain', rows: 6, col: 1.2, frame: dark, tint: 0x56656a }, 0.03)
  const open = (e, m0, m1) => k.zone(part(e, m0, m1), y0, g, { type: 'arcade', mat: 'panel', hex: 0xb9bbbd, in: 4.5, lintel: 0.12, col: { every: 6.6, w: 0.95, hex: 0xe5e2dc }, soffit: 0xa9adb0, back: { col: 1.8, lines: [0.45, 0.75], frame: 0x8a9094, tint: 0x9db4b8 } })
  const base = (e, m0, m1, glass) => { block(k, e, m0, m1, y0 - 0.1, g - 1.1 * M, 0, 0.9, 'brick', brick); k.zone(part(e, m0, m1), g - 1.1 * M, g, { type: 'curtain', col: 1.6, frame: dark, tint: 0x7e8c90, storey: 99 }); if (glass) k.zone(part(e, m0 + 3, m1 - 3), y0 + 0.4, g - 2.6 * M, { type: 'curtain', col: 1.6, frame: dark, tint: 0x7e8c90, storey: 99 }, 0.9 * M + 0.03) }
  for (const e of b.edges) {
    const l = e.l / M, F = faces(e), s = e.i * 7 + 3
    if (e.i === 4) { skin(e, 0, l - 2.4, s); slot(e, l - 2.4, l); open(e, 0, l * 0.62); base(e, l * 0.62, l - 2.4) }
    else if (e.i === 5 || e.i === 6) { const c = e.i === 5 ? 2 : 0; skin(e, 0, l - c, s); if (c) slot(e, l - c, l); base(e, 0, l - c) }
    else if (F === 'N' && l > 20) { const c = e.i === 12 ? 0 : 2.2; skin(e, c, l, s, [l * 0.4 - 0.5, l * 0.4 + 9.5]); if (c) slot(e, 0, c); big(e, l * 0.4, l * 0.4 + 9); if (e.i === 14) open(e, c, l); else base(e, c, l, true) }
    else if (F === 'W' || e.i === 0 || e.i === 2) { skin(e, 0, l, s, e.i === 15 ? [l * 0.62 - 0.4, l * 0.62 + 3.2] : undefined); if (l > 5) { open(e, 0, l); if (e.i === 15) big(e, l * 0.62, l * 0.62 + 2.8) } else k.zone(e, y0, g, { type: 'curtain', col: 1.6, frame: 0x8a9094, tint: 0x9db4b8, storey: 99 }) }
    else { skin(e, 0, l, s); k.zone(e, y0, g, { mat: 'brick', hex: brick }) }
  }
  door(k, [id], 'BDC', { wide: 4, frame: 0x8a9094, canopy: 0, name: 'Biodesign C', sign: { w: 2.2, h: 0.34 }, lamps: false })
}
// ---- Walton Center: pleated concrete screen outside, teal metal court inside, open ground floor ----
function walton(k, rows) {
  const id = 1123501296, row = rows[id][0], top = 18.2, tan = 0xdccdb4, fold = 0xc8b8a0, under = 0xa9a49b, teal = 0x8fbcc2, block1 = 0x97796a, dark = 0x2f3336
  const b = vol(k, id, row[1], top, { roof: 0xe9e1d3, parapet: { h: 0.4, w: 0.5, out: 0.02, hex: tan } })
  const y0 = b.high, n5 = 4, f = 4.7 * M, g = top - n5 * f
  // One pleated storey: each window sits in the shadow of a fold that leans out on its left.
  const pleats = (e, row0, seed) => {
    const l = e.l / M, n = Math.max(1, Math.round(l / 2.05)), w = e.l / n, P = (u, y, d) => k.P(e, u, y, d)
    k.face(e, 0, e.l, g + row0 * f, top + 0.4, 'panel', tan, 0)
    for (let j = row0; j < n5; j++) for (let i = 0; i < n; i++) {
      const lean = (pick(Math.floor(i / 7), seed + j) - 0.3) * 0.32, u0 = i * w + 0.05, u1 = u0 + w * 0.58, u2 = u0 + w * 0.97, y = g + j * f, a = y + 0.2 * f, c = y + 0.8 * f, d = 0.24
      const T = (u, up) => Math.min(e.l - 0.01, Math.max(0.01, u + (up ? lean : 0)))
      const q = (p1, p2, p3, p4, hex) => k.quad('wall panel', p1, p2, p3, p4, hex, [0, 0, 0.35, 0.8])
      q(P(T(u0), a, 0.01), P(T(u1), a, d), P(T(u1, 1), c, d), P(T(u0, 1), c, 0.01), tan)
      q(P(T(u0), a, 0.01), P(T((u0 + u1) / 2), y + 0.02, 0.01), P(T(u1), a, d), P(T(u1), a, d), fold)
      q(P(T(u0, 1), c, 0.01), P(T(u1, 1), c, d), P(T((u0 + u1) / 2, 1), y + f - 0.02, 0.01), P(T((u0 + u1) / 2, 1), y + f - 0.02, 0.01), 0xe0d4c2)
      q(P(T(u1), a, d), P(T(u1 + 0.05), a, 0.01), P(T(u1 + 0.05, 1), c, 0.01), P(T(u1, 1), c, d), 0xa9614a)
      const lit = pick(Math.floor(i / 5) + seed, j) > 0.3
      if (lit) k.quad('win', P(T(u1 + 0.06), a + 0.1, 0.02), P(T(u2), a + 0.1, 0.02), P(T(u2, 1), c - 0.25, 0.02), P(T(u1 + 0.06, 1), c, 0.02), 0x8d9ca6, [0.02, 0.02, 0.23, 0.48]); else q(P(T(u1 + 0.06), a + 0.1, 0.02), P(T(u2), a + 0.1, 0.02), P(T(u2, 1), c - 0.25, 0.02), P(T(u1 + 0.06, 1), c, 0.02), 0xa39788)
    }
  }
  const foot = (e, y, solid) => solid
    ? k.zone(e, y0, y, { type: 'open', mat: 'block', hex: block1, storey: 99, bay: 11, win: { w: 7.5, h: 3.4, sill: 0.2, in: 0.4, cols: 5, frame: dark, tint: 0x9fb3b3 } })
    : k.zone(e, y0, y, { type: 'arcade', mat: 'panel', hex: under, in: 4, lintel: 0.15, col: { every: 9, w: 1, round: true, hex: 0xbdb8ae }, soffit: 0x8f8a82, back: { type: 'open', mat: 'block', hex: block1, storey: 99, bay: 9, win: { w: 6, h: 3.2, sill: 0.2, in: 0.15, cols: 4, frame: dark, tint: 0x9fb8b6 } } })
  // Ground floor on the two streets, from photos of October and November 2025: blank stone, tall glass with the
  // name above it, a big pale shutter on Rural Road and round columns under the north-east corner.
  const street = (e) => {
    const north = e.i === 8, at = (v) => Math.min(e.l, Math.max(0, north ? (v - e.a[0]) * e.t[0] : (v - e.a[1]) * e.t[1]))
    const run = north ? [[1228.7, 1214, 'open'], [1214, 1198, 'glass'], [1198, 1184.6, 'stone'], [1184.6, 1181, 'open']] : e.i === 7 || e.i === 6 ? [[996.6, 992.5, 'stone'], [992.5, 977.4, 'glass'], [977.4, 975, 'stone'], [975, 970.6, 'shutter'], [970.6, 960, 'stone'], [960, 953.6, 'open']] : null
    if (!run) return false
    for (const [p, q, what] of run) {
      const u0 = at(p), u1 = at(q); if (Math.abs(u1 - u0) < 0.2) continue
      const s = part(e, Math.min(u0, u1) / M, Math.max(u0, u1) / M), back = moved(s, -0.5 * M)
      if (what === 'open') { k.zone(s, y0, g, { type: 'arcade', mat: 'panel', hex: under, in: 4, lintel: 0.05, col: { every: 6, w: 0.9, round: true, hex: 0xbdb8ae }, soffit: 0x8f8a82, back: { type: 'curtain', col: 1.6, frame: dark, tint: 0x9fb8b6, storey: 99 } }); continue }
      k.on(s, s.l / 2, g - 0.02, -0.25 * M, s.l, 0.04, 0.5 * M, 0x8f8a82, 'u')
      if (what === 'glass') k.zone(back, y0, g, { type: 'curtain', col: 1.6, lines: [0.55], frame: dark, tint: 0x9fb8b6, storey: 99 })
      else k.zone(back, y0, g, { mat: 'block', hex: block1 })
      if (what === 'shutter') k.face(back, 0.1, back.l - 0.1, y0, g - 0.3, 'ribbed', 0xe4e0d6, 0.03)
    }
    if (north) k.sign(e, at(1206), g - 0.32, 0.03, 13, 0.62, 'WALTON CENTER FOR PLANETARY HEALTH', '#e9e6df', '#33373a')
    return true
  }
  const court = (e, y) => {
    const l = e.l / M
    k.zone(e, y, top, { type: 'open', mat: 'panel', hex: teal, rows: 4, bay: 1.9, margin: 0.8, skip: (i, j) => pick(i + e.i * 5, j) < 0.35, win: { w: 0.72, h: 2.4, sill: 1.1, in: 0.18, frame: dark, reveal: 0x5f8c92, tint: 0xb6c0bd } })
    if (l > 20) { const s = part(e, l * 0.55, l * 0.55 + 9); k.zone(s, y + 1.05 * f, y + 3.1 * f, { type: 'curtain', rows: 2, col: 1.5, lines: [0.6], frame: dark, tint: 0x9cc9c4 }, 0.05) }
    foot(e, y)
  }
  for (const e of b.edges) {
    const F = faces(e), l = e.l / M
    if (e.i === 11) {
      // Railway side: the screen's lower edge slopes from the tall north-west tip.
      pleats(e, 1, 11)
      k.zone(e, y0, g + f, { type: 'arcade', mat: 'panel', hex: under, in: 5, lintel: 0.02, col: { every: 9, w: 1.1, round: true, hex: 0xbdb8ae }, soffit: 0x8f8a82, back: { type: 'none' } })
      const s = moved(e, -5); k.zone(s, y0, y0 + 4.4 * M, { type: 'open', mat: 'block', hex: block1, storey: 99, bay: 9, win: { w: 6, h: 3.2, sill: 0.2, in: 0.15, cols: 4, frame: dark, tint: 0x9fb8b6 } })
      k.zone(s, y0 + 4.4 * M, g + f, { type: 'curtain', col: 1.6, lines: [0.4], frame: dark, tint: 0x9cc9c4, storey: 99 })
      k.on(s, s.l / 2, y0 + 4.4 * M, 0.9, s.l, 0.25, 1.8, 0xb4afa6, 'fbtu'); k.pane(s, s.l / 2, y0 + 4.4 * M + 0.5, 1.75, s.l, 0.7, 'glass')
      // Folds running down to the sloping edge.
      const n = Math.round(e.l / 1.3), low = (u) => g + f * (1 - u / e.l)
      for (let i = 0; i < n; i++) { const u0 = (i * e.l) / n, u2 = ((i + 1) * e.l) / n, u1 = u0 + (u2 - u0) * 0.6, P = (u, y, w) => k.P(e, u, y, w); k.quad('wall panel', P(u0, low(u0), 0.02), P(u1, low(u1), 0.2), P(u1, g + f, 0.2), P(u0, g + f, 0.02), tan, [0, 0, 0.35, 0.6]); k.quad('wall panel', P(u1, low(u1), 0.2), P(u2, low(u2), 0.02), P(u2, g + f, 0.02), P(u1, g + f, 0.2), fold, [0, 0, 0.35, 0.6]) }
    } else if ([8, 9, 10, 7, 6, 13, 12].includes(e.i)) { pleats(e, 0, e.i); street(e) || foot(e, g, e.i === 13) }
    else court(e, g + 0.35 * f)
  }
  // The high white roofs wrap an open mechanical court, visible from above on the 2025 aerial.
  for (const ring of [
    [[1183.5, 956], [1198, 956], [1198, 968.4], [1188, 968.4], [1181, 970], [1175.5, 963]],
    [[1218.5, 956], [1226, 956], [1226.3, 971], [1223, 987], [1210, 983.5], [1211, 969], [1218.5, 969]],
    [[1172.6, 969], [1177.5, 971.5], [1198, 990], [1214, 999], [1212, 1006], [1192.8, 994.3]]
  ]) {
    for (const e of k.sides([ring])) k.face(e, 0, e.l, top, 21.4, 'ribbed', 0x9c9aa2)
    k.cap([ring], 21.4, 0xe8e4db)
  }
  k.box(1208.25, top + 1.6, 956.1, 20.5, 3.2, 0.3, 0xc4c1b9)
  for (const x of [1200.7, 1205.7, 1210.7, 1215.7]) {
    k.box(x, top + 1, 962.6, 4.4, 2, 9.6, 0xb4b4ad)
    for (const z of [959.8, 962.6, 965.4]) k.lathe(x, z, [[1.21, top + 2], [1.18, top + 2.32], [1, top + 2.32], [0.96, top + 2.04], [0, top + 2.04]], 0x626866, 14)
  }
  // Shade roof over the edge of the court, and the stacked concrete landings between the two arms.
  const c3 = b.edges.find((e) => e.i === 3), c4 = b.edges.find((e) => e.i === 4), c0 = b.edges.find((e) => e.i === 0)
  for (const c of [c3, c4]) for (let i = 0, n = Math.round(c.l / 1.9); i < n; i++) { const u = ((i + 0.5) * c.l) / n; k.on(c, u, top + 0.5, 1.6, c.l / n - 0.12, 0.08, 3.4, 0xa9c0c8); k.on(c, u, top + 0.36, 1.6, 0.1, 0.18, 3.5, 0x85949a) }
  for (let j = 1; j < 5; j++) { const y = y0 + 5 * M + (j - 1) * f; k.on(c0, 9, y, 1.7, 5, 0.3, 3.4, 0xb4afa6, 'fbrltu'); k.pane(c0, 9, y + 0.55, 3.38, 5, 0.75, 'glass'); k.on(c0, 9, y + 0.93, 3.38, 5, 0.05, 0.06, 0xd8dcdc) }
  k.on(c0, 9, (y0 + 5 * M + 3 * f + y0) / 2, 1.2, 0.7, 5 * M + 3 * f, 1.6, 0xaaa59c, 'fbrl')
  door(k, [id], 'WCPH', { wide: 4, frame: dark, canopy: 0, name: 'Walton Center', sign: { w: 2.4, h: 0.34 }, lamps: false })
}

// Flat four-cornered wall piece of any shape; points are [u, y] in units, anticlockwise from outside.
function poly(k, e, pts, mat, hex, w = 0) {
  k.quad('wall ' + mat, ...pts.map(([u, y]) => k.P(e, u, y, w)), hex, pts.flatMap(([u, y]) => [u / 2.4, y / 2.4]))
}
// Walls that another building already covers up to its own roof are left out below that height.
const covered = (e) => joined(e, 0.2) && joined(e, 0.5) && joined(e, 0.8)
// Closed brick footbridge between two points, its deck at y.
function footbridge(k, [x0, z0], [x1, z1], y, wide, brick) {
  const l = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / l, (z1 - z0) / l], e = { a: [x0, z0], t, n: [-t[1], t[0]], l }, r = { a: [x1, z1], t: [-t[0], -t[1]], n: [t[1], -t[0]], l }
  for (const s of [e, r]) { k.face(s, 0, l, y - 0.25, y + 0.95, 'brick', brick, wide / 2); k.on(s, l / 2, y + 0.35, wide / 2 - 0.12, l, 1.2, 0.2, brick, 'btu') }
  k.on(e, l / 2, y - 0.13, 0, l, 0.24, wide - 0.05, 0xcdb89f, 'tu')
}

// South entrance of F: a wedge of brick over the doors, closed on its east side. Its plan is from the lidar.
function entry(k, y0, brick) {
  const ring = [[950.3, 1027.5], [954.3, 1031.4], [960.6, 1031.4], [964.9, 1027.4]], lo = y0 + 3.5 * M, hi = y0 + 5.4 * M
  for (const e of k.sides([ring])) if (e.n[1] > -0.8) { k.face(e, 0, e.l, lo, hi, 'brick', brick); k.on(e, e.l / 2, hi + 0.05, -0.05, e.l + 0.1, 0.12, 0.3, 0xd9d4cc, 'fbtu') }
  k.cap([ring], hi, 0xeeeae2)
  const q = (x, z) => [x, lo, z]; k.quad('paint', ...ring.map(([x, z]) => q(x, z)), 0xd8d3ca); k.quad('paint', ...ring.map(([x, z]) => q(x, z)).reverse(), 0xd8d3ca)
  for (const e of k.sides([[[959, 1027.6], [960.4, 1031.2], [964.6, 1027.6]]])) k.face(e, 0, e.l, y0 - 0.2, lo, 'brick', brick)
}
// ---- Bateman Physical Sciences, wings B to H: tan brick, ribbon windows over pebble panels ----
function bateman(k, rows) {
  const brick = 0xb8825f, pale = 0xc99f7c, pebble = 0xc9b99f, dark = 0x3a3430, white = 0xe9ecee
  const [F, H, E, C, D, B, G] = [30406767, 30406805, 30406865, 30407023, 30407018, 30407045, 30406793].map((i) => rows[i][0])
  const cope = { h: 0.45, w: 0.4, out: 0.05, hex: 0xc58a60 }, roof = 0xe4dccd, mech = { mat: 'panel', hex: 0xcfc9bd }
  const solid = (e, y0, y1, w) => k.zone(e, y0, y1, { mat: 'brick', hex: brick }, w)
  // Three storeys of ribbon windows between pebble panels, split by brick piers.
  const ribbons = (e, y0, y1) => {
    const l = e.l / M, n = Math.max(1, Math.round((l - 1.6) / 8.6)), w = (l - 1.6) / n
    solid(part(e, 0, 0.8), y0, y1); solid(part(e, l - 0.8, l), y0, y1)
    for (let i = 0; i < n; i++) {
      const o = 0.8 + i * w
      solid(part(e, o + w - 0.6, o + w), y0, y1)
      k.zone(part(e, o, o + w - 0.6), y0, y1 - 0.5 * M, { type: 'open', mat: 'aggregate', hex: pebble, rows: 3, count: 1, margin: 0, win: { w: w - 0.7, h: 1.65, sill: 1.5, in: 0.25, cols: 5, frame: 0x5a4a40, tint: 0x8c9498 } }, -0.12)
    }
    k.face(e, 0, e.l, y1 - 0.5 * M, y1, 'brick', brick)
  }
  // B, C and D: long three-storey laboratory bars.
  for (const [row, top] of [[B, 8.59], [C, 8.86], [D, 8.56]]) {
    const id = row[0], up = roofs(row, (t) => t[0] > top + 0.1), body = roofs(row, (t) => t[0] === top)[0], b = vol(k, id, body ? body[1] : row[1], top, { tiers: up, roof, parapet: cope, plant: mech })
    // The low outer parts of C: the round lecture room toward Palm Walk.
    if (id === 30407023) for (const e of vol(k, id, row[1], 4.3, { roof, parapet: flush }).edges) if (e.i >= 2 && e.i <= 11) { solid(e, e.y0, 4.3); k.on(e, e.l / 2, 4.42, -0.05, e.l + 0.06, 0.26, 0.25, 0xc58a60, 'fbtu') }
    if (id === 30407018) for (const e of vol(k, id, row[1], 2.58, { roof, parapet: flush }).edges) if (e.i >= 5 && e.i <= 7) solid(e, e.y0, 2.58)
    for (const e of b.edges) {
      const l = e.l / M, f = faces(e)
      if (f === 'W' && id !== 30407045 && e.mid[0] < 890 && e.mid[1] > 982.2 && e.mid[1] < 1010.1) continue // drawn as one front below
      // Neighbours can be lower, so a shared wall is still drawn, plain, to its full height.
      if (covered(e) || (id === 30407045 && (e.i === 0 || e.i === 9))) { solid(e, b.high, top); continue }
      if (l > 9 && f !== 'E') ribbons(e, b.high, top)
      else if (f === 'E' && l > 12) {
        // East ends: plain brick with a dark metal bay.
        solid(e, b.high, top); const m = id === 30407018 ? l - 7.5 : l - 3.4, w = id === 30407018 ? 4.6 : 2
        block(k, e, m, m + w, b.high + 3 * M, top + 0.35, 0, 0.45, 'ribbed', 0x55524f); k.hole(e, (m + 0.35) * M, (m + 1.05) * M, b.high + 3.8 * M, top - 0.3, 0.45 * M + 0.02, { in: 0.02, frame: 0x2c2b2b, rows: [0.33, 0.66] })
      } else solid(e, b.high, top)
    }
  }
  // The Palm Walk front of D and C. Street photo March 2017: brown posts every four or five panes, three
  // rows of white-framed windows between pebble panels, a brick foot, and a stair bay with a brown stripe.
  {
    const g = 1.15, top = 8.6, x = 888.95, post = 0x8a5a41
    for (const e of k.sides([[[x, 982.2], [889.6, 982.2], [889.6, 1010], [x, 1010]]])) {
      if (faces(e) !== 'W') { k.zone(e, g, top, { mat: 'brick', hex: brick }); continue }
      const at = (z) => (e.t[1] > 0 ? z - 982.2 : 1010 - z) / M, span = (z0, z1) => part(e, Math.min(at(z0), at(z1)), Math.max(at(z0), at(z1)))
      k.zone(span(982.2, 983.5), g, top, { mat: 'aggregate', hex: pebble }); k.zone(span(983.5, 985.1), g, top, { mat: 'panel', hex: 0x6d4a3a }, -0.15); k.zone(span(985.1, 988.55), g, top, { mat: 'aggregate', hex: pebble })
      const bays = [988.55, 992.1, 994.9, 997.7, 1000.5, 1003.3, 1006.1, 1010]
      for (let i = 0; i < 7; i++) {
        const s = span(bays[i], bays[i + 1]), l = s.l / M
        k.zone(s, g, g + 1.6 * M, { mat: 'brick', hex: brick })
        k.zone(s, g + 1.6 * M, g + 11.05 * M, { type: 'open', mat: 'aggregate', hex: pebble, rows: 3, count: 1, margin: 0, win: { w: l - 0.4, h: 1.6, sill: 1.15, in: 0.12, cols: Math.round(l / 1.1), frame: 0xe4e2dc, tint: 0x59606a } })
        k.zone(s, g + 11.05 * M, top, { mat: 'brick', hex: brick }); const u = at(bays[i]) * M; k.on(e, u, (g + top) / 2, 0.1, 0.17, top - g, 0.24, post, 'frl')
      }
      k.on(e, e.l / 2, top + 0.09, 0.05, e.l + 0.1, 0.18, 0.5, 0xb9785a)
    }
    k.cap([[[x, 982.2], [889.9, 982.2], [889.9, 1010], [x, 1010]]], top + 0.01, roof)
    // Brick stair shaft with a tall open slot, and the rusty screen round the plant behind it.
    const shaft = [[888.7, 978.3], [893.4, 978.3], [893.4, 982.2], [888.7, 982.2]]
    for (const e of k.sides([shaft])) {
      const W = faces(e) === 'W', s = W ? (e.t[1] > 0 ? [1.9, 3.5] : [e.l - 3.5, e.l - 1.9]) : null
      k.zone(e, g, 11.25, { mat: 'brick', hex: brick }); if (W) { k.face(e, s[0], s[1], g + 2.4, 8.9, 'brick', 0x6b4636, 0.012); k.on(e, (s[0] + s[1]) / 2, 8.95, 0.05, 1.7, 0.1, 0.12, brick) }
    }
    k.cap([shaft], 11.25, roof)
    for (const e of k.sides([[[889.8, 982.6], [896.6, 982.6], [896.6, 987.6], [889.8, 987.6]]])) {
      for (const y of [8.75, 9.45, 10.15]) k.on(e, e.l / 2, y, 0, e.l, 0.07, 0.07, 0x6f4a38); for (let i = 0; i <= 4; i++) k.on(e, (i * e.l) / 4, 9.45, 0, 0.07, 1.5, 0.07, 0x6f4a38)
      for (const i of [0, 1, 2, 3]) k.face(e, (i * e.l) / 4, ((i + 1) * e.l) / 4, 8.8, 10.12, 'ribbed', i === 2 ? 0x5a4236 : 0xa58b7a, -0.02)
    }
  }
  // F: six storeys of deep windows in a brick grid, with turned stair towers at both sides.
  {
    const id = F[0], top = 17.33, b = k.tower(F, (e, level) => (level ? [{ mat: 'brick', hex: brick }] : none), { main: top, tiers: roofs(F, (t) => t[0] > 18), roof, parapet: cope, plant: { mat: 'brick', hex: brick } }), y0 = b.high, f = (top - y0) / 6
    for (const e of b.edges) {
      const l = e.l / M, d = faces(e), stairTower = [5, 6, 7, 8, 24, 25, 26, 23].includes(e.i)
      if (e.i === 29) {
k.zone(part(e, 0, 18.5), y0, y0 + f, { type: 'arcade', mat: 'brick', hex: brick, in: 0.75, lintel: 0.7, col: { every: 4.6, w: 1.2 }, soffit: 0xa8724e, back: { type: 'solid', mat: 'brick', hex: brick } })
        k.zone(part(e, 18.5, 33), y0, y0 + f, { type: 'curtain', col: 1.7, lines: [0.66], frame: dark, tint: 0x4d5356, storey: 99 }); solid(part(e, 33, l), y0, y0 + f)
        entry(k, y0, brick)
        k.zone(e, y0 + f, top, { type: 'open', mat: 'brick', hex: brick, rows: 5, bay: 4.5, margin: 0.4, win: { w: 3.3, h: 1.9, sill: 1.15, in: 0.75, cols: 2, frame: dark, reveal: 0xa8724e, tint: 0x8a949c } })
      } else if (d === 'W' && l > 15) k.zone(e, y0, top, { type: 'open', mat: 'brick', hex: brick, rows: 6, count: 1, margin: 0, skip: (i, j) => j === 0, win: { w: l - 3, h: 1.5, sill: 1.4, in: 0.8, cols: 8, frame: dark, reveal: 0xa8724e } })
      else if ([2, 21, 22, 27].includes(e.i)) k.zone(e, y0, top, { type: 'open', mat: 'brick', hex: brick, rows: 6, count: 1, margin: 0, skip: (i, j) => j === 0, win: { w: Math.max(1, l - 0.7), h: 1.6, sill: 1.5, in: 0.4, cols: Math.max(3, Math.round(l * 2.2)), bar: 0.09, frame: 0x2b2624, tint: 0x4d4a48, reveal: 0xa8724e } })
      else if (d === 'N' && l > 11) k.zone(e, y0, top, { type: 'open', mat: 'brick', hex: brick, rows: 6, count: 1, margin: 0, shift: () => 0.3, skip: (i, j) => j < 2, win: { w: 2.2, h: 2.4, sill: 0.4, in: 1.4, frame: dark, reveal: 0xa8724e, tint: 0x54504c } })
      else if (d === 'E' && l > 12) k.zone(e, y0, top, { type: 'open', mat: 'brick', hex: brick, rows: 6, bay: 4.6, skip: (i, j) => j === 0, win: { w: 3, h: 1.6, sill: 1.3, in: 0.6, cols: 2, frame: dark, reveal: 0xa8724e } })
      else solid(e, y0, stairTower ? 19.89 : top)
    }
    // Two pairs of brick footbridges fan out from the west tower to wings B and C.
    for (const [p, q] of [[[934.2, 1012.4], [931, 1006.8]], [[934.4, 1017.4], [931, 1022.6]]]) for (const y of [y0 + 3.9 * M, y0 + 7.6 * M]) footbridge(k, p, q, y, 1.7, brick)
  }
  // E: brick steps climbing from a round corner, white glazed laboratory storeys behind them.
  {
    const id = E[0], tiers = roofs(E, (t) => t[0] < 16)
    const levelWall = (e, level) => {
      if (!level) return none
      const f = faces(e), l = e.l / M
      if ((level > 14 || (level > 5 && e.mid[0] > 897 && e.mid[0] < 909 && e.mid[1] > 960)) && (f === 'N' || f === 'W') && l > 1.5) return [{ type: 'curtain', rows: 1, col: 1.5, lines: [0.3, 0.72], frame: white, tint: 0xb9c4cb }]
      return [{ mat: 'brick', hex: brick }]
    }
    const b = k.tower(E, levelWall, { tiers, roof, parapet: cope, plant: { mat: 'brick', hex: brick } }), y0 = b.high, y1 = b.main
    for (const e of b.edges) {
      const l = e.l / M
      if (e.i === 12) k.zone(e, y0, y1, { type: 'curtain', col: 1.5, lines: [0.3, 0.72], frame: white, tint: 0xb9c4cb, storey: 99 })
      else if (e.i === 2) k.zone(e, y0, y1, { type: 'open', mat: 'brick', hex: brick, storey: 99, bay: 3.8, win: { w: 1.3, h: 1.4, sill: 2, in: 0.15, frame: white } }); else solid(e, y0, y1)
      if (e.i === 18) { const s = part(e, 1.6, 4); k.zone(s, y0, 10.4, { type: 'curtain', rows: 7, col: 1.2, frame: 0x26282b, tint: 0x4e555c }, 0.03); for (const m of [1.4, 4]) block(k, e, m, m + 0.35, y0, 11.41, 0, 0.6, 'brick', brick); block(k, e, 1.4, 4.35, 10.4, 11.41, 0, 0.6, 'brick', brick) }
      // Air ducts standing against the south wall under a steel frame.
      if (e.i === 23) {
        solid(e, y1, 14.74, 0.01)
        for (let i = 0; i < 12; i++) { const m = 3.5 + i * 2.35, x = e.a[0] + e.t[0] * m * M + e.n[0] * 0.75, z = e.a[1] + e.t[1] * m * M + e.n[1] * 0.75, h = y0 + (2.2 + pick(i, 3) * 6) * M; k.lathe(x, z, [[0.24, h], [0.24, 9], [0.36, 9.5], [0.36, 16.4]], 0xdcc3a2, 12); k.on(e, m * M, h + 0.1, 0.36, 0.42, 0.42, 0.8, 0xdcc3a2, 'frltu') }
        for (const y of [7, 11, 15, 17]) k.on(e, e.l / 2, y, 1.25, e.l - 1.4, 0.1, 0.1, 0xe2cdae); for (let m = 2.3; m < l; m += 4.7) { k.on(e, m * M, (y0 + 17) / 2, 1.25, 0.1, 17 - y0, 0.1, 0xe2cdae, 'frlb'); k.on(e, m * M, 17, 0.6, 0.1, 0.1, 1.3, 0xe2cdae) }
      }
    }
  }
  // H: blank jointed brick on University Drive, partly raised on round columns; glass entrance corner.
  {
    const b = k.tower(H, (e, level) => (level ? [{ mat: 'brick', hex: brick }] : none), { roof, parapet: cope, plant: { mat: 'brick', hex: brick } }), y0 = b.high, y1 = b.main
    for (const e of b.edges) {
      const l = e.l / M
      if (e.i === 10) { solid(e, y0, y1); continue }
      if (e.i === 9) {
        // Street photos: open along its whole length, a set-back brick wall for the east two thirds, then glass.
        const open = { type: 'arcade', mat: 'brick', hex: brick, in: 3, lintel: 0.3, col: { every: 6.6, w: 0.9, round: true, hex: 0xc7a488 }, soffit: 0xcdbba4 }
        k.zone(part(e, 0, 50), y0, y0 + 4.4 * M, { ...open, back: { col: 1.7, lines: [0.7], frame: dark, tint: 0x6b7478 } }); k.face(e, 0.1, 50 * M, y0, y0 + 4.4 * M, 'brick', 0x9c6249, -3 * M + 0.1); k.zone(part(e, 50, l - 3), y0, y0 + 4.4 * M, { ...open, back: { col: 1.7, lines: [0.7], frame: dark, tint: 0x6b7478 } })
        solid(part(e, l - 3, l), y0, y0 + 4.4 * M); solid(e, y0 + 4.4 * M, y1)
        for (const y of [y0 + 8.4 * M, y0 + 12.6 * M]) k.on(e, e.l / 2, y, 0.005, e.l, 0.05, 0.02, 0x8f6345, 'f')
        for (const [m, h] of [[7, 13.6], [18, 6.2], [34, 13.6], [59, 6.2], [65, 6.2]]) for (const d of [0, 1.8]) k.hole(e, (m + d) * M, (m + d + 1.2) * M, y0 + h * M, y0 + (h + 1.2) * M, 0.02, { in: 0.02, frame: 0xc9d0d4, cols: 1, tint: 0x5f7fa8 })
      } else if (e.i === 13 || e.i === 12) {
        k.zone(e, y0, y0 + 6.4 * M, { type: 'curtain', rows: 2, col: 1.8, frame: white, tint: 0xb9c9cd }, 0.03); k.zone(e, y0 + 6.4 * M, y1, { type: 'curtain', rows: 6, col: 1.9, lines: [0.35], frame: 0x4a5058, tint: 0x5e6878 }, 0.03)
      } else { solid(e, y0, y1); for (const y of [y0 + 4.2 * M, y0 + 8.4 * M, y0 + 12.6 * M]) k.on(e, e.l / 2, y, 0.005, e.l, 0.05, 0.02, 0x8f6345, 'f'); if (faces(e) === 'E' && l > 20) for (const m of [6, 13, 15]) k.hole(e, m * M, (m + 1.3) * M, y0 + 13.4 * M, y0 + 14.8 * M, 0.02, { in: 0.02, frame: 0xc9d0d4, cols: 1, tint: 0x5f7fa8 }) }
    }
    for (const [x, z] of [[929.6, 973.6], [929.6, 975.4]]) k.post(x, z, y0 - 0.2, y0 + 4 * M, 0.32, 0xd9b08c, 14)
  }
  // G: low split-block service wing.
  {
    const b = k.tower(G, () => none, { tiers: [], roof, parapet: { h: 0.5, w: 0.3, out: 0.02, hex: pale } })
    for (const e of b.edges) { k.zone(e, b.high, b.main, { mat: 'splitblock', hex: pale }); if (e.l / M > 16 && faces(e) !== 'E') { const u = e.l * 0.7; k.face(e, u, u + 1.6 * M, b.high, b.high + 2.2 * M, 'paint', 0xc9b79e, 0.03); k.on(e, u + 0.8 * M, b.high + 2.25 * M, 0.04, 1.8 * M, 0.06, 0.06, dark) } }
    rim(k, b, 0.5, 'splitblock', pale)
  }
  for (const [id, code, name] of [[F[0], 'PSF', 'F Wing'], [H[0], 'PSH', 'H Wing'], [E[0], 'PSE', 'E Wing'], [C[0], 'PSC', 'C Wing'], [D[0], 'PSD', 'D Wing'], [B[0], 'PSB', 'B Wing'], [G[0], 'PSG', 'G Wing']]) door(k, [id], code, { wide: 2.8, frame: dark, canopy: id === D[0] ? 0x4a4744 : 0xc79a74, name: 'Bateman ' + name, sign: { w: 2.2, h: 0.34 }, lamps: false })
}

// ---- Psychology: brick between heavy concrete bands, splayed concrete window frames, open stairs ----
function psychology(k, rows) {
  const id = 29216715, row = rows[id][0], brick = 0xb0805f, cast = 0xb9b0a2, dark = 0x34302e, top = 9.48
  const b = vol(k, id, row[1], top, { tiers: roofs(row, (t) => t[0] > 10), roof: 0xe2dccf, parapet: { h: 0.5, w: 0.5, out: 0.12, hex: cast }, plant: { mat: 'panel', hex: 0xd0cdc6 } }), y0 = b.high
  const g = y0 + 3.4 * M, a = g + 0.9 * M, c = a + 3 * M, d = c + 0.9 * M
  for (const e of b.edges) {
    const l = e.l / M, f = faces(e)
    if ([1, 2, 3, 7, 8, 9].includes(e.i)) {
      // Open stair towers: concrete decks with deep waffle undersides on brick corner piers.
      for (const [p, q] of [[0, 1.1], [l - 1.1, l]]) k.zone(part(e, p, q), y0, top, { mat: 'brick', hex: brick })
      const s = part(e, 1.1, l - 1.1)
      for (const [p, q] of [[y0, g + 0.2], [d - 0.6, top]]) {
        k.zone(s, p, q - 0.55, { type: 'arcade', in: 3, lintel: 0.02, hex: cast, col: { every: 99, w: 0.05 }, soffit: 0xa89a86, back: { mat: 'brick', hex: 0xa87756, type: 'solid' } })
        k.face(s, 0, s.l, q - 0.55, q, 'concrete', cast, 0.05); k.on(s, s.l / 2, q - 0.28, 0, s.l, 0.55, 0.1, cast, 'tu')
        for (let u = 0.4; u < s.l; u += 0.75) k.on(s, u, q - 0.68, -0.9, 0.12, 0.26, 1.8, 0xb7a88f, 'frlu')
      }
      k.zone(s, g + 0.2, d - 1.15, { type: 'arcade', in: 3, lintel: 0.02, hex: cast, col: { every: 99, w: 0.05 }, soffit: 0xa89a86, back: { mat: 'brick', hex: 0xa87756, type: 'solid' } })
      k.face(s, 0, s.l, d - 1.15, d - 0.6, 'concrete', cast, 0.05)
      for (const y of [g + 0.2, d - 0.6]) for (const h of [0.25, 0.5]) k.on(s, s.l / 2, y + h, -0.05, s.l, 0.04, 0.04, 0x4c4a48, 'fbtu')
      k.bar(s, 0.2, g + 0.2, s.l - 0.2, d - 0.6, -0.8, 0.3, 1.1, cast, 'fbtu')
      continue
    }
    if (l > 5) k.zone(e, y0, g, { type: 'arcade', mat: 'concrete', hex: cast, in: 1.8, lintel: 0.05, col: { every: 9, w: 0.8, hex: brick }, soffit: 0xb7ae9f, back: { type: 'open', mat: 'brick', hex: brick, storey: 99, bay: 9, win: { w: 3, h: 1.3, sill: 1.4, in: 0.1, cols: 3, frame: dark } } }); else k.zone(e, y0, g, { mat: 'brick', hex: brick })
    block(k, e, 0, l, g, a, -0.1, 0.35, 'concrete', cast); block(k, e, 0, l, c, d, -0.1, 0.35, 'concrete', cast)
    k.zone(e, a, c, { mat: 'brick', hex: brick }); k.zone(e, d, top, { mat: 'brick', hex: brick })
    if (l > 9) for (let i = 0, n = Math.round((l - 4) / 4.6); i < n; i++) {
      // Window set deep in a splayed concrete frame.
      const w = (l - 4) / n, u = (2 + (i + 0.5) * w) * M, P = (x, y, o) => k.P(e, u + x * M, y, o * M), h0 = a + 0.75 * M, h1 = c - 0.45 * M
      if (f === 'W' || f === 'E') { k.hole(e, u - 0.6 * M, u + 0.6 * M, a + 0.4 * M, c - 0.3 * M, 0.03, { in: 0.02, frame: dark, rows: [0.7] }); continue }
      const q = (p1, p2, p3, p4, hex) => k.quad('paint', p1, p2, p3, p4, hex)
      q(P(-1.7, a, 0.6), P(1.7, a, 0.6), P(0.8, h0, 0.05), P(-0.8, h0, 0.05), 0xd2cbbe); q(P(-0.8, h1, 0.05), P(0.8, h1, 0.05), P(1.7, c, 0.6), P(-1.7, c, 0.6), 0x9f988c)
      q(P(-1.7, a, 0.6), P(-0.8, h0, 0.05), P(-0.8, h1, 0.05), P(-1.7, c, 0.6), 0xb5aea1); q(P(0.8, h0, 0.05), P(1.7, a, 0.6), P(1.7, c, 0.6), P(0.8, h1, 0.05), 0xb5aea1)
      for (const s of [-1, 1]) k.on(e, u + s * 1.75 * M, (a + c) / 2, 0.3 * M, 0.12 * M, c - a, 0.62 * M, cast, 'frl')
      k.hole(e, u - 0.8 * M, u + 0.8 * M, h0, h1, 0.05 * M + 0.01, { in: 0.02, frame: dark, cols: 2 })
    }
  }
  for (let i = 0; i < 4; i++) k.post(1052 + i * 1.5, 1081, top, top + 1.1, 0.45, 0xe4e2dc, 14)
  door(k, [id], 'PSY', { wide: 3.4, frame: dark, canopy: cast })
}
// ---- Psychology North: two galleries behind pebble panels with pointed openings ----
function psychologyNorth(k, rows) {
  const id = 28866724, row = rows[id][0], brick = 0xb0694b, stone = 0xcdbfae, white = 0xf0ede5, dark = 0x2f2c2b
  const b = k.tower(row, () => none, { roof: 0xe8e3d8, parapet: { h: 0.25, w: 0.4, out: 0.04, hex: stone } }), y0 = b.high, y1 = b.main, g = y0 + 4.2 * M, f = (y1 - g) / 2
  for (const e of b.edges) {
    const l = e.l / M
    if (l < 20 || faces(e) === 'E' || faces(e) === 'W') { if (l > 5) { k.zone(e, y0, g, { mat: 'brick', hex: brick }, -0.6); k.zone(e, g, y1, { mat: 'brick', hex: brick }); k.on(e, e.l / 2, g, -0.3, e.l, 0.05, 0.6, white, 'u') } else k.zone(e, y0, y1, { mat: 'brick', hex: brick }); continue }
    k.zone(e, y0, g, { type: 'open', mat: 'brick', hex: brick, storey: 99, bay: 7.4, win: { w: 1.4, h: 0.75, sill: 2.3, in: 0.1, frame: dark, tint: 0x4a4a4a } }, -1.8 * M)
    for (let u = 0.5; u < e.l; u += 1.05) k.on(e, u, g - 0.1, -0.9 * M, 0.18, 0.2, 1.8 * M, white, 'frlu')
    k.on(e, e.l / 2, g, -0.9 * M, e.l, 0.03, 1.8 * M, white, 'u')
    const n = Math.round(l / 2.3), w = e.l / n
    for (let j = 0; j < 2; j++) {
      const a = g + j * f, c = a + f, s = moved(e, -1.9)
      k.zone(s, a, c, { type: 'open', mat: 'brick', hex: brick, storey: 99, bay: 5.4, skip: (i) => i % 3 === 0, win: { w: 1.3, h: 2.6, sill: 0.1, in: 0.1, frame: white, rows: [0.72], tint: 0x7f949c } })
      k.on(e, e.l / 2, a + 0.02, -0.95 * M, e.l, 0.04, 1.9 * M, 0xd8d0c2, 't'); k.on(e, e.l / 2, c - 0.03, -0.95 * M, e.l, 0.04, 1.9 * M, white, 'u')
      for (let i = 0; i < n; i++) {
        const u = i * w, m = u + w / 2, r = 0.085 * w, L = u + r, R = u + w - r, Y = (t) => a + t * f, o = 0.02
        poly(k, e, [[u, a], [m, a], [m, Y(0.14)], [L, Y(0.22)]], 'aggregate', stone, o); poly(k, e, [[m, a], [u + w, a], [R, Y(0.22)], [m, Y(0.14)]], 'aggregate', stone, o)
        poly(k, e, [[u, a], [L, Y(0.22)], [L, Y(0.74)], [u, c]], 'aggregate', stone, o); poly(k, e, [[R, Y(0.22)], [u + w, a], [u + w, c], [R, Y(0.74)]], 'aggregate', stone, o)
        poly(k, e, [[u, c], [L, Y(0.74)], [m, Y(0.845)], [m, c]], 'aggregate', stone, o); poly(k, e, [[R, Y(0.74)], [u + w, c], [m, c], [m, Y(0.845)]], 'aggregate', stone, o)
        for (const [x, d] of [[L, 1], [R, -1]]) k.on(e, x + d * 0.03, Y(0.48), -0.12, 0.06, 0.48 * f, 0.28, 0xb29a86, d > 0 ? 'r' : 'l')
        for (let q = 0; q < 9; q++) k.on(e, L + ((q + 0.5) * (R - L)) / 9, Y(0.3), -0.16, 0.025, 0.36 * f, 0.025, 0xe4e2dc, 'frl')
        k.on(e, m, Y(0.46), -0.16, R - L, 0.045, 0.05, dark, 'ftu'); k.on(e, u, (a + c) / 2, 0.022, 0.025, f, 0.01, 0x7d7266, 'f')
      }
    }
    k.on(e, e.l / 2, g, 0.0, e.l, 0.06, 0.05, stone, 'fu')
    // Open stair standing out from the middle of each long side, turning back on itself once per floor.
    const x = faces(e) === 'S' ? 1060.5 : 1058, c = (x - e.a[0]) * e.t[0], stops = [y0, g, g + f]
    for (let j = 0; j < 2; j++) {
      const lo = stops[j], h = (stops[j + 1] - lo) / 2
      for (let q = 0; q < 10; q++) for (const [side, up] of [[-0.62, q / 10], [0.62, 1 + (9 - q) / 10]]) k.on(e, c + side, lo + (up + 0.1) * h, 0.25 + q * 0.2, 1.1, 0.06, 0.19, white, 'fbtu')
      k.on(e, c, lo + h, 2.75, 2.5, 0.14, 1, white, 'fbrltu')
      for (let q = 0; q <= 8; q++) k.on(e, c - 1.2 + q * 0.3, lo + h + 0.36, 3.2, 0.03, 0.6, 0.03, white, 'fbrl')
      k.on(e, c, lo + h + 0.66, 3.2, 2.46, 0.05, 0.05, white, 'fbtu')
      for (const d of [-1.2, 1.2]) k.on(e, c + d, lo + h + 0.66, 2.75, 0.05, 0.05, 0.95, white, 'rltu')
    }
    for (const d of [-1.2, 0, 1.2]) k.on(e, c + d, (y0 + g + f / 2) / 2, 3.1, 0.18, g + f / 2 - y0, 0.18, white, 'fbrl')
  }
  door(k, [id], 'PSYN', { wide: 3, frame: dark, canopy: white, name: 'Psychology North', sign: { w: 2.4, h: 0.34 } })
}

// ---- Life Sciences: brick laboratories (A), ribbed concrete cube (C) and the round-ended tower (E) ----
function lifeSciences(k, rows) {
  const [A, E, C, B, D] = [60505, 29215974, 29215993, 1498101157, 1498101158].map((i) => rows[i][0])
  const brick = 0xc27a52, pebble = 0xcdc0ab, cast = 0xd2c4a8, tan = 0xc18f6c, dark = 0x3a3230, roof = 0xe8e2d6
  // A: three storeys of long window bands over pebble panels.
  {
    const id = A[0], top = 8.43, body = roofs(A, (t) => t[0] === top)[0][1]
    const b = vol(k, id, body, top, { tiers: roofs(A, (t) => t[0] > 9), roof, parapet: { h: 0.3, w: 0.4, out: 0.01, hex: 0xd9b08c }, plant: { mat: 'brick', hex: brick } }), y0 = b.high
    for (const e of vol(k, id, A[1], 5.03, { roof, parapet: flush }).edges) if ((e.i >= 8 && e.i <= 16) || e.i === 18) { k.zone(e, y0, 5.03, { mat: 'brick', hex: brick }); k.on(e, e.l / 2, 5.14, -0.03, e.l + 0.05, 0.24, 0.3, 0xd9b08c, 'fbtu') }
    for (const e of b.edges) {
      const l = e.l / M, tail = e.mid[1] > 1109.7 && e.mid[0] > 861
      if (!tail) k.on(e, e.l / 2, top + 0.09, 0.1, e.l + 0.3, 0.2, 0.34, 0xd9b08c)
      if (l < 12 || tail) {
        k.zone(e, y0, tail ? 10.53 : top, { mat: 'brick', hex: brick }, tail ? 0.02 : 0)
        if (tail && faces(e) === 'S' && l > 7) { const h = (10.53 - y0) / 4; for (let j = 0; j < 4; j++) { k.hole(e, 0.5 * M, 2.3 * M, y0 + j * h + 0.12, y0 + (j + 1) * h - 0.4, 0.05, { in: 0.01, frame: 0xd99a72, tint: 0x5c4b42 }); k.on(e, 1.4 * M, y0 + j * h + 0.55, 0.08, 1.9 * M, 0.05, 0.05, dark, 'ftu'); k.on(e, 1.4 * M, y0 + j * h + 0.08, 0.15, 2.1 * M, 0.14, 0.3, 0xd99a72) } }
        continue
      }
      const n = Math.max(1, Math.round((l - 3) / 9)), w = (l - 3) / n
      for (const [p, q] of [[0, 1.5], [l - 1.5, l]]) k.zone(part(e, p, q), y0, top, { mat: 'brick', hex: brick })
      for (let i = 0; i < n; i++) {
        const o = 1.5 + i * w
        k.zone(part(e, o, o + w), y0, top - 0.3 * M, { type: 'open', mat: 'aggregate', hex: pebble, rows: 3, count: 1, margin: 0, win: { w: w - 0.5, h: 1.75, sill: 1.25, in: 0.2, cols: 7, rows: [0.5], frame: 0x6a4638, tint: 0xa7adab } })
        k.on(e, (o + w) * M, (y0 + top) / 2, 0.05, 0.4 * M, top - y0, 0.12, 0x9a5a3e, 'frl')
      }
      k.face(e, 0, e.l, y0, y0 + 0.9 * M, 'brick', brick, 0.02); k.face(e, 0, e.l, top - 0.35 * M, top, 'brick', brick, 0.01)
    }
  }
  // C: a pair of recessed window strips above each bay of the two arcades.
  {
    const cast = 0xc7aa8d
    builtGround(k, 'Life Sciences C', { rails: false, tread: 0xb6aa9c, wall: 0xb0927d, hedge: 0x526736 })
    const b = k.tower(C, (e, level) => (level ? [{ mat: 'panel', hex: 0xd7cfbf, bare: true }] : none), {
      roof, base: 2.14 * M, main: lifeC.roof * M, parapet: { h: 1.81, w: 1.26, out: 0.02, hex: cast },
      tiers: roofs(C), plant: { mat: 'panel', hex: 0xd7cfbf },
    })
    const y0 = b.high, top = b.main, g = y0 + 3.45 * M
    for (const e of b.edges) {
      const arcade = Math.abs(e.n[1]) > 0.9, n = lifeC.bays * 2, w = e.l / n, r = 0.32 * w, d = 0.42
      const col = { every: (w * 2) / M, w: lifeC.pier / M }
      k.zone(e, y0, g, {
        type: 'arcade', mat: 'concrete', hex: cast, in: lifeC.depth / M, lintel: 0.32, col, soffit: 0xa7947b,
        back: arcade ? { col: w / M, frame: dark, tint: 0x454952, lines: [0.8] } : { type: 'solid', mat: 'brick', hex: 0xb8643f },
      })
      if (arcade) {
        const inset = e.n[1] * lifeC.depth, back = line([e.a[0], e.a[1] - inset], [e.d[0], e.d[1] - inset])
        k.entrance(back, e.l / 2 - (inset > 0 ? 4 * w : 0), { wide: 2.2, high: 1.79, frame: 0x363638, deep: 0.18, canopy: 0, lamps: false, tone: 'glass' })
      }
      k.zone(e, g + 0.9 * M, top - 0.9 * M, { type: 'curtain', rows: 5, col: w / M, lines: [], frame: 0x3c3a40, tint: 0x625f68 }, -0.08)
      k.face(e, 0, e.l, top - 0.9 * M, top, 'stucco', cast, d - 0.02); k.on(e, e.l / 2, top - 0.02, d / 2, e.l, 0.03, d, cast, 't'); k.on(e, e.l / 2, top - 0.9 * M, d / 2 - 0.04, e.l, 0.02, d, cast, 'u')
      for (let i = 0; i <= n; i++) {
        const u = Math.min(e.l - r / 2, Math.max(r / 2, i * w)), a = g + 0.9 * M, c = top - 0.9 * M
        k.face(e, u - r / 2, u + r / 2, g, c, 'stucco', cast, d); for (const [x, q] of [[u + r / 2, right], [u - r / 2, left]]) k.face(q(e, x, -0.08, d), 0, d + 0.08, a, c, 'stucco', 0xc2b395)
        // Flared foot and rounded head on both sides of each rib.
        for (const s of [-1, 1]) {
          if ((i === 0 && s < 0) || (i === n && s > 0)) continue
          const x = u + (s * r) / 2, y = u + (s * w) / 2, T = (p, q, v, hex) => (s > 0 ? k.quad('wall stucco', p, q, v, v, hex, [0, 0, 0.3, 0.3]) : k.quad('wall stucco', q, p, v, v, hex, [0, 0, 0.3, 0.3]))
          T(k.P(e, x, a, d), k.P(e, x + s * 0.24, a, d), k.P(e, x, a + 0.55, d), cast); T(k.P(e, x + s * 0.26, c, d - 0.01), k.P(e, x, c, d - 0.01), k.P(e, x, c - 0.34, d - 0.01), cast)
          const v = [k.P(e, x, a, d), k.P(e, y, a, d), k.P(e, y, a + 0.6, -0.07), k.P(e, x, a + 0.6, -0.07)]; k.quad('wall stucco', ...(s > 0 ? v : [v[1], v[0], v[3], v[2]]), 0xdccfb5, [0, 0, 0.4, 0.4])
        }
      }
      k.face(e, 0, e.l, g, g + 0.9 * M, 'stucco', cast, d - 0.015); k.on(e, e.l / 2, g + 0.01, d / 2, e.l, 0.02, d, cast, 'u')
    }
  }
  // E: ten storeys of jointed brick; the west end is a round gallery behind a concrete grid.
  {
    // The head of the gallery is a circular segment, radius 16.1 metres.
    const gallery = Array.from({ length: 19 }, (_, i) => {
      const dz = 7.15 * (1 - i / 9)
      return [806.44 - Math.sqrt(10.06 ** 2 - dz ** 2), 1114.26 + dz]
    })
    const outline = [...gallery, [828, 1107.11], [828, 1121.41]]
    const b = k.tower(E, (e, level) => level ? { mat: faces(e) === 'W' ? 'concrete' : 'brick', hex: faces(e) === 'W' ? cast : tan } : none, {
      main: 36.44 * M, roof, parapet: { h: 1.3, w: 0.64, out: 0.03, hex: cast }, tiers: [[42.45 * M, [outline]]],
    })
    const y0 = b.high, top = b.main, g = y0 + 4 * M, f = (top - g) / 9
    greenhouse(k)
    lifeBridge(k)
    for (const e of b.edges) {
      const l = e.l / M
      if (e.i >= 9 && e.i <= 15) {
        k.zone(e, y0, g, { type: 'arcade', mat: 'concrete', hex: cast, in: 2.6, lintel: 0.3, col: { every: Math.max(2, l), w: 0.7 }, soffit: 0xb9ab90, back: { type: 'solid', mat: 'brick', hex: tan } })
        k.zone(e, g, top - 1.5 * M, { type: 'open', mat: 'concrete', hex: cast, rows: 18, bay: 1.75, margin: 0.05, win: { w: 1.32, h: 1.25, sill: 0.2, in: 0.75, frame: 0x5d5344, bar: 0.02, reveal: 0xbcae92, tint: 0x5b5347 } }); k.zone(e, top - 1.5 * M, top, { mat: 'concrete', hex: cast })
      } else if (e.i === 6 || e.i === 17) {
        // Open landings between the brick wall and the round gallery.
        k.zone(e, y0, top, { type: 'solid', mat: 'brick', hex: 0x9b7359 }, -1.2)
        for (let j = 0; j <= 9; j++) { const y = g + j * f; k.on(e, e.l / 2, y, -0.55, e.l, 0.28, 1.3, cast); if (j < 9) { for (const h of [0.35, 0.65]) k.on(e, e.l / 2, y + h, 0.06, e.l, 0.04, 0.04, 0xe5dfd0, 'fbtu'); k.bar(e, 0, y + 0.2, e.l, y + 0.65, 0.06, 0.035, 0.035, 0xe5dfd0, 'fbtu') } }
        k.face(right(e, 0, -1.2, 0), 0, 1.2, y0, top, 'brick', tan); k.face(left(e, e.l, -1.2, 0), 0, 1.2, y0, top, 'brick', tan)
      } else if (e.i === 7 || e.i === 8 || e.i === 16) k.zone(e, y0, top, { mat: 'concrete', hex: cast })
      else if (l > 30) {
        const north = faces(e) === 'N', m = north ? l - 9 : 8
        k.zone(e, y0, top, { mat: 'brick', hex: tan }); for (let j = 1; j < 10; j++) k.on(e, e.l / 2, g + (j - 1) * f, 0.006, e.l, 0.06, 0.02, 0x92684d, 'f')
        for (let j = 0; j < 9; j++) for (const c of [m, m + (north ? -9 : 9), m + (north ? -18 : 18)]) k.hole(e, (c - 1) * M, (c + 1) * M, g + j * f + 0.9 * M, g + j * f + 2.7 * M, 0.03, { in: 0.02, frame: dark, cols: 2, tint: 0x8c969c })
      } else k.zone(e, y0, top, l > 15 ? { type: 'open', mat: 'brick', hex: tan, rows: 10, bay: 5, win: { w: 2.2, h: 1.8, sill: 1, in: 0.3, cols: 2, frame: dark } } : { mat: 'brick', hex: tan })
    }
  }
  // B and D: small brick link and the white metal shed with a rounded roof.
  {
    const b = k.tower(B, () => none, { main: 9.18 * M, roof, parapet: { h: 0.43, w: 0.4, out: 0.03, hex: 0xd9b08c } })
    linkRoof(k)
    for (const e of b.edges) if (!(faces(e) === 'N' && covered(e))) k.zone(e, b.high, b.main, e.l / M > 12 ? { type: 'open', mat: 'brick', hex: brick, rows: 2, bay: 4.6, win: { w: 2.4, h: 1.5, sill: 1.1, in: 0.2, cols: 3, frame: dark } } : { mat: 'brick', hex: brick })
  }
  {
    const b = k.tower(D, () => none, { main: 4.6, roof: 0xe9ebea, parapet: flush }), y0 = b.high, metal = 0xdfe3e2, [x0, x1, z0, z1] = [842.6, 859.5, 1109.3, 1114.7], N = 10
    for (const e of b.edges) { k.zone(e, y0, 4.6, { mat: 'ribbed', hex: metal }); if (e.l / M > 20) for (const m of [5, 13, 21]) k.hole(e, m * M, (m + 2) * M, y0 + 3 * M, y0 + 4.2 * M, 0.02, { in: 0.02, frame: 0x8b9194, rows: [0.33, 0.66] }) }
    const R = (i) => { const a = (Math.PI * i) / N; return [(z0 + z1) / 2 + ((z1 - z0) / 2) * Math.cos(a), 4.6 + 1.1 * Math.sin(a)] }
    for (let i = 0; i < N; i++) { const [p, q] = [R(i), R(i + 1)]; k.quad('wall ribbed', [x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]], 0xe6e9e8, [0, 0, 6, 0.3]); const m = (z0 + z1) / 2; k.quad('paint', [x1, 4.6, m], [x1, p[1], p[0]], [x1, q[1], q[0]], [x1, q[1], q[0]], metal); k.quad('paint', [x0, 4.6, m], [x0, q[1], q[0]], [x0, p[1], p[0]], [x0, p[1], p[0]], metal) }
  }
  for (const [row, code, name] of [[A, 'LSA', 'A'], [B, 'LSB', 'B'], [C, 'LSC', 'C'], [D, 'LSD', 'D'], [E, 'LSE', 'E']]) door(k, [row[0]], code, { wide: 2.8, frame: dark, canopy: 0xcfc3ad, name: 'Life Sciences ' + name, sign: { w: 2.2, h: 0.34 }, lamps: false })
}
// ---- Urban Systems Engineering: brick fins and white concrete pilasters under a floating roof slab ----
function urbanSystems(k, rows) {
  const id = 30407183, row = rows[id][0], brick = 0xc06f4c, white = 0xe3dfd6, dark = 0x2f2b2a
  const b = k.tower(row, () => none, { roof: 0xeae6de, parapet: flush, plant: { mat: 'brick', hex: brick } }), y0 = b.high, y1 = b.main
  for (const e of b.edges) {
    const l = e.l / M
    k.zone(e, y0, y1, { mat: 'brick', hex: brick })
    // Slab reaching out over the walls, with a pale underside.
    k.on(e, e.l / 2, y1 + 0.14, 0.45, e.l + 1.9, 0.36, 1.1, white)
    if (l < 5) continue
    const n = Math.max(2, Math.round(l / 1.75)), w = l / n
    for (let i = 1; i < n; i++) {
      const m = i * w
      if (i % 6 === 3) { block(k, e, m - 0.28, m + 0.28, y0 - 0.1, y1, 0, 0.5, 'concrete', white); for (const s of [-1, 1]) k.hole(e, (m + s * 0.5 - 0.2) * M, (m + s * 0.5 + 0.2) * M, y0 + 0.1, y1 - 0.05, 0.02, { in: 0.02, frame: dark, bar: 0.03, tint: 0x59636a, rows: [0.5] }) }
      else block(k, e, m - 0.17, m + 0.17, y0 - 0.1, y1, 0, 0.35, 'brick', brick)
    }
  }
  // Recessed glazed doorway framed in black, with the street number above the projecting fascia.
  const e = b.edges[0], u = e.a[0] - 1059.73
  const { y } = k.entrance(e, u, { wide: 4.8, frame: dark, high: 2, canopy: dark, deep: 1.61, name: 'Urban Systems Engineering',
    sign: { w: 5.12, h: 0.39, lift: 0.14, fg: '#faf8f0', bg: '#292a2a' }, lamps: false })
  k.sign(e, u, y + 2.95, 0.39, 1.08, 0.46, '651', '#fffdfa', '#4a3831')
}

// { ids, name, match: 'matched' | 'approximate', refs: [photo pages], build(k, rows) }
export const buildings = [
  { ids: [157628503], name: 'Noble Library', match: 'matched', refs: ['https://tours.asu.edu/tempe/noble-library', 'https://lib.asu.edu/locations/noble'], build: noble },
  { ids: [29216259], name: 'Engineering Center G', match: 'matched', refs: ['https://tours.asu.edu/tempe/engineering-center'], build: engineeringG },
  { ids: [30407086, 30407101], name: 'Wexler Hall', match: 'matched', refs: ['https://tours.asu.edu/tempe/charles-wexler-hall'], build: wexler },
  { ids: [29216331], name: 'Engineering Research Center', match: 'matched', refs: ['https://tours.asu.edu/tempe/engineering-research-center', 'https://commons.wikimedia.org/wiki/File:Architecture,_Arizona_State_University_Campus,_Tempe,_Arizona_-_panoramio_(35).jpg', 'https://commons.wikimedia.org/wiki/File:Architecture,_Arizona_State_University_Campus,_Tempe,_Arizona_-_panoramio_(36).jpg'], build: research },
  { ids: [29216420, 29216480, 29216547, 29216548, 29216549, 29216555], name: 'Engineering Center A to F', match: 'approximate', refs: ['https://tours.asu.edu/tempe/engineering-center', 'https://lib.asu.edu/sites/g/files/litvpz3326/files/docs/BuildingData.pdf#page=14', 'https://portal.opentopography.org/usgsDataset?dsid=AZ_MaricopaPinal_1_2020'], build: engineeringLabs },
  { ids: [30407135], name: 'Goldwater Center', match: 'matched', refs: ['https://tours.asu.edu/tempe/goldwater-center', 'https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Tempe_Main_Campus,_Tempe,_AZ_-_panoramio_(112).jpg', 'https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Tempe_Main_Campus,_Tempe,_AZ_-_panoramio_(119).jpg'], build: goldwater },
  { ids: [28866501], name: 'Schwada', match: 'matched', refs: ['https://tours.asu.edu/tempe/schwada-building', 'https://commons.wikimedia.org/wiki/File:ASU_Schwada_Building.jpg'], build: schwada },
  { ids: [28866562], name: 'ISTB 1', match: 'matched', refs: ['https://tours.asu.edu/tempe/interdisciplinary-science-technology-1', 'https://commons.wikimedia.org/wiki/File:ASU_Main_-_ISTB1_SEC_-_2009-01-30.jpg'], build: istb1 },
  { ids: [28866736], name: 'ISTB 2', match: 'matched', refs: ['https://tours.asu.edu/tempe/interdisciplinary-science-technology-2', 'https://commons.wikimedia.org/wiki/File:ASU_Main_-_ISTB2_-_2009-03-25.jpg'], build: istb2 },
  { ids: [30407117, 900000018], name: 'ISTB 5', match: 'matched', refs: ['https://tours.asu.edu/tempe/interdisciplinary-science-technology-5', 'https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Tempe_Main_Campus,_Tempe,_AZ_-_panoramio_(107).jpg'], build: istb5 },
  { ids: [221569489], name: 'ISTB 4', match: 'matched', refs: ['https://tours.asu.edu/tempe/interdisciplinary-science-technology-4', 'https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Bio_Science_Center,_Tempe,_AZ_-_panoramio_(5).jpg', 'https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Bio_Science_Center,_Tempe,_AZ_-_panoramio_(10).jpg'], build: istb4 },
  { ids: [30407331, 30407279], name: 'Biodesign A and B', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Bio_Science_Center,_Tempe,_AZ_-_panoramio_(13).jpg', 'https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Bio_Science_Center,_Tempe,_AZ_-_panoramio.jpg'], build: biodesign },
  { ids: [561567562], name: 'Biodesign C', match: 'matched', refs: ['https://tours.asu.edu/tempe/biodesign-institute-bldg-c', 'https://news.asu.edu/20200529-biodesign-c-shines-copper-awards'], build: biodesignC },
  { ids: [1123501296], name: 'Walton Center', match: 'matched', refs: ['https://tours.asu.edu/tempe/walton-center-planetary-health', 'https://www.burohappold.com/projects/arizona-state-university-the-rob-and-melani-walton-center-for-planetary-health/'], build: walton },
  { ids: [30406767, 30406805, 30406865, 30407023, 30407018, 30407045, 30406793, 900000019], name: 'Bateman Physical Sciences', match: 'matched', refs: ['https://tours.asu.edu/tempe/bateman-physical-sciences-center', 'https://commons.wikimedia.org/wiki/Category:Bateman_Physical_Sciences_Center'], build: bateman },
  { ids: [29216715], name: 'Psychology', match: 'matched', refs: ['https://tours.asu.edu/tempe/psychology-building'], build: psychology },
  { ids: [28866724], name: 'Psychology North', match: 'matched', refs: ['https://tours.asu.edu/tempe/psychology-north'], build: psychologyNorth },
  { ids: [60505, 29215974, 29215993, 1498101157, 1498101158], name: 'Life Sciences', match: 'matched', refs: ['https://tours.asu.edu/tempe/life-sciences-center', 'https://news.asu.edu/20151020-sun-devil-life-explore-your-asu-campus-tempe', 'https://www.university-grounds.com/home/archives/08-2024', 'https://commons.wikimedia.org/wiki/File:ASU_Life_Sciences_Building_1.jpg', 'https://commons.wikimedia.org/wiki/File:Arizona_State_University,_Tempe_Main_Campus,_Tempe,_AZ_-_panoramio_(73).jpg'], build: lifeSciences },
  { ids: [30407183], name: 'Urban Systems Engineering', match: 'matched', refs: ['https://tours.asu.edu/tempe/urban-systems-engineering'], build: urbanSystems },
]
