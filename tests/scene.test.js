import {geo} from '../client/geo/tempe.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { student, vehicle } from '../client/three/actors.js'
import { buildCampus, elevation } from '../client/three/campus.js'
import { obscuresPlayer } from '../client/three/district.js'
import { rotateInput, cameraDistance } from '../client/three/view.js'
import { unit } from '../client/three/geometry.js'
import { Campus } from '../client/three/places/campus/kit.js'
import { buildings, blocked, sites, trees, shaded, fountain } from '../client/core/world.js'
import { views } from '../client/three/tour.js'
function mockCanvas() {
  const paint = new Proxy({}, { get: () => () => paint })
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
}
export function testScene() {
  mockCanvas()
  const scene = new T.Scene()
  buildCampus(scene)
  return scene
}
test('3D campus buffers, landmarks, actor rigs and camera clearance', () => {
  const scene = testScene()
  for (const id of ['main', 'mu', 'hayden', 'stadium', 'gammage'])
    assert.ok(scene.getObjectByName(sites[id].name), id)
  assert.ok(scene.getObjectByName('Old Main fountain'))
  for (const name of ['Old Main wall rock', 'Old Main wall shingle', 'Old Main wall lattice', 'Hayden Library west court wall stone']) {
    const material = scene.getObjectByName(name)?.material
    assert.ok(material?.map && material.vertexColors, name + ' is missing its texture or tint on first load')
  }
  assert.ok(scene.getObjectByName('Lake surface'))
  // Cast onto the rendered surfaces, independently of the simulation's height lookup.
  // A player follows a continuous slope, within half a riser of the visible treads.
  scene.updateMatrixWorld(true)
  const cast = (name, x, z, start) => {
    const mesh = scene.getObjectByName(name + ' paint')
    const ray = new T.Raycaster(new T.Vector3(x * unit, start, z * unit), new T.Vector3(0, -1, 0))
    return ray.intersectObject(mesh, false)[0]
  }
  const surface = (name, x, z, start) => {
    const hit = cast(name, x, z, start)
    assert.ok(hit, 'no surface at ' + [x, z])
    return hit.point.y
  }
  for (const [name, points] of [
    ['Nelson Fine Arts Center', [[525, 1172], [531, 1172], [537.5, 1175], [535.7, 1175.4]]],
    ['Student Services', [[689, 1299.5], [692.9, 1299.5]]],
    ['Life Sciences', [[816, 1067], [811.9, 1095]]],
  ]) for (const [x, z] of points) {
    const y = elevation(x, z) * geo.unit
    assert.ok(Math.abs(surface(name, x, z, y + 0.5) - y) < 0.11, 'tread at ' + [x, z])
  }
  for (const [x, z, from, height] of [[811.9, 1095, 20, 16.78], [811.9, 1095, 10, 5.83], [815, 1114, 58, 49.52]]) {
    assert.ok(Math.abs(surface('Life Sciences', x, z, from) - height) < 0.12, 'surveyed surface at ' + [x, z])
  }
  // Check actual roofs rather than their map labels. Heights are metres over the campus datum.
  for (const [name, x, z, height] of [
    ['Tempe District Utility Plant', 540.65, 1131.1, 14.34], ['Mill Avenue residence hall', 545, 1114, 26.7],
    ['Durham Hall', 770, 1018, 25.05], ['Biodesign C', 1158, 1080, 26.4], ['Vista del Sol', 1079, 1556, 12.49],
    ['Farrington Softball Stadium', 1401, 695, 12.93], ['Skyspace Ramada', 1196.18, 1123, 8.31],
    ['Outdoor classrooms', 728.7, 1252.75, 4.33], ['Outdoor classrooms', 1081.8, 1353.95, 5.24],
    ['Outdoor classrooms', 1021.95, 1180.05, 5.72], ['Outdoor classrooms', 885.95, 997.05, 5.27],
  ]) {
    const y = surface(name, x, z, 60)
    assert.ok(Math.abs(y - height) < 0.21, name + ' at ' + [x, z] + ' was ' + y + ' m')
  }
  assert.equal(cast('Skyspace Ramada', 1196.18, 1125.55, 30), undefined, 'open sightline to the sky')
  const deck = 'Packard Stadium and batting tunnels'
  assert.ok(surface(deck, 1153.5, 559, 15) > surface(deck, 1156.7, 555.8, 15), 'corner seating rises toward the press box')
  // Check the raised laboratory and curved training roofs across all rendered materials.
  for (const [name, samples] of [
    ['Engineering Center A to F', [[887.1, 1105.3, 6.1], [921.02, 1104.89, 7.8], [920.59, 1108.68, 6.1]]],
    ['Gymnastics, wrestling and service sheds', [[1401.2, 631.2, 5.73], [1424.2, 648.81, 8.9],
      [1384.37, 779.5, 9.43], [1384.37, 785.5, 8.67], [1384.37, 789.5, 7.21]]],
  ]) {
    const group = scene.getObjectByName(name)
    assert.ok(group, name)
    for (const [x, z, expected] of samples) {
      const ray = new T.Raycaster(new T.Vector3(x * unit, 30, z * unit), new T.Vector3(0, -1, 0))
      const y = ray.intersectObject(group)[0]?.point.y
      assert.ok(Math.abs(y - expected) < 0.22, name + ' at ' + [x, z] + ' was ' + y + ' m')
    }
  }
  let tris = 0
  scene.traverse((o) => {
    if (!o.isMesh) return
    o.geometry.computeBoundingSphere()
    assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
    tris +=
      ((o.geometry.index?.count || o.geometry.attributes.position.count) / 3) *
      (o.isInstancedMesh ? o.count : 1)
  })
  console.log('Campus triangles', tris)
  assert.ok(tris > 10000)
  for (let i = 0; i < 6; i++) {
    const actor = student({ look: i })
    actor.userData.animate(1, 4, 0, i)
    assert.ok(new T.Box3().setFromObject(actor).max.y > 1.7)
    if (i) assert.ok(new T.Box3().setFromObject(vehicle(i)).max.z > 0.3)
  }
  for (const s of buildings) assert.ok(!blocked(s), s.name)
  assert.ok(elevation(sites.hill.x, sites.hill.y) > 2)
  assert.ok(cameraDistance({...sites.hayden,zone:""},Math.PI,6)<4.7)
  assert.ok(rotateInput(0, -1, Math.PI / 2).x < -0.99)
})
test('wall panels share corners without changing triangle order, UVs or roof faces', () => {
  mockCanvas()
  const root = new T.Group(), wall = new Campus('Test', {})
  const a = [0, 0, 0], b = [3, 0, 0], c = [2, 2, 0], d = [0, 1, 0]
  wall.quad('wall brick', a, b, c, d, 0xffffff, [0, 0, 3, 0, 2, 2, 0, 1])
  wall.tri('wall brick', a, c, d, 0xffffff, [[0, 0], [1, 1], [0, 1]])
  wall.cap([[[0, 0], [2, 0], [2, 2], [0, 2]]], 2, 0xffffff)
  assert.equal(wall.build(root).tris, 5)
  const g = root.getObjectByName('Test wall brick').geometry
  assert.equal(g.attributes.position.count, 7)
  assert.deepEqual(Array.from(g.index.array), [0, 1, 2, 0, 2, 3, 4, 5, 6])
  assert.deepEqual(Array.from(g.attributes.uv.array), [0, 0, 3, 0, 2, 2, 0, 1, 0, 0, 1, 1, 0, 1])
  const roof = root.getObjectByName('Test paint')
  roof.updateMatrixWorld()
  const ray = new T.Raycaster(new T.Vector3(1, 4, 0.5), new T.Vector3(0, -1, 0))
  assert.equal(ray.intersectObject(roof)[0].point.y, 2)
})
test('campus cameras, walks, rail corridor and stairs stay clear', () => {
  assert.equal(new Set(views.map((v) => v.name)).size, 10)
  for (const v of views) {
    assert.ok([...v.eye, ...v.target, v.hour, v.fov].every(Number.isFinite), v.name)
    const [x, y, z] = v.eye
    if (v.zone) {
      assert.ok(sites[v.zone] && Math.abs(x) < 7.7 && Math.abs(z) < 5.2)
      continue
    }
    assert.equal(blocked({ x, y: z }), false, v.name)
    assert.ok(y > elevation(x, z) + 0.3, v.name)
    if (y < elevation(x,z)+6.55) assert.ok(!trees.some((t) => Math.hypot(t.x - x, t.y - z) < 0.55), v.name)
  }
  assert.ok(geo.rail.length>100)
  assert.ok(shaded(trees[0]))
  assert.ok(blocked({x:fountain.x,y:fountain.z}))
  for(const id of ['main','hayden','mu','hall']){
   const {cx:x,cy:y}=sites[id]
   assert.ok(blocked({x,y}),id)
  }
  assert.ok(!blocked(sites.gammage))
})
test('render loop builds character selection, chase, cabin, voice and marker layers', async () => {
  const { view } = await import('../client/three/view.js')
  const { Game } = await import('../client/core/game.js')
  testScene()
  Object.assign(globalThis, { innerWidth: 1366, innerHeight: 768, devicePixelRatio: 1 })
  const canvas = {
    width: 0,
    height: 0,
    getContext: () =>
      new Proxy({}, { get: (_, key) => (key === 'measureText' ? () => ({ width: 38 }) : () => {}) }),
    addEventListener() {},
  }
  const seen = []
  const renderer = {
    shadowMap: {},
    setSize() {},
    setPixelRatio() {},
    render(scene, camera) {
      scene.updateMatrixWorld()
      seen.push({
        library: scene.getObjectByName('Hayden reading room')?.visible || false,
        outdoors: scene.getObjectByName('Lake surface').parent.visible,
      })
      assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
    },
  }
  const control = view(canvas, canvas, () => renderer),
    keys = new Set()
  for (let i = 0; i < 6; i++) control.draw(null, i, i, keys)
  const game = new Game(() => {}),
    me = game.add('1', {}),
    q = game.add('2', {})
  game.action(me, { t: 'start', i: 0 })
  game.tick(0.05)
  const frame = (t) =>
    control.draw(
      { ...game.snapshot(me), radius: 12, bubbles: new Map([['2', { text: 'hello', end: 99 }]]) },
      t,
      0,
      keys,
    )
  frame(8)
  q.speaking = true
  frame(9)
  for (let m = 1; m < 6; m++) {
    me.vehicle = m
    frame(10 + m)
  }
  me.vehicle = 0
  me.zone = 'party:unit'
  control.burst()
  frame(16)
  assert.equal(seen.length, 14)
  me.zone = 'hayden'
  Object.assign(me, { x: sites.hayden.x, y: sites.hayden.y })
  frame(17)
  assert.deepEqual(seen.at(-1), { library: true, outdoors: false })
  const preview = view(canvas, canvas, () => renderer)
  for (const [i, shot] of views.entries()) {
    preview.shot(shot)
    preview.draw(null, 18 + i, 0, keys)
    assert.deepEqual(seen.at(-1), { library: shot.zone === 'hayden', outdoors: !shot.zone })
  }
  preview.shot(null)
  preview.draw(null, 32, 1, keys)
  assert.deepEqual(seen.at(-1), { library: false, outdoors: true })
})

test('an entrance sign clears the shoulder camera only while it can obstruct the player', () => {
  const eye = {x: 10.32, y: 2, z: 14}, focus = {x: 10, y: .2, z: 10}
  assert.ok(obscuresPlayer({x: 10.8, y: .2, z: 12}, eye, focus))
  for (const point of [{x: 10, y: 0, z: 16}, {x: 10, y: 0, z: 8}, {x: 12, y: 0, z: 11}, {x: 10, y: -4, z: 11}]) {
    assert.equal(obscuresPlayer(point, eye, focus), false)
  }
})
