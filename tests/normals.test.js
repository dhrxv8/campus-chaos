import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { models } from '../tools/kit-models.js'

// A face with no direction gets a NaN light value, which the glow pass smears into a black hole.
// The Old Main porch had hundreds of these.
test('every visible building face has a direction to be lit from', () => {
  const bad = []
  for (const m of models) {
    const root = new THREE.Group()
    m.build(root)
    root.traverse(o => {
      const g = o.geometry, n = g?.attributes?.normal, p = g?.attributes?.position
      if (!n || !g.index) return
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
      for (let t = 0; t < g.index.count; t += 3) {
        const ids = [0, 1, 2].map(k => g.index.getX(t + k))
        if (ids.every(i => Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 1e-3)) continue
        a.fromBufferAttribute(p, ids[0]); b.fromBufferAttribute(p, ids[1]); c.fromBufferAttribute(p, ids[2])
        if (b.sub(a).cross(c.sub(a)).length() > .02) { bad.push(m.name); break }
      }
    })
  }
  assert.deepEqual([...new Set(bad)], [])
})
