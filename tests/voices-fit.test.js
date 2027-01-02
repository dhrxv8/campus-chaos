// Who is shown, what they are called and the voice they get should agree.
import test from 'node:test'
import assert from 'node:assert/strict'
import { bodies, female } from '../client/core/bodies.js'
import { characters, studentVoiceSlot } from '../client/core/npc-cast.js'
import { classmate } from '../client/core/crew.js'
import { visitors } from '../client/core/lost-tour.js'
import { initNpcs } from '../client/core/npcs.js'

test('passers-by wear a body that suits their voice', () => {
  const g = { npcs: [], players: new Map(), time: 0 }
  initNpcs(g)
  const passing = g.npcs.filter((n) => n.id.startsWith('npc') || n.id.startsWith('tour'))
  assert.ok(passing.length > 150)
  for (const n of passing) {
    assert.ok(n.body > 6 && n.body < bodies.length - 1, n.id + ' wears a passer-by body')
    assert.equal(female(n), studentVoiceSlot(n) === 0, n.id)
  }
  assert.equal(visitors().length > 0, true)
  // Both voices turn up in a fair number, and more than a couple of bodies each.
  assert.ok(new Set(passing.filter((n) => female(n)).map((n) => n.body)).size > 5)
  assert.ok(new Set(passing.filter((n) => !female(n)).map((n) => n.body)).size > 5)
})

test('a classmate whose name suggests a woman or a man looks like one', () => {
  const r = { id: '1', bots: [] }
  const seen = new Set()
  for (let i = 0; i < 40; i++) {
    const bot = classmate(r, 0, 0)
    if (['Nia', 'Bea'].includes(bot.name)) assert.ok(female(bot), bot.name)
    if (['Max', 'Jay'].includes(bot.name)) assert.ok(!female(bot), bot.name)
    seen.add(bot.name)
  }
  for (const name of ['Nia', 'Bea', 'Max', 'Jay']) assert.ok(seen.has(name), name)
})

test('named characters with the lighter voice are the women', () => {
  for (const c of characters) if (c.style) assert.equal(female(c.style), ['casey', 'prophet', 'chloe', 'quinn', 'bailey'].includes(c.id), c.name)
})
