// A Mountain from afar and up close: weathered boulders, ledges and low desert scrub over the whole
// butte. Where each one stands is a seeded guess. Rendering only, nothing here blocks the way.
import * as T from 'three'
import { rng } from '../../core/config.js'
import { onPath, coverAt } from '../../geo/cartography.js'
import { blocked } from '../../geo/navigation.js'

const BOX = [528, 372, 900, 652], CELLS = 4
function boulder(seed) {
  const g = new T.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new T.Vector3(), c = [], tone = new T.Color(), r = rng(seed)
  // Cut by a few flat planes, as split rock is, then softened by the round start.
  const cuts = Array.from({ length: 9 }, () => { const n = new T.Vector3(r() - 0.5, (r() - 0.35) * 0.9, r() - 0.5).normalize(); return [n, 0.55 + r() * 0.3] })
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    for (const [n, d] of cuts) { const over = v.dot(n) - d; if (over > 0) v.addScaledVector(n, -over * 0.88) }
    p.setXYZ(i, v.x, v.y, v.z)
    // Sun-bleached on top, dark underneath.
    const k = 0.62 + 0.4 * Math.max(0, v.y) + 0.12 * Math.sin(v.x * 5 + v.z * 4 + seed)
    tone.setRGB(k, k * 0.97, k * 0.93); c.push(tone.r, tone.g, tone.b)
  }
  g.deleteAttribute('uv'); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals()
  // Corners that touch share a normal, so the stone looks worn and not folded from paper.
  const n = g.attributes.normal, sums = new Map(), key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((q) => Math.round(q * 200)).join()
  for (let i = 0; i < p.count; i++) { const k = key(i); sums.set(k, (sums.get(k) || new T.Vector3()).add(v.fromBufferAttribute(n, i))) }
  for (let i = 0; i < p.count; i++) { v.copy(sums.get(key(i))).normalize(); n.setXYZ(i, v.x, v.y, v.z) }
  return g
}
// Scrub: a tuft of small leaning leaves, darker at the heart. Normals point outwards, so it lights as one soft ball.
function scrub(seed, leaves) {
  const r = rng(seed), p = [], n = [], c = [], d = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.39996, e = 0.12 + 1.35 * Math.sqrt(r()), reach = 0.72 + r() * 0.34, w = 0.1 + r() * 0.09
    d.set(Math.cos(a) * Math.cos(e), Math.sin(e) * 0.82, Math.sin(a) * Math.cos(e)); side.crossVectors(d, up).normalize().multiplyScalar(w)
    const from = d.clone().multiplyScalar(0.3), to = d.clone().multiplyScalar(reach), k = 0.82 + r() * 0.36
    for (const [q, m, shade] of [[from, -1, 0.45], [from, 1, 0.45], [to, 0, 1.15]]) { p.push(q.x + side.x * m, q.y + side.y * m, q.z + side.z * m); n.push(d.x, d.y + 0.35, d.z); c.push(k * shade, k * shade, k * shade * 0.9) }
  }
  const g = new T.BufferGeometry()
  for (const [k, a] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3))
  g.normalizeNormals()
  return g
}
export function build(root, { elevation }) {
  const rock = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), leaf = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide })
  const kinds = [
    { g: boulder(3), m: rock, tones: [0x8a5a43, 0x9b6a4e, 0x7a4d3c, 0xa67a5c] },
    { g: boulder(8), m: rock, tones: [0x92634b, 0x6f4638, 0xa06f52, 0x84553f] },
    { g: scrub(5, 90), m: leaf, tones: [0x6f7d3e, 0x7f8a4b, 0x5e6e38, 0x8c8f52] }, // creosote
    { g: scrub(9, 70), m: leaf, tones: [0x9aa07a, 0xa8a986, 0xc3a93f, 0x8b956f] }, // brittlebush, some in flower
  ]
  const [x0, z0, x1, z1] = BOX, w = (x1 - x0) / CELLS, h = (z1 - z0) / CELLS, cells = [], rand = rng(4127)
  for (let i = 0; i < CELLS * CELLS; i++) cells.push({ x: x0 + (i % CELLS + 0.5) * w, z: z0 + (Math.floor(i / CELLS) + 0.5) * h, rows: kinds.map(() => []) })
  for (let i = 0; i < 11000; i++) {
    const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0), pick = rand(), size = rand(), turn = rand() * 6.283, y = elevation(x, z)
    if (y < 5) continue
    const gx = elevation(x + 1.5, z) - elevation(x - 1.5, z), gz = elevation(x, z + 1.5) - elevation(x, z - 1.5), steep = Math.hypot(gx, gz) / 3
    // Rocks gather in outcrops on the steep parts, scrub in the hollows between them.
    const crag = Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) + Math.cos(z * 0.13 + x * 0.03) + steep * 3.4, stone = crag > 1.15
    if (pick > (stone ? 0.8 : 0.5) || coverAt(x, z) === 1 || onPath(x, z, 1.1) || blocked({ x, y: z })) continue
    const kind = stone && pick < 0.52 ? (turn > 3 ? 0 : 1) : pick < 0.3 ? 2 : 3, big = kind < 2 ? 0.25 + size ** 3 * 1.7 : 0.55 + size * 0.75
    const cell = cells[Math.min(CELLS - 1, Math.floor((x - x0) / w)) + CELLS * Math.min(CELLS - 1, Math.floor((z - z0) / h))]
    cell.rows[kind].push([x, y, z, turn, big, gx / 3, gz / 3])
  }
  const o = new T.Object3D(), tint = new T.Color()
  for (const cell of cells) {
    cell.meshes = kinds.map(({ g, m, tones }, k) => {
      const rows = cell.rows[k]
      if (!rows.length) return null
      const mesh = new T.InstancedMesh(g, m, rows.length)
      rows.forEach(([x, y, z, turn, s, gx, gz], i) => {
        o.position.set(x, y - (k < 2 ? s * 0.22 : 0.03), z)
        o.rotation.set(gz * 0.6, turn, -gx * 0.6)
        k < 2 ? o.scale.set(s * (0.9 + 0.5 * Math.abs(Math.sin(turn * 3))), s * 0.68, s) : o.scale.set(s, s * 0.86, s)
        o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, tint.setHex(tones[i % tones.length]))
      })
      mesh.name = 'Butte ' + (k < 2 ? 'rocks' : 'scrub'); mesh.receiveShadow = true; mesh.castShadow = false; mesh.computeBoundingSphere(); root.add(mesh)
      return mesh
    }).filter(Boolean)
    delete cell.rows
  }
  return (t, day, x, z) => {
    for (const cell of cells) {
      const far = Math.hypot(cell.x - x, cell.z - z)
      for (const m of cell.meshes) { m.visible = far < 330; m.castShadow = far < 90 }
    }
  }
}
