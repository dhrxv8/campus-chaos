// Every building is drawn in parts: its paint, its windows, each kind of wall. Most parts share a
// material with the building next door, so neighbours are joined into one mesh per block of ground.
// Far fewer draw calls, and each block is still left out when it is off screen. Rendering only.
import * as T from 'three'

// The part names the building builders use. Nothing of these moves or is switched on and off.
const PART = / (paint|win|sign|glass|lobby|lit|wall \w+|skin .+)$/
// Campus units along a side of a block. Parts that cast shadows are the heavy ones, and the near
// shadow should not draw a whole district of them; glass and signs are a few triangles each.
export const cell = (o) => (o.castShadow ? 96 : 192)

// A mesh that stands where the campus stands, so its points need no moving.
const still = (o, root) => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && PART.test(o.name) && !o.children.length &&
  !Array.isArray(o.material) && o.visible && o.matrixWorld.equals(root.matrixWorld) && !o.geometry.morphAttributes.position &&
  o.geometry.index && o.geometry.drawRange.count === Infinity && !Object.values(o.geometry.attributes).some((a) => a.isInterleavedBufferAttribute)

function join(list) {
  const g = new T.BufferGeometry(), first = list[0].geometry
  let points = 0, corners = 0
  for (const o of list) { points += o.geometry.attributes.position.count; corners += o.geometry.index.count }
  for (const [name, a] of Object.entries(first.attributes)) {
    const all = new a.array.constructor(points * a.itemSize)
    let at = 0
    for (const o of list) { const from = o.geometry.attributes[name].array; all.set(from, at); at += from.length }
    g.setAttribute(name, new T.BufferAttribute(all, a.itemSize, a.normalized))
  }
  const index = new (points > 65535 ? Uint32Array : Uint16Array)(corners)
  let at = 0, base = 0
  for (const o of list) {
    const from = o.geometry.index.array
    for (let i = 0; i < from.length; i++) index[at++] = from[i] + base
    base += o.geometry.attributes.position.count
  }
  g.setIndex(new T.BufferAttribute(index, 1))
  return g
}

export function batch(root) {
  root.updateMatrixWorld(true)
  const blocks = new Map()
  root.traverse((o) => {
    if (!still(o, root)) return
    const g = o.geometry
    if (!g.boundingSphere) g.computeBoundingSphere()
    const { x, z } = g.boundingSphere.center
    const side = cell(o), key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, Math.floor(x / side), Math.floor(z / side),
      Object.entries(g.attributes).map(([name, a]) => name + a.itemSize + a.array.constructor.name).sort()].join()
    if (!blocks.has(key)) blocks.set(key, [])
    blocks.get(key).push(o)
  })
  let joined = 0
  for (const list of blocks.values()) {
    if (list.length < 2) continue
    const [first] = list, o = new T.Mesh(join(list), first.material)
    o.name = 'Block ' + PART.exec(first.name)[1]
    o.castShadow = first.castShadow; o.receiveShadow = first.receiveShadow; o.renderOrder = first.renderOrder
    o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere()
    for (const old of list) { old.removeFromParent(); old.geometry.dispose() }
    root.add(o)
    joined += list.length
  }
  return joined
}
