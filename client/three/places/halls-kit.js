// Building kit for the residence halls. Walls take a style per side, and all solid detail is
// written straight into merged buffers, one mesh per material and complex.
import { fine } from '../detail.js'
import * as T from 'three'
import { geo } from '../../geo/tempe.js'
import { massing } from '../../geo/massing.js'
import { canopy } from '../../geo/planting.js'
import { Grid, blocked, contains, elevation, trees, benches, walkLamps } from '../../geo/navigation.js'
import { places } from '../../core/world.js'
import { mesh, painted, texture } from '../geometry.js'
import { facade } from '../facades.js'
import { weathered } from '../surfaces.js'
// Survey tiers that are cranes or masts caught by the scanner, not roofs: [building, height above which to drop].
for (const [id, top] of [[1319179371, 40], [1375169901, 12], [1019787158, 12], [1123501296, 30], [1125504589, 20], [958942938, 8]]) {
  const m = massing[geo.buildings.findIndex((b) => b[0] === id)]
  if (m) m[1] = m[1].filter((t) => t[0] < top)
}

const skins = new Map()
const skin = (style) => {
  if (!skins.has(style)) skins.set(style, facade(style))
  return skins.get(style)
}
// The buildings' own flat colour. Apart from the one vehicles use, so that only walls are patchy.
let plaster
const wallPaint = () => (plaster ??= weathered(painted.clone(), 0.55))
// Glass with a furnished, softly lit room behind it. It glows after dark.
let room
function lobby() {
  if (room) return room
  const map = texture(256, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0, '#6f6656'); g.addColorStop(0.2, '#8f8068'); g.addColorStop(0.62, '#5a5148'); g.addColorStop(1, '#3a332c')
    c.fillStyle = g; c.fillRect(0, 0, 256, 256)
    for (const [x, w] of [[24, 26], [108, 20], [196, 34]]) { c.fillStyle = '#ffe2a8'; c.fillRect(x, 22, w, 7) }
    c.fillStyle = '#7b4a34'; c.fillRect(150, 60, 70, 74); c.fillStyle = '#b89a72'; c.fillRect(20, 150, 92, 12); c.fillStyle = '#2c2723'; c.fillRect(30, 162, 8, 60); c.fillRect(96, 162, 8, 60)
    c.fillStyle = '#9fb4bd55'; c.beginPath(); c.moveTo(0, 0); c.lineTo(120, 0); c.lineTo(40, 256); c.lineTo(0, 256); c.fill()
  })
  room = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffc98a, emissiveIntensity: 0.1, roughness: 0.2, metalness: 0.1 })
  return room
}
export const nightfall = (day) => {
  for (const s of skins.values()) s.emissiveIntensity = (1 - day) * 1.05
  if (room) room.emissiveIntensity = 0.1 + (1 - day) * 1.5
}

// One canvas carries every sign of the halls and the campus: four columns of 64 slots.
const SLOTS = 256
export const labels = new Map()
let board
function label(text, fg, bg) {
  if (!board) {
    board = new T.MeshBasicMaterial({ map: texture(2048, 4096, (c) => { c.fillStyle = '#333'; c.fillRect(0, 0, 2048, 4096) }, fine()) })
    board.map.userData.final = true
  }
  const key = text + fg + bg
  if (!labels.has(key)) {
    if (labels.size >= SLOTS) throw new Error('No room left on the sign sheet for ' + text)
    const n = labels.size, c = board.map.image.getContext('2d'), x = (n % 4) * 512, y = (n >> 2) * 64
    c.fillStyle = bg; c.fillRect(x, y, 512, 64)
    c.fillStyle = fg; c.font = 'bold 42px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText(text, x + 256, y + 34, 484)
    labels.set(key, [(x + 2) / 2048, 1 - (y + 62) / 4096, (x + 510) / 2048, 1 - (y + 2) / 4096])
  }
  return labels.get(key)
}
// Display names stay in world.js. Only the directory prefixes and wing letters are dropped.
export const nameOf = (id) => {
  const s = places.find((p) => p.id === id)
  return s ? s.name.replace(/^Hav- |^Barrett College |^.* \/ /g, '').replace(/ \([^)]*\)$/, '').replace(/^Mcc/, 'McC') : ''
}
export const place = (id) => places.find((p) => p.id === id)

