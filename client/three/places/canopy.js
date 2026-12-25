// Trees where the lidar survey saw them, at their measured height and crown width.
// Rendering only. Instances are refilled around the player at three levels of detail.
import * as T from 'three'
import { canopy } from '../../geo/landscape.js'
import { trees } from '../../core/world.js'
import { rng } from '../../core/config.js'
import { group, cyl, rod, bake, texture } from '../geometry.js'
import { palmLeaf, crown, trunk } from '../groves.js'
const reach = [36, 110, 330] // outer distance of each level in game units

function foliage() {
  const r = rng(4127)
  const map = texture(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512)
    // Twigs first, then leaves from dark to light, so each card reads as a sunlit spray.
    c.strokeStyle = '#6b5a45'
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.283, l = 90 + r() * 120
      c.lineWidth = 2 + r() * 3; c.beginPath(); c.moveTo(256, 256)
      c.quadraticCurveTo(256 + Math.cos(a + 0.3) * l * 0.5, 256 + Math.sin(a + 0.3) * l * 0.5, 256 + Math.cos(a) * l, 256 + Math.sin(a) * l); c.stroke()
    }
    for (let i = 0; i < 4200; i++) {
      const a = r() * 6.283, edge = 176 + 42 * Math.sin(a * 5 + 1) + 22 * Math.sin(a * 11), d = Math.sqrt(r()) * edge
      const t = i / 4200, light = 96 + t * 118 + r() * 34
      c.fillStyle = `rgb(${light * 0.93},${light},${light * 0.8})`
      c.beginPath(); c.ellipse(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 2.4 + r() * 2.4, 5 + r() * 5, a + r() * 1.6, 0, 6.283); c.fill()
    }
  })
  return map
}
// Leaf cards on the shell of a lobed crown. Normals point outward for soft, rounded shading.
function crownCards(count, size, seed) {
  const r = rng(seed), pos = [], nor = [], uv = [], col = []
  const n = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), p = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < count; i++) {
    const y = 1 - ((i + 0.5) / count) * 1.62, th = i * 2.39996 + r() * 0.5, s = Math.sqrt(Math.max(0, 1 - y * y))
    n.set(Math.cos(th) * s, y, Math.sin(th) * s)
    const lobe = 0.74 + 0.2 * Math.sin(th * 3 + seed) * s + r() * 0.16, inner = i % 4 === 3 ? 0.55 : 1
    p.copy(n).multiplyScalar(lobe * inner)
    const tilt = n.clone().add(new T.Vector3(r() - 0.5, r() - 0.2, r() - 0.5).multiplyScalar(0.9)).normalize()
    a.crossVectors(Math.abs(tilt.y) > 0.95 ? new T.Vector3(1, 0, 0) : up, tilt).normalize(); b.crossVectors(tilt, a)
    const turn = r() * 6.283, k = size * (0.8 + r() * 0.45), ca = Math.cos(turn) * k, sa = Math.sin(turn) * k
    const shade = (0.55 + 0.45 * Math.max(0, n.y * 0.6 + 0.55)) * (inner < 1 ? 0.62 : 1)
    const at = (u, v) => [0, 1, 2].map((q) => p.getComponent(q) + a.getComponent(q) * (u * ca - v * sa) + b.getComponent(q) * (u * sa + v * ca))
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      const q = at(u, v); pos.push(...q); uv.push(u / 2 + 0.5, v / 2 + 0.5); col.push(shade, shade, shade)
      const l = Math.hypot(...q) || 1; nor.push(q[0] / l, q[1] / l + 0.25, q[2] / l)
    }
  }
  const g = new T.BufferGeometry()
  for (const [k, v, m] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(k, new T.Float32BufferAttribute(v, m))
  return g
}
// Trunk and limbs in a unit tree: height 1, crown radius 1.
function limbs(detail) {
  const o = group()
  cyl(o, 0, 0.2, 0, 0.045, 0.085, 0.42, 0x6d5a48, detail ? 9 : 5)
  for (let i = 0; i < (detail ? 6 : 3); i++) {
    const a = i * 2.4, e = [Math.cos(a) * (0.42 + (i % 3) * 0.1), 0.7 + (i % 2) * 0.1, Math.sin(a) * (0.42 + (i % 3) * 0.1)]
    rod(o, [0, 0.3 + (i % 3) * 0.03, 0], e, 0.045, 0x71604e, 0.014, detail ? 6 : 4)
    if (detail) rod(o, [e[0] * 0.6, 0.55, e[2] * 0.6], [e[0] * 0.5 + 0.2 * Math.sin(a), 0.86, e[2] * 0.5 - 0.2 * Math.cos(a)], 0.022, 0x71604e, 0.008, 5)
  }
  return bake(o)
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
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  }
  return material
}
const greens = [0x8d9c62, 0x748a53, 0x647c4b, 0x9a9960, 0x7d905f, 0x5c7547]
export function build(root, { elevation }) {
  // Mapped trees the survey did not match still stand, at an ordinary size.
  const known = new Set(canopy.map(([x, y]) => Math.round(x * 2) + ',' + Math.round(y * 2)))
  const close = (x, y) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => known.has(Math.round(x * 2) + i + ',' + (Math.round(y * 2) + j))))
  const all = [...canopy]
  for (const { x, y, row } of trees) if (!row && !close(x, y)) all.push([x, y, 3.6, 1.9, 0])
  const cells = new Map()
  all.forEach((t, i) => {
    const key = Math.floor(t[0] / 32) + Math.floor(t[1] / 32) * 100, r = rng(i * 7 + 13)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push({ x: t[0], z: t[1], y: elevation(t[0], t[1]), h: t[2], r: t[3], kind: t[4], turn: r() * 6.283, tone: new T.Color(greens[i % 6]).multiplyScalar(0.82 + r() * 0.36), lean: r() })
  })
  const time = { value: 0 }, map = foliage()
  const leaf = soften(new T.MeshStandardMaterial({ map, vertexColors: true, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.9 }), time, '.018')
  const [palmTrunk, bark] = trunk(), frond = palmLeaf(), wood = limbs(true), wood2 = limbs(false)
  const rand = rng(911)
  const make = (g, m, n, shadow) => {
    const i = new T.InstancedMesh(g, m, n); i.count = 0; i.frustumCulled = false
    i.castShadow = shadow; i.receiveShadow = true; root.add(i); return i
  }
  const slim = new T.CylinderGeometry(0.17, 0.23, 1, 5, 1)
  // [leaves, wood, palm crown, palm trunk] for near, middle and far.
  const levels = [
    [make(crownCards(190, 0.3, 3), leaf, 400, true), make(wood.geometry, wood.material, 400, true), make(crown(rand, 30, 5), frond, 250, true), make(palmTrunk, bark, 250, true)],
    // Beyond the sun's 25 unit shadow box, so no shadow pass.
    [make(crownCards(46, 0.55, 5), leaf, 1400, false), make(wood2.geometry, wood2.material, 1400, false), make(crown(rand, 26, 3), frond, 700, false), make(slim, bark, 900, false)],
    [make(crownCards(9, 1.05, 8), leaf, 5000, false), null, make(crown(rand, 13, 1), frond, 3000, false), make(slim, bark, 3000, false)],
  ]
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
    for (const l of levels) for (const m of l) if (m) m.count = 0
    blot.count = 0
    const R = Math.ceil(reach[2] / 32), ci = Math.floor(x / 32), cj = Math.floor(z / 32)
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) for (const t of cells.get(i + j * 100) || []) {
      const d = Math.hypot(t.x - x, t.z - z), k = d < reach[0] ? 0 : d < reach[1] ? 1 : d < reach[2] ? 2 : 3
      if (k > 2) continue
      const [leaves, stem, head, pole] = levels[k]
      if (t.kind === 1) {
        const s = Math.max(0.62, Math.min(1.05, t.r / 1.7))
        put(pole, t.x, t.y + t.h * 0.46, t.z, t.turn, 0.8 + t.lean * 0.25, t.h * 0.92, 0.8 + t.lean * 0.25)
        put(head, t.x, t.y + t.h * 0.92 - 0.1, t.z, t.turn, s, s, s)
      } else {
        const shrub = t.kind === 2, tall = shrub ? t.h * 0.52 : Math.min(t.h * 0.36, t.r * 0.95), w = t.r * (shrub ? 1 : 1.06)
        put(leaves, t.x, t.y + t.h - tall * 1.02, t.z, t.turn, w, tall, w, t.tone)
        if (!shrub) put(stem, t.x, t.y - 0.04, t.z, t.turn, w * 0.9, t.h * 0.92, w * 0.9)
      }
      if (k < 2) put(blot, t.x, t.y + 0.03, t.z, 0, t.r * 0.9, 1, t.r * 0.9)
    }
    for (const m of [...levels.flat(), blot]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true }
  }
  let px = Infinity, pz = Infinity
  return (t, day, x, z) => {
    time.value = t
    if (Math.hypot(x - px, z - pz) < 5) return
    px = x; pz = z; fill(x, z)
  }
}
