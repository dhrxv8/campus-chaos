// Moving water of the Old Main fountain. The basin and its tiers are part of the building kit
// (places/campus/old-main.js) and share these sizes. Tier heights come from the laser survey.
import * as T from 'three'
import { fountain } from '../core/world.js'
import { rng } from '../core/config.js'
import { group } from './geometry.js'

// Heights in metres above the brick circle, radii in map units.
export const tiers = { rim: 0.6, pool: 0.42, poolR: 2.16, bowl: 1.27, bowlR: 1.16, upper: 2.8, upperR: 0.42, cup: 3.1, cupR: 0.23 }
const s = tiers, M = 1 / 1.6
// Falls: how many drops, start radius and height, landing height, how far they are thrown, and the number of spouts (0 = all round).
const falls = [
  [420, s.bowlR + 0.05, s.bowl, s.pool, 0.2, 8], [260, s.upperR, s.upper, 1.62, 0.2, 0], [150, s.cupR, s.cup, s.upper, 0.12, 0], [90, 0.02, s.cup + 0.24, s.cup, 0.12, 0],
]
export function court(root) {
  const { x, z } = fountain, o = group(root, x, 0, z), r = rng(364), total = falls.reduce((n, f) => n + f[0], 0)
  o.name = 'Old Main fountain'
  const water = new T.MeshStandardMaterial({ color: 0x3f8fb4, roughness: 0.09, metalness: 0.05 })
  for (const [radius, h, n] of [[s.poolR, s.pool, 64], [s.bowlR, s.bowl, 8], [s.upperR - 0.03, s.upper + 0.02, 24]]) {
    const pool = new T.Mesh(new T.CircleGeometry(radius, n), water)
    pool.rotation.set(-Math.PI / 2, 0, n === 8 ? Math.PI / 8 : 0); pool.position.y = h * M; pool.receiveShadow = true
    o.add(pool)
  }
  // Every drop falls on its own in the vertex shader: direction, start, end and time are fixed per drop.
  const at = new Float32Array(total * 3), path = new Float32Array(total * 4), out = new Float32Array(total * 2)
  let i = 0
  for (const [n, radius, from, to, reach, spouts] of falls) for (let k = 0; k < n; k++, i++) {
    const a = spouts ? (Math.floor(r() * spouts) * 2 * Math.PI) / spouts + (r() - 0.5) * 0.09 : r() * Math.PI * 2, time = Math.sqrt((2 * (from - to)) / 9.8)
    at.set([Math.cos(a), 0, Math.sin(a)], i * 3); path.set([radius, from * M, to * M, reach * (0.7 + r() * 0.6)], i * 4); out.set([time * (0.92 + r() * 0.16), r()], i * 2)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('path', new T.BufferAttribute(path, 4)); g.setAttribute('beat', new T.BufferAttribute(out, 2))
  const clock = { value: 0 }, drops = new T.PointsMaterial({ color: 0xe8fbff, transparent: true, opacity: 0.7, size: 0.05, depthWrite: false })
  drops.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader = 'uniform float clock;attribute vec4 path;attribute vec2 beat;\n' + shader.vertexShader.replace('#include <begin_vertex>', 'float f=fract(clock/beat.x+beat.y);vec3 transformed=vec3(position.x*(path.x+path.w*f),mix(path.y,path.z,f*f),position.z*(path.x+path.w*f));')
  }
  const spray = new T.Points(g, drops); spray.frustumCulled = false
  o.add(spray)
  const waves = Array.from({ length: 6 }, () => {
    const ring = new T.Mesh(new T.RingGeometry(0.985, 1, 72), new T.MeshBasicMaterial({ transparent: true, color: 0xd6f4ff, depthWrite: false }))
    ring.rotation.x = -Math.PI / 2; ring.position.y = s.pool * M + 0.006; o.add(ring)
    return ring
  })
  return (time) => {
    clock.value = time % 3600
    waves.forEach((w, k) => { const t = (k / 6 + time * 0.42) % 1; w.scale.setScalar(1.3 + t * 0.78); w.material.opacity = (1 - t) * 0.4 })
  }
}
