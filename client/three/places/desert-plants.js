// Desert planting along paths and beds: agave, prickly pear, golden barrel, saguaro, desert spoon,
// brittlebush, lantana, sage and deer grass. Beds come from the 2025 aerial photo; the exact plant
// in each spot is a seeded guess. Rendering only, refilled around the player.
import * as T from 'three'
import { rng } from '../../core/config.js'
import { coverAt, onPath } from '../../geo/cartography.js'
import { blocked, court } from '../../geo/navigation.js'
import { inBed, gammage } from '../../geo/plazas.js'
import { rowAt } from '../../geo/levels.js'
import { medianAt } from './medians.js'
import { palmCourt } from '../../geo/navigation.js'
import { garden } from './old-main-garden.js'
const CELL = 16, REACH = 58
// Close by, the detailed garden plants stand in for the light ones: [garden plant, size against the light one].
const FINE = 13, fine = { agave: ['agaveA', 0.64], pear: ['pearA', 0.82], barrel: ['barrel', 0.6], saguaro: ['saguaro', 0.86], grass: ['tussock', 0.95], spoon: ['agaveB', 0.6] }
const col = new T.Color()
class Shape {
  p = []; n = []; c = []
  tri(a, b, c, tone, tip = tone, na, nb, nc) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    if (m[1] < 0) m = m.map((k) => -k)
    const l = Math.hypot(...m) || 1; m = m.map((k) => k / l)
    for (const [q, hex, own] of [[a, tone, na], [b, tone, nb], [c, tip, nc]]) {
      this.p.push(...q); this.n.push(...(own || m)); col.set(hex); this.c.push(col.r, col.g, col.b)
    }
  }
  // A tapering blade that bends outward. Its two halves are folded along the middle.
  blade(x, y, z, a, out, up, w, tone, tip, { bend = 0.25, seg = 3, fold = 0.35 } = {}) {
    const s = Math.sin(a), c = Math.cos(a)
    const at = (t, k) => {
      const d = out * t, h = up * (t - bend * t * t), half = w * (t < 0.3 ? 0.75 + t : 1.05 * (1 - Math.pow(t, 2.4))) * k
      return [x + s * d + c * half, y + h + Math.abs(k) * w * fold, z + c * d - s * half]
    }
    for (let i = 0; i < seg; i++) for (const k of [-1, 1]) {
      const t0 = i / seg, t1 = (i + 1) / seg
      this.tri(at(t0, 0), at(t0, k), at(t1, 0), tone, i === seg - 1 ? tip : tone)
      if (i < seg - 1) this.tri(at(t0, k), at(t1, k), at(t1, 0), tone)
    }
  }
  blob(x, y, z, rx, ry, rz, tone, { turn = 0, tilt = 0, seg = 8, rows = 5, rib = 0, shade = 0.7 } = {}) {
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt, turn, 0, 'YXZ')), v = new T.Vector3(), base = new T.Color(tone), low = base.clone().multiplyScalar(shade).getHex()
    const at = (i, j) => {
      const e = (j / rows) * Math.PI, a = (i / seg) * 6.2832, g = 1 + (i % 2 ? -rib : 0)
      v.set(Math.sin(e) * Math.sin(a) * rx * g, Math.cos(e) * ry, Math.sin(e) * Math.cos(a) * rz * g).applyMatrix4(m)
      const n = new T.Vector3((Math.sin(e) * Math.sin(a)) / rx, Math.cos(e) / ry, (Math.sin(e) * Math.cos(a)) / rz).normalize().applyMatrix4(m)
      return [[x + v.x, y + v.y, z + v.z], n.toArray()]
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
      const [a, na] = at(i, j), [b, nb] = at(i + 1, j), [c, nc] = at(i, j + 1), [d, nd] = at(i + 1, j + 1)
      const t = j < rows / 2 ? tone : low
      if (j) this.tri(a, b, c, t, t, na, nb, nc)
      if (j < rows - 1) this.tri(b, d, c, t, t, nb, nd, nc)
    }
  }
  // A mound of small leaves with flowers on the sunny side.
  mound(r, h, leaves, flowers, count, bloom, rand, size = 0.075) {
    // A solid leafy core, so that the mound sits on the ground and nobody sees through it.
    this.blob(0, h * 0.42, 0, r * 0.88, h * 0.5, r * 0.88, col.set(leaves[1]).multiplyScalar(0.6).getHex(), { seg: 14, rows: 8, shade: 0.8 })
    for (let i = 0; i < count; i++) {
      const e = Math.pow(rand(), 0.36), a = rand() * 6.2832, k = 0.9 + rand() * 0.16, top = Math.sqrt(1 - e * e * 0.99)
      const q = [Math.sin(a) * e * r * k, 0.02 + top * h * k, Math.cos(a) * e * r * k]
      const fl = i % bloom === 0 && top > 0.25, s = size * (fl ? 0.62 : 0.8 + rand() * 0.7), b = rand() * 6.2832
      const u = [Math.cos(b) * s, (rand() - 0.3) * s, Math.sin(b) * s], v = [-Math.sin(b) * s * 0.8, s * (0.5 + rand() * 0.5), Math.cos(b) * s * 0.8]
      const n = [Math.sin(a) * e, top + 0.25, Math.cos(a) * e], l = Math.hypot(...n), m = n.map((w) => w / l)
      const tone0 = fl ? flowers[i % flowers.length] : leaves[Math.floor(rand() * leaves.length)], lift = fl ? 0.05 : 0
      const c = (f, g) => [q[0] + u[0] * f + v[0] * g, q[1] + lift + u[1] * f + v[1] * g, q[2] + u[2] * f + v[2] * g]
      // Darker low and inside, brighter on top, so the bush reads as one soft ball.
      const tone = col.set(tone0).multiplyScalar(fl ? 1 : 0.62 + 0.5 * top).getHex()
      if (fl) { for (let g = 0; g < 5; g++) { const x = g * 1.2566, y = x + 1.2566; this.tri(c(0, 0), c(Math.cos(x), Math.sin(x)), c(Math.cos(y), Math.sin(y)), tone, tone, m, m, m) } }
      else this.tri(c(-0.38, 0), c(0.38, 0), c(0, 1.5), tone, tone, m, m, m)
    }
  }
  done() {
    const g = new T.BufferGeometry()
    for (const [k, v] of [['position', this.p], ['normal', this.n], ['color', this.c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3))
    return g
  }
}
function species() {
  const r = rng(6120), all = []
  const make = (name, fn, shadow = true) => { const s = new Shape(); fn(s); all.push({ name, g: s.done(), shadow }) }
  make('agave', (s) => {
    for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.39996; s.blade(0, 0.02, 0, a, 0.6 - t * 0.42, 0.16 + t * 0.56, 0.085 - t * 0.025, [0x6f9a94, 0x7aa59c, 0x628d8b][i % 3], 0x4b3b32, { bend: 0.2 + 0.25 * (1 - t) }) }
  })
  make('pear', (s) => {
    const pads = [[0, 0.17, 0, 0], [0.15, 0.4, 0.04, 0.5], [-0.15, 0.38, 0.03, -0.45], [0.02, 0.45, -0.1, 0.05], [0.28, 0.62, 0.06, 0.8], [0.08, 0.66, 0.1, 0.1], [-0.27, 0.6, -0.02, -0.7], [-0.08, 0.69, -0.12, -0.2], [0.33, 0.2, 0.16, 1], [-0.32, 0.18, -0.16, -1]]
    pads.forEach(([x, y, z, lean], i) => {
      const k = i ? 0.145 : 0.18, turn = i * 0.9
      s.blob(x, y, z, k, k * 1.28, 0.045, [0x7fa262, 0x8bad6a, 0x73985c][i % 3], { turn, tilt: lean * 0.35, seg: 9, rows: 5, shade: 0.86 })
      if (i > 3 && i < 8) for (const f of [-0.6, 0.15, 0.7]) s.blob(x + Math.cos(turn) * k * f, y + k * 1.27 * Math.sqrt(1 - f * f * 0.8) + 0.02, z - Math.sin(turn) * k * f, 0.034, 0.045, 0.034, [0xd9497a, 0xe8608a, 0xb9355f][i % 3], { seg: 5, rows: 3 })
    })
  })
  make('barrel', (s) => {
    for (const [x, z, k] of [[0, 0, 0.26], [0.42, 0.14, 0.19], [0.1, 0.43, 0.15]]) {
      s.blob(x, k * 0.8, z, k, k * 0.94, k, 0x7c9c4b, { seg: 28, rows: 7, rib: 0.14 })
      for (let i = 0; i < 14; i++) for (let j = 1; j < 6; j++) {
        const a = ((i * 2) / 28) * 6.2832, e = (j / 7) * Math.PI, q = [x + Math.sin(e) * Math.sin(a) * k * 1.01, k * 0.8 + Math.cos(e) * k * 0.95, z + Math.sin(e) * Math.cos(a) * k * 1.01]
        for (const w of [-1, 1]) s.tri([q[0] + Math.cos(a) * 0.01, q[1], q[2] - Math.sin(a) * 0.01], [q[0], q[1] + 0.014, q[2]], [q[0] + Math.sin(a) * 0.045 + Math.cos(a) * w * 0.045, q[1] + 0.02, q[2] + Math.cos(a) * 0.045 - Math.sin(a) * w * 0.045], 0xe6cf7a)
      }
    }
  })
  make('saguaro', (s) => {
    const tube = (path, r0, tone) => {
      const n = 22, ring = path.map(([x, y, z, k = 1], i) => {
        const [px, py] = path[Math.max(0, i - 1)], [qx, qy] = path[Math.min(path.length - 1, i + 1)], a = Math.atan2(qx - px, qy - py)
        return Array.from({ length: n }, (_, j) => { const t = (j / n) * 6.2832, w = r0 * k * (j % 2 ? 0.84 : 1), u = Math.cos(t) * w; return [[x + u * Math.cos(a), y - u * Math.sin(a), z + Math.sin(t) * w], [Math.cos(t) * Math.cos(a), -Math.cos(t) * Math.sin(a) + 0.12, Math.sin(t)]] })
      })
      for (let i = 0; i < ring.length - 1; i++) for (let j = 0; j < n; j++) {
        const [a, na] = ring[i][j], [b, nb] = ring[i][(j + 1) % n], [c, nc] = ring[i + 1][j], [d, nd] = ring[i + 1][(j + 1) % n], t = j % 2 ? tone : 0x5f8550
        s.tri(a, b, c, t, t, na, nb, nc); s.tri(b, d, c, t, t, nb, nd, nc)
      }
    }
    tube([[0, 0, 0, 0.86], [0, 0.9, 0], [0, 2, 0, 1.06], [0, 2.75, 0, 1], [0, 2.95, 0, 0.88], [0, 3.08, 0, 0.66], [0, 3.16, 0, 0.36], [0, 3.18, 0, 0.03]], 0.23, 0x83a767)
    tube([[0.1, 1.15, 0, 0.8], [0.42, 1.2, 0], [0.6, 1.42, 0], [0.62, 1.9, 0], [0.62, 2.25, 0, 0.98], [0.62, 2.37, 0, 0.8], [0.62, 2.44, 0, 0.5], [0.62, 2.465, 0, 0.03]], 0.15, 0x83a767)
    tube([[-0.1, 1.5, 0, 0.8], [-0.4, 1.56, 0], [-0.55, 1.75, 0], [-0.57, 2.2, 0, 0.98], [-0.57, 2.34, 0, 0.8], [-0.57, 2.42, 0, 0.5], [-0.57, 2.445, 0, 0.03]], 0.14, 0x7da062)
  })
  make('spoon', (s) => {
    for (let i = 0; i < 74; i++) { const e = 0.12 + 0.88 * ((i + 0.5) / 74), a = i * 2.39996; s.blade(0, 0.14, 0, a, Math.cos(e * 1.45) * 0.62, Math.sin(e * 1.45) * 0.72, 0.017, [0x8da584, 0xa0b38c, 0x7c9678][i % 3], 0xc9bf8d, { bend: 0.12, seg: 2, fold: 0.2 }) }
  })
  make('brittle', (s) => s.mound(0.46, 0.4, [0x93a37e, 0x82956f, 0xa3b08b], [0xf3c62f, 0xf7d64f, 0xe9b01f], 1700, 7, r, 0.034))
  make('lantana', (s) => s.mound(0.5, 0.29, [0x5f8344, 0x6f9450, 0x547a3f], [0xe8743a, 0xf1b13a, 0xd94f52], 1700, 8, r, 0.034))
  make('sage', (s) => s.mound(0.62, 0.74, [0x8c9c78, 0x7a8f6c, 0x9caa86], [0xa56bb5, 0xb884c4], 2100, 11, r, 0.038))
  make('grass', (s) => {
    for (let i = 0; i < 96; i++) { const a = i * 2.39996, k = 0.6 + r() * 0.5; s.blade(Math.sin(a) * 0.06, 0, Math.cos(a) * 0.06, a + r(), 0.5 * k * (0.3 + r() * 0.8), 0.74 * k, 0.011, [0xa3ad63, 0xb9b873, 0x8e9d57][i % 3], i % 3 ? 0xe2cf9d : 0xcf8b93, { bend: 0.42, seg: 3, fold: 0 }) }
  })
  return all
}
export function build(root, { elevation }) {
  const kinds = species(), material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9 }), time = { value: 0 }
  // Leaves keep their outward normal on both sides, and light plants stir in the wind.
  material.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat bend=sin(time*1.6+instanceMatrix[3].x*.8+instanceMatrix[3].z*.5+position.y*2.)*.022*position.y*step(position.y,.95);transformed.x+=bend;transformed.z+=bend*.6;')
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  }
  const meshes = kinds.map(({ name, g, shadow }) => {
    const m = new T.InstancedMesh(g, material, name === 'saguaro' ? 70 : 420)
    m.name = 'Plants ' + name; m.count = 0; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; root.add(m); return m
  })
  const plants = garden(), close = kinds.map(({ name, shadow }) => {
    if (!fine[name]) return null // the light mounds already hold up close
    const [g, mat] = plants.kinds[fine[name][0]], m = new T.InstancedMesh(g, mat, 70)
    m.name = 'Fine ' + name; m.count = 0; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; root.add(m); return m
  })
  const cells = new Map(), index = Object.fromEntries(kinds.map((k, i) => [k.name, i]))
  const bed = ['agave', 'spoon', 'lantana', 'grass', 'brittle', 'sage', 'pear', 'lantana', 'grass', 'barrel', 'sage', 'agave'].map((k) => index[k])
  // Palm Walk: a planted run under each row of palms, thick at the trunks and open between them.
  const walk = [], w = rng(877)
  for (const { x, y: z, side } of palmCourt) for (const [a, b, kinds, size] of [
    [0.1, 0.75, ['agave', 'spoon', 'agave'], 0.72], [-0.15, -0.7, ['lantana', 'brittle', 'sage'], 0.62], [0.6, 1.3, ['pear', 'grass', 'pear', 'barrel'], 0.85], [0.7, -1.25, ['grass', 'sage', 'lantana'], 0.8], [0.25, 1.75, ['brittle', 'lantana', 'barrel'], 0.6], [0.35, -1.95, ['spoon', 'barrel', 'grass', 'agave'], 0.68],
  ]) {
    const X = x + side * (a + (w() - 0.5) * 0.2), Z = z + b + (w() - 0.5) * 0.3
    if (coverAt(X, Z) === 1 || (z > 1047 && z < 1066) || blocked({ x: X, y: Z })) continue
    walk.push([X, elevation(X, Z) - 0.02, Z, w() * 6.283, size * (0.85 + w() * 0.35), index[kinds[Math.floor(w() * kinds.length)]]])
  }
  function cell(i, j) {
    const key = i + j * 1000
    if (cells.has(key)) return cells.get(key)
    const out = [], rand = rng(((i * 73856093) ^ (j * 19349663)) >>> 0 || 1), n = 9, step = CELL / n
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const x = i * CELL + (a + 0.15 + rand() * 0.7) * step, z = j * CELL + (b + 0.15 + rand() * 0.7) * step
      const pick = rand(), what = rand(), s = 0.8 + rand() * 0.55, turn = rand() * 6.283
      const planter = inBed(x, z, 0.28), median = medianAt(x, z), r = rowAt(x, z), terrace = r?.[4] === 'bed' && x > r[0] + 0.28 && x < r[2] - 0.28 && z > r[1] + 0.28 && z < r[3] - 0.28, kind = planter || median || terrace ? 2 : coverAt(x, z)
      // Beds are planted thickly, open gravel only here and there.
      if (pick > (kind === 2 ? 0.8 : kind === 0 ? 0.24 : 0)) continue
      if (!planter && !terrace && (blocked({ x, y: z }) || (x > court.x0 - 1 && x < court.x1 + 1 && z > court.z0 - 1 && z < court.z1 + 3) || (!median && onPath(x, z, 0.55)))) continue
      // Neighbours tend to match, as planted beds do.
      const drift = Math.floor(3 * Math.sin(x * 0.19 + 1) + 3 * Math.cos(z * 0.23) + 6 + what * 2.2)
      const paseo = x > 1060 && x < 1090 && z > 1335 && z < 1372 // benches on open gravel here, no cactus
      const grasses = x > 854 && x < 875 && z > 1289 && z < 1338 // grass clumps and spoons beside McCord Hall
      const tall = !paseo && !grasses && !median && !planter && !terrace && what > 0.93 && !onPath(x, z, 1.6)
      out.push([x, elevation(x, z) + (planter ? gammage.lift : median ? 0.1 : 0) - 0.02, z, turn, s, tall ? index.saguaro : grasses ? index[what < 0.72 ? 'grass' : what < 0.86 ? 'spoon' : 'lantana'] : bed[((drift % 12) + 12) % 12]])
    }
    for (const q of walk) if (Math.floor(q[0] / CELL) === i && Math.floor(q[2] / CELL) === j) out.push(q)
    cells.set(key, out)
    return out
  }
  const o = new T.Object3D()
  let px = Infinity, pz = Infinity
  return (t, day, x, z) => {
    time.value = plants.time.value = t
    if (Math.hypot(x - px, z - pz) < 4) return
    px = x; pz = z
    for (const m of [...meshes, ...close.filter(Boolean)]) m.count = 0
    const near = [], R = Math.ceil(REACH / CELL), ci = Math.floor(x / CELL), cj = Math.floor(z / CELL)
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) for (const p of cell(i, j)) { const d = Math.hypot(p[0] - x, p[2] - z); if (d < REACH) near.push([d, p]) }
    near.sort((a, b) => a[0] - b[0])
    for (const [d, [a, y, b, turn, s, k]] of near) {
      const detail = d < FINE && close[k] && close[k].count < close[k].instanceMatrix.count, m = detail ? close[k] : meshes[k]
      if (m.count >= m.instanceMatrix.count) continue
      const grow = (detail ? fine[kinds[k].name][1] : 1) * s * Math.min(1, (REACH - d) / 7)
      o.position.set(a, y, b); o.rotation.set(0, turn, 0); o.scale.setScalar(Math.max(0.01, grow)); o.updateMatrix(); m.setMatrixAt(m.count++, o.matrix)
    }
    for (const m of [...meshes, ...close.filter(Boolean)]) m.instanceMatrix.needsUpdate = true
  }
}
