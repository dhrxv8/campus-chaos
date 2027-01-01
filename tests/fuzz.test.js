// Seeded junk against a real hub. Nothing may throw, and the player next door keeps playing.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { types, valid } from '../server/validate.js'
import { rng } from '../client/core/config.js'
import { socket } from './socket.js'

const poison = () => JSON.parse('{"toString":1,"valueOf":1}')
const deep = () => JSON.parse('['.repeat(11000) + ']'.repeat(11000))
const plain = [null, true, false, -1, 0, 1, 2, 3, 5, 8, 99, 1.5, 1e308, '', 'x', '0', '__proto__', 'constructor', 'toString', 'length', 'a'.repeat(300)]
const wrong = () => [poison(), [poison()], {}, [], [1], deep(), 'a'.repeat(30000), { sdp: poison() }]
// Words the handlers switch on, so that junk reaches past the first check.
const words = {
  op: 'open close yap vote reply yapDelete yapReport yapHide dm dmReport host rsvp go cancel call crewSay yapShare unshare houseVote loud mailAll mailReply snap crewLeave friendsOnly decline unblock create challenge join watch roster leave invite cheer sit stand bot unbot option start again act trail'.split(' '),
  type: 'aim putt shoot place throw swat skip level distract windup power pose hold'.split(' '),
  app: 'yap dm quad crew party friends settings houses games mail'.split(' '),
  game: 'golf pong pool hoops mogoff'.split(' '),
  to: 'patrol mom boba sterling taco valet'.split(' '),
  why: 'voice messages behavior noise'.split(' '),
  site: 'plaza stage mu home palm'.split(' '),
  id: '1 2 3 begin turn stall grab'.split(' '),
  key: 'hat outfit hair skin extra level'.split(' '),
}
function junk(random, ids) {
  const pick = (list) => list[Math.floor(random() * list.length)]
  const t = pick(Object.keys(types)), m = { t }
  for (const k of Object.keys(types[t])) {
    if (random() < 0.3) continue
    m[k] = words[k] && random() < 0.6 ? pick(words[k]) : (k === 'id' || k === 'to') && random() < 0.5 ? pick(ids) : pick(plain)
  }
  if (t === 'input') Object.assign(m, { x: pick([0, 1, -1, 1e308]), y: pick([0, 1, -1]) })
  if (t === 'signal') Object.assign(m, { sdp: pick([{ type: 'offer', sdp: 'v=0' }, undefined]), ice: pick([{ candidate: 'c', sdpMid: null }, undefined]) })
  if (t === 'start') m.i = pick([0, 1, 2, 3, 4, 5, 6, 7, 8])
  // One message in five is broken on purpose.
  if (random() < 0.2) m[pick(Object.keys(types[t]).concat('i', 'id', 'up', 'extra', '__proto__'))] = pick(wrong())
  return random() < 0.01 ? pick([null, 5, 'join', [], {}, { t: poison() }, { t: '__proto__' }]) : m
}
const quiet = (fn) => {
  const lines = [], { error, warn } = console
  console.error = console.warn = (...a) => lines.push(a.join(' '))
  try {
    fn()
  } finally {
    Object.assign(console, { error, warn })
  }
  return lines
}

