// A Mountain from afar and up close: weathered boulders, ledges and low desert scrub over the whole
// butte. geo/boulders.js says where each one stands, which is a seeded guess.
import * as T from 'three'
import { rng } from '../../core/config.js'
import { elevation } from '../../geo/navigation.js'
import { butte, hillside, stretch } from '../../geo/boulders.js'

const CELLS = 4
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
// The A, measured in the June 2025 aerial: gold on top, bare white concrete on the sides, laid along the slope.
// Rows of [x, z, X, Z, width].
const strokes = [[686.3, 526.5, 681.35, 533.35, 0.95], [687.35, 526.9, 690.05, 536.2, 0.95], [684, 531.5, 688.7, 532.65, 0.7], [680.05, 533.6, 682.35, 534.2, 1.35], [688.7, 536.05, 691.3, 536.75, 1.35], [685.6, 526.3, 688.35, 527.05, 1.05]]
function letter() {
  const p = [], c = [], gold = [0.85, 0.48, 0.03], white = [0.86, 0.84, 0.78]
  const quad = (a, b, d, e, hue) => { for (const q of [a, b, d, a, d, e]) { p.push(...q); c.push(...hue) } }
  strokes.forEach(([x, z, X, Z, w], k) => {
    const l = Math.hypot(X - x, Z - z), n = Math.ceil(l / 0.6), u = (X - x) / l, v = (Z - z) / l, rise = 0.5 + k * 0.004
    const at = (i, s, h) => { const a = x + u * l * i / n - v * w * s, b = z + v * l * i / n + u * w * s; return [a, elevation(a, b) + h, b] }
    for (let i = 0; i < n; i++) {
      quad(at(i, -0.5, rise), at(i, 0.5, rise), at(i + 1, 0.5, rise), at(i + 1, -0.5, rise), gold)
      for (const s of [-0.5, 0.5]) quad(at(i, s, rise), at(i, s, -0.4), at(i + 1, s, -0.4), at(i + 1, s, rise), white)
    }
    for (const i of [0, n]) quad(at(i, -0.5, rise), at(i, -0.5, -0.4), at(i, 0.5, -0.4), at(i, 0.5, rise), white)
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals()
  const o = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide }))
  o.name = 'The A'; o.castShadow = o.receiveShadow = true
  return o
}
export function build(root) {
  root.add(letter())
  const rock = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), leaf = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide })
  const kinds = [
    { g: boulder(3), m: rock, tones: [0x8a5a43, 0x9b6a4e, 0x7a4d3c, 0xa67a5c] },
    { g: boulder(8), m: rock, tones: [0x92634b, 0x6f4638, 0xa06f52, 0x84553f] },
    { g: scrub(5, 90), m: leaf, tones: [0x6f7d3e, 0x7f8a4b, 0x5e6e38, 0x8c8f52] }, // creosote
    { g: scrub(9, 70), m: leaf, tones: [0x9aa07a, 0xa8a986, 0xc3a93f, 0x8b956f] }, // brittlebush, some in flower
  ]
  const [x0, z0, x1, z1] = butte, w = (x1 - x0) / CELLS, h = (z1 - z0) / CELLS, cells = []
  for (let i = 0; i < CELLS * CELLS; i++) cells.push({ x: x0 + (i % CELLS + 0.5) * w, z: z0 + (Math.floor(i / CELLS) + 0.5) * h, rows: kinds.map(() => []) })
  for (const [kind, x, z, y, turn, size, gx, gz] of hillside) {
    const cell = cells[Math.min(CELLS - 1, Math.floor((x - x0) / w)) + CELLS * Math.min(CELLS - 1, Math.floor((z - z0) / h))]
    cell.rows[kind].push([x, y, z, turn, size, gx, gz])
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
        k < 2 ? o.scale.set(s * stretch(turn), s * 0.68, s) : o.scale.set(s, s * 0.86, s)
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
