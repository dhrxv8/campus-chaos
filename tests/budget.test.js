// What the campus costs to draw at spawn and six landmarks on Medium, without a graphics card: it builds
// the campus the way view.js does and counts what one frame's main pass would draw. The limits sit
// about a tenth over today's figures, so a change that makes the campus dearer shows up here.
// Shadow passes, characters and downloaded pictures are not counted. For those use ?stats in the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { batch } from '../client/three/batch.js'
import { buildCampus } from '../client/three/campus.js'
import { culler } from '../client/three/cull.js'
import { later } from '../client/three/later.js'
import { unit } from '../client/three/geometry.js'
import { presets } from '../client/three/grading.js'
import { slim } from '../client/three/slim.js'
import { LAWN } from '../client/core/config.js'
import { elevation } from '../client/geo/navigation.js'
import { createBoom } from '../client/three/boom.js'
import { views } from '../client/three/tour.js'

// Draw calls and triangles for each place, then megabytes for the whole campus.
// Targets still to reach at the spawn point on Medium, shadows included: 400 calls and 1.2 M triangles.
const LIMIT = {
  spawn: [230, 940_000],
  main: [240, 1_130_000], palm: [230, 1_170_000], hayden: [240, 960_000],
  mu: [230, 1_000_000], stadium: [240, 960_000], gammage: [150, 980_000],
  geometry: 230, pictures: 240,
}
// The free-roam camera faces Old Main. Use its actual arm, elevation and shoulder offset.
function lawnView() {
  const focus = new T.Vector3(LAWN.x, elevation(LAWN.x, LAWN.y), LAWN.y).multiplyScalar(unit)
  const boom = createBoom(), pitch = 0.125
  const arm = boom.place({ focus, yaw: Math.PI, dt: 1, eye: 1.18, shoulder: 0.347, pitch, wanted: 4.42 * Math.cos(pitch) })
  const xyz = p => [p.x / unit, p.y / unit, p.z / unit]
  return { eye: xyz(arm), target: xyz(arm.pivot), fov: 56 }
}
const PLACES = { spawn: -1, main: 0, palm: 1, hayden: 2, mu: 4, stadium: 5, gammage: 6 }

