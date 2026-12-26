// Parked cars: three rounded, unbranded shapes in the style of the cars people drive. Each comes in a fine
// version for close by and a light one for the rest of the street. Written in metres, front towards +z.
import { Batch } from './street-kit.js'
import { curve, clamp, lerp } from '../vehicles-kit.js'

const M = 1 / 1.6
export const GLASS = 2 // Flag for panes, next to 0 for trim and 1 for paint.
const white = 0xffffff, black = 0x141619, rubber = 0x1b1c1f, pane = 0x18232c, alloy = 0xb9bec4, chrome = 0xd9dde1
const shapes = [
  { // Four-door saloon.
    L: 2.28, W: 0.91, R: 0.33, axles: [-1.38, 1.4], arch: 0.385,
    deck: [[-2.28, 0.84], [-2.05, 0.98], [-1.4, 1], [-0.6, 0.97], [0.7, 0.94], [1.1, 0.92], [1.75, 0.82], [2.12, 0.71], [2.28, 0.62]],
    floor: [[-2.28, 0.4], [-2.02, 0.27], [-1.7, 0.21], [1.7, 0.2], [2.05, 0.22], [2.28, 0.32]],
    cabin: { front: [1.12, 0.3], rear: [-1.72, -0.86], roof: 1.43, half: [0.79, 0.59], post: [-0.18, -0.24], back: [-1.12, -0.86] },
  },
  { // Tall family car.
    L: 2.3, W: 0.94, R: 0.37, axles: [-1.38, 1.4], arch: 0.43, trim: true,
    deck: [[-2.3, 1.02], [-2.12, 1.1], [-1.2, 1.09], [0.6, 1.05], [1.1, 1.04], [1.8, 0.97], [2.14, 0.85], [2.3, 0.72]],
    floor: [[-2.3, 0.48], [-2.05, 0.34], [-1.7, 0.27], [1.7, 0.27], [2.05, 0.31], [2.3, 0.42]],
    cabin: { front: [1.16, 0.5], rear: [-2.2, -1.92], roof: 1.7, half: [0.83, 0.66], post: [-0.12, -0.18], back: [-1.66, -1.52] },
  },
  { // Pickup with a covered bed.
    L: 2.72, W: 0.97, R: 0.4, axles: [-1.66, 1.72], arch: 0.46, trim: true, bed: [-2.6, -0.92],
    deck: [[-2.72, 1.04], [-2.62, 1.12], [-0.6, 1.11], [0.8, 1.09], [1.3, 1.08], [2.2, 1.02], [2.56, 0.92], [2.72, 0.78]],
    floor: [[-2.72, 0.56], [-2.5, 0.42], [-2, 0.36], [2.05, 0.34], [2.45, 0.38], [2.72, 0.5]],
    cabin: { front: [1.4, 0.72], rear: [-0.88, -0.74], roof: 1.79, half: [0.85, 0.69], post: [0.2, 0.15], back: [-0.62, -0.56] },
  },
]
// Half of a cross-section, from under the sill to the middle of the deck: share of the width, share of the height.
const side = curve([[0, 0.82], [0.12, 0.955], [0.4, 1], [0.62, 0.99], [0.76, 0.955], [0.86, 0.87], [1, 0]])
const rise = curve([[0, 0], [0.12, 0.05], [0.4, 0.42], [0.62, 0.76], [0.76, 0.93], [0.86, 0.985], [1, 1.035]])

