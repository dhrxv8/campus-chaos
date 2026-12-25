// Raised, planted medians between the two carriageways of a divided road, wherever the lidar
// survey saw trees standing in the gap. Rendering only.
import * as T from 'three'
import { geo } from '../../geo/tempe.js'
import { canopy } from '../../geo/landscape.js'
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
export function medianAt(x, z) {
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const m of samples.get(key(x, z) + i + j * 1000) || []) if (Math.hypot(m.x - x, m.z - z) < Math.max(1.1, m.half) && Math.abs((x - m.x) * -m.uz + (z - m.z) * m.ux) < m.half - 0.3) return true
  return false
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
  if (!p.length) return
  const g = new T.BufferGeometry()
  for (const [k, v] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3))
  const o = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide }))
  o.name = 'Planted medians'; o.receiveShadow = true; root.add(o)
}