// Distance to the nearest mapped path or road edge, so nothing is set down on a route.
// Index segment bounds once instead of testing every street for each post and table.
let routes
function nearbyRoutes(x, z, radius) {
  if (!routes || radius > routes.radius) {
    const grid = new Grid(), pad = Math.max(radius, 2)
    for (const [, w, , pts] of geo.lines) if (w > 0) for (let i = 1; i < pts.length; i++) {
      const ends = [pts[i - 1], pts[i]]
      grid.add([ends[0], ends[1], w], ends, w / 2 + pad + 0.25)
    }
    routes = { grid, radius: pad }
  }
  return routes.grid.at(x, z)
}
export function clear(x, z, r) {
  for (let i = 0; i < 8; i++) if (blocked({ x: x + r * Math.cos(i * 0.785), y: z + r * Math.sin(i * 0.785) })) return false
  if (blocked({ x, y: z })) return false
  if (trees.some((t) => Math.hypot(t.x - x, t.y - z) < r + 0.5) || benches.some((b) => Math.hypot(b.x - x, b.y - z) < r + 0.8)) return false
  if (canopy.some((t) => Math.abs(t[0] - x) < r + 0.35 && Math.abs(t[1] - z) < r + 0.35)) return false
  if (walkLamps.some(([a, b]) => Math.hypot(a - x, b - z) < r + 0.4) || places.some((s) => Math.hypot(s.x - x, s.y - z) < r + 1.3)) return false
  for (const [[a, b], [c, d], w] of nearbyRoutes(x, z, r)) {
    const reach = w / 2 + r + 0.25
    if (Math.min(a, c) - reach > x || Math.max(a, c) + reach < x || Math.min(b, d) - reach > z || Math.max(b, d) + reach < z) continue
    const u = c - a, v = d - b, t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
    if (Math.hypot(x - a - t * u, z - b - t * v) < reach) return false
  }
  return true
}

