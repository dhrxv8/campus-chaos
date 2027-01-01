import { fine } from '../detail.js'
import * as T from 'three'
import { group, box, cyl, rod, mesh, texture, maroon, gold } from '../geometry.js'
import { finish, lettering } from '../materials.js'
import { rng } from '../../core/config.js'
import { Sheet, seating, plaster, mix, blend } from './kit.js'
import { bowlFrame } from '../../geo/plazas.js'
// Mountain America Stadium, fitted to the 2020-21 lidar survey and the June 2025 aerial photo.
// Everything is laid out in the field's own frame: origin on the 50 yard line, +x towards the
// east stand, +z towards the south end, y in game units above the map datum.
export const frame = bowlFrame
const FIELD = 3.08, RIM = 10.62
const chair = 0x596069, chair2 = 0x4f565f, bench = 0xc3c4c0, bench2 = 0xb5b7b4
const cast = 0xc6b9a5, castDark = 0xa89a86, tan = 0xcfb492, cream = 0xe3d6bb, bronze = 0x4a3f38, dark = 0x2c2826, rail = 0x6d6a66

// Turf brightens under the lights; places/stadium-dress.js sets the level.
export const turf = { material: null }
export function stadium(root, height, m, name) {
  const o = group(root, frame.x, 0, frame.z)
  o.rotation.y = frame.turn
  o.name = 'Mountain America Stadium'
  const c = Math.cos(frame.turn), s = Math.sin(frame.turn)
  const ground = (u, w) => height(frame.x + u * c + w * s, frame.z - u * s + w * c)
  const part = (label) => { const g = group(o); g.name = label; return g }
  const tools = { m, ground, name }
  field(part('Stadium field'), tools)
  bowl(o, tools)
  westStand(part('Stadium west stand'), tools)
  eastStand(part('Stadium east stand'), tools)
  northEnd(part('Stadium north board'), tools)
  southEnd(part('Stadium south concourse'), tools)
  for (const [u, w, top] of [[-52.8, -54.9, 33.6], [60.8, -56.4, 33.6], [-44.2, 54.3, 30.4], [41.9, 57.5, 29.6]]) {
    const g = part('Stadium light tower')
    mast(g, u, w, ground(u, w), top)
    finish(g)
  }
}

// ---- seating -------------------------------------------------------------------------------
// `line` is a list of stations along the deck: i = front point, o = back point. Each cell between
// two stations may start late (`from`), stop early (`to`), be an aisle, or have its own colour.
function rows(root, line, { n, y0, y1, floor = () => -99, base = null, label }) {
  const deck = new Sheet(plaster), seats = new Sheet(seating())
  const level = (k) => y0 + ((y1 - y0) * k) / (n - 1)
  const P = (st, k) => blend(st.i, st.o, k / n)
  // Ground under the bowl is a smoothed survey, so a row never sinks below it.
  const lift = (st, k) => {
    const [a, b] = P(st, k), [d, e] = P(st, k + 1)
    return Math.max(level(k), floor(a, b) + 0.16, floor(d, e) + 0.16)
  }
  let run = 0
  for (let j = 0; j < line.length - 1; j++) {
    const A = line[j], B = line[j + 1], from = Math.round((A.from || 0) * n), to = Math.round((A.to ?? 1) * n)
    const width = Math.hypot(B.o[0] - A.o[0], B.o[1] - A.o[1])
    const u0 = run / 1.36, u1 = (run + Math.max(width, 0.01)) / 1.36
    run += width
    for (let k = from; k < to; k++) {
      const a = P(A, k), b = P(B, k), d = P(A, k + 1), e = P(B, k + 1), ya = lift(A, k), yb = lift(B, k)
      const pa = k > from ? lift(A, k - 1) : ya - 0.3, pb = k > from ? lift(B, k - 1) : yb - 0.3
      const hex = A.aisle ? 0xe0dacd : A.kind === 'chair' ? 0xa9a49b : 0xc2c0ba
      deck.quad([a[0], pa, a[1]], [b[0], pb, b[1]], [b[0], yb, b[1]], [a[0], ya, a[1]], hex, 0.8)
      deck.quad([a[0], ya, a[1]], [b[0], yb, b[1]], [e[0], yb, e[1]], [d[0], ya, d[1]], hex)
      if (A.aisle) {
        // Half step between two rows.
        const f = blend(a, d, 0.5), g = blend(b, e, 0.5), h = (k + 1 < to ? lift(A, k + 1) - ya : 0.2) / 2
        deck.quad([f[0], ya, f[1]], [g[0], yb, g[1]], [g[0], yb + h, g[1]], [f[0], ya + h, f[1]], hex, 0.86)
        deck.quad([f[0], ya + h, f[1]], [g[0], yb + h, g[1]], [e[0], yb + h, e[1]], [d[0], ya + h, d[1]], hex)
        continue
      }
      const chairs = A.kind === 'chair', q = (p, r, t, y) => { const v = blend(p, r, t); return [v[0], y, v[1]] }
      const hue = chairs ? (k % 2 ? chair : chair2) : k % 2 ? bench : bench2
      const uv = chairs ? [u0, 0.52, u1, 0.99] : [u0, 0.02, u1, 0.46]
      const back = chairs ? 0.42 : 0.2
      seats.quad(q(a, d, 0.55, ya + 0.02), q(b, e, 0.55, yb + 0.02), q(b, e, 0.72, yb + back), q(a, d, 0.72, ya + back), hue, 1, uv)
      seats.quad(q(a, d, 0.28, ya + 0.21), q(b, e, 0.28, yb + 0.21), q(b, e, 0.64, yb + 0.19), q(a, d, 0.64, ya + 0.19), hue, 0.93, uv)
    }
    // Portal at the inner end of a cut: a dark opening under a concrete lintel.
    if (from > 0) {
      const a = P(A, from), b = P(B, from), ya = lift(A, from), yb = lift(B, from), low = base ? base(a[0], a[1]) : level(0) - 0.3
      deck.wall(a, b, low, ya, dark, 1, low, yb)
      deck.wall(a, b, Math.max(low, ya - 0.34), ya + 0.3, cast, 1, Math.max(low, yb - 0.34), yb + 0.3)
      // Floor of the cut.
      const f = P(A, 0), g = P(B, 0), lo = base || (() => level(0) - 0.3)
      for (let k = 0; k < 6; k++) {
        const p = blend(f, a, k / 6), q = blend(f, a, (k + 1) / 6), r = blend(g, b, (k + 1) / 6), t = blend(g, b, k / 6)
        deck.quad([p[0], lo(...p), p[1]], [q[0], lo(...q), q[1]], [r[0], lo(...r), r[1]], [t[0], lo(...t), t[1]], 0x9c9184)
      }
    }
  }
  // Side walls wherever the cut depth changes from one cell to the next.
  for (let j = 0; j < line.length; j++) {
    const l = j ? line[j - 1].from || 0 : 0, r = line[j].from || 0
    if (l === r || j === line.length - 1) continue
    const lo = Math.round(Math.min(l, r) * n), hi = Math.round(Math.max(l, r) * n), low = base || (() => level(0) - 0.3)
    for (let k = lo; k < hi; k++) {
      const a = P(line[j], k), d = P(line[j], k + 1), y = lift(line[j], k)
      deck.wall(a, d, low(...a), y + 0.42, cast, 1, low(...d), y + 0.42)
    }
  }
  deck.add(root, label + ' deck')
  seats.add(root, label + ' seats')
  return { P, lift, level }
}
// Split a stretch between two anchor pairs into seat blocks separated by aisles.
function stretch(anchors, steps, aisles, kind, half = 0.45) {
  const measure = (key) => {
    const at = [0]
    for (let i = 1; i < anchors.length; i++) at.push(at[i - 1] + Math.hypot(anchors[i][key][0] - anchors[i - 1][key][0], anchors[i][key][1] - anchors[i - 1][key][1]))
    return at
  }
  const lengths = { i: measure('i'), o: measure('o') }
  const pick = (key, t) => {
    const at = lengths[key], d = t * at.at(-1)
    let i = 1
    while (i < at.length - 1 && at[i] < d) i++
    return blend(anchors[i - 1][key], anchors[i][key], (d - at[i - 1]) / (at[i] - at[i - 1] || 1))
  }
  const e = half / lengths.o.at(-1), stops = new Set()
  for (let i = 0; i <= steps; i++) if (!aisles.some((a) => Math.abs(a - i / steps) < e * 1.6)) stops.add(i / steps)
  for (const a of aisles) { stops.add(a - e); stops.add(a + e) }
  const list = [...stops].sort((a, b) => a - b)
  return list.map((t, i) => {
    const mid = i < list.length - 1 ? (t + list[i + 1]) / 2 : t
    const aisle = aisles.some((a) => Math.abs(a - mid) < e)
    return { i: pick('i', t), o: pick('o', t), aisle, kind: typeof kind === 'function' ? kind(mid) : kind }
  })
}