test('thousands of malformed messages of every type: the hub survives and others keep playing', () => {
  const random = rng(7), hub = new Hub(), witness = socket(hub, { name: 'Witness' })
  const attackers = [], sent = new Set()
  let snapshots = 0, frames = 0, made = 0
  const receive = witness.send
  witness.send = (s) => { if (s.startsWith('{"t":"state"')) snapshots++; receive(s) }
  const attacker = () => {
    const ws = socket(hub, { name: 'Junk' + made++ })
    ws.identity = null
    ws.send = () => {}
    return ws
  }
  const errors = quiet(() => {
    for (let n = 0; n < 24000; n++) {
      const at = n % 6
      if (!attackers[at] || !hub.sessions.has(attackers[at])) attackers[at] = attacker()
      const m = junk(random, [...hub.sessions.values()].map((s) => s.p.id))
      if (typeof m?.t === 'string') sent.add(m.t)
      hub.message(attackers[at], m, 'junk')
      if (n % 40 === 39) (hub.tick(), frames++)
      // Anything that only happens once somewhere gets another chance.
      if (n % 2000 === 1999) hub.limiter.hits.clear()
    }
    for (let i = 0; i < 40; i++, frames++) hub.tick()
  })
  for (const t of Object.keys(types)) assert.ok(sent.has(t), 'never sent ' + t)
  assert.deepEqual(errors.filter((e) => /Fault in (message|campus|snapshot|leave)/.test(e)), [])
  assert.ok(hub.sessions.has(witness))
  assert.equal(snapshots, frames)
  for (const s of hub.sessions.values()) assert.ok(Number.isFinite(s.p.x) && Number.isFinite(s.p.y))
})
test('a handler or a campus that breaks only costs its own sender or campus', () => {
  const hub = new Hub(), a = socket(hub), b = socket(hub, { private: true })
  const room = (ws) => hub.sessions.get(ws)?.room
  const errors = quiet(() => {
    room(b).g.action = () => { throw Error('broken handler') }
    for (let i = 0; i < 5; i++) hub.message(b, { t: 'jump' })
    assert.ok(!hub.sessions.has(b), 'repeat offender is dropped')
    const c = socket(hub, { private: true })
    room(c).g.tick = () => { throw Error('broken campus') }
    const states = () => a.msgs.filter((m) => m.t === 'state').length, before = states()
    for (let i = 0; i < 101; i++) hub.tick()
    assert.equal(states() - before, 101)
    assert.ok(!hub.sessions.has(c), 'a campus that stays broken is closed')
    assert.equal(hub.rooms.size, 1)
  })
  // Said once per place, not once per failure.
  assert.equal(errors.filter((e) => e.startsWith('Fault in campus tick')).length, 1)
})
test('what the game itself sends gets through the door', () => {
  // The shapes each screen builds, including the spare and empty fields JSON leaves in them.
  const sent = [
    { t: 'join', name: 'A', look: 2, room: '', guest: '0f8b7c2e-1111-2222-3333-444455556666', party: null, private: false, match: null, start: 'lawn' },
    { t: 'input', x: 0.7, y: -0.7, run: false, up: 2, seq: 9 },
    { t: 'chat', text: 'hi', global: true }, { t: 'shove', look: 1.2 }, { t: 'summon' }, { t: 'answer', value: true }, { t: 'study', value: 12 },
    { t: 'emote', i: 7 }, { t: 'friend', id: 'ab12cd34', phone: true }, { t: 'crew', id: 'stall' }, { t: 'campus', room: 'ABC123' },
    { t: 'dress', id: 'hat-2', site: 'hat-2', key: 'hat', i: 2 }, { t: 'vote', id: 'palm', site: 'palm', i: null },
    { t: 'phone', op: 'host', title: 'Study break', site: 'home', wait: 5 }, { t: 'phone', op: 'vote', id: '3', v: -1 },
    { t: 'phone', op: 'yapReport', id: '3', reply: '4', i: null }, { t: 'phone', op: 'call', to: 'patrol', why: 'noise' }, { t: 'phone', op: 'snap', selfie: false },
    { t: 'match', op: 'option', key: 'level', i: 1 }, { t: 'match', op: 'act', type: 'shoot', id: 10000, angle: 1, power: 0.5, side: 0, follow: 0, pocket: -1 },
    { t: 'match', op: 'act', type: 'pose', beat: 3, pose: 1, offset: -0.02 }, { t: 'match', op: 'act', type: 'throw', x: 0.1, p: 0.8, at: 12.5 },
    { t: 'voice', on: true }, { t: 'talk', on: false }, { t: 'signal', to: 'ab12cd34', tag: '0f8b7c2e-1111-2222-3333-444455556666', reset: true },
    { t: 'signal', to: 'ab12cd34', tag: 'x', ice: { candidate: 'candidate:1 1 udp 1 192.0.2.1 9 typ host', sdpMid: '0', sdpMLineIndex: 0, usernameFragment: null } },
    { t: 'signal', to: 'ab12cd34', tag: 'x', sdp: { type: 'offer', sdp: 'v=0\r\n'.repeat(900) } },
  ]
  for (const m of sent) assert.ok(valid(JSON.parse(JSON.stringify(m))), JSON.stringify(m).slice(0, 80))
})
