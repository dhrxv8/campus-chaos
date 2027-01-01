// What a camera can see, without drawing anything: the triangles of the built campus near a spot,
// gathered into one mesh that is cheap to cast rays against.
import * as T from 'three'
import { buildCampus } from '../client/three/campus.js'

export function campus() {
  const paint = new Proxy({}, { get: () => () => paint })
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  const scene = new T.Scene()
  buildCampus(scene)
  scene.updateMatrixWorld(true)
  return scene
}
// Every triangle of `roots` that reaches into the box, in world metres, filed by one metre cell.
export function solid(box, ...roots) {
  const cells = new Map(), m = new T.Matrix4(), tri = new T.Box3()
  let count = 0
  const add = (t) => {
    tri.makeEmpty().expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c)
    if (!tri.intersectsBox(box)) return
    count++
    tri.intersect(box)
    walk(tri, (key) => (cells.get(key) || cells.set(key, []).get(key)).push(t))
  }
  for (const root of roots) root.traverse((o) => {
    if (!o.isMesh || o.userData.skip) return
    for (let p = o; p; p = p.parent) if (!p.visible) return
    const at = o.geometry.attributes.position, index = o.geometry.index, n = index ? index.count : at.count
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      m.copy(o.matrixWorld)
      if (o.isInstancedMesh) { const own = new T.Matrix4(); o.getMatrixAt(k, own); m.multiply(own) }
      if (!tri.copy(o.geometry.boundingBox).applyMatrix4(m).intersectsBox(box)) continue
      for (let i = 0; i < n; i += 3) add(new T.Triangle(...[0, 1, 2].map((j) => new T.Vector3().fromBufferAttribute(at, index ? index.getX(i + j) : i + j).applyMatrix4(m))))
    }
  })
  return { cells, count }
}
function walk(box, visit) {
  for (let x = Math.floor(box.min.x); x <= Math.floor(box.max.x); x++)
    for (let y = Math.floor(box.min.y); y <= Math.floor(box.max.y); y++)
      for (let z = Math.floor(box.min.z); z <= Math.floor(box.max.z); z++) visit(x + ',' + y + ',' + z)
}
function near(set, box) {
  const found = new Set()
  walk(box, (key) => set.cells.get(key)?.forEach((t) => found.add(t)))
  return found
}
const ray = new T.Ray(), at = new T.Vector3(), span = new T.Box3()
// The first surface between two points, as its distance from `from`, or null when the way is clear.
export function hit(set, from, to, short = 0) {
  const length = from.distanceTo(to) - short
  ray.set(from, to.clone().sub(from).normalize())
  let first = null
  // Short stretches, so a long look only files through the cells it passes.
  for (let d = 0; d < length && first === null; d += 1.5) {
    span.makeEmpty().expandByPoint(ray.at(d, at)).expandByPoint(ray.at(Math.min(length, d + 1.5), at))
    for (const t of near(set, span)) {
      if (!ray.intersectTriangle(t.a, t.b, t.c, false, at)) continue
      const far = at.distanceTo(from)
      if (far < length && (first === null || far < first)) first = far
    }
  }
  return first
}
// Nothing within `room` metres of the eye, so no wall or leaf fills the picture.
export function roomy(set, eye, room) {
  span.setFromCenterAndSize(eye, at.setScalar(room * 2))
  for (const t of near(set, span)) if (t.closestPointToPoint(eye, at).distanceTo(eye) < room) return false
  return true
}

// How much of a picture is taken up by something right in front of the lens: rays through the part of
// the frame the caption leaves free, counted when they stop within `close` metres.
export function crowded(set, camera, close) {
  let near = 0, all = 0
  for (let x = -.85; x <= .85; x += .17) for (let y = -.35; y <= .85; y += .15) {
    const far = new T.Vector3(x, y, .5).unproject(camera).sub(camera.position).normalize()
    if (hit(set, camera.position, camera.position.clone().addScaledVector(far, close)) !== null) near++
    all++
  }
  return near / all
}
