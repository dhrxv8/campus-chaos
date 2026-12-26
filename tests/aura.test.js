import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { Game } from '../client/core/game.js'
import { aura, tier } from '../client/core/aura.js'
import { socket } from './network.test.js'
const solo = () => { const sent = [], g = new Game((p, m) => sent.push(m)), p = g.add('a', { look: 0 }); g.tick(0); return { g, p, sent } }
test('repeating one trick fades out, another reason still pays, losses never shrink', () => {
  const { g, p, sent } = solo()
  const gains = Array.from({ length: 12 }, () => aura(g, p, 'win', { against: 'bob' }))
  assert.equal(gains[0], 300)
  assert.ok(gains.at(-1) < 15)
  assert.equal(aura(g, p, 'win', { against: 'cy' }), 300)
  for (let i = 0; i < 4; i++) assert.equal(aura(g, p, 'loss'), -80)
  assert.equal(sent.at(-1).total, p.aura)
  assert.equal(aura(g, p, 'nope'), 0)
  assert.equal(aura(g, p, { key: 'npc', amount: NaN }), 0)
  assert.equal(aura(g, p, { key: 'pranked', amount: -150, text: 'x' }), -150)
})
test('a day has a ceiling and debt has a floor', () => {
  const { g, p } = solo()
  for (let i = 0; i < 200; i++) aura(g, p, 'win', { against: String(i) })
  assert.equal(p.aura, 6000)
  for (let i = 0; i < 200; i++) aura(g, p, 'mogged')
  assert.equal(p.aura, -5000)
  assert.equal(tier(p.aura), 'Aura debt')
})
test('posing pays by crowd, holding on forever backfires, and an empty path pays nothing', () => {
  const { g, p, sent } = solo()
  const pose = (seconds) => { for (let i = 0; i < seconds * 20; i++) { if (i % 30 === 0) g.action(p, { t: 'emote', i: 2 }); g.tick(0.05) } }
  g.npcs = g.npcs.slice(0, 6)
  const gather = () => g.npcs.forEach((q, i) => Object.assign(q, { x: p.x + (i % 3) - 1, y: p.y + 1.5, home: { x: p.x + (i % 3) - 1, y: p.y + 1.5 } }))
  gather(); pose(5)
  for (let i = 0; i < 80; i++) g.tick(0.05)
  assert.ok(p.aura > 40, 'banked ' + p.aura)
  p.farmRest = 0
  gather(); pose(60)
  assert.ok(sent.some((m) => m.t === 'aura' && m.text.includes('too long')))
  g.npcs = []
  p.farm = null
  const held = p.aura
  pose(5)
  for (let i = 0; i < 80; i++) g.tick(0.05)
  assert.equal(p.aura, held)
})
test('leaving and coming back does not reset the farm limits, and clients cannot award aura', () => {
  const hub = new Hub(), guest = 'z'.repeat(20)
  const here = (ws) => hub.sessions.get(ws)
  let ws = socket(hub, { guest }), s = here(ws)
  const first = aura(s.room.g, s.p, 'win')
  hub.message(ws, { t: 'aura', key: 'win', amount: 9999, d: 9999 })
  assert.equal(s.p.aura, first)
  hub.leave(ws)
  ws = socket(hub, { guest }); s = here(ws)
  assert.ok(aura(s.room.g, s.p, 'win') < first)
})
