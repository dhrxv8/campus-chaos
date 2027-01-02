import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { models } from '../tools/kit-models.js'
import { outdoorRooms, roomPosts, vistaPiers } from '../client/geo/facility-plans.js'
import { blocked, inShade, openWalk } from '../client/geo/navigation.js'
import { sites } from '../client/core/world.js'

function exterior(name) {
  const model = models.find((entry) => entry.name === name)
  assert.ok(model, name)
  const root = new T.Group()
  model.build(root)
  root.updateMatrixWorld(true)
  let meshes = 0
  root.traverse((part) => {
    if (!part.isMesh) return
    meshes++
    for (const attribute of Object.values(part.geometry.attributes)) {
      assert.ok(attribute.array.every(Number.isFinite), name)
      assert.equal(attribute.count, part.geometry.attributes.position.count, name)
    }
  })
  assert.ok(meshes > 0, name)
  return root
}

function height(root, x, z) {
  const ray = new T.Raycaster(new T.Vector3(x, 30, z), new T.Vector3(0, -1, 0))
  return (ray.intersectObject(root, true)[0]?.point.y ?? -Infinity) * 1.6
}

function nearHeight(root, label, x, z, expected) {
  const actual = height(root, x, z)
  assert.ok(Math.abs(actual - expected) < 0.12, `${label} roof at ${x}, ${z} was ${actual} m`)
}

test('Engineering Center A–F follows the lowered roofs, roof steps and open Palm Walk covers', () => {
  const root = exterior('Engineering Center A to F')
  for (const [label, x, z, expected] of [
    ['A main', 912, 1176, 12.27],
    ['A east strip', 928, 1165, 8.61],
    ['A Palm Walk cover', 884, 1176, 5.2],
    ['B main', 891, 1152, 6.34],
    ['C west roof', 891, 1142, 5.85],
    ['C raised roof', 920, 1142, 6.91],
    ['C Palm Walk cover', 884.8, 1141.3, 4.42],
    ['D main', 897, 1127, 6.24],
    ['E main', 911, 1112, 5.77],
    ['E Palm Walk cover', 885.4, 1115.6, 4.42],
    ['F west roof', 887.1, 1105.3, 6.1],
    ['F raised roof', 921.02, 1104.89, 7.8],
    ['F south margin', 920.59, 1108.68, 6.1],
    ['F raised east return', 927.8, 1107.2, 7.8],
    ['F east roof', 927.8, 1105.2, 6.1],
    ['F east equipment', 927.8, 1103.2, 8.2],
  ]) nearHeight(root, label, x, z, expected)
})

test('the Engineering C and E approaches are on Palm Walk beside their own wings', () => {
  for (const key of ['ECC', 'ECE']) {
    const site = sites[key]
    assert.ok(site.x < 886 && Math.abs(site.y - site.pinY) < 1, key)
    assert.ok(!blocked(site), key)
    assert.ok(openWalk({ x: 877.4, y: site.y }, site, 0.32), key)
  }
  assert.ok(!blocked(sites.ECF))
})

test('central site markers remain outside collision', () => {
  for (const key of [
    'eng', 'ECB', 'ECC', 'ECD', 'ECE', 'ECF',
    'INTDSA144', 'MSHAL127', 'SCOB227', 'PSC208', 'VDSCB', 'VDSGAZ',
  ]) {
    assert.ok(sites[key], key)
    assert.ok(!blocked(sites[key]), key)
  }
})

test('all fourteen outdoor classroom bays have shade and a walkable aisle', () => {
  const root = exterior('Outdoor classrooms')
  assert.deepEqual(outdoorRooms.map(({ centres }) => centres.length), [3, 4, 3, 4])
  for (const { name, h, centres } of outdoorRooms) {
    for (const [x, z] of centres) {
      nearHeight(root, name, x, z, h)
      assert.ok(inShade({ x, y: z }), name)
      assert.ok(openWalk({ x: x - 1.3, y: z - 0.45 }, { x: x + 1.3, y: z - 0.45 }, 0.19), name)
    }
  }
  for (const z of [994.59, 999.55]) assert.equal(height(root, 885.95, z), -Infinity)
  for (const [x, z] of roomPosts) assert.ok(blocked({ x, y: z }))
})

test('the Vista del Sol cabana is enclosed and the pavilion stays open between supports', () => {
  const root = exterior('Vista del Sol pool pavilion and cabana')
  nearHeight(root, 'cabana', 1052, 1572, 5.74)
  nearHeight(root, 'pavilion', 1053.35, 1547.35, 5.78)
  assert.ok(blocked({ x: 1052, y: 1572 }))
  assert.ok(openWalk({ x: 1049.4, y: 1547.35 }, { x: 1057.2, y: 1547.35 }, 0.32))
  const underRoof = new T.Raycaster(new T.Vector3(1049.4, 2, 1547.35), new T.Vector3(1, 0, 0), 0, 7.8)
  assert.deepEqual(underRoof.intersectObject(root, true), [])
  for (const [x, z] of vistaPiers) assert.ok(blocked({ x, y: z }))
})
