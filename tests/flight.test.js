import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { LAWN, FLIGHT, dist } from '../client/core/config.js'
import { blocked, clearance, places } from '../client/core/world.js'
import { roofAt } from '../client/geo/navigation.js'
import { vehicleLevels } from '../client/core/bucket.js'
import { vehicle } from '../client/three/actors.js'

const setup = (n = 1) => {
  const sent = [], g = new Game((p, m) => sent.push([p.id, m]))
  const people = Array.from({ length: n }, (_, i) => g.add('p' + i, { name: 'P' + i, look: i % 6 }))
  return { g, people, p: people[0], sent, tips: () => sent.filter(([, m]) => m.t === 'tip').map(([, m]) => m.text) }
}
const board = (g, p, mode) => {
  const v = g.parked.find((v) => v.mode === mode)
  Object.assign(p, { x: v.x, y: v.y, vx: 0, vy: 0 })
  g.action(p, { t: 'use' })
}
const fly = (g, p, input, seconds) => {
  for (let i = 0; i < seconds * 20; i++) { g.action(p, { t: 'input', x: 0, y: 0, ...input }); g.tick(0.05) }
}
const unlocked = (fn) => () => {
  const was = { ...vehicleLevels }
  for (const k in vehicleLevels) delete vehicleLevels[k]
  try { fn() } finally { Object.assign(vehicleLevels, was) }
}
test('a jetpack waits beside the first steps, and prizes stay locked until earned', () => {
  const { g, p, tips } = setup()
  assert.ok(g.parked.some((v) => v.mode === 6 && dist(v, LAWN) < 9))
  for (const v of g.parked) assert.ok(!blocked(v), v.id)
  board(g, p, 7)
  assert.equal(p.vehicle, 0)
  assert.match(tips().at(-1), /Helicopter unlocks at level 4/)
  board(g, p, 8)
  assert.equal(p.vehicle, 0)
})
test('the leaf blower climbs, runs dry, lets you down softly and fills up again', () => {
  const { g, p, tips } = setup()
  board(g, p, 6)
  assert.equal(p.vehicle, 6)
  fly(g, p, { up: 1 }, 4)
  assert.ok(p.alt > 6 && p.alt <= FLIGHT[6].top, 'alt ' + p.alt)
  g.action(p, { t: 'use' })
  assert.equal(p.vehicle, 6)
  assert.match(tips().at(-1), /Land first/)
  fly(g, p, { up: 1 }, 20)
  assert.ok(p.alt < 2 && p.climb > -2)
  fly(g, p, {}, 14)
  assert.equal(p.alt, 0)
  assert.equal(p.gas, 1)
  g.action(p, { t: 'use' })
  assert.equal(p.vehicle, 0)
})
test('buildings stop low flyers, carry anyone who lands on top, and never trap them', unlocked(() => {
  const { g, p, tips } = setup()
  board(g, p, 7)
  const main = places.find((s) => s.id === 'hayden')
  fly(g, p, { up: 1 }, 14)
  assert.ok(p.alt > 40)
  // Hover over a real roof, then come down on it.
  let spot
  for (let r = 0; !spot && r < 40; r++) for (let a = 0; a < 6.28; a += 0.3) { const q = { x: main.cx + r * Math.cos(a), y: main.cy + r * Math.sin(a) }; if (blocked(q) && roofAt(q.x, q.y) > 3) { spot = q; break } }
  Object.assign(p, spot, { vx: 0, vy: 0 })
  fly(g, p, { up: -1 }, 16)
  assert.ok(Math.abs(p.alt - clearance(p)) < 0.01 && p.alt > 3, 'on the roof at ' + p.alt)
  g.action(p, { t: 'use' })
  assert.equal(p.vehicle, 7)
  assert.match(tips().at(-1), /roof/)
  g.remove(p)
  assert.ok(!blocked(p) && p.alt === 0, 'put down on open ground')
}))
test('four people share a sports car, each in their own seat', unlocked(() => {
  const { g, people, p } = setup(5)
  board(g, p, 8)
  for (const q of people.slice(1)) { Object.assign(q, { x: p.x + 0.4, y: p.y }); g.action(q, { t: 'use' }) }
  const riders = people.filter((q) => q.ride === p.id)
  assert.equal(riders.length, 3)
  assert.deepEqual(riders.map((q) => q.seat).sort(), [1, 2, 3])
  g.action(riders[0], { t: 'use' })
  assert.equal(p.riders.length, 2)
  assert.ok(p.passenger)
  g.tick(0.05)
  g.action(p, { t: 'use' })
  assert.ok(people.slice(1).every((q) => !q.ride || q.ride !== p.id))
  assert.equal(p.passenger, null)
}))
test('passengers fly with the pilot and everyone else sees the height', unlocked(() => {
  const { g, people: [a, b, c] } = setup(3)
  board(g, a, 7)
  Object.assign(b, { x: a.x + 0.3, y: a.y }); g.action(b, { t: 'use' })
  Object.assign(c, { x: a.x + 3, y: a.y })
  fly(g, a, { up: 1 }, 3)
  assert.equal(b.alt, a.alt)
  assert.ok(g.snapshot(c).players.find((q) => q.id === a.id).alt > 3)
}))
test('new rides build in Node with finite geometry', () => {
  for (const mode of [6, 7, 8]) {
    let n = 0
    vehicle(mode).traverse((o) => { if (o.isMesh) { const a = o.geometry.attributes.position; n += a.count; assert.ok(a.array.every(Number.isFinite), 'mode ' + mode) } })
    assert.ok(n > 500 && n < 60000, mode + ' has ' + n)
  }
})
