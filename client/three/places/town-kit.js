import { fine } from '../detail.js'
import * as T from 'three'
import { texture } from '../geometry.js'
import { glazed, weathered } from '../surfaces.js'
import { contains } from '../../geo/navigation.js'
import { rng } from '../../core/config.js'
// A small mesh writer for street-level detail. Parts go straight into one buffer per material
// and per CELL-sized tile, so a whole street costs a few draw calls and is culled by tile.
const CELL = 80
export const area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y }, 0)) / 2
export const centre = (r) => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length]
// Wall frames: x runs along the wall, y up, z out of the wall.
export const frame = (ox, oy, oz, nx, nz) => ({ ox, oy, oz, ux: nz, uz: -nx, nx, nz })
export const turned = (x, y, z, angle) => frame(x, y, z, Math.sin(angle), Math.cos(angle))
export const at = (f, x, y, z) => [f.ox + f.ux * x + f.nx * z, f.oy + y, f.oz + f.uz * x + f.nz * z]
export const shift = (f, x, y, z) => { const [ox, oy, oz] = at(f, x, y, z); return { ...f, ox, oy, oz } }
export const spin = (f, a) => { const c = Math.cos(a), s = Math.sin(a); return frame(f.ox, f.oy, f.oz, f.nx * c + f.ux * s, f.nz * c + f.uz * s) }

