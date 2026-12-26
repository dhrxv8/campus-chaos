// The planted walk up to the Old Main fountain: curbed beds packed with agave, cactus and flowers.
// The beds and their palms are set dressing. The real walk runs between plain lawns.
import * as T from 'three'
import { rng } from '../../core/config.js'
import { walkBeds } from '../../geo/plazas.js'
import { group } from '../geometry.js'
import { translucent } from '../surfaces.js'

// Collects triangles with a colour and a normal for every corner.
class Shape {
  p = []; n = []; c = []
  k = new T.Color()
  tri(points, normals, colors) {
    points.forEach((q, i) => { this.p.push(...q); this.n.push(...(normals[i] || normals[0])); this.c.push(...(colors[i] || colors[0])) })
  }
  quad(a, b, c, d, n, k) { this.tri([a, b, c], [n[0], n[1], n[2]], [k[0], k[1], k[2]]); this.tri([a, c, d], [n[0], n[2], n[3]], [k[0], k[2], k[3]]) }
  rgb(hex, m = 1) { this.k.set(hex); return [this.k.r * m, this.k.g * m, this.k.b * m] }
  // Grid surface from a function of (u, v) in 0..1 that returns {p, c}. Normals come from the shape itself.
  grid(nu, nv, f, flip = 1) {
    const e = 0.004, cell = []
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv, a = f(u, v), b = f(Math.min(1, u + e), v), b0 = f(Math.max(0, u - e), v), d = f(u, Math.min(1, v + e)), d0 = f(u, Math.max(0, v - e))
      const U = b.p.map((x, q) => x - b0.p[q]), V = d.p.map((x, q) => x - d0.p[q])
      let n = [U[1] * V[2] - U[2] * V[1], U[2] * V[0] - U[0] * V[2], U[0] * V[1] - U[1] * V[0]]; const l = Math.hypot(...n)
      n = l > 1e-9 ? n.map((x) => (x / l) * flip) : [0, 1, 0]
      cell.push([a.p, n, a.c])
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => cell[a * (nv + 1) + b])
      this.quad(...q.map((x) => x[0]), q.map((x) => x[1]), q.map((x) => x[2]))
    }
  }
  geometry() {
    const g = new T.BufferGeometry()
    for (const [k, v] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3))
    return g
  }
}
const mix = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t)

