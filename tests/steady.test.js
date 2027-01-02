// Your own student is predicted as the server moves them, and drawn at an even pace however
// unevenly that prediction arrives.
import test from 'node:test'
import assert from 'node:assert/strict'
import { renderPlayer, steady } from '../client/network.js'
import { Game } from '../client/core/game.js'
import { rng } from '../client/core/config.js'

// Open ground on Palm Walk, and a sprint along it in tiles a second.
const at = (y, more) => ({ x: 875.6, y, vx: 0, vy: -4.1, zone: '', ...more })

test('a prediction that arrives in fits and starts is drawn moving evenly', () => {
  const draw = steady(), random = rng(11)
  let now = 10, y = 1150, was, worst = 0
  for (let i = 0; i < 300; i++) {
    const dt = i % 3 ? 1 / 30 : 1 / 60
    now += dt
    y -= 4.1 * dt
    // Out by up to 20 cm either way, as measured in the running game.
    const shown = draw(at(y + (random() - 0.5) * 0.25), now)
    if (i > 60) worst = Math.max(worst, Math.abs((was - shown.y) / (4.1 * dt) - 1))
    if (i > 60) assert.ok(Math.abs(shown.y - y) < 0.25, 'strayed ' + (shown.y - y))
    was = shown.y
  }
  assert.ok(worst < 0.35, 'a picture moved ' + (worst * 100).toFixed(0) + '% off the pace')
})

test('it settles where you stop, and shows a teleport or a door at once', () => {
  const draw = steady()
  let now = 5, shown
  for (let i = 0; i < 30; i++) shown = draw(at(1150 - i * 0.07), (now += 1 / 60))
  for (let i = 0; i < 60; i++) shown = draw(at(1148, { vy: 0 }), (now += 1 / 60))
  assert.ok(Math.abs(shown.y - 1148) < 0.01)
  assert.equal(draw(at(1100), (now += 1 / 60)).y, 1100)
  assert.equal(draw(at(1101, { zone: 'mu' }), (now += 1 / 60)).y, 1101)
  assert.equal(draw(at(1101.2, { zone: 'mu', seated: 2 }), (now += 1 / 60)).y, 1101.2)
})

test('what the server sends you is moved on as the server will move it', () => {
  const g = new Game(() => {}), p = g.add('a', { name: 'Ann' }), dt = 1 / 20
  Object.assign(p, { x: 875.6, y: 1150, zone: '' })
  for (const run of [false, true]) {
    g.action(p, { t: 'input', x: 0, y: -1, run })
    for (let i = 0; i < 30; i++) g.tick(dt)
    const sent = g.snapshot(p).me, ahead = renderPlayer(sent, { x: 0, y: -1, run }, 1)
    g.tick(dt)
    assert.ok(Math.abs(ahead.y - p.y) < 0.002 && Math.abs(ahead.vy - p.vy) < 0.02, `predicted ${ahead.vy.toFixed(2)}, moved ${p.vy.toFixed(2)}`)
  }
})
