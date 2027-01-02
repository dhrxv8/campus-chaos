// How moving feels, in numbers: real walking, jogging and sprinting speeds, weight without ice, and a forgiving jump.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { GAIT, move } from '../client/core/world.js'
import { LAWN, TICK } from '../client/core/config.js'
import { geo } from '../client/geo/tempe.js'

const dt = 1 / TICK, speed = (p) => Math.hypot(p.vx, p.vy), metres = (v) => v * geo.unit
const make = () => {
  const g = new Game(() => {}), p = g.add('a', { start: 'lawn' })
  Object.assign(p, { x: LAWN.x, y: LAWN.y - 10 })
  return { g, p }
}
const run = (p, input, seconds) => { for (let t = 0; t < seconds - 1e-9; t += dt) move(p, input, dt) }

test('walk, jog and sprint are human speeds', () => {
  for (const [input, want] of [[{ x: 0, y: -0.5 }, 1.4], [{ x: 0, y: -1 }, 3], [{ x: 0, y: -1, run: true }, 6.5]]) {
    const { p } = make()
    run(p, input, 2)
    assert.ok(Math.abs(metres(speed(p)) - want) < 0.15, want + ' m/s, got ' + metres(speed(p)))
  }
})
test('starting and stopping are quick without being instant, and sprinting winds up', () => {
  const { p } = make()
  move(p, { x: 0, y: -1 }, dt)
  assert.ok(speed(p) > 0 && speed(p) < GAIT.jog / 2, 'the first tick is a push, not full speed')
  run(p, { x: 0, y: -1 }, 0.2)
  assert.equal(speed(p), GAIT.jog)
  run(p, { x: 0, y: -1, run: true }, 0.3)
  assert.ok(speed(p) > GAIT.jog && speed(p) < GAIT.sprint, 'still winding up')
  run(p, { x: 0, y: -1, run: true }, 0.6)
  assert.equal(speed(p), GAIT.sprint)
  const from = p.y
  run(p, { x: 0, y: 0 }, 0.25)
  assert.equal(speed(p), 0, 'no ice')
  assert.ok(metres(Math.abs(p.y - from)) < 0.9, 'slid ' + metres(Math.abs(p.y - from)))
})
test('turning curves at a limited rate, and doubling back never throws you sideways', () => {
  const { p } = make()
  run(p, { x: 0, y: -1, run: true }, 1.5)
  move(p, { x: 1, y: 0, run: true }, dt)
  assert.ok(p.vx > 0 && p.vy < 0, 'still carrying some of the old direction')
  run(p, { x: 1, y: 0, run: true }, 0.3)
  assert.ok(Math.abs(p.vy) < 1e-6 && speed(p) > GAIT.jog)
  const y = p.y
  run(p, { x: -1, y: 0, run: true }, 0.6)
  assert.ok(p.vx < 0 && Math.abs(p.y - y) < 1e-6)
})
test('a jump pressed just before landing happens on landing, and an early one is forgotten', () => {
  const { g, p } = make(), ticks = (s) => { for (let t = 0; t < s - 1e-9; t += dt) g.tick(dt) }
  const press = () => g.action(p, { t: 'jump' })
  ticks(0.5)
  press()
  const first = p.jumpAt
  ticks(0.3)
  press()
  ticks(0.8)
  assert.equal(p.jumpAt, first, 'mashing early does nothing')
  press()
  const second = p.jumpAt
  ticks(0.65)
  press()
  assert.equal(p.jumpAt, second)
  ticks(0.25)
  assert.ok(p.jumpAt > second && p.jumpAt - second < 0.9, 'buffered')
})
