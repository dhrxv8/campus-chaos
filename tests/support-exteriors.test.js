import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { models } from '../tools/kit-models.js'
import { blocked, openWalk } from '../client/geo/navigation.js'
import { sites } from '../client/core/world.js'

// Each probe falls on a surveyed roof section, or on the estimated cooling bank at 190.
const probes = [
  ['183', 900000045, 1707.9, 709.25, 4.8, 5.3],
  ['184', 900000044, 1617.75, 692.74, 4.9, 5.3],
  ['190', 900000060, 539, 1132.63, 14.1, 14.6],
  ['054A', 30407161, 1071, 989, 7.4, 7.7],
  ['128H', 900000048, 1276, 606.5, 2.55, 2.7],
  ['186A', 958942920, 1415.66, 1666, 9.2, 9.6],
  ['186B', 958942921, 1385, 1682, 9.1, 9.5],
  ['BBTS', 30421132, 1377, 696, 2.95, 3.15],
  ['FMMEY', 30421300, 1451, 607, 4.75, 4.95],
  ['HOBBS', 1249661962, 1277, 598.2, 4.65, 5],
  ['RSS1', 1078715156, 1112, 972, 9.35, 9.6],
  ['STADIP', 900000049, 855, 516.4, 5.55, 5.75],
  ['THERM', 900000052, 909.5, 1258, 4.45, 4.65],
  ['VDSTC', 900000051, 1085.5, 1685.6, 3.95, 4.15],
  ['X39', 900000050, 1139.4, 1683.6, 4.65, 4.85],
  ['ZWO', 942159627, 1392, 1656, 6.35, 6.6],
]

function roof(root, x, z) {
  const ray = new T.Raycaster(new T.Vector3(x, 30, z), new T.Vector3(0, -1, 0))
  const hit = ray.intersectObject(root, true)[0]
  return hit ? hit.point.y * 1.6 : -Infinity
}

const roots = new Map()
function exterior(id) {
  const model = models.find((candidate) => candidate.ids.includes(id))
  assert.ok(model, `building model for ${id}`)
  if (!roots.has(model)) {
    const root = new T.Group()
    model.build(root)
    root.updateMatrixWorld(true)
    assert.ok(root.children.length, model.name)
    root.traverse((part) => {
      if (!part.isMesh) return
      for (const attribute of Object.values(part.geometry.attributes)) {
        assert.ok(attribute.array.every(Number.isFinite), part.name)
        assert.equal(attribute.count, part.geometry.attributes.position.count, part.name)
      }
    })
    roots.set(model, root)
  }
  return roots.get(model)
}

for (const [code, id, x, z, low, high] of probes) {
  test(`${code} has a finite roof at the survey probe and an open approach`, () => {
    const h = roof(exterior(id), x, z)
    assert.ok(h >= low && h <= high, `${code} roof is ${h} m above datum`)
    assert.ok(blocked({ x, y: z }), `${code} roof probe must be inside its collision footprint`)
    assert.ok(!blocked(sites[code]), `${code} approach must be outside collision`)
  })
}

test('band storage yard has no roof and its east gate remains traversable', () => {
  const root = exterior(30421132)
  assert.ok(roof(root, 1385.7, 696) < 0.5)
  assert.ok(roof(root, 1388.08, 697) > 2.5)
  assert.ok(blocked({x: 1388.08, y: 697}))
  assert.ok(openWalk({ x: 1384.6, y: 698.75 }, sites.BBTS, 0.12))
})

test('the recreation storage apron has a separate utility block beyond the approach', () => {
  const x = 1620.34, z = 699.3
  assert.ok(Math.abs(roof(exterior(900000044), x, z) - 3.47) < 0.1)
  assert.ok(blocked({x, y: z}))
  assert.ok(!blocked(sites['184']))
})

test('the shortened and rotated sheds leave old footprint corners clear', () => {
  for (const [id, x, z] of [[900000048, 1281.4, 606.8], [900000050, 1137.26, 1684.9]]) {
    assert.ok(roof(exterior(id), x, z) < 2)
    assert.ok(!blocked({x, y: z}))
  }
})