// Thick blue-grey leaves with a channel down the middle, pale margins and a dark point.
function agave(seed) {
  const s = new Shape(), r = rng(seed), n = 34
  for (let i = 0; i < n; i++) {
    const t = i / n, a = i * 2.39996 + r() * 0.2, e = 0.16 + 1.22 * t ** 1.1, len = (1 - 0.36 * t) * (0.92 + r() * 0.16), wide = 0.125 * (1 - 0.35 * t), curl = 0.3 * (1 - t) * (0.6 + r() * 0.8)
    const ca = Math.cos(a), sa = Math.sin(a), base = s.rgb(0x4f7d74), tone = s.rgb([0x6d9c90, 0x628f86, 0x7aa89b][i % 3], 0.9 + r() * 0.2), edge = s.rgb(0xb9c79c), point = s.rgb(0x4a2c22)
    s.grid(7, 4, (u, v) => {
      const w = (v - 0.5) * 2, prof = wide * (0.62 + 1.5 * u - 2.05 * u ** 2.3) * (u > 0.97 ? 0 : 1), d = 0.05 + len * u * Math.cos(e), h = 0.05 + len * (u * Math.sin(e) + curl * (u * u - u) * -0.5) + Math.abs(w) ** 1.6 * prof * 0.75
      let c = mix(mix(base.map((x) => x * 0.38), tone, Math.min(1, u * 2.2)), edge, Math.abs(w) > 0.9 ? 0.75 : 0)
      if (u > 0.93) c = point
      return { p: [ca * d - sa * w * prof, h, sa * d + ca * w * prof], c }
    })
  }
  return s.geometry()
}
// Ribs run along any upright or bent stem. ribs, radius and the centre line are functions of u.
function stem(s, at, radius, ribs, seg, colors) {
  const [valley, crest, spine] = colors
  s.grid(seg, ribs * 4, (u, v) => {
    const { c, x, y } = at(u), th = v * 6.28318, k = 0.5 + 0.5 * Math.cos(th * ribs), rad = radius(u) * (0.86 + 0.17 * k ** 0.7)
    const p = [0, 1, 2].map((i) => c[i] + (x[i] * Math.cos(th) + y[i] * Math.sin(th)) * rad)
    return { p, c: k > 0.93 ? mix(crest, spine, 0.55) : mix(valley, crest, k) }
  }, -1)
}
function barrel() {
  const s = new Shape(), r = 0.5, X = [1, 0, 0], Y = [0, 0, 1]
  stem(s, (u) => ({ c: [0, 0.44 - 0.47 * Math.cos(u * 2.94), 0], x: X, y: Y }), (u) => r * Math.sin(Math.min(1, u * 0.985 + 0.012) * Math.PI) ** 0.75, 20, 12, [s.rgb(0x2f5a2c), s.rgb(0x7da04a), s.rgb(0xf4dc7c)])
  for (let i = 0; i < 11; i++) { const a = i * 0.571, x = Math.cos(a) * 0.12, z = Math.sin(a) * 0.12; bloom(s, x, 0.93, z, 0.055, s.rgb(0xffc93a), s.rgb(0xe8842a), a) }
  return s.geometry()
}
function saguaro() {
  const s = new Shape(), X = [1, 0, 0], Y = [0, 0, 1], cols = [s.rgb(0x3a6040), s.rgb(0x648c50), s.rgb(0xe8dca6)]
  const dome = (r) => (u) => r * (0.9 + 0.12 * Math.sin(u * 3)) * Math.min(1, Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (u - 0.93) / 0.07) ** 2)))
  stem(s, (u) => ({ c: [0, u * 3.6, 0], x: X, y: Y }), dome(0.25), 14, 26, cols)
  for (const [turn, y0, up, out] of [[0.3, 1.35, 1.5, 0.62], [3.5, 1.75, 1.15, 0.58], [2.1, 1.05, 0.95, 0.55]]) {
    const ca = Math.cos(turn), sa = Math.sin(turn)
    stem(s, (u) => {
      // Out, round the elbow, then straight up.
      const k = Math.min(1, u / 0.42), a = k * 1.5708, d = 0.14 + (out - 0.14) * Math.sin(a), h = y0 + 0.34 * (1 - Math.cos(a)) + Math.max(0, u - 0.42) / 0.58 * up
      return { c: [ca * d, h, sa * d], x: [-sa, 0, ca], y: [Math.sin(a) * ca, -Math.cos(a), Math.sin(a) * sa].map((q, i) => i === 1 ? q : q) }
    }, dome(0.165), 11, 18, cols)
  }
  return s.geometry()
}
function pad(s, x, y, z, w, h, lean, turn, hex, r) {
  const lo = s.rgb(hex, 0.62), hi = s.rgb(hex, 1.12), dot = s.rgb(0xf0e2a4), cl = Math.cos(lean), sl = Math.sin(lean), ct = Math.cos(turn), st = Math.sin(turn)
  const place = (a, b, c) => { const q = b * cl - c * sl, w2 = b * sl + c * cl; return [x + a * ct + w2 * st, y + q, z - a * st + w2 * ct] }
  s.grid(10, 12, (u, v) => {
    const t = u * Math.PI, f = v * 6.28318, S = Math.sin(t), b = -Math.cos(t), wide = 1 + 0.18 * b
    return { p: place(S * Math.cos(f) * w * wide, h * (b + 1), S * Math.sin(f) * w * 0.24), c: mix(lo, hi, 0.25 + 0.55 * u + 0.2 * Math.sin(f)) }
  }, -1)
  // Spine dots in a loose lattice on both faces.
  for (const face of [-1, 1]) for (let i = -2; i <= 2; i++) for (let j = 1; j < 6; j++) {
    const a = (i + (j % 2) * 0.5) * 0.36, b = j / 3 - 1, k = 1 - a * a - b * b
    if (k < 0.12) continue
    const c = Math.sqrt(k) * w * 0.24 * face * 1.03, e = 0.011, A = a * w * (1 + 0.18 * b), B = h * (b + 1), n = [st * face, 0, ct * face]
    s.tri([place(A - e, B - e, c), place(A + e, B - e, c), place(A, B + e * 1.4, c + face * 0.012)], [n], [dot])
  }
  return (a) => place(Math.sin(a) * w * 1.1, h * (1 + Math.cos(a)), 0)
}
function pear(seed) {
  const s = new Shape(), r = rng(seed), tops = [], greens = [0x79a75a, 0x86b365, 0x6c9a55, 0x90b56e]
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + r() * 0.4, d = 0.13 + r() * 0.24, lean = 0.12 + r() * 0.4, turn = a + 1.57
    const edge = pad(s, Math.cos(a) * d, -0.03, Math.sin(a) * d, 0.2 + r() * 0.05, 0.22 + r() * 0.05, lean * (i % 2 ? 1 : -1), turn, greens[i % 4], r)
    for (const k of [-0.62, 0.55]) if (r() > 0.12) { const [x, y, z] = edge(k); tops.push([pad(s, x, y - 0.03, z, 0.15 + r() * 0.04, 0.17 + r() * 0.04, (r() - 0.5) * 0.6, turn + (r() - 0.5) * 1.6, greens[(i + 2) % 4], r)]) }
  }
  for (const [edge] of tops) for (const k of [-0.5, 0, 0.55]) if (r() > 0.32) { const [x, y, z] = edge(k); bloom(s, x, y + 0.02, z, 0.062, s.rgb(0xff5c8d), s.rgb(0xffc85a), r() * 6) }
  return s.geometry()
}
// Five or six cupped petals round a bright eye.
function bloom(s, x, y, z, r, hex, eye, turn = 0, tilt = [0, 1, 0]) {
  const n = 6, dark = hex.map((v) => v * 0.72)
  const up = new T.Vector3(...tilt).normalize(), a = new T.Vector3(1, 0, 0).cross(up).normalize(), b = up.clone().cross(a)
  const at = (q, d, h) => [x + (a.x * Math.cos(q) + b.x * Math.sin(q)) * d + up.x * h, y + (a.y * Math.cos(q) + b.y * Math.sin(q)) * d + up.y * h, z + (a.z * Math.cos(q) + b.z * Math.sin(q)) * d + up.z * h]
  const N = [up.x, up.y, up.z]
  for (let i = 0; i < n; i++) {
    const q = turn + (i * 6.28318) / n, g = 0.5
    s.tri([at(q, 0, 0), at(q - g, r * 0.86, r * 0.3), at(q + g, r * 0.86, r * 0.3)], [N], [dark, hex, hex])
    if (i % 2) s.tri([at(q, r * 0.3, r * 0.2), at(q + 2.09, r * 0.3, r * 0.2), at(0, 0, r * 0.36)], [N], [eye])
  }
}
// A low mound: leaves all over it, then flowers standing just clear of them.
function mound(seed, hex, eye, leaf) {
  const s = new Shape(), r = rng(seed)
  const on = (i, n) => { const y = 1 - (i + 0.5) / n, a = i * 2.39996 + r() * 0.5, d = Math.sqrt(1 - y * y); return [Math.cos(a) * d, y, Math.sin(a) * d] }
  for (let i = 0; i < 84; i++) {
    const [x, y, z] = on(i, 84), R = 0.8 + r() * 0.2, c = [x * R * 0.5, y * R * 0.36, z * R * 0.5], a = r() * 6.283, l = 0.1 + r() * 0.05, w = 0.042, u = [Math.cos(a), 0.4 * (r() - 0.3), Math.sin(a)], v = [-Math.sin(a), 0.2 * (r() - 0.5), Math.cos(a)]
    const n = [x * 0.8, y + 0.35, z * 0.8], k = s.rgb(leaf[i % leaf.length], (0.42 + 0.6 * y + 0.2 * R) * (0.85 + r() * 0.3)), e = k.map((q) => q * 1.25)
    const at = (p, q, h) => c.map((o, j) => o + u[j] * p + v[j] * q + (j === 1 ? h : 0))
    s.quad(at(-l, 0, 0), at(0, -w, 0.012), at(l, 0, -0.01), at(0, w, 0.012), [n, n, n, n], [k, e, e, e])
  }
  for (let i = 0; i < 30; i++) { const [x, y, z] = on(i, 33), c = s.rgb(hex[i % hex.length], 0.9 + r() * 0.2); bloom(s, x * 0.54, y * 0.4 + 0.02, z * 0.54, 0.054 + r() * 0.02, c, s.rgb(eye), r() * 6, [x * 0.7, y + 0.5, z * 0.7]) }
  return s.geometry()
}
// Fountain of thin arching blades with pale seed heads.
function tussock() {
  const s = new Shape(), r = rng(415)
  for (let i = 0; i < 130; i++) {
    const a = i * 2.39996, reach = 0.16 + r() * 0.5, h = 0.5 + r() * 0.35, w = 0.009, ca = Math.cos(a), sa = Math.sin(a), low = s.rgb(0x54683a), high = s.rgb(i % 5 ? 0xa8ad66 : 0xe2cf9a), n = [ca * 0.5, 0.8, sa * 0.5]
    let last
    for (let j = 0; j <= 4; j++) {
      const t = j / 4, d = 0.03 + reach * t * t, y = h * (1.55 * t - 0.72 * t * t), k = w * (1 - t * 0.85), pt = [[ca * d + sa * k, y, sa * d - ca * k], [ca * d - sa * k, y, sa * d + ca * k]], c = mix(low, high, t)
      if (last) s.quad(last[0][0], last[0][1], pt[1], pt[0], [n, n, n, n], [last[1], last[1], c, c])
      last = [pt, c]
    }
  }
  return s.geometry()
}
// Bark chips and dropped leaves.
function chip() {
  const s = new Shape(), w = [1, 1, 1]
  s.quad([-0.5, 0, -0.16], [0.5, 0.1, -0.2], [0.42, 0.06, 0.2], [-0.46, 0.12, 0.14], [[0, 1, 0], [0.2, 1, 0], [0, 1, 0.2], [0, 1, 0]], [w, w, w, w])
  return s.geometry()
}
// Every garden plant, shared with the other planted walks.
let kit
export function garden() {
  if (kit) return kit
  const time = { value: 0 }
  const waxy = translucent(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.55 }), 0.12)
  const soft = translucent(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85 }), 0.4, time)
  const matte = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.95 })
  const kinds = {
    agaveA: [agave(3), waxy], agaveB: [agave(8), waxy], barrel: [barrel(), waxy], saguaro: [saguaro(), waxy], pearA: [pear(5), waxy], pearB: [pear(21), waxy],
    red: [mound(31, [0xf0523c, 0xff7a45, 0xe23d4e], 0xffd45a, [0x5d8a3c, 0x6d9a46, 0x4d7a36]), soft], yellow: [mound(47, [0xffc62e, 0xffd95c, 0xffae22], 0xb8651c, [0x6a9440, 0x7ba44c, 0x5a8438]), soft],
    pink: [mound(59, [0xf583ad, 0xfbb0c6, 0xe45a92], 0xfff0b0, [0x5c8644, 0x73994f, 0x4f783c]), soft], violet: [mound(73, [0x9a78d8, 0xb79aea, 0x7f5fc4], 0xffe08a, [0x7d9a70, 0x8faa7e, 0x6c8a62]), soft],
    tussock: [tussock(), soft], chip: [chip(), matte],
  }
  return (kit = { kinds, matte, time })
}
export function build(root, { elevation }) {
  const o = group(root), r = rng(2214), bins = new Map(), d = new T.Object3D(), tone = new T.Color()
  o.name = 'Old Main garden'
  const { kinds, matte, time } = garden()
  const put = (kind, x, y, z, size, turn = r() * 6.283, color = 0xffffff, up = size, tilt = 0) => {
    if (!bins.has(kind)) bins.set(kind, [])
    d.position.set(x, y, z); d.rotation.set(tilt, turn, tilt * 0.6); d.scale.set(size, up, size); d.updateMatrix(); bins.get(kind).push([d.matrix.clone(), tone.set(color).clone()])
  }
  const earth = new Shape(), curb = new Shape()
  for (const [x0, z0, x1, z1] of walkBeds) {
    const w = x1 - x0, l = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = elevation(cx, cz), side = Math.sign(cx - 802.2), R = Math.min(w, l) * 0.42
    // Rounded rectangle, walked by angle; inset 0 is the outer face of the curb.
    const rim = (v, inset) => {
      const q = ((v % 1) + 1) % 1, a = w / 2 - inset, b = l / 2 - inset, k = R - inset, sides = [2 * (b - k), (k * Math.PI) / 2, 2 * (a - k), (k * Math.PI) / 2], total = 2 * sides.reduce((m, n) => m + n)
      let t = q * total, f = 1
      if (t > total / 2) { t -= total / 2; f = -1 }
      let px, pz
      if (t < sides[0]) { px = a; pz = -(b - k) + t } else if ((t -= sides[0]) < sides[1]) { const g = t / k; px = a - k + k * Math.cos(g); pz = b - k + k * Math.sin(g) } else if ((t -= sides[1]) < sides[2]) { px = a - k - t; pz = b } else { const g = (t - sides[2]) / k + Math.PI / 2; px = -(a - k) + k * Math.cos(g); pz = b - k + k * Math.sin(g) }
      return [cx + px * f, cz + pz * f]
    }
    const stone = curb.rgb(0xc9bba6), worn = curb.rgb(0xa8957f)
    // Cast curb with a rounded top.
    curb.grid(9, 120, (u, v) => {
      const inset = u < 0.3 ? 0 : u > 0.7 ? 0.17 : ((u - 0.3) / 0.4) * 0.17, h = u < 0.3 ? (u / 0.3) * 0.13 : u > 0.7 ? 0.13 - ((u - 0.7) / 0.3) * 0.1 : 0.13 + 0.035 * Math.sin(((u - 0.3) / 0.4) * Math.PI), [px, pz] = rim(v, inset)
      return { p: [px, y + h - 0.03, pz], c: mix(worn, stone, Math.min(1, h * 7 + 0.12 * Math.sin(v * 90))) }
    }, -1)
    const hill = (x, z) => { const e = Math.min(1, Math.min(w / 2 - Math.abs(x - cx), l / 2 - Math.abs(z - cz)) / 0.75); return y + 0.05 + 0.17 * e * (2 - e) + 0.012 * Math.sin(x * 9 + z * 4) + 0.01 * Math.sin(z * 13) }
    const soil = earth.rgb(0x7d5641), dark = earth.rgb(0x5d3e30)
    earth.grid(14, 90, (u, v) => { const [ex, ez] = rim(v, 0.15), k = 1 - u, x = cx + (ex - cx) * k, z = cz + (ez - cz) * k; return { p: [x, hill(x, z), z], c: mix(dark, soil, 0.5 + 0.5 * Math.sin(x * 21 + 3 * Math.sin(z * 17))) } }, -1)
    const free = [], place = (kind, a, b, size, room, color, up) => {
      const x = cx + a * side, z = z0 + b
      const cut = Math.max(0, Math.abs(x - cx) - (w / 2 - R)), end = Math.max(0, Math.abs(z - cz) - (l / 2 - R))
      if (Math.abs(x - cx) > w / 2 - 0.2 || Math.hypot(cut, end) > R - 0.24 || b < 0.24 || b > l - 0.24 || free.some(([p, q, s]) => Math.hypot(x - p, z - q) < s + room)) return false
      free.push([x, z, room * 0.72]); put(kind, x, hill(x, z) - 0.02, z, size, undefined, color, up); return true
    }
    // Set pieces first, each with room of its own: a is across the bed (negative faces the walk), b along it.
    for (const [kind, a, b, size, room] of [
      ['agaveA', -0.36, 1.02, 0.6, 0.4], ['agaveB', 0.42, 1.35, 0.46, 0.34], ['barrel', -0.62, 1.62, 0.34, 0.2], ['barrel', -0.3, 1.98, 0.42, 0.24], ['pearA', 0.36, 2.25, 0.95, 0.44], ['saguaro', 0.6, 3.3, 0.76, 0.3],
      ['agaveB', -0.5, 3.35, 0.44, 0.34], ['pearB', -0.42, 4.6, 0.74, 0.36], ['tussock', 0.55, 4.45, 0.95, 0.3], ['barrel', -0.66, 5.35, 0.3, 0.18], ['agaveA', 0.42, 5.7, 0.58, 0.42], ['tussock', -0.5, 6.1, 0.8, 0.26], ['saguaro', 0.55, 6.75, 0.62, 0.24], ['agaveB', -0.36, 7.1, 0.5, 0.36],
    ]) if (b < l) place(kind, a * (w / 2), b, size * (0.94 + r() * 0.12), room, 0xffffff)
    // Flowers fill what is left, in drifts of one colour.
    for (let i = 0; i < 2600; i++) {
      const a = (r() - 0.5) * (w - 0.5), b = 0.24 + r() * (l - 0.48), drift = Math.sin(b * 1.7 + side * 0.9) + 0.7 * Math.sin(a * 2.6 + b * 0.7), size = 0.3 + r() * 0.24
      place(drift > 0.55 ? 'red' : drift > -0.1 ? 'yellow' : drift > -0.75 ? 'pink' : 'violet', a, b, size, size * 0.27, [0xffffff, 0xf2eee4, 0xfffaf0][i % 3])
    }
    for (let i = 0; i < w * l * 60; i++) { const x = cx + (r() - 0.5) * (w - 0.42), z = cz + (r() - 0.5) * (l - 0.42); put('chip', x, hill(x, z) + 0.004, z, 0.04 + r() * 0.05, undefined, [0x7c5038, 0x5e3a2a, 0x96694a, 0x442a20][i % 4], 0.05, (r() - 0.5) * 0.6) }
    // A few leaves blown onto the walk and the grass.
    for (let i = 0; i < 26; i++) { const x = cx + (r() - 0.5) * 7, z = z0 - 1 + r() * (l + 2); put('chip', x, elevation(x, z) + 0.03, z, 0.05 + r() * 0.05, undefined, [0xd9a441, 0xb9793a, 0xc9b25a][i % 3], 0.06, (r() - 0.5) * 0.5) }
  }
  for (const s of [earth, curb]) { const m = new T.Mesh(s.geometry(), matte); m.receiveShadow = true; m.castShadow = s === curb; o.add(m) }
  for (const [kind, items] of bins) {
    const m = new T.InstancedMesh(...kinds[kind], items.length)
    items.forEach(([matrix, color], i) => { m.setMatrixAt(i, matrix); m.setColorAt(i, color) })
    m.castShadow = !['chip', 'red', 'yellow', 'pink', 'violet'].includes(kind); m.receiveShadow = true; m.computeBoundingSphere(); o.add(m)
  }
  return (t, day, x, z) => { time.value = t; o.visible = Math.hypot(x - 802, z - 1008) < 75 }
}