function bowl(root, { ground, m }) {
  const w0 = -34, w1 = 35, west = { i: -23.3, o: -44.4 }, east = { i: 22.1, o: 43.4 }
  // Aisle positions along the sidelines, read from the photo.
  const side = [-28.6, -19.6, -11.6, -4.2, 4.9, 12.2, 20.3, 29]
  const t = (w) => (w - w0) / (w1 - w0)
  const line = (x) => [{ i: [x.i, w0 + 4], o: [x.o, w0] }, { i: [x.i, w1 - 4], o: [x.o, w1] }]
  const base = (u, w) => Math.max(FIELD, ground(u, w) + 0.07)
  const opts = { n: 38, y0: 4.15, y1: RIM - 0.02, floor: ground, base }
  const add = (label, stations, extra = {}) => {
    const g = group(root)
    g.name = label
    return { g, ...rows(g, stations, { ...opts, ...extra, label }) }
  }
  add('West lower', stretch(line(west), 14, side.map(t), 'chair'))
  add('East lower', stretch(line(east), 14, side.map(t), (k) => (k > t(-11.6) && k < t(12.2) ? 'chair' : 'bench')))
  const corner = (pts, kind) => stretch(pts.map(([a, b, c, d]) => ({ i: [a, b], o: [c, d] })), 14, [0.2, 0.42, 0.64, 0.84], kind)
  add('North-west corner', corner([[-23.3, -30, -44.4, -34], [-25.8, -33.5, -44, -42.4], [-25.3, -38, -39.8, -50.8], [-23.3, -41, -32.6, -58.4], [-21, -42, -22.4, -61]], (k) => (k < 0.64 ? 'chair' : 'bench')))
  add('North-east corner', corner([[22.1, -30, 43.4, -34], [24.6, -33.5, 43, -42.2], [24.2, -38, 39.2, -49.6], [22.4, -41, 31.4, -58.6], [20, -42, 22.2, -61.2]], 'bench'))
  add('South-west corner', corner([[-23.3, 31, -44.4, 35], [-26, 34, -44, 43.6], [-25.4, 38.4, -40, 51.8], [-23.4, 41, -32.2, 58.8], [-20.6, 41.4, -21.8, 61.4]], (k) => (k < 0.7 ? 'chair' : 'bench')))
  add('South-east corner', corner([[22.1, 31, 43.4, 35], [24.6, 34, 42.8, 44.2], [24.2, 38.4, 35.6, 55], [22.2, 41, 28, 60.6], [18.6, 41.4, 19.6, 61.4]], 'bench'))
  // End stands with four team tunnels; stage notch in the north, narrow gate in the south.
  const end = (cells, i, o, to) => cells.map(([u, from, aisle]) => ({ i: [u, i], o: [u, o], from, to, aisle, kind: 'bench' }))
  add('North end', end([[-21, 0.52], [-15.7, 0], [-13.2, 0, 1], [-12.3, 0], [-9.7, 0.21], [-4.9, 0.21, 1], [-4, 0.21], [3.7, 0.21, 1], [4.6, 0.21], [9, 0], [11.7, 0, 1], [12.6, 0], [15.2, 0.52], [20, 0]], -42, -61.1))
  add('South end', end([[-20.6, 0.38], [-16.3, 0], [-9.8, 0, 1], [-8.9, 0], [-1.7, 0.12], [0.6, 0], [7.6, 0, 1], [8.5, 0], [14.7, 0.38], [18.6, 0]], 41, 61.3, 0.71))
  // Field wall with padding, and rails at the back of each end.
  const g = group(root), wall = new Sheet()
  g.name = 'Stadium field wall'
  const pad = (a, b) => {
    wall.wall(a, b, FIELD - 0.4, FIELD + 0.8, 0x6b1f33, 0.8)
    wall.wall(a, b, FIELD + 0.8, 4.2, cast)
    rod(g, [a[0], 4.62, a[1]], [b[0], 4.62, b[1]], 0.028, rail, 0.028, 4)
    const l = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.max(1, Math.round(l / 2.4))
    for (let i = 0; i <= n; i++) { const p = blend(a, b, i / n); box(g, p[0], 4.38, p[1], 0.05, 0.5, 0.05, rail) }
  }
  const loops = [
    [[-15.7, -42], [-9.7, -42]], [[9, -42], [15.2, -42]],
    [[-21, -42], [-23.3, -41], [-25.3, -38], [-25.8, -33.5], [-23.3, -30], [-23.3, 31], [-26, 34], [-25.4, 38.4], [-23.4, 41], [-20.6, 41.4]],
    [[20, -42], [22.4, -41], [24.2, -38], [24.6, -33.5], [22.1, -30], [22.1, 31], [24.6, 34], [24.2, 38.4], [22.2, 41], [18.6, 41.4]],
    [[-16.3, 41], [-1.7, 41]], [[0.6, 41], [14.7, 41]],
  ]
  for (const l of loops) for (let i = 1; i < l.length; i++) pad(l[i - 1], l[i])
  box(g, -0.35, 3.45, -43.9, 18.6, 1.1, 3.8, castDark)
  box(g, -0.35, 4.04, -43.9, 18.5, 0.08, 3.7, 0xbdb19f)
  // Rim walk and guard rail where the lower bowl meets the concourse.
  const rim = [
    [[-44.4, -34], [-44, -42.4], [-39.8, -50.8], [-32.6, -58.4], [-22.4, -61], [-16.5, -61.1]],
    [[16.5, -61.1], [22.2, -61.2], [31.4, -58.6], [39.2, -49.6], [43, -42.2], [43.4, -34]],
    [[-44.4, 35], [-44, 43.6], [-40, 51.8], [-32.2, 58.8], [-28.8, 60.4]],
    [[43.4, 35], [42.8, 44.2], [35.6, 55], [28.6, 60.2]],
  ]
  for (const l of rim) for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i], len = Math.hypot(a[0] - b[0], a[1] - b[1]), n = Math.max(1, Math.round(len / 2.6))
    const q = group(g, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2)
    q.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0])
    box(q, 0, RIM + 0.05, 0, len + 0.25, 0.95, 0.36, m.concrete)
    box(q, 0, RIM + 0.56, 0, len + 0.3, 0.09, 0.46, cream)
    for (const y of [0.78, 0.98]) box(q, 0, RIM + y, 0, len, 0.035, 0.035, rail)
    for (let k = 0; k < n; k++) box(q, ((k + 0.5) / n - 0.5) * len, RIM + 0.8, 0, 0.05, 0.42, 0.05, rail)
  }
  // Two-faced sheet: pads are seen from the field and from the tunnels.
  wall.add(g, 'Field wall')
  finish(g)
}

