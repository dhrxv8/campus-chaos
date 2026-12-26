import test from 'node:test'
import assert from 'node:assert/strict'
import { blocked, move } from '../client/core/world.js'
import { hillside, solidRocks, stretch } from '../client/geo/boulders.js'
import { onPath } from '../client/geo/cartography.js'

test('big boulders on A Mountain stop walkers and small ones do not', () => {
  assert.ok(solidRocks.length > 100)
  for (const [, x, z] of solidRocks) assert.ok(blocked({ x, y: z }))
  const small = hillside.filter((r) => r[0] < 2 && r[5] < 0.4)
  assert.ok(small.some(([, x, z]) => !blocked({ x, y: z })))
})
test('no boulder reaches a mapped trail or road', () => {
  for (const [, x, z, , turn, size] of solidRocks) assert.ok(!onPath(x, z, size * stretch(turn)))
})
test('a walker comes to a stop at a boulder and can leave again', () => {
  const [, x, z, , , size] = solidRocks.find(([, x, z, , , s]) => !blocked({ x: x - s * 2.4, y: z }) && !blocked({ x: x - s * 2, y: z }))
  const p = { x: x - size * 2.4, y: z, vx: 0, vy: 0, zone: '', vehicle: 0, energy: 100 }
  for (let i = 0; i < 120; i++) move(p, { x: 1, y: 0 }, 1 / 30)
  assert.ok(p.x < x && !blocked(p))
  const at = p.x
  for (let i = 0; i < 30; i++) move(p, { x: -1, y: 0 }, 1 / 30)
  assert.ok(p.x < at - 0.5)
})
