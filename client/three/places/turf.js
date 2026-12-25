// Real blades of grass on every mapped lawn, close to the camera. Rendering only.
import * as T from 'three'
import { dusk } from '../surfaces.js'
import { rng } from '../../core/config.js'
import { coverAt, onPath } from '../../geo/cartography.js'
import { blocked } from '../../geo/navigation.js'
const REACH = 17, MAX = 1300
function patch() {
  const r = rng(77), p = [], n = [], c = [], a = new T.Color()
  for (let i = 0; i < 230; i++) {
    const x = r() - 0.5, z = r() - 0.5, turn = r() * 6.283, h = 0.035 + r() * 0.045, w = 0.008 + r() * 0.005, lean = 0.02 + r() * 0.045
    const s = Math.sin(turn), k = Math.cos(turn), dry = r() > 0.94
    a.set(dry ? 0x9da559 : [0x6f9440, 0x648a3a, 0x7b9f48, 0x5b8035][i % 4])
    for (const [u, y, v, t] of [[-w, 0, 0, 0.78], [w, 0, 0, 0.78], [0, h, lean, 1.08]]) { p.push(x + u * k + v * s, y, z - u * s + v * k); n.push(s * 0.12, 1, k * 0.12); c.push(a.r * t, a.g * t, a.b * t) }
  }
  const g = new T.BufferGeometry()
  for (const [k, v] of [['position', p], ['normal', n], ['color', c]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3))
  return g
}
export function build(root, { elevation }) {
  const time = { value: 0 }, m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85 })
  m.onBeforeCompile = (s) => {
    s.uniforms.time = time; s.uniforms.dusk = dusk
    s.vertexShader = 'uniform float time;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float gust=sin(time*1.7+instanceMatrix[3].x*.6+instanceMatrix[3].z*.35+position.x*2.);
      transformed.x+=gust*position.y*.22;transformed.z+=gust*position.y*.12;`)
    s.fragmentShader = 'uniform float dusk;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.75,1.,.7)*dusk*.34;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
  }
  const blades = new T.InstancedMesh(patch(), m, MAX)
  blades.name = 'Turf'; blades.count = 0; blades.frustumCulled = false; blades.receiveShadow = true; root.add(blades)
  // One entry for each square unit of lawn. Edges are tested so that no blade stands on a path.
  const known = new Map()
  const lawn = (i, j) => {
    const key = i * 4096 + j
    if (!known.has(key)) {
      const x = i + 0.5, z = j + 0.5
      const good = [[0, 0], [-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].every(([a, b]) => coverAt(x + a, z + b) === 1) && !onPath(x, z, 0.62) && !blocked({ x, y: z })
      known.set(key, good ? elevation(x, z) - 0.02 : null)
    }
    return known.get(key)
  }
  const o = new T.Object3D()
  let px = Infinity, pz = Infinity
  return (t, day, x, z) => {
    time.value = t
    if (Math.hypot(x - px, z - pz) < 1.5) return
    px = x; pz = z; blades.count = 0
    const ci = Math.floor(x), cj = Math.floor(z)
    for (let i = ci - REACH; i <= ci + REACH; i++) for (let j = cj - REACH; j <= cj + REACH; j++) {
      const d = Math.hypot(i + 0.5 - x, j + 0.5 - z)
      if (d > REACH || blades.count >= MAX) continue
      const y = lawn(i, j)
      if (y === null) continue
      const grow = Math.min(1, (REACH - d) / 6)
      o.position.set(i + 0.5, y, j + 0.5); o.rotation.set(0, ((i * 7 + j * 13) % 4) * 1.5708, 0); o.scale.set(1.04, Math.max(0.02, grow), 1.04); o.updateMatrix(); blades.setMatrixAt(blades.count++, o.matrix)
    }
    blades.instanceMatrix.needsUpdate = true
  }
}
