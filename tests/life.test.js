// Club tables stop walkers without blocking a walk or a door, and the boats are on the water.
import test from 'node:test'
import assert from 'node:assert/strict'
import { booths, adrift, dragon, rental } from '../client/geo/life.js'
import { blocked, contains, openWalk } from '../client/geo/navigation.js'
import { places } from '../client/core/world.js'
import { geo } from '../client/geo/tempe.js'

const lake = geo.land.find(([k, , n]) => k === 'water' && n === 'Tempe Town Lake')[1]
const off = (x, y, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, y - az - t * dz) }

test('a club table stops a walker', () => {
  for (const [x, z, nx, nz, name] of booths) {
    assert.ok(blocked({ x: x + nx * 0.5, y: z + nz * 0.5 }), 'through the table of ' + name)
    assert.equal(openWalk({ x: x + nx * 2.5, y: z + nz * 2.5 }, { x: x - nx * 0.5, y: z - nz * 0.5 }), false, name)
  }
})

test('no table stands in a walk, a door or a wall', () => {
  for (const [x, z, nx, nz, name] of booths) {
    for (const [type, width, , points, bridge] of geo.lines) {
      if (bridge || (type !== 'walk' && type !== 'road' && type !== 'steps')) continue
      for (let i = 1; i < points.length; i++) assert.ok(off(x, z, points[i - 1], points[i]) > width / 2 + 1, name + ' stands in a ' + type)
    }
    for (const s of places) assert.ok(Math.hypot(s.x - x, s.y - z) > 4, name + ' is at the door of ' + s.name)
    // The people behind the table can get there from the side.
    assert.ok(!blocked({ x: x + nz * 1.6, y: z - nx * 1.6 }) || !blocked({ x: x - nz * 1.6, y: z + nx * 1.6 }), name + ' is boxed in')
  }
})

test('boats are on the lake and the dock starts on land', () => {
  for (const [x, z] of [...adrift, [dragon.x, dragon.z], [rental.x, rental.z - rental.length + 0.5]]) assert.ok(contains(x, z, lake), 'dry boat at ' + x + ', ' + z)
  assert.ok(!contains(rental.x, rental.z + 1, lake))
})

// Ground inside the lake's outline that stands above the water is its bank, never painted as more water.
test('the lake bank is not painted as water', async () => {
  const { drawDistrict } = await import('../client/geo/cartography.js')
  const fills = (map) => {
    const seen = [], c = new Proxy({ fill() { seen.push(this.fillStyle) } }, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => ((t[k] = v), true) })
    drawDistrict(c, 450, 150, 64, 64, map)
    return seen
  }
  assert.ok(fills(false).includes('#b3aa9b'))
  assert.ok(!fills(false).includes('#458b9f'), 'water painted on the ground')
  assert.ok(fills(true).includes('#5a9fae'), 'the paper map keeps its blue lake')
})
