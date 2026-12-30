// University buildings on the north and west edge of campus.
import { M } from './kit.js'
import { elevation } from '../../../geo/navigation.js'
const side = (e) => Math.abs(e.n[0]) > Math.abs(e.n[1]) ? (e.n[0] > 0 ? 'E' : 'W') : e.n[1] > 0 ? 'S' : 'N'
// College Avenue Commons. Photos: a long charcoal box of ribbed metal, cut by thin full-height
// windows, floats over two glass storeys; a pale stone slab and banded louvres face College Avenue.
function commons(k, rows) {
  const metal = 0x66656c, pale = 0xb4b3b8, stone = 0xcfc6b8, sand = 0xb9714f, id = 544817159
  for (const row of rows[id]) k.tower(row, (e, level) => {
    const s = side(e), low = e.a[1] < 829.2 && (e.a[1] + e.t[1] * e.l) < 829.2 && Math.max(e.a[1], (e.a[1] + e.t[1] * e.l)) < 829.45 && Math.min(e.a[1], (e.a[1] + e.t[1] * e.l)) < 828
    if (!level && low) return [{ h: 3.6, type: 'curtain', col: 1.6, lines: [0.7], frame: 0x4a4c50 }, { mat: 'brick', hex: sand }]
    if (!level) return s === 'W' ? [{ mat: 'block', hex: stone }] : [
      { h: 4.6, type: 'arcade', in: 2.4, mat: 'stone', hex: stone, soffit: 0xe3d6bc, col: { every: 9, w: 0.7, round: true, hex: 0xc9c2b4 }, back: { col: 1.8, lines: [0.65], frame: 0x4a4c50 } },
      { type: 'curtain', col: 1.8, lines: [0.4], frame: 0x4a4c50, bands: { at: 'base', h: 0.9, out: 0.15, hex: 0xd8cfbf } }]
    if (e.l < 4) return [{ mat: 'ribbed', hex: metal }]
    if (s === 'N') return [{ type: 'open', mat: 'ribbed', hex: metal, bay: 6.2, storey: 4.3, shift: (i) => 0.28 * Math.sin(i * 2.7), win: { w: 0.9, h: 4.26, sill: 0.02, in: 0.3, frame: 0x34363b, reveal: 0x3a3b40 }, fins: { every: 3.1, w: 0.12, out: 0.5, hex: 0x515158 } }]
    if (s === 'S') return [{ type: 'open', mat: 'panel', hex: 0x8d8c90, bay: 4.6, storey: 4.3, win: { w: 3.6, h: 1.9, sill: 1, in: 0.25, cols: 3, frame: 0x34363b }, louvres: { every: 1.05, h: 0.42, out: 0.12, gap: 1.1, hex: 0x9b9a9e } }]
    return [{ type: 'open', mat: 'panel', hex: 0x86858b, bay: 7, storey: 4.3, win: { w: 6.4, h: 1.3, sill: 1.6, in: 0.3, cols: 4, frame: 0x34363b }, louvres: { every: 1.07, h: 0.5, out: 0.15, gap: 0.35, hex: 0x77767c } }]
  }, { roof: 0xefeade, storey: 4.3, parapet: { h: 0.7, w: 0.3, out: 0.06, hex: 0x5c5b62 }, plant: { mat: 'ribbed', hex: 0x9a999e } })
  for (const e of k.edges) if (e.id === id && e.level && e.l > 10) {
    const y0 = e.y0, y1 = e.y1
    if (side(e) === 'N') {
      for (let u = 1.2, i = 0; u < e.l - 1; u += 1.9 + (i % 3) * 0.8, i++) k.face(e, u, u + 0.34, y0, y1, 'paint', pale, 0.03)
      if (e.a[0] < 711 && (e.a[0] + e.t[0] * e.l) < 711) { // the atrium window, framed by a pale soffit
        const u1 = e.l - 1.2, u0 = u1 - 9, h = y1 - 1.6
        k.face(e, u0, u1, y0, h, 'paint', 0xd9c9a8, 0.36); for (let i = 0; i < 8; i++) k.glazed(e, u0 + 0.3 + i * 1.05, u0 + 0.3 + (i + 1) * 1.05, y0 + 0.3, h - 0.3, 0.38, 0xffffff, i, 1)
        for (let i = 0; i <= 8; i++) k.on(e, u0 + 0.3 + i * 1.05, (y0 + h) / 2, 0.42, 0.06, h - y0 - 0.6, 0.1, 0x55575b)
        for (const [u, w] of [[u0, 0.3], [u1, 0.3]]) k.on(e, u, (y0 + h) / 2, 0.35, w, h - y0, 0.7, metal); k.on(e, (u0 + u1) / 2, h, 0.35, u1 - u0 + 0.3, 0.3, 0.7, metal)
      }
    }
    if (side(e) === 'E') { const a = e.a[1] < (e.a[1] + e.t[1] * e.l) ? 1.2 : e.l - 8.2; k.box(e.a[0] + e.t[0] * (a + 3.5) + 0.2, (y0 + y1) / 2 + 0.5, e.a[1] + e.t[1] * (a + 3.5), 0.7, y1 - y0 + 1.6, 7, 0xc3bdb2) }
  }
  const f = k.facing([id], 716, 815)
  if (f) k.entrance(...f, { name: 'Paul C. Helmick Center', wide: 5, frame: 0x4a4c50, canopy: 0x5c5b62 })
}
// Mirabella. Photos: a curved blue glass sail with dark balcony slots and a black crown, burnt-orange
// framed blocks at its foot and behind it, on a pale limestone base to the north. From the south-west:
// bright orange panels with upright strips of teal glass, balcony stacks, a glass bend between the tower
// and the wing, a flat black roof on posts over the wing, and a charcoal slatted base.
function mirabella(k, rows) {
  const lime = 0xe2dac8, rust = 0xf4682c, black = 0x2c2b2e, blue = 0x7fa9cc, teal = 0x86d3d2, coal = 0x4b4744
  for (const row of rows[1123219936]) k.tower(row, (e, level) => {
    const s = side(e), sail = Math.max(e.a[1], (e.a[1] + e.t[1] * e.l)) < 979.5
    const south = e.mid[1] > 981, wing = level > 28 && level < 29
    if ((!level || level < 6) && south) return e.l > 9 && s === 'S' && e.mid[1] > 1015 ? [{ h: 3.6, type: 'curtain', col: 1.7, lines: [0.75], tint: 0x8fb4b6, frame: black }, { mat: 'ribbed', hex: coal }] : [{ mat: 'ribbed', hex: coal }]
    // The west end of the glass sail hangs over an open forecourt on round columns (street photo).
    if ((!level || level < 6) && e.mid[0] < 527) return [level ? { mat: 'panel', hex: 0x3b3a3c } : { type: 'arcade', open: s === 'W' ? 'lr' : s === 'N' ? 'r' : 'l', mat: 'panel', hex: 0x3b3a3c, in: 5.5, lintel: 0.3, soffit: 0x5b5450, col: { every: 9, w: 0.8, round: true, hex: 0xd8d4ca }, back: { col: 2, lines: [0.72], frame: black, tint: 0x6f8f92 } }]
    if (!level || level < 6) {
      const row = { type: 'open', mat: 'stone', hex: lime, bay: 3.2, rows: 1, win: { w: 1.7, h: 9, sill: 0.45, in: 0.35, cols: 2, frame: black, tint: 0x7f97ac, reveal: 0xcfc5b0 } }
      return level || e.l < 5 ? [row] : [{ h: 2.7, type: 'arcade', mat: 'stone', hex: lime, in: 1.8, lintel: 0.3, soffit: 0x6d655c, col: { every: 9.6, w: 0.6, hex: 0x6a615a }, back: { col: 2.4, frame: black, tint: 0x4f5a60 } }, row]
    }
    // The wing's top storey sits back in dark glass under the flat roof.
    const loft = { h: 3.3, type: 'curtain', col: 2.2, tint: 0x6f8f92, frame: black, bands: { at: 'base', h: 0.5, out: 0.12, hex: rust } }
    if (wing && e.l > 14 && s === 'W') return [{ type: 'curtain', col: 1.7, storey: 3.3, lines: [0.75], tint: teal, frame: coal, bands: { h: 0.22, out: 0.7, hex: 0x4a4643 } }, loft]
    if (wing && south && s === 'S') return [{ mat: 'panel', hex: rust }, loft]
    if (e.l < 1.6) return [{ mat: 'panel', hex: sail && s === 'N' ? 0x4b6c8c : rust }]
    if (sail && s !== 'S') return [{ type: 'curtain', col: 1.6, storey: 3.3, lines: [0.72], tint: blue, frame: 0x3a5670, out: 0.05 }]
    const strips = { type: 'open', mat: 'panel', hex: rust, bay: 3.3, margin: 0.5, storey: 3.3, win: { w: 1.9, h: 3.27, sill: 0, in: 0.22, cols: 2, frame: black, tint: teal, reveal: 0xb9532c, panel: { h: 0.24, hex: coal } } }
    return wing && south ? [strips, loft] : wing ? [{ ...strips, bare: true }] : [strips]
  }, { roof: 0xc9c6c0, storey: 3.3, parapet: { h: 0.9, w: 0.3, out: 0.1, hex: black }, plant: { mat: 'ribbed', hex: 0x55555a } })
  // Wing: south end and long west side, left to right as seen from the street.
  const floor = 3.3 * M, y0 = 5.2, y1 = 28.47 - floor
  const balconies = (e, u, v, open) => {
    k.face(e, u, v, y0, y1, 'paint', 0x3a3532, 0.02)
    for (let y = y0; y < y1 - 1; y += floor) {
      k.glazed(e, u + 0.12, v - 0.12, y + 0.2, y + floor - 0.25, 0.04, teal)
      k.on(e, (u + v) / 2, y + 0.06, 0.45, v - u, 0.12, 0.9, 0x5a524d); k.on(e, (u + v) / 2, y + 0.75, 0.88, v - u, 0.05, 0.05, black, 'fbtu')
      for (let x = u + 0.05; x < v; x += 0.22) k.on(e, x, y + 0.42, 0.88, 0.03, 0.62, 0.03, black, 'fb')
    }
    if (!open) for (const x of [u, v]) k.on(e, x, (y0 + y1) / 2, 0.3, 0.22, y1 - y0, 0.6, rust, 'frl')
  }
  for (const e of [...k.edges]) {
    if (e.id !== 1123219936 || e.level !== 28.47 || e.mid[1] < 981) continue
    if (side(e) === 'S' && e.l > 12) {
      for (let y = y0; y < y1 - 1; y += floor) { // glass corner
        k.glazed(e, 0.7, e.l * 0.18, y + 0.35, y + floor, 0.03, teal); k.glazed(e, e.l * 0.18, e.l * 0.34, y + 0.35, y + floor, 0.03, teal)
        k.on(e, 0.35 + e.l * 0.17, y + 0.17, 0.05, e.l * 0.34 - 0.7, 0.34, 0.04, 0x27595f, 'f')
        k.glazed(e, e.l * 0.68, e.l * 0.76, y + 0.5, y + floor - 0.2, 0.03, teal)
      }
      for (const f of [0.1, 0.18, 0.26, 0.34]) k.on(e, e.l * f, (y0 + y1) / 2, 0.06, 0.07, y1 - y0, 0.08, black, 'frl')
      balconies(e, e.l * 0.36, e.l * 0.6); balconies(e, e.l * 0.82, e.l - 0.1, true)
    }
    if (side(e) === 'W' && e.l > 10 && e.l < 14) for (const f of [0.22, 0.62]) balconies(e, e.l * f, e.l * f + 1.5)
    if (side(e) === 'E' && e.l > 20) for (const f of [0.2, 0.5, 0.8]) balconies(e, e.l * f, e.l * f + 1.7)
    if (e.l > 6) for (let u = 1; u < e.l; u += 3.6) k.on(e, u, 28.47 - floor / 2, 0.5, 0.32, floor, 0.32, 0xc99a6a)
  }
  // Dark metal slats over the upper half of the base.
  for (const e of k.edges) if (e.id === 1123219936 && !e.level && e.mid[1] > 981 && e.l > 4) for (let y = e.y0 + (e.y1 - e.y0) * 0.55; y < e.y1; y += 0.17) k.on(e, e.l / 2, y, 0.1, e.l, 0.07, 0.2, 0x3b3835, 'ftu')
  k.box(543.6, 28.72, 997.6, 20.6, 0.5, 45.4, black)
  // North-east corner: a burnt-orange picture frame of eleven floors around glass and balconies, and a
  // taller frame of balconies beside it on Mill Avenue's side.
  const slab = (a, n, l, y0, y1, glass) => {
    const e = { a, n, t: [n[1], -n[0]], l, i: 0, ring: 0, id: 0 }
    if (glass) k.zone(e, y0, y1, { type: 'curtain', col: 1.6, storey: 3.3, lines: [0.72], tint: blue, frame: 0x3a5670 })
    else {
      k.zone(e, y0, y1, { type: 'open', mat: 'panel', hex: rust, bay: 4.4, storey: 3.3, margin: 0.3, win: { w: 2.6, h: 2.7, sill: 0.3, in: 0.9, cols: 2, frame: black, reveal: 0x8a4c32 } })
      const n0 = Math.round((y1 - y0) / 2.06); for (let j = 0; j < n0; j++) k.on(e, l / 2, y0 + j * 2.06 + 0.35, 0.1, l * 0.32, 0.5, 0.04, 0x3a3532)
    }
    for (const u of [0.15, l - 0.15]) k.on(e, u, (y0 + y1) / 2, 0.2, 0.42, y1 - y0, 0.6, rust); for (const y of [y0, y1]) k.on(e, l / 2, y, 0.2, l + 0.3, 0.45, 0.6, rust)
  }
  slab([553.6, 960.9], [0, -1], 4.6, 6.4, 27.5, true); slab([549, 960.9], [0, -1], 11.5, 6.4, 27.5, false)
  slab([553.7, 966.6], [1, 0], 5.6, 6.4, 27.5, true); slab([554.6, 974.8], [1, 0], 7.6, 6.4, 45, false)
  const top = Math.max(...k.edges.map((e) => e.y1))
  for (const e of k.edges) {
    if (e.id !== 1123219936 || e.l < 7) continue
    const sail = Math.max(e.a[1], (e.a[1] + e.t[1] * e.l)) < 979.5
    if (sail && side(e) === 'N' && e.y1 - e.y0 > 6) for (const c of [0.36, 0.74]) { // stacked balconies cut into the glass
      const u = e.l * c, w = 1.7
      k.face(e, u - w, u + w, e.y0, e.y1, 'paint', 0x2b3036, 0.03)
      for (let y = e.y0 + 1; y < e.y1 - 0.5; y += 2.06) { k.on(e, u, y, 0.12, w * 2, 0.1, 0.3, 0x55504b); k.on(e, u, y + 0.62, 0.24, w * 2, 0.05, 0.04, 0x8b8f94) }
    }
    if (sail && e.y1 > top - 0.5) for (let j = 0; j < 4; j++) k.on(e, e.l / 2, e.y1 + 0.5 + j * 0.55, 0.05, e.l, 0.22, 0.5, black)
  }
}
// Mona Plummer Aquatic Center: open to the sky. Three pools, the grandstand, fabric shades and the
// concrete diving tower, placed from the June 2025 aerial and two photos.
function aquatic(k, rows) {
  const y = Math.max(...rows[30420661][0][1][0].map((p) => elevation(...p))) + 0.3, tan = 0xc7a983, cast = 0xb9b0a4
  const flat = (x0, z0, x1, z1, h, hex, key = 'paint') => k.quad(key, [x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0], hex, key === 'paint' ? undefined : [x0 / 3, z1 / 3, x1 / 3, z0 / 3])
  for (const row of rows[30420661]) {
    k.cap(row[1], y, 0xcfc8bb)
    for (const e of k.sides(row[1])) { // wall with a steel fence on top
      const g = Math.min(elevation(...e.a), elevation(...e.d)) - 0.4, top = y + 1.15
      k.face(e, 0, e.l, g, top, 'splitblock', tan, 0.02); k.on(e, e.l / 2, top, -0.08, e.l, 0.1, 0.32, 0xa98d6b, 'fbt')
      k.quad('paint', [e.d[0], y, e.d[1]], [e.a[0], y, e.a[1]], [e.a[0], top, e.a[1]], [e.d[0], top, e.d[1]], tan)
      for (let u = 0.2; u < e.l; u += 0.45) k.on(e, u, top + 0.42, -0.08, 0.04, 0.84, 0.04, 0x4a4d50, 'fb')
      k.on(e, e.l / 2, top + 0.84, -0.08, e.l, 0.05, 0.05, 0x4a4d50, 'fbt')
    }
  }
  const pool = (x0, z0, x1, z1, hex, lanes, along) => {
    k.box((x0 + x1) / 2, y + 0.02, (z0 + z1) / 2, x1 - x0 + 0.7, 0.08, z1 - z0 + 0.7, 0xe9e5db); flat(x0, z0, x1, z1, y + 0.075, hex)
    for (let i = 0; i <= lanes; i++) {
      const t = i / lanes, line = (h, c, off) => along ? flat(x0 + 0.5, z0 + (z1 - z0) * t + off - h, x1 - 0.5, z0 + (z1 - z0) * t + off + h, y + 0.09, c) : flat(x0 + (x1 - x0) * t + off - h, z0 + 0.5, x0 + (x1 - x0) * t + off + h, z1 - 0.5, y + 0.09, c)
      if (i && i < lanes) line(0.045, i % 2 ? 0xf2f2ee : 0xd9a437, 0); if (i < lanes) line(0.08, 0x1d6f8a, (along ? z1 - z0 : x1 - x0) / lanes / 2)
    }
  }
  pool(779.1, 805.6, 810.3, 820, 0x46cfe0, 10, true); pool(793.4, 823.7, 805.3, 837.9, 0x5ed6dc, 8, false); pool(775.1, 823.9, 787.8, 837.9, 0x1a9ee0, 0, false)
  // Grandstand: fourteen aluminium rows climbing north from a wall above the deck, with a brick back.
  const seat = (i) => 1.5 + i * 0.312; k.box(793.2, y + 0.75, 800.55, 39.4, 1.5, 0.25, tan); for (const h of [0.35, 0.68]) k.box(793.2, y + 1.5 + h, 800.55, 39.4, 0.05, 0.05, 0x8d9296)
  for (let i = 0; i < 14; i++) { const z = 800.15 - i * 0.56, h = seat(i); k.box(793.2, y + h / 2, z, 39.2, h, 0.58, i % 2 ? 0xc3c3bf : 0xb3b3b0, 0, 'ftrl'); k.box(793.2, y + h + 0.13, z - 0.08, 38.6, 0.05, 0.26, 0xdadbd8) }
  for (let i = 1; i < 6; i++) for (let j = 0; j < 14; j++) k.box(773.6 + i * 6.55, y + seat(j) + 0.08, 800.19 - j * 0.56, 0.7, 0.16, 0.5, 0xd8cdb8)
  k.box(793.2, y + 3.1, 792.2, 39.8, 6.2, 0.3, 0xa8643f); k.box(793.5, y + 0.9, 791.2, 39, 1.8, 1.8, tan); k.box(793.8, y + 1.7, 790, 7.2, 3.4, 3.2, 0x7a3646)
  for (const [x0, z0, x1, z1] of [[779.3, 801.5, 784.3, 804.5], [784.5, 801.5, 789.5, 804.5], [789.7, 801.5, 794.7, 804.5], [773.7, 809.4, 777.6, 816.6], [811, 805.8, 814.4, 811.6], [811, 812, 814.4, 818.4], [793.6, 821, 802.6, 822.8], [770.9, 830.6, 773.8, 837]]) {
    const h = y + 1.9, m = [(x0 + x1) / 2, h + 0.55, (z0 + z1) / 2], c = [[x0, h, z1], [x1, h, z1], [x1, h, z0], [x0, h, z0]]
    c.forEach((p, i) => { const q = c[(i + 1) % 4]; k.quad('paint', p, q, m, m, i % 2 ? 0xe9e0cc : 0xf3ecdc); k.quad('paint', q, p, m, m, 0xd8ceb8); k.post(p[0], p[2], y, h, 0.05, 0xe5e2da, 6) })
  }
  // Diving tower with platforms at one, three, five, seven and a half and ten metres.
  k.box(781.6, y + 3.6, 840.2, 1.1, 7.2, 2.2, cast); k.box(783.6, y + 2.6, 840.6, 0.8, 5.2, 1.6, cast); k.box(782.6, y + 3.4, 841.3, 3.4, 6.4, 0.3, cast)
  for (const [x, h, w] of [[781.6, 6.25, 1.9], [783.7, 4.7, 1.5], [781.4, 3.12, 1.7], [784, 1.88, 1.1]]) { k.box(x, y + h, 838.7, w, 0.16, 3.4, 0xcac2b6); for (const s of [-1, 1]) k.box(x + s * w / 2, y + h + 0.55, 839.4, 0.05, 0.05, 2, 0x6d2430); }
  for (const x of [776.4, 778]) { k.box(x, y + 0.65, 839.6, 0.35, 0.08, 3.4, 0xe9ecec); k.box(x, y + 0.3, 840.6, 0.3, 0.6, 0.4, 0x8d9296) }
}
// Hayden Hall. Photos: long golden brick bands with a rose stucco strip at every storey, and small
// steel windows set far apart in the strips.
const hayden = [8, 9, 10, 11, 12, 13, 14, 15].map((i) => 900000000 + i)
function haydenHall(k, rows) {
  const gold = 0xcf9c5c, rose = 0xa9775c
  for (const id of hayden) for (const row of rows[id]) {
    const floors = Math.max(1, Math.round(row[2] / M / 3.3))
    k.tower(row, (e) => e.l < 2.5 ? [{ mat: 'brick', hex: gold }] : [...Array(floors)].flatMap((_, j) => [
      { h: 0.95, mat: 'brick', hex: gold, bands: { at: 'top', h: 0.1, out: 0.06, hex: 0xb98a55 } },
      { h: 1.5, type: 'open', mat: 'stucco', hex: rose, bay: 4.4, storey: 1.5, win: { w: 1.5, h: 1.32, sill: 0.06, in: 0.14, cols: 2, rows: [0.5], frame: 0x4b4a45, reveal: 0x8a6350 } },
      { h: 0.85, mat: 'brick', hex: gold, bands: { at: 'base', h: 0.12, out: j === floors - 1 ? 0.5 : 0.08, hex: 0xc4965a } }]).concat({ mat: 'brick', hex: gold }),
    { roof: 0xe4dccb, storey: 3.3, parapet: { h: 0.35, w: 0.3, out: 0.05, hex: 0xb98a55 }, plant: { mat: 'brick', hex: gold } })
  }
}
export const buildings = [
  { ids: [30420661], name: 'Mona Plummer Aquatic Center', match: 'photo', refs: ['https://commons.wikimedia.org/wiki/File:Mona_Plummer_Aquatic_Center.jpg'], build: aquatic },
  { ids: hayden, name: 'Hayden Hall', match: 'photo', refs: ['https://commons.wikimedia.org/wiki/File:Hayden_Hall,_Arizona_State_University,_Apache_Boulevard,_Tempe,_AZ.jpg'], build: haydenHall },
  { ids: [544817159], name: 'Paul C. Helmick Center', match: 'photo', refs: ['https://tours.asu.edu/tempe/paul-helmick-center', 'https://architizer.com/projects/asu-college-avenue-commons/'], build: commons },
  { ids: [1123219936], name: 'Mirabella', match: 'matched', refs: ['https://ankrommoisan.com/projects/mirabella-asu/', 'https://commons.wikimedia.org/wiki/File:231206-4_Mirabella_at_ASU.jpg'], build: mirabella },
]
