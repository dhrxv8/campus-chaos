import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { games } from '../client/core/arcade.js'
import { socket } from './network.test.js'
const last = (ws) => ws.msgs.findLast((m) => m.t === 'state')
const run = (hub, seconds, until) => { for (let i = 0; i < seconds * 20; i++) { hub.tick(); if (until?.()) return true } return !until }
const say = (hub, ws, op, data = {}) => hub.message(ws, { t: 'match', op, ...data })
const room = (hub) => [...hub.rooms.values()][0]

for (const id of Object.keys(games)) {
  test(id + ': solo against bots finishes, pays, and rematches through the wire', () => {
    const hub = new Hub(), a = socket(hub)
    say(hub, a, 'create', { game: id, solo: true })
    hub.tick()
    const s = last(a)
    assert.equal(s.match.phase, 'play')
    assert.ok(s.me.zone.startsWith('game:'))
    assert.ok(s.match.seats.length >= games[id].seats[0])
    const cash = s.me.cash
    assert.ok(run(hub, 1500, () => last(a).match.phase === 'done'), 'an idle player must never stall a match')
    const r = last(a).match.result
    assert.ok(r.winners.length && r.headline)
    assert.equal(r.places.length, last(a).match.seats.length)
    assert.ok(last(a).me.cash > cash)
    say(hub, a, 'again')
    run(hub, 1)
    assert.equal(last(a).match.phase, 'play')
    assert.equal(last(a).match.rounds, 2)
    say(hub, a, 'leave')
    hub.tick()
    assert.equal(last(a).match, null)
    assert.equal(last(a).me.zone, '')
    assert.equal(room(hub).g.matches.size, 0)
  })
  test(id + ': junk input is ignored', () => {
    const hub = new Hub(), a = socket(hub)
    say(hub, a, 'create', { game: id, solo: true })
    for (const type of ['go', 'putt', 'throw', 'hit', 'aim', 'pose', '__proto__', 7, null])
      for (const v of [NaN, Infinity, -1e9, 'x', null, {}, [], undefined])
        say(hub, a, 'act', { type, x: v, y: v, z: v, i: v, angle: v, power: v, beat: v, offset: v, at: v, seat: v })
    run(hub, 5)
    assert.ok(!JSON.stringify(last(a).play).includes('NaN'))
  })
}
test('invite, join, watch, take over a dropped seat and come back to it', () => {
  const hub = new Hub(), key = (c) => c.repeat(20)
  const a = socket(hub, { name: 'Ann', guest: key('a') }), b = socket(hub, { name: 'Bob', guest: key('b') }), c = socket(hub, { name: 'Cy', guest: key('c') })
  const bid = last(b)?.me.id ?? b.msgs.find((m) => m.t === 'welcome').id
  const { x, y } = room(hub).clients.get(bid).p
  say(hub, a, 'create', { game: 'mogoff' })
  assert.ok(b.msgs.some((m) => m.t === 'match' && m.kind === 'open'))
  hub.tick()
  const code = last(a).match.code
  assert.equal(last(b).matches[0].code, code)
  say(hub, a, 'invite', { id: bid })
  assert.equal(b.msgs.findLast((m) => m.kind === 'invite').code, code)
  say(hub, b, 'join', { code })
  say(hub, c, 'join', { code })
  hub.tick()
  assert.equal(last(b).match.you, 1)
  assert.equal(last(c).match.you, -1)
  assert.equal(last(a).match.watchers.length, 1)
  say(hub, b, 'start')
  hub.tick()
  assert.equal(last(a).match.phase, 'lobby', 'only the host starts')
  say(hub, a, 'start')
  hub.tick()
  assert.equal(last(c).play.score.length, 2)
  hub.leave(b)
  hub.tick()
  assert.ok(last(a).match.seats[1].away)
  const back = socket(hub, { name: 'Bob', guest: key('b'), room: room(hub).code })
  hub.tick()
  assert.equal(last(back).match.you, 1)
  assert.ok(!last(a).match.seats[1].away)
  assert.ok(!JSON.stringify(a.msgs).includes(key('b')), 'guest keys never reach another player')
  say(hub, back, 'leave')
  hub.tick()
  assert.equal(last(back).me.zone, '')
  void x; void y
})
test('missions, travel and movement stay locked during a match, and the campus spot is kept', () => {
  const hub = new Hub(), a = socket(hub)
  hub.tick()
  const { x, y } = last(a).me
  say(hub, a, 'create', { game: 'golf', solo: true })
  for (const m of [{ t: 'start', i: 0 }, { t: 'use' }, { t: 'party' }, { t: 'input', x: 1, y: 1, run: true }]) hub.message(a, m)
  run(hub, 1)
  assert.ok(!last(a).me.task)
  assert.equal(last(a).me.vx, 0)
  say(hub, a, 'leave')
  hub.message(a, { t: 'input', x: 0, y: 0 })
  hub.tick()
  assert.ok(Math.hypot(last(a).me.x - x, last(a).me.y - y) < 0.2)
})
test('blocked players cannot invite, see or join each other', () => {
  const hub = new Hub(), a = socket(hub), b = socket(hub)
  const id = (w) => w.msgs.find((m) => m.t === 'welcome').id
  hub.message(b, { t: 'block', id: id(a) })
  say(hub, a, 'create', { game: 'pong' })
  hub.tick()
  say(hub, a, 'invite', { id: id(b) })
  assert.ok(!b.msgs.some((m) => m.t === 'match'))
  say(hub, b, 'join', { code: last(a).match.code })
  hub.tick()
  assert.equal(last(b).match, null)
})
test('a party host can play a round and return to a party that is still on', () => {
  const hub = new Hub(), a = socket(hub)
  hub.message(a, { t: 'party' })
  hub.tick()
  const zone = last(a).me.zone
  say(hub, a, 'create', { game: 'pong', solo: true })
  hub.tick()
  say(hub, a, 'leave')
  hub.tick()
  assert.equal(last(a).me.zone, zone)
  assert.equal(room(hub).g.parties.size, 1)
})
