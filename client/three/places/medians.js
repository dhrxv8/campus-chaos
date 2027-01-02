// Raised, planted medians between the two carriageways of a divided road, wherever the lidar
// survey saw trees standing in the gap. Rendering only.
import * as T from 'three'
import { geo } from '../../geo/tempe.js'
import { canopy } from '../../geo/planting.js'
import { millIslands } from '../../geo/plazas.js'
import { rng } from '../../core/config.js'
const near = new Map(), key = (x, z) => Math.floor(x / 8) + Math.floor(z / 8) * 1000
for (const [x, z] of canopy) { const k = key(x, z); if (!near.has(k)) near.set(k, []); near.get(k).push([x, z]) }
const treeBy = (x, z, r) => { for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) for (const [u, v] of near.get(key(x, z) + i + j * 1000) || []) if (Math.hypot(u - x, v - z) < r) return true; return false }
const samples = new Map(), runs = []
{
  const roads = geo.lines.filter(([k, w, name, , bridge]) => k === 'road' && w >= 5 && name && !bridge), pts = []
  for (const [, w, name, line] of roads) for (let i = 0; i < line.length - 1; i++) {
    const [a, b] = line[i], [c, d] = line[i + 1], l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 2))
    for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; pts.push({ x: a + (c - a) * t, z: b + (d - b) * t, ux: (c - a) / l, uz: (d - b) / l, w, name, line, k: pts.length }) }
  }
  const grid = new Map(); for (const p of pts) { const k = key(p.x, p.z); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(p) }
  for (const p of pts) {
    let best, gap = 13
    for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) for (const q of grid.get(key(p.x, p.z) + i + j * 1000) || []) {
      if (q.name !== p.name || p.ux * q.ux + p.uz * q.uz > -0.95) continue
      const along = Math.abs((q.x - p.x) * p.ux + (q.z - p.z) * p.uz), side = (q.x - p.x) * -p.uz + (q.z - p.z) * p.ux
      if (along < 1.6 && Math.abs(side) < gap) { gap = Math.abs(side); best = [q, side] }
    }
    // Draw each pair once, from the carriageway that heads east or north.
    if (!best || !(p.ux > 0.5 || (Math.abs(p.ux) <= 0.5 && p.uz < 0))) continue
    const [q, side] = best, half = Math.max((gap - (p.w + q.w) / 2) / 2 - 0.12, gap > 5.6 ? gap / 2 - 2.35 : 0), s = side / 2, x = p.x - p.uz * s, z = p.z + p.ux * s
    if (half < 0.45 || !treeBy(x, z, 4.5)) continue
    const last = runs.at(-1)?.at(-1), m = { x, z, half: Math.min(half, 2.2), line: p.line, ux: p.ux, uz: p.uz }
    if (last && last.line === p.line && Math.hypot(last.x - x, last.z - z) < 3.4) runs.at(-1).push(m); else runs.push([m])
    const k = key(x, z); if (!samples.has(k)) samples.set(k, []); samples.get(k).push(m)
  }
}
export const medians = runs.filter((r) => r.length > 2)
const segments = new Map()
for (const run of medians) for (let i = 1; i < run.length; i++) {
  const a = run[i - 1], b = run[i], k = key((a.x + b.x) / 2, (a.z + b.z) / 2)
  if (!segments.has(k)) segments.set(k, [])
  segments.get(k).push([a, b])
}
const within = (x, z, ring) => ring.reduce((hit, [a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; return (b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a ? !hit : hit }, false)
// How far feet and wheels stand above the road here: on the drawn medians and islands.
export function lift(x, z) {
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [a, b] of segments.get(key(x, z) + i + j * 1000) || []) {
    const u = b.x - a.x, v = b.z - a.z, l = Math.hypot(u, v), t = ((x - a.x) * u + (z - a.z) * v) / (l * l)
    if (t >= 0 && t <= 1 && Math.abs((x - a.x) * v - (z - a.z) * u) / l < a.half + (b.half - a.half) * t) return 0.1
  }
  return millIslands.some((ring) => within(x, z, ring)) ? 0.1 : 0
}
export function medianAt(x, z) {
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const m of samples.get(key(x, z) + i + j * 1000) || []) if (Math.hypot(m.x - x, m.z - z) < Math.max(1.1, m.half) && Math.abs((x - m.x) * -m.uz + (z - m.z) * m.ux) < m.half - 0.3) return true
  return false
}
// A kerb round each hand-traced island, gravel inside and a few low desert plants.
function islands(quad, root, elevation) {
  const stone = new T.Color(0xcfc2ae), gravel = new T.Color(0xab9478), random = rng(53), spots = []
  const at = ([x, z], y) => [x, elevation(x, z) + y, z]
  for (const ring of millIslands) {
    const pts = ring.map(([x, z]) => new T.Vector2(x, z)), turn = Math.sign(T.ShapeUtils.area(pts))
    for (const face of T.ShapeUtils.triangulateShape(pts, [])) {
      const [a, b, d] = face.map((i) => ring[i])
      quad(at(a, 0.09), at(b, 0.09), at(d, 0.09), at(d, 0.09), gravel, [0, 1, 0])
    }
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), steps = Math.ceil(l / 2)
      if (!steps) return
      // Towards the inside of the island.
      const u = (-(b[1] - a[1]) / l) * turn, v = ((b[0] - a[0]) / l) * turn
      for (let j = 0; j < steps; j++) {
        const q = [a[0] + ((b[0] - a[0]) * j) / steps, a[1] + ((b[1] - a[1]) * j) / steps], w = [a[0] + ((b[0] - a[0]) * (j + 1)) / steps, a[1] + ((b[1] - a[1]) * (j + 1)) / steps]
        quad(at(q, 0.105), at(w, 0.105), at(w, -0.05), at(q, -0.05), stone, [-u, 0, -v])
        quad(at(q, 0.105), at(w, 0.105), at([w[0] + u * 0.12, w[1] + v * 0.12], 0.105), at([q[0] + u * 0.12, q[1] + v * 0.12], 0.105), stone, [0, 1, 0])
      }
    })
    // Plants every few steps down the middle, where the island is wide enough to hold them.
    const zs = ring.map((q) => q[1])
    for (let z = Math.min(...zs) + 1.5; z < Math.max(...zs) - 1; z += 2.6) {
      const across = []
      ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]; if ((a[1] - z) * (b[1] - z) < 0) across.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1])) })
      across.sort((a, b) => a - b)
      if (across.length < 2 || across[1] - across[0] < 1.1) continue
      const x = across[0] + 0.45 + random() * (across[1] - across[0] - 0.9)
      spots.push([x, z + (random() - 0.5), 0.2 + random() * 0.18, random()])
    }
  }
  const bush = new T.InstancedMesh(new T.SphereGeometry(1, 9, 6), new T.MeshStandardMaterial({ roughness: 0.95 }), spots.length)
  const spot = new T.Object3D(), tones = [0x6f7f4a, 0x8a9160, 0x9a8f55]
  spots.forEach(([x, z, r, tone], i) => {
    spot.position.set(x, elevation(x, z) + 0.09 + r * 0.45, z); spot.scale.set(r, r * 0.7, r); spot.updateMatrix()
    bush.setMatrixAt(i, spot.matrix); bush.setColorAt(i, new T.Color(tones[Math.floor(tone * 3)]))
  })
  bush.name = 'Median plants'; bush.receiveShadow = true; root.add(bush)
}
export function build(root, { elevation }) {
  const p = [], c = [], n = [], stone = new T.Color(0xcfc2ae), bed = new T.Color(0xa98563)
  const quad = (a, b, d, e, col, nor) => { for (const q of [a, b, d, a, d, e]) { p.push(...q); c.push(col.r, col.g, col.b); n.push(...nor) } }
  for (const run of medians) run.forEach((m, i) => {
    const o = run[i + 1]
    if (!o) return
    const at = (s, off, y) => [s.x - s.uz * off, elevation(s.x, s.z) + y, s.z + s.ux * off]
    for (const k of [-1, 1]) {
      const nor = [-m.uz * k, 0, m.ux * k]
      quad(at(m, m.half * k, 0.1), at(o, o.half * k, 0.1), at(o, o.half * k, -0.05), at(m, m.half * k, -0.05), stone, nor)
      quad(at(m, m.half * k, 0.1), at(o, o.half * k, 0.1), at(o, (o.half - 0.16) * k, 0.1), at(m, (m.half - 0.16) * k, 0.1), stone, [0, 1, 0])
    }
    quad(at(m, m.half - 0.16, 0.09), at(o, o.half - 0.16, 0.09), at(o, -o.half + 0.16, 0.09), at(m, -m.half + 0.16, 0.09), bed, [0, 1, 0])
  })
  islands(quad, root, elevation)
  if (!p.length) return
  const g = new T.BufferGeometry()
  for (const [k, v] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3))
  const o = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide }))
  o.name = 'Planted medians'; o.receiveShadow = true; root.add(o)
}
