// Detailed garden plants, shared by every planted walk, and the planting in front of Old Main: yellow flowering
// borders along the brick walk and two weeping mulberries beside the stair, placed from photos and laser points.
import * as T from 'three'
import { rng } from '../../core/config.js'
import { oldMain as plan } from '../../geo/landmark-plans.js'
import { group } from '../geometry.js'
import { translucent } from '../surfaces.js'
import { leafSpray } from '../groves.js'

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
// Golden barrel: a squat globe of sharp ribs, each lined with pale yellow spine stars, and a sunken
// woolly crown. Three together, matching the clump that stands in for them from further away.
function barrel() {
  const s = new Shape(), r = rng(77), ribs = 21
  const body = [s.rgb(0x4c6e28), s.rgb(0xa9b24a)], spine = s.rgb(0xf6df86), tip = s.rgb(0xfff4c4), wool = s.rgb(0xe8cf74), heart = s.rgb(0xb89a4a)
  for (const [ox, oz, R, stars] of [[0, 0, 0.43, 10], [0.7, 0.23, 0.31, 8], [0.17, 0.72, 0.25, 7]]) {
    // A meridian from the ground (u = 0) to the rim of the crown (u = 1), folding into a dimple.
    const side = (u) => { const a = 0.22 + u * 2.72; return [R * Math.sin(a), R * (0.86 - 0.98 * Math.cos(a) - 0.2 * Math.max(0, (u - 0.8) / 0.2) ** 2)] }
    const ridge = (th) => 0.5 + 0.5 * Math.cos(th * ribs)
    const at = (u, th, out = 0) => { const [w, y] = side(u), rad = w * (0.8 + 0.2 * ridge(th) ** 1.5) + out; return [ox + Math.cos(th) * rad, y, oz + Math.sin(th) * rad] }
    s.grid(12, ribs * 4, (u, v) => {
      const th = v * 6.28318
      return { p: at(u, th), c: mix(body[0], body[1], ridge(th) * (0.55 + 0.45 * u)) }
    }, -1)
    for (let i = 0; i < ribs; i++) for (let j = 0; j < stars; j++) {
      const th = (i / ribs) * 6.28318, u = (j + 0.65 + (i % 2) * 0.25) / (stars + 0.35), c = at(u, th, R * 0.01), up = at(Math.min(1, u + 0.04), th, R * 0.01)
      const radial = [Math.cos(th), (u - 0.45) * 1.3, Math.sin(th)], across = [-Math.sin(th), 0, Math.cos(th)], along = up.map((x, q) => x - c[q]), l = Math.hypot(...along) || 1
      // Five needles in a flat fan, lifted just off the rib.
      for (let k = 0; k < 5; k++) {
        const a = k * 1.2566 + 0.3 + r() * 0.3, len = R * (0.17 + r() * 0.08), lift = R * (0.07 + r() * 0.05), base = R * 0.016
        const end = c.map((x, q) => x + across[q] * Math.cos(a) * len + (along[q] / l) * Math.sin(a) * len + radial[q] * lift)
        const foot = (d) => c.map((x, q) => x + (-across[q] * Math.sin(a) + (along[q] / l) * Math.cos(a)) * d)
        s.tri([foot(base), foot(-base), end], [radial], [spine, spine, tip])
      }
    }
    // The crown: a low cushion of wool, a few stiff hairs and two or three small buds of flowers.
    const [rim, y] = side(1)
    for (let i = 0; i < 20; i++) {
      const a = i * 0.31416, b = a + 0.31416, q = rim * 1.7
      s.tri([[ox, y + R * 0.14, oz], [ox + Math.cos(b) * q, y + R * 0.03, oz + Math.sin(b) * q], [ox + Math.cos(a) * q, y + R * 0.03, oz + Math.sin(a) * q]], [[0, 1, 0]], [heart, wool, wool])
    }
    for (let i = 0; i < 44; i++) {
      const a = i * 2.39996, d = rim * (0.5 + 1.6 * Math.sqrt(i / 44)), x = ox + Math.cos(a) * d, z = oz + Math.sin(a) * d
      s.tri([[x - R * 0.014, y, z], [x + R * 0.014, y, z], [x + Math.cos(a) * R * 0.09, y + R * (0.17 + r() * 0.07), z + Math.sin(a) * R * 0.09]], [[0, 1, 0]], [wool, wool, tip])
    }
    for (let i = 0; i < 3; i++) { const a = i * 2.2 + R * 9; bloom(s, ox + Math.cos(a) * rim * 0.9, y + R * 0.15, oz + Math.sin(a) * rim * 0.9, R * 0.09, s.rgb(0xffd23f), s.rgb(0xe89a2a), a) }
  }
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
    tussock: [tussock(), soft],
  }
  return (kit = { kinds, matte, time })
}
// Weeping mulberry: a dome of leafy sprays hanging to the ground, the same sprays the shade trees
// are made of. A darker layer inside stands where a trunk and old growth would, so nothing smooth
// or solid shows through the gaps.
function weeper(seed) {
  const r = rng(seed), p = [], n = [], uv = [], c = [], tall = 2.35
  // Outline of the crown: radius at a height between 0 and 1, lumpy like the clipped plant.
  const wide = (h, a) => (h > 0.82 ? Math.sqrt(Math.max(0, 1 - ((h - 0.82) / 0.2) ** 2)) : 0.9 + 0.1 * Math.sin(h * 3.6)) * (1.3 + 0.12 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 7 + h * 5))
  const card = (a, h, out, w, long, tint) => {
    const R = wide(h, a) * out, at = [Math.cos(a) * R, h * tall, Math.sin(a) * R], yaw = a + (r() - 0.5) * 0.9, flat = Math.max(0, h - 0.72) * 4.8 + (r() - 0.5) * 0.4, roll = (r() - 0.5) * 0.45
    const side = [-Math.sin(yaw), 0, Math.cos(yaw)], up = [-Math.cos(yaw) * Math.sin(flat), Math.cos(flat), -Math.sin(yaw) * Math.sin(flat)]
    const right = side.map((x, j) => x * Math.cos(roll) + up[j] * Math.sin(roll)), rise = up.map((x, j) => x * Math.cos(roll) - side[j] * Math.sin(roll))
    // Light falls on the dome as one shape, not card by card.
    const lit = [Math.cos(a), 0.35 + h * 0.7, Math.sin(a)], l = Math.hypot(...lit)
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const q = at.map((x, j) => x + right[j] * (u - 0.5) * w + rise[j] * (v - 0.5) * long)
      q[1] = Math.max(0.03, q[1])
      p.push(...q); uv.push(u, v); n.push(lit[0] / l, lit[1] / l, lit[2] / l)
      // Darker toward the bottom of each spray and of the whole plant.
      const shade = (0.82 + 0.28 * v) * (0.72 + 0.4 * h)
      c.push(tint[0] * shade, tint[1] * shade, tint[2] * shade)
    }
  }
  // Hanging shoots, each with its own green, so the crown falls in streaks and does not read as a
  // clipped ball.
  for (let i = 0; i < 66; i++) {
    const a = i * 2.39996 + r() * 0.3, top = 0.55 + 0.45 * Math.sqrt(r()), low = Math.max(0.1, top - 0.42 - r() * 0.6), count = Math.round((top - low) * 6) + 2, tone = 0.62 + r() * 0.72, out = 0.9 + r() * 0.17, warm = r()
    for (let k = 0; k < count; k++) {
      const h = top + ((low - top) * k) / (count - 1)
      card(a + Math.sin(k * 0.9 + i) * 0.07, h, out + (r() - 0.5) * 0.06, 0.26 + r() * 0.14, 0.6 + r() * 0.26, [(1.02 + 0.3 * warm) * tone, 1.16 * tone, 0.85 * tone])
    }
  }
  for (let i = 0; i < 110; i++) card(i * 2.39996 + 1.1, 0.08 + 0.86 * ((i + 0.5) / 110), 0.5 + r() * 0.2, 0.8, 0.9, [0.48, 0.56, 0.42])
  const g = new T.BufferGeometry()
  for (const [name, list, size] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2], ['color', c, 3]]) g.setAttribute(name, new T.Float32BufferAttribute(list, size))
  return g
}
// Flower borders in front of Old Main, along the curve of the brick walk, and the two weeping mulberries at the stair.
export function build(root, { elevation }) {
  const o = group(root), r = rng(2214), bins = new Map(), d = new T.Object3D(), tone = new T.Color(), { kinds, time } = garden()
  o.name = 'Old Main garden'
  const put = (kind, x, z, size, color = 0xffffff, up = size) => {
    if (!bins.has(kind)) bins.set(kind, [])
    d.position.set(x, elevation(x, z) - 0.02, z); d.rotation.set(0, r() * 6.283, 0); d.scale.set(size, up, size); d.updateMatrix(); bins.get(kind).push([d.matrix.clone(), tone.set(color).clone()])
  }
  // The walk's south edge, west and east of the stair: [x, z].
  const edges = [[[789.8, 1026.1], [792.5, 1026.6], [795.6, 1027.05], [797.9, 1027.2]], [[814.1, 1025.7], [811.9, 1026.15], [808.75, 1026.85], [806.6, 1027.2]]], tint = [0xffffff, 0xf4efdf, 0xfffaf0]
  edges.forEach((line, east) => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [c, e] = line[i], l = Math.hypot(c - a, e - b), n = Math.round(l / 0.4)
      for (let k = 0; k < n; k++) {
        const t = (k + r() * 0.5) / n, x = a + (c - a) * t, z = b + (e - b) * t
        put('yellow', x, z + 0.22, 0.52 + r() * 0.14, tint[k % 3]); put('yellow', x + 0.2, z + 0.62 + r() * 0.12, 0.6 + r() * 0.16, tint[(k + 1) % 3])
        if (k % 2) put(east ? 'pink' : 'violet', x, z + 1.25 + r() * 0.4, 0.9 + r() * 0.3, tint[k % 3], 1.25 + r() * 0.4)
        if (k % 3 === 0) put('tussock', x + 0.1, z + 2 + r() * 0.4, 0.8 + r() * 0.3)
      }
    }
  })
  // Low shrubs under the basement windows.
  for (const [x0, x1] of [[791, 798.4], [806.2, 815.4]]) for (let x = x0; x < x1; x += 0.95) if (r() > 0.25) put(r() > 0.5 ? 'violet' : 'tussock', x + r() * 0.3, 1032.2 + r() * 0.25, 0.7 + r() * 0.3)
  for (const [kind, items] of bins) {
    const m = new T.InstancedMesh(...kinds[kind], items.length)
    items.forEach(([matrix, color], i) => { m.setMatrixAt(i, matrix); m.setColorAt(i, color) })
    m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; o.add(m)
  }
  const leaves = translucent(new T.MeshStandardMaterial({ map: leafSpray().map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.41, roughness: 0.92 }), 0.35)
  plan.mulberries.forEach(([x, z], i) => { const m = new T.Mesh(weeper(7 + i * 12), leaves); m.position.set(x, elevation(x, z) - 0.03, z); m.rotation.y = i * 2.1; m.castShadow = m.receiveShadow = true; o.add(m) })
  return (t, day, x, z) => { time.value = t; o.visible = Math.hypot(x - 802, z - 1028) < 80 }
}
