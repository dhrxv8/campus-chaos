import * as T from 'three'
import { geo } from '../../geo/tempe.js'
import { relief } from '../../geo/massing.js'
import { mesh, texture } from '../geometry.js'
export const TAU = Math.PI * 2
export const building = (id) => geo.buildings.find((b) => b[0] === id)
export const extent = (id) => {
  const ring = building(id)[1][0], xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1])
  const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...zs), b = Math.max(...zs)
  return { ring, x: (l + r) / 2, z: (t + b) / 2, a: (r - l) / 2, b: (b - t) / 2 }
}
export const mix = (a, b, t) => a + (b - a) * t
export const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
// Surveyed roof heights of one building, sampled at the nearest cell.
export function survey(id) {
  const [u0, v0, step, nx, z, turn] = relief[id], ny = z.length / nx, c = Math.cos(turn), s = Math.sin(turn)
  const at = (i, j) => z[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))] / 10
  return (x, y) => at(Math.round((x * c + y * s - u0) / step), Math.round((y * c - x * s - v0) / step))
}
export const plaster = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.86 })
const tint = new T.Color()
// Collects flat faces and emits one mesh. Materials with a physical span get world-scale UVs.
export class Sheet {
  constructor(mat = plaster) {
    this.mat = mat
    this.pos = []
    this.color = []
    this.uv = []
  }
  quad(a, b, c, d, hex = 0xffffff, shade = 1, uv) {
    this.pos.push(...a, ...b, ...c, ...a, ...c, ...d)
    if (uv) {
      const [u0, v0, u1, v1] = uv
      this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1)
    } else if (this.mat.map) {
      const s = this.mat.userData.span || 1, e = [0, 1, 2].map((i) => b[i] - a[i]), f = [0, 1, 2].map((i) => d[i] - a[i])
      const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]
      const flat = Math.abs(n[1]) > 0.7 * Math.hypot(...n)
      const along = Math.abs(n[2]) > Math.abs(n[0]) ? 0 : 2
      for (const p of [a, b, c, a, c, d]) this.uv.push(...(flat ? [p[0] / s, p[2] / s] : [p[along] / s, p[1] / s]))
    }
    tint.setHex(hex).multiplyScalar(shade)
    for (let i = 0; i < 6; i++) this.color.push(tint.r, tint.g, tint.b)
  }
  // Wall between two plan points.
  wall(a, b, y0, y1, hex, shade, z0 = y0, z1 = y1) {
    this.quad([a[0], y0, a[1]], [b[0], z0, b[1]], [b[0], z1, b[1]], [a[0], y1, a[1]], hex, shade)
  }
  // Prism over a plan quad.
  slab(p, y0, y1, hex, shade = 1) {
    const at = ([x, z], y) => [x, y, z]
    this.quad(at(p[0], y1), at(p[1], y1), at(p[2], y1), at(p[3], y1), hex, shade)
    this.quad(at(p[0], y0), at(p[3], y0), at(p[2], y0), at(p[1], y0), hex, shade * 0.82)
    for (let i = 0; i < 4; i++) this.wall(p[i], p[(i + 1) % 4], y0, y1, hex, shade * 0.94)
  }
  add(root, name = '') {
    if (!this.pos.length) return null
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    if (this.uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    if (this.mat.vertexColors) g.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    g.computeVertexNormals()
    const m = mesh(root, g, this.mat, 0, 0, 0)
    m.name = name
    return m
  }
}
// Rows of individual chairs above, aluminium benches below. Tinted by vertex colour.
let chairs
export function seating() {
  if (chairs) return chairs
  const map = texture(256, 128, (c) => {
    c.fillStyle = '#5b5b5b'
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.roundRect(i * 64 + 6, 5, 52, 58, 12)
      c.fill()
      c.fillStyle = '#c9c9c9'
      c.fillRect(i * 64 + 10, 44, 44, 5)
    }
    c.fillStyle = '#ffffff'
    c.fillRect(0, 64, 256, 64)
    c.fillStyle = '#b4b4b4'
    c.fillRect(0, 92, 256, 5)
    for (let i = 0; i < 2; i++) c.fillRect(i * 128, 64, 4, 64)
  })
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 8
  chairs = new T.MeshStandardMaterial({ map, vertexColors: true, side: T.DoubleSide, roughness: 0.62 })
  return chairs
}