// ---- field ---------------------------------------------------------------------------------
function field(root, { m }) {
  const W = 48.77 / 1.6, L = 109.73 / 1.6
  const rounded = (hw, a, b, r) => {
    const p = new T.Shape()
    p.moveTo(-hw + r, a); p.lineTo(hw - r, a); p.quadraticCurveTo(hw, a, hw, a + r); p.lineTo(hw, b - r)
    p.quadraticCurveTo(hw, b, hw - r, b); p.lineTo(-hw + r, b); p.quadraticCurveTo(-hw, b, -hw, b - r); p.lineTo(-hw, a + r); p.quadraticCurveTo(-hw, a, -hw + r, a)
    return new T.ShapeGeometry(p, 8).rotateX(Math.PI / 2)
  }
  const lay = (geo, mat, y) => {
    // Shapes are drawn in x,z, which leaves them facing down: turn every triangle over.
    const n = geo.attributes.normal, ix = geo.index
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0)
    for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a) }
    const f = mesh(root, geo, mat, -0.5, y, 0)
    f.castShadow = false
    return f
  }
  const apron = new T.MeshStandardMaterial({ color: 0x8b7a6c, roughness: 0.95 })
  lay(rounded(26.5, -42, 41.4, 6), apron, FIELD - 0.02)
  // Mown bands, yard lines, hash marks and numbers in one texture. End zones stay plain: no logos.
  const px = 24, map = texture(41 * px, 76 * px, (c, w, h) => {
    c.fillStyle = '#4d7a3c'
    c.fillRect(0, 0, w, h)
    const X = (u) => (u + 20.5) * px, Y = (v) => (v + 38) * px, yard = L / 120
    for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#48743a' : '#558544'; c.fillRect(X(-W / 2), Y((i - 12) * 5 * yard), W * px, 5 * yard * px + 1) }
    c.fillStyle = '#7c2338'
    for (const e of [-60, 50]) c.fillRect(X(-W / 2), Y(e * yard), W * px, 10 * yard * px)
    const rand = rng(1958)
    for (let i = 0; i < 26000; i++) { c.fillStyle = i % 2 ? '#1e401a1e' : '#d9e8a014'; c.fillRect(rand() * w, rand() * h, 2, 5) }
    c.fillStyle = '#f4f3ea'
    const bar = (u, v, a, b) => c.fillRect(X(u) - a / 2, Y(v) - b / 2, a, b)
    for (let y = -50; y <= 50; y += 5) bar(0, y * yard, W * px, y % 50 ? 3 : 5)
    for (const k of [-1, 1]) {
      bar(0, k * (L / 2 + 0.3), (W + 1.6) * px, 0.75 * px)
      bar(k * (W / 2 + 0.4), 0, 0.8 * px, (L + 1.5) * px)
      for (let y = -49; y < 50; y++) if (y % 5) { bar(k * (W / 2 - 0.5), y * yard, 0.4 * px, 2.5); bar(k * 3.81, y * yard, 0.4 * px, 2.5) }
    }
    c.font = `bold ${2.1 * px}px Arial, sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let y = -40; y <= 40; y += 10) for (const k of [-1, 1]) {
      c.save()
      c.translate(X(k * (W / 2 - 5.2)), Y(y * yard))
      c.rotate(k < 0 ? Math.PI / 2 : -Math.PI / 2)
      c.fillText(String(50 - Math.abs(y)).split('').join(' '), 0, 0)
      c.restore()
    }
  }, fine())
  map.userData.final = true
  map.anisotropy = 16
  const lawn = rounded(20.5, -38, 38, 3.4), p = lawn.attributes.position, uv = lawn.attributes.uv
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 20.5) / 41, 1 - (p.getZ(i) + 38) / 76)
  const grass = turf.material = new T.MeshStandardMaterial({ map, roughness: 0.95, emissive: 0xfff2da, emissiveMap: map, emissiveIntensity: 0 })
  lay(lawn, grass, FIELD + 0.03)
  for (const k of [-1, 1]) {
    // Goal posts: one curved support, 18 ft 6 in crossbar, uprights.
    const z = (k * L) / 2, y = FIELD
    cyl(root, -0.5, y + 0.62, z + k * 1.25, 0.24, 0.24, 1.25, maroon, 12)
    rod(root, [-0.5, y, z + k * 1.25], [-0.5, y + 1.35, z + k * 1.1], 0.09, gold, 0.09, 8)
    rod(root, [-0.5, y + 1.35, z + k * 1.1], [-0.5, y + 1.9, z], 0.09, gold, 0.07, 8)
    box(root, -0.5, y + 1.9, z, 3.53, 0.1, 0.1, gold)
    for (const x of [-1, 1]) cyl(root, -0.5 + x * 1.76, y + 4.8, z, 0.045, 0.045, 5.8, gold, 8)
    // Team benches and play clocks.
    for (let i = -3; i <= 3; i++) {
      box(root, -0.5 + k * 18.4, y + 0.28, i * 2.6, 0.32, 0.08, 2.1, 0xd9dbd8)
      box(root, -0.5 + k * 18.62, y + 0.52, i * 2.6, 0.06, 0.36, 2.1, 0xd9dbd8)
      for (const j of [-0.8, 0.8]) box(root, -0.5 + k * 18.45, y + 0.13, i * 2.6 + j, 0.28, 0.26, 0.06, rail)
    }
    box(root, 6.6, y + 1.4, k * 40.4, 1.3, 0.8, 0.16, dark)
  }
  finish(root)
}

// ---- stands --------------------------------------------------------------------------------
const vom = [-23.8, -15.4, -7.6, 0.5, 8.7, 16.5, 25]
function upper(root, { x0, x1, xa, xb, y0, ya, yb, y1, w0, w1, label }) {
  const aisles = [-28.6, -19.6, -11.6, -4.2, 4.9, 12.2, 20.3, 29].map((w) => (w - w0) / (w1 - w0))
  const strip = (a, b) => [{ i: [a, w0], o: [b, w0] }, { i: [a, w1], o: [b, w1] }]
  const front = stretch(strip(x0, xa), 8, aisles, 'chair')
  rows(root, front, { n: 9, y0, y1: ya, label: label + ' club' })
  const back = stretch(strip(xb, x1), 8, aisles, x0 < 0 ? 'chair' : 'bench')
  // Vomitories open from the cross aisle, half way between the stairs.
  const cut = []
  for (const st of back) cut.push(st)
  for (const v of vom) for (const [w, from] of [[v - 0.95, 0.2], [v + 0.95, 0]]) {
    let j = cut.findIndex((q) => q.i[1] > w)
    cut.splice(j, 0, { ...cut[j - 1], i: [xb, w], o: [x1, w], from })
  }
  for (let j = 1; j < cut.length; j++) if (vom.some((v) => cut[j].i[1] > v - 0.94 && cut[j].i[1] < v + 0.94)) cut[j].from = 0.2
  rows(root, cut, { n: 22, y0: yb, y1, label: label + ' upper', base: () => ya + 0.05 })
  const g = new Sheet(), z0 = w0, z1 = w1
  // Cross aisle and the wall behind it, front fascia, coping.
  g.quad([xa, ya + 0.02, z0], [xa, ya + 0.02, z1], [xb, ya + 0.02, z1], [xb, ya + 0.02, z0], 0xc9c1b3)
  for (const [w, q] of [...vom.map((v, i) => [i ? vom[i - 1] + 0.95 : z0, v - 0.95]), [vom.at(-1) + 0.95, z1]]) g.wall([xb, w], [xb, q], ya, yb + 0.35, cast)
  const s = Math.sign(x0)
  for (let i = 0; i < 24; i++) {
    const a = mix(z0, z1, i / 24), b = mix(z0, z1, (i + 1) / 24)
    g.wall([x0, a], [x0, b], y0 - 1.75, y0 + 0.5, i % 2 ? tan : 0xc8ad8b)
    g.wall([x0 - s * 0.03, a + 0.05], [x0 - s * 0.03, b - 0.05], y0 - 1.05, y0 - 0.2, 0x33291f)
  }
  box(root, x0, y0 + 0.53, (z0 + z1) / 2, 0.34, 0.09, z1 - z0, cream)
  for (const y of [0.76, 0.96]) box(root, x0, y0 + y, (z0 + z1) / 2, 0.035, 0.035, z1 - z0, rail)
  return g
}
// Glazed wall panels with slab edges and mullions, facing +x or -x.
function glazing(root, m, x, dir, z0, z1, floors, step = 1.55) {
  for (const [y0, y1, lit] of floors) {
    const n = Math.round((z1 - z0) / 8)
    for (let i = 0; i < n; i++) {
      const a = mix(z0, z1, i / n), b = mix(z0, z1, (i + 1) / n)
      box(root, x, (y0 + y1) / 2, (a + b) / 2, 0.1, y1 - y0, b - a - 0.3, (i + Math.round(y0)) % lit === 0 ? m.lit : m.glass)
    }
    for (let z = z0; z <= z1 + 0.01; z += (z1 - z0) / Math.round((z1 - z0) / step)) box(root, x + dir * 0.09, (y0 + y1) / 2, z, 0.1, y1 - y0, 0.07, bronze)
    box(root, x + dir * 0.16, y0 - 0.16, (z0 + z1) / 2, 0.36, 0.32, z1 - z0 + 0.1, cream)
    box(root, x + dir * 0.1, mix(y0, y1, 0.62), (z0 + z1) / 2, 0.08, 0.06, z1 - z0, bronze)
  }
}
function westStand(root, { m, ground, name }) {
  const w0 = -34.1, w1 = 34.4, mid = (w0 + w1) / 2
  const g = upper(root, { x0: -41, xa: -46.3, xb: -47.4, x1: -58.4, y0: 15.3, ya: 17.6, yb: 18.9, y1: 25, w0, w1, label: 'West' })
  const under = 13.7
  // Club level hangs under the deck: soffit, end walls and a glazed concourse front.
  g.quad([-41, under, w0], [-41, under, w1], [-58.4, under, w1], [-58.4, under, w0], 0x9b8d7a)
  for (const z of [w0, w1]) {
    const e = z < 0 ? -0.02 : 0.02
    g.quad([-41, under, z + e], [-46.3, under, z + e], [-46.3, 17.9, z + e], [-41, 15.7, z + e], tan)
    g.quad([-46.3, under, z + e], [-58.4, under, z + e], [-58.4, 25.4, z + e], [-46.3, 18.7, z + e], tan, 0.97)
    for (const [x, y, h] of [[-49.5, 15, 1.5], [-53, 15, 1.5], [-56.2, 15, 1.5], [-53, 18, 1.4], [-56.2, 18, 1.4], [-56.2, 20.8, 1.4]]) {
      box(root, x, y, z + e * 3, 2.3, h, 0.1, m.glass)
      box(root, x, y - h / 2 - 0.08, z + e * 5, 2.5, 0.14, 0.2, cream)
    }
    // Street-side storefront of the concourse at both ends.
    box(root, -51.6, (RIM + under) / 2, z, 13.6, under - RIM, 0.12, m.glass)
    for (let x = -58.2; x < -44; x += 1.7) box(root, x, (RIM + under) / 2, z + e * 5, 0.26, under - RIM, 0.3, tan)
    box(root, -51.6, RIM + 2.1, z + e * 5, 13.6, 0.16, 0.24, bronze)
    box(root, -51.6, RIM - 0.2, z, 13.8, 0.9, 0.4, m.concrete)
  }
  g.add(root, 'West stand walls')
  for (let i = 0; i <= 11; i++) {
    const z = mix(w0 + 0.5, w1 - 0.5, i / 11), y = ground(-43, z)
    cyl(root, -42.8, (y + under) / 2, z, 0.34, 0.34, under - y, m.concrete, 14)
    box(root, -46, under - 0.3, z, 9, 0.6, 0.5, castDark)
  }
  box(root, -46.6, (RIM + under) / 2 - 0.6, mid, 0.14, under - RIM + 1.2, w1 - w0 - 0.2, m.glass)
  for (let i = 0; i < 34; i++) box(root, -46.5, (RIM + under) / 2 - 0.6, mix(w0 + 0.5, w1 - 0.5, i / 33), 0.12, under - RIM + 1.2, i % 3 ? 0.08 : 0.5, i % 3 ? bronze : tan)
  // Press box and suites tower: four glazed levels above the deck, solid towers at both ends.
  const X0 = -58.6, X1 = -67.8, z0 = -37.3, z1 = 37.5, top = 35, back = 9.4
  box(root, (X0 + X1) / 2, (back + top) / 2, (z0 + z1) / 2, X0 - X1 - 0.1, top - back, z1 - z0, m.tile)
  box(root, -68.6, (back + top) / 2 - 0.2, 0.2, 2.8, top - back - 0.4, 27.6, m.tile)
  glazing(root, m, X0 + 0.02, 1, w0 + 0.8, w1 - 0.8, [[25.7, 27.6, 3], [28.1, 29.8, 4], [30.3, 32, 3], [32.5, 34.1, 5]])
  for (let i = 0; i <= 9; i++) box(root, X0 + 0.24, 30, mix(w0 + 0.4, w1 - 0.4, i / 9), 0.42, 9, 0.5, tan)
  // Balcony rail in front of the lowest suites, sun shade above the top level.
  box(root, X0 + 0.7, 25.62, mid, 1.3, 0.16, w1 - w0, cream)
  box(root, X0 + 0.55, 34.5, mid, 1.5, 0.16, w1 - w0, bronze)
  // Back and ends: punched windows between brick piers, dark reveal at each floor.
  for (let f = 0; f < 6; f++) {
    const y = 13.6 + f * 3.55
    for (const [x, a, b] of [[X1 - 0.05, z0 + 1.2, -14.4], [-70.03, -12.8, 13.2], [X1 - 0.05, 14.8, z1 - 1.2]]) {
      box(root, x, y + 1.3, (a + b) / 2, 0.12, 1.55, b - a, m.glass)
      const n = Math.round((b - a) / 2.9)
      for (let i = 0; i <= n; i++) box(root, x - 0.06, y + 1.3, mix(a, b, i / n), 0.24, 1.6, 0.62, m.tile)
      box(root, x - 0.12, y + 0.42, (a + b) / 2, 0.34, 0.2, b - a + 0.6, castDark)
    }
    for (const [z, k] of [[z0 - 0.03, -1], [z1 + 0.03, 1]]) {
      for (const x of [-61.2, -65]) box(root, x, y + 1.3, z, 2.5, 1.6, 0.12, m.glass)
      box(root, -63.1, y + 1.3, z + k * 0.05, 1, 1.6, 0.2, m.clay)
      box(root, -63.2, y + 0.42, z + k * 0.1, 9.3, 0.2, 0.3, castDark)
    }
  }
  box(root, (X0 + X1) / 2, top + 0.05, (z0 + z1) / 2, X0 - X1 + 0.5, 0.5, z1 - z0 + 0.5, cream)
  box(root, -68.7, top - 0.1, 0.2, 3, 0.5, 28, cream)
  box(root, (X0 + X1) / 2, top + 0.32, (z0 + z1) / 2, X0 - X1 - 0.5, 0.06, z1 - z0 - 0.5, 0xeee6d2)
  box(root, -67.4, top + 0.9, -2.2, 3.4, 1.5, 10, 0xd8c5a4)
  box(root, -60.6, top + 0.8, 0.6, 3.6, 1.1, 5.6, 0xf1efe8)
  for (const [x, z] of [[-63, -24], [-64, -9], [-63, 9], [-63.5, 28]]) box(root, x, top + 0.7, z, 1.6, 0.8, 2.2, 0xa7a9a8)
  for (const z of [-17.2, 17.9]) rack(root, -60.9, z, top + 0.3, 41, 1, 9.6)
  const label = group(root, -63.2, 0, z1 + 0.42)
  lettering(label, name, 0, 33.6, 0, 8.8, 1, '#4a2b23', '#e6d9be')
  finish(root)
}
function eastStand(root, { m, ground }) {
  const w0 = -33.6, w1 = 35, mid = (w0 + w1) / 2
  const g = upper(root, { x0: 40.6, xa: 45.7, xb: 46.8, x1: 59.8, y0: 16.6, ya: 18.7, yb: 20.6, y1: 28.6, w0, w1, label: 'East' })
  // Exposed concrete frame: raking beams every bay, stepped underside, tall rear columns.
  const n = 10
  const soffit = [[40.6, 15], [46.5, 17.5], [46.8, 18.6], [60, 26.9]]
  for (let i = 1; i < soffit.length; i++) {
    const [a, ya] = soffit[i - 1], [b, yb] = soffit[i]
    g.quad([a, ya, w0], [a, ya, w1], [b, yb, w1], [b, yb, w0], 0x968a7b)
  }
  const wall = (z) => {
    g.quad([40.6, 15, z], [46.5, 17.5, z], [46.5, 19.1, z], [40.6, 17.1, z], cast)
    g.quad([46.5, 18, z], [60.2, 26.6, z], [60.2, 29.2, z], [46.5, 21, z], cast)
  }
  wall(w0 - 0.02)
  wall(w1 + 0.02)
  g.wall([60.1, w0], [60.1, w1], 26.5, 29.7, tan)
  g.wall([59.9, w0], [59.9, w1], 28, 29.7, cast)
  for (let i = 0; i <= n; i++) {
    const z = mix(w0 + 0.6, w1 - 0.6, i / n), low = Math.min(RIM, ground(47, z))
    rod(root, [43.5, 15.6, z], [60, 26.2, z], 0.62, m.concrete, 0.52, 4)
    box(root, 47, (low + 17.6) / 2, z, 1, 17.6 - low, 0.75, m.concrete)
    const foot = ground(60.3, z) - 1
    box(root, 60.35, (foot + 27.4) / 2, z, 1.15, 27.4 - foot, 0.9, m.concrete)
    rod(root, [47.2, 12.2, z], [54, 21.8, z], 0.34, m.concrete, 0.34, 4)
  }
  // Concourse level under the deck, two open gallery slabs behind it.
  box(root, 54, RIM - 0.25, mid, 13.4, 0.5, w1 - w0, castDark)
  box(root, 57.4, 12.6, mid, 0.4, 4, w1 - w0 - 0.4, m.brick)
  box(root, 50.8, 12.3, mid, 0.3, 3.4, w1 - w0 - 0.6, m.glass)
  for (const y of [15.4, 19, 22.6]) {
    const x = 47.6 + (y - 15.4) * 1.55
    box(root, (x + 60.6) / 2, y, mid, 60.6 - x, 0.32, w1 - w0, m.concrete)
    box(root, 60.75, y + 0.62, mid, 0.22, 1, w1 - w0, tan)
    box(root, 60.75, y + 1.16, mid, 0.34, 0.08, w1 - w0, cream)
    box(root, x + 1, y + 1.7, mid, 0.24, 3.2, w1 - w0 - 0.4, m.brick)
  }
  for (let i = 0; i < 24; i++) {
    // Outer face at the hill side: brick infill with narrow windows.
    const a = mix(w0 + 0.6, w1 - 0.6, i / 24), b = mix(w0 + 0.6, w1 - 0.6, (i + 1) / 24), y = Math.min(ground(60.6, a), ground(60.6, b)) - 0.6
    if (y < 14.8) box(root, 60.5, (y + 15.3) / 2, (a + b) / 2, 0.3, 15.3 - y, b - a, m.brick)
  }
  for (const [z, k] of [[w0, -1], [w1, 1]]) {
    box(root, 48, (RIM + 15.3) / 2, z, 8.6, 15.3 - RIM, 0.16, m.brick)
    for (const x of [45.7, 48.4, 51]) { box(root, x, RIM + 1.25, z + k * 0.1, 1.7, 2.5, 0.1, m.glass); box(root, x, RIM + 2.6, z + k * 0.16, 1.9, 0.18, 0.24, cream) }
  }
  g.add(root, 'East stand walls')
  // Switchback ramp towers at both corners.
  for (const [a, b] of [[-38.4, -34.1], [35.7, 40]]) {
    const z = (a + b) / 2, d = b - a, lo = Math.min(ground(54, z), ground(65, z)) - 0.5
    box(root, 55.7, (lo + 25.5) / 2, z, 4.4, 25.5 - lo, d, m.tile)
    box(root, 55.7, 25.6, z, 4.8, 0.3, d + 0.4, cream)
    for (const k of [-1, 1]) for (let f = 0; f < 4; f++) box(root, 55.7, 13 + f * 3.4, z + k * (d / 2 + 0.01), 0.9, 2.2, 0.08, m.glass)
    for (let f = 0; f < 4; f++) for (const k of [-1, 1]) {
      const y = RIM + f * 3.2 + (k > 0 ? 1.6 : 0), dir = k
      const p = [58, y + (dir > 0 ? 1.6 : 0), z + k * d * 0.25], q = [64.4, y + (dir > 0 ? 0 : 1.6), z + k * d * 0.25]
      const deck = box(root, 61.2, (p[1] + q[1]) / 2, p[2], 6.6, 0.26, d * 0.48, m.concrete)
      deck.rotation.z = Math.atan2(q[1] - p[1], 6.4)
      const guard = box(root, 61.2, (p[1] + q[1]) / 2 + 0.6, z + k * (d / 2), 6.6, 0.95, 0.16, tan)
      guard.rotation.z = deck.rotation.z
    }
    for (const x of [58.2, 64.7]) for (const k of [-1, 1]) box(root, x, (lo + 21.8) / 2, z + k * (d / 2 - 0.1), 0.5, 21.8 - lo, 0.5, m.concrete)
    box(root, 61.4, 21.8, z, 7.2, 0.3, d + 0.3, cream)
  }
  for (const z of [-17.1, 19.3]) rack(root, 59.7, z, 29, 37.2, -1, 10.6)
  finish(root)
}

// ---- boards, concourse, lights ---------------------------------------------------------------
let screen
function board(root, m, w, h, d) {
  // Plain game data only: no marks, sponsors or team artwork.
  screen ||= texture(1024, 384, (c, W, H) => {
    const g = c.createLinearGradient(0, 0, 0, H)
    g.addColorStop(0, '#141b2b'); g.addColorStop(1, '#241019')
    c.fillStyle = g
    c.fillRect(0, 0, W, H)
    c.textAlign = 'center'
    c.fillStyle = '#f3c14b'
    c.font = 'bold 54px Arial, sans-serif'
    c.fillText('HOME', 170, 80); c.fillText('GUEST', W - 170, 80); c.fillText('1ST', W / 2, 80)
    c.fillStyle = '#fff4d8'
    c.font = 'bold 170px Arial, sans-serif'
    c.fillText('00', 170, 250); c.fillText('00', W - 170, 250)
    c.font = 'bold 120px Arial, sans-serif'
    c.fillText('15:00', W / 2, 230)
    c.fillStyle = '#9fb0c4'
    c.font = '42px Arial, sans-serif'
    c.fillText('DOWN 1   TO GO 10   BALL ON 25', W / 2, 340)
    c.fillStyle = '#00000038'
    for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1)
  })
  box(root, 0, 0, 0, w, h, d, bronze)
  const face = mesh(root, new T.PlaneGeometry(w - 0.7, h - 0.9), new T.MeshBasicMaterial({ map: screen, color: 0xb9b9b9 }), 0, 0, d / 2 + 0.03)
  face.castShadow = false
  for (const y of [-1, 1]) box(root, 0, y * (h / 2 - 0.12), d / 2 + 0.05, w + 0.2, 0.34, 0.2, 0x6b5b4e)
  for (const x of [-1, 1]) box(root, x * (w / 2 - 0.1), 0, d / 2 + 0.05, 0.34, h, 0.2, 0x6b5b4e)
  // Ribbed steel back.
  const n = Math.round(w / 2.2)
  for (let i = 0; i <= n; i++) box(root, (i / n - 0.5) * w, 0, -d / 2 - 0.12, 0.2, h, 0.24, 0x7f7266)
  for (const y of [-0.3, 0, 0.3]) box(root, 0, y * h, -d / 2 - 0.2, w, 0.16, 0.16, 0x7f7266)
}
function northEnd(root, { m }) {
  // Party deck above the last rows carries the big board.
  box(root, 0, 14.75, -61.2, 33, 0.4, 5.6, m.concrete)
  box(root, 0, 15.35, -58.5, 33, 0.8, 0.16, tan)
  for (const y of [15.9, 16.1]) box(root, 0, y, -58.5, 33, 0.04, 0.04, rail)
  for (let i = 0; i <= 8; i++) {
    const x = -15.6 + i * 3.9
    box(root, x, 12.6, -60.6, 0.5, 4.2, 0.5, m.concrete)
    rod(root, [x, 12.4, -60.6], [x, 14.6, -63.4], 0.16, bronze, 0.16, 4)
  }
  box(root, 0, 12.4, -60.9, 31.6, 3.9, 0.2, m.brick)
  for (let i = 0; i < 8; i++) box(root, -13.65 + i * 3.9, RIM + 1.3, -61.03, 2.3, 2.5, 0.08, m.glass)
  const b = group(root, 0, 21.2, -62.6)
  board(b, m, 31.8, 11.2, 1.5)
  for (let i = -3; i <= 3; i++) {
    rod(root, [i * 4.6, 15, -63.8], [i * 4.6, 25, -63.5], 0.16, bronze, 0.12, 5)
  }
  for (let i = 0; i < 7; i++) {
    const x = -13.5 + i * 4.5
    cyl(root, x, 15.4, -60, 0.45, 0.45, 0.06, 0xd6d0c4, 14)
    cyl(root, x, 15.2, -60, 0.05, 0.05, 0.42, rail, 6)
  }
  finish(root)
}
function southEnd(root, { m, ground, name }) {
  const both = (mat) => { const q = mat.clone(); q.side = T.DoubleSide; return q }
  const g = new Sheet(both(m.brick)), slab = new Sheet(both(m.concrete))
  // On the mapped outline, which is also the collision line.
  const line = [
    [[-44.4, 35], [-44, 43.6], [-40, 51.8], [-32.2, 58.8], [-28.6, 62.2], [-22.4, 64.7]],
    [[43.4, 35], [42.8, 44.2], [35.6, 55], [28.6, 60.2], [27, 62.8], [20.6, 65]],
  ]
  line.forEach((pts, side) => {
    const out = side ? 1 : -1, all = []
    for (let i = 1; i < pts.length; i++) for (let k = 0; k < 4; k++) all.push(blend(pts[i - 1], pts[i], k / 4))
    all.push(pts.at(-1))
    // Mitred outward direction at every corner, so the walkway has no gaps.
    const normal = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [((b[1] - a[1]) / l) * out, ((a[0] - b[0]) / l) * out] }
    const corner = all.map((p, i) => {
      const a = i ? normal(all[i - 1], p) : normal(p, all[1]), b = i < all.length - 1 ? normal(p, all[i + 1]) : a
      const x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z), k = Math.min(1.25, 2 / l)
      return [(x / l) * k, (z / l) * k]
    })
    for (let i = 1; i < all.length; i++) {
      const a = all[i - 1], b = all[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = normal(a, b), na = corner[i - 1], nb = corner[i]
      const ya = Math.min(ground(...a), ground(...b)) - 0.6
      if (ya > RIM - 0.9) continue
      g.wall(a, b, ya, RIM - 0.1, 0xffffff, 1)
      const mid = blend(a, b, 0.5), q = group(root, mid[0], 0, mid[1])
      q.rotation.y = Math.atan2(n[0], n[1])
      const gy = ground(...mid), open = RIM - gy
      if (open > 3.4) {
        // Gates, service doors and windows in a regular bay, with a pale base course.
        const door = i % 3 === 1
        box(q, 0, gy + (door ? 1.1 : 1.6), 0.02, l * 0.62, door ? 2.2 : 1.3, 0.16, door ? 0x5c4a40 : m.glass)
        box(q, 0, gy + (door ? 2.3 : 2.4), 0.08, l * 0.7, 0.2, 0.3, cream)
        if (door) for (const x of [-0.26, 0, 0.26]) box(q, x * l, gy + 1.05, 0.12, 0.05, 2.05, 0.05, 0xa49382)
      }
      box(q, l / 2, (ya + RIM) / 2, 0.06, 0.5, RIM - ya, 0.36, tan)
      // Concourse walkway cantilevers over the plaza where there is a full storey of headroom.
      const reach = 4.6, far = [mid[0] + n[0] * reach, mid[1] + n[1] * reach]
      if (Math.max(gy, ground(...far)) < 7.9) {
        const p = [a, b, [b[0] + nb[0] * reach, b[1] + nb[1] * reach], [a[0] + na[0] * reach, a[1] + na[1] * reach]]
        slab.slab(p, RIM - 0.42, RIM + 0.02, 0xffffff)
        slab.wall(p[2], p[3], RIM - 0.62, RIM + 0.82, 0xffffff)
        slab.wall([p[2][0] - nb[0] * 0.24, p[2][1] - nb[1] * 0.24], [p[3][0] - na[0] * 0.24, p[3][1] - na[1] * 0.24], RIM, RIM + 0.82, 0xffffff)
        box(q, 0, RIM + 0.87, reach - 0.12, l * 1.05, 0.1, 0.36, cream)
        const arm = box(q, l / 2, RIM - 0.9, reach * 0.42, 0.34, 0.4, reach * 0.86, m.concrete)
        arm.rotation.x = -0.2
      } else box(q, 0, RIM + 0.35, 0, l + 0.1, 0.9, 0.3, m.concrete)
    }
  })
  // Bridge between the last row of the south end and the athlete centre, above the service lane.
  box(root, -1, RIM - 0.2, 57.7, 38, 0.42, 4.3, m.concrete)
  box(root, -1, (RIM + 8.3) / 2, 55.55, 37, RIM - 8.3 + 1.6, 0.26, m.concrete)
  box(root, -1, RIM + 1.02, 55.55, 37, 0.1, 0.4, cream)
  g.add(root, 'Concourse brick')
  slab.add(root, 'Concourse walkway')
  // Two smaller boards angled to the field.
  for (const [u, w, a] of [[-24.6, 62, Math.PI - 0.36], [23.6, 62.2, Math.PI + 0.36]]) {
    const b = group(root, u, 19.6, w)
    b.rotation.y = a
    board(b, m, 10, 8.8, 1.6)
    for (const x of [-3.6, 0, 3.6]) box(b, x, -8.4, 0, 0.7, 8.4, 0.8, m.concrete)
    box(b, 0, -5.4, 0, 9.4, 0.3, 2.2, m.concrete)
  }
  const sign = group(root, -36.1, 0, 55.3)
  sign.rotation.y = -0.73
  lettering(sign, name, 0, RIM + 0.2, 4.72, 7.4, 0.72, '#4a2b23', '#e6d9be')
  finish(root)
}
// Bank of floodlights on a frame. `dir` is the side the lamps face along x.
function lamps(root, x, y, z, rowsN, cols, dx, tilt = 0.35) {
  for (let j = 0; j < rowsN; j++) for (let i = 0; i < cols; i++) {
    const l = group(root, x, y + j * 0.92, z + (i - (cols - 1) / 2) * 0.98)
    l.rotation.z = dx * (-Math.PI / 2 - tilt)
    cyl(l, 0, 0, 0, 0.4, 0.2, 0.42, 0x555a5e, 10)
    cyl(l, 0, 0.23, 0, 0.36, 0.36, 0.05, 0xf4f1e2, 10)
  }
}
function rack(root, x, z, y0, top, dir, len) {
  for (const k of [-1, -0.34, 0.34, 1]) {
    const w = z + k * (len / 2 - 0.4)
    rod(root, [x - dir * 0.3, y0 - 0.4, w], [x - dir * 0.3, top, w], 0.13, 0x777c7f, 0.1, 6)
    rod(root, [x - dir * 1.7, y0 - 0.2, w], [x - dir * 0.3, top - 1.6, w], 0.08, 0x777c7f, 0.08, 5)
  }
  for (const y of [top - 2.8, top - 1.9, top - 1, top - 0.1]) box(root, x - dir * 0.28, y, z, 0.12, 0.12, len, 0x777c7f)
  lamps(root, x + dir * 0.1, top - 2.35, z, 3, Math.round(len / 1), dir)
}
function mast(root, u, w, y0, top) {
  cyl(root, u, (y0 + top) / 2 - 0.4, w, 0.2, 0.42, top - y0 + 0.8, 0x8b8f91, 14)
  cyl(root, u, y0 + 0.2, w, 0.62, 0.7, 0.9, cast, 14)
  const head = group(root, u, 0, w)
  // The local x axis of the head points at the middle of the field.
  head.rotation.y = Math.atan2(w, -u)
  for (const y of [top - 3.4, top - 2.5, top - 1.6, top - 0.7]) box(head, 0, y, 0, 0.14, 0.12, 4.7, 0x777c7f)
  for (const k of [-1, 1]) box(head, 0, top - 2, k * 2.2, 0.12, 3, 0.12, 0x777c7f)
  lamps(head, 0.35, top - 2.95, 0, 4, 5, 1)
}
