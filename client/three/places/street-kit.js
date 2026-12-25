// Small modelling kit for street furniture: every template is a plain vertex list that gets
// stamped into one merged buffer for each map cell, so a whole block costs a few draw calls.
import * as T from 'three'
const tones = new Map()
const rgb = (hex) => tones.get(hex) || tones.set(hex, new T.Color(hex).toArray()).get(hex)
export class Batch {
  p = []; n = []; c = []; e = []; i = []
  // e holds a glow code or a paint flag for each vertex, or two texture coordinates.
  vert(x, y, z, nx, ny, nz, hex, e) {
    this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(...rgb(hex))
    if (e !== undefined) Array.isArray(e) ? this.e.push(...e) : this.e.push(e)
    return this.p.length / 3 - 1
  }
  quad(a, b, c, d, hex, e) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1
    const at = (q, k) => this.vert(...q, n[0] / l, n[1] / l, n[2] / l, hex, e && Array.isArray(e) ? e[k] : e)
    const s = at(a, 0); at(b, 1); at(c, 2); at(d, 3)
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3)
    return this
  }
  box(x, y, z, w, h, d, hex, e) {
    const [l, r, b, t, k, f] = [x - w / 2, x + w / 2, y - h / 2, y + h / 2, z - d / 2, z + d / 2]
    this.quad([l, b, f], [r, b, f], [r, t, f], [l, t, f], hex, e).quad([r, b, k], [l, b, k], [l, t, k], [r, t, k], hex, e)
    this.quad([r, b, f], [r, b, k], [r, t, k], [r, t, f], hex, e).quad([l, b, k], [l, b, f], [l, t, f], [l, t, k], hex, e)
    return this.quad([l, t, f], [r, t, f], [r, t, k], [l, t, k], hex, e).quad([l, b, k], [r, b, k], [r, b, f], [l, b, f], hex, e)
  }
  rod(a, b, r, hex, n = 6, end = r, cap = false, e) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A).normalize()
    const u = new T.Vector3(Math.abs(d.y) > 0.9 ? 1 : 0, Math.abs(d.y) > 0.9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u)
    const s = this.p.length / 3
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * Math.PI * 2, q = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t))
      this.vert(A.x + q.x * r, A.y + q.y * r, A.z + q.z * r, q.x, q.y, q.z, hex, e)
      this.vert(B.x + q.x * end, B.y + q.y * end, B.z + q.z * end, q.x, q.y, q.z, hex, e)
      if (k) { const j = s + k * 2; this.i.push(j - 2, j, j - 1, j, j + 1, j - 1) }
    }
    if (cap) {
      const m = this.vert(B.x, B.y, B.z, d.x, d.y, d.z, hex, e)
      for (let k = 0; k <= n; k++) {
        const t = (k / n) * Math.PI * 2, q = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t)).multiplyScalar(end)
        const j = this.vert(B.x + q.x, B.y + q.y, B.z + q.z, d.x, d.y, d.z, hex, e)
        if (k) this.i.push(m, j - 1, j)
      }
    }
    return this
  }
  path(points, r, hex, n = 6) { for (let k = 1; k < points.length; k++) this.rod(points[k - 1], points[k], r, hex, n); return this }
  stamp(t, x, y, z, a = 0, k = 1) {
    const s = this.p.length / 3, c = Math.cos(a), q = Math.sin(a), { p, n } = t
    for (let j = 0; j < p.length; j += 3) {
      this.p.push(x + (p[j] * c + p[j + 2] * q) * k, y + p[j + 1] * k, z + (p[j + 2] * c - p[j] * q) * k)
      this.n.push(n[j] * c + n[j + 2] * q, n[j + 1], n[j + 2] * c - n[j] * q)
    }
    for (const v of t.c) this.c.push(v)
    for (const v of t.e) this.e.push(v)
    for (const v of t.i) this.i.push(s + v)
    return this
  }
  // Share normals between neighbouring faces that meet at a shallow angle.
  smooth(limit = .62) {
    const at = new Map(), n = this.n, out = n.slice()
    for (let k = 0; k < n.length; k += 3) { const key = this.p.slice(k, k + 3).map((v) => Math.round(v * 500)).join(); at.has(key) ? at.get(key).push(k) : at.set(key, [k]) }
    for (const same of at.values()) for (const k of same) {
      const s = [0, 0, 0]
      for (const j of same) if (n[k] * n[j] + n[k + 1] * n[j + 1] + n[k + 2] * n[j + 2] > limit) for (let q = 0; q < 3; q++) s[q] += n[j + q]
      const l = Math.hypot(...s) || 1; for (let q = 0; q < 3; q++) out[k + q] = s[q] / l
    }
    this.n = out
    return this
  }
  geometry(extra, size = 1) {
    if (!this.i.length) return null
    const g = new T.BufferGeometry(), f = (a, k) => new T.BufferAttribute(new Float32Array(a), k)
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3))
    if (extra) g.setAttribute(extra, f(this.e, size))
    g.setIndex(new T.BufferAttribute(new (this.p.length > 196600 ? Uint32Array : Uint16Array)(this.i), 1))
    g.computeBoundingSphere()
    return g
  }
}
const steel = 0x8d9194, dark = 0x2f3236, bronze = 0x3d352e, tan = 0xb9ab95, yellow = 0xd8a31f, stone = 0xb5aca0
// Glow codes: 1-3 red, amber, green on the east-west axis, 4-6 north-south, 7 lamps, 8 call box, 9-12 walk signals.
export const LAMP = 7, HELP = 8
const make = (fn) => { const solid = new Batch(), glow = new Batch(); fn(solid, glow); return { solid, glow } }
// Local +z faces the road, one unit is 1.6 m, and posts start below ground for sloping sites.
export const templates = {
  cobra: make((b, g) => {
    b.rod([0, -.2, 0], [0, 5.2, 0], .062, steel, 8, .036).rod([0, -.2, 0], [0, .1, 0], .13, stone, 8, .12, true).box(0, .42, .055, .07, .14, .02, 0x74787a)
    b.path([[0, 5.05, 0], [0, 5.38, .28], [0, 5.52, .75], [0, 5.55, 1.3]], .026, steel, 5)
    b.box(0, 5.555, 1.52, .17, .06, .46, 0x9a9d9e).box(0, 5.6, 1.44, .12, .05, .24, 0x85898a)
    g.box(0, 5.518, 1.56, .13, .02, .3, 0xffe2b0, LAMP)
  }),
  lamp: make((b, g) => {
    b.rod([0, -.2, 0], [0, .24, 0], .085, bronze, 8, .07, true).rod([0, .2, 0], [0, 2.5, 0], .042, bronze, 8, .034)
    b.rod([0, 2.5, 0], [0, 2.58, 0], .1, bronze, 10, .12, true).rod([0, 2.84, 0], [0, 2.9, 0], .22, bronze, 12, .1, true).rod([0, 2.84, 0], [0, 2.835, 0], .22, bronze, 12, .01)
    for (let k = 0; k < 3; k++) b.rod([.1 * Math.cos(k * 2.094), 2.56, .1 * Math.sin(k * 2.094)], [.1 * Math.cos(k * 2.094), 2.85, .1 * Math.sin(k * 2.094)], .009, bronze, 4)
    g.rod([0, 2.58, 0], [0, 2.84, 0], .078, 0xffdfae, 10, .078, false, LAMP)
  }),
  shelter: make((b, g) => {
    for (const x of [-1.15, 1.15]) {
      b.box(x, .82, -.36, .07, 2.04, .07, bronze)
      b.path([[x, 1.8, -.36], [x, 1.94, .1], [x, 1.98, .5]], .03, bronze, 5)
    }
    b.quad([-1.35, 1.83, -.52], [-1.35, 2.03, .56], [1.35, 2.03, .56], [1.35, 1.83, -.52], 0xd9d3c6).quad([-1.35, 1.8, -.52], [1.35, 1.8, -.52], [1.35, 2, .56], [-1.35, 2, .56], 0xa39c90)
    b.box(0, 2.015, .565, 2.72, .07, .03, 0x7a2438).box(0, 1.815, -.525, 2.72, .06, .03, bronze)
    for (let k = 0; k < 9; k++) b.box(0, .38 + k * .145, -.36, 2.3, .085, .022, tan)
    b.box(-.25, .3, -.1, 1.45, .045, .3, 0x8a6a4c)
    for (const x of [-.85, .35]) b.box(x, .06, -.1, .05, .46, .22, bronze)
    b.box(1.15, .95, .02, .05, 1.25, .62, bronze).box(1.122, .95, .02, .01, 1.12, .52, 0xe8e2d2).box(1.115, 1.2, .02, .008, .34, .44, 0x4f7f97)
    g.box(0, 1.86, -.05, 1.7, .02, .05, 0xffe9c4, LAMP)
  }),
  busstop: make((b) => b.rod([0, -.2, 0], [0, 1.72, 0], .022, steel, 6, .022, true)),
  stop: make((b) => b.rod([0, -.2, 0], [0, 1.62, 0], .022, steel, 6, .022, true)),
  plate: make((b) => b.rod([0, -.2, 0], [0, 1.93, 0], .024, steel, 6, .024, true).box(0, 1.94, 0, .06, .05, .06, dark)),
  rack: make((b) => { for (const x of [-.6, 0, .6]) b.path([[x, -.15, -.24], [x, .44, -.24], [x, .53, -.15], [x, .53, .15], [x, .44, .24], [x, -.15, .24]], .019, steel, 5) }),
  bin: make((b) => {
    b.rod([0, -.1, 0], [0, .56, 0], .17, bronze, 12, .185).rod([0, .56, 0], [0, .6, 0], .2, dark, 12, .2, true).rod([0, .6, 0], [0, .7, 0], .17, dark, 12, .06, true)
    for (const y of [.16, .3, .44]) b.rod([0, y, 0], [0, y + .02, 0], .19, 0x57493d, 12, .19)
  }),
  bollard: make((b) => b.rod([0, -.15, 0], [0, .55, 0], .062, dark, 10, .062).rod([0, .55, 0], [0, .6, 0], .062, dark, 10, .02, true).rod([0, .46, 0], [0, .5, 0], .064, 0xd9d4c4, 10, .064)),
  planter: make((b) => {
    b.quad([-.5, .46, .5], [.5, .46, .5], [.5, .46, -.5], [-.5, .46, -.5], 0x5b4636)
    for (const [x, z, w, d] of [[0, .48, 1.06, .1], [0, -.48, 1.06, .1], [.48, 0, .1, .86], [-.48, 0, .1, .86]]) b.box(x, .17, z, w, .7, d, 0xa9664c).box(x, .535, z, w + .03, .04, d + .03, stone)
    let v = 7
    const r = () => (v = (v * 16807) % 2147483647) / 2147483647
    for (let k = 0; k < 520; k++) {
      const e = Math.sqrt(r()) * .5, t = r() * 6.283, h = .5 + Math.sqrt(1 - e * e * 3.4) * (.3 + r() * .12), x = Math.sin(t) * e, z = Math.cos(t) * e, d = .022 + r() * .022, q = r() * 6.283
      const c = k % 6 === 0 ? [0xd9497a, 0xf0b335, 0xe9733c][k % 3] : [0x5f7f3d, 0x76964a, 0x86a659][k % 3], u = Math.cos(q) * d, w = Math.sin(q) * d, s = b.p.length / 3
      for (const [i, j] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) b.vert(x + u * i - w * j, h + j * d * .7 + (k % 6 ? 0 : .04), z + w * i + u * j, x * 1.4, .9, z * 1.4, c)
      b.i.push(s, s + 1, s + 2, s, s + 2, s + 3, s + 2, s + 1, s, s + 3, s + 2, s)
    }
  }),
  callbox: make((b, g) => {
    b.rod([0, -.2, 0], [0, 1.95, 0], .085, 0x2c5f9e, 10, .085, true).box(0, .98, .08, .15, .42, .06, 0xc9ccce).box(0, .88, .113, .05, .05, .01, 0xb42a28)
    g.rod([0, 1.95, 0], [0, 2.08, 0], .075, 0x3f7dff, 10, .06, true, HELP)
  }),
  hydrant: make((b) => {
    b.rod([0, -.1, 0], [0, .05, 0], .12, yellow, 10, .12, true).rod([0, .05, 0], [0, .36, 0], .08, yellow, 10, .078).rod([0, .36, 0], [0, .47, 0], .1, yellow, 10, .03, true)
    b.rod([-.15, .28, 0], [.15, .28, 0], .036, stone, 8, .036, true).rod([0, .25, 0], [0, .25, .14], .048, stone, 8, .048, true)
  }),
  meter: make((b) => b.rod([0, -.15, 0], [0, .8, 0], .02, steel, 6).box(0, .9, 0, .1, .2, .075, 0x595f64).rod([0, 1, 0], [0, 1.045, 0], .052, 0x595f64, 8, .025, true).box(0, .95, -.04, .066, .06, .008, 0xa9c4bd)),
  bench: make((b) => {
    for (let j = -1; j < 2; j++) b.box(0, .295, .1 * j, 1.19, .04, .084, 0x9a6a45)
    for (let j = 0; j < 3; j++) b.box(0, .44 + j * .095, -.17 - j * .012, 1.19, .072, .035, 0xa87650)
    for (const k of [-.46, .46]) b.box(k, .08, 0, .05, .42, .26, dark).box(k, .45, -.2, .045, .36, .04, dark).box(k, .47, .02, .045, .03, .34, dark)
  }),
  cabinet: make((b) => b.box(0, .02, 0, .66, .16, .5, stone).box(0, .52, 0, .56, .86, .38, 0xa6aaa6).box(0, .97, 0, .6, .04, .42, 0x8f938f).box(0, .52, .194, .5, .76, .008, 0x989c98).box(.2, .55, .202, .03, .1, .012, dark)),
  pedhead: make((b, g) => {
    b.rod([0, -.2, 0], [0, 1.88, 0], .042, steel, 8, .04, true).box(0, 1.68, .1, .27, .27, .12, 0x24262a).box(0, .68, .05, .08, .14, .04, yellow).box(0, .92, .045, .15, .2, .012, 0xe9e6da)
    g.box(-.055, 1.68, .163, .09, .15, .006, 0xff6a1f, 9).box(.055, 1.68, .163, .06, .16, .006, 0xf4fbff, 10)
  }),
}
// Which walk signal lights depends on the direction of the crossing.
templates.pedhead2 = { solid: templates.pedhead.solid, glow: Object.assign(new Batch(), templates.pedhead.glow, { e: templates.pedhead.glow.e.map((v) => v + 2) }) }
export function bike(tone) {
  const b = new Batch()
  for (const z of [-.33, .33]) for (let k = 0; k < 10; k++) {
    const a = (k * Math.PI) / 5, d = a + Math.PI / 5
    b.rod([0, .21 + .205 * Math.sin(a), z + .205 * Math.cos(a)], [0, .21 + .205 * Math.sin(d), z + .205 * Math.cos(d)], .013, 0x1e1f21, 3)
    if (k % 2) b.rod([0, .21, z], [0, .21 + .2 * Math.sin(a), z + .2 * Math.cos(a)], .003, 0xb5b8ba, 3)
  }
  b.path([[0, .21, -.33], [0, .2, -.06], [0, .52, -.13], [0, .21, -.33]], .012, tone, 4).path([[0, .2, -.06], [0, .53, .22], [0, .5, -.12]], .014, tone, 4)
  b.path([[0, .21, .33], [0, .53, .22], [0, .62, .2]], .012, tone, 4).rod([-.15, .63, .19], [.15, .63, .19], .011, 0x25272a, 4).rod([0, .5, -.12], [0, .6, -.15], .01, steel, 4)
  return b.box(0, .61, -.16, .065, .03, .16, 0x25272a)
}
// Mast arm reaching over the approach along local -x, heads facing local +z.
export function signal(arm, heads, axis) {
  return make((b, g) => {
    b.rod([0, -.2, 0], [0, .12, 0], .16, stone, 8, .15, true).rod([0, .1, 0], [0, 5.3, 0], .095, steel, 10, .055, true)
    b.rod([0, 3.62, 0], [-arm, 3.86, 0], .062, steel, 8, .032, true)
    b.path([[0, 5.15, 0], [-.5, 5.5, 0], [-1.25, 5.58, 0]], .026, steel, 5).box(-1.45, 5.58, 0, .44, .06, .17, 0x9a9d9e)
    g.box(-1.48, 5.545, 0, .3, .02, .13, 0xffe2b0, LAMP)
    const head = (x, y) => {
      b.box(x, y, .1, .36, .86, .012, 0x17181a).box(x, y, .17, .23, .72, .13, 0x26282b)
      for (let k = 0; k < 3; k++) {
        const v = y + .225 - k * .225
        b.box(x, v + .095, .29, .19, .012, .13, 0x17181a)
        g.rod([x, v, .236], [x, v, .243], .078, [0xff2a1a, 0xffa51a, 0x25ff8a][k], 10, .078, true, 1 + k + axis * 3)
      }
    }
    for (let k = 0; k < heads; k++) { const x = -arm + .2 + k * Math.min(1.7, (arm - .6) / heads); head(x, 3.86 + (.24 * (x + arm)) / -arm) }
    head(-.02, 2.35)
  })
}
// Rail platform canopy: local +z faces the track.
export function canopy(depth) {
  return make((b, g) => {
    const w = depth / 2 + .15
    for (const x of [-1.85, 1.85]) {
      b.box(x, 1.05, 0, .12, 2.5, .12, 0x6d7276).path([[x, 1.7, 0], [x, 2.24, w * .7]], .035, 0x6d7276, 5).path([[x, 1.7, 0], [x, 2.08, -w * .7]], .035, 0x6d7276, 5)
      b.quad([x - .04, 2.06, -w], [x + .04, 2.06, -w], [x + .04, 2.3, w], [x - .04, 2.3, w], 0x5c6164)
    }
    const top = (z) => 2.26 + z * .1 + z * z * .05
    for (let k = 0; k < 6; k++) {
      const a = -w + (k * w) / 3, d = a + w / 3 - .025
      b.quad([-2.75, top(a), a], [-2.75, top(d), d], [2.75, top(d), d], [2.75, top(a), a], 0xe4dfd2).quad([-2.75, top(a) - .02, a], [2.75, top(a) - .02, a], [2.75, top(d) - .02, d], [-2.75, top(d) - .02, d], 0xaaa598)
    }
    for (const x of [-2.6, -.9, .9, 2.6]) b.quad([x, top(-w) - .03, -w], [x + .05, top(-w) - .03, -w], [x + .05, top(w) - .03, w], [x, top(w) - .03, w], 0x5c6164)
    b.box(0, .3, 0, 1.6, .05, .32, 0x9a9d9e).box(-.65, .1, 0, .05, .4, .24, dark).box(.65, .1, 0, .05, .4, .24, dark).box(1.32, 1, 0, .5, 1, .05, dark)
    for (const z of [-.028, .028]) b.box(1.32, 1.02, z, .42, .84, .004, 0xe7e2d3).box(1.32, 1.24, z * 1.1, .36, .3, .004, 0x51808f)
    g.box(0, 2.16, 0, 3.3, .02, .06, 0xffecca, LAMP)
  })
}
// Overhead line mast between the tracks. Reaches are towards local -x and +x.
export function mast(right, left) {
  const b = new Batch().rod([0, -.2, 0], [0, .08, 0], .15, stone, 8, .15, true).rod([0, 0, 0], [0, 4.35, 0], .085, 0x6f7477, 8, .06, true)
  for (const [k, r] of [[-1, right], [1, left]]) if (r > .05) {
    b.rod([0, 4.02, 0], [k * (r + .1), 4.02, 0], .024, 0x6f7477, 5).rod([0, 3.7, 0], [k * r * .9, 3.98, 0], .016, 0x6f7477, 4)
    b.rod([k * r, 3.55, 0], [k * r, 4, 0], .012, dark, 4).rod([k * r * .5, 3.98, 0], [k * r * .5 + k * .1, 3.98, 0], .04, 0x7b4a35, 6)
  }
  return b
}
// Cars. Paint is white and multiplied by the instance colour where the flag is 1.
// Sections run along the length: [z, bottom, waist height, half width].
const bodies = [
  { len: 1.42, sect: [[-1.42, .2, .44, .46], [-1.36, .13, .56, .53], [-.95, .11, .6, .565], [.55, .11, .57, .57], [1.1, .11, .5, .55], [1.36, .13, .42, .49], [1.43, .2, .34, .4]], roof: [[-1.12, .59], [-.66, .87], [.12, .9], [.66, .56]], wheels: [-.86, .88] },
  { len: 1.45, sect: [[-1.44, .22, .6, .5], [-1.4, .16, .7, .56], [-.9, .14, .7, .59], [.6, .14, .67, .595], [1.15, .14, .62, .57], [1.38, .17, .52, .52], [1.45, .24, .42, .43]], roof: [[-1.4, .7], [-1.18, 1.06], [.2, 1.08], [.72, .66]], wheels: [-.88, .9] },
  { len: 1.72, sect: [[-1.7, .3, .68, .56], [-1.66, .22, .7, .59], [-.4, .18, .7, .6], [.7, .18, .7, .605], [1.4, .18, .67, .59], [1.64, .22, .58, .55], [1.71, .3, .46, .47]], roof: [[-.42, .7], [-.3, 1.1], [.38, 1.12], [.86, .69]], wheels: [-1.02, 1.1], bed: true },
]
export const cars = bodies.map((s) => [true, false].map((fine) => {
  const b = new Batch(), white = 0xffffff, glass = 0x10181c
  const ring = ([z, lo, hi, w]) => [[-w * .9, lo, z], [-w, lo + .1, z], [-w, hi - .1, z], [-w * .9, hi, z], [w * .9, hi, z], [w, hi - .1, z], [w, lo + .1, z], [w * .9, lo, z]]
  const sect = fine ? s.sect : [s.sect[1], s.sect[3], s.sect[5]], rings = sect.map(ring)
  for (let k = 1; k < rings.length; k++) for (let j = 0; j < 7; j++) b.quad(rings[k - 1][j], rings[k][j], rings[k][j + 1], rings[k - 1][j + 1], white, 1)
  for (const [q, turn] of [[rings[0], 1], [rings.at(-1), 0]]) for (const f of [[0, 1, 6, 7], [1, 2, 5, 6], [2, 3, 4, 5]]) b.quad(...(turn ? f : [...f].reverse()).map((k) => q[k]), white, 1)
  const w = s.sect[3][3] * .9, half = (y) => w - (y - s.roof[0][1]) * .34, R = s.roof
  for (let k = 1; k < 4; k++) {
    const [z, y] = R[k - 1], [Z, Y] = R[k], h = half(y), H = half(Y), roof = k === 2
    b.quad([-h, y, z], [-H, Y, Z], [H, Y, Z], [h, y, z], roof ? white : glass, roof ? 1 : 0)
    const lo = R[0][1] - .03, inset = .055
    if (roof) for (const m of [-1, 1]) {
      const B = [m * w, lo, R[0][0]], C = [m * w, lo, R[3][0]], D = [m * H, Y, Z], A = [m * h, y, z]
      const side = m < 0 ? [B, C, D, A] : [C, B, A, D]
      b.quad(...side, white, 1)
      if (!fine) continue
      const out = m * .006
      const pane = (z0, z1, t0, t1) => { const p = (z, v) => [m * (w + (h - w) * v) + out, lo + (Math.min(y, Y) - lo) * v, z]; const q = [p(z0, .16), p(z1, .16), p(t1, .9), p(t0, .9)]; b.quad(...(m < 0 ? q : [q[1], q[0], q[3], q[2]]), glass, 0) }
      const mid = (z + Z) / 2, L = R[0][0], F = R[3][0]
      pane(L + .16 + (z - L) * .1, mid - .03, z + .03, mid - .03); pane(mid + .03, F - .16 - (F - Z) * .1, mid + .03, Z - .03)
    }
  }
  if (s.bed) b.box(0, .705, -1.05, .96, .01, 1.12, 0x222426, 0)
  for (const z of s.wheels) for (const m of [-1, 1]) {
    const x = m * (s.sect[3][3] - .12), r = s.bed ? .235 : .205, n = fine ? 12 : 6
    b.rod([x, r, z], [x + m * .135, r, z], r, 0x17181a, n, r, true, 0)
    if (fine) b.rod([x + m * .13, r, z], [x + m * .143, r, z], r * .64, 0xa7abae, 10, r * .5, true, 0)
  }
  const f = s.sect.at(-2), k = s.sect[1]
  for (const m of [-1, 1]) {
    b.box(m * f[3] * .72, f[2] - .1, f[0] + .03, f[3] * .4, .07, .07, 0xe8edf0, 0).box(m * k[3] * .78, k[2] - .13, k[0] - .035, k[3] * .32, .1, .06, 0xa01418, 0)
    if (fine) b.box(m * (s.sect[3][3] + .05), s.roof[3][1] + .06, s.roof[3][0] - .12, .1, .07, .07, 0xffffff, 1)
  }
  if (fine) b.box(0, .2, 0, s.sect[3][3] * 2.02, .05, s.len * 1.25, 0x1b1c1e, 0).box(0, f[2] - .16, f[0] + .05, f[3] * .8, .09, .05, 0x1c1e20, 0).box(0, .32, k[0] - .05, .32, .09, .03, 0xe0ddd0, 0)
  return b.smooth().geometry('body')
}))
