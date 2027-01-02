// Apartments and older halls: Vista del Sol, the Villas, Adelphi, Sonora, McClintock, Best,
// Irish and Hayden halls, plus the dining patio of the Memorial Union.
import { elevation } from '../../geo/navigation.js'
import { Kit, find, nameOf, place, clear } from './halls-kit.js'
import { Campus, M } from './campus/kit.js'
import { volume } from './campus/south.js'
const vistas = [256986549, 256986550, 256986551, 256986552, 256986553, 256986555, 256992832, 256992834, 256992835, 256992836], centre = 256986557, villas = 712701946
const one = [257007821, 257007822, 257007823, 257007824, 257007826, 257007828], two = [257007829, 257007831, 257007832]
export const owns = [...vistas, centre, villas, ...one, ...two]
const best = [900000001, 900000002, 900000003, 900000004], irish = [900000005, 900000006, 900000007], hayden = [8, 9, 10, 11, 12, 13, 14, 15].map((i) => 900000000 + i)
// Plain blocks keep the shared wall sheets. Only Hayden Hall and Sonora are known from photos.
export const looks = [
  [new Set(hayden), 'ribbon', 0xb98a63], 
  [new Set([30408176, 958965010]), 'stucco', 0xe4dfd4, 0xb3a392],
]
const steel = 0x55585b

