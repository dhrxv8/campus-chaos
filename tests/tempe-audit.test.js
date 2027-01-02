import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { records } from '../tools/asu-facilities.js'
import { models } from '../tools/kit-models.js'
import { sites } from '../client/core/world.js'
import { facilities } from '../client/geo/facilities.js'
import { blocked, openWalk } from '../client/geo/navigation.js'
import { SPAWN } from '../client/core/config.js'
import { markerRoute } from '../client/geo/walks.js'

// Keep the actual review set fixed so a renamed or relabelled model cannot
// silently disappear from the audit.
const keys = `176 183 184 190 054A 128H 185A 186A 186B BBTS BTPS BYAC BYOH CAM
  ECANX ECB ECC ECD ECE ECF FMMEY HBH HOBBS INTDSA144 MASH MSB MSHAL127 NVS1
  PABLO224 PBS PS1 PSC208 PSHED RSS1 SAF SCOB227 SDSP SLSTDM STADIP STADNL THERM
  TRACK UGB VDSCB VDSGAZ VDSTC WG WGTF WTF X39 ZWO eng`.split(/\s+/)
const roots = new Map()
function sample(key, x, z) {
  const record = records.find(r => r.key === key)
  const model = models.find(m => m.ids.includes(record.id))
  if (!roots.has(model)) {
    const root = new T.Group()
    model.build(root)
    root.updateMatrixWorld(true)
    roots.set(model, root)
  }
  const ray = new T.Raycaster(new T.Vector3(x, 55, z), new T.Vector3(0, -1, 0))
  return ray.intersectObject(roots.get(model), true)[0]?.point.y * 1.6
}
test('the 52 reviewed facilities keep their ASU pins and a clear route from Palm Walk', () => {
  assert.equal(new Set(keys).size, 52)
  for (const key of keys) {
    const site = sites[key]
    assert.deepEqual([site.pinX, site.pinY], facilities[key], key)
    assert.equal(blocked(site), false, key)
    const route = markerRoute(SPAWN, site)
    assert.ok(route.length >= 2, key)
    assert.equal(route.at(-1).x, site.x, key)
    assert.equal(route.at(-1).y, site.y, key)
    assert.ok(route.every((q, i) => !i || openWalk(route[i - 1], q, 0)), key)
  }
})
test('approaches face the courtyard or wing in the exterior model', () => {
  assert.ok(sites.BYAC.y < 829.23 && sites.BYAC.x > 508 && sites.BYAC.x < 521)
  for (const k of ['ECE', 'ECC', 'ECANX']) {
    assert.ok(Math.abs(sites[k].pinY - sites[k].y) < 2, k)
    assert.ok(sites[k].x < sites[k].pinX, k)
  }
  assert.ok(sites.ECE.y > sites.ECF.y + 18)
})
test('Apache has two high arrays, a lower open aisle and a separate stair head', () => {
  for (const z of [1381, 1405]) assert.ok(Math.abs(sample('PS1', 801, z) - 13) < .32)
  assert.ok(Math.abs(sample('PS1', 801, 1388) - 7.58) < .09)
  assert.ok(sample('PS1', 769, 1361) > 16)
})
test('Orchidhouse distinguishes occupied roof, plant screen and the east spur', () => {
  assert.ok(Math.abs(sample('BYOH', 536, 801) - 28.32) < .1)
  assert.ok(Math.abs(sample('BYOH', 526, 797.2) - 32.05) < .2)
  assert.ok(Math.abs(sample('BYOH', 549.1, 812.5) - 12.48) < .15)
})
test('central, residential and athletic roof probes stay at their reviewed levels', () => {
  for (const [key, target] of Object.entries({
    '176': 7.44, BTPS: 6.33, BYAC: 10.28, CAM: 10.64, HBH: 7.02, MSB: 7.74,
    NVS1: 28.59, PSHED: 2.07, SAF: 16.79, SDSP: 8.91, TRACK: 8.31, WG: 4.96,
  })) {
    const h = sample(key, ...facilities[key])
    assert.ok(Math.abs(h - target) < .28, key + ' at ' + h + ' m')
  }
})
