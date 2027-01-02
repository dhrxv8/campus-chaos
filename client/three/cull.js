// Trees, plants and lawn blades are instanced over the whole neighbourhood, and every one was drawn,
// the ones behind you too. This keeps a full copy of each such mesh and hands the graphics card only
// the instances that can be seen, or whose shadow can. The code that fills the meshes is unchanged:
// a refill is noticed and copied again. Single meshes only a few pixels across are left out too.
// Rendering only.
import * as T from 'three'
import { trimWidth } from './batch.js'

// How far the camera may turn (radians) or move (world units) before the list is made again. The test
// looks this much wider than the screen, so nothing is missing in between.
const TURN = 0.05, MOVE = 1.2, WIDER = 12

export function culler(root, camera) {
  const meshes = [], single = [], blocks = [], parts = []
  // Takes in a tree of meshes: the campus at the start, and buildings made later (later.js).
  function take(from) {
  from.updateMatrixWorld(true)
  const had = meshes.length
  from.traverse((o) => {
    if (o.isBatchedMesh) {
      for (const { id, box, thin } of o.userData.parts || []) parts.push({ o, id, thin, box: box.clone().applyMatrix4(o.matrixWorld), near: true, fine: true })
      return
    }
    if (o.userData.block) {
      blocks.push({ o, box: o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld) })
      return
    }
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && (o.geometry.boundingSphere || o.geometry.attributes.position.array)) single.push(o)
    // Only meshes that switched the usual culling off, and carry nothing per instance but place and colour.
    if (!o.isInstancedMesh || o.frustumCulled || Object.values(o.geometry.attributes).some((a) => a.isInstancedBufferAttribute)) return
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
    const size = o.instanceMatrix.count
    meshes.push({ o, size, place: new Float32Array(size * 16), tone: null, ball: new Float32Array(size * 4), total: 0, seen: -1 })
  })
  // The native film renderer uses the full tree. Only the interactive
  // culler needs a second draw for the lighter geometry beyond the shadows.
  for (const m of meshes.slice(had)) {
    const { o, size } = m
    if (!o.userData.distant || o.instanceColor) continue
    const far = m.distant = new T.InstancedMesh(o.userData.distant, o.material, size)
    far.count = 0
    far.frustumCulled = false
    far.receiveShadow = o.receiveShadow
    far.matrixAutoUpdate = false
    far.matrix.copy(o.matrix)
    o.parent.add(far)
    m.coarse = new Uint8Array(size)
  }
  }
  take(root)
  const wide = new T.PerspectiveCamera(), frustum = new T.Frustum(), screen = new T.Matrix4(), at = new T.Matrix4()
  const eye = new T.Vector3(), turned = new T.Quaternion(), sun = new T.Vector3(), spot = new T.Vector3(), quat = new T.Quaternion()
  let fov = 0, aspect = 0, far = 0

  // Meshes smaller on screen than `least` pixels in radius leave the camera's layer. Their own
  // `visible` switches stay theirs. An eighth are looked at each frame, all of them after a jump,
  // and a little hysteresis stops one from blinking at the edge.
  let balls = new Float64Array(single.length * 7).fill(NaN)
  const looked = new T.Vector3(Infinity, 0, 0)
  let next = 0
  function sizes(least, height) {
    spot.setFromMatrixPosition(camera.matrixWorld)
    // Size on screen depends on distance and lens, not on which way you face.
    const lens = height / (2 * Math.tan((camera.fov * Math.PI) / 360))
    const count = spot.distanceToSquared(looked) > 400 ? single.length : Math.ceil(single.length / 8)
    looked.copy(spot)
    for (let n = 0; n < count; n++, next = (next + 1) % single.length) {
      const o = single[next], e = o.matrixWorld.elements, i = next * 7
      // Where it is and how big, worked out again only if it has moved.
      if (balls[i] !== e[12] || balls[i + 1] !== e[13] || balls[i + 2] !== e[14]) {
        const g = o.geometry
        if (!g.boundingSphere) g.computeBoundingSphere()
        const { center, radius } = g.boundingSphere
        balls[i] = e[12]; balls[i + 1] = e[13]; balls[i + 2] = e[14]
        balls[i + 3] = radius * o.matrixWorld.getMaxScaleOnAxis()
        balls[i + 4] = center.x * e[0] + center.y * e[4] + center.z * e[8] + e[12]
        balls[i + 5] = center.x * e[1] + center.y * e[5] + center.z * e[9] + e[13]
        balls[i + 6] = center.x * e[2] + center.y * e[6] + center.z * e[10] + e[14]
      }
      const wide = balls[i + 3], x = balls[i + 4] - spot.x, y = balls[i + 5] - spot.y, z = balls[i + 6] - spot.z
      const shown = (o.layers.mask & 1) === 1, pixels = (wide * lens) / Math.max(wide, Math.sqrt(x * x + y * y + z * z))
      if (shown && pixels < least) o.layers.disable(0)
      else if (!shown && pixels > least * 1.15) o.layers.enable(0)
    }
  }

  // The owner has refilled the mesh: keep what it wrote and find where each instance is.
  function keep(m) {
    const { o, place, ball } = m, from = o.instanceMatrix.array, n = Math.min(o.count, m.size)
    m.total = n
    place.set(from.subarray(0, n * 16))
    if (o.instanceColor) (m.tone ??= new Float32Array(m.size * 3)).set(o.instanceColor.array.subarray(0, n * 3))
    const { center, radius } = o.geometry.boundingSphere
    for (let i = 0; i < n; i++) {
      at.fromArray(place, i * 16).premultiply(o.matrixWorld)
      spot.copy(center).applyMatrix4(at)
      ball[i * 4] = spot.x; ball[i * 4 + 1] = spot.y; ball[i * 4 + 2] = spot.z
      ball[i * 4 + 3] = radius * at.getMaxScaleOnAxis()
    }
  }

  // Write the instances in view back to the front of the mesh. `toSun` is where the light comes from.
  function pick(m, toSun) {
    const { o, place, tone, ball } = m, to = o.instanceMatrix.array, colour = tone && o.instanceColor.array, planes = frustum.planes
    const high = Math.max(0.25, Math.abs(toSun.y))
    let shown = 0, distantCount = 0
    const switchAt = Math.max(90, 55 / Math.tan(fov * Math.PI / 360))
    for (let i = 0; i < m.total; i++) {
      const x = ball[i * 4], y = ball[i * 4 + 1], z = ball[i * 4 + 2], r = ball[i * 4 + 3] + MOVE
      // A caster also covers the ground its shadow reaches: a line from it away from the sun.
      const reach = o.castShadow ? Math.min(45, (r + 5) / high) : 0
      const X = x - toSun.x * reach, Y = y - toSun.y * reach, Z = z - toSun.z * reach
      let inside = true
      for (let p = 0; p < 6; p++) {
        const { normal, constant } = planes[p]
        if (normal.x * x + normal.y * y + normal.z * z + constant < -r && normal.x * X + normal.y * Y + normal.z * Z + constant < -r) { inside = false; break }
      }
      if (!inside) continue
      if (m.distant) {
        const distance2 = (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2
        m.coarse[i] = distance2 > (switchAt + (m.coarse[i] ? -5 : 5)) ** 2
        if (m.coarse[i]) {
          const target = m.distant.instanceMatrix.array
          for (let k = 0, a = i * 16, b = distantCount * 16; k < 16; k++) target[b + k] = place[a + k]
          distantCount++
          continue
        }
      }
      for (let k = 0, a = i * 16, b = shown * 16; k < 16; k++) to[b + k] = place[a + k]
      if (colour) for (let k = 0; k < 3; k++) colour[shown * 3 + k] = tone[i * 3 + k]
      shown++
    }
    o.count = shown
    if (m.distant) m.distant.count = distantCount
    for (const [attribute, width, count] of [[o.instanceMatrix, 16, shown], [colour && o.instanceColor, 3, shown], [m.distant?.instanceMatrix, 16, distantCount]]) {
      if (!attribute) continue
      attribute.clearUpdateRanges()
      if (count) attribute.addUpdateRange(0, count * width)
      attribute.needsUpdate = true
    }
    m.seen = o.instanceMatrix.version
  }

  // Call once a frame, after the meshes are filled and the camera is placed, before drawing.
  function cull(toSun, least, height) {
    camera.updateMatrixWorld()
    sizes(least, height)
    quat.setFromRotationMatrix(camera.matrixWorld)
    spot.setFromMatrixPosition(camera.matrixWorld)
    const moved = spot.distanceToSquared(eye) > MOVE * MOVE || quat.angleTo(turned) > TURN ||
      camera.fov !== fov || camera.aspect !== aspect || camera.far !== far || sun.distanceToSquared(spot.copy(toSun).normalize()) > 0.0025
    if (moved) {
      eye.setFromMatrixPosition(camera.matrixWorld)
      turned.copy(quat)
      sun.copy(toSun).normalize()
      fov = camera.fov; aspect = camera.aspect; far = camera.far
      wide.fov = Math.min(170, fov + WIDER); wide.aspect = aspect * 1.08; wide.near = camera.near; wide.far = far
      wide.updateProjectionMatrix()
      frustum.setFromProjectionMatrix(screen.multiplyMatrices(wide.projectionMatrix, camera.matrixWorldInverse))
    }
    // A long building's bounding sphere often reaches well past its walls.
    // Test the actual block bounds, keeping all potential nearby shadow casters.
    const trimDistance = trimWidth * root.matrixWorld.getMaxScaleOnAxis() * height / (2 * Math.tan(fov * Math.PI / 360))
    if (moved) for (const { o, box } of blocks) {
      if (box.distanceToPoint(eye) < 110 || frustum.intersectsBox(box)) o.layers.enable(0)
      else o.layers.disable(0)
    }
    // Parts of a batch are switched one by one, and their thin trim goes first with distance.
    for (const part of parts) {
      const distance = part.box.distanceToPoint(eye)
      if (moved) part.near = distance < 110 || frustum.intersectsBox(part.box)
      if (part.thin) part.fine = distance <= Math.max(110, trimDistance * (part.fine ? 1.05 : 0.95))
      part.o.setVisibleAt(part.id, part.near && (!part.thin || part.fine))
    }
    for (const m of meshes) {
      const refilled = m.o.instanceMatrix.version !== m.seen
      if (refilled) keep(m)
      if (refilled || moved) pick(m, sun)
    }
  }
  cull.add = (from) => {
    take(from)
    const wider = new Float64Array(single.length * 7).fill(NaN)
    wider.set(balls)
    balls = wider
    // Look at everything again at the next frame.
    fov = 0
    looked.set(Infinity, 0, 0)
  }
  return cull
}