let shared
function sheets(m) {
  if (shared) return shared
  const stucco = texture(256, 256, (c) => {
    const r = rng(91)
    c.fillStyle = '#f4f2ee'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#ffffff30' : '#6b5a4a16'; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 2) }
  })
  stucco.wrapS = stucco.wrapT = T.RepeatWrapping
  // Four rooms seen through glass. Left half is the daytime reflection, the glow map is the room.
  const rooms = texture(256, 256, (c) => {
    const r = rng(12)
    for (let i = 0; i < 4; i++) {
      const x = (i % 2) * 128, y = (i >> 1) * 128
      c.fillStyle = ['#ffd894', '#f3c27a', '#ffe7bd', '#e8b06c'][i]; c.fillRect(x, y, 128, 128)
      c.fillStyle = '#6d4a2c70'; c.fillRect(x, y + 92, 128, 36)
      for (let k = 0; k < 7; k++) { c.fillStyle = '#4a2f2080'; c.fillRect(x + r() * 108, y + 58 + r() * 34, 8 + r() * 18, 50) }
      c.fillStyle = '#fffbe8'; for (let k = 0; k < 3; k++) c.fillRect(x + 18 + k * 40, y + 16, 14, 7)
      c.fillStyle = '#7a563a90'; if (i % 2) for (let k = 0; k < 9; k++) c.fillRect(x, y + k * 9, 128, 4)
    }
  })
  const std = (o) => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, ...o })
  const brick = std({ map: m.brick.map, bumpMap: m.brick.bumpMap, bumpScale: 0.02 })
  brick.color.setRGB(1.2, 1.24, 1.2)
  shared = {
    solid: std({ map: stucco }), brick,
    roof: std({ map: stucco, side: T.DoubleSide, roughness: 0.9 }),
    pane: std({ roughness: 0.14, metalness: 0.45, envMapIntensity: 1.25 }),
    lit: std({ roughness: 0.18, metalness: 0.4, envMapIntensity: 1.2, emissive: 0xffc98a, emissiveMap: rooms, emissiveIntensity: 0 }),
    glow: new T.MeshBasicMaterial({ vertexColors: true }),
  }
  for (const [k, v] of Object.entries(shared)) v.name = 'town ' + k
  for (const k of ['solid', 'brick', 'roof']) weathered(shared[k], 0.75)
  for (const k of ['pane', 'lit']) glazed(shared[k])
  return shared
}
export function night(day) {
  if (!shared) return
  shared.lit.emissiveIntensity = (1 - day) * 1.1
  shared.glow.color.setScalar(0.62 + (1 - day) * 1.5)
}
const col = new T.Color()
export class Kit {
  constructor(root, m, name, atlas, cell = CELL) {
    this.cell = cell
    this.root = root; this.mats = { ...sheets(m), sign: atlas?.mat }; this.name = name; this.tiles = new Map(); this.atlas = atlas
  }
  slot(kind, x, z) {
    const key = kind + Math.floor(x / this.cell) + '/' + Math.floor(z / this.cell)
    let b = this.tiles.get(key)
    if (!b) this.tiles.set(key, (b = { kind, pos: [], nor: [], uv: [], color: [], index: [] }))
    return b
  }
  // Corners anticlockwise seen from outside. uv: null for metric mapping, or [u0,v0,u1,v1].
  quad(kind, a, b, c, d, hex = 0xffffff, uv = null, shade = 1) {
    const s = this.slot(kind, a[0], a[2]), n = s.pos.length / 3
    const ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], fx = d[0] - a[0], fy = d[1] - a[1], fz = d[2] - a[2]
    let X = ey * fz - ez * fy, Y = ez * fx - ex * fz, Z = ex * fy - ey * fx
    const l = Math.hypot(X, Y, Z) || 1
    X /= l; Y /= l; Z /= l
    s.pos.push(...a, ...b, ...c, ...d)
    col.setHex(hex).multiplyScalar(shade)
    for (let i = 0; i < 4; i++) { s.nor.push(X, Y, Z); s.color.push(col.r, col.g, col.b) }
    if (uv) s.uv.push(uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3])
    else {
      const k = kind === 'brick' ? 1.85 : 3
      for (const p of [a, b, c, d]) Math.abs(Y) > 0.7 ? s.uv.push(p[0] / k, p[2] / k) : s.uv.push((Math.abs(Z) > Math.abs(X) ? p[0] : p[2]) / k, p[1] / k)
    }
    s.index.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  // Upright panel facing out of the frame, centred on x, standing on y.
  panel(kind, f, x, y, z, w, h, hex, uv = null) {
    const l = x - w / 2, r = x + w / 2
    this.quad(kind, at(f, l, y, z), at(f, r, y, z), at(f, r, y + h, z), at(f, l, y + h, z), hex, uv)
  }
  // Box centred on x and z, standing on y. The hidden back and underside are optional.
  box(kind, f, x, y, z, w, h, d, hex, { back = false, under = true } = {}) {
    const l = x - w / 2, r = x + w / 2, t = y + h, i = z - d / 2, o = z + d / 2, P = (a, b, c) => at(f, a, b, c)
    this.quad(kind, P(l, y, o), P(r, y, o), P(r, t, o), P(l, t, o), hex)
    this.quad(kind, P(r, y, o), P(r, y, i), P(r, t, i), P(r, t, o), hex)
    this.quad(kind, P(l, y, i), P(l, y, o), P(l, t, o), P(l, t, i), hex)
    this.quad(kind, P(l, t, o), P(r, t, o), P(r, t, i), P(l, t, i), hex)
    if (under) this.quad(kind, P(l, y, i), P(r, y, i), P(r, y, o), P(l, y, o), hex)
    if (back) this.quad(kind, P(r, y, i), P(l, y, i), P(l, t, i), P(r, t, i), hex)
  }
  // Prism between two world points, for poles, wires, legs and frames.
  bar(kind, a, b, w, hex, n = 4) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1
    let u = Math.abs(d[1]) / l > 0.95 ? [1, 0, 0] : [d[2] / l, 0, -d[0] / l]
    const ul = Math.hypot(...u); u = u.map((v) => v / ul)
    const v = [(u[1] * d[2] - u[2] * d[1]) / l, (u[2] * d[0] - u[0] * d[2]) / l, (u[0] * d[1] - u[1] * d[0]) / l]
    const ring = (p, k) => { const t = ((k + 0.5) / n) * Math.PI * 2, c = Math.cos(t) * w, s = Math.sin(t) * w; return [p[0] + u[0] * c + v[0] * s, p[1] + u[1] * c + v[1] * s, p[2] + u[2] * c + v[2] * s] }
    for (let k = 0; k < n; k++) this.quad(kind, ring(a, k + 1), ring(a, k), ring(b, k), ring(b, k + 1), hex)
  }
  // Upright round post or drum with a top.
  drum(kind, x, y, z, r, h, hex, n = 12, top = r) {
    const p = (k, R, Y) => { const t = (k / n) * Math.PI * 2; return [x + Math.sin(t) * R, Y, z + Math.cos(t) * R] }
    for (let k = 0; k < n; k++) {
      this.quad(kind, p(k, r, y), p(k + 1, r, y), p(k + 1, top, y + h), p(k, top, y + h), hex)
      if (k % 2 === 0 && top > 0.01) this.quad(kind, [x, y + h, z], p(k, top, y + h), p(k + 1, top, y + h), p(k + 2, top, y + h), hex)
    }
  }
  sign(f, name, x, y, z, w, h) { this.panel('sign', f, x, y, z, w, h, 0xffffff, this.atlas.at(name)) }
  // Flat roof over a polygon with holes.
  cap(kind, rings, y, hex) {
    const contours = rings.map((r) => r.map(([x, z]) => new T.Vector2(x, z))), all = contours.flat()
    const s = this.slot(kind, ...rings[0][0]), n = s.pos.length / 3
    col.setHex(hex)
    for (const p of all) { s.pos.push(p.x, y, p.y); s.nor.push(0, 1, 0); s.uv.push(p.x / 3, p.y / 3); s.color.push(col.r, col.g, col.b) }
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(contours[0], contours.slice(1))) {
      const up = (all[b].x - all[a].x) * (all[c].y - all[a].y) - (all[b].y - all[a].y) * (all[c].x - all[a].x) < 0
      s.index.push(n + a, n + (up ? b : c), n + (up ? c : b))
    }
  }
  flush(shadow = ['solid', 'brick', 'roof']) {
    const out = []
    for (const s of this.tiles.values()) {
      if (!s.index.length) continue
      const g = new T.BufferGeometry()
      for (const [k, v, n] of [['position', s.pos, 3], ['normal', s.nor, 3], ['color', s.color, 3], ['uv', s.uv, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(v, n))
      g.setIndex(s.index)
      const o = new T.Mesh(g, this.mats[s.kind])
      o.name = this.name + ' ' + s.kind
      o.castShadow = shadow.includes(s.kind); o.receiveShadow = s.kind !== 'glow'
      g.computeBoundingSphere()
      this.root.add(o); out.push(o)
    }
    this.tiles.clear()
    return out
  }
}
// Hide small detail far from the player. The haze covers the change.
export function nearOnly(meshes, reach) {
  let X = -1e9, Z = 0
  return (x, z) => {
    if (Math.hypot(x - X, z - Z) < 6) return
    X = x; Z = z
    for (const o of meshes) { const c = o.geometry.boundingSphere; o.visible = Math.hypot(c.center.x - x, c.center.z - z) - c.radius < reach }
  }
}
// One sheet for all lettering of a district, with a second map for what glows at night.
export class Atlas {
  constructor(size, entries) {
    this.cells = new Map()
    let x = 0, y = 0, row = 0
    for (const e of entries) {
      if (this.cells.has(e.id)) continue
      if (x + e.w > size) { x = 0; y += row; row = 0 }
      if (y + e.h > size) throw new Error('Sign sheet is full at ' + e.id)
      this.cells.set(e.id, { ...e, x, y }); x += e.w; row = Math.max(row, e.h)
    }
    // What glows at night is blurred by the air anyway, so it gets half the dots.
    const draw = (glow) => texture(size, size, (c) => {
      c.fillStyle = '#000'; c.fillRect(0, 0, size, size)
      for (const e of this.cells.values()) {
        if (glow && !e.glow) continue
        c.save(); c.beginPath(); c.rect(e.x, e.y, e.w, e.h); c.clip(); c.translate(e.x, e.y)
        if (glow) c.globalAlpha = e.glow
        e.paint(c, e.w, e.h); c.restore()
      }
    }, fine() * (glow ? 0.5 : 1))
    this.size = size
    const map = draw(false), lamp = draw(true)
    map.anisotropy = 8
    map.userData.final = lamp.userData.final = true
    this.mat = new T.MeshStandardMaterial({ map, emissiveMap: lamp, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: 0.7 })
    this.mat.name = 'town signs'
  }
  at(id) {
    const e = this.cells.get(id)
    if (!e) throw new Error('No sign ' + id)
    const s = this.size, i = 1.5
    return [(e.x + i) / s, 1 - (e.y + e.h - i) / s, (e.x + e.w - i) / s, 1 - (e.y + i) / s]
  }
  night(day) { this.mat.emissiveIntensity = 0.12 + (1 - day) * 1.25 }
}
// Parts of a facade -----------------------------------------------------------
export function windowAt(k, f, x, y, w, h, { trim = 0x2b2a2c, sill = 0, lit = false, cols = 2, rows = 1, glass = 0x4b6675, z = 0 } = {}) {
  k.panel('solid', f, x, y - 0.06, z + 0.025, w + 0.14, h + 0.12, trim)
  if (lit) { const i = Math.floor(Math.abs(x * 7 + y * 3 + f.ox)) % 4, u = (i % 2) / 2, v = (i >> 1) / 2; k.panel('lit', f, x, y, z + 0.045, w, h, glass, [u + 0.01, v + 0.01, u + 0.49, v + 0.49]) }
  else k.panel('pane', f, x, y, z + 0.045, w, h, glass)
  for (let i = 1; i < cols; i++) k.panel('solid', f, x - w / 2 + (w * i) / cols, y, z + 0.065, 0.055, h, trim)
  for (let i = 1; i < rows; i++) k.panel('solid', f, x, y + (h * i) / rows, z + 0.065, w, 0.045, trim)
  if (sill) k.box('solid', f, x, y - 0.12, z + 0.06, w + 0.24, 0.09, 0.14, sill)
}
export function doorAt(k, f, x, w, h, { leaf = 0x5a2a2a, trim = 0xe9e0d0, glass = true, z = 0, double = w > 0.9 } = {}) {
  k.panel('solid', f, x, 0, z + 0.03, w + 0.2, h + 0.12, trim)
  const n = double ? 2 : 1
  for (let i = 0; i < n; i++) {
    const cx = x + (i - (n - 1) / 2) * (w / n), lw = w / n - 0.04
    k.panel('solid', f, cx, 0.02, z + 0.055, lw, h, leaf)
    if (glass) k.panel('lit', f, cx, h * 0.34, z + 0.075, lw * 0.68, h * 0.56, 0x3d5663, [0.01, 0.51, 0.49, 0.99])
    else for (const y of [0.12, 0.52]) k.panel('solid', f, cx, h * y, z + 0.07, lw * 0.6, h * 0.32, leaf === 0xf2ece0 ? 0xd9d0c0 : 0x3c2220)
    k.box('solid', f, cx + (i ? -1 : 1) * lw * 0.38, h * 0.42, z + 0.1, 0.03, 0.2, 0.05, 0xc9b07a)
  }
}
// Railing along x with posts and thin bars, or a solid lower panel.
export function railing(k, f, x, y, z, w, h, hex, { step = 0.16, fill = 0 } = {}) {
  k.box('solid', f, x, y + h - 0.05, z, w, 0.05, 0.05, hex)
  if (fill) { k.panel('roof', f, x, y + 0.06, z, w, h - 0.14, fill); return }
  k.box('solid', f, x, y + 0.06, z, w, 0.03, 0.03, hex)
  const n = Math.max(1, Math.round(w / step))
  for (let i = 0; i <= n; i++) k.panel('roof', f, x - w / 2 + (w * i) / n, y, z, i % 8 ? 0.022 : 0.05, h - 0.03, hex)
}
export function edges(rings, fn) {
  rings.forEach((ring) => ring.forEach((a, i) => {
    const d = ring[(i + 1) % ring.length], l = Math.hypot(d[0] - a[0], d[1] - a[1])
    if (l < 0.02) return
    let nx = (d[1] - a[1]) / l, nz = (a[0] - d[0]) / l
    const mx = (a[0] + d[0]) / 2, mz = (a[1] + d[1]) / 2
    let dir = -1
    if (contains(mx + nx * 0.06, mz + nz * 0.06, rings)) { nx = -nx; nz = -nz; dir = 1 }
    // Frame origin at the middle of the wall, so x runs from -l/2 to l/2.
    // dir is 1 when x also runs from the first corner to the second.
    fn(frame(mx, 0, mz, nx, nz), l, dir)
  }))
}
// Split a right-angled outline into at most `most` rectangles in its own axes.
export function rectangles(ring, most = 3) {
  let best = 0, turn = 0
  ring.forEach((a, i) => { const d = ring[(i + 1) % ring.length], l = Math.hypot(d[0] - a[0], d[1] - a[1]); if (l > best) { best = l; turn = Math.atan2(d[1] - a[1], d[0] - a[0]) } })
  const c = Math.cos(turn), s = Math.sin(turn), local = ring.map(([x, y]) => [x * c + y * s, y * c - x * s])
  const cuts = (k) => local.map((p) => p[k]).sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 0.35)
  const U = cuts(0), V = cuts(1)
  if (U.length > 12 || V.length > 12) { U.splice(1, U.length - 2); V.splice(1, V.length - 2) }
  const free = U.slice(1).map((u, i) => V.slice(1).map((v, j) => U.length === 2 && V.length === 2 || contains((u + U[i]) / 2, (v + V[j]) / 2, [local])))
  const out = []
  for (let n = 0; n < most; n++) {
    let top = 0, pick
    for (let i = 0; i < free.length; i++) for (let j = 0; j < V.length - 1; j++) for (let a = i; a < free.length; a++) for (let b = j; b < V.length - 1; b++) {
      const A = (U[a + 1] - U[i]) * (V[b + 1] - V[j])
      if (A <= top) continue
      let fits = true, fresh = 0
      for (let x = i; x <= a && fits; x++) for (let y = j; y <= b; y++) { if (free[x][y] === false) { fits = false; break } if (free[x][y] === true) fresh += (U[x + 1] - U[x]) * (V[y + 1] - V[y]) }
      if (fits && fresh > 3 && fresh > A * 0.35) { top = A; pick = [i, j, a, b] }
    }
    if (!pick) break
    const [i, j, a, b] = pick
    for (let x = i; x <= a; x++) for (let y = j; y <= b; y++) free[x][y] = 1
    const u = (U[i] + U[a + 1]) / 2, v = (V[j] + V[b + 1]) / 2
    out.push({ x: u * c - v * s, z: u * s + v * c, w: U[a + 1] - U[i], d: V[b + 1] - V[j], turn: -turn })
  }
  return out
}
// Hip or gable roof on a rectangle. pitch is rise over run.
export function pitched(k, r, y, hex, { eave = 0.32, pitch = 0.36, hip = true, wall = 0xd9c6a7, fascia = 0xe8dfd0, kind = 'roof', most = 9 } = {}) {
  const long = r.w >= r.d, f = turned(r.x, y, r.z, r.turn + (long ? 0 : Math.PI / 2))
  const L = (long ? r.w : r.d) / 2 + eave, D = (long ? r.d : r.w) / 2 + eave, rise = Math.min(most, D * pitch), drop = 0.13
  const cut = hip ? Math.min(D, L) : 0, P = (a, b, c) => at(f, a, b, c)
  const e = [P(-L, 0, D), P(L, 0, D), P(L, 0, -D), P(-L, 0, -D)], g = [P(-L + cut, rise, 0), P(L - cut, rise, 0)]
  k.quad(kind, e[0], e[1], g[1], g[0], hex)
  k.quad(kind, e[2], e[3], g[0], g[1], hex, null, 0.94)
  if (hip) { k.quad(kind, e[1], e[2], g[1], g[1], hex, null, 0.97); k.quad(kind, e[3], e[0], g[0], g[0], hex, null, 0.97) }
  else for (const s of [-1, 1]) { const x = s * (L - eave); k.quad('roof', P(x, 0, -s * -(D - eave)), P(x, 0, -s * (D - eave)), P(x, rise - eave * pitch, 0), P(x, rise - eave * pitch, 0), wall) }
  const lo = (p) => [p[0], p[1] - drop, p[2]]
  for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) % 4]; if (hip || i % 2 === 0) k.quad('solid', lo(a), lo(b), b, a, fascia) }
  k.quad('roof', lo(e[3]), lo(e[2]), lo(e[1]), lo(e[0]), fascia, null, 0.8)
  return rise
}
