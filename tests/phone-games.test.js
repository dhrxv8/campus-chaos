import test from 'node:test'
import assert from 'node:assert/strict'
import { unpack } from '../client/core/wire.js'
import { Hub } from '../server/hub.js'
function guest(hub, id, data = {}) {
  const cache = {}, msgs = [], ws = { msgs, identity: id, readyState: 1, bufferedAmount: 0, close: () => hub.leave(ws), send: (s) => { const m = JSON.parse(s); msgs.push(m.t === 'state' ? unpack(m, cache) : m) } }
  hub.message(ws, { t: 'join', name: 'Guest ' + id, ...data }, '10.0.0.1')
  ws.say = (t, rest) => hub.message(ws, { t, ...rest })
  ws.id = msgs.find((m) => m.t === 'welcome').id
  ws.room = msgs.find((m) => m.t === 'welcome').room
  ws.last = () => msgs.findLast((m) => m.t === 'state')
  return ws
}
const run = (hub, n = 10) => { for (let i = 0; i < n; i++) hub.tick() }
test('the Games app lists people to challenge and a yes starts the match on a private campus', () => {
  const hub = new Hub(() => {}), a = guest(hub, 'a', { private: true }), b = guest(hub, 'b', { room: a.room })
  a.say('phone', { op: 'open', app: 'games' })
  run(hub)
  const page = a.msgs.findLast((m) => m.op === 'page' && m.app === 'games')
  assert.deepEqual(page.people.map((q) => q.id), [b.id])
  a.say('match', { op: 'challenge', id: b.id, game: 'pong' })
  const ask = b.msgs.findLast((m) => m.kind === 'invite')
  assert.ok(ask.duel)
  b.say('match', { op: 'join', code: ask.code })
  run(hub)
  for (const w of [a, b]) assert.equal(w.last().match.phase, 'play')
  // The phone can't pull anyone out of a running game, but it may close.
  const spot = () => [...hub.rooms.values()][0].g.players.get(a.id).zone, before = spot()
  a.say('phone', { op: 'party', title: 'x' })
  a.say('teleport', { id: b.id })
  a.say('phone', { op: 'close' })
  assert.equal(spot(), before)
})
test('blocked people are neither listed nor reachable', () => {
  const hub = new Hub(() => {}), a = guest(hub, 'a'), b = guest(hub, 'b', { room: a.room })
  b.say('block', { id: a.id })
  a.say('phone', { op: 'open', app: 'games' })
  run(hub)
  assert.equal(a.msgs.findLast((m) => m.op === 'page' && m.app === 'games').people.length, 0)
  a.say('match', { op: 'challenge', id: b.id, game: 'golf' })
  assert.ok(!b.msgs.some((m) => m.kind === 'invite'))
})
