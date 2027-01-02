// Rows of solar panels on the roofs that really carry them.
import * as T from 'three'
import { arrays } from '../../geo/solar.js'
import { massing } from '../../geo/massing.js'
import { geo } from '../../geo/tempe.js'
import { contains, elevation } from '../../geo/navigation.js'
import { texture } from '../geometry.js'
// Highest surveyed roof over a point.
export function roofTop(x, z) {
  let y = elevation(x, z)
  geo.buildings.forEach(([, rings], i) => {
    if (!contains(x, z, rings) || !massing[i]) return
    y = Math.max(y, massing[i][0]); for (const [top, shape] of massing[i][1]) if (contains(x, z, shape)) y = Math.max(y, top)
  })
  return y
}
export function build(root) {
  const map = texture(256, 256, (c) => {
    c.fillStyle = '#9aa2ab'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 2; i++) { const g = c.createLinearGradient(i * 128, 0, i * 128 + 128, 256); g.addColorStop(0, '#31425f'); g.addColorStop(1, '#1c2940'); c.fillStyle = g; c.fillRect(i * 128 + 3, 6, 122, 244) }
    c.strokeStyle = '#8fa2bd38'; c.lineWidth = 2
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(0, i * 42); c.lineTo(256, i * 42); c.stroke() }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const panel = new T.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0.3, side: T.DoubleSide }), pos = [], uv = []
  for (const [x0, z0, x1, z1, own] of arrays) {
    const y = (own ? own / geo.unit : Math.max(...[[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9], [0.5, 0.5]].map(([a, b]) => roofTop(x0 + (x1 - x0) * a, z0 + (z1 - z0) * b)))) + 0.22
    // Rows run east to west and tip gently south, with a gap to walk between them.
    const n = Math.max(1, Math.round((z1 - z0) / 1.25)), d = (z1 - z0) / n
    for (let i = 0; i < n; i++) {
      const a = z0 + i * d, b = a + d * 0.8, h = 0.2, u = (x1 - x0) / 1.2, v = [[x0, y + h, a], [x0, y, b], [x1, y, b], [x1, y + h, a]], t = [[0, 1], [0, 0], [u, 0], [u, 1]]
      for (const q of [0, 1, 2, 0, 2, 3]) { pos.push(...v[q]); uv.push(...t[q]) }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals()
  const o = new T.Mesh(g, panel); o.name = 'Roof solar'; o.castShadow = true; root.add(o)
}