function campus(reach) {
  const paint = new Proxy({}, { get: () => () => paint })
  globalThis.location = { search: '?quality=medium' }
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  const scene = new T.Scene(), built = buildCampus(scene, reach)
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
    // A batched mesh leaves out its own parts, one multi-draw call for those that are left.
    if (o.isBatchedMesh) {
      let shown = 0
      const ball = new T.Sphere()
      for (let i = 0; i < o.instanceCount; i++) {
        const id = o.getGeometryIdAt(i)
        if (o.getVisibleAt(i) && frustum.intersectsSphere(o.getBoundingSphereAt(id, ball).applyMatrix4(o.matrixWorld))) shown += o.getGeometryRangeAt(id).count
      }
      if (shown) { calls++; triangles += shown / 3 }
      return
    }
    calls += Array.isArray(o.material) ? g.groups.length : 1
    triangles += (Math.min(g.drawRange.count, (g.index || g.attributes.position).count) / 3) * (o.isInstancedMesh ? o.count : 1)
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

test('the campus stays within its drawing and memory budget at spawn and six landmarks', () => {
  const { scene, root, update } = campus()
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.055, presets.medium.far)
  const cull = culler(root, camera), sun = new T.Vector3(0.3, 0.9, 0.3)
  const over = [], seen = []
  for (const [name, i] of Object.entries(PLACES)) {
    const { eye, target, fov } = i === -1 ? lawnView() : views[i]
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
  if (process.env.BUDGET) console.log(seen.join('\n'))
  assert.deepEqual(over, [], seen.join('\n'))
})

test('a palm switches detail once per crossing and keeps its original transform', () => {
  const root = new T.Group(), camera = new T.PerspectiveCamera(56, 16 / 9, 0.05, 460)
  const near = new T.InstancedMesh(new T.CylinderGeometry(), new T.MeshStandardMaterial(), 2)
  near.frustumCulled = false
  near.userData.distant = new T.CylinderGeometry(1, 1, 1, 5)
  near.setMatrixAt(0, new T.Matrix4().makeTranslation(0, 0, -8))
  near.setMatrixAt(1, new T.Matrix4().makeTranslation(0, 0, -175))
  root.add(near)
  const cull = culler(root, camera), sun = new T.Vector3(0, 1, 0)
  const far = root.children.find(o => o.geometry === near.userData.distant)
  for (const [z, nearZ, farZ] of [[0, [-8], [-175]], [130, [], [-8, -175]], [0, [-8], [-175]], [-120, [-175], []]]) {
    camera.position.z = z
    cull(sun, 2.5, 1080)
    for (const [mesh, expected] of [[near, nearZ], [far, farZ]]) {
      assert.deepEqual(Array.from({length: mesh.count}, (_, i) => mesh.instanceMatrix.array[16 * i + 14]), expected)
    }
  }
})

test('neighbouring walls inherit the campus scale before distant trim is selected', () => {
  const root = new T.Group(), material = new T.MeshStandardMaterial()
  root.scale.setScalar(unit)
  // Two small walls share paint. Only their joined block passes the size threshold.
  for (const name of ['East', 'West']) {
    const g = new T.BufferGeometry(), points = [], indices = []
    for (let i = 0; i < 320; i++) {
      points.push(0, 0, 0, 1, 0, 0, 0, i % 2 ? 0.04 : 1, 0)
      indices.push(i * 3, i * 3 + 1, i * 3 + 2)
    }
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.setIndex(indices)
    const wall = new T.Mesh(g, material)
    wall.name = name + ' paint'
    root.add(wall)
  }
  assert.equal(batch(root), 2)
  const camera = new T.PerspectiveCamera(56, 16 / 9, 0.05, 460)
  const cull = culler(root, camera), sun = new T.Vector3(0, 1, 0)
  for (const [z, triangles] of [[330, 320], [5, 640], [330, 320]]) {
    camera.position.z = z
    cull(sun, 2.5, 1080)
    assert.deepEqual(frame(root, camera), [1, triangles])
  }
})

test('a wall drops subpixel trim, restores it up close and keeps every triangle', () => {
  const root = new T.Group(), camera = new T.PerspectiveCamera(56, 16 / 9, 0.05, 460)
  const g = new T.BufferGeometry(), vertices = [], indices = []
  for (let i = 0; i < 640; i++) {
    const y = i % 2 ? 0.04 : 1
    vertices.push(0,0,0, 1,0,0, 0,y,0)
    indices.push(i*3, i*3+1, i*3+2)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  const o = new T.Mesh(g, new T.MeshStandardMaterial())
  o.name = 'Hall paint'
  o.castShadow = true
  root.add(o)
  batch(root)
  slim(root)
  const [walls] = root.children
  assert.ok(walls.isBatchedMesh)
  const cull = culler(root, camera), sun = new T.Vector3(0, 1, 0)
  camera.position.z = 300
  cull(sun, 2.5, 1080)
  assert.deepEqual(frame(root, camera), [1, 320])
  camera.position.z = 5
  cull(sun, 2.5, 1080)
  assert.deepEqual(frame(root, camera), [1, 640])
  // Broad faces first, trim after them, each triangle once.
  const index = [...walls.geometry.index.array]
  assert.ok(index.slice(0, 960).every(i => Math.floor(i / 3) % 2 === 0))
  assert.deepEqual([...index].sort((a,b) => a-b), indices)
  // What a shadow pass submits: a coarse one goes without the trim, a fine one has it all.
  const renderer = { getRenderTarget: () => ({ width: 768 }) }
  const drawn = () => walls._multiDrawCounts.slice(0, walls._multiDrawCount).reduce((sum, n) => sum + n, 0) / 3
  for (const [halfWidth, triangles] of [[82, 320], [13, 640]]) {
    const light = new T.OrthographicCamera(-halfWidth, halfWidth, halfWidth, -halfWidth)
    light.position.z = 5
    light.updateMatrixWorld()
    walls.onBeforeShadow(renderer, walls, camera, light, walls.geometry)
    assert.equal(drawn(), triangles)
    assert.deepEqual(frame(root, camera), [1, 640])
  }
  camera.position.z = -300
  cull(sun, 2.5, 1080)
  assert.deepEqual(frame(root, camera), [0, 0])
  camera.lookAt(0,0,0)
  cull(sun, 2.5, 1080)
  assert.deepEqual(frame(root, camera), [1, 320])
})

test('buildings out of sight of the start are made afterwards, and none is lost or shared', () => {
  const names = (root) => root.children.filter((o) => o.isGroup && o.name).map((o) => o.name).sort()
  const whole = campus(), { root, rest } = campus(presets.medium.far / unit + 40)
  assert.ok(rest.length > 40, `only ${rest.length} buildings wait`)
  const late = new T.Group(), cull = culler(root, new T.PerspectiveCamera())
  later(root, rest, cull).now()
  assert.equal(rest.length, 0)
  const added = root.children.at(-1)
  assert.deepEqual([...names(root), ...names(added)].filter((n) => n).sort(), names(whole.root))
  // A shape used on both sides would have lost its points by the time the later half wanted them.
  const early = new Set()
  for (const child of root.children) if (child !== added) child.traverse((o) => { if (o.geometry) early.add(o.geometry) })
  added.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && o.geometry.type === 'BufferGeometry') assert.ok(!early.has(o.geometry), o.name) })
})
