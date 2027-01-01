// Every ride: getting on, hitting walls, and getting off without being left inside anything.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { FLIGHT, MODES, SPEED, LAWN, dist } from '../client/core/config.js'
import { move } from '../client/core/world.js'
import { blocked } from '../client/geo/navigation.js'
import { around } from '../client/core/npcs.js'
import { items } from '../client/core/bucket.js'

const make = (mode) => {
  const g = new Game(() => {}), p = g.add('a', { start: 'lawn' }), at = { x: LAWN.x, y: LAWN.y - 10 }
  Object.assign(p, at)
  for (const item of items) p.list.done.push(item.id) // every level unlocked
  g.parked.length = 0
  g.parked.push({ mode, x: at.x + 0.4, y: at.y, id: 'r', angle: 1 })
  g.action(p, { t: 'use' })
  return { g, p }
}
for (const mode of [1, 2, 3, 4, 5, 6, 7, 8])
  test(MODES[mode] + ': mounts, never drives into a wall, and leaves you beside it on open ground', () => {
    const { g, p } = make(mode)
    assert.equal(p.vehicle, mode, 'got on')
    // Drive about, into whatever is there.
    for (const a of [0, 1.9, 3.4, 5]) for (let i = 0; i < 60; i++) {
      move(p, { x: Math.sin(a), y: Math.cos(a) }, 0.05)
      assert.ok(!blocked(p), 'inside a wall at ' + p.x + ', ' + p.y)
    }
    for (let i = 0; i < 100; i++) move(p, { x: 0, y: 0 }, 0.05)
    p.alt = 0
    const heading = p.rideHeading
    g.action(p, { t: 'use' })
    assert.equal(p.vehicle, 0, 'got off')
    assert.ok(!blocked(p))
    const left = g.parked.find((r) => r.id === 'r')
    assert.equal(left.angle, heading, 'stays pointing the way it was going')
    if (mode !== 6) assert.ok(dist(left, p) > 0.5 && dist(left, p) < 1.5, 'beside it, ' + dist(left, p))
    g.action(p, { t: 'use' })
    assert.equal(p.vehicle, mode, 'and straight back on')
  })
test('riding into somebody knocks them over and costs you your speed', () => {
  const { g, p } = make(1)
  const n = g.npcs.find((n) => !n.tour && n.kind === 'student')
  assert.ok(n)
  Object.assign(n, { x: p.x, y: p.y - 0.45, zone: '' })
  Object.assign(p, { vx: 0, vy: -6, input: { x: 0, y: -1 } })
  g.tick(0.05)
  assert.ok(n.fellAt != null, 'over they go')
  assert.ok(Math.hypot(p.vx, p.vy) < 3)
})
