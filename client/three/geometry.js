import * as T from 'three'
import { fine } from './detail.js'
export const unit = 1.6
// Furniture is built in map units. The rig is animated in metres.
export const bench = { centre: 0.295, plank: 0.046 }
export const seatHeight = (bench.centre + bench.plank / 2) * unit
const palette = new Map(),
  boxGeo = new T.BoxGeometry(1, 1, 1),
  ballGeo = new T.SphereGeometry(1, 14, 10)
export const metal = 0x263042,
  white = 0xf7f0d8,
  maroon = 0x931635,
  gold = 0xffb629
export function material(color) {
  if (color?.isMaterial) return color
  if (!palette.has(color)) palette.set(color, new T.MeshStandardMaterial({ color, roughness: 0.78 }))
  return palette.get(color)
}
export function group(parent, x = 0, y = 0, z = 0) {
  const obj = new T.Group()
  obj.position.set(x, y, z)
  parent?.add(obj)
  return obj
}
export function mesh(o, geo, color, x, y, z, w = 1, h = 1, d = 1) {
  const m = new T.Mesh(geo, material(color))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.castShadow = m.receiveShadow = true
  o.add(m)
  return m
}
export const box = (o, x, y, z, w, h, d, col) => mesh(o, boxGeo, col, x, y, z, w, h, d)
export const ball = (o, x, y, z, w, h, d, col) => mesh(o, ballGeo, col, x, y, z, w, h, d)
const cylinders = new Map()
export function cyl(o, x, y, z, top, bottom, h, col, n = 12) {
  const scale = Math.max(top, bottom),
    key = [top / scale, bottom / scale, n].join()
  if (!cylinders.has(key)) cylinders.set(key, new T.CylinderGeometry(top / scale, bottom / scale, 1, n))
  return mesh(o, cylinders.get(key), col, x, y, z, scale, h, scale)
}
export function rod(o, a, b, w, col, end = w, n = 9) {
  const A = new T.Vector3(...a),
    B = new T.Vector3(...b),
    center = A.clone().lerp(B, 0.5)
  const m = cyl(o, ...center.toArray(), end, w, A.distanceTo(B), col, n)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize())
  return m
}
export const painted = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.8,
  side: T.DoubleSide,
})
// Bake rigid pieces into one draw call. Meshes with custom maps stay separate.
export function bake(root, mat = painted, bones = null) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    parts = []
  let n = 0,
    k = 0
  root.traverse((obj) => {
    if (
      !obj.isMesh ||
      obj.material.map ||
      obj.material.transparent ||
      obj.material.isMeshBasicMaterial ||
      obj.material.vertexColors
    )
      return
    const geo = obj.geometry
    parts.push(obj)
    n += geo.attributes.position.count
    k += geo.index?.count || geo.attributes.position.count
  })
  if (!n) return
  const positions = new Float32Array(n * 3),
    normals = new Float32Array(n * 3),
    colors = new Float32Array(n * 3),
    indices = new (n > 65535 ? Uint32Array : Uint16Array)(k)
  const joints = bones && new Uint16Array(n * 4),
    weights = bones && new Float32Array(n * 4)
  const v = new T.Vector3(),
    m = new T.Matrix4(),
    norm = new T.Matrix3()
  let start = 0,
    idx = 0
  for (const part of parts) {
    const { position, normal } = part.geometry.attributes,
      col = part.material.color,
      index = part.geometry.index
    m.multiplyMatrices(inv, part.matrixWorld)
    norm.getNormalMatrix(m)
    let bone = part.parent
    if (bones) while (!bone.isBone) bone = bone.parent
    const id = bones?.indexOf(bone),
      parent = bones?.indexOf(bone.parent)
    const blend = bones && (bone.name.startsWith('elbow') || bone.name.startsWith('knee'))
    const hinge = blend ? bone.matrixWorld.elements[13] : 0
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
        .applyMatrix4(m)
        .toArray(positions, (start + i) * 3)
      if (bones) {
        const off = (start + i) * 4,
          back = blend ? T.MathUtils.clamp((v.y - hinge + 0.076) * 2.7, 0, 0.39) : 0
        joints[off] = id
        weights[off] = 1 - back
        if (back) {
          joints[off + 1] = parent
          weights[off + 1] = back
        }
      }
      v.fromBufferAttribute(normal, i)
        .applyNormalMatrix(norm)
        .toArray(normals, (start + i) * 3)
      col.toArray(colors, (start + i) * 3)
    }
    for (let i = 0; i < (index?.count || position.count); i++)
      indices[idx++] = start + (index ? index.getX(i) : i)
    start += position.count
    part.removeFromParent()
  }
  const g = new T.BufferGeometry()
  for (const [name, arr] of Object.entries({ position: positions, normal: normals, color: colors }))
    g.setAttribute(name, new T.BufferAttribute(arr, 3))
  g.setIndex(new T.BufferAttribute(indices, 1))
  let baked
  if (bones) {
    g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
    g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    baked = new T.SkinnedMesh(g, mat)
    root.add(baked)
    baked.bind(new T.Skeleton(bones))
    baked.castShadow = baked.receiveShadow = true
    // Bound every pose including raised hands. No per-frame vertex readback.
    baked.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.63)
  } else baked = mesh(root, g, mat, 0, 0, 0)
  baked.userData.baked = true
  return baked
}
export function release(group) {
  group.traverse((o) => {
    o.userData.free?.()
    if (o.userData.baked) o.geometry.dispose()
    if (o.isSkinnedMesh) o.skeleton.dispose()
    if (o.userData.temporary) {
      o.geometry.dispose()
      o.material.dispose()
    }
  })
  group.removeFromParent()
}
// `scale` shrinks the canvas while the painting keeps its own units.
export function texture(w, h, paint, scale = 1) {
  const el = document.createElement('canvas')
  el.width = Math.round(w * scale)
  el.height = Math.round(h * scale)
  const ctx = el.getContext('2d')
  if (scale !== 1) ctx.scale(scale, scale)
  paint(ctx, w, h)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
const signs = new Map()
export function sign(o, text, x, y, z, w, h, bg = '#65142b', fg = '#ffdea0') {
  const key = text + bg + fg
  if (!signs.has(key)) {
    const map = texture(512, 128, (c, W, H) => {
      c.fillStyle = bg
      c.fillRect(0, 0, W, H)
      c.fillStyle = fg
      c.font = '900 68px Arial,sans-serif'
      c.textAlign = 'center'
      c.fillText(text, W / 2, 87, 480)
      c.fillRect(14, 8, W - 28, 4)
      c.fillRect(14, H - 12, W - 28, 4)
    }, fine())
    map.userData.final = true
    signs.set(key, new T.MeshBasicMaterial({ map, side: T.DoubleSide }))
  }
  return mesh(o, new T.PlaneGeometry(w, h), signs.get(key), x, y, z)
}
