// Confetti, dust, spray and the streak behind a fast ball. One draw call each.
import * as T from 'three'
import { own, BALL } from './look.js'
export function effects(root) {
  const MAX = 220, live = [], o = new T.Object3D(), col = new T.Color()
  const bits = new T.InstancedMesh(own(new T.IcosahedronGeometry(1, 1)), new T.MeshStandardMaterial({ roughness: 0.6 }), MAX)
  bits.frustumCulled = false; bits.count = 0; bits.setColorAt(0, col)
  root.add(bits)
  const N = 26, pos = new Float32Array(N * 6), tint = new Float32Array(N * 8), g = own(new T.BufferGeometry()), ix = []
  for (let i = 0; i < N - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(tint, 4)); g.setIndex(ix)
  const trail = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }))
  trail.frustumCulled = false; trail.renderOrder = 5
  root.add(trail)
  const past = [], eye = new T.Vector3(), d = new T.Vector3(), s = new T.Vector3()
  const add = (p) => { if (live.length >= MAX) live.shift(); live.push(p) }
  const party = [0xffc23d, 0xf0603f, 0x1f9d92, 0xfff4dc, 0x7cc7e8, 0xe98cc0]
  return {
    clear() { live.length = past.length = 0 },
    confetti(x, y, z, n = 90) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = 0.6 + Math.random() * 2; add({ x, y, z, vx: Math.cos(a) * v, vy: 2.6 + Math.random() * 3.6, vz: Math.sin(a) * v, g: 4.4, drag: 1.4, life: 2.6, age: 0, w: 0.035, h: 0.006, c: party[i % 6], spin: Math.random() * 9 }) } },
    burst(x, y, z, n, c, { up = 1.6, out = 1.2, size = 0.035, life = 0.7 } = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = Math.random() * out; add({ x, y, z, vx: Math.cos(a) * v, vy: Math.random() * up, vz: Math.sin(a) * v, g: 6, drag: 1, life: life * (0.6 + Math.random() * 0.6), age: 0, w: size * (0.5 + Math.random()), h: 0, c, spin: 0 }) } },
    frame(dt, camera, ball, color) {
      let n = 0
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i]
        p.age += dt
        if (p.age > p.life) { live.splice(i, 1); continue }
        p.vy -= p.g * dt; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; if (p.h) p.vy = Math.max(p.vy, -1.5)
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt
        const k = Math.min(1, (p.life - p.age) * 3) * p.w
        o.position.set(p.x, p.y, p.z); o.rotation.set(p.spin * p.age, p.spin + p.age * 5, 0); o.scale.set(k, p.h ? k * 0.18 : k, p.h ? k * 0.6 : k); o.updateMatrix()
        bits.setMatrixAt(n, o.matrix); bits.setColorAt(n++, col.set(p.c))
      }
      bits.count = n; bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true
      if (ball && ball.fast > 1.6) past.unshift([ball.x, ball.y, ball.z, Math.min(1, (ball.fast - 1.6) / 5)])
      else past.pop()
      if (past.length > N) past.length = N
      trail.visible = past.length > 2
      if (!trail.visible) return
      root.worldToLocal(eye.copy(camera.position)); col.set(color)
      for (let i = 0; i < N; i++) {
        const q = past[Math.min(i, past.length - 1)], r = past[Math.min(i + 1, past.length - 1)], e = past[Math.max(0, Math.min(i, past.length - 1) - 1)]
        d.set(e[0] - r[0], e[1] - r[1], e[2] - r[2]); s.set(q[0], q[1], q[2]).sub(eye).cross(d).normalize()
        const k = Math.max(0, 1 - i / past.length), w = BALL * 0.8 * k, al = k * k * q[3] * 0.5
        pos.set([q[0] + s.x * w, q[1] + s.y * w, q[2] + s.z * w, q[0] - s.x * w, q[1] - s.y * w, q[2] - s.z * w], i * 6)
        tint.set([col.r + 0.3, col.g + 0.25, col.b + 0.15, al, col.r + 0.3, col.g + 0.25, col.b + 0.15, al], i * 8)
      }
      g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true
    },
  }
}
