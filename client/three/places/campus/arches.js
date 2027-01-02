// Walls of round-cornered concrete arches: piers, spandrels and the splayed inner edge, seen from both sides.
import { M, sheet, wallMats } from './kit.js'
import { line } from './ground.js'
let made
// Exposed aggregate at its real size: pebbles of about a centimetre.
const pebbles = (k) => { if (!made) { made = true; sheet('pebble', 1.25, (c, r) => { for (let i = 0; i < 15000; i++) { const v = 196 + r() * 56; c.fillStyle = `rgb(${v},${v - 6},${v - 15})`; c.beginPath(); c.arc(r() * 512, r() * 512, 1.2 + r() * 2.1, 0, 7); c.fill() } }) } Object.assign(k.m, wallMats()) }

// From plan point a to b, the front on the side line() faces; n openings between floor y0 and top y1 (world units).
// In metres: pier width, r corner radius, head above the opening, drop and side of the inner edge, deep wall thickness.
export function arches(k, a, b, n, y0, y1, { pier = 0.4, r = 1.1, head = 0.3, drop = 0.42, side = 0.08, deep = 0.55, mat = 'pebble', hex = 0xc9bba8, ends = true, steps = 6 } = {}) {
  pebbles(k)
  const f = line(a, b), g = line(b, a), p = pier * M, bay = (f.l - p) / n, d = deep * M, s = side * M, key = 'wall ' + mat
  const curve = (u0, u1, top, R) => {
    const list = [[u0, y0]]
    for (const [c, from] of [[u0 + R, Math.PI], [u1 - R, Math.PI / 2]]) for (let i = 0; i <= steps; i++) { const t = from - (i / steps) * (Math.PI / 2); list.push([c + R * Math.cos(t), top - R + R * Math.sin(t)]) }
    return [...list, [u1, y0]]
  }
  for (let i = 0; i <= n; i++) {
    const u = i * bay; k.poly(f, [[u, y0], [u + p, y0], [u + p, y1], [u, y1]], mat, hex)
    const l0 = Math.max(0, u - s), l1 = Math.min(f.l, u + p + s); k.poly(g, [[f.l - l1, y0], [f.l - l0, y0], [f.l - l0, y1], [f.l - l1, y1]], mat, hex, d, 0.94)
    if (i === n) break
    const out = curve(u + p, u + bay, y1 - head * M, r * M), inn = curve(u + p + s, u + bay - s, y1 - (head + drop) * M, r * M * 0.88)
    for (let j = 1; j < out.length; j++) {
      const [A, B, C, D] = [out[j - 1], out[j], inn[j - 1], inn[j]]
      if (B[0] - A[0] > 1e-4) k.poly(f, [A, B, [B[0], y1], [A[0], y1]], mat, hex)
      if (D[0] - C[0] > 1e-4) k.poly(g, [[f.l - D[0], D[1]], [f.l - C[0], C[1]], [f.l - C[0], y1], [f.l - D[0], y1]], mat, hex, d, 0.94)
      const h = Math.hypot(B[0] - A[0], B[1] - A[1])
      if (h > 1e-4) k.quad(key, k.P(f, ...A, 0), k.P(f, ...C, -d), k.P(f, ...D, -d), k.P(f, ...B, 0), hex, [0, 0, d / 1.2, h / 1.2], 0.97)
    }
  }
  if (!ends) return
  k.quad(key, k.P(f, 0, y0, -d), k.P(f, 0, y0, 0), k.P(f, 0, y1, 0), k.P(f, 0, y1, -d), hex, [0, 0, d / 1.2, (y1 - y0) / 1.2])
  k.quad(key, k.P(f, f.l, y0, 0), k.P(f, f.l, y0, -d), k.P(f, f.l, y1, -d), k.P(f, f.l, y1, 0), hex, [0, 0, d / 1.2, (y1 - y0) / 1.2])
}
