// Old Main lawn: lantern posts, plain maroon and gold banners, pennant strings and the brick
// planter at University Drive. Posts stand where the 2025 aerial photo shows them.
import * as T from 'three'
import { lanterns } from '../../geo/plazas.js'
import { palmCourt } from '../../geo/navigation.js'
import { group, box, bake } from '../geometry.js'

const maroon = 0x8c1d3f, gold = 0xffc232
// Cloth that hangs from its top edge and moves in the wind. slack is 0 at the string, 1 at the tip.
export function cloth(time) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.75 })
  m.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = 'attribute float slack;uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float gust=sin(time*2.3+position.x*1.9+position.z*2.7)*.6+sin(time*3.7+position.z*5.1)*.4;
      transformed.x+=slack*(gust*.09+.03);transformed.z+=slack*gust*.05;transformed.y+=slack*abs(gust)*.018;`)
  }
  return m
}
export class Cloth {
  p = []; n = []; c = []; s = []
  tri(points, slack, normal, hex) { const k = new T.Color(hex); points.forEach((q, i) => { this.p.push(...q); this.n.push(...normal); this.c.push(k.r, k.g, k.b); this.s.push(slack[i]) }) }
  // A banner on a post: rows of quads so that it can billow.
  banner(x, y, z, dir, w, h, hex, trim) {
    const rows = 6
    for (let i = 0; i < rows; i++) {
      const y0 = y - (h * i) / rows, y1 = y - (h * (i + 1)) / rows, f = (t) => 0.5 * Math.sin(Math.PI * t), a = f(i / rows), b = f((i + 1) / rows), tone = i === 0 || i === rows - 1 ? trim : hex, X = x + dir * 0.05, Y = x + dir * (0.05 + w)
      this.tri([[X, y0, z], [Y, y0, z], [Y, y1, z]], [a, a, b], [0, 0.2, -1], tone); this.tri([[X, y0, z], [Y, y1, z], [X, y1, z]], [a, b, b], [0, 0.2, -1], tone)
    }
  }
  string(a, b, sag, count) {
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = [(b[2] - a[2]) / l, 0.2, -(b[0] - a[0]) / l]
    for (let i = 0; i < count; i++) {
      const p = at((i + 0.12) / count), q = at((i + 0.88) / count), m = at((i + 0.5) / count)
      this.tri([p, q, [m[0], m[1] - 0.36, m[2]]], [0, 0, 1], n, i % 2 ? gold : maroon)
      const e = at(i / count), f = at((i + 1) / count)
      this.tri([e, f, [f[0], f[1] - 0.012, f[2]]], [0, 0, 0], n, 0xe9dcc4); this.tri([e, [f[0], f[1] - 0.012, f[2]], [e[0], e[1] - 0.012, e[2]]], [0, 0, 0], n, 0xe9dcc4)
    }
  }
  mesh(m) {
    const g = new T.BufferGeometry()
    for (const [k, v, n] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['slack', this.s, 1]]) g.setAttribute(k, new T.Float32BufferAttribute(v, n))
    const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o
  }
}
export function build(root, { elevation }) {
  const time = { value: 0 }, o = group(root), flags = new Cloth(), iron = 0x2b2a2c
  o.name = 'Old Main lawn'
  const posts = group(o)
  const post = (x, y, z) => {
    const c = (h, r0, r1, len, hex, n = 10) => { const k = new T.Mesh(new T.CylinderGeometry(r0, r1, len, n), new T.MeshStandardMaterial({ color: hex })); k.position.set(x, y + h, z); posts.add(k) }
    c(0.12, 0.13, 0.17, 0.36, iron); c(0.42, 0.06, 0.12, 0.26, iron); c(1.6, 0.038, 0.055, 2.3, iron); c(2.76, 0.1, 0.05, 0.1, iron); c(3.2, 0.17, 0.2, 0.05, iron); c(3.29, 0.05, 0.19, 0.16, iron); c(3.41, 0.012, 0.035, 0.12, iron, 6)
    for (let i = 0; i < 6; i++) { const a = i * 1.0472, k = new T.Mesh(new T.BoxGeometry(0.014, 0.4, 0.014), new T.MeshStandardMaterial({ color: iron })); k.position.set(x + Math.cos(a) * 0.145, y + 2.99, z + Math.sin(a) * 0.145); posts.add(k) }
  }
  const globes = new T.InstancedMesh(new T.CylinderGeometry(0.135, 0.095, 0.38, 10), new T.MeshStandardMaterial({ color: 0xfff1d2, emissive: 0xffc877, emissiveIntensity: 0.15, roughness: 0.5 }), lanterns.length)
  const M = new T.Matrix4()
  lanterns.forEach(([x, z, side], i) => {
    const y = elevation(x, z)
    post(x, y, z); globes.setMatrixAt(i, M.makeTranslation(x, y + 2.99, z))
    for (const h of [1.42, 2.54]) box(posts, x + side * 0.31, y + h, z, 0.62, 0.022, 0.022, iron)
    flags.banner(x, y + 2.53, z, side, 0.52, 1.1, (i >> 1) % 2 ? gold : maroon, (i >> 1) % 2 ? maroon : gold)
    const next = lanterns[i + 2]
    if (next) flags.string([x, y + 2.68, z], [next[0], elevation(next[0], next[1]) + 2.68, next[1]], 0.5, 16)
  })
  o.add(globes)
  // Brick planter that faces University Drive.
  const x = 802.2, z = 959.35, y = elevation(x, z)
  for (const [dx, dz, w, d] of [[0, -1.9, 8.4, 0.3], [0, 1.9, 8.4, 0.3], [-4.05, 0, 0.3, 3.5], [4.05, 0, 0.3, 3.5]]) { box(posts, x + dx, y + 0.18, z + dz, w, 0.6, d, 0x9c5a43); box(posts, x + dx, y + 0.51, z + dz, w + 0.08, 0.07, d + 0.08, 0xd8c9b2) }
  box(posts, x, y + 0.2, z, 7.9, 0.4, 3.6, 0x5b4534)
  bake(posts)
  o.add(flags.mesh(cloth(time)))
  // Pennant strings across Palm Walk, tied between facing palms.
  const strings = new Cloth(), walk = group(root), west = palmCourt.filter((t) => t.side < 0)
  walk.name = 'Palm Walk pennants'
  for (let i = 1; i < west.length; i += 3) {
    const a = west[i], b = palmCourt.find((t) => t.side > 0 && Math.abs(t.y - a.y) < 0.6)
    if (b) strings.string([a.x, elevation(a.x, a.y) + 3.35, a.y], [b.x, elevation(b.x, b.y) + 3.35, b.y], 0.42, 14)
  }
  walk.add(strings.mesh(cloth(time)))
  return (t, day, px, pz) => {
    time.value = t; globes.material.emissiveIntensity = 0.15 + (1 - day) * 2.2
    o.visible = Math.hypot(px - 802, pz - 980) < 210
    walk.visible = Math.hypot(px - 877, Math.max(0, Math.abs(pz - 1155) - 125)) < 160
  }
}
