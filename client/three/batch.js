// Every building is drawn in parts: its paint, its windows, each kind of wall. Most parts share a
// material with the buildings next door, so all the parts of one material become one batched mesh.
// The card takes them in a single multi-draw call, and each part is still left out on its own when
// it is off screen or outside a shadow. Rendering only.
import * as T from 'three'

// The part names the building builders use. Nothing of these moves or is switched on and off.
export const trimWidth = 0.105
const PART = / (paint|win|sign|glass|lobby|lit|wall \w+|skin .+)$/

// A mesh that stands where the campus stands, so its points need no moving.
const still = (o, root) => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && PART.test(o.name) &&
  !o.children.length && !Array.isArray(o.material) && o.visible && o.matrixWorld.equals(root.matrixWorld) &&
  !o.geometry.morphAttributes.position && o.geometry.index && o.geometry.drawRange.count === Infinity &&
  !Object.values(o.geometry.attributes).some((a) => a.isInterleavedBufferAttribute)

// Puts the thin trim (rails, mullions, ledges) after the broad faces and says where it starts, so
// that far away and in the coarse shadow the trim can be left out.
function trimLast(g) {
  const index = g.index.array, p = g.attributes.position.array
  const thin = new index.constructor(index.length)
  let broad = 0, end = 0
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3
    const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2]
    const u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2]
    const area2 = (y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2
    const longest = Math.max(x * x + y * y + z * z, u * u + v * v + w * w, (x - u) ** 2 + (y - v) ** 2 + (z - w) ** 2)
    // A triangle's shortest height in map units is what shows on screen.
    const to = area2 < longest * trimWidth ** 2 ? thin : index
    const at = to === thin ? end : broad
    to[at] = index[i]; to[at + 1] = index[i + 1]; to[at + 2] = index[i + 2]
    if (to === thin) end += 3
    else broad += 3
  }
  index.set(thin.subarray(0, end), broad)
  return broad
}

// Where a part of a batch is, in map units. Worked out now, because the points are let go once the
// card has them (see slim.js).
function place(o, geometry, instance, thin) {
  const box = o.getBoundingBoxAt(geometry, new T.Box3())
  o.getBoundingSphereAt(geometry, new T.Sphere())
  o.userData.parts.push({ id: instance, box, thin })
}

// One part, in one or two instances: its broad faces, and its trim. Both draw from one copy of the
// part's points. three.js has no call for a second range over the same points, so the record that
// addGeometry makes is copied here. tests/budget.test.js fails if an upgrade changes that record.
function add(o, g, split) {
  const broad = split ? trimLast(g) : g.index.count
  const id = o.addGeometry(g), first = o.addInstance(id)
  if (broad === g.index.count || !broad) return place(o, id, first, split && !broad)
  const whole = o._geometryInfo[id]
  whole.count = broad
  o._geometryInfo.push({ ...whole, start: whole.start + broad, count: g.index.count - broad, boundingBox: null, boundingSphere: null })
  const trim = o._geometryCount++
  place(o, id, first, false)
  place(o, trim, o.addInstance(trim), true)
}

// A far shadow's smallest square is wider than the trim, so its pass goes without.
function coarseShadow(o) {
  const thin = o.userData.parts.filter((part) => part.thin).map((part) => part.id)
  if (!thin.length) return
  const draw = o.onBeforeShadow, shown = new Uint8Array(thin.length)
  o.onBeforeShadow = function (renderer, object, camera, shadowCamera, ...rest) {
    const width = renderer.getRenderTarget()?.width
    const coarse = width && shadowCamera.isOrthographicCamera &&
      (shadowCamera.right - shadowCamera.left) / (width * shadowCamera.zoom) > trimWidth * this.matrixWorld.getMaxScaleOnAxis()
    if (coarse) for (let i = 0; i < thin.length; i++) { shown[i] = this.getVisibleAt(thin[i]); this.setVisibleAt(thin[i], false) }
    draw.call(this, renderer, object, camera, shadowCamera, ...rest)
    if (coarse) for (let i = 0; i < thin.length; i++) this.setVisibleAt(thin[i], !!shown[i])
  }
}

// One batch is copied while its parts are still in memory, so the painted walls of the whole campus
// go in several, of at most this many points each.
const MOST = 1 << 20
function lots(list) {
  const out = [[]]
  let points = 0
  for (const o of list) {
    const more = o.geometry.attributes.position.count
    if (points + more > MOST && out.at(-1).length) { out.push([]); points = 0 }
    out.at(-1).push(o); points += more
  }
  return out
}

export function batch(root) {
  root.updateMatrixWorld(true)
  const kinds = new Map()
  root.traverse((o) => {
    if (!still(o, root)) return
    const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder,
      Object.entries(o.geometry.attributes).map(([name, a]) => name + a.itemSize + a.array.constructor.name).sort()].join()
    if (!kinds.has(key)) kinds.set(key, [])
    kinds.get(key).push(o)
  })
  let joined = 0
  for (const list of [...kinds.values()].flatMap(lots)) {
    const [first] = list
    const split = first.name.endsWith(' paint') && !first.material.transparent
    // A lone mesh stays as it is, unless it is big enough to be worth taking its trim out.
    if (list.length < 2 && !(split && first.geometry.index.count > 1800)) {
      // The culler tests its walls' own box, which is tighter than a sphere round a long building.
      first.userData.block = true
      if (!first.geometry.boundingBox) first.geometry.computeBoundingBox()
      continue
    }
    let points = 0, corners = 0
    for (const o of list) { points += o.geometry.attributes.position.count; corners += o.geometry.index.count }
    const o = new T.BatchedMesh(list.length * (split ? 2 : 1), points, corners, first.material)
    o.name = 'Batch ' + PART.exec(first.name)[1]
    // Nothing here is see-through, so the order does not change the picture: skip sorting every frame.
    o.sortObjects = false
    o.castShadow = first.castShadow; o.receiveShadow = first.receiveShadow; o.renderOrder = first.renderOrder
    o.userData.parts = []
    for (const old of list) {
      add(o, old.geometry, split)
      old.removeFromParent(); old.geometry.dispose()
    }
    o.computeBoundingBox(); o.computeBoundingSphere()
    coarseShadow(o)
    root.add(o)
    // Newly attached meshes start with an identity matrix. The campus is scaled
    // in metres, so the culler must see the inherited transform.
    o.updateMatrixWorld(true)
    joined += list.length
  }
  return joined
}