// True where a neighbouring building stands right in front of this part of the wall.
const walled = (e, u) => {
  const x = e.a[0] + e.t[0] * u + e.n[0] * 0.7, z = e.a[1] + e.t[1] * u + e.n[1] * 0.7
  return geo.buildings.some(([, r]) => Math.abs(r[0][0][0] - x) < 110 && Math.abs(r[0][0][1] - z) < 110 && contains(x, z, r))
}
const tint = new T.Color()
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
export class Kit {
  constructor(name, m) { this.name = name; this.m = m; this.bins = new Map(); this.edges = [] }
  bin(key) {
    if (!this.bins.has(key)) this.bins.set(key, { pos: [], nor: [], uv: [], col: [], index: [] })
    return this.bins.get(key)
  }
  // Share corners within a face only. Adjacent faces can have different normals and UVs.
  quad(key, a, b, c, d, hex, uv = [0, 0, 1, 1], shade = 1) {
    const q = this.bin(key), first = q.pos.length / 3
    const u = add(c, a, -1), v = add(d, b, -1)
    const x = u[1] * v[2] - u[2] * v[1], y = u[2] * v[0] - u[0] * v[2], z = u[0] * v[1] - u[1] * v[0]
    const length = Math.hypot(x, y, z) || 1
    q.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
    q.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2])
    if (key !== 'paint') {
      if (uv.length === 8) q.uv.push(...uv)
      else {
        const [s, t, S, W] = uv
        q.uv.push(s, t, S, t, S, W, s, W)
      }
    }
    tint.setHex(hex).multiplyScalar(shade)
    for (let i = 0; i < 4; i++) {
      q.nor.push(x / length, y / length, z / length)
      q.col.push(tint.r, tint.g, tint.b)
    }
  }
  // Box from a centre and three half axes (right-handed). faces: front, back, right, left, top, bottom.
  brick(o, X, Y, Z, hex, faces = 'fbrltu') {
    const P = (i, j, k) => add(add(add(o, X, i), Y, j), Z, k), f = (c) => faces.includes(c)
    if (f('f')) this.quad('paint', P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), hex)
    if (f('b')) this.quad('paint', P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), hex)
    if (f('r')) this.quad('paint', P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), hex)
    if (f('l')) this.quad('paint', P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), hex)
    if (f('t')) this.quad('paint', P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), hex)
    if (f('u')) this.quad('paint', P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), hex)
  }
  // Level box standing in plan at x, z, turned by a. y is its centre.
  box(x, y, z, w, h, d, hex, a = 0, faces) {
    const c = Math.cos(a), s = Math.sin(a)
    this.brick([x, y, z], [c * w / 2, 0, -s * w / 2], [0, h / 2, 0], [s * d / 2, 0, c * d / 2], hex, faces)
  }
  // Box in a wall frame: u along the wall, y above datum, w outward from the wall.
  on(e, u, y, w, su, sy, sw, hex, faces = 'frltu') {
    this.brick([e.a[0] + e.t[0] * u + e.n[0] * w, y, e.a[1] + e.t[1] * u + e.n[1] * w],
      [e.t[0] * su / 2, 0, e.t[1] * su / 2], [0, sy / 2, 0], [e.n[0] * sw / 2, 0, e.n[1] * sw / 2], hex, faces)
  }
  // Inclined bar lying in the wall plane.
  bar(e, u0, y0, u1, y1, w, thick, deep, hex, faces = 'ftu') {
    const du = u1 - u0, dy = y1 - y0, l = Math.hypot(du, dy) || 1, c = du / l, s = dy / l, u = (u0 + u1) / 2
    this.brick([e.a[0] + e.t[0] * u + e.n[0] * w, (y0 + y1) / 2, e.a[1] + e.t[1] * u + e.n[1] * w],
      [e.t[0] * c * l / 2, s * l / 2, e.t[1] * c * l / 2], [-e.t[0] * s * thick / 2, c * thick / 2, -e.t[1] * s * thick / 2],
      [e.n[0] * deep / 2, 0, e.n[1] * deep / 2], hex, faces)
  }
  pane(e, u, y, w, su, sy, key = 'glass') {
    const P = (i, j) => [e.a[0] + e.t[0] * (u + i * su / 2) + e.n[0] * w, y + j * sy / 2, e.a[1] + e.t[1] * (u + i * su / 2) + e.n[1] * w]
    this.quad(key, P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), 0xffffff)
  }
  sign(e, u, y, w, su, sy, text, fg = '#f6efe2', bg = '#3b3431') {
    if (!text) return
    const P = (i, j) => [e.a[0] + e.t[0] * (u + i * su / 2) + e.n[0] * w, y + j * sy / 2, e.a[1] + e.t[1] * (u + i * su / 2) + e.n[1] * w]
    this.quad('sign', P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), 0xffffff, label(text, fg, bg))
  }
  // The same, reading downwards on a blade wall.
  signDown(e, u, y, w, long, wide, text, fg, bg) {
    const P = (i, j) => [e.a[0] + e.t[0] * (u + i * wide / 2) + e.n[0] * w, y + j * long / 2, e.a[1] + e.t[1] * (u + i * wide / 2) + e.n[1] * w]
    this.quad('sign', P(-1, 1), P(-1, -1), P(1, -1), P(1, 1), 0xffffff, label(text, fg, bg))
  }
  // Surface of revolution from [radius, y] pairs, drawn from the bottom up.
  lathe(x, z, profile, hex, n = 28, turn = 0, key = 'paint') {
    for (let i = 0; i < n; i++) {
      const a = turn + (i * Math.PI * 2) / n, b = turn + ((i + 1) * Math.PI * 2) / n
      const P = (t, [r, y]) => [x + r * Math.sin(t), y, z + r * Math.cos(t)]
      for (let k = 1; k < profile.length; k++) {
        const p = profile[k - 1], q = profile[k]
        this.quad(key, P(a, p), P(b, p), P(b, q), P(a, q), Array.isArray(hex) ? hex[k - 1] : hex, [i / n * 8, 0, (i + 1) / n * 8, 1])
      }
    }
  }
  post(x, z, y0, y1, r, hex, n = 8) { this.lathe(x, z, [[r, y0], [r, y1], [0, y1]], hex, n) }
  cap(rings, y, hex) {
    const shapes = rings.map((r) => r.map(([x, z]) => new T.Vector2(x, z))), all = shapes.flat(), q = this.bin('paint')
    tint.setHex(hex)
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(shapes[0], shapes.slice(1))) for (const i of (all[b].x - all[a].x) * (all[c].y - all[a].y) > (all[b].y - all[a].y) * (all[c].x - all[a].x) ? [a, c, b] : [a, b, c]) {
      q.index.push(q.pos.length / 3)
      q.pos.push(all[i].x, y, all[i].y); q.nor.push(0, 1, 0); q.col.push(tint.r, tint.g, tint.b)
    }
  }
  wall(e, y0, y1, style, hex, { base = y0, floor = 2.3, shade = 1 } = {}) {
    if (y1 <= y0 + 0.01) return
    const row = (y) => (style === 'flat' ? 0 : (y - base) / floor / 4), P = (p, y) => [p[0], y, p[1]]
    this.quad(style === 'flat' ? 'paint' : 'skin ' + style, P(e.a, y0), P(e.d, y0), P(e.d, y1), P(e.a, y1), hex, [0, row(y0), e.bays / 4, row(y1)], shade)
  }
  // Sides of a ring with outward normals. t runs left to right for someone facing the wall.
  sides(rings, bay = 1.79) {
    return rings.flatMap((ring, j) => ring.map((p, i) => {
      let a = p, d = ring[(i + 1) % ring.length]
      const l = Math.hypot(a[0] - d[0], a[1] - d[1]) || 0.01
      let t = [(d[0] - a[0]) / l, (d[1] - a[1]) / l]
      if (contains((a[0] + d[0]) / 2 - t[1] * 0.08, (a[1] + d[1]) / 2 + t[0] * 0.08, rings)) { [a, d] = [d, a]; t = [-t[0], -t[1]] }
      return { a, d, l, t, n: [-t[1], t[0]], i, ring: j, bays: Math.max(1, Math.round(l / bay)), mid: [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2] }
    }))
  }
  // Raise one building on its measured roof heights. pick(side, level) names the wall system:
  // { style, wall, foot, footStyle, footWall }. foot counts storeys in another wall.
  raise(row, pick, { roof = 0xdcd7ce, plant = 0xb9b7b0, rim, main, tiers, floor: storey = 2.3, bay, high } = {}) {
    const [id, rings] = row, m = massing[geo.buildings.indexOf(row)], ground = rings.flat().map((p) => elevation(...p))
    const low = Math.min(...ground); high ??= Math.max(...ground)
    main ??= m?.[0] ?? high + row[2]; tiers ??= m?.[1] ?? []
    const n = Math.max(1, Math.round((main - high) / storey)), floor = Math.max(1.5, (main - high) / n), out = []
    const area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y }, 0))
    const face = (e, y0, y1, level) => {
      const p = pick(e, level), at = { base: high, floor }
      let from = y0
      if (p.foot && !level) { from = Math.min(y1, high + p.foot * floor); this.wall(e, y0, from, p.footStyle || p.style, p.footWall ?? p.wall, at) }
      this.wall(e, from, y1, p.style, p.wall, at)
      out.push(Object.assign(e, { id, y0, y1, from, floor, base: high, level, look: p, bw: e.l / e.bays }))
    }
    for (const e of this.sides(rings, bay)) {
      this.wall(e, low - 0.4, high, 'flat', pick(e, 0).footWall ?? pick(e, 0).wall, { shade: 0.7 })
      face(e, high, main, 0)
      this.parapet(e, main, rim ?? pick(e, 0).wall)
    }
    this.cap(rings, main, roof)
    const levels = [main, ...new Set(tiers.map((t) => t[0]))]
    for (const [top, shape] of tiers) {
      const from = levels[levels.indexOf(top) - 1], cover = area(shape[0]) / area(rings[0])
      const mech = cover < 0.16 || (cover < 0.5 && top - from < 2)
      for (const e of this.sides(shape, bay)) {
        if (mech) this.wall(e, from, top, 'flat', plant, { shade: 0.95 })
        else { face(e, from, top, top); this.parapet(e, top, rim ?? pick(e, top).wall) }
      }
      this.cap(shape, top, mech ? plant : roof)
    }
    this.edges.push(...out)
    return { id, rings, high, main, floor, storeys: n, edges: out }
  }
  parapet(e, y, hex) { this.on(e, e.l / 2, y + 0.14, -0.08, e.l, 0.34, 0.2, hex, 'fbt') }
  // The wall a visitor at x, z is looking at: closest exposed side within reach.
  facing(ids, x, z) {
    let best = null, d = Infinity
    for (const e of this.edges) {
      if (e.level || e.l < 2 || (ids && !ids.includes(e.id))) continue
      const u = (x - e.a[0]) * e.t[0] + (z - e.a[1]) * e.t[1], v = (x - e.a[0]) * e.n[0] + (z - e.a[1]) * e.n[1]
      const q = Math.min(e.l - 1.4, Math.max(1.4, u)), k = Math.hypot(u - q, v) + (v < 0 ? 40 : 0)
      if (k < d && !walled(e, q)) { d = k; best = [e, e.l < 2.8 ? e.l / 2 : q] }
    }
    return best
  }
  // Glazed lobby with double doors, canopy, name and lamps, set against the wall.
  entrance(e, u, { name = '', wide = 4.4, high = 2.15, frame = 0x34363a, canopy = 0x55504b, deep = 1.5, sign = {}, lamps = true, tone = 'lobby' } = {}) {
    wide = Math.min(wide, e.l - 0.3); u = Math.min(e.l - wide / 2 - 0.1, Math.max(wide / 2 + 0.1, u))
    const p = [e.a[0] + e.t[0] * u, e.a[1] + e.t[1] * u], y = Math.max(elevation(...p), elevation(p[0] + e.n[0] * deep, p[1] + e.n[1] * deep)) + 0.02
    this.on(e, u, y + high / 2, 0.03, wide, high, 0.12, frame)
    const n = Math.max(2, Math.round((wide - 1.9) / 1.05)), w = (wide - 1.86) / n
    for (let i = 0; i < n; i++) {
      const v = u + (i < n / 2 ? -wide / 2 + 0.03 + (i + 0.5) * w : wide / 2 - 0.03 - (n - i - 0.5) * w)
      this.pane(e, v, y + high / 2, 0.1, w - 0.07, high - 0.14, i % 2 ? 'glass' : tone)
    }
    for (const k of [-1, 1]) {
      this.pane(e, u + k * 0.44, y + 0.72, 0.1, 0.8, 1.36, tone)
      this.on(e, u + k * 0.44, y + 0.08, 0.13, 0.84, 0.13, 0.05, 0x8d8f90)
      this.on(e, u + k * 0.09, y + 0.72, 0.15, 0.035, 0.5, 0.05, 0xc9cbcb)
    }
    this.on(e, u, y + 1.45, 0.12, 1.8, 0.07, 0.07, frame)
    this.pane(e, u, y + (high + 1.48) / 2, 0.1, 1.7, high - 1.6, 'glass')
    if (canopy) {
      this.on(e, u, y + high + 0.08, deep / 2, wide + 0.5, 0.16, deep, canopy, 'frltu')
      this.on(e, u, y + high - 0.01, deep / 2, wide - 0.2, 0.02, deep * 0.5, 0xfff0cf, 'u')
      for (const k of [-1, 1]) this.brick([p[0] + e.t[0] * k * wide * 0.4 + e.n[0] * deep * 0.42, y + high + 0.55, p[1] + e.t[1] * k * wide * 0.4 + e.n[1] * deep * 0.42],
        [e.t[0] * 0.02, 0, e.t[1] * 0.02], [-e.n[0] * deep * 0.42, 0.45, -e.n[1] * deep * 0.42], [e.n[0] * 0.015, 0.015, e.n[1] * 0.015], frame, 'frltu')
    }
    if (name) {
      const s = sign.w || Math.min(wide + 0.4, 0.34 * name.length + 0.5), h = sign.h || s / 8, at = y + high + (sign.lift ?? 0.55)
      this.on(e, u, at, (sign.out ?? deep) - 0.03, s + 0.08, h + 0.08, 0.05, sign.edge || frame)
      this.sign(e, u, at, (sign.out ?? deep) + 0.005, s, h, name, sign.fg, sign.bg)
    }
    if (lamps) for (const k of [-1, 1]) {
      this.on(e, u + k * (wide / 2 + 0.28), y + 1.5, 0.08, 0.14, 0.36, 0.14, frame)
      this.pane(e, u + k * (wide / 2 + 0.28), y + 1.5, 0.16, 0.1, 0.28, 'lit')
    }
    return { e, u, y, p }
  }
  bench(x, z, a, hex = 0x8a6448, w = 1.5) {
    const y = elevation(x, z)
    this.box(x, y + 0.27, z, w, 0.06, 0.34, hex, a)
    for (const k of [-1, 1]) this.box(x + Math.cos(a) * k * w * 0.38, y + 0.12, z - Math.sin(a) * k * w * 0.38, 0.08, 0.26, 0.3, 0x3c3d3f, a)
  }
  planter(x, z, w, d, a, hex = 0x8f867b) {
    const y = elevation(x, z)
    this.box(x, y + 0.2, z, w, 0.44, d, hex, a, 'fbrlt')
    this.box(x, y + 0.43, z, w - 0.14, 0.02, d - 0.14, 0x5a4636, a, 't')
    for (let i = 0; i < Math.round(w / 0.4); i++) {
      const u = (i + 0.5) * 0.4 - w / 2 + 0.04, X = x + Math.cos(a) * u, Z = z - Math.sin(a) * u
      for (let k = 0; k < 4; k++) this.box(X, y + 0.58, Z, 0.03, 0.42 + (i % 3) * 0.1, 0.16, [0x6d8450, 0x83945a, 0x587048][(i + k) % 3], a + k * 0.8, 'fb')
    }
  }
  cafe(x, z, cloth, turn = 0) {
    const y = elevation(x, z)
    this.lathe(x, z, [[0.4, y + 0.44], [0.42, y + 0.47], [0, y + 0.475]], 0xd8d2c6, 12)
    this.post(x, z, y, y + (cloth ? 1.72 : 0.45), 0.028, 0x55585b, 5)
    this.lathe(x, z, [[0.24, y], [0.24, y + 0.03], [0, y + 0.03]], 0x55585b, 8)
    for (let i = 0; i < 4; i++) {
      const a = turn + (i * Math.PI) / 2, X = x + Math.sin(a) * 0.62, Z = z + Math.cos(a) * 0.62
      this.box(X, y + 0.27, Z, 0.26, 0.035, 0.26, 0x4b4d4f, a)
      this.box(X + Math.sin(a) * 0.13, y + 0.42, Z + Math.cos(a) * 0.13, 0.26, 0.26, 0.025, 0x4b4d4f, a, 'fb')
      for (const k of [-1, 1]) this.box(X + Math.cos(a) * k * 0.11, y + 0.13, Z - Math.sin(a) * k * 0.11, 0.022, 0.26, 0.2, 0x4b4d4f, a, 'rl')
    }
    if (cloth) this.lathe(x, z, [[0.98, y + 1.38], [0.98, y + 1.46], [0.06, y + 1.75], [0, y + 1.75]], cloth, 8, turn)
  }
  // Tables on a loose grid inside a plan rectangle, skipping routes, trunks, doors and walls.
  patio(x0, z0, x1, z1, cloth, { step = 2.6, max = 14 } = {}) {
    let n = 0
    const pick = Array.isArray(cloth) ? cloth : [cloth]
    for (let z = z0; z <= z1 + 0.01 && n < max; z += step) for (let x = x0; x <= x1 + 0.01 && n < max; x += step) {
      const X = x + 0.2 * Math.sin(x * 9 + z * 5), Z = z + 0.2 * Math.cos(x * 4 + z * 7)
      if (!clear(X, Z, 0.95)) continue
      this.cafe(X, Z, pick[n % pick.length], (x * 3 + z) % 1.5); n++
    }
    return n
  }
  // Flat shade roof on thin posts. Posts that would land on a route are left out.
  canopy(x0, z0, x1, z1, y, hex, { gap = 3, slats = 0, post = 0x6b6258 } = {}) {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, long = w > d
    this.box(x, y, z, w, 0.12, d, hex)
    if (slats) for (let i = 0; i <= (long ? w : d) / slats; i++)
      long ? this.box(x0 + i * slats, y + 0.11, z, 0.06, 0.1, d, hex, 0, 'fbrlt') : this.box(x, y + 0.11, z0 + i * slats, w, 0.1, 0.06, hex, 0, 'fbrlt')
    const n = Math.max(1, Math.round((long ? w : d) / gap))
    for (let i = 0; i <= n; i++) for (const k of [0, 1]) {
      const X = long ? x0 + 0.25 + ((w - 0.5) * i) / n : k ? x1 - 0.2 : x0 + 0.2, Z = long ? (k ? z1 - 0.2 : z0 + 0.2) : z0 + 0.25 + ((d - 0.5) * i) / n
      if (clear(X, Z, 0.08)) this.post(X, Z, elevation(X, Z) - 0.05, y, 0.075, post, 7)
    }
  }
  build(root) {
    let calls = 0, tris = 0
    for (const [key, { pos, nor, uv, col, index }] of this.bins) {
      const g = new T.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new T.Float32BufferAttribute(a, k))
      g.setIndex(index)
      f('position', pos, 3); f('normal', nor, 3)
      const wall = /^(skin |wall |win)/.test(key)
      if (key !== 'paint') f('uv', uv, 2)
      if (key === 'paint' || wall) f('color', col, 3)
      const mat = key === 'paint' ? wallPaint() : key.startsWith('skin ') ? skin(key.slice(5)) : key === 'sign' ? board : key === 'lobby' ? lobby() : this.m[key]
      const o = mesh(root, g, mat, 0, 0, 0)
      o.name = this.name + ' ' + key
      o.castShadow = key === 'paint' || wall
      calls++; tris += index.length / 3
    }
    this.bins.clear()
    return { name: this.name, calls, tris }
  }
}
export const find = (id) => geo.buildings.filter((b) => b[0] === id)
