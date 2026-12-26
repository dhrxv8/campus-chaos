import { rested, startle } from '../client/core/surprise-timer.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { socket } from './network.test.js'
const welcome = (ws) => ws.msgs.findLast((m) => m.t === 'welcome')
const guest = (n) => 'guest-1234567890' + n
test('a private campus is never matched, needs its code, and shares a crew', () => {
  const h = new Hub(), a = socket(h, { private: true, guest: guest(1) }), code = welcome(a).room
  assert.match(code, /^[A-HJKMNP-Z2-9]{8}$/)
  assert.ok(welcome(a).private)
  const strangers = Array.from({ length: 60 }, () => socket(h))
  assert.ok(strangers.every((s) => welcome(s).room !== code && !welcome(s).private))
  const b = socket(h, { room: code.slice(0, 4).toLowerCase() + '-' + code.slice(4), guest: guest(2) })
  assert.equal(welcome(b).room, code)
  assert.equal(h.sessions.get(b).p.crew, code)
  h.tick()
  assert.equal(a.msgs.at(-1).crew.length, 1)
  assert.equal(socket(h, { room: 'WRONGONE' }).msgs[0].t, 'reject')
  // The owner can remove someone, from this campus only.
  const id = h.sessions.get(b).p.id
  h.message(b, { t: 'ban', id: h.sessions.get(a).p.id })
  assert.ok(h.sessions.has(a))
  h.message(a, { t: 'ban', id })
  assert.ok(!h.sessions.has(b))
  assert.equal(socket(h, { room: code, guest: guest(2) }).msgs[0].t, 'reject')
  assert.equal(welcome(socket(h, { guest: guest(2) })).private, false)
})
test('switching campus keeps progress and the connection, and a crew code gathers friends', () => {
  const h = new Hub(), a = socket(h, { guest: guest(1) }), b = socket(h, { guest: guest(2) }), open = welcome(a).room
  h.sessions.get(b).p.cash = 321
  h.message(a, { t: 'campus', private: true })
  const code = welcome(a).room
  assert.notEqual(code, open)
  h.message(b, { t: 'campus', room: 'NOPE1234' })
  assert.equal(b.msgs.at(-1).op, 'oops')
  assert.equal(h.sessions.get(b).room.code, open)
  startle(h.sessions.get(b).room.g, h.sessions.get(b).p, 'show')
  h.message(b, { t: 'campus', room: code })
  assert.equal(welcome(b).room, code)
  assert.ok(!rested(h.sessions.get(b).room.g, h.sessions.get(b).p), 'a new campus does not reset the surprise timer')
  assert.equal(h.sessions.get(b).p.cash, 321)
  assert.ok(!h.rooms.has(open))
  h.tick()
  assert.equal(b.msgs.at(-1).players.length, 1)
  h.message(a, { t: 'campus' })
  h.message(a, { t: 'campus', crew: true })
  const crew = h.sessions.get(a).p.crew
  h.message(b, { t: 'campus', room: crew })
  assert.equal(h.sessions.get(b).room, h.sessions.get(a).room)
  assert.equal(h.sessions.get(b).p.crew, crew)
  assert.equal(h.rooms.size, 1)
})
test('crew voice links across the map, and a block cuts it', () => {
  const h = new Hub(), a = socket(h, { private: true, guest: guest(1) }), code = welcome(a).room
  const b = socket(h, { room: code, guest: guest(2) }), A = h.sessions.get(a), B = h.sessions.get(b)
  B.p.x = 430; B.p.y = 250
  for (const w of [a, b]) h.message(w, { t: 'voice', on: true })
  assert.deepEqual(A.peers, [B.p.id])
  h.message(a, { t: 'signal', to: B.p.id, tag: 't', sdp: { type: 'offer', sdp: 'v=0' } })
  assert.equal(b.msgs.at(-1).t, 'signal')
  h.message(a, { t: 'block', id: B.p.id })
  assert.deepEqual(A.peers, [])
  const n = b.msgs.length
  h.message(a, { t: 'signal', to: B.p.id, tag: 't', sdp: { type: 'offer', sdp: 'v=0' } })
  assert.equal(b.msgs.length, n)
})
test('crew-only microphone gives strangers no track', async () => {
  const { Voice } = await import('../client/voice.js')
  const v = new Voice(() => {}), sent = {}
  const peer = (id) => ({ pc: { getSenders: () => [{ replaceTrack: async (t) => { sent[id] = t } }] }, sending: true })
  v.track = { enabled: false }
  v.people.set('mate', peer('mate')).set('stranger', peer('stranger'))
  v.crewOnly = true
  v.crew([{ id: 'mate' }], 'CODE')
  assert.equal(sent.stranger, null)
  assert.ok(!('mate' in sent))
  v.crewOnly = false
  v.crew([{ id: 'mate' }], 'CODE')
  assert.equal(sent.stranger, v.track)
})