function build(s, fine) {
  const b = new Batch(), { L, W, R, arch } = s, deck = curve(s.deck), floor = curve(s.floor)
  const plan = curve([[-L, 0.74], [-L + 0.12, 0.87], [-L + 0.42, 0.965], [-L + 1.1, 1], [L - 1.2, 1], [L - 0.45, 0.95], [L - 0.13, 0.84], [L, 0.7]])
  const put = (p) => p.map((v) => v * M)
  // Colours are per face. Skip the ones that a wheel arch squeezed flat.
  const quad = (a, p, q, c, hex, e) => {
    const u = [q[0] - a[0], q[1] - a[1], q[2] - a[2]], v = [c[0] - p[0], c[1] - p[1], c[2] - p[2]]
    if (Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) > 1e-6) b.quad(put(a), put(p), put(q), put(c), hex, e)
  }
  // The skin at a place along the car. cut is the wheel whose arch opens here.
  const skin = (z, v, cut, k = 1) => {
    const lo = floor(z), hi = deck(z)
    let y = lo + (hi - lo) * rise(v)
    if (cut !== undefined) y = Math.max(y, Math.min(R + Math.sqrt(Math.max(0, arch * arch - (z - cut) ** 2)), hi - 0.05))
    return [W * plan(z) * side(v) * k, y, z]
  }
  const across = fine ? [0, 0.06, 0.12, 0.24, 0.4, 0.52, 0.62, 0.7, 0.76, 0.81, 0.86, 0.93, 1] : [0, 0.14, 0.45, 0.76, 0.88, 1]
  const stations = [], steps = fine ? 8 : 3, plain = (from, to, n) => { for (let i = 0; i <= n; i++) stations.push([lerp(from, to, i / n)]) }
  const wheel = (a) => { for (let i = 0; i <= steps; i++) stations.push([a - arch * Math.cos((i / steps) * Math.PI), a]) }
  const nose = fine ? [0, 0.05, 0.12, 0.22, 0.36] : [0, 0.14]
  for (const d of nose) stations.push([-L + d])
  plain(lerp(-L, s.axles[0] - arch, 0.75), s.axles[0] - arch, 1); wheel(s.axles[0])
  plain(s.axles[0] + arch, s.axles[1] - arch, fine ? 5 : 1); wheel(s.axles[1])
  plain(s.axles[1] + arch, lerp(L, s.axles[1] + arch, 0.75), 1)
  for (const d of [...nose].reverse()) stations.push([L - d])
  const rows = stations.sort((p, q) => p[0] - q[0] || (q[1] === undefined) - (p[1] === undefined)).map(([z, cut]) => across.map((v) => skin(z, v, cut)))
  // Both ends close in a gently bowed face.
  const cap = (z, out) => (fine ? [[0.93, 0.025], [0.8, 0.045], [0.5, 0.062], [0, 0.07]] : [[0.75, 0.045], [0, 0.065]]).map(([k, d]) => across.map((v) => { const p = skin(z, v, undefined, k); p[2] += out * d * (1 - 0.35 * v ** 6); return p }))
  const all = [...cap(-L, -1).reverse(), ...rows, ...cap(L, 1)]
  for (let i = 1; i < all.length; i++) for (let j = 1; j < across.length; j++) {
    const [p, q, r, t] = [all[i - 1][j - 1], all[i][j - 1], all[i][j], all[i - 1][j]], low = across[j] <= (fine ? 0.12 : 0.14)
    const hex = low ? black : white, e = low ? 0 : 1, flip = ([x, y, z]) => [-x, y, z]
    // Seen from outside, +x: the back edge, then the front one.
    quad(q, p, t, r, hex, e); quad(flip(p), flip(q), flip(r), flip(t), hex, e)
  }
  // Something flat that follows the skin: lamps, trim and the gaps round the doors.
  // Without a number of steps it bends exactly where the skin does.
  const patch = (z0, z1, v0, v1, hex, n = 3, m = 0, lift = 0.007, e = 0) => {
    const bends = m ? Array.from({ length: m + 1 }, (_, j) => lerp(v0, v1, j / m)) : [v0, ...across.filter((v) => v > v0 && v < v1), v1]
    m = bends.length - 1
    const at = (i, j) => {
      const z = lerp(z0, z1, i / n), v = bends[j], p = skin(z, v), q = skin(z + 0.01, v), r = skin(z, v + 0.01)
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]
      const o = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]], l = Math.hypot(...o) || 1, k = o[0] < 0 ? -lift / l : lift / l
      return p.map((x, a) => x + o[a] * k)
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const [p, q, r, t] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], flip = ([x, y, z]) => [-x, y, z]
      quad(q, p, t, r, hex, e); quad(flip(p), flip(q), flip(r), flip(t), hex, e)
    }
  }
  const c = s.cabin, n = fine ? 5 : 2
  patch(L - 0.34, L, 0.6, 0.76, 0xf1f6fa, n, 0, 0.008, GLASS)
  patch(-L, -L + 0.3, 0.58, 0.78, 0xb3141c, n, 0, 0.008, GLASS)
  if (fine) {
    patch(L - 0.22, L - 0.02, 0.24, 0.32, 0xe9e2c8, 3, 1)
    const seam = (z, lo = 0.13, hi = 0.8) => patch(z - 0.007, z + 0.007, lo, hi, 0x0c0d0f, 1, 0, 0.005)
    const front = c.front[0] - 0.16
    for (const z of [front, c.post[0]]) seam(z)
    if (!s.bed || c.back[0] < -0.3) seam(Math.max(c.back[0] + 0.12, s.axles[0] + arch + 0.08))
    for (const z of [c.post[0] + 0.1, c.back[0] + 0.32]) patch(z, z + 0.17, 0.665, 0.69, chrome, 2, 1, 0.022)
    patch(s.axles[0] + arch + 0.03, s.axles[1] - arch - 0.03, 0.13, 0.18, black, 6, 1, 0.012)
  }
  // Grille, number plates and lower bumpers.
  const face = (z, y, w, h, d, hex) => b.box(0, y * M, z * M, w * M, h * M, d * M, hex, 0)
  const chin = (floor(L) + deck(L)) / 2
  face(L + 0.035, chin - 0.03, W * 0.92, 0.13, 0.08, black)
  face(-L - 0.052, (floor(-L) + deck(-L)) / 2 + 0.03, 0.34, 0.13, 0.05, 0xe4e0d2)
  if (fine) { face(L + 0.072, chin - 0.03, 0.32, 0.085, 0.02, 0xe4e0d2); for (const k of [-1, 0, 1]) face(L + 0.06, chin - 0.03 + k * 0.035, W * 0.86, 0.008, 0.04, 0x55595e) }

  // Glasshouse: rings of points at a few heights, one half from windscreen to backlight and then mirrored.
  const [zf, tf] = c.front, [zr, tr] = c.rear, [hb, ht] = c.half
  const around = [[0, 'f', 0], [0.45, 'f', 0.02], [0.8, 'f', 0.09], [0.93, 'f', 0.15], [1, 'f', 0.25], [1, 'p', 0.05], [1, 'p', -0.05], [0.995, 'b', 0], [0.9, 'r', -0.09], [0.78, 'r', -0.05], [0.42, 'r', -0.012], [0, 'r', 0]]
  const kinds = ['glass', 'glass', 'glass', 'paint', 'glass', 'post', 'glass', 'paint', 'glass', 'glass', 'glass']
  const heights = fine ? [0, 0.08, 0.3, 0.6, 0.86, 0.93, 1] : [0, 0.08, 0.88, 1]
  const ring = (t, inset = 1, up = 0) => around.map(([x, what, d]) => {
    const [z0, z1] = what === 'f' ? [zf, tf] : what === 'r' ? [zr, tr] : what === 'p' ? c.post : c.back
    const z = lerp(z0, z1, t) - d, half = lerp(hb, ht, t) + 0.025 * Math.sin(Math.PI * clamp(t, 0, 1)), m = (tf + tr) / 2
    return [x * half * inset, lerp(deck(z) - 0.02, c.roof, t) + up - (t === 1 ? 0.02 * x * x : 0), m + (z - m) * (0.25 + 0.75 * inset)]
  })
  const levels = [...heights.map((t) => [ring(t), t]), ...(fine ? [[0.95, 0.018], [0.8, 0.038], [0.45, 0.055], [0, 0.06]] : [[0.75, 0.04], [0, 0.055]]).map(([k, up]) => [ring(1, k, up), 2])]
  for (let i = 1; i < levels.length; i++) for (let j = 1; j < around.length; j++) {
    const [lo, a] = levels[i - 1], [hi, t] = levels[i], kind = a >= 0.08 && t <= 0.93 ? kinds[j - 1] : 'paint'
    const [hex, e] = kind === 'glass' ? [pane, GLASS] : kind === 'post' ? [black, 0] : [white, 1], flip = ([x, y, z]) => [-x, y, z]
    const [p, q, r, v] = [lo[j - 1], lo[j], hi[j], hi[j - 1]]
    quad(p, q, r, v, hex, e); quad(flip(q), flip(p), flip(v), flip(r), hex, e)
  }
  if (s.bed) {
    const [z0, z1] = s.bed, top = 1.15, w = W * 0.86
    b.box(0, (top - 0.02) * M, ((z0 + z1) / 2) * M, w * 2 * M, 0.05 * M, (z1 - z0) * M, 0x1d1f22, 0)
    if (fine) for (const k of [0.33, 0.66]) b.box(0, (top + 0.008) * M, lerp(z0, z1, k) * M, w * 1.96 * M, 0.01 * M, 0.02 * M, 0x34373b, 0)
  }
  // Under the car and inside the arches it is dark.
  b.box(0, 0.3 * M, 0, W * 1.5 * M, 0.14 * M, (s.axles[1] - s.axles[0] + 0.5) * M, 0x0a0b0c, 0)
  for (const a of s.axles) {
    b.box(0, 0.52 * M, a * M, W * 1.36 * M, 0.5 * M, arch * 1.96 * M, 0x08090a, 0)
    for (const m of [-1, 1]) {
      const x = (d) => m * (W - 0.235 + d) * M, y = R * M, z = a * M, rod = (d0, d1, r0, r1, hex, n, end) => b.rod([x(d0), y, z], [x(d1), y, z], r0 * M, hex, n, r1 * M, end, 0)
      if (!fine) { rod(0, 0.22, R, R, rubber, 9, true); rod(0.215, 0.23, R * 0.64, R * 0.6, alloy, 8, true); continue }
      rod(0, 0.18, R, R, rubber, 22, false); rod(0.18, 0.215, R, R * 0.9, rubber, 22, false); rod(0.215, 0.222, R * 0.9, R * 0.72, rubber, 22, true)
      rod(0.2, 0.226, R * 0.74, R * 0.7, alloy, 22, false); rod(0.223, 0.224, R * 0.68, R * 0.67, 0x24272b, 20, true)
      // Five wide spokes and a hub.
      for (let i = 0; i < 5; i++) {
        const t = (i / 5) * Math.PI * 2 + 0.3, dir = [Math.cos(t), Math.sin(t)], w = 0.045, far = R * 0.71, near = 0.05, out = x(0.236)
        const at = (r, k) => [out, y + (dir[1] * r + dir[0] * k) * M, z + (dir[0] * r - dir[1] * k) * M]
        const f = [at(near, -w * 0.7), at(far, -w), at(far, w), at(near, w * 0.7)]
        b.quad(...(m < 0 ? f : [...f].reverse()), alloy, 0)
      }
      rod(0.226, 0.244, 0.062, 0.05, chrome, 12, true)
    }
  }
  if (fine) for (const m of [-1, 1]) {
    // Mirrors.
    const z = c.front[0] - 0.36, y = deck(z) + 0.075
    b.box(m * (W * 0.965) * M, (y - 0.03) * M, z * M, 0.12 * M, 0.03 * M, 0.06 * M, black, 0)
    b.rod([m * (W + 0.02) * M, y * M, (z - 0.05) * M], [m * (W + 0.02) * M, y * M, (z + 0.02) * M], 0.085 * M, white, 10, 0.075 * M, true, 1)
    b.rod([m * (W + 0.02) * M, y * M, (z + 0.02) * M], [m * (W + 0.02) * M, y * M, (z + 0.075) * M], 0.075 * M, white, 10, 0.03 * M, true, 1)
    b.box(m * (W + 0.02) * M, y * M, (z - 0.054) * M, 0.12 * M, 0.09 * M, 0.01 * M, pane, GLASS)
  }
  return b.smooth(0.55).geometry('body')
}
export const cars = shapes.map((s) => [build(s, true), build(s, false)])
