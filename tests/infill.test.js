// Buildings added where the OpenStreetMap snapshot leaves one out: solid, and in nobody's way.
import test from 'node:test'
import assert from 'node:assert/strict'
import { geo } from '../client/geo/tempe.js'
import { infill } from '../client/geo/infill.js'
import { blocked, contains } from '../client/geo/navigation.js'
import { places } from '../client/core/world.js'

const middle = (ring) => ring.reduce((m, [x, y]) => [m[0] + x / ring.length, m[1] + y / ring.length], [0, 0])

test('every added building is in the map once and stops walkers', () => {
  assert.ok(infill.length >= 30)
  for (const [id, rings] of infill) {
    assert.equal(geo.buildings.filter((b) => b[0] === id).length, 1, 'id ' + id)
    const [x, y] = middle(rings[0])
    if (contains(x, y, rings)) assert.ok(blocked({ x, y }), 'walk into ' + id)
  }
})

test('no added building covers another one, a walk, a road or a place to go', () => {
  const others = geo.buildings.filter((b) => b[0] < 900001000 || b[0] > 900002000)
  for (const [id, [ring]] of infill) {
    const [x, y] = middle(ring)
    for (const b of others) assert.ok(!contains(x, y, b[1]), id + ' is inside ' + b[0])
    for (const [type, , , points, bridge] of geo.lines) {
      if (bridge || (type !== 'walk' && type !== 'road')) continue
      for (const [u, v] of points) assert.ok(!contains(u, v, [ring]), id + ' covers a ' + type)
    }
    for (const s of places) assert.ok(!contains(s.x, s.y, [ring]), id + ' covers ' + s.name)
  }
})

test('no added building stands where a newer block already is', () => {
  const others = geo.buildings.filter((b) => b[0] < 900001000 || b[0] > 900002000)
  for (const [id, rings] of infill) {
    const xs = rings[0].map((p) => p[0]), ys = rings[0].map((p) => p[1])
    let mine = 0, shared = 0
    for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x++) for (let y = Math.min(...ys) + 0.5; y < Math.max(...ys); y++) {
      if (!contains(x, y, rings)) continue
      mine++
      if (others.some((b) => contains(x, y, b[1]))) shared++
    }
    assert.ok(shared <= mine * 0.1, `${id} shares ${shared} of ${mine} squares with another building`)
  }
})

test('the cleared parcel and open yards stay walkable beside the surviving roofs', () => {
  for (const [x, y] of [[547, 912], [231, 406], [478, 1037]]) {
    assert.equal(blocked({ x, y }), false, 'open ground at ' + x + ',' + y)
  }
  for (const [x, y] of [[232, 412], [486, 1039]]) {
    assert.equal(blocked({ x, y }), true, 'roof at ' + x + ',' + y)
  }
})

test('the pool courtyard is open in the middle of its block', () => {
  const [, rings] = infill.find((b) => b[0] === 900001021)
  assert.equal(contains(1562, 1145, rings), false)
  assert.equal(contains(1547, 1145, rings), true)
})
