import './no-errand.js'
import { sites } from '../client/core/world.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
// The tick counts below were measured at one tile a second: a stick pushed a little past half way.
const stroll = 0.561
test('walk the actual tutorial and earn flex dollars', () => {
  const out = [],
    g = new Game((p, m) => out.push(m)),
    p = g.add('a', {})
  g.action(p, { t: 'start', i: 0 })
  for (const [x, y, n] of [
    [0, 1, 126],[-1,0,517],[0,-1,213],
  ]) {
    g.action(p, { t: 'input', x: x * stroll, y: y * stroll })
    for (let j = 0; j < n; j++) g.tick(0.05)
  }
  assert.equal(out.findLast((m) => m.t === 'result').grade, 'A+')
  assert.equal(p.cash, 120)
  assert.ok(p.gpa > 3.2)
  g.action(p, { t: 'use' })
  assert.equal(p.zone, 'hall')
  g.action(p, { t: 'use' })
  assert.equal(p.zone, '')
})
test('walk from the plaza to Hayden, study inside and exit on the steps', () => {
  const out = [],
    g = new Game((p, m) => out.push(m)),
    p = g.add('solo', {})
  function walk(x, y, n) {
    const push = p.zone ? 1 : stroll
    g.action(p, { t: 'input', x: x * push, y: y * push })
    for (let i = 0; i < n; i++) g.tick(0.05)
    g.action(p, { t: 'input', x: 0, y: 0 })
  }
  // West along the plaza, into Orange Mall under its solar roof, then up the library's main steps.
  walk(0,1,126)
 walk(-1,0,1540)
 walk(0,-1,101)
 walk(-1,0,635)
 walk(0,-1,186)
  g.action(p, { t: 'use' })
  assert.equal(p.zone, 'hayden')
  walk(0,-1,49)
  assert.ok(Math.abs(p.y-sites.hayden.y+2.3)<.16, 'stopped by the study table')
  walk(0,1,21)
  walk(-1,0,45)
  assert.ok(p.x<sites.hayden.x-3)
  g.action(p, { t: 'action' })
  assert.equal(out.at(-1).t, 'quiz')
  const { a, b } = out.at(-1)
  g.action(p, { t: 'study', value: a + b })
  assert.ok(p.gpa > 3.2)
  g.action(p, { t: 'use' })
  assert.equal(p.zone, '')
  assert.equal(p.y,sites.hayden.y)
})
