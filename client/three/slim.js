// Keep one copy of the campus, not two. Once the graphics card holds a mesh or a finished picture,
// the page drops its own. After a lost graphics context the page is reloaded to build them again.
import * as T from 'three'

function drop() {
  this.bytes = this.array.byteLength
  this.array = null
}
// A batched mesh asks its index how wide each number is on every frame, so it keeps an empty one.
function hollow() {
  this.bytes = this.array.byteLength
  this.array = new this.array.constructor(0)
}

// Four bytes a vertex where twelve were used: a direction or a colour needs no more.
function pack(g, name, Kind, most) {
  const a = g.attributes[name]
  if (!a || a.isInterleavedBufferAttribute || a.itemSize !== 3 || !(a.array instanceof Float32Array)) return
  const from = a.array
  // A colour brighter than white would be cut off.
  if (name === 'color') for (let i = 0; i < from.length; i++) if (!(from[i] >= 0 && from[i] <= 1.001)) return
  // Directions and checked colours are already within -1 to 1. Rounding by hand: this runs millions of times.
  const to = new Kind(a.count * 4)
  for (let i = 0, j = 0; i < from.length; i += 3, j += 4) {
    const x = from[i] * most, y = from[i + 1] * most, z = from[i + 2] * most
    to[j] = x < 0 ? x - 0.5 : x + 0.5
    to[j + 1] = y < 0 ? y - 0.5 : y + 0.5
    to[j + 2] = z < 0 ? z - 0.5 : z + 0.5
  }
  g.setAttribute(name, new T.InterleavedBufferAttribute(new T.InterleavedBuffer(to, 4), 3, 0, true))
}

// Only merged meshes that belong to one object. Box and cylinder shapes, instanced templates and
// anything marked `keep` are read again later, when a scooter or a student is built.
export function slim(root) {
  root.traverse((o) => {
    for (const m of [o.material].flat()) for (const map of [m?.map, m?.emissiveMap]) if (map?.userData.final && !map.userData.size) settle(map)
  })
  const uses = new Map()
  root.traverse((o) => { if (o.geometry) uses.set(o.geometry, (uses.get(o.geometry) || 0) + 1) })
  root.traverse((o) => {
    const g = o.geometry
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || g.type !== 'BufferGeometry') return
    if (g.userData.keep || g.userData.slim || uses.get(g) > 1) return
    g.userData.slim = true
    // Culling needs the bounds after the points are gone.
    if (!g.boundingBox) g.computeBoundingBox()
    if (!g.boundingSphere) g.computeBoundingSphere()
    pack(g, 'normal', Int8Array, 127)
    pack(g, 'color', Uint8Array, 255)
    for (const a of [...Object.values(g.attributes), g.index]) {
      const data = a?.data || a
      if (data && data.usage === T.StaticDrawUsage) data.onUpload(o.isBatchedMesh && a === g.index ? hollow : drop)
    }
  })
}

// A picture that will never be painted again: free its canvas once the card has it.
export function settle(map) {
  const image = map.image
  if (!image?.getContext) return map
  map.userData.size = [image.width, image.height]
  map.onUpdate = () => {
    map.onUpdate = null
    image.width = image.height = 1
  }
  return map
}
