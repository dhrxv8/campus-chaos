// Tooker House, Palo Verde, San Pablo and Manzanita, north of University Drive.
// Shapes follow the OSM outline and the lidar roofs. Wall systems come from published photos.
import * as T from 'three'
import { elevation } from '../../geo/navigation.js'
import { Kit, find, nameOf, place, clear } from './halls-kit.js'
export const owns = [590166117, 590166118, 590166119, 1123251436, 1221655690, 3444657, 3444658, 71887, 30420472, 256984986]

const stone = 0xcbb08e, copper = 0x966450, umber = 0x5f4136, brass = 0xead2a4, bronze = 0x3b322d
// Copper blades in front of a wall. Each storey steps in and out, so the screen ripples.
function blades(k, e, y0, y1, gap = 0.46) {
  const n = Math.floor(e.l / gap), rows = Math.round((y1 - y0) / e.floor), h = (y1 - y0) / rows
  for (let i = 0; i <= n; i++) {
    const u = 0.06 + (i * (e.l - 0.12)) / n
    for (let j = 0; j < rows; j++) {
      const fold = Math.sin(u * 0.33 + j * 0.95) * 0.5 + 0.5, deep = 0.2 + 0.32 * fold
      k.on(e, u, y0 + (j + 0.5) * h, 0.12 + deep / 2, 0.075, h - 0.03, deep, (i + j) % 5 ? (fold > 0.55 ? 0xa87259 : copper) : 0x805343, 'frl')
    }
  }
  for (let j = 0; j <= rows; j++) k.on(e, e.l / 2, y0 + j * h, 0.12, e.l, 0.09, 0.2, umber)
}
// Deep window boxes: a bright folded blade on one side and a copper cheek on the other.
function folds(k, e, y0, y1) {
  for (let y = y0; y < y1 - 0.5 * e.floor; y += e.floor) for (let i = 0; i < e.bays; i++) {
    const u = (i + 0.5) * e.bw, h = e.floor
    k.on(e, u - e.bw * 0.31, y + h * 0.54, 0.15, 0.1, h * 0.5, 0.3, brass, 'frltu')
    k.on(e, u + e.bw * 0.33, y + h * 0.5, 0.07, 0.07, h * 0.66, 0.16, copper, 'frl')
    k.on(e, u, y + h * 0.84, 0.09, e.bw * 0.68, 0.07, 0.2, umber, 'ftu')
  }
}
function tooker(root, m) {
  const k = new Kit('Tooker House', m), A = 590166117, B = 590166118, C = 590166119, D = 1123251436
  const kind = (id, e) => {
    const [nx, nz] = e.n, slant = Math.abs(nx) > 0.25 && Math.abs(nz) > 0.25
    if (id === D) return 'dining'
    if (id === 1221655690) return 'stone'
    if (slant && (id === A || id === C)) return 'glass'
    if (id === B && [13, 14, 15, 16].includes(e.i)) return 'lift'
    if (slant) return 'prow'
    if (e.l < 6) return 'notch'
    if (Math.abs(nx) > 0.9) return 'end'
    return nz > 0 && id !== C ? 'screen' : 'fold'
  }
  const looks = {
    screen: { style: 'ribbon', wall: 0x54402f, foot: 1, footStyle: 'punched', footWall: stone },
    prow: { style: 'ribbon', wall: 0x54402f, foot: 1, footStyle: 'shop', footWall: bronze },
    glass: { style: 'curtain', wall: 0xc98f70, foot: 1, footStyle: 'shop', footWall: bronze },
    lift: { style: 'curtain', wall: 0xb98a6d },
    notch: { style: 'ribbon', wall: 0x9a543c, foot: 1, footStyle: 'blank', footWall: stone },
    end: { style: 'blank', wall: stone },
    stone: { style: 'blank', wall: stone },
    fold: { style: 'splay', wall: stone, foot: 1, footStyle: 'punched', footWall: stone },
    dining: { style: 'curtain', wall: 0xbfc9c8, foot: 1, footStyle: 'shop', footWall: bronze },
  }
  const built = {}
  for (const id of [A, B, C, D, 1221655690]) for (const row of find(id)) built[id] = k.raise(row, (e) => looks[kind(id, e)], { roof: 0xf0eee8, plant: 0xb7c3bd, rim: id === D ? 0x5c4a40 : stone, floor: 2.12 })
  for (const e of k.edges) {
    if (e.level) continue
    const what = kind(e.id, e), top = e.y1
    if (what === 'screen' || what === 'prow') blades(k, e, e.base + e.floor, top + 0.1)
    if (what === 'fold') folds(k, e, e.base + e.floor, top)
    if (what === 'glass' || what === 'lift') {
      // Sandstone picture frame around copper-tinted glass, over a shaded ground floor.
      for (const u of [0.28, e.l - 0.28]) k.on(e, u, (e.base + top) / 2, 0.2, 0.56, top - e.base, 0.55, stone)
      k.on(e, e.l / 2, top - 0.3, 0.2, e.l, 0.62, 0.55, stone); k.on(e, e.l / 2, e.base + e.floor, 0.2, e.l, 0.4, 0.55, stone)
      for (let y = e.base + 2 * e.floor; y < top - 1; y += e.floor) k.on(e, e.l / 2, y, 0.09, e.l - 1.1, 0.13, 0.16, bronze)
      for (let u = 0.56 + 0.8; u < e.l - 0.7; u += 0.8) k.on(e, u, (e.base + 2.7 + top) / 2, 0.08, 0.04, top - e.base - 3.1, 0.1, copper, 'frl')
      for (let u = 1.8; u < e.l - 1; u += 2.6) k.on(e, u, e.base + 1.2, 0.3, 0.3, 2.4, 0.3, bronze)
    }
    if (what === 'notch') for (let y = e.base + e.floor; y < top - 1; y += e.floor) {
      k.on(e, e.l / 2, y + e.floor * 0.2, 0.16, e.l, e.floor * 0.42, 0.3, copper); k.on(e, e.l / 2, y + 0.02, 0.2, e.l, 0.1, 0.42, brass)
    }
  }
  // Stacked glazed links between the wings, with two storeys of free height below.
  const y = built[B].high, link = (a, d) => {
    const l = Math.hypot(d[0] - a[0], d[1] - a[1]), t = [(d[0] - a[0]) / l, (d[1] - a[1]) / l]
    for (const s of [1, -1]) {
      const n = [-t[1] * s, t[0] * s], e = { a: [a[0] + n[0] * 0.65, a[1] + n[1] * 0.65], t: [t[0] * s, t[1] * s], n, l }
      if (s < 0) e.a = [d[0] + n[0] * 0.65, d[1] + n[1] * 0.65]
      for (let j = 2; j < 7; j++) {
        const at = y + j * built[B].floor
        k.pane(e, l / 2, at + 1.2, 0, l, built[B].floor - 0.35, j === 3 ? 'lobby' : 'glass'); k.on(e, l / 2, at + 0.06, 0, l, 0.32, 0.12, bronze)
        for (let u = 0.3; u < l; u += 0.42) k.on(e, u, at + 1.2, 0.12, 0.05, built[B].floor - 0.3, 0.14, copper, 'frl')
      }
    }
    const a2 = Math.atan2(-t[1], t[0]), c = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2]
    k.box(c[0], y + 7 * built[B].floor + 0.05, c[1], l + 0.4, 0.2, 1.6, 0xe6e2da, a2); k.box(c[0], y + 2 * built[B].floor - 0.08, c[1], l + 0.4, 0.16, 1.4, bronze, a2)
  }
  link([861.7, 849.7], [867.6, 855.6]); link([874.8, 864.2], [880.6, 869.4])
  const stoneSign = { fg: '#3a2c24', bg: '#e6c99b' }
  const door = (ids, id, o) => { const s = place(id), f = k.facing(ids, s.x, s.y); return f && k.entrance(...f, { name: nameOf(id), frame: bronze, canopy: umber, sign: stoneSign, ...o }) }
  door([A], 'TKRHA'); door([C], 'TKRHC', { wide: 6 })
  const b = place('dorm'), f = k.facing([B], b.x, b.y)
  k.entrance(...f, { name: nameOf('dorm'), wide: 7, high: 2.3, frame: bronze, canopy: umber, sign: stoneSign, deep: 1.7 })
  // The dining hall fills the gap between B and C. Its slanted west end is the open front.
  const front = k.edges.filter((e) => e.id === D && !e.level && Math.abs(e.n[0]) > 0.6 && e.n[0] < 0).sort((p, q) => q.l - p.l)[0]
  k.entrance(front, front.l / 2, { name: nameOf('TKRHD'), wide: Math.min(9, front.l - 1), high: 2.6, deep: 2.2, frame: bronze, canopy: copper, sign: { w: 6.4, h: 0.72 } })
  const east = k.edges.filter((e) => e.id === D && !e.level && e.n[0] > 0.6).sort((p, q) => q.l - p.l)[0]
  if (east) k.entrance(east, east.l / 2, { name: '', wide: 5, frame: bronze, canopy: copper })
  k.patio(870, 866, 889, 878, [0xb4532f, 0xd8a24a], { step: 2.7, max: 10 })
  // Shaded court between A and the south wing: sails, long planters and tables.
  for (const x of [829, 838, 847]) if (clear(x, 859.5, 1)) k.planter(x, 860.6, 4.4, 1, 0, 0xa58a66)
  k.patio(826, 856.4, 858, 857.4, [0xe0b15c, 0xb4532f], { step: 3.4, max: 9 })
  for (const [x, z] of [[833, 858], [842, 858], [851, 858]]) sail(k, x, z, 3.4, 0xd9a05b)
  return k.build(root)
}
// Triangular fabric sail on three thin masts.
export function sail(k, x, z, r, hex, turn = 0) {
  const y = elevation(x, z), P = [0, 1, 2].map((i) => { const a = turn + (i * Math.PI * 2) / 3; return [x + r * Math.sin(a), y + 2.7 + (i === 0 ? 0.8 : 0), z + r * Math.cos(a)] })
  if (P.some((p) => !clear(p[0], p[2], 0.06))) return
  const c = [x, y + 2.75, z]
  for (let i = 0; i < 3; i++) {
    const a = P[i], b = P[(i + 1) % 3], q = [(a[0] + b[0]) / 2 * 0.82 + x * 0.18, (a[1] + b[1]) / 2 - 0.12, (a[2] + b[2]) / 2 * 0.82 + z * 0.18]
    k.quad('paint', a, q, c, c, hex); k.quad('paint', q, b, c, c, hex)
    k.post(a[0], a[2], y - 0.05, a[1] + 0.15, 0.06, 0x4b4d4f, 6)
  }
}
function paloVerde(root, m) {
  const k = new Kit('Palo Verde', m), brick = 0xcfa388, cream = 0xf0e8d8
  for (const [id, site] of [[3444658, 'PVW'], [3444657, 'PVE']]) {
    for (const row of find(id)) {
      const ring = row[1][0]
      if (ring.length > 18) { dome(k, ring); continue }
      // The four short wing tips are plain brick. Everything between them is open to rooms.
      const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cz = ring.reduce((s, p) => s + p[1], 0) / ring.length
      const tip = (e) => { const v = [e.mid[0] - cx, e.mid[1] - cz], l = Math.hypot(...v); return l > 9.5 && (v[0] * e.n[0] + v[1] * e.n[1]) / l > 0.8 }
      const b = k.raise(row, (e) => tip(e) ? { style: 'blank', wall: brick } : { style: 'gallery', wall: brick }, { roof: 0xc9ccca, rim: cream, floor: 2.07 })
      for (const e of b.edges) {
        if (tip(e)) for (const u of [0.12, e.l - 0.12]) k.on(e, u, (b.high + b.main) / 2 - 1, 0.08, 0.34, b.main - b.high - 2, 0.3, cream)
        else {
          const n = Math.max(1, Math.round(e.l / 1.79))
          for (let i = 0; i <= n; i++) k.on(e, (i * e.l) / n, (b.high + b.main) / 2 - 1, 0.17, 0.2, b.main - b.high - 2, 0.34, cream)
          for (let j = 1; j < b.storeys; j++) k.on(e, e.l / 2, b.high + j * b.floor, 0.14, e.l, 0.16, 0.26, cream)
        }
        // White ribbed crown around the whole top storey.
        k.on(e, e.l / 2, b.main - b.floor / 2 + 0.25, 0.12, e.l + 0.3, b.floor + 0.6, 0.3, cream)
        for (let u = 0.2; u < e.l; u += 0.55) k.on(e, u, b.main - b.floor / 2 + 0.25, 0.3, 0.09, b.floor + 0.6, 0.1, 0xfffaf0, 'frl')
        k.on(e, e.l / 2, b.main - b.floor - 0.05, 0.22, e.l + 0.4, 0.14, 0.5, 0xd9cfbd)
      }
    }
    const s = place(site), f = k.facing([id], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf(site), wide: 5, canopy: cream, frame: 0x4b4d4f, sign: { fg: '#5a2130', bg: '#f0e8d8' } })
  }
  return k.build(root)
}
// Round halls beside the towers. The survey puts their crowns about 6.6 m above the ground,
// not at the seven storeys that the outline inherits from the towers.
function dome(k, ring) {
  const x = ring.reduce((s, p) => s + p[0], 0) / ring.length, z = ring.reduce((s, p) => s + p[1], 0) / ring.length
  const r = ring.reduce((s, p) => s + Math.hypot(p[0] - x, p[1] - z), 0) / ring.length, y = Math.max(...ring.map((p) => elevation(...p)))
  k.lathe(x, z, [[r - 0.15, y - 0.5], [r - 0.15, y + 0.35]], 0xb98563, 40)
  k.lathe(x, z, [[r - 0.2, y + 0.35], [r - 0.2, y + 2.15]], 0xffffff, 40, 0, 'glass')
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20, X = x + Math.sin(a) * (r - 0.1), Z = z + Math.cos(a) * (r - 0.1)
    if (i % 5) k.box(X, y + 1.1, Z, 0.07, 2.2, 0.16, 0xe9e2d4, a); else k.box(X, y + 1.1, Z, 1.5, 2.2, 0.2, 0xc58c68, a)
  }
  k.lathe(x, z, [[r - 0.2, y + 2.15], [r + 0.45, y + 2.2], [r + 0.45, y + 2.6], [r * 0.82, y + 3.15], [r * 0.6, y + 3.62], [r * 0.34, y + 3.98], [r * 0.1, y + 4.1], [0, y + 4.1]], [0xd9d2c4, 0xf6f2ea, 0xf1ede4, 0xf1ede4, 0xf1ede4, 0xf1ede4, 0xe6e1d6], 40)
  k.post(x, z, y + 4, y + 4.35, 0.5, 0xbfc2c0, 10)
}
function sanPablo(root, m) {
  const k = new Kit('San Pablo', m), block = 0xb0a393, red = 0x8a6455
  for (const row of find(71887)) k.raise(row, (e) => e.ring ? { style: 'balcony', wall: block } : { style: 'punched', wall: block }, { roof: 0xb7aca2, rim: 0x9c7a6d })
  for (const row of find(30420472)) k.raise(row, () => ({ style: 'slots', wall: block }), { roof: 0xd7cfc4, rim: red })
  // Split-face corner piers in the darker block.
  for (const e of k.edges) if (!e.level && !e.ring && e.l > 8 && e.id === 71887) for (const u of [0.45, e.l - 0.45]) k.on(e, u, (e.base + e.y1) / 2, 0.1, 0.9, e.y1 - e.base, 0.22, red)
  const s = place('PABLO'), f = k.facing([71887], s.x, s.y)
  if (f) {
    const [e, u] = f, y = e.base
    // Red block portal rising the full height, with a rust steel trellis over the door.
    for (const v of [-1.7, 1.7]) k.on(e, u + v, y + 2.9, 0.35, 0.8, 5.8, 0.7, red)
    for (const h of [3, 4.9]) k.on(e, u, y + h, 0.3, 3.4, 0.5, 0.6, red)
    k.entrance(e, u, { name: nameOf('PABLO'), wide: 2.7, canopy: 0x97523d, deep: 1.7, sign: { w: 2.5, h: 0.34, lift: -0.22, fg: '#5b3a2c', bg: '#d8c6ae' } })
    for (let i = -4; i <= 4; i++) k.on(e, u + i * 0.42, y + 2.4, 1, 0.08, 0.12, 2, 0x97523d)
  }
  const t = place('PABLO224'), g = k.facing([30420472], t.x, t.y)
  if (g) k.entrance(...g, { wide: 3, canopy: 0x97523d })
  return k.build(root)
}
function manzanita(root, m) {
  const k = new Kit('Manzanita Hall', m), row = find(256984986)[0], ring = row[1][0]
  const clay = 0xb98a72, sandy = 0xc4a78f, cast = 0xf0e6d4, high = Math.max(...ring.map((p) => elevation(...p))), low = Math.min(...ring.map((p) => elevation(...p)))
  // The long concave south face is a smooth sweep. The lidar steps along it are cell noise.
  const sweep = new T.CatmullRomCurve3([[1008.55, 906.35], [1017.66, 906.6], [1024.8, 907.7], [1030.9, 910.9], [1036.4, 915.6], [1041.7, 922.1]].map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal')
  const south = sweep.getSpacedPoints(20).map((p) => [p.x, p.z])
  const north = [[1049.3, 915.55], [1041.36, 906.48], [1040.43, 903.68], [1040.65, 901.2], [1042.22, 898.08], [1036.72, 894.13], [1033.58, 892.65], [1029.94, 891.4], [1028.33, 894.46], [1026.31, 896.44], [1008.32, 897.51]]
  const plan = [...south, ...north], top = 29.16, first = 2.4, rows = 14, h = (top - high - first) / rows
  const sides = k.sides([plan]), lattice = (e) => e.i < 20 || e.i === 21 || e.i === 30
  for (const e of sides) {
    e.id = row[0]; e.base = high; e.level = 0; e.floor = h; e.y0 = high; e.y1 = top
    k.wall(e, low - 0.4, high, 'flat', clay)
    if (!lattice(e)) { k.wall(e, high, top, 'blank', clay, { base: high, floor: h }); k.on(e, e.l / 2, top + 0.45, -0.1, e.l, 0.9, 0.3, clay, 'fbtrl'); continue }
    k.wall(e, high, high + first, 'shop', sandy, { base: high, floor: first })
    k.wall(e, high + first, top, 'trellis', cast, { base: high + first, floor: h })
    // Cast concrete trellis standing clear of the glass, in register with the wall sheet.
    const w = e.l / e.bays, visible = e.i >= 20 || true
    if (visible) for (let r = 0; r < rows; r++) {
      const y = high + first + r * h
      for (let i = 0; i < 2 * e.bays; i++) { const rise = (i + r) % 2 === 0; k.bar(e, i * w / 2, rise ? y : y + h, (i + 1) * w / 2, rise ? y + h : y, 0.2, 0.17, 0.24, cast) }
      k.on(e, e.l / 2, y, 0.17, e.l, 0.13, 0.32, cast, 'ftu')
    }
    k.on(e, e.l / 2, top + 0.1, 0.12, e.l, 0.5, 0.4, cast, 'fbtu')
    // The lattice comes down to the ground as V struts.
    if (e.i >= 20) for (let i = 0; i < e.bays; i += 2) for (const s of [-1, 1]) k.bar(e, (i + 1) * w, high, (i + 1 + s) * w, high + first, 0.45, 0.2, 0.26, cast, 'frltu')
  }
  k.cap([plan], top, 0xf0eee8)
  for (const [y, scale, x, z] of [[30.91, 1, 1030.5, 901], [32.25, 0.62, 1031, 901.6]]) k.box(x, (top + y) / 2, z, 13 * scale, y - top, 6.5 * scale, 0xd5cfc4, -0.42)
  // One-storey podium: scalloped precast wall, lobby on the west walk, dining room under a low dome.
  const base = [...ring.slice(1, 27), ...south.slice(1).reverse()], roof = 5.3
  for (const e of k.sides([base])) {
    if (e.i >= 26) continue
    e.id = row[0]; e.base = high; e.level = 0; e.floor = 2.3; e.y0 = high; e.y1 = roof
    k.wall(e, low - 0.4, high, 'flat', sandy, { shade: 0.8 })
    k.wall(e, high, roof, e.i === 0 ? 'shop' : 'blank', sandy, { base: high, floor: 2.5 })
    if (e.i > 1 && e.i < 20) { for (const u of [0, e.l]) k.on(e, u, (high + roof) / 2, 0.1, 0.3, roof - high, 0.32, cast); if (e.l > 1.2) k.pane(e, e.l / 2, high + 1.35, 0.04, e.l * 0.62, 1.7, e.i % 2 ? 'lobby' : 'glass') }
    k.on(e, e.l / 2, roof + 0.15, 0.06, e.l + 0.1, 0.5, 0.35, cast, 'fbt')
    k.edges.push(e)
  }
  k.cap([base], roof, 0xd9cdb9)
  k.lathe(1028.8, 919, [[6.3, roof], [6.3, roof + 0.55], [5, roof + 1], [3, roof + 1.38], [0, roof + 1.5]], [cast, 0xf6f2ea, 0xf6f2ea, 0xf6f2ea], 36)
  const s = place('MANZH'), f = k.facing([row[0]], s.x, s.y)
  if (f) k.entrance(...f, { name: nameOf('MANZH'), wide: 5.6, high: 2.4, canopy: cast, deep: 1.8, sign: { fg: '#6b3324', bg: '#f0e6d4' } })
  const west = k.edges.find((e) => e.i === 1 && e.y1 === roof)
  if (west) k.entrance(west, west.l * 0.45, { name: 'DINING', wide: 5, high: 2.3, canopy: clay, deep: 1.5, sign: { w: 2.8, h: 0.42 } })
  // Rust shade slats west of the lobby and a yellow canopy on the north side.
  k.canopy(1000, 907.5, 1014, 909.4, 2.75, 0xb8602f, { slats: 0.6, gap: 4.6 }); k.canopy(1000, 911.6, 1014, 913.6, 2.75, 0xb8602f, { slats: 0.6, gap: 4.6 })
  k.canopy(1010.5, 891.6, 1021, 896.2, 2.9, 0xe0b049, { slats: 0.7, gap: 5 })
  k.patio(1002, 914.5, 1015, 924, [0xc96a35, 0xe0b049], { step: 2.7, max: 9 })
  return k.build(root)
}
export const north = [tooker, paloVerde, sanPablo, manzanita]
