// Trees where the lidar survey saw them, at their measured height and crown width.
// Rendering only. Instances are refilled around the player at three levels of detail.
import * as T from 'three'
import { canopy, inMall } from '../../geo/planting.js'
import { trees } from '../../core/world.js'
import { frame } from '../landmarks/stadium.js'
import { cleared, palmRows, walkPalms, millTrees } from '../../geo/plazas.js'
import { rng } from '../../core/config.js'
import { group, cyl, rod, bake, texture } from '../geometry.js'
import { glowThrough } from '../surfaces.js'
import { palmLeaf, crown, trunk } from '../groves.js'
const reach = [36, 110, 330] // outer distance of each level in game units

// Fan palms (Washingtonia): round pleated leaves and a skirt of dry ones under the crown.
function fanLeaf() {
  const map = texture(512, 512, (c) => {
    // Pleats joined near the stalk, then split into separate drooping fingers with thread-thin tips.
    const r = rng(77), n = 34
    for (const back of [1, 0]) for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + ((i + 0.5 + back * 0.5) / n - 0.5) * 4.7, l = (back ? 216 : 240) * (0.86 + r() * 0.14), x = 256, y = 268, bend = (r() - 0.5) * 0.05
      const q = (w, t) => [x + Math.cos(a + w + bend * t * t) * l * t, y + Math.sin(a + w + bend * t * t) * l * t]
      const g = c.createRadialGradient(x, y, 12, x, y, l), dim = back ? 0.62 : 1
      const tone = (v, b) => `rgb(${v * dim},${v * dim},${b * dim})`
      g.addColorStop(0, tone(196, 150)); g.addColorStop(0.35, tone(178, 170)); g.addColorStop(0.75, tone(224, 206)); g.addColorStop(1, tone(255, 214))
      const w = 0.062
      for (const half of [-1, 1]) {
        c.fillStyle = g; c.globalAlpha = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(...q(half * w, 0.5)); c.lineTo(...q(half * 0.03, 0.8)); c.lineTo(...q(0, 1)); c.lineTo(x, y); c.fill()
        if (half > 0) { c.fillStyle = '#00140038'; c.fill() }
      }
      c.strokeStyle = '#fff7c066'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(...q(0, 0.92)); c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, side: T.DoubleSide, vertexColors: true, alphaTest: 0.42, roughness: 0.95, envMapIntensity: 0.55 })
}
function fanCrown(rand, live, dry, seg) {
  const p = [], uv = [], col = [], nor = [], c = new T.Color(), tip = new T.Color()
  const v = new T.Vector3(), out = new T.Vector3(), up = new T.Vector3(), side = new T.Vector3()
  for (let i = 0; i < live + dry; i++) {
    const old = i >= live, t = old ? (i - live) / dry : i / live, a = i * 2.39996 + rand() * 0.35
    // Angle of the stalk above the horizon: upright at the heart, level, then hanging at the skirt.
    const e = old ? -1.12 - 0.38 * rand() : 1.32 - 2.05 * t ** 1.15 + rand() * 0.2
    const stalk = old ? 0.1 + 0.16 * rand() : 0.5 + 0.55 * Math.sin(0.4 + t * 2.5), size = (old ? 0.5 : 0.78) * (0.85 + rand() * 0.3)
    const foot = old ? -0.05 - 1.25 * t : 0.1 - 0.12 * t, roll = (rand() - 0.5) * 0.7
    out.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); side.set(Math.cos(a), 0, -Math.sin(a)); up.crossVectors(out, side).multiplyScalar(-1)
    const s0 = side.clone(); side.multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll)); up.multiplyScalar(Math.cos(roll)).addScaledVector(s0, -Math.sin(roll))
    const from = [Math.sin(a) * 0.13, foot, Math.cos(a) * 0.13]
    // Fresh green at the heart, deeper at the middle, gold on the oldest leaves, straw in the skirt.
    c.set(old ? [0xa07b4c, 0x86643c, 0xb8925c, 0x94703f][i % 4] : t > 0.9 ? 0xc79a3c : t > 0.78 ? 0xa9a548 : t < 0.2 ? 0x9cc258 : [0x5f9440, 0x73a548, 0x548a3c, 0x80ad4c][i % 4])
    tip.copy(c).lerp(new T.Color(old ? 0xd0ab72 : t > 0.6 ? 0xd9b04a : 0xb7cf62), old ? 0.5 : 0.35 + 0.3 * t)
    const at = (s, w) => {
      // s runs out along the leaf, w across it. The fan cups, and its fingers hang from the tips.
      const far = Math.max(0, Math.hypot(s, w) - 0.35), d = stalk + (s + 0.1) * size, lift = 0.24 * w * w * size * (old ? 0.4 : 1)
      v.set(...from).addScaledVector(out, d).addScaledVector(side, w * size * (old ? 0.7 : 1)).addScaledVector(up, lift); v.y -= old ? 0 : 0.62 * size * far * far + 0.1 * t * d * d
      return [v.x, v.y, v.z]
    }
    const put = (s, w) => {
      p.push(...at(s, w)); uv.push(0.5 + w * 0.5, 0.476 + s * 0.5)
      const far = Math.min(1, Math.hypot(s, w)), k = (old ? 0.6 + 0.3 * (1 - t) : 0.62 + 0.34 * (1 - t)) + 0.2 * far
      col.push((c.r + (tip.r - c.r) * far) * k, (c.g + (tip.g - c.g) * far) * k, (c.b + (tip.b - c.b) * far) * k)
      // Each leaf keeps some of its own facing, so the crown is not one smooth ball.
      const q = up.y < 0 ? -1 : 1
      nor.push(up.x * q * 0.8 + out.x * 0.45, up.y * q * 0.8 + 0.35, up.z * q * 0.8 + out.z * 0.45)
    }
    const g = (k) => -1 + (2 * k) / seg
    for (let j = 0; j < seg; j++) for (let k = 0; k < seg; k++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) put(g(j + y), g(k + x))
    if (!old && seg > 1) { // stalk
      const w = 0.022, q = (d, s) => { v.set(...from).addScaledVector(out, d).addScaledVector(side, s); v.y -= 0.1 * t * d * d; return [v.x, v.y, v.z] }
      for (const [d, s] of [[0, -w], [0, w], [stalk, w], [0, -w], [stalk, w], [stalk, -w]]) { p.push(...q(d, s)); uv.push(0.5, 0.6); c.set(0xb0a552); col.push(c.r, c.g, c.b); nor.push(0, 1, 0) }
    }
  }
  const g = new T.BufferGeometry()
  for (const [k, a, n] of [['position', p, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(a, n))
  return g
}
// The palm from a distance: a full round head of leaves, each a star of plain narrow fingers.
function starCrown(rand, live, dry, n) {
  const p = [], col = [], nor = [], c = new T.Color(), out = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(), way = new T.Vector3(), across = new T.Vector3(), hub = new T.Vector3(), q = new T.Vector3()
  for (let i = 0; i < live + dry; i++) {
    const old = i >= live, t = old ? (i - live) / dry : (i + 0.5) / live, a = i * 2.39996 + rand() * 0.4, e = old ? -1.1 - 0.4 * rand() : 1.4 - 2.15 * t + rand() * 0.2
    out.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); side.set(Math.cos(a), 0, -Math.sin(a)); up.crossVectors(side, out).multiplyScalar(-1)
    const roll = (rand() - 0.5) * 0.9; across.copy(side); side.multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll)); up.crossVectors(side, out)
    if (up.y < 0) up.negate()
    const stalk = old ? 0.12 : 0.55 + 0.25 * rand(), size = (old ? 0.5 : 0.82) * (0.85 + rand() * 0.3)
    hub.copy(out).multiplyScalar(stalk); hub.y += old ? -1.2 * t : 0.05
    c.set(old ? [0xa07b4c, 0x86643c, 0xb8925c][i % 3] : t > 0.92 ? 0xb99a44 : [0x5f9440, 0x6d9f45, 0x548a3c, 0x7aa649][i % 4])
    for (let j = 0; j < n; j++) {
      const w = ((j + 0.5) / n - 0.5) * (old ? 2 : 4), long = size * (1 - 0.05 * w * w) * (0.9 + rand() * 0.2), wide = (size * 1.7) / n
      way.copy(out).multiplyScalar(Math.cos(w)).addScaledVector(side, Math.sin(w)); across.copy(side).multiplyScalar(Math.cos(w)).addScaledVector(out, -Math.sin(w))
      // Widest halfway along, then a tip that hangs.
      const mid = 0.58, k = (old ? 0.55 : 0.5 + 0.3 * Math.max(0, out.y)) , drop = long * (old ? 0.1 : 0.32)
      for (const [f, s, shade] of [[0, 0, 0.6], [mid, -1, 1], [mid, 1, 1], [mid, -1, 1], [1, 0, 1.25], [mid, 1, 1]]) {
        q.copy(hub).addScaledVector(way, f * long).addScaledVector(across, s * wide * 0.5); q.y -= f === 1 ? drop : 0
        p.push(q.x, q.y, q.z); col.push(c.r * k * shade, c.g * k * shade, c.b * k * shade); nor.push(up.x * 0.5 + out.x * 0.7, up.y * 0.5 + out.y * 0.7, up.z * 0.5 + out.z * 0.7)
      }
    }
  }
  const g = new T.BufferGeometry()
  for (const [k, a] of [['position', p], ['normal', nor], ['color', col]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3))
  g.normalizeNormals()
  return g
}
// The same palm up close: every leaf is a pleated fan of separate fingers that split and hang on their own.
function fingerCrown(rand, live, dry) {
  const p = [], col = [], nor = [], c = new T.Color(), tip = new T.Color(), k = new T.Color()
  const out = new T.Vector3(), side = new T.Vector3(), up = new T.Vector3(), way = new T.Vector3(), across = new T.Vector3(), v = new T.Vector3()
  const strip = (rows, shade) => {
    // rows: [centre, half width vector, lift of the fold]. Two faces per step make a shallow V.
    for (let j = 0; j + 1 < rows.length; j++) for (const s of [-1, 1]) {
      const [a, wa, n, ka] = rows[j], [b, wb, , kb] = rows[j + 1], A = a.clone().addScaledVector(wa, s), B = b.clone().addScaledVector(wb, s)
      for (const [q, t] of s < 0 ? [[a, ka], [b, kb], [B, kb], [a, ka], [B, kb], [A, ka]] : [[a, ka], [A, ka], [B, kb], [a, ka], [B, kb], [b, kb]]) {
        p.push(q.x, q.y, q.z); nor.push(n.x + across.x * s * 0.25, n.y, n.z + across.z * s * 0.25); k.copy(c).lerp(tip, t); const m = shade * (0.62 + 0.42 * t); col.push(k.r * m, k.g * m, k.b * m)
      }
    }
  }
  for (let i = 0; i < live + dry; i++) {
    const old = i >= live, t = old ? (i - live) / dry : i / live, a = i * 2.39996 + rand() * 0.4
    const e = old ? -1.2 - 0.3 * rand() : 1.35 - 2.15 * t ** 1.1 + rand() * 0.16, stalk = old ? 0.12 + 0.12 * rand() : 0.42 + 0.62 * Math.sin(0.4 + t * 2.4), size = (old ? 0.42 : 0.86) * (0.86 + rand() * 0.28)
    out.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); side.set(Math.cos(a), 0, -Math.sin(a)); up.crossVectors(side, out); if (up.y < 0) up.negate()
    const foot = new T.Vector3(Math.sin(a) * 0.13, old ? -0.02 - 1.5 * t : 0.1 - 0.14 * t, Math.cos(a) * 0.13), hub = foot.clone().addScaledVector(out, stalk); hub.y -= old ? 0 : 0.09 * t
    c.set(old ? [0x8a6a42, 0x745634, 0xa07e50][i % 3] : t > 0.95 ? 0xa08c44 : [0x3f7a3a, 0x4d8a40, 0x376c36, 0x569244][i % 4]); tip.set(old ? 0xc7a26c : t > 0.95 ? 0xc9ab58 : 0x6fa84c)
    across.copy(side)
    if (!old) strip([[foot, side.clone().multiplyScalar(0.022), up, 0.5], [hub, side.clone().multiplyScalar(0.016), up, 0.7]], 0.9)
    const n = old ? 7 : 19, spread = old ? 1.15 : 2.05
    for (let f = 0; f < n; f++) {
      const w = ((f + 0.5) / n - 0.5) * 2 * spread, len = size * (1 - 0.2 * (w / spread) ** 2) * (0.88 + rand() * 0.2), droop = (old ? 0.1 : 0.34 + 0.34 * t) * (0.7 + rand() * 0.6)
      way.copy(out).multiplyScalar(Math.cos(w)).addScaledVector(side, Math.sin(w)).addScaledVector(up, 0.16 * Math.abs(Math.sin(w)))
      across.copy(side).multiplyScalar(Math.cos(w)).addScaledVector(out, -Math.sin(w))
      const normal = up.clone().multiplyScalar(0.75).addScaledVector(way, 0.35); normal.y += 0.3
      const rows = [0, 0.4, 0.76, 1].map((q, j) => { v.copy(hub).addScaledVector(way, len * q); v.y -= droop * len * q ** 2.6 * 1.25; return [v.clone(), across.clone().multiplyScalar(len * [0.008, 0.054, 0.042, 0.002][j]), normal, q ** 1.4] })
      strip(rows, (old ? 0.85 - 0.25 * t : 1 - 0.28 * t) * (0.9 + rand() * 0.2))
    }
  }
  const g = new T.BufferGeometry()
  for (const [name, a] of [['position', p], ['normal', nor], ['color', col]]) g.setAttribute(name, new T.Float32BufferAttribute(a, 3))
  return g
}
function fanTrunk(n) {
  const map = texture(256, 1024, (c) => {
    const r = rng(31); c.fillStyle = '#86664b'; c.fillRect(0, 0, 256, 1024)
    // Leaf scars: uneven rings, light on the lip and dark beneath.
    for (let y = 0; y < 1024; y += 21) {
      const wave = (x) => y + 3 * Math.sin(x * 0.05 + y) + 2 * Math.sin(x * 0.0982)
      for (const [o, col, w] of [[0, '#5d463466', 5], [5, '#b8967466', 3], [11, '#7d624a44', 7]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let x = -8; x <= 264; x += 8) c.lineTo(x, wave(x) + o); c.stroke() }
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? '#4a372a40' : '#f0d9b93c'; c.fillRect(r() * 256, r() * 1024, 1.5, 5 + r() * 20) }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(2, 2)
  const g = new T.CylinderGeometry(0.16, 0.2, 1, n, 8), q = g.attributes.position
  for (let i = 0; i < q.count; i++) { const k = 1 + 0.5 * Math.exp(-(q.getY(i) + 0.5) * 12); q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * k) }
  g.computeVertexNormals()
  return [g, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness: 0.92 })]
}
// Leaf spray. Broad leaves for ash, oak and citrus; fine ones for mesquite, olive and palo verde.
function foliage(fine) {
  const r = rng(fine ? 5519 : 4127)
  return texture(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512); c.lineCap = 'round'
    const tips = []
    for (let i = 0; i < (fine ? 34 : 24); i++) {
      const a = r() * 6.283, l = 90 + r() * 140, x = 256 + Math.cos(a) * l, y = 256 + Math.sin(a) * l
      c.strokeStyle = '#7a674e'; c.lineWidth = 1.5 + r() * 2; c.beginPath(); c.moveTo(256, 256); c.quadraticCurveTo(256 + Math.cos(a + 0.35) * l * 0.5, 256 + Math.sin(a + 0.35) * l * 0.5, x, y); c.stroke()
      for (let k = 0.3; k <= 1.01; k += 0.175) tips.push([256 + Math.cos(a + 0.35 * (1 - k)) * l * k, 256 + Math.sin(a + 0.35 * (1 - k)) * l * k, a])
    }
    // Clusters along the twigs, dark first and sunlit last, with sky showing between them.
    const count = fine ? 7200 : 2500
    for (let i = 0; i < count; i++) {
      const [x, y, a] = tips[(r() * tips.length) | 0], t = i / count, spread = fine ? 27 : 30, d = Math.sqrt(r()) * spread, b = r() * 6.283
      const light = 74 + t * 138 + r() * 40, yellow = 0.88 + r() * 0.14
      c.fillStyle = `rgb(${Math.min(255, light * yellow)},${Math.min(255, light)},${light * (0.7 + r() * 0.12)})`
      c.beginPath()
      if (fine) c.ellipse(x + Math.cos(b) * d, y + Math.sin(b) * d, 1.3 + r(), 4 + r() * 4, a + (r() - 0.5) * 2.4, 0, 6.283)
      else { const X = x + Math.cos(b) * d, Y = y + Math.sin(b) * d, L = 9 + r() * 6, W = 3.6 + r() * 2.4, q = b + r(), u = Math.cos(q), v = Math.sin(q); c.moveTo(X - u * L, Y - v * L); c.quadraticCurveTo(X - v * W * 1.6, Y + u * W * 1.6, X + u * L, Y + v * L); c.quadraticCurveTo(X + v * W * 1.6, Y - u * W * 1.6, X - u * L, Y - v * L) }
      c.fill()
    }
  })
}
// A crown built from overlapping rounded clumps. Normals point out of the clump and the whole crown,
// which gives soft, puffy shading with darker hollows between the clumps.
// Clumps of a shrub: uneven mounds that sit on the ground and get lower towards the rim.
function mounds(seed) {
  const r = rng(seed)
  return [[0, 0.1, 0, 0.6], ...Array.from({ length: 8 }, (_, i) => { const a = i * 2.39996 + r(), d = 0.3 + r() * 0.38; return [Math.cos(a) * d, 0.12 - d * 0.55 + r() * 0.12, Math.sin(a) * d, 0.52 - d * 0.32 + r() * 0.08] })]
}
function crownCards(count, size, seed, clumps = 9, bush = false) {
  const r = rng(seed), pos = [], nor = [], uv = [], col = [], n = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), p = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  const balls = bush ? mounds(seed) : clumps < 2 ? [[0, 0, 0, 0.95]] : [[0, 0.5, 0, 0.56]]
  for (let i = 1; i < clumps; i++) {
    const low = i % 2, th = i * 2.39996 + seed, d = low ? 0.62 : 0.4
    balls.push([Math.cos(th) * d, low ? -0.12 + r() * 0.16 : 0.3 + r() * 0.16, Math.sin(th) * d, (low ? 0.42 : 0.47) * (0.88 + r() * 0.24)])
  }
  for (let i = 0; i < count; i++) {
    const [cx, cy, cz, R] = balls[i % balls.length], k = Math.floor(i / balls.length), m = Math.ceil(count / balls.length)
    const y = 1 - ((k + 0.5) / m) * 1.75, th = k * 2.39996 + i, s = Math.sqrt(Math.max(0, 1 - y * y))
    n.set(Math.cos(th) * s, y, Math.sin(th) * s); p.set(cx, cy, cz).addScaledVector(n, R * (0.8 + r() * 0.3))
    const tilt = n.clone().add(new T.Vector3(r() - 0.5, r() - 0.3, r() - 0.5).multiplyScalar(0.8)).normalize()
    a.crossVectors(Math.abs(tilt.y) > 0.95 ? new T.Vector3(1, 0, 0) : up, tilt).normalize(); b.crossVectors(tilt, a)
    const turn = r() * 6.283, z = size * (0.8 + r() * 0.45), ca = Math.cos(turn) * z, sa = Math.sin(turn) * z
    // Dark inside and underneath, light on the shoulders of every clump.
    const deep = Math.min(1, Math.hypot(p.x, p.y * 0.9, p.z)), shade = (0.42 + 0.34 * deep) * (0.72 + 0.42 * Math.max(0, y * 0.6 + 0.4)) + 0.12 * Math.max(0, p.y)
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      const q = [0, 1, 2].map((g) => p.getComponent(g) + a.getComponent(g) * (u * ca - v * sa) + b.getComponent(g) * (u * sa + v * ca))
      pos.push(...q); uv.push(u / 2 + 0.5, v / 2 + 0.5); col.push(shade * 1.04, shade * 1.02, shade * 0.9)
      const g = [q[0] - cx + q[0] * 0.45, q[1] - cy + q[1] * 0.45 + 0.12, q[2] - cz + q[2] * 0.45], l = Math.hypot(...g) || 1
      nor.push(g[0] / l, g[1] / l, g[2] / l)
    }
  }
  const g = new T.BufferGeometry()
  for (const [k, v, m] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(v, m))
  return g
}
// Trunk and limbs in a unit tree: height 1, crown radius 1.
function limbs(detail) {
  const o = group()
  cyl(o, 0, 0.2, 0, 0.045, 0.085, 0.42, 0x6d5a48, detail ? 14 : 5)
  if (detail) cyl(o, 0, 0.016, 0, 0.083, 0.128, 0.05, 0x65523f, 14) // Roots swell where it enters the ground.
  for (let i = 0; i < (detail ? 6 : 3); i++) {
    const a = i * 2.4, e = [Math.cos(a) * (0.42 + (i % 3) * 0.1), 0.7 + (i % 2) * 0.1, Math.sin(a) * (0.42 + (i % 3) * 0.1)]
    const y = 0.3 + (i % 3) * 0.03
    if (!detail) rod(o, [0, y, 0], e, 0.045, 0x71604e, 0.014, 4)
    else {
      // Limbs leave the trunk upwards and bend out under their own weight.
      const at = (t) => [e[0] * t ** 1.45, y - 0.05 + (e[1] - y + 0.05) * t ** 0.72, e[2] * t ** 1.45], wide = (t) => 0.05 - 0.036 * t ** 0.8
      for (let k = 0; k < 4; k++) rod(o, at(k / 4), at((k + 1) / 4 + 0.012), wide(k / 4), 0x71604e, wide((k + 1) / 4), 8)
    }
    if (detail) rod(o, [e[0] * 0.6, 0.55, e[2] * 0.6], [e[0] * 0.5 + 0.2 * Math.sin(a), 0.86, e[2] * 0.5 - 0.2 * Math.cos(a)], 0.022, 0x71604e, 0.008, 5)
  }
  return bake(o)
}
// Furrowed bark, drawn from the place in the world so that it never stretches on thick or thin trees.
function barky(material) {
  const m = material.clone()
  m.roughness = 1
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef USE_FOG
{
  vec3 at=cameraPosition+vAir;float near=1.-smoothstep(9.,30.,length(vAir));
  float bend=wetNoise(at.xy*1.7+at.z)*.5,ridge=wetNoise(vec2((at.x+at.z)*17.+bend*4.,at.y*2.6))*.6+wetNoise(vec2((at.x-at.z)*31.,at.y*6.1+bend*3.))*.4;
  float moss=wetNoise(at.xz*3.+at.y*1.3);
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.5,.46,.44),vec3(1.34,1.27,1.16),smoothstep(.22,.74,ridge))*(.86+.28*moss),near);
  vec3 dx=dFdx(vAir),dy=dFdy(vAir),n=inverseTransformDirection(normal,viewMatrix),r1=cross(dy,n),r2=cross(n,dx);
  float det=dot(dx,r1);
  vec3 lean=sign(det)*(dFdx(ridge)*r1+dFdy(ridge)*r2)*.028*near;
  normal=normalize((viewMatrix*vec4(normalize(abs(det)*n-lean),0.)).xyz);
}
#endif`)
  }
  m.customProgramCacheKey = () => 'bark'
  return m
}
function soften(material, time, sway) {
  material.onBeforeCompile = (s) => {
    s.uniforms.time = time
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      float phase=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5;
      transformed.x+=sin(time*1.3+phase+position.y*2.)*${sway}*max(0.,position.y+.6);
      transformed.z+=cos(time*1.07+phase+position.x*2.)*${sway}*max(0.,position.y+.6);
      #endif`)
    // Keep the outward normal on both sides of a leaf card.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n' + glowThrough(0.14))
  }
  return material
}
const greens = [0x9fc46a, 0x86b058, 0x74a04f, 0xa9bd66, 0x93b86a, 0x6b9a50], olives = [0xb9c886, 0xa5b978, 0xc4c67c, 0x9fb584]
export function build(root, { elevation }) {
  // Mapped trees the survey did not match still stand, at an ordinary size.
  const known = new Set(canopy.map(([x, y]) => Math.round(x * 2) + ',' + Math.round(y * 2)))
  const close = (x, y) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => known.has(Math.round(x * 2) + i + ',' + (Math.round(y * 2) + j))))
  // Old Main lawn: the palm rows stand where they are mapped, and trees that are gone stay away.
  const inRow = (x, y) => y > 956 && y < 1001 && palmRows.find(([a, b]) => x > a && x < b)
  // Nothing grows inside the football bowl.
  const bowl = (x, y) => { const c = Math.cos(frame.turn), s = Math.sin(frame.turn), a = x - frame.x, b = y - frame.z; return Math.abs(a * c - b * s) < 43 && Math.abs(a * s + b * c) < 60 }
  // The mapped palm rows are drawn on their own, so the survey's copies of them are skipped.
  const rows = trees.filter(inMall), twin = (x, y) => rows.some((t) => Math.abs(t.x - x) < 1.7 && Math.abs(t.y - y) < 1.7)
  const all = canopy.filter(([x, y]) => !inRow(x, y) && !twin(x, y) && !bowl(x, y) && !cleared.some(([a, b, c, d]) => x > a && x < c && y > b && y < d))
  for (const { x, y, row } of trees) {
    const palm = inRow(x, y)
    if (palm) all.push([x, y, palm[2] * (0.93 + 0.14 * Math.abs(Math.sin(y))), palm[2] > 9 ? 1.6 : 1.3, 1])
    else if (!row && !close(x, y)) all.push([x, y, 3.6, 1.9, 0])
  }
  // Young street trees between Barrett and Rural Road, spaced as in the 2025 aerial.
  for (let z = 1318; z < 1405; z += 4.1) if (z < 1359 || z > 1371) if (!close(1238.6, z)) if (Math.abs(z - 1364.7) > 3) all.push([1238.6, z, 2.5 + (z % 3) * 0.2, 0.8, 0])
  all.push(...walkPalms)
  const nearMill = (x, y) => x > 440 && x < 462 && y > 585 && y < 890 && millTrees.some((t) => Math.hypot(t[0] - x, t[1] - y) < 4)
  for (let i = all.length - 1; i >= 0; i--) if (nearMill(all[i][0], all[i][1])) all.splice(i, 1)
  all.push(...millTrees)
  const cells = new Map()
  all.forEach((t, i) => {
    const key = Math.floor(t[0] / 32) + Math.floor(t[1] / 32) * 100, r = rng(i * 7 + 13)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push({ slim: t[6], x: t[0], z: t[1], y: elevation(t[0], t[1]), h: t[2], r: t[3], kind: t[4], turn: r() * 6.283, type: t[5], fine: t[5] === 'fine' || i % 5 < 2, tone: new T.Color(t[5] === 'fine' || i % 5 < 2 ? olives[i % 4] : greens[i % 6]).multiplyScalar(0.86 + r() * 0.3), lean: r() })
  })
  const time = { value: 0 }
  const [leaf, airy] = [false, true].map((fine) => soften(new T.MeshStandardMaterial({ map: foliage(fine), vertexColors: true, alphaTest: 0.36, side: T.DoubleSide, roughness: 0.95, envMapIntensity: 0.6 }), time, fine ? '.026' : '.018'))
  const [palmTrunk, bark] = trunk(), frond = soften(palmLeaf(), time, '.03'), wood = limbs(true), wood2 = limbs(false)
  wood.material = barky(wood.material)
  const rand = rng(911)
  const make = (g, m, n, shadow) => {
    const i = new T.InstancedMesh(g, m, n); i.count = 0; i.frustumCulled = false
    i.castShadow = shadow; i.receiveShadow = true; root.add(i); return i
  }
  const slim = new T.CylinderGeometry(0.17, 0.23, 1, 5, 1)
  // [leaves, wood, palm crown, palm trunk] for near, middle and far.
  const levels = [
    [make(crownCards(270, 0.25, 3), leaf, 300, true), make(wood.geometry, wood.material, 400, true), make(crown(rand, 30, 5), frond, 250, true), make(palmTrunk, bark, 250, true)],
    // Beyond the sun's 25 unit shadow box, so no shadow pass.
    [make(crownCards(60, 0.44, 5, 7), leaf, 1400, false), make(wood2.geometry, wood2.material, 1400, false), make(crown(rand, 26, 3), frond, 700, false), make(slim, bark, 900, false)],
    // Distant shade trees keep a plain trunk, so no crown floats.
    [make(crownCards(10, 0.95, 8, 1), leaf, 5000, false), make(new T.CylinderGeometry(0.06, 0.1, 0.85, 4, 1, true).translate(0, 0.42, 0), new T.MeshStandardMaterial({ color: 0x6b4e3a, roughness: 1 }), 5000, false), make(crown(rand, 13, 1), frond, 3000, false), make(slim, bark, 3000, false)],
  ]
  const wisps = [make(crownCards(250, 0.27, 11), airy, 300, true), make(crownCards(56, 0.46, 12, 7), airy, 1000, false), make(crownCards(10, 0.95, 13, 1), airy, 3000, false)]
  const bushes = [make(crownCards(290, 0.17, 21, 9, true), leaf, 300, true), make(crownCards(72, 0.33, 21, 9, true), leaf, 1000, false), null]
  // Same three distances for fan palms: [crown, trunk].
  // From afar the leaf picture blurs into flat discs, so distant crowns have real fingers.
  const fan = soften(fanLeaf(), time, '.03'), [mast, husk] = fanTrunk(12), [pole2] = fanTrunk(6)
  const fingers = soften(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.7, envMapIntensity: 0.7 }), time, '.03')
  const matte = soften(new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1, envMapIntensity: 0.35 }), time, '.03')
  const closeFans = 20 // the finger crown is only worth its triangles this near
  const fans = [
    [make(fingerCrown(rand, 38, 38), fingers, 40, true), make(mast, husk, 120, true)],
    [make(fanCrown(rand, 38, 44, 4), fan, 120, true), make(mast, husk, 120, true)],
    [make(starCrown(rand, 46, 24, 9), matte, 700, false), make(pole2, husk, 700, false)],
    [make(starCrown(rand, 26, 10, 6), matte, 3000, false), make(pole2, husk, 3000, false)],
  ]
  const walk = trees.filter(inMall)
  // Vista del Sol's palm walk is planted with date palms too, as photographed.
  const date = (x, z) => (x > 1078 && x < 1118 && z > 1455 && z < 1562) || walk.some((t) => Math.abs(t.x - x) < 9 && Math.abs(t.y - z) < 9)
  const blot = make(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, opacity: 0.4, map: texture(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 4, 32, 32, 32)
      g.addColorStop(0, '#1d140ecc'); g.addColorStop(0.6, '#1d140e77'); g.addColorStop(1, '#1d140e00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64)
    }),
  }), 2000, false)
  blot.receiveShadow = false
  const o = new T.Object3D()
  const put = (mesh, x, y, z, turn, w, h, d, tone) => {
    if (!mesh || mesh.count >= mesh.instanceMatrix.count) return
    o.position.set(x, y, z); o.rotation.set(0, turn, 0); o.scale.set(w, h, d); o.updateMatrix()
    mesh.setMatrixAt(mesh.count, o.matrix)
    if (tone) mesh.setColorAt(mesh.count, tone)
    mesh.count++
  }
  function fill(x, z) {
    for (const l of [...levels, ...fans, wisps, bushes]) for (const m of l) if (m) m.count = 0
    blot.count = 0
    const R = Math.ceil(reach[2] / 32), ci = Math.floor(x / 32), cj = Math.floor(z / 32)
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) for (const t of cells.get(i + j * 100) || []) {
      const d = Math.hypot(t.x - x, t.z - z), k = d < reach[0] ? 0 : d < reach[1] ? 1 : d < reach[2] ? 2 : 3
      if (k > 2) continue
      const [leaves, stem, head, pole] = levels[k]
      if (t.kind === 1 && !(t.date ??= t.type === 'date' || (!t.type && date(t.x, t.z)) ? 1 : 2) || t.date === 2) {
        const [top, stem2] = fans[d < closeFans ? 0 : k + 1], s = Math.max(0.8, Math.min(1.25, 0.62 + t.r * 0.42)), w = (0.8 + t.lean * 0.35) * (t.slim || 1)
        put(stem2, t.x, t.y + t.h * 0.46, t.z, t.turn, w, t.h * 0.92, w)
        put(top, t.x, t.y + t.h * 0.92, t.z, t.turn, s, s, s)
      } else if (t.kind === 1) {
        const s = Math.max(0.62, Math.min(1.05, t.r / 1.7))
        put(pole, t.x, t.y + t.h * 0.46, t.z, t.turn, 0.8 + t.lean * 0.25, t.h * 0.92, 0.8 + t.lean * 0.25)
        put(head, t.x, t.y + t.h * 0.92 - 0.1, t.z, t.turn, s, s, s)
      } else {
        const shrub = t.kind === 2, tall = shrub ? t.h * 0.62 : Math.max(t.h * 0.27, Math.min(t.h * 0.36, t.r * 0.95)), w = t.r * (shrub ? 1 : 1.06)
        put(shrub ? bushes[k] || leaves : t.fine ? wisps[k] : leaves, t.x, shrub ? t.y + tall * 0.44 : t.y + t.h - tall * 1.02, t.z, t.turn, w, tall, w, t.tone)
        if (!shrub) put(stem, t.x, t.y - 0.04, t.z, t.turn, w * 0.9, t.h * 0.92, w * 0.9)
      }
      if (k < 2) put(blot, t.x, t.y + 0.03, t.z, 0, t.r * 0.9, 1, t.r * 0.9)
    }
    for (const m of [...levels.flat(), ...fans.flat(), ...wisps, ...bushes, blot]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true }
  }
  let px = Infinity, pz = Infinity
  return (t, day, x, z) => {
    time.value = t
    if (Math.hypot(x - px, z - pz) < 5) return
    px = x; pz = z; fill(x, z)
  }
}
