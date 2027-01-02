// Doors on the plain blocks: each one is on a wall of its own building and opens into the open air.
import test from 'node:test'
import assert from 'node:assert/strict'
import { geo } from '../client/geo/tempe.js'
import '../client/geo/additions.js'
import { doors, doorOn } from '../client/geo/doors.js'
import { contains } from '../client/geo/navigation.js'

const byId = new Map(geo.buildings.map((b) => [b[0], b]))

test('every door is on a wall of its building and opens into the open', () => {
  assert.ok(doors.length >= 40)
  const bad = []
  for (const [id, x, y, main, add] of doors) {
    assert.ok((main === 0 || main === 1) && (add === 0 || add === 1), 'row for ' + id)
    const b = byId.get(id)
    assert.ok(b, 'no building ' + id)
    const { at, out, far } = doorOn(x, y, b[1])
    if (far > 0.6) bad.push(`${id} ${x},${y} is ${far.toFixed(1)} from the wall`)
    const u = at[0] + out[0] * 0.5, v = at[1] + out[1] * 0.5
    const into = geo.buildings.find((o) => contains(u, v, o[1]))
    if (into) bad.push(`${id} ${x},${y} opens into ${into[0]}`)
  }
  assert.deepEqual(bad, [])
})
