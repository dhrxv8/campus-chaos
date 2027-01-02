// Wall system for the campus buildings: textured masonry, windows with real depth, curtain walls,
// recessed arcades, fins and shades, all described as data per side. EVERY SIZE IS IN METRES.
// One kit per building gives one mesh per material, so a building is drawn or culled as a whole.
import * as T from 'three'
import { geo } from '../../../geo/tempe.js'
import { massing } from '../../../geo/massing.js'
import { elevation } from '../../../geo/navigation.js'
import { rng } from '../../../core/config.js'
import { texture } from '../../geometry.js'
import { glazed, weathered } from '../../surfaces.js'
import { Kit } from '../halls-kit.js'
export const M = 1 / 1.6

// ---- materials: pale sheets, coloured by the building ----
const SPAN = {}, mats = {}
export function sheet(name, span, paint, params = {}) {
  SPAN[name] = span * M
  const map = texture(512, 512, (c) => { c.fillStyle = '#f2f0ec'; c.fillRect(0, 0, 512, 512); paint(c, rng(91 + name.length * 13)) })
  map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = 8
  return (mats['wall ' + name] = weathered(new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9, ...params })))
}
export const speck = (c, r, n, a) => { for (let i = 0; i < n; i++) { c.fillStyle = r() > 0.5 ? `rgba(255,250,240,${a})` : `rgba(60,40,30,${a})`; c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2) } }
export const course = (nx, ny, joint, spread, shift = 0.5) => (c, r) => {
  const w = 512 / nx, h = 512 / ny
  c.fillStyle = '#cfc6ba'; c.fillRect(0, 0, 512, 512)
  for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) {
    const x = (i + (j % 2) * shift) * w, v = 236 - r() * spread, k = r() * 8
    c.fillStyle = `rgb(${v},${v - k},${v - k * 1.4})`; c.fillRect(x + joint / 2, j * h + joint / 2, w - joint, h - joint)
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x + joint / 2, j * h + joint / 2, w - joint, 1.5)
    c.fillStyle = 'rgba(40,20,10,.2)'; c.fillRect(x + joint / 2, (j + 1) * h - joint / 2 - 1.5, w - joint, 1.5)
  }
  speck(c, r, 5000, 0.07)
}
export function wallMats() {
  if (mats.win) return mats
  // Longer repeat with staggered, even courses at the same brick size.
  sheet('brick', 3.9, course(16, 48, 1.2, 32))
  sheet('block', 3.2, course(8, 16, 2.2, 22))
  sheet('splitblock', 3.2, course(8, 16, 3, 58))
  sheet('tile', 2.4, course(4, 4, 3, 12, 0))
  sheet('stucco', 5, (c, r) => { speck(c, r, 26000, 0.06); for (let i = 0; i < 40; i++) { const x = r() * 512, y = r() * 512, g = c.createRadialGradient(x, y, 0, x, y, 90); g.addColorStop(0, 'rgba(120,95,70,.016)'); g.addColorStop(1, 'rgba(120,95,70,0)'); c.fillStyle = g; c.fillRect(0, 0, 512, 512) } })
  sheet('render', 4, (c, r) => { speck(c, r, 24000, 0.05) })
  sheet('concrete', 4.8, (c, r) => {
    for (const x of [0, 256]) for (const y of [0, 256]) {
      c.fillStyle = `rgba(81,64,47,${0.015 + r() * 0.052})`
      c.fillRect(x, y, 256, 256)
      for (let j = 0; j < 8; j++) {
        c.fillStyle = `rgba(62,51,42,${r() * 0.03})`
        c.fillRect(x + j * 32, y, 32, 256)
      }
    }
    speck(c, r, 22000, 0.07)
    for (const k of [0, 256]) { c.fillStyle = 'rgba(70,55,45,.3)'; c.fillRect(k, 0, 2.5, 512); c.fillRect(0, k, 512, 2.5); for (const q of [48, 208]) for (const t of [48, 208]) for (const o of [0, 256]) { c.beginPath(); c.arc(k + q, o + t, 3, 0, 7); c.fill() } }
  })
  sheet('aggregate', 3, (c, r) => { for (let i = 0; i < 9000; i++) { const v = 170 + r() * 80; c.fillStyle = `rgb(${v},${v - 8},${v - 18})`; c.beginPath(); c.arc(r() * 512, r() * 512, 1.5 + r() * 2.5, 0, 7); c.fill() } })
  sheet('panel', 3, (c, r) => { speck(c, r, 6000, 0.035); c.fillStyle = 'rgba(50,40,35,.42)'; for (const k of [0, 256]) { c.fillRect(k, 0, 3, 512); c.fillRect(0, k, 512, 3) } }, { roughness: 0.62, metalness: 0.1 })
  sheet('ribbed', 1.6, (c) => { for (let i = 0; i < 16; i++) { const g = c.createLinearGradient(i * 32, 0, i * 32 + 32, 0); g.addColorStop(0, '#8f8b86'); g.addColorStop(0.25, '#ffffff'); g.addColorStop(0.7, '#e6e3de'); g.addColorStop(1, '#8a8681'); c.fillStyle = g; c.fillRect(i * 32, 0, 32, 512) } }, { roughness: 0.5, metalness: 0.25 })
  sheet('perf', 0.9, (c) => { c.fillStyle = 'rgba(38,36,34,.78)'; for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { c.beginPath(); c.ellipse(i * 64 + 32 + (j % 2) * 32, j * 64 + 32, 21, 15, 0, 0, 7); c.fill() } }, { roughness: 0.6 })
  sheet('stone', 3.6, course(5, 9, 2, 46))
  // Windows: a 4 by 2 sheet of panes with sky, treetops and blinds. Some rooms light up at night.
  const night = texture(512, 256, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 512, 256); [[1, 0], [2, 1], [3, 0]].forEach(([i, j], k) => { c.fillStyle = ['#ffd694', '#ffe3b4', '#f7c479'][k]; c.fillRect(i * 128, j * 128, 128, 128) }) })
  const map = texture(1024, 512, (c) => {
    const r = rng(404)
    for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) {
      const x = i * 256, y = j * 256; c.save(); c.beginPath(); c.rect(x, y, 256, 256); c.clip()
      // Sky above, and below it the dark of what stands across the way, at its own height in each pane.
      // The strong split is what reads as glass from across a lawn; an even grey reads as card.
      const g = c.createLinearGradient(x, y, x, y + 256)
      g.addColorStop(0, '#b9d3ea'); g.addColorStop(0.45, '#90afc6'); g.addColorStop(1, '#5f7888')
      c.fillStyle = g; c.fillRect(x, y, 256, 256)
      const top = 96 + r() * 84, roofs = (i + j) % 3 === 2
      // Some panes face a low roofline across the way, with the trees standing in front of it.
      if (roofs) for (let at = 0, k = 0; at < 256; k++) {
        const wide = 56 + r() * 80, up = r() * 22 - 12
        c.fillStyle = ['rgba(92,86,80,.85)', 'rgba(74,84,92,.85)', 'rgba(104,88,76,.85)'][k % 3]; c.fillRect(x + at, y + top + up, wide, 256)
        c.fillStyle = 'rgba(160,178,192,.22)'
        for (let n = 10; n < wide - 10; n += 17) c.fillRect(x + at + n, y + top + up + 10, 7, 8)
        at += wide
      }
      // Each crown fades out at its rim, so the skyline reads as leaves at a distance rather than as
      // painted discs.
      const low = roofs ? 34 : 0
      c.fillStyle = '#2a363a'; c.fillRect(x, y + top + low + 18, 256, 256)
      const crown = (cx, cy, radius, rgb, most) => {
        const soft = c.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius * 1.4)
        soft.addColorStop(0, `rgba(${rgb},${most})`); soft.addColorStop(0.6, `rgba(${rgb},${most * 0.8})`); soft.addColorStop(1, `rgba(${rgb},0)`)
        c.fillStyle = soft; c.fillRect(cx - radius * 1.4, cy - radius * 1.4, radius * 2.8, radius * 2.8)
      }
      for (let k = 0; k < 30; k++) crown(x + k * 9 + r() * 10, y + top + low + 8 + r() * 20, 7 + r() * 13, ['42,54,58', '43,59,48', '49,66,52'][k % 3], 1)
      for (let k = 0; k < 14; k++) crown(x + r() * 256, y + top + low + 40 + r() * 80, 9 + r() * 14, ['52,74,48', '24,36,28', '84,100,80'][k % 3], 0.6)
      if (r() > 0.55) { c.fillStyle = 'rgba(214,205,186,.86)'; const h = 40 + r() * 90; c.fillRect(x, y, 256, h); c.fillStyle = 'rgba(110,96,78,.3)'; for (let k = 6; k < h; k += 9) c.fillRect(x, y + k, 256, 2) }
      c.fillStyle = 'rgba(12,20,28,.45)'; c.fillRect(x, y, 256, 12); c.fillRect(x, y, 9, 256)
      c.restore()
    }
  })
  mats.win = glazed(new T.MeshStandardMaterial({ map, vertexColors: true, emissiveMap: night, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.16, metalness: 0.25, envMapIntensity: 1.3 }))
  return mats
}
export const glow = (day) => { if (mats.win) mats.win.emissiveIntensity = (1 - day) * 1.1 }

