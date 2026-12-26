// Hassayampa Academic Village and Barrett, the Honors College, along Apache Boulevard.
// Both are brick courts, but their real walls differ: Hassayampa has full-height window strips
// between plain panels and one strong colour per court; Barrett is a patchwork of block tones.
import { elevation } from '../../geo/navigation.js'
import { Kit, find, nameOf, place, clear } from './halls-kit.js'
import { sail } from './halls-north.js'
import { Campus, M } from './campus/kit.js'
import { volume } from './campus/south.js'
import { massing } from '../../geo/massing.js'
import { geo } from '../../geo/tempe.js'
import { gateway } from '../../geo/additions.js'
export const owns = [30407982, 30407994, 30407997, 30408001, 30408013, 12347002, 256986544, 256986545, 256986546, 256986547, 338921486, 338921487, 338921488, 4799951]

function hassayampa(root, m) {
  const k = new Campus('Hassayampa', m), sand = 0xd0cbc3, dark = 0xaaa39b, umber = 0xc3b6a6, steel = 0xc9cdcf, iron = 0x3a3b3e
  // Courtyard sides by outline index. Green, red, violet and yellow courts are all in the
  // architect's photos; which court has which colour is only certain for green and red.
  const courts = {
    30407994: [[0, 1, 2], 0x87985f], 30407982: [[0, 1, 7], 0xaab37a],
    30407997: [[0, 1, 7], 0xa8473d], 30408001: [[1, 2, 3], 0x5a5a80], 30408013: [[2], 0xbfa87c],
  }
  // Published photos: runs of tan and charcoal block, full-height window strips with silver panels
  // between floors, all standing on a charcoal ground storey. Strips sit off-beat from the ground floor.
  const silver = 0xd9dcdd, strip = { w: 1.15, h: 3.4, sill: 0.02, in: 0.16, frame: 0x55595c, bar: 0.05, reveal: 0x5d5650, panel: { h: 0.27, hex: silver } }
  const low = { h: 3.7, type: 'open', mat: 'block', hex: dark, bay: 4.6, storey: 3.7, margin: 0.8, win: { ...strip, w: 1.3, h: 3.4, sill: 0.1, panel: { h: 0.34, hex: silver } } }
  const high = { type: 'open', mat: 'block', hex: sand, bay: 3.7, storey: 3.4, margin: 0.9, win: strip, bands: { at: 'base', h: 0.12, out: 0.05, hex: silver } }
  for (const id of [30407982, 30407994, 30407997, 30408001, 30408013, 12347002]) for (const row of find(id)) {
    const c = courts[id], court = (e) => (id === 12347002 ? e.ring === 1 : c?.[0].includes(e.i) && !e.ring)
    const b = k.tower(row, (e, level) => {
      const hue = court(e) && !level ? c?.[1] ?? 0xbfa87c : sand
      if (e.l < 4) return [{ h: 3.7, mat: 'block', hex: dark }, { mat: 'block', hex: e.n[1] < -0.8 && hue === sand ? umber : hue }]
      if (level) return [{ ...high, hex: hue }]
      if (id === 30408013 && e.n[1] < -0.8) return [low, { ...high, hex: 0x9c8a78, win: { ...strip, tint: 0xa9c6ee } }]
      return [id === 12347002 ? { ...low, type: 'curtain', col: 1.6, lines: [0.7], frame: 0x4b4d50 } : low, { ...high, hex: hue }]
    }, { ...(id === 12347002 && { small: 0.05, tiers: massing[geo.buildings.indexOf(row)][1].filter((t) => t[0] !== 13.1) }), roof: 0xeceae4, storey: 3.4, plant: { mat: 'ribbed', hex: 0xe6e8e8 }, parapet: { h: 0.35, w: 0.35, out: 0.06, hex: 0xd6d8d8 } })
    for (const e of k.edges) if (e.id === id && e.l > 4 && !court(e)) {
      const { m: a, n, b: w } = k.bays(e, high), y = e.y0 + (e.level ? 0 : 3.7 * M)
      // Charcoal panels in runs of two or three bays, thin raised tan strips in the rest.
      for (let i = 0; i <= n; i++) {
        const u0 = i ? a + (i - 0.5) * w + 0.6 * M : 0, u1 = i < n ? a + (i + 0.5) * w - 0.6 * M : e.l, grey = Math.sin(i * 0.95 + e.a[0] * 0.13 + e.a[1] * 0.07) > (e.n[1] < -0.8 ? -0.75 : 0.35)
        if (id === 30408013 && e.n[1] < -0.8) k.face(e, u0, u1, y, e.y1, 'block', i % 3 ? 0x8d7c6c : 0x9c8a78, 0.03)
        else if (grey) k.face(e, u0, u1, y, e.y1, 'block', umber, 0.03)
        else if (u1 - u0 > 1) k.face(e, u0 + (u1 - u0) * 0.66, u1 - 0.04, y, e.y1, 'block', 0xe2ded7, 0.05)
      }
    }
  }
  // Mohave Hall's north side has an open lounge cut into its top floors, near the west end.
  const north = k.edges.find((e) => e.id === 30408013 && e.n[1] < -0.8 && e.l > 30)
  if (north) {
    const e = north, u0 = e.l * 0.77, u1 = u0 + 4.6, y1 = e.y1 - 0.5, y0 = y1 - 6.8 * M
    k.face(e, u0, u1, y0, y1, 'paint', 0x24222a, 0.05)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) k.glazed(e, u0 + 0.5 + i * 0.95, u0 + 1.38 + i * 0.95, y0 + 0.5 + j * 3.4 * M, y0 + 0.2 + (j + 1) * 3.4 * M - 0.3, 0.07, 0x8aa6cc, i, j)
    for (const y of [y0, y0 + 3.4 * M]) { k.on(e, (u0 + u1) / 2, y, 0.12, u1 - u0, 0.16, 0.2, 0x6a6470); for (const r of [0.35, 0.65]) k.on(e, (u0 + u1) / 2, y + r, 0.14, u1 - u0, 0.035, 0.035, 0xaeb1b8) }
    for (const u of [u0, u1]) k.on(e, u, (y0 + y1) / 2, 0.1, 0.14, y1 - y0, 0.2, 0x6a6470)
  }
  // Open steel galleries join the wings at each floor, high enough to walk under.
  const gallery = (x0, z0, x1, z1, y, floors) => {
    for (let j = 1; j <= floors; j++) {
      const at = y + j * 2.2
      k.box((x0 + x1) / 2, at, (z0 + z1) / 2, x1 - x0, 0.16, z1 - z0, 0xaeb1b0)
      for (const z of [z0, z1]) { k.box((x0 + x1) / 2, at + 0.72, z, x1 - x0, 0.05, 0.05, iron); for (let x = x0; x <= x1; x += 0.2) k.box(x, at + 0.4, z, 0.025, 0.62, 0.025, iron, 0, 'fb') }
    }
    k.box((x0 + x1) / 2, y + (floors + 1) * 2.2, (z0 + z1) / 2, x1 - x0, 0.18, z1 - z0 + 0.6, steel)
  }
  gallery(1048.2, 1423.3, 1053.2, 1425.6, 1.2, 3)
  gallery(1043, 1401.5, 1053, 1403.5, 1.2, 3)
  for (const [id, site] of [[30407994, 'ACACI'], [30407982, 'CHUPA'], [30407997, 'JOBA'], [30408001, 'ARHAL'], [30408013, 'MVHAL'], [12347002, 'MSHAL'], [12347002, 'VBHAL'], [12347002, 'ACHAL']]) {
    const s = place(site), f = k.facing([id], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf(site), wide: id === 12347002 ? 6 : 4.6, frame: iron, canopy: steel, sign: { fg: '#f2e9da', bg: '#6d3027' } })
  }
  // Village dining sits in the podium of the long north block and opens to the south walk.
  const s = place('VBHAL'), f = k.facing([12347002], s.x - 17, s.y)
  if (f) k.entrance(...f, { name: 'DINING', wide: 8, high: 2.3, deep: 2, frame: iron, canopy: 0x8b2f27, sign: { w: 3.4, h: 0.5, fg: '#f2e9da', bg: '#6d3027' } })
  k.patio(1101, 1360.6, 1123, 1362, [0xa8372e, 0xbfa87c], { step: 2.8, max: 9 })
  // Desert courts: long low concrete benches and planting beds.
  for (const [x, z, a] of [[1032, 1408, 1.57], [1032, 1418, 1.57], [1063, 1391, 1.57], [1064, 1415, 1.57], [1048, 1384, 0], [1155, 1341, 0], [1166, 1341, 0]]) if (clear(x, z, 0.9)) { k.bench(x, z, a, 0x5b4a40, 2.6); if (clear(x + 1.8, z, 0.8)) k.planter(x + 1.8, z, 2.6, 0.9, a, 0x8b8378) }
  return k.build(root)
}
function barrett(root, m) {
  const k = new Campus('Barrett', m), iron = 0x35363a, gold = 0xd8a640, HON = 4799951
  const tones = { 256986544: 0xb8aa9b, 256986545: 0xada094, 256986546: 0xbdafa0, 256986547: 0xb2a598, 338921486: 0xb6a89b, 338921487: 0xbaac9d, 338921488: 0xaea196, [HON]: 0xb9ab9c }
  const heights = new Map(Object.keys(tones).map((id) => [Number(id), find(Number(id))[0]?.[2] ?? 9]))
  const drum = (e) => e.id === HON && e.i >= 7 && e.i <= 16 && !e.level, curve = (e) => e.id === HON && e.i >= 17 && e.i <= 46 && !e.level
  // Published photos: warm grey block laid in shifting tones, windows that step sideways from floor to
  // floor beside a darker vertical strip, blank end towers with inlaid patches, tall ground-floor windows.
  const wall = 0xd6cdc2, mauve = 0x92847a, upper = 0xb0a195, light = 0xc2b5a6, stone = 0x9ba4b1
  const room = { w: 1.55, h: 1.75, sill: 0.85, in: 0.22, cols: 2, frame: 0xd9d4ca, bar: 0.07, reveal: 0x857465 }
  const rooms = { type: 'open', mat: 'block', hex: wall, bay: 3.6, storey: 3.25, shift: (i, j) => (j % 2 ? 0.13 : -0.13), win: room, }
  // Seen from Rural Road: three pale storeys, then brown ones; each storey has its own raised pier strips.
  const pale = (e) => Math.min(3, Math.max(1, Math.round((e.y1 - e.y0) / (3.25 * M)) - 3))
  // The middle of the long front is set back and striped, with a tall white-framed gateway.
  const striped = (e) => !e.level && e.n[0] > 0.9 && e.a[0] > 1234.9 && e.a[0] < 1235.2 && e.a[1] > 1359 && e.a[1] < 1379
  const brown = { ...rooms, hex: mauve, bay: 4.2, shift: undefined, win: { ...room, w: 1.9, h: 1.25, sill: 1.1, cols: 2 } }
  const tail = (e) => e.id === 338921486 && !e.level && e.l < 8.5 && e.l > 1 && e.a[1] > 1396
  const paired = (e) => e.id === 256986544 && !e.level && e.n[1] > 0.8 && e.l > 8.5 && Math.min(e.a[0], e.a[0] + e.t[0] * e.l) > 1119
  const low = { ...room, w: 1.9, h: 1.1, sill: 1.15, cols: 2 }, pairs = { ...rooms, bay: 8.2, shift: undefined, win: [{ ...low, at: -0.19 }, { ...low, at: 0.19 }] }
  // Thin pale courses, in pairs of different lengths, run between the windows.
  const stripes = (e, from) => { for (let y = from + 0.35, j = 0; y < e.y1 - 0.15; y += 0.62, j++) { const s = Math.abs(Math.sin(j * 2.7 + e.a[1])), a = e.l * (j % 3 ? s * 0.45 : 0), b = Math.min(e.l, a + e.l * (0.4 + 0.5 * Math.abs(Math.sin(j * 1.9 + 1)))); if (((y - e.base) / (3.25 * M)) % 1 < 0.3 || ((y - e.base) / (3.25 * M)) % 1 > 0.76) k.face(e, a, b, y, y + 0.13, 'block', 0xb39a80, 0.03) } }
  // Juniper Hall is drawn in two parts, with the gateway between them.
  const juniper = massing[geo.buildings.findIndex((b) => b[0] === 338921486)][1][0][0]
  const parts = (row) => {
    if (row[0] !== 338921486) return [row]
    const clip = (z, s) => row[1][0].flatMap((p, i, r) => { const q = r[(i + 1) % r.length], a = (p[1] - z) * s, b = (q[1] - z) * s, o = a >= 0 ? [p] : []; if (a * b < 0) o.push([p[0] + ((q[0] - p[0]) * a) / (a - b), z]); return o })
    return [[row[0], [clip(gateway.z0, -1)], ...row.slice(2)], [row[0], [clip(gateway.z1, 1).filter((p) => p[1] < 1403.85)], ...row.slice(2)]]
  }
  for (const id of Object.keys(tones).map(Number)) for (const row of find(id).flatMap(parts)) k.tower(row, (e, level) => {
    e.id = id; e.level = level
    if (drum(e)) return [{ mat: 'stucco', hex: 0xb0412f }]
    if (curve(e)) return [{ h: 3.6, type: 'curtain', col: 1.2, lines: [0.75], frame: iron }, { type: 'open', mat: 'block', hex: light, bay: 1.6, margin: 0, storey: 3.4, win: { w: 0.8, h: 2.4, sill: 0.5, in: 0.3, frame: iron, reveal: 0xa58e7b } }]
    if (striped(e)) return [e.l < 3 ? { mat: 'block', hex: mauve } : brown]
    if (tail(e)) return [{ h: 6.2, mat: 'block', hex: 0xb39c8a }, { mat: 'block', hex: wall }]
    if (e.l < 8.5) return [{ mat: 'block', hex: e.n[1] < -0.8 ? stone : wall }]
    // East half of the Apache front, November 2025: low windows in pairs, three pale storeys under two rosy striped ones.
    if (paired(e)) return [{ ...pairs, h: 9.75, hex: 0xdcd3c8 }, { ...pairs, hex: 0xc0ab9b }]
    if (e.n[1] > 0.8) return [{ ...rooms, hex: wall }]
    return [{ ...rooms, h: pale(row[0] ? { y0: 0, y1: row[2] } : e) * 3.25, hex: wall }, { ...rooms, hex: id === 338921486 ? mauve : upper }]
  }, { ...(id === 338921486 && { main: juniper }), roof: 0xe9e4dc, storey: 3.25, plant: { mat: 'block', hex: 0xd0bda6 }, parapet: { h: 0.4, w: 0.3, out: 0.03, hex: 0xb9aa98 } })
  for (const e of k.edges) {
    if (curve(e)) {
      // Refectory and commons: a loggia of thin white posts under a deep block screen.
      const y = e.base + 3.6 * M
      for (let u = 0.12; u < e.l; u += 0.42) k.on(e, u, (e.base + y) / 2, 0.3, 0.1, y - e.base, 0.22, 0xf0eade, 'frl')
      k.on(e, e.l / 2, y + 0.08, 0.26, e.l + 0.12, 0.26, 0.5, 0xe6d8c2, 'ftu')
      continue
    }
    if (drum(e)) { k.pane(e, e.l / 2, e.base + 2.6, 0.03, Math.min(0.34, e.l * 0.5), 3, e.i % 2 ? 'lobby' : 'glass'); continue }
    if (e.y1 - e.y0 < 3) continue
    const y = e.y0, south = e.n[1] > 0.8, low = south ? Math.max(1, Math.round((e.y1 - y) / (3.25 * M))) : pale({ y0: 0, y1: heights.get(e.id) }), rest = south ? 0 : Math.max(1, Math.round((e.y1 - y - low * 3.25 * M) / (3.25 * M))), top = rest && (e.y1 - y - low * 3.25 * M) / rest, rows = low + rest, at = (j) => (j <= low ? y + j * 3.25 * M : y + low * 3.25 * M + (j - low) * top)
    if (striped(e)) { stripes(e, e.y0); continue }
    if (paired(e)) { for (let y = e.y0 + 9.9 * M, j = 0; y < e.y1 - 0.15; y += 0.7, j++) k.face(e, e.l * (j % 3 ? 0.1 * (j % 4) : 0), e.l * (0.55 + 0.45 * Math.abs(Math.sin(j * 1.9))), y, y + 0.1, 'block', 0xe2d9cd, 0.02); continue }
    if (tail(e)) { // short raised strips scattered over the pale block
      for (let j = 0, y = e.y0 + 7 * M; y < e.y1 - 1; y += 1.1, j++) for (let u = 0.5 + (j % 3) * 0.45; u < e.l - 0.2; u += 1.5) k.on(e, u, y + 0.5, 0.05, 0.1, 0.95, 0.1, 0xb9ac9e, 'frltu')
      continue
    }
    if (e.l < 8.5) { // inlaid patches on the blank ends
      if (e.l > 3) for (let j = 0; j < rows; j++) { const u = e.l * (0.12 + 0.5 * ((j * 7 + e.i * 3) % 5) / 5), w = Math.min(1.5, e.l * 0.3); k.face(e, u, u + w, at(j) + 0.2, at(j + 1), 'block', j % 2 ? 0xb5a08d : 0xa8937f, 0.02) }
      continue
    }
    const { m: a, n, b: w } = k.bays(e, rooms), half = 0.775 * M
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const c = a + (i + 0.5 + ((j < low ? j : j - low) % 2 ? 0.13 : -0.13)) * w, r = c + half + 0.04, l = c - half - 0.04, y0 = at(j) + 0.05, y1 = at(j + 1) - 0.02
      if (r + 0.5 < e.l) k.on(e, r + 0.17, (y0 + y1) / 2, 0.06, 0.3, y1 - y0, 0.12, j < low ? light : e.id === 338921486 ? 0x94806e : 0xa39385, 'frltu')
      if ((i * 5 + j * 3 + e.i) % 4 === 0 && l > 0.7) k.face(e, l - 0.62, l, y0, y1, 'block', j < low ? 0xbda591 : e.id === 338921486 ? 0x7d6f64 : 0x9d8979, 0.03)
    }
  }
  // The gateway: people walk through under two floors of rooms. A white frame, a glazed floor across
  // the top, round steel columns, and a red wall on the north side.
  {
    const { z0, z1, x0, x1, posts } = gateway, id = 338921486, g = elevation(x1, (z0 + z1) / 2), H = 13.7, open = 9.6, high = g + H * M, lilac = 0xe2dfea
    const top = (juniper - g) / M, glassy = { h: H - open, type: 'curtain', col: 2.4, lines: [0.18], frame: 0xd8d6de, tint: 0xb9d3dc }
    for (const e of volume(k, id, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], g, open, top, (e) => (Math.abs(e.n[0]) > 0.9 ? [glassy, brown] : [{ mat: 'block', hex: mauve }]), { roof: 0xe9e4dc, soffit: 0xcbbda9, rim: { h: 0.4, w: 0.3, out: 0.03, hex: 0xb9aa98 }, storey: 3.25 })) {
      if (Math.abs(e.n[0]) < 0.9) continue
      if (e.n[0] > 0) stripes(e, high)
      for (const u of [0.22, e.l - 0.22]) k.on(e, u, (g - 0.3 + high) / 2, 0.22, 0.44, high - g + 0.3, 0.6, lilac)
      k.on(e, e.l / 2, high, 0.22, e.l, 0.44, 0.6, lilac); k.on(e, e.l / 2, g + open * M, 0.22, e.l, 0.36, 0.6, lilac)
    }
    for (const [x, z] of posts) k.post(x, z, elevation(x, z) - 0.2, g + open * M, 0.17, 0xa9a6b0, 14)
    const y = g + open * M, side = (z, n) => ({ a: n > 0 ? [x0, z] : [x1, z], t: [n, 0], n: [0, n], l: x1 - x0 })
    const north = side(z0, 1), south = side(z1, -1)
    k.face(north, 0, north.l, g - 0.3, y, 'block', 0xc4b09a, 0.16); k.face(south, 0, south.l, g - 0.3, y, 'block', 0xc4b09a, 0.16)
    k.quad('paint', k.P(north, 0.6, g - 0.3, 0.19), k.P(north, north.l - 1.2, g - 0.3, 0.19), k.P(north, north.l - 1.2, g + 1.4, 0.19), k.P(north, 0.6, g + 4.2, 0.19), 0xa8322a, [0, 0, 1, 1])
    for (let i = 0; i < 4; i++) k.glazed(south, 1 + i * 1.9, 2.75 + i * 1.9, g + 0.1, g + 2.6, 0.19, 0xb9d3dc, i, 2)
  }
  // Garden pavilion at the south end of Juniper Hall: block walls, a two-storey glass corner, a steel canopy
  // and a fence of upright steel plates. Street photo April 2013, outline and height from the survey.
  {
    const g = elevation(1231, 1408), hall = [-900000001, [[[1229.11, 1404.38], [1224.37, 1406.48], [1226.26, 1411.22], [1231, 1409.12]]], 0, ''], tan = 0xb39c8a
    const b = k.tower(hall, (e) => (e.n[0] > 0.6 ? [{ type: 'curtain', col: 2, rows: 2, frame: 0xc9ccce, tint: 0xa9bcc4, spandrel: { h: 0.6, hex: 0xb4b9bb } }] : [{ mat: 'block', hex: tan }]), { base: g, main: g + 8.2 * M, tiers: [], roof: 0xf0ece4, parapet: { h: 0.2, w: 0.3, hex: tan } })
    for (const e of b.edges) if (e.n[0] > 0.6) { k.face(e, 0, e.l * 0.3, e.y0, e.y1, 'block', tan, 0.12); k.face(e, 0, e.l, e.y1 - 0.8, e.y1, 'block', tan, 0.13) }
    // Open stair hall between the two: a deck with a dark rail, under the canopy.
    k.box(1231.9, g + 2, 1405.6, 4.9, 0.4, 3.2, 0xd9d4cb); k.box(1231, g + 1, 1404.6, 3.4, 2, 1.2, tan)
    for (let i = 0; i <= 12; i++) k.box(1234.3, g + 2.5, 1404.1 + i * 0.26, 0.03, 0.65, 0.03, 0x3a3c3e)
    k.box(1234.3, g + 2.83, 1405.7, 0.06, 0.05, 3.2, 0x3a3c3e)
    k.canopy(1228.6, 1403.95, 1235.4, 1407.4, g + 4.95, 0x7b7c74, { slats: 0.35, gap: 3, post: 0x6d6f70 })
  }
  for (let z = 1408.7, i = 0; z < 1424; z += 0.42, i++) k.box(1234.5, elevation(1234.5, z) + 0.55 + (i % 3) * 0.04, z, 0.05, 1.4, 0.3, i % 4 ? 0x8f979c : 0x7d868c, (i % 2) * 0.1)
  // Covered walks. Roofs and heights are measured: 2.5 units, and 5.1 beside the hall.
  const walk = (x0, z0, x1, z1, high = 2.5) => k.canopy(x0, z0, x1, z1, elevation((x0 + x1) / 2, (z0 + z1) / 2) + high, 0xcaa75e, { slats: 0.5, gap: 4.4, post: 0x54504b })
  walk(1130, 1370.6, 1150.4, 1375.4); walk(1130, 1375.4, 1132.4, 1396); walk(1121, 1396.2, 1153.6, 1398.4); walk(1150.6, 1373.8, 1152.8, 1393, 5.1)
  for (const [id, site] of [[256986544, 'AGVHAL'], [256986546, 'CERHAL'], [256986547, 'CWHAL'], [338921486, 'JNHAL'], [338921487, 'RWHAL'], [256986545, 'SGHAL'], [338921488, 'WILOHAL']]) {
    const s = place(site), f = k.facing([id], s.x, s.y)
    if (f) k.entrance(...f, { name: nameOf(site), wide: 4.4, frame: iron, canopy: iron, sign: { fg: '#3b332d', bg: '#e6dccb' } })
  }
  const s = place('HONHAL'), f = k.facing([HON], s.x, s.y)
  if (f) k.entrance(...f, { name: nameOf('HONHAL'), wide: Math.min(5, f[0].l), high: 2.1, deep: 2, frame: iron, canopy: gold, sign: { w: 3.6, h: 0.45, fg: '#3b332d', bg: '#e6dccb' } })
  // Refectory terrace at the west end of the curve, with white sails and umbrellas.
  const west = k.edges.find((e) => e.id === HON && e.i === 17 && !e.level)
  if (west) k.entrance(west, west.l * 0.45, { name: 'REFECTORY', wide: 6, high: 2.1, deep: 1.8, frame: iron, canopy: 0x9c3a33, sign: { w: 3.8, h: 0.48, fg: '#f6efe2', bg: '#7c2b27' } })
  sail(k, 1170, 1386, 2.3, 0xf1ece1, 0.4); sail(k, 1176.5, 1382.5, 2.1, 0xf1ece1, 1.4)
  k.patio(1166, 1378.6, 1192, 1387, [0xf3eee3, 0xe4dccb, 0xc9882f], { step: 2.7, max: 16 })
  // Low seat walls curl through the college court.
  for (const row of [0, 1]) {
    const P = []
    for (let i = 0; i <= 34; i++) { const t = i / 34; P.push([1168 + t * 29, 1390 + row * 2.6 + Math.sin(t * 7 + row) * 1.5]) }
    for (let i = 1; i < P.length; i++) if ((i + row * 3) % 7 < 5) { const [a, b] = P[i - 1], [c, d] = P[i], x = (a + c) / 2, z = (b + d) / 2, y = elevation(x, z); if (clear(x, z, 0.5)) k.box(x, y + 0.13, z, Math.hypot(c - a, d - b) + 0.06, 0.3, 0.34, 0xdcd2c2, Math.atan2(b - d, c - a), 'fbrlt') }
  }
  for (const [x, z, a] of [[1138, 1380, 0], [1144, 1386, 0.8], [1110, 1406, 0], [1118, 1412, 0], [1126, 1406, 0], [1180, 1408, 0], [1190, 1400, 1.57], [1223, 1340, 1.57]]) if (clear(x, z, 0.8)) k.bench(x, z, a, 0x8a6448, 1.8)
  return k.build(root)
}
export const south = [hassayampa, barrett]
