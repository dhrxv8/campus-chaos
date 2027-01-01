// Recorded floor counts belong to buildings in the map and fit their surveyed height.
import test from 'node:test'
import assert from 'node:assert/strict'
import { geo } from '../client/geo/tempe.js'
import { massing } from '../client/geo/massing.js'
import { floors } from '../client/geo/floors.js'
import { elevation } from '../client/geo/navigation.js'

test('every recorded floor count fits the height of its building', () => {
  const ids = Object.keys(floors).map(Number)
  assert.ok(ids.length >= 20)
  for (const id of ids) {
    const i = geo.buildings.findIndex((b) => b[0] === id)
    assert.ok(i >= 0, 'no building ' + id)
    const [, rings, height] = geo.buildings[i], high = Math.max(...rings.flat().map(([x, y]) => elevation(x, y)))
    const metres = (((massing[i]?.[0] ?? high + height) - high) * geo.unit) / floors[id]
    assert.ok(metres >= 2.4 && metres <= 7, id + ': ' + metres.toFixed(1) + ' m a floor')
  }
})
