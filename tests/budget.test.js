// What the campus costs to draw from six fixed places on Medium, without a graphics card: it builds
// the campus the way view.js does and counts what one frame's main pass would draw. The limits sit
// about a tenth over today's figures, so a change that makes the campus dearer shows up here.
// Shadow passes, characters and downloaded pictures are not counted. For those use ?stats in the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { batch } from '../client/three/batch.js'
import { buildCampus } from '../client/three/campus.js'
import { culler } from '../client/three/cull.js'
import { unit } from '../client/three/geometry.js'
import { presets } from '../client/three/grading.js'
import { slim } from '../client/three/slim.js'
import { views } from '../client/three/tour.js'

// Draw calls and triangles for each place, then megabytes for the whole campus.
// Targets still to reach at the spawn point on Medium, shadows included: 400 calls and 1.2 M triangles.
const LIMIT = {
  main: [350, 1_580_000], palm: [375, 1_870_000], hayden: [365, 1_450_000],
  mu: [350, 1_610_000], stadium: [280, 1_360_000], gammage: [280, 2_930_000],
  geometry: 230, pictures: 240,
}
const PLACES = { main: 0, palm: 1, hayden: 2, mu: 4, stadium: 5, gammage: 6 }

function campus() {
  const paint = new Proxy({}, { get: () => () => paint })
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  const scene = new T.Scene(), built = buildCampus(scene)
  batch(built.root)
  slim(built.root)
  return { scene, ...built }
}

// The meshes the renderer would draw: shown, on the camera's layer, and on screen.
function frame(scene, camera) {
  const frustum = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  let calls = 0, triangles = 0
  scene.traverseVisible((o) => {
    if (!o.isMesh || !o.layers.test(camera.layers)) return
    if (o.isInstancedMesh && !o.count) return
    if (o.frustumCulled && !frustum.intersectsObject(o)) return
    const g = o.geometry
    calls += Array.isArray(o.material) ? g.groups.length : 1
    triangles += ((g.index || g.attributes.position).count / 3) * (o.isInstancedMesh ? o.count : 1)
  })
  return [calls, Math.round(triangles)]
}

function memory(scene) {
  const buffers = new Set(), maps = new Set()
  scene.traverse((o) => {
    const g = o.geometry
    if (g) for (const a of [...Object.values(g.attributes), g.index]) if (a) buffers.add(a.data || a)
    if (o.instanceMatrix) buffers.add(o.instanceMatrix)
    for (const m of [o.material].flat()) for (const map of [m?.map, m?.emissiveMap, m?.bumpMap, m?.normalMap, m?.alphaMap]) if (map?.image?.width) maps.add(map)
  })
  const bytes = [...buffers].reduce((n, a) => n + a.array.byteLength, 0)
  const pixels = [...maps].reduce((n, m) => n + m.image.width * m.image.height, 0)
  return { geometry: bytes / 1048576, pictures: (pixels * 4 * 4) / 3 / 1048576 }
}

test('the campus stays within its drawing and memory budget at six places', () => {
  const { scene, root, update } = campus()
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.055, presets.medium.far)
  const cull = culler(root, camera), sun = new T.Vector3(0.3, 0.9, 0.3)
  const over = [], seen = []
  for (const [name, i] of Object.entries(PLACES)) {
    const { eye, target, fov } = views[i]
    camera.position.set(...eye).multiplyScalar(unit)
    const focus = new T.Vector3(...target).multiplyScalar(unit)
    camera.fov = fov
    camera.updateProjectionMatrix()
    camera.lookAt(focus)
    // Several frames, as streets and trees fill in a piece at a time.
    for (let n = 0; n < 12; n++) {
      update(n / 60, 1, focus, 0, presets.medium.terrain, camera.position)
      scene.updateMatrixWorld(true)
      cull(sun, presets.medium.tiny, 1080)
    }
    const [calls, triangles] = frame(scene, camera), [most, mostTriangles] = LIMIT[name]
    seen.push(`${name} ${calls} calls ${triangles} triangles`)
    if (calls > most) over.push(`${name}: ${calls} draw calls, limit ${most}`)
    if (triangles > mostTriangles) over.push(`${name}: ${triangles} triangles, limit ${mostTriangles}`)
  }
  const held = memory(scene)
  for (const [key, value] of Object.entries(held)) {
    seen.push(`${key} ${value.toFixed(0)} MB`)
    if (value > LIMIT[key]) over.push(`${key}: ${value.toFixed(0)} MB, limit ${LIMIT[key]}`)
  }
  assert.deepEqual(over, [], seen.join('\n'))
})
