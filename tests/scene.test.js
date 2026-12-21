import {geo} from '../client/geo/tempe.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { student, vehicle } from '../client/three/actors.js'
import { buildCampus, interior, elevation } from '../client/three/campus.js'
import { rotateInput, cameraDistance } from '../client/three/view.js'
import { unit } from '../client/three/geometry.js'
import { buildings, blocked, sites, trees, shaded, fountain } from '../client/core/world.js'
import { views } from '../client/three/tour.js'
export function testScene() {
  const paint = new Proxy({}, { get: () => () => paint })
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  const scene = new T.Scene()
  buildCampus(scene)
  return scene
}
test('3D campus buffers, landmarks, actor rigs and camera clearance', () => {
  const scene = testScene()
  interior(scene)
  for (const id of ['main', 'mu', 'hayden', 'stadium', 'gammage'])
    assert.ok(scene.getObjectByName(sites[id].name), id)
  assert.ok(scene.getObjectByName('Old Main fountain court'))
  assert.ok(scene.getObjectByName('Lake surface'))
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
  assert.ok(cameraDistance({...sites.hayden,zone:""},Math.PI,6)<2)
  assert.ok(rotateInput(0, -1, Math.PI / 2).x < -0.99)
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
