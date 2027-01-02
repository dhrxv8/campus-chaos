import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { dist, rng, TICK } from '../client/core/config.js'
import { move } from '../client/core/world.js'
import { benches, seatAt, seatSide, openWalk } from '../client/geo/navigation.js'
import { pack, unpack } from '../client/core/wire.js'
import { freeBench } from '../client/core/campus-life.js'

beforeEach((t) => {
  t.mock.method(Math, 'random', rng(7))
})

const dt = 1 / TICK
// A bench with open ground in front of it, off to the side and behind.
const bench = benches.find((b) => {
  const side = seatSide(b)
  if (!side) return false
  const at = (dx, dy) => ({ x: b.x + dx, y: b.y + side * dy })
  return openWalk(at(0, 1.6), seatAt(b, side)) && openWalk(at(1.2, 0.6), seatAt(b, side)) && openWalk(at(-1.2, 0.6), seatAt(b, side)) &&
    openWalk(at(0.3, -0.8), at(0.95, -0.8)) && openWalk(at(0.95, -0.8), at(0.95, 0.55)) && openWalk(at(0.95, 0.55), seatAt(b, side))
})
const side = seatSide(bench), spot = seatAt(bench, side)
function scene(dx, dy) {
  const g = new Game(() => {}), p = g.add('a', {})
  Object.assign(p, { x: bench.x + dx, y: bench.y + side * dy, vx: 0, vy: 0 })
  g.npc.nextLook = g.npc.nextShow = g.npc.life.nextWave = Infinity
  for (const n of g.npcs) n.zone = 'away'
  return { g, p }
}
const run = (g, p, seconds, each) => {
  for (let i = 0; i < seconds * TICK; i++) {
    g.tick(dt)
    each?.()
  }
}

for (const [from, dx, dy] of [['in front', 0, 1.6], ['one side', 1.2, 0.6], ['the other side', -1.2, 0.6], ['behind', 0.3, -0.8]]) {
  test(`a player asking for a seat from ${from} walks to it and sits, with no jump`, () => {
    const { g, p } = scene(dx, dy)
    g.action(p, { t: 'sit' })
    assert.equal(p.seated ?? null, null, 'sat at once')
    let far = 0, last = { x: p.x, y: p.y }, turning = 0
    run(g, p, 6, () => {
      far = Math.max(far, dist(p, last))
      last = { x: p.x, y: p.y }
      if (p.toSeat && p.heading != null) turning++
    })
    assert.equal(p.seated, bench.index)
    assert.ok(dist(p, spot) < 0.01)
    assert.ok(far < 0.15, 'moved ' + far.toFixed(2) + ' in one tick')
    assert.ok(turning >= TICK * 0.3, 'turned for ' + turning)
    assert.equal(p.toSeat, undefined)
    assert.equal(p.heading, undefined)
  })
}

test('a movement key or a second press calls the walk off', () => {
  for (const off of [(g, p) => g.action(p, { t: 'input', x: 0, y: side }), (g, p) => g.action(p, { t: 'sit' }), (g, p) => g.action(p, { t: 'jump' })]) {
    const { g, p } = scene(0, 1.6)
    g.action(p, { t: 'sit' })
    run(g, p, 0.3)
    assert.ok(p.toSeat)
    off(g, p)
    run(g, p, 0.1)
    assert.equal(p.toSeat, undefined)
    g.action(p, { t: 'input', x: 0, y: 0 })
    run(g, p, 3)
    assert.equal(p.seated ?? null, null)
  }
})

test('the walk is the same for somebody playing online, and others see the turn', () => {
  const { g, p } = scene(0, 1.6), q = g.add('b', {})
  Object.assign(q, { x: p.x + 2, y: p.y })
  g.action(p, { t: 'sit' })
  const cache = {}, seen = {}
  let turned
  run(g, p, 3, () => {
    // What the walker's own page does between two pieces of news: nothing of its own.
    const { input, blocks, ...me } = p, guess = { ...me }
    if (guess.toSeat) {
      move(guess, { x: 0, y: 0 }, dt)
      assert.equal(guess.x, p.x)
      assert.equal(guess.y, p.y)
    }
    const other = unpack(pack(g.snapshot(q), cache), seen).players.find((o) => o.id === p.id)
    if (p.toSeat && p.heading != null) turned = other.heading
  })
  assert.equal(p.seated, bench.index)
  assert.equal(turned, side === 1 ? 0 : 3.14)
  assert.equal(unpack(pack(g.snapshot(q), cache), seen).players.find((o) => o.id === p.id).heading, undefined)
})

test('a student does not set off for a bench a player is walking to', () => {
  const { g, p } = scene(0, 1.6)
  g.action(p, { t: 'sit' })
  assert.notEqual(freeBench(g, bench, 0.1)?.index, bench.index)
})