const calmed = new Map()
function calm(hex) {
  if (!calmed.has(hex)) { const r = hex >> 16, g = (hex >> 8) & 255, b = hex & 255, l = 0.3 * r + 0.59 * g + 0.11 * b, f = (v) => Math.round((v + (l - v) * 0.3) * 0.96); calmed.set(hex, (f(r) << 16) | (f(g) << 8) | f(b)) }
  return calmed.get(hex)
}
// The film grade and the blue sky light push tan brick towards maroon. Photos show it warm even in shade.
const warmed = new Map()
function warm(hex) {
  if (!warmed.has(hex)) { const r = hex >> 16, g = (hex >> 8) & 255, b = hex & 255, t = Math.min(1, Math.max(0, (g / r - 0.52) / 0.12)), f = (v, k) => Math.min(255, Math.round(v * (1 + k * t))); warmed.set(hex, (f(r, 0.05) << 16) | (f(g, 0.12) << 8) | f(b, 0.13)) }
  return warmed.get(hex)
}
const shadeOf = new T.Color()
const roll = (a, b) => { const v = Math.sin(a * 91.7 + b * 47.3) * 43758.5; return v - Math.floor(v) }
export class Campus extends Kit {
  // Buildings such as Old Main register their own sheets while they build.
  // Keep the live sheet registry available even to the first instance.
  constructor(name, m) { super(name, Object.assign(Object.create(wallMats()), m)) }
  // Real walls are duller than the film grade makes them, so every colour is calmed here once.
  quad(key, a, b, c, d, hex, uv, shade) { super.quad(key, a, b, c, d, calm(key === 'wall brick' ? warm(hex) : hex), uv, shade) }
  tri(key, a, b, c, hex, uv, shade = 1) {
    const q = this.bin(key), u = b.map((v, i) => v - a[i]), v = c.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n)
    if (l < 1e-9) return
    const first = q.pos.length / 3
    q.index.push(first, first + 1, first + 2)
    shadeOf.setHex(calm(key === 'wall brick' ? warm(hex) : hex)).multiplyScalar(shade);
    [a, b, c].forEach((p, i) => { q.pos.push(...p); q.nor.push(n[0] / l, n[1] / l, n[2] / l); q.uv.push(...uv[i]); q.col.push(shadeOf.r, shadeOf.g, shadeOf.b) })
  }
  // Convex piece of a wall from [u, y] corners in units, anticlockwise from the front. Courses stay level.
  poly(e, pts, mat, hex, w = 0, shade = 1) {
    const s = SPAN[mat] || 1, key = SPAN[mat] ? 'wall ' + mat : mat, P = pts.map((p) => this.P(e, p[0], p[1], w)), t = pts.map((p) => [p[0] / s, p[1] / s])
    for (let i = 2; i < P.length; i++) this.tri(key, P[0], P[i - 1], P[i], hex, [t[0], t[i - 1], t[i]], shade)
  }
  // Convex roof plane from [x, y, z] corners in any order of turn. Rows run level, up the slope.
  slope(pts, mat, hex, shade = 1) {
    const s = SPAN[mat] || 1, key = SPAN[mat] ? 'wall ' + mat : mat, d = (i, j) => pts[i].map((v, k) => v - pts[j][k]), a = d(1, 0), b = d(pts.length - 1, 0)
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) || 1
    n = n.map((v) => v / l)
    const P = n[1] < 0 ? [...pts].reverse() : pts, up = n[1] < 0 ? n.map((v) => -v) : n, h = Math.hypot(up[0], up[2]) || 1, across = [up[2] / h, 0, -up[0] / h], rise = [-up[0] * up[1] / h, h, -up[2] * up[1] / h]
    const t = P.map((p) => [across, rise].map((v) => (p[0] * v[0] + p[1] * v[1] + p[2] * v[2]) / s))
    for (let i = 2; i < P.length; i++) this.tri(key, P[0], P[i - 1], P[i], hex, [t[0], t[i - 1], t[i]], shade)
  }
  P(e, u, y, w) { return [e.a[0] + e.t[0] * u + e.n[0] * w, y, e.a[1] + e.t[1] * u + e.n[1] * w] }
  // Flat piece of wall, u0..u1 along the side and y0..y1 up, standing w out from the wall line.
  face(e, u0, u1, y0, y1, mat, hex, w = 0, shade = 1) {
    if (u1 - u0 < 0.004 || y1 - y0 < 0.004) return
    const s = SPAN[mat]
    this.quad(s ? 'wall ' + mat : 'paint', this.P(e, u0, y0, w), this.P(e, u1, y0, w), this.P(e, u1, y1, w), this.P(e, u0, y1, w), hex, s ? [u0 / s, y0 / s, u1 / s, y1 / s] : [0, 0, 1, 1], shade)
  }
  glazed(e, u0, u1, y0, y1, w, tint, a = 0, b = 0) {
    const i = Math.floor(roll(u0 + e.a[0] + a, y0) * 4), j = roll(y0 + e.a[1], u0 + b) > 0.5 ? 1 : 0
    this.quad('win', this.P(e, u0, y0, w), this.P(e, u1, y0, w), this.P(e, u1, y1, w), this.P(e, u0, y1, w), tint, [(i + 0.02) / 4, (j + 0.02) / 2, (i + 0.98) / 4, (j + 0.98) / 2])
  }
  // Hole with reveals, glass, frame bars and a sill. All in units here, called by zone().
  hole(e, u0, u1, y0, y1, w, o) {
    const d = (o.in ?? 0.25) * M, mat = o.revealMat || 'paint', hex = o.reveal ?? 0xd9cdbb, q = (a, b, c, f, k) => this.quad('paint', a, b, c, f, hex, [0, 0, 1, 1], k), P = (u, y, v) => this.P(e, u, y, v)
    if (d > 0.02) {
      q(P(u0, y0, w), P(u0, y0, w - d), P(u0, y1, w - d), P(u0, y1, w), 0.92); q(P(u1, y0, w - d), P(u1, y0, w), P(u1, y1, w), P(u1, y1, w - d), 0.92)
      q(P(u0, y0, w), P(u1, y0, w), P(u1, y0, w - d), P(u0, y0, w - d), 1); q(P(u0, y1, w - d), P(u1, y1, w - d), P(u1, y1, w), P(u0, y1, w), 0.7)
    }
    const at = w - d + 0.012, f = (o.bar ?? 0.06) * M, fr = o.frame ?? 0x4a4642
    this.glazed(e, u0, u1, y0, y1, at - 0.01, o.tint ?? 0xffffff)
    const bar = (a, b, c, g) => this.on(e, (a + b) / 2, (c + g) / 2, at + 0.015, b - a, g - c, 0.05, fr, 'f')
    bar(u0, u0 + f, y0, y1); bar(u1 - f, u1, y0, y1); bar(u0, u1, y0, y0 + f); bar(u0, u1, y1 - f, y1)
    for (let i = 1; i < (o.cols || 1); i++) { const u = u0 + ((u1 - u0) * i) / o.cols; bar(u - f / 2, u + f / 2, y0, y1) }
    for (const t of o.rows || []) { const y = y0 + (y1 - y0) * t; bar(u0, u1, y - f / 2, y + f / 2) }
    if (o.panel) this.on(e, (u0 + u1) / 2, y0 + (y1 - y0) * o.panel.h / 2, at + 0.02, u1 - u0, (y1 - y0) * o.panel.h, 0.04, o.panel.hex, 'ft')
    if (o.sillHex !== undefined) this.on(e, (u0 + u1) / 2, y0 - 0.05, w + 0.06, u1 - u0 + 0.14, 0.11, 0.16, o.sillHex, 'frltu')
    if (o.hood) this.on(e, (u0 + u1) / 2, y1 + o.hood.h * M / 2, w + o.hood.out * M / 2, u1 - u0 + (o.hood.wider ?? 0.2) * M, o.hood.h * M, o.hood.out * M, o.hood.hex, 'frltu')
    if (o.cheeks) for (const u of [u0, u1]) this.on(e, u, (y0 + y1) / 2, w + o.cheeks.out * M / 2, o.cheeks.w * M, y1 - y0 + (o.cheeks.taller ?? 0.1) * M, o.cheeks.out * M, o.cheeks.hex, 'frltu')
  }
  // Where an open zone puts its bays: left margin, count and bay width, in units.
  bays(e, z) { const m = Math.min((z.margin ?? 0.6) * M, e.l * 0.2), n = z.count || Math.max(1, Math.round((e.l - 2 * m) / ((z.bay || 3) * M))); return { m, n, b: (e.l - 2 * m) / n } }
  // One height range of one side. z.type: solid, open, curtain, arcade. Extras work on every type.
  zone(e, y0, y1, z, w = 0) {
    if (y1 - y0 < 0.02) return
    const l = e.l, mat = z.mat || 'brick', hex = z.hex ?? 0xb0725a, type = z.type || 'solid'
    const rows = z.rows || Math.max(1, Math.round((y1 - y0) / ((z.storey || 3.9) * M))), h = (y1 - y0) / rows
    if (type === 'solid') this.face(e, 0, l, y0, y1, mat, hex, w)
    if (type === 'open') {
      const m = Math.min((z.margin ?? 0.6) * M, l * 0.2), n = z.count || Math.max(1, Math.round((l - 2 * m) / ((z.bay || 3) * M))), b = (l - 2 * m) / n
      const list = Array.isArray(z.win) ? z.win : [z.win || {}]
      for (let j = 0; j < rows; j++) {
        const a = y0 + j * h
        let from = 0, any = false
        const lo = a + (list[0].sill ?? 0.9) * M, hi = Math.min(a + h - 0.02, lo + (list[0].h ?? 1.8) * M)
        for (let i = 0; i < n; i++) {
          if (z.skip?.(i, j, n, rows, e)) continue
          for (const o of list) {
            const c = m + (i + 0.5 + (o.at || 0) + (z.shift?.(i, j) || 0)) * b, r = Math.min(b * 0.99, (o.w || 1.4) * M) / 2, L = a + (o.sill ?? 0.9) * M, H = Math.min(a + h - 0.02, L + (o.h ?? 1.8) * M)
            const u0 = Math.max(0.02, c - r), u1 = Math.min(l - 0.02, c + r)
            if (u1 - u0 < 0.1 || u0 < from) continue
            this.face(e, from, u0, lo, hi, mat, hex, w)
            if (L > lo) this.face(e, u0, u1, lo, L, mat, hex, w)
            if (H < hi) this.face(e, u0, u1, H, hi, mat, hex, w)
            this.hole(e, u0, u1, Math.max(L, lo), Math.min(H, hi), w, o); from = u1; any = true
          }
        }
        if (!any) { this.face(e, 0, l, a, a + h, mat, hex, w); continue }
        this.face(e, from, l, lo, hi, mat, hex, w)
        this.face(e, 0, l, a, lo, z.spandrel?.mat || mat, z.spandrel?.hex ?? hex, w); this.face(e, 0, l, hi, a + h, z.spandrel?.mat || mat, z.spandrel?.hex ?? hex, w)
      }
    }
    if (type === 'curtain') {
      const n = Math.max(1, Math.round(l / ((z.col || 1.5) * M))), b = l / n, frame = z.frame ?? 0x5b5f61, out = (z.out ?? 0.12) * M, mw = (z.mw ?? 0.07) * M
      for (let j = 0; j < rows; j++) {
        const a = y0 + j * h, s = z.spandrel ? z.spandrel.h * M : 0
        if (s) this.face(e, 0, l, a, a + s, z.spandrel.mat || 'paint', z.spandrel.hex, w + 0.01)
        for (let i = 0; i < n; i++) this.glazed(e, i * b, (i + 1) * b, a + s, a + h, w, z.tint ?? 0xffffff, i, j)
        this.on(e, l / 2, a + s, w + out / 2, l, mw, out, frame, 'ftu')
        for (const t of z.lines || []) this.on(e, l / 2, a + s + (h - s) * t, w + out / 2, l, mw, out, frame, 'ftu')
      }
      for (let i = 0; i <= n; i++) this.on(e, Math.min(l - mw / 2, Math.max(mw / 2, i * b)), (y0 + y1) / 2, w + out / 2, mw, y1 - y0, out, frame, 'frl')
      this.on(e, l / 2, y1 - mw / 2, w + out / 2, l, mw, out, frame, 'ftu')
    }
    if (type === 'arcade') {
      const d = Math.min((z.in ?? 2.5) * M, 6), c = z.col || {}, n = Math.max(1, Math.round(l / ((c.every || 6) * M))), cw = (c.w || 0.6) * M, cd = (c.d || c.w || 0.6) * M, lintel = (z.lintel ?? 0.4) * M
      // open: 'l', 'r' or 'lr' leaves that end without a side wall, for a corner that hangs free.
      const gap = (s) => (z.open || '').includes(s) ? d : 0, from = gap('l'), run = l - from - gap('r')
      if (run > 0.05) this.zone(from || run < l ? { ...e, a: [e.a[0] + e.t[0] * from, e.a[1] + e.t[1] * from], l: run } : e, y0, y1, { type: 'curtain', ...z.back }, w - d)
      this.quad('paint', this.P(e, 0, y1, w - d), this.P(e, l, y1, w - d), this.P(e, l, y1, w), this.P(e, 0, y1, w), z.soffit ?? 0xd8cbb8, [0, 0, 1, 1], 0.8)
      this.face(e, 0, l, y1 - lintel, y1, mat, hex, w)
      for (let i = 0; i <= n; i++) {
        const u = Math.min(l - cw / 2, Math.max(cw / 2, (i * l) / n)), hx = c.hex ?? hex
        if (c.round) { const p = this.P(e, u, 0, w - cd / 2); this.lathe(p[0], p[2], [[cw / 2, y0 - 0.1], [cw / 2, y1 - lintel]], hx, 12) }
        else this.on(e, u, (y0 + y1 - lintel) / 2, w - cd / 2, cw, y1 - y0 - lintel, cd, hx, 'fbrl')
        if (z.arch && i < n) { // spandrel of a round arch between two columns
          const a = u + cw / 2, b = Math.min(l - cw / 2, ((i + 1) * l) / n) - cw / 2, R = (b - a) / 2, top = y1 - lintel, N = 10
          for (let k = 0; k < N; k++) { const f = (t) => [a + R - R * Math.cos((t / N) * Math.PI), top - R + R * Math.sin((t / N) * Math.PI)], [p, q] = [f(k), f(k + 1)]; this.quad('paint', this.P(e, p[0], p[1], w), this.P(e, q[0], q[1], w), this.P(e, q[0], top, w), this.P(e, p[0], top, w), hx) }
        }
      }
      for (const u of [0, l]) if (!gap(u ? 'r' : 'l')) this.quad('paint', this.P(e, u, y0, w - d), this.P(e, u, y0, w), this.P(e, u, y1, w), this.P(e, u, y1, w - d), hex, [0, 0, 1, 1], 0.9), this.quad('paint', this.P(e, u, y0, w), this.P(e, u, y0, w - d), this.P(e, u, y1, w - d), this.P(e, u, y1, w), hex, [0, 0, 1, 1], 0.9)
    }
    for (const f of [z.fins || []].flat()) {
      const n = Math.max(1, Math.round((l - 2 * (f.margin || 0) * M) / (f.every * M))), a = (f.margin || 0) * M, fy0 = y0 + (f.from || 0) * M, fy1 = y1 + (f.over || 0) * M
      for (let i = f.half ? 0.5 : 0; i <= n; i++) if (!f.skip?.(i, n)) this.on(e, Math.min(l - f.w * M / 2, Math.max(f.w * M / 2, a + (i * (l - 2 * a)) / n)), (fy0 + fy1) / 2, w + f.out * M / 2, f.w * M, fy1 - fy0, f.out * M, f.hex, 'frlt')
    }
    for (const f of [z.bands || []].flat()) {
      const put = (y) => this.on(e, l / 2, y, w + f.out * M / 2, l + (f.over || 0) * M, f.h * M, f.out * M, f.hex, 'frltu')
      if (f.at === 'top') put(y1 - f.h * M / 2); else if (f.at === 'base') put(y0 + f.h * M / 2); else for (let j = f.first || 0; j <= rows - (f.last || 0); j++) put(Math.min(y1 - f.h * M / 2, Math.max(y0 + f.h * M / 2, y0 + j * h + (f.lift || 0) * M)))
    }
    if (z.louvres) { const v = z.louvres, n = Math.round((y1 - y0) / (v.every * M)); for (let j = 0; j <= n; j++) this.on(e, l / 2, y0 + (j * (y1 - y0)) / n, w + v.gap * M + v.out * M / 2, l, v.h * M, v.out * M, v.hex, 'frltu') }
  }
  // Raise a surveyed building. zones(side, level) returns one zone or a list from the ground up;
  // each takes h (metres) or storeys, and exactly one may take neither and fills what is left.
  tower(row, zones, { roof = 0xd9d3c8, parapet = {}, plant = { mat: 'panel', hex: 0xb9b5ac }, base, main, tiers, plinth = 0x9d9184, storey = 3.9, shafts = true, small = 0.16, deck } = {}) {
    const [id, rings] = row, m = massing[geo.buildings.indexOf(row)], ground = rings.flat().map((p) => elevation(...p))
    const low = Math.min(...ground), high = base ?? Math.max(...ground), area = (r) => Math.abs(r.reduce((s, [x, y], i) => { const [u, v] = r[(i + 1) % r.length]; return s + x * v - u * y }, 0)) / 2
    main ??= m?.[0] ?? high + row[2]; tiers ??= m?.[1] ?? []
    const stack = (e, y0, y1, level) => {
      const list = [zones(e, level) || {}].flat(), total = y1 - y0, fixed = list.reduce((s, z) => s + (z.h ? z.h * M : z.storeys ? z.storeys * (z.storey || storey) * M : 0), 0)
      let y = y0
      for (const z of list) { const top = Math.min(y1, y + (z.h ? z.h * M : z.storeys ? z.storeys * (z.storey || storey) * M : Math.max(0, total - fixed))); this.zone(e, y, z === list.at(-1) ? y1 : top, { storey, ...z }); y = top }
      const p = { h: 0.6, w: 0.3, out: 0.05, hex: list.at(-1).hex ?? 0xb0725a, ...parapet }
      if (!list.at(-1).bare) this.on(e, e.l / 2, y1 + p.h * M / 2, (p.out - p.w / 2) * M, e.l + p.out * 2 * M, p.h * M, p.w * M, p.hex, 'fbtu')
      this.edges.push(Object.assign(e, { id, y0, y1, base: y0, floor: storey * M, level, bays: Math.max(1, Math.round(e.l / 1.79)) })); e.bw = e.l / e.bays
    }
    const out = this.sides(rings)
    for (const e of out) { if (low < high - 0.02) this.face(e, 0, e.l, low - 0.4, high, 'paint', plinth); else this.face(e, 0, e.l, low - 0.4, high, 'paint', plinth); stack(e, high, main, 0) }
    this.cap(rings, deck ? this.well(out, main, { hex: roof, ...deck }) : main, roof)
    const levels = [main, ...new Set(tiers.map((t) => t[0]))]
    for (const [top, shape] of tiers) {
      const from = levels[levels.indexOf(top) - 1], cover = area(shape[0]) / area(rings[0]), mech = (cover < small && (shafts || top - from < 8)) || (cover < 0.5 && top - from < 2)
      for (const e of this.sides(shape)) if (mech) this.face(e, 0, e.l, from, top, plant.mat, plant.hex); else stack(e, from, top, top)
      this.cap(shape, top, mech ? plant.hex : roof)
    }
    return { id, rings, high, main, low, tiers, edges: out }
  }
  // A roof sunk behind tall walls: h is how far (m) it lies below the wall tops, w how thick (m) they are. Returns its level.
  well(edges, y1, { h, w = 0.4, hex }) {
    const o = w * M, y = y1 - h * M
    for (const e of edges) { this.quad('paint', this.P(e, e.l, y, -o), this.P(e, 0, y, -o), this.P(e, 0, y1, -o), this.P(e, e.l, y1, -o), hex); this.quad('paint', this.P(e, 0, y1, 0), this.P(e, e.l, y1, 0), this.P(e, e.l, y1, -o), this.P(e, 0, y1, -o), hex) }
    return y
  }
  // One volume with its roof at a surveyed height: top is in metres above the map's zero level (355 m above the sea).
  block(id, ring, top, zones, o = {}) { return this.tower([id, [ring], 0, ''], zones, { main: top * M, tiers: [], ...o }) }
  // A roof plane or slab: four corners of its upper side, counterclockwise seen from above, and its thickness.
  plate(q, thick, hex, { side = hex, under = side, mat } = {}) {
    if (mat) this.slope(q, mat, hex); else this.quad('paint', ...q, hex)
    const low = q.map(([x, y, z]) => [x, y - thick, z]); this.quad('paint', low[3], low[2], low[1], low[0], under)
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad('paint', low[i], low[j], q[j], q[i], side) }
  }
  // Picture-frame pieces standing 0.35 units proud of a wall: an upright at u, or a full-width beam.
  face2(e, u, w, y0, y1, hex, mat = 'stone', out = 0.35) { this.face(e, u - w / 2, u + w / 2, y0, y1, mat, hex, out); this.on(e, u, (y0 + y1) / 2, out / 2, w, y1 - y0, out - 0.004, hex, 'rltu') }
  beam(e, y, h, hex, mat = 'stone', out = 0.35) { this.face(e, 0, e.l, y - h / 2, y + h / 2, mat, hex, out + 0.003); this.on(e, e.l / 2, y, out / 2, e.l, h, out, hex, 'rltu') }
  // Side whose outward normal best matches a compass bearing in degrees, longest first.
  side(id, bearing, nth = 0) {
    const a = (bearing * Math.PI) / 180, v = [Math.sin(a), -Math.cos(a)]
    return this.edges.filter((e) => e.id === id && !e.level && e.n[0] * v[0] + e.n[1] * v[1] > 0.8).sort((p, q) => q.l - p.l)[nth]
  }
}
// Compass word for a side: N, E, S or W.
export const faces = (e) => (Math.abs(e.n[0]) > Math.abs(e.n[1]) ? (e.n[0] > 0 ? 'E' : 'W') : e.n[1] > 0 ? 'S' : 'N')