function vista(root, m) {
  const k = new Campus('Vista del Sol', m), white = 0xeae6de, taupe = 0xb9ac98, olive = 0x96965e, rust = 0xa94f36, slate = 0x8a857e
  // Street photo, June 2024: volumes that stand forward are white render on a taupe ground floor, the
  // set-back parts between them are rust or olive.
  const back = new Map(), front = new Set()
  for (const id of vistas) for (const row of find(id)) {
    const R = row[1][0], n = R.length, turn = (i) => { const [a, b, c] = [R[(i + n - 1) % n], R[i % n], R[(i + 1) % n]]; return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) }
    const sum = R.reduce((t, p, i) => t + p[0] * R[(i + 1) % n][1] - p[1] * R[(i + 1) % n][0], 0)
    for (let i = 0; i < n; i++) { const p = turn(i) * sum > 0, q = turn(i + 1) * sum > 0; if (p && q) front.add(id + ':' + i); else if (!p && !q) { const hue = (i * 7 + id) % 10 < 3 && id === 256986549 ? olive : rust; for (const j of [i, i + 1, i + n - 1]) back.set(id + ':' + (j % n), hue) } }
  }
  // Street photo April 2013, McAllister Avenue: south of the first blocks everything set back or raised
  // is rust red with small windows, and the pale volumes carry one tall group of paired windows.
  const south = (id) => vistas.includes(id) && ![256986549, 256986550, 256986553].includes(id)
  // A raised part that carries straight on up from a pale volume stays pale.
  const flush = (id, e) => find(id).some(([, [R]]) => R.some((a, i) => {
    const b = R[(i + 1) % R.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], d = [e.mid[0] - a[0], e.mid[1] - a[1]], u = d[0] * t[0] + d[1] * t[1]
    return l > 2.6 && !back.has(id + ':' + i) && Math.abs(t[0] * e.t[0] + t[1] * e.t[1]) > 0.97 && u > -0.5 && u < l + 0.5 && Math.abs(d[0] * t[1] - d[1] * t[0]) < 1.1
  }))
  const balconied = (e) => !e.level && !e.ring && e.id !== 256986553 && front.has(e.id + ':' + e.i) && e.l > 6 && e.l < 9.5 && !(e.id === 256986550 && e.n[0] > 0.9)
  // Projecting volumes take one colour each, chosen by position so that a volume stays whole.
  // No coping where the wall carries straight on into the taller part above it.
  const volume = (id) => (e, level) => { const z = look(id)(e, level); if (id === 256986550 && !level && e.mid[0] > 1061.9) z.at(-1).bare = true; return z }
  const look = (id) => (e, level) => {
    const c = [e.mid[0] - e.n[0] * 1.6, e.mid[1] - e.n[1] * 1.6], q = Math.abs(Math.round(c[0] / 7) * 7 + Math.round(c[1] / 7) * 13 + (id % 5)) % 10
    const tall = id === 256986553 || id === 256986550
    const flat = id === villas // the Villas are only white panels and olive bays
    const key = id + ':' + e.i, low = !tall || (id === 256986550 && e.mid[0] < 1061.9)
    const hex = flat ? (q < 4 && e.l < 16 ? olive : 0xe9e2d6) : level ? (south(id) && !flush(id, e) ? rust : white) : low && back.has(key) && !front.has(key) ? back.get(key) : !low && back.has(key) ? taupe : white
    e.id = id
    if (!flat && (balconied({ ...e, level, id }) || (key === '256986553:5' || key === '256986553:13') && !level)) return [{ type: 'none' }]
    // Published photos: smooth render in cream and tan volumes, slate inner bays, paired windows in
    // shallow recesses, and a glazed ground floor under a wide white canopy on the two tall blocks.
    const rooms = { type: 'open', mat: 'stucco', hex: !low && e.l < 5 ? slate : hex, bay: 3.9, storey: 3.2, margin: 0.8, win: { w: 1.9, h: 1.6, sill: 0.85, in: 0.2, cols: 2, frame: 0x4d4a47, reveal: 0xd9cbb2 } }
    if (hex === rust && south(id)) return [{ ...rooms, bare: true, bay: 3, margin: 0.4, win: { w: 1.25, h: 1.2, sill: 1, in: 0.12, cols: 2, frame: 0xd8d2c4, reveal: 0x8a3f2b } }]
    if (tall && e.n[1] < -0.9 && e.mid[1] < 1466 && (id === 256986553 || e.mid[0] > 1062)) {
      // Apache Boulevard ends: towerFront() draws the wide one, the stepped corners are plain render.
      if (e.l > 10) return level ? [{ type: 'none' }] : [{ h: 4.6, type: 'none' }, { type: 'none' }]
      const corner = { mat: 'stucco', hex: id === 256986550 ? 0x8b8780 : 0xd2bf97 }
      return level ? [corner] : [{ h: 4.6, type: 'curtain', col: 1.6, lines: [0.35, 0.7], frame: 0x3d3b3a }, corner]
    }
    if (id === 256986553 && e.n[1] > 0.9 && e.l > 10 && e.mid[1] > 1497) return level ? [{ type: 'none' }] : [{ h: 4.6, type: 'curtain', col: 1.6, lines: [0.7], frame: 0x4d4a47, bands: { at: 'top', h: 0.45, out: 1.2, hex: 0xf4efe4 } }, { type: 'none' }]
    if (e.l < 2.6) return [{ mat: 'stucco', hex }]
    if (level) return [rooms]
    if (flat) return [{ ...rooms, bay: hex === olive ? 3.2 : 5.5, win: { ...rooms.win, w: hex === olive ? 1.9 : 1, h: hex === olive ? 2 : 1.6, in: hex === olive ? 0.45 : 0.15, cols: hex === olive ? 2 : 1 }, bands: { h: 0.04, out: 0.012, hex: hex === olive ? 0x7d7d49 : 0xb9b0a2, first: 1 } }]
    return !low && !flat ? [{ h: 4.6, type: 'curtain', col: 1.6, lines: [0.7], frame: 0x4d4a47, bands: { at: 'top', h: 0.45, out: 1.9, hex: 0xf4efe4 } }, rooms] : [{ ...rooms, h: 3.6, hex: hex === white ? taupe : hex, bands: { h: 0.04, out: 0.012, hex: 0xb7a78e, first: 1 } }, { ...rooms, bands: { h: 0.04, out: 0.012, hex: 0xcbc4b8 } }]
  }
  for (const id of [...vistas, villas]) for (const row of find(id)) k.tower(row, volume(id), { roof: 0xeeebe4, storey: 3.2, parapet: { h: 0.6, w: 0.3, out: 0.06, hex: 0xf4efe4 } })
  for (const e of [...k.edges]) {
    if (e.level || e.ring) continue
    if (balconied(e)) { (south(e.id) ? pairs : balconies)(k, e, white, taupe); continue }
    if (e.id === 256986553 && (e.i === 5 || e.i === 13)) { wingEnd(k, e, white); continue }
    if (vistas.includes(e.id)) continue
    // Balconies with bar railings on the medium-width fronts.
    if (e.l > 3 && e.l < 9 && (e.i * 7 + (e.id % 11)) % 3 === 0) for (let j = 1; e.base + j * e.floor < e.y1 - 1; j++) {
      const y = e.base + j * e.floor, w = Math.min(3, e.l - 0.5)
      k.on(e, e.l / 2, y, 0.4, w, 0.12, 0.8, 0xcfc8bb)
      k.on(e, e.l / 2, y + 0.72, 0.77, w, 0.05, 0.05, steel, 'fbtu')
      for (let u = -w / 2; u <= w / 2 + 0.01; u += 0.25) k.on(e, e.l / 2 + u, y + 0.38, 0.77, 0.03, 0.66, 0.03, steel, 'fb')
      k.pane(e, e.l / 2, y + 0.82, 0.03, w * 0.6, 1.45, 'glass')
    }
  }
  // The two tall blocks face the palm walk with tall plain fins from the canopy to a thin overhanging roof.
  const tops = { 256986553: 15.69, 256986550: 15.63 }
  for (const e of [...k.edges]) if (tops[e.id] && !e.level) {
    const y0 = e.base + 4.6 * M, y1 = tops[e.id]
    if (e.l > 25) {
      const n = Math.round(e.l / 3.9)
      for (let i = 0; i <= n; i++) k.on(e, Math.min(e.l - 0.35, Math.max(0.35, i * e.l / n)), (y0 + y1) / 2, 0.42, 0.62, y1 - y0, 0.84, 0xf0e6d4, 'frl')
      k.on(e, e.l / 2, y1 + 0.1, 0.7, e.l + 1.2, 0.2, 1.4, 0xe6dccb, 'frltu')
    } else if (e.id === 256986553 && e.n[1] > 0.9 && e.l > 10 && e.mid[1] > 1497) towerBack(k, e, y0, y1)
    else if (e.n[1] < -0.9 && e.l > 10 && e.mid[1] < 1466) towerFront(k, e, y0, y1, e.id === 256986550)
  }
  // Red kiosk roofs at the mouth of the walk.
  for (const x of [1081.2, 1087.2]) {
    const z = 1466.4, y = elevation(x, z)
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.post(x + a * 0.8, z + b * 0.8, y, y + 1.7, 0.05, steel, 6)
    k.lathe(x, z, [[1.5, y + 1.62], [1.5, y + 1.7], [0.25, y + 2.3], [0, y + 2.42]], 0x9c4a38, 8, Math.PI / 8)
  }
  // Cream shades with orange lining over the cafe tables between them.
  k.patio(1079.6, 1468, 1081, 1494, 0xe8b27c, { step: 5.2, max: 5 }); k.patio(1087.4, 1470, 1088.8, 1494, 0xe8b27c, { step: 5.2, max: 5 })
  centreHall(k)
  for (const [id, site] of [[256986549, 'VDSI'], [256986550, 'VDSJ'], [256986551, 'VDSG'], [256986552, 'VDSH'], [256986553, 'VDSK'], [256986555, 'VDSF'], [256992832, 'VDSE'], [256992834, 'VDSB'], [256992835, 'VDSD'], [256992836, 'VDSC'], [centre, 'VDSCC'], [villas, 'VVDS']]) {
    const s = place(site), f = s && k.facing([id], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf(site), wide: 3.4, frame: steel, canopy: rust, deep: 1.2 })
  }
  goldDome(k)
  // Square orange shades around the pool terrace.
  for (const z of [1544, 1547.4, 1550.8, 1565.5, 1568.9]) for (const x of [1058.4, 1062, 1065.6]) if (clear(x, z, 0.4)) {
    const y = elevation(x, z)
    k.post(x, z, y, y + 2.1, 0.05, steel, 5); k.lathe(x, z, [[1.55, y + 2.02], [1.55, y + 2.1], [0, y + 2.5]], 0xd07a35, 4, Math.PI / 4)
  }
  return k.build(root)
}
// Pale volume with a darker foot and one tall group of paired windows.
function pairs(k, e, white, taupe) {
  const H = e.y1 - e.y0, L = e.l, a = L * 0.26, b = L * 0.76, m = (a + b) / 2, at = (f) => e.y0 + H * f
  // These apartment wings have four storeys. Keep the paired bays on
  // the same floor lines as the small windows in the adjoining rust returns.
  const northWing = [256992834, 256992836, 256986555, 256986552].includes(e.id), floors = Math.max(1, Math.round(H / e.floor))
  const rows = northWing ? Array.from({ length: floors }, (_, j) => [(j + 0.23) / floors, (j + 0.8) / floors]) : [[0.08, 0.25], [0.39, 0.555], [0.67, 0.82]]
  const split = at(northWing ? 1 / floors : 0.41), top = at(northWing ? rows.at(-1)[1] + 0.015 : 0.83), d = 0.16, dark = 0x4f4d45
  const wall = (u, v, y0, y1) => { if (y0 < split) k.face(e, u, v, y0, Math.min(split, y1), 'stucco', taupe); if (y1 > split) k.face(e, u, v, Math.max(split, y0), y1, 'stucco', white) }
  wall(0, a, e.y0, e.y1); wall(b, L, e.y0, e.y1); wall(a, b, top, e.y1); wall(a, b, e.y0, at(0.05))
  k.face(e, a, b, at(0.05), top, 'paint', 0x74705f, -d)
  for (const u of [a, b]) k.on(e, u, (at(0.05) + top) / 2, -d / 2, 0.02, top - at(0.05), d, white, 'lr')
  k.on(e, m, at(0.05), -d / 2, b - a, 0.02, d, taupe, 't'); k.on(e, m, top, -d / 2, b - a, 0.02, d, white, 'b')
  for (const [lo, hi] of rows) for (const [u, v] of [[a + 0.12, m - 0.12], [m + 0.12, b - 0.12]]) k.hole(e, u, v, at(lo), at(hi), -d + 0.02, { in: 0.02, cols: 3, frame: dark, tint: 0x8d979c })
  k.on(e, m, (at(0.05) + top) / 2, -0.02, 0.13, top - at(0.05), 0.2, 0xb9ac98, 'frl')
  for (const f of northWing ? rows.slice(0, -1).map(([, hi], j) => (hi + (j + 1.23) / floors) / 2) : [0.262, 0.567]) k.on(e, (a + b) / 2 - L * 0.03, at(f), 0.1, (b - a) * 1.25, 0.04, 0.22, 0xc9a86a)
  for (const u of [L * 0.07, L * 0.93]) k.on(e, u, split - 0.12, 0.09, 0.22, 0.14, 0.18, 0x3a3835)
}
// White volume with one column of deep balconies behind yellow rails, on a taupe ground floor.
function balconies(k, e, white, taupe) {
  const n = Math.max(2, Math.round((e.y1 - e.y0 - 0.5) / (3.6 * M))), h = (e.y1 - e.y0 - 0.5) / n, a = e.l * 0.38, b = e.l * 0.82, split = e.y0 + h * 1.35, dark = 0x4a4643, d = 0.85
  const wall = (u, v, y0, y1) => { if (y0 < split) k.face(e, u, v, y0, Math.min(split, y1), 'stucco', taupe); if (y1 > split) k.face(e, u, v, Math.max(split, y0), y1, 'stucco', white) }
  wall(0, a, e.y0, e.y1); wall(b, e.l, e.y0, e.y1); wall(a, b, e.y1 - 0.5 - h * 0.12, e.y1)
  for (let j = 0; j < n; j++) {
    const y = e.y0 + j * h
    if (!j) { wall(a, b, y, y + 0.35); wall(a, b, y + h * 0.75, y + h); k.hole(e, a, b, y + 0.35, y + h * 0.75, 0, { in: 0.12, cols: 3, frame: dark, reveal: taupe }); continue }
    const top = y + h * 0.88
    k.face(e, a, b, y, top, 'stucco', 0xa79c8c, -d); k.glazed(e, a + 0.3, b - 0.5, y + 0.1, top - 0.25, -d + 0.02, 0xffffff)
    for (const [u, f] of [[a, 'r'], [b, 'l']]) k.on(e, u, (y + top) / 2, -d / 2, 0.02, top - y, d, white, 'lr')
    k.on(e, (a + b) / 2, y - h * 0.06, -d / 2, b - a, h * 0.12, d, white, 'ftu')
    k.on(e, (a + b) / 2, y + 0.68, 0.04, b - a + 0.5, 0.05, 0.05, 0xd9a93a, 'fbtu')
    for (let u = a + 0.06; u < b; u += 0.17) k.on(e, u, y + 0.34, 0.02, 0.025, 0.66, 0.025, dark, 'fb')
  }
}
// East end of a tall wing: a plain white slab from the ground to above the roof, one column of small windows.
function wingEnd(k, e, white) {
  const y0 = e.y0, y1 = 16.4, floors = 7, h = (15.69 - y0) / floors, c = e.l * 0.42, r = 0.42
  k.face(e, 0, c - r, y0, y1, 'stucco', white); k.face(e, c + r, e.l, y0, y1, 'stucco', white); k.face(e, c - r, c + r, 15.69, y1, 'stucco', white)
  for (let j = 0; j < floors; j++) {
    const y = y0 + j * h, lo = y + h * 0.36, hi = y + h * 0.76
    k.face(e, c - r, c + r, y, lo, 'stucco', white); k.face(e, c - r, c + r, hi, y + h, 'stucco', white)
    k.hole(e, c - r, c + r, lo, hi, 0, { in: 0.2, cols: 1, frame: 0x4a4643, reveal: 0xcfc9be })
  }
  k.on(e, e.l / 2, (15.3 + y1) / 2, -0.25, e.l, y1 - 15.3, 0.5, white, 'lrbt')
}
// End of a tall Vista block on Apache Boulevard, from a photo: plain render slabs split by a dark slot
// and a stack of recessed balconies, one column of small windows, and a glass ground floor under a
// deep canopy. The west block mirrors the east one.
function towerFront(k, e, y0, y1, west) {
  const L = e.l, at = (f) => (west ? 1 - f : f) * L, wall = west ? 0xe3e0da : 0xe9e4d8, floors = 6, h = (y1 - y0) / floors, dark = 0x4a4643
  const span = (a, b, f) => { const u = at(a), v = at(b); f(Math.min(u, v), Math.max(u, v)) }
  const slab = (a, b) => span(a, b, (u, v) => {
    k.face(e, u, v, y0, y1, 'stucco', wall, 0)
    for (let j = 1; j < floors; j++) k.on(e, (u + v) / 2, y0 + j * h, 0.004, v - u, 0.03, 0.02, 0xb3a994, 'f')
  })
  slab(0, 0.12); slab(0.28, 0.54)
  // Slot between the slabs, and the recessed balconies.
  const recess = (a, b, d, hex, fill) => span(a, b, (u, v) => {
    k.face(e, u, v, y0, y1, 'paint', hex, -d)
    for (const x of [u, v]) k.on(e, x, (y0 + y1) / 2, -d / 2, 0.02, y1 - y0, d, wall, 'lr')
    for (let j = 0; j < floors; j++) fill(u, v, y0 + j * h)
  })
  recess(0.54, 0.6, 0.5, 0x5d5751, (u, v, y) => k.glazed(e, u + 0.05, v - 0.05, y + 0.45, y + h - 0.5, -0.48, 0xffffff))
  recess(0.12, 0.28, 1.1, 0xb9ad98, (u, v, y) => {
    if (west) { // windows across the whole recess, grey panels between floors
      k.hole(e, u + 0.04, v - 0.04, y + h * 0.3, y + h * 0.84, -0.34, { in: 0.02, cols: 3, frame: dark })
      k.face(e, u, v, y, y + h * 0.3, 'paint', 0x8d8983, -0.33); k.face(e, u, v, y + h * 0.84, y + h, 'paint', 0x8d8983, -0.33)
      return
    }
    k.hole(e, u + 0.25, v - 0.25, y + 0.12, y + h - 0.55, -1.09, { in: 0, cols: 2, frame: dark })
    k.on(e, (u + v) / 2, y + 0.03, -0.45, v - u, 0.14, 1.3, 0xe9e2d3)
    k.on(e, (u + v) / 2, y + 0.74, 0.16, v - u, 0.05, 0.05, dark, 'fbtu')
    for (let x = u + 0.08; x < v; x += 0.2) k.on(e, x, y + 0.42, 0.16, 0.03, 0.62, 0.03, dark, 'fb')
  })
  // Slab with one window to a floor.
  span(0.6, 1, (u, v) => {
    const c = at(0.84), r = 0.45
    k.face(e, u, c - r, y0, y1, 'stucco', wall); k.face(e, c + r, v, y0, y1, 'stucco', wall)
    for (let j = 0; j < floors; j++) {
      const y = y0 + j * h, a = y + h * 0.36, b = y + h * 0.78
      k.face(e, c - r, c + r, y, a, 'stucco', wall); k.face(e, c - r, c + r, b, y + h, 'stucco', wall)
      k.hole(e, c - r, c + r, a, b, 0, { in: 0.2, cols: 2, frame: dark, reveal: 0xd9cbb2 })
    }
  })
  k.on(e, L / 2, y1 + 0.12, 0.3, L + 1, 0.16, 1.9, 0xe8e0d0)
  // Shop front: tall glass, a metal portal with a yellow blade, white end wall, brown canopy.
  k.zone(e, e.base, y0, { type: 'curtain', col: 1.6, lines: [0.35, 0.7], frame: 0x3d3b3a, storey: 4.6 })
  k.on(e, L / 2, y0 - 0.1, 1.1, L + 2.2, 0.3, 2.6, 0xd8d0c4, 'frlt'); k.on(e, L / 2, y0 - 0.26, 1.1, L + 2.1, 0.04, 2.5, 0x6b5346, 'u')
  k.on(e, at(0), (e.base + y0) / 2 - 0.2, 1.1, 0.25, y0 - e.base + 0.2, 2.4, 0xeeebe4)
  const base = e.base - 0.3, p = at(0.5), q = west ? 1 : -1
  k.on(e, p, base + 1.2, 0.5, 1.5, 2.4, 0.9, 0x9a9693); k.on(e, p, base + 1.05, 0.96, 1.1, 2.1, 0.03, 0x8a5636, 'f')
  k.on(e, p + q * 1, base + 0.95, 0.7, 0.4, 1.9, 0.9, 0xe0a526)
  if (west) {
    const side = k.edges.find((o) => o.id === e.id && !o.level && o.n[1] < -0.9 && o.l < 4 && o.mid[0] > 1074)
    if (side) k.signDown(side, side.l / 2, y1 - 3.4, 0.02, 6, 0.75, nameOf('VDSCC').replace(/ (community )?cent(er|re)/i, '').toUpperCase(), '#f2eee6', '#6d6862')
  }
}
// South end of the east tower, from the photo taken across the dome lawn: cream slabs standing forward of
// tan and slate bays, with a taller blank slab at the east corner.
function towerBack(k, e, y0, y1) {
  const L = e.l, floors = 5, h = (y1 - y0) / floors, cream = 0xefe6d3, tan = 0xa99c86, slate = 0x6d6c6c, frame = 0x4d4a47
  // [from, to, forward, colour, window width]
  for (const [a, b, d, hex, w] of [[0, 0.18, 0.45, cream, 0.8], [0.18, 0.25, 0, tan, 0.7], [0.25, 0.46, 0.45, cream, 0], [0.46, 0.61, 0, tan, 1.75], [0.61, 0.72, 0.45, cream, 0], [0.72, 0.86, 0, slate, 0.85], [0.86, 0.93, 0, slate, 0]]) {
    const u = a * L, v = b * L, c = (u + v) / 2, r = w / 2
    if (d) for (const x of [u, v]) k.on(e, x, (y0 + y1) / 2, d / 2, 0.02, y1 - y0, d, hex, 'lr')
    for (let j = 0; j < floors; j++) {
      const y = y0 + j * h, lo = y + h * 0.3, hi = y + h * 0.78
      if (!w) k.face(e, u, v, y, y + h, 'stucco', hex, d)
      else {
        k.face(e, u, c - r, y, y + h, 'stucco', hex, d); k.face(e, c + r, v, y, y + h, 'stucco', hex, d)
        k.face(e, c - r, c + r, y, lo, 'stucco', hex, d); k.face(e, c - r, c + r, hi, y + h, 'stucco', hex, d)
        k.hole(e, c - r, c + r, lo, hi, d, { in: 0.18, cols: w > 1 ? 3 : 2, frame, reveal: hex })
      }
      if (j && d) k.face(e, u, v, y - 0.015, y + 0.015, 'paint', 0xc9bda6, d + 0.006)
    }
  }
  k.on(e, L * 0.36, y1 + 0.1, 0.5, L * 0.74, 0.2, 1.5, 0xf4efe4, 'frltu')
  k.on(e, L * 0.965, (y0 + y1) / 2 + 0.9, 0.3, L * 0.07, y1 - y0 + 1.8, 0.6, cream, 'frltu')
}
// Community centre, from photos and the 2025 aerial: a rust wall with a round north-east corner stands
// well inside a broad flat roof on tall white columns. A yellow box hangs at each end of the rust wall,
// a tall glass entry faces the palms, and a low green wing runs east.
function centreHall(k) {
  const row = find(centre)[0]
  if (!row) return
  const rust = 0xcb7752, yellow = 0xe3b21c, green = 0x86a085, white = 0xf3f0e8, dark = 0x3b3736
  // The wide roof is at 12.49 m above datum. The map height included the plant screen.
  const x0 = 1074.95, x1 = 1095.05, z0 = 1543.9, z1 = 1571.95, g = Math.min(...[[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map((p) => elevation(...p))), ceil = 12.49 - (g + .47) / M, E = 1092.7, N = 1546.6, r = 3.2
  // Round corner between the north and east walls, clockwise from the west.
  const bend = Array.from({ length: 9 }, (_, i) => [E - r + r * Math.sin((i * Math.PI) / 16), N + r - r * Math.cos((i * Math.PI) / 16)])
  const ring = [[1077.2, 1569.6], [1077.2, N], ...bend, [E, 1569.6]]
  const long = (e) => e.l > 6, side = (e) => (e.n[0] > 0.9 ? 'E' : e.n[0] < -0.9 ? 'W' : e.n[1] > 0.9 ? 'S' : 'N')
  const edges = volume(k, centre, ring, g, 0, ceil, (e) => {
    const band = { mat: 'stucco', hex: dark }, body = ceil - 0.8
    if (!long(e)) return [{ h: body, mat: 'stucco', hex: rust }, band]
    if (side(e) === 'W') return [{ h: 4, type: 'curtain', col: 1.7, lines: [0.7], frame: 0xd9d6cf }, { h: body - 4, type: 'open', mat: 'stucco', hex: rust, bay: 5, storey: body - 4, win: { w: 1.9, h: 1.7, sill: 1.6, in: 0.2, cols: 1, frame: dark, reveal: 0xa85c3e } }, band]
    return [{ h: 4, mat: 'stucco', hex: rust }, { h: body - 4, type: 'open', mat: 'stucco', hex: rust, bay: 5.6, storey: body - 4, win: { w: 1.9, h: 1.7, sill: 1.6, in: 0.2, cols: 1, frame: dark, reveal: 0xa85c3e } }, band]
  }, { sunk: true, roof: white })
  const at = (e, x, z) => (x - e.a[0]) * e.t[0] + (z - e.a[1]) * e.t[1]
  const east = edges.find((e) => long(e) && side(e) === 'E')
  if (east) {
    // Tall glass entry with white bars, and shop glass on both sides of it.
    const u = at(east, E, 1557.4), w = 5.4 * M, cols = 4
    k.face(east, u - 6, u + 6, g, g + 3.6 * M, 'paint', dark, 0.03)
    for (let i = 0; i < 9; i++) { const c = u - 5.8 + i * 1.29; k.glazed(east, c, c + 1.2, g + 0.1, g + 3.4 * M, 0.06, 0x9fb0b5, i, 0) }
    k.on(east, u, g + ceil * M / 2, 0.12, w + 0.3, ceil * M, 0.24, 0xe8e6e0, 'frltu')
    for (let i = 0; i < cols; i++) for (const [a, b] of [[0.05, 3.2], [3.4, 6.4], [6.6, ceil - 0.15]]) k.glazed(east, u - w / 2 + (i * w) / cols + 0.04, u - w / 2 + ((i + 1) * w) / cols - 0.04, g + a * M, g + b * M, 0.26, 0xb5cbd6, i, a > 3 ? 1 : 0)
    // White wings of the door canopy.
    for (const s of [-1, 1]) k.on(east, u + s * 2.5, g + 3.1 * M, 0.8, 1.9, 0.07, 1.3, 0xeceae4)
  }
  // Yellow boxes, upper storey only.
  for (const [a, b, c, d] of [[1079, 1544.7, 1087.6, 1547.4], [1091.6, 1564.3, 1094.6, 1569.2]]) {
    const lo = g + 4.2 * M, hi = g + (ceil - 0.8) * M
    k.box((a + c) / 2, (lo + hi) / 2, (b + d) / 2, c - a, hi - lo, d - b, yellow); k.box((a + c) / 2, hi + 0.2, (b + d) / 2, c - a - 0.1, 0.42, d - b - 0.1, dark)
  }
  // The roof: a thin white edge, a warm soffit, plant screen in the middle.
  const y = g + ceil * M
  k.box((x0 + x1) / 2, y + 0.26, (z0 + z1) / 2, x1 - x0, 0.42, z1 - z0, white); k.box((x0 + x1) / 2, y + 0.02, (z0 + z1) / 2, x1 - x0 - 0.3, 0.1, z1 - z0 - 0.3, 0xd6cdb8)
  k.box(1084.4, y + 0.85, 1558.2, 5.7, 0.8, 14.4, 0x8e8f8c)
  const post = (x, z) => { const f = elevation(x, z); k.post(x, z, f - 0.1, y, 0.24, 0xe9e7e1, 18); k.post(x, z, f - 0.1, f + 0.12, 0.3, 0xcfcac0, 18) }
  for (let z = z0 + 0.8; z < 1565; z += 3.45) post(x1 - 0.75, z)
  for (let x = x1 - 4.2; x > x0; x -= 3.45) post(x, z0 + 0.8)
  for (let z = z0 + 4.2; z < z1; z += 3.45) post(x0 + 0.75, z)
  for (let x = x0 + 4.2; x < x1 - 1; x += 3.45) post(x, z1 - 0.7)
  // Green wing: a deep corner porch with one white column at its street end, small deep windows.
  const G = 5.2, wx = 1107.45
  const w = { type: 'open', mat: 'stucco', hex: green, bay: 2.9, storey: G, win: { w: 0.9, h: 2, sill: 1, in: 0.35, cols: 1, frame: dark, reveal: 0x6b836b } }
  volume(k, centre, [[1095, 1571.95], [1095, 1565.5], [1103.6, 1565.5], [1103.6, 1568.6], [wx, 1568.6], [wx, 1571.95]], g, 0, 3.4, (e) => (e.i === 1 ? { ...w, storey: 3.4, win: { ...w.win, h: 1.7 } } : e.i === 2 || e.i === 3 ? { type: 'curtain', col: 1.5, frame: 0xd9d6cf } : { mat: 'stucco', hex: green }), { sunk: true, roof: 0xe6dfd0 })
  volume(k, centre, [[1095, 1571.95], [1095, 1565.5], [wx, 1565.5], [wx, 1571.95]], g, 3.4, G, () => ({ mat: 'stucco', hex: green }), { roof: 0xe6dfd0, soffit: 0x5d5a55, level: 1 })
  post2(k, wx - 0.35, 1565.9, g + 3.4 * M)
}
const post2 = (k, x, z, y) => k.post(x, z, elevation(x, z) - 0.1, y, 0.2, 0xefede7, 14)
// The old bank dome: a faceted gold shell, open at the sides. Size and crown are from the survey.
function goldDome(k) {
  const X = 1102.2, Z = 1514.1, R = 8.5, y = elevation(X, Z), N = 10, rings = [[1, 2.35], [0.88, 3.55], [0.68, 4.35], [0.42, 5], [0.14, 5.32]]
  const P = (j, i) => { const a = Math.PI + ((i + (j % 2) / 2) * Math.PI * 2) / N, [r, h] = rings[j]; return [X + R * r * Math.sin(a), y + h + (j || i % 2 === 0 ? 0 : 0.62), Z + R * r * Math.cos(a)] }
  // Every triangle becomes a shallow pyramid pressed outwards.
  const facet = (a, b, c, i) => {
    const o = [0, 1, 2].map((q) => (a[q] + b[q] + c[q]) / 3), l = Math.hypot(o[0] - X, o[1] - y + 4, o[2] - Z), d = [X, y - 4, Z], t = o.map((v, q) => v + ((v - d[q]) / l) * 0.34)
    ;[[a, b], [b, c], [c, a]].forEach(([p, q], s) => k.quad('paint', p, q, t, t, [0xb8965c, 0xa27f49, 0xcbab70][(s + i) % 3]))
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) {
    const a = P(j, i), b = P(j, i + 1), c = P(j + 1, i), d = P(j + 1, i + 1)
    if (j % 2) { facet(a, b, d, i); facet(a, d, c, i + 1) } else { facet(a, b, c, i); facet(b, d, c, i + 1) }
  }
  // The rim bows up between five pyramid legs of blue-green plate, over a straight tie beam on struts.
  const steelBlue = 0x3c5257, tube = (a, b, w, hex = steelBlue) => { const d = [0, 1, 2].map((q) => (b[q] - a[q]) / 2), l = Math.hypot(d[0], d[2]) || 1; k.brick([0, 1, 2].map((q) => (a[q] + b[q]) / 2), d, [0, w, 0], [(-d[2] / l) * w, 0, (d[0] / l) * w], hex) }
  for (let i = 0; i < N; i++) {
    const a = P(0, i), b = P(0, i + 1)
    tube(a, b, 0.09)
    if (i % 2) continue
    const c = P(0, i + 2), at = (t) => [0, 1, 2].map((q) => a[q] + (c[q] - a[q]) * t), low = (t) => { const v = at(t); return [v[0], y + 2.22, v[2]] }
    tube(low(0), low(1), 0.08)
    for (const t of [0.25, 0.5, 0.75]) { const v = low(t), u = t === 0.5 ? b : at(t); k.box((v[0] + u[0]) / 2, y + 2.22 + (t === 0.5 ? 0.38 : 0.2), (v[2] + u[2]) / 2, 0.07, t === 0.5 ? 0.76 : 0.4, 0.07, steelBlue) }
    const w = Math.atan2(a[0] - X, a[2] - Z), ox = Math.sin(w), oz = Math.cos(w)
    const V = (out, side, h) => [a[0] + ox * out + oz * side, y + h, a[2] + oz * out - ox * side]
    const foot = [V(1.05, -0.62, -0.15), V(1.05, 0.62, -0.15), V(-0.25, 0.62, -0.15), V(-0.25, -0.62, -0.15)], head = [V(0.2, -0.17, 2.3), V(0.2, 0.17, 2.3), V(-0.15, 0.17, 2.3), V(-0.15, -0.17, 2.3)]
    for (let q = 0; q < 4; q++) { const n = (q + 1) % 4; k.quad('paint', foot[q], foot[n], head[n], head[q], [0x3c5257, 0x33474c, 0x3c5257, 0x2c3e43][q]) }
    k.box(a[0], y + 2.36, a[2], 0.6, 0.14, 0.34, 0x8f9996, w)
  }
}
// Published photo: grey block towers with a glass lantern under a thin dark roof, upper rooms clad in dark
// ribbed metal with a long window band beside them, and tall tan slat fences at the ground.
function adelphi(root, m) {
  const k = new Campus('Adelphi Commons', m), block = 0xab9f92, pod = 0x4f555e, trim = 0x5a4744, slat = 0xb9a488, panel = 0x9a948c
  for (const id of [...one, ...two]) for (const row of find(id)) {
    const late = two.includes(id), hex = late ? 0xc6bcad : block
    const b = k.tower(row, () => [{ type: 'none' }], { tiers: [], roof: 0xdedbd4, parapet: { h: 0.2, w: 0.7, out: 0.4, hex: 0x3f444c } })
    for (const e of b.edges) {
      const lo = b.high, hi = b.main, mid = lo + Math.min(1.9, (hi - lo) * 0.47)
      if (e.l < 2.2) { k.zone(e, lo, hi, { mat: 'block', hex }); continue }
      const n = Math.max(1, Math.round(e.l / 9)), w = e.l / n
      for (let i = 0; i < n; i++) {
        const u = i * w, tower = Math.min(3, w * 0.36), clad = tower + (w - tower) * 0.36, S = { ...e, a: [e.a[0] + e.t[0] * u, e.a[1] + e.t[1] * u], l: w }, sub = (p, q) => ({ ...S, a: [S.a[0] + S.t[0] * p, S.a[1] + S.t[1] * p], l: q - p })
        // Block tower: bare below, a strip of glass under the roof.
        k.zone(sub(0, tower), lo, hi - 0.75, { mat: 'block', hex }); k.zone(sub(0, tower), hi - 0.75, hi, { type: 'curtain', col: 2.2, frame: trim, tint: 0xb5bfc0 })
        k.zone(sub(tower, w), lo, mid, { mat: 'block', hex })
        k.zone(sub(tower, clad), mid, hi, { mat: 'paint', hex: pod, fins: { every: 0.42, w: 0.07, out: 0.09, hex: 0x3e444c } })
        k.zone(sub(clad, w), mid, hi, { type: 'curtain', col: 1.5, lines: [0.42, 0.66], frame: 0xc9c6bf, tint: 0x8f9896 })
        k.on(S, (clad + w) / 2, mid + (hi - mid) * 0.2, 0.05, w - clad - 0.1, (hi - mid) * 0.36, 0.04, panel, 'f')
        k.on(S, (tower + w) / 2, mid, 0.18, w - tower, 0.16, 0.36, pod, 'frltu')
        // Slat fence in front of the ground-floor rooms, kept tight to the wall.
        if (w > 5) for (let v = tower + 0.5; v < w - 1.6; v += 0.24) k.on(S, v, lo + 0.62, 0.3, 0.14, 1.24, 0.05, slat, 'frlt')
      }
    }
  }
  for (const site of ['ADEAB', 'ADECD', 'ADEEFG', 'ADEHJK', 'ADELM', 'ADEN', 'ADEPQR', 'ADESTU', 'ADEV']) {
    const s = place(site), f = s && k.facing([...one, ...two], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf(site).replace(' Ii ', ' II '), wide: 3, frame: steel, canopy: pod, deep: 1.1 })
  }
  return k.build(root)
}
// Entrances only: walls of these halls come from blocks().
function older(root, m) {
  const k = new Kit('Older halls', m), add = (ids) => { for (const id of ids) for (const [, rings] of find(id)) k.edges.push(...k.sides(rings).map((e) => Object.assign(e, { id }))) }
  add([...best, ...irish, ...hayden, 30408176, 958965010, 28822637])
  const done = new Set(), door = (ids, site, o = {}) => {
    const s = place(site), f = s && k.facing(ids, s.x, s.y)
    if (f) k.entrance(...f, { name: done.has(nameOf(site)) ? '' : nameOf(site), wide: 4, frame: 0x4a4038, canopy: 0xcfc6b8, ...o }); done.add(nameOf(site))
  }
  door([900000001], 'MB'); door([900000002], 'MB53'); door([900000003], 'MB54')
  door([900000007], 'IRISH'); door([900000005], 'IRISH152'); door([900000006], 'IRISH153')
  door([900000010], 'HAYDN', { wide: 6 }); door([900000008], 'HHW'); door([900000009], 'HHE')
  door([958965010], 'SONX')
  door([30408176], 'X39', { name: nameOf('SCD'), wide: 5 })
  // Memorial Union: glazed dining front in the west recess, under the red umbrellas seen from the air.
  const mu = k.facing([28822637], 760, 1224)
  if (mu) k.entrance(...mu, { name: 'DINING', wide: 7, high: 2.3, frame: steel, canopy: 0x8a2f3a, deep: 1.6, sign: { w: 3, h: 0.44, fg: '#f6efe2', bg: '#6d2430' } })
  k.patio(757.5, 1220, 762, 1228.4, 0xa8323a, { step: 2.4, max: 8 })
  k.patio(756.4, 1277.4, 763.2, 1281, 0xa8323a, { step: 2.3, max: 6 }); k.patio(792.6, 1204, 803.6, 1207.4, 0xa8323a, { step: 2.7, max: 6 })
  return k.build(root)
}
export const homes = [vista, adelphi, older]
