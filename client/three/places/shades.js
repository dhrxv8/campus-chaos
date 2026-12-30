// Solar canopies, carports and walkway shades: OSM outlines at lidar height.
import * as T from 'three'
import { shades } from '../../geo/landscape.js'
import { contains } from '../../geo/navigation.js'
import { group, box, bake, texture } from '../geometry.js'
export function build(root, { elevation }) {
  const panels = texture(256, 256, (c) => {
    c.fillStyle = '#182a45'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const g = c.createLinearGradient(i * 64, j * 128, i * 64 + 64, j * 128 + 128)
      g.addColorStop(0, '#2b4a78'); g.addColorStop(1, '#1b2f52')
      c.fillStyle = g; c.fillRect(i * 64 + 3, j * 128 + 3, 58, 122)
      c.fillStyle = '#7f95b044'
      for (let k = 1; k < 6; k++) c.fillRect(i * 64 + 3, j * 128 + 3 + k * 20, 58, 1)
    }
    // The long pale gap between two rows of panels, seen from above on every canopy.
    c.fillStyle = '#a7a59f'; c.fillRect(0, 0, 26, 256)
  })
  panels.wrapS = panels.wrapT = T.RepeatWrapping
  const solar = new T.MeshStandardMaterial({ map: panels, roughness: 0.28, metalness: 0.35, side: T.DoubleSide })
  const sheet = new T.MeshStandardMaterial({ color: 0xcfcac0, roughness: 0.7, side: T.DoubleSide })
  const cells = new Map()
  for (const [height, sun, ring] of shades) {
    // The detailed models include Skyspace, Novus Place and the Farrington solar stands.
    const [[x, z]] = ring
    if ((!sun && x === 1190.9 && z === 817.9) || (!sun && x === 1192.8 && z === 1120.7) || (sun && x === 1396.9 && z === 668.9)) continue
    // PS1 has two tracked arrays on an open steel structure. A second
    // solid canopy here would fill its slits and run columns through the deck.
    if (sun && ((x === 762.5 && z === 1391.9) || (x === 762.1 && z === 1362))) continue
    const key = [Math.floor(x / 128), Math.floor(z / 128)].join()
    if (!cells.has(key)) cells.set(key, { o: group(root), pos: [[], []], uv: [[], []] })
    const cell = cells.get(key), points = ring.map(([a, b]) => new T.Vector2(a, b))
    const y = Math.max(...ring.map(([a, b]) => elevation(a, b))) + height
    for (const tri of T.ShapeUtils.triangulateShape(points, [])) for (const i of tri) {
      cell.pos[sun].push(points[i].x, y, points[i].y); cell.uv[sun].push(points[i].x / 3, points[i].y / 3)
    }
    // Fascia, then columns set in from the edge on a 5.5 unit grid.
    ring.forEach(([a, b], i) => {
      const [c, d] = ring[(i + 1) % ring.length], l = Math.hypot(c - a, d - b)
      if (l < 0.3) return
      const edge = box(cell.o, (a + c) / 2, y - 0.09, (b + d) / 2, l, 0.2, 0.07, 0x8d8a84)
      edge.rotation.y = -Math.atan2(d - b, c - a)
    })
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1])
    const L = Math.min(...xs), R = Math.max(...xs), N = Math.min(...zs), S = Math.max(...zs)
    const nx = Math.max(1, Math.round((R - L) / 6)), nz = Math.max(1, Math.round((S - N) / 6))
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const px = L + ((i + 0.5) * (R - L)) / nx, pz = N + ((j + 0.5) * (S - N)) / nz
      if (!contains(px, pz, [ring])) continue
      const g = elevation(px, pz)
      box(cell.o, px, (g + y) / 2, pz, 0.16, y - g, 0.16, 0x9b978f)
      box(cell.o, px, y - 0.16, pz, Math.min(5, (R - L) / nx), 0.16, 0.1, 0x9b978f)
    }
  }
  for (const { o, pos, uv } of cells.values()) {
    bake(o)
    pos.forEach((p, k) => {
      if (!p.length) return
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv[k], 2))
      g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
      const roof = new T.Mesh(g, k ? solar : sheet)
      roof.castShadow = roof.receiveShadow = true
      root.add(roof)
    })
  }
}
