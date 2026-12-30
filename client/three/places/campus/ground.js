// Draws built ground (terraces, courts, ramps and steps from client/geo/levels.js): walls, treads, rims and rails.
import { built } from '../../../geo/navigation.js'
import { closed, level } from '../../../geo/levels.js'
import { M } from './kit.js'
export const line = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { a, t, n: [-t[1], t[0]], l } }
// wall is a colour, or a function from a drop and the plan position of its left end to one. edge: pale line along walked edges.
// rails: 'fall' sets a rail wherever people could fall, false sets none.
export function builtGround(k, name, { wall = 0xcfc3b2, edge = 0xf0e9dc, tread = 0xcdbda8, low = 0xc9baa6, mat = 'concrete', rim, hedge = 0x5f7340, rail = 0x6f6a64, rails = 'fall' } = {}) {
  const here = built.find((s) => s.name === name), walk = (r) => r && !closed.has(r[4]) && r[4] !== 'beside'
  for (const d of here.drops) {
    // The low side lies along s · n; face() wants its edge running left to right for someone standing there.
    const n = d.n === 'x' ? [d.s, 0] : [0, d.s], flip = (d.b[0] - d.a[0]) * n[1] - (d.b[1] - d.a[1]) * n[0] < 0, [p, q] = flip ? [d.b, d.a] : [d.a, d.b], [h0, h1] = flip ? [d.hi[1], d.hi[0]] : d.hi, [l0, l1] = flip ? [d.lo[1], d.lo[0]] : d.lo
    const e = line(p, q), most = Math.max(h0 - l0, h1 - l1), hex = typeof wall === 'function' ? wall(d, p) : wall
    if (most < 0.02) continue
    k.poly(e, [[0, l0 - 0.3], [e.l, l1 - 0.3], [e.l, h1], [0, h0]], most > 0.3 ? mat : 'paint', most > 0.3 ? hex : low)
    if (most > 0.5 && edge !== undefined && walk(d.top)) k.poly(e, [[0, h0 - 0.2], [e.l, h1 - 0.2], [e.l, h1 + 0.005], [0, h0 + 0.005]], 'paint', edge, 0.015)
    // Rails where someone could fall.
    const fall = rails && most > 0.28 && !(d.foot?.[4] === 'bed' && most < 0.5) && (walk(d.top) || (d.foot && d.foot[4] !== 'beside' && (!d.top || d.top[4] === 'beside' || (d.top[4] === 'block' && d.top[3] - d.top[1] > 4))))
    if (fall) {
      const count = Math.max(1, Math.round(e.l / 0.1)), at = (u) => h0 + ((h1 - h0) * u) / e.l
      for (const [h, t] of [[0.68, 0.045], [0.07, 0.025]]) k.bar(e, 0, h0 + h, e.l, h1 + h, -0.09, t, 0.045, rail, 'fbtu')
      for (let i = 0; i <= count; i++) { const u = Math.min(e.l - 0.012, Math.max(0.012, (i * e.l) / count)), post = i % 12 === 0; k.on(e, u, at(u) + 0.35, -0.09, post ? 0.045 : 0.016, 0.7, post ? 0.045 : 0.016, rail, post ? 'fbrl' : 'fb') }
    }
  }
  for (const r of here.rows) {
    const [x0, z0, x1, z1, kind, a, b, c] = r
    if (level.has(kind) && kind !== 'pit' && kind !== 'flat') { // boxes and planters have a rim
      if (kind === 'bed' && a > (rim ?? 2.2)) k.box((x0 + x1) / 2, a * M + 0.14, (z0 + z1) / 2, x1 - x0 - 0.16, 0.3, z1 - z0 - 0.16, hedge)
      if (kind === 'block' && x1 - x0 > 1 && z1 - z0 > 1.6) { k.box((x0 + x1) / 2, a * M + 0.02, (z0 + z1) / 2, x1 - x0 - 0.2, 0.05, z1 - z0 - 0.2, 0x3b4248); for (let i = 1; i < 4; i++) k.box((x0 + x1) / 2, a * M + 0.05, z0 + ((z1 - z0) * i) / 4, x1 - x0, 0.05, 0.05, 0x8d857b) }
      else if (kind === 'block') k.quad('paint', [x0, a * M + 0.004, z1], [x1, a * M + 0.004, z1], [x1, a * M + 0.004, z0], [x0, a * M + 0.004, z0], typeof wall === 'function' ? wall({ top: r }, [x0, z0]) : wall)
    }
    if (kind === 'pit') k.quad('paint', [x0, a * M + 0.02, z1], [x1, a * M + 0.02, z1], [x1, a * M + 0.02, z0], [x0, a * M + 0.02, z0], 0x2a2724)
    if (kind === 'steps') {
      const n = Math.max(2, Math.round(Math.abs(b - c) / 0.158)), foot = Math.min(b, c) - 0.25
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, h = b + (c - b) * (i + 0.5) / n, y = ((h + foot) / 2) * M, H = (h - foot) * M
        if (a === 'z') k.box((x0 + x1) / 2, y, z0 + ((z1 - z0) * (t0 + t1)) / 2, x1 - x0, H, (z1 - z0) / n, tread, 0, 'fbt'); else k.box(x0 + ((x1 - x0) * (t0 + t1)) / 2, y, (z0 + z1) / 2, (x1 - x0) / n, H, z1 - z0, tread, 0, 'rltfb')
      }
    }
    if (kind === 'corner') {
      const n = Math.max(2, Math.round(Math.abs(b - a) / 0.158))
      for (let i = 0; i < n; i++) {
        const h = a + ((b - a) * (i + 0.5)) / n, X = x0 + ((x1 - x0) * i) / n, depth = (z1 - z0) * (1 - i / n)
        const north = c === 'north'
        k.box((X + x1) / 2, ((h + a - 0.25) / 2) * M, north ? z1 - depth / 2 : z0 + depth / 2, x1 - X, (h - a + 0.25) * M, depth, tread, 0, north ? 'blt' : 'flt')
      }
    }
  }
}
