import {SPAWN} from '../client/core/config.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { unpack } from '../client/core/wire.js'
import { Hub } from '../server/hub.js'
export function socket(hub, data = {}) {
  const cache = {},
    msgs = [],
    ws = {
      msgs,
      send: (s) => {
        const m = JSON.parse(s)
        msgs.push(m.t === 'state' ? unpack(m, cache) : m)
      },
      bufferedAmount: 0,
      readyState: 1,
      close: () => hub.leave(ws),
    }
  hub.message(ws, { t: 'join', name: 'Guest', ...data }, String(hub.sessions.size))
  return ws
}
test('cap, invitations, interest, chat, disconnect cleanup', () => {
  const h = new Hub(),
    a = socket(h, { name: 'sHiT' }),
    code = a.msgs[0].room,
    b = socket(h, { room: code })
  for (let i = 0; i < 49; i++) socket(h)
  assert.equal(h.rooms.size, 2)
  assert.equal(socket(h, { room: code }).msgs[0].t, 'reject')
  const p = h.sessions.get(a).p
  assert.equal(p.name, 'Guest')
  h.message(a, { t: 'input', x: 10, y: 0, seq: 1 })
  h.tick()
  assert.ok(p.x < SPAWN.x+.052 && p.x > SPAWN.x)
  h.message(a, { t: 'chat', text: 'hello' })
  h.message(a, { t: 'chat', text: 'spam' })
  assert.equal(b.msgs.at(-1).text, 'hello')
  p.x = 2
  p.y = 83
  h.tick()
  assert.equal(
    b.msgs.at(-1).players.some((q) => q.id === p.id),
    false,
  )
  h.message(b, { t: 'chat', text: 'hello' })
  assert.equal(a.msgs.at(-1).t, 'state')
  for (const ws of h.sessions.keys()) ws.close()
  assert.equal(h.rooms.size, 0)
})
test('symmetric 8-peer limit, signal gating, private rooms, guest moderation', () => {
  const reports = [],
    h = new Hub((m) => reports.push(m)),
    sockets = Array.from({ length: 12 }, (_, i) => socket(h, { guest: 'guest-1234567890' + i }))
  const sessions = [...h.sessions.values()]
  for (const w of sockets) h.message(w, { t: 'voice', on: true })
  for (const s of sessions) {
    assert.ok(s.peers.length <= 8)
    for (const id of s.peers) assert.ok(s.room.clients.get(id).peers.includes(s.p.id))
  }
  const a = sessions[0],
    b = a.room.clients.get(a.peers[0]),
    signal = { t: 'signal', sdp: { type: 'offer', sdp: 'v=0' }, tag: '123', to: b.p.id }
  h.message(a.ws, signal)
  assert.equal(b.ws.msgs.at(-1).t, 'signal')
  b.p.zone = 'lab'
  const count = b.ws.msgs.length
  h.message(a.ws, signal)
  assert.equal(b.ws.msgs.length, count)
  for (let j = 0; j < 3; j++) h.tick()
  assert.deepEqual(b.peers, [])
  b.p.zone = ''
  h.message(a.ws, { t: 'block', id: b.p.id })
  h.tick()
  assert.ok(!b.ws.msgs.at(-1).players.some((p) => p.id === a.p.id))
  h.message(a.ws, { t: 'report', id: b.p.id })
  assert.equal(reports.length, 1)
  h.message(b.ws, { t: 'kick', id: a.p.id })
  assert.ok(h.sessions.has(a.ws))
  // Nobody owns the open campus, so the first person in cannot remove strangers.
  h.message(a.ws, { t: 'ban', id: b.p.id })
  assert.ok(h.sessions.has(b.ws))
})
test('public actor reuse respects each recipient and expires between ticks', () => {
  const h = new Hub(),
    a = socket(h),
    b = socket(h),
    c = socket(h)
  const p = h.sessions.get(a).p
  h.message(b, { t: 'block', id: p.id })
  const find = (s) => s.msgs.at(-1).players.find((q) => q.id === p.id)
  h.tick()
  const before = find(c)
  assert.ok(before && !('cash' in before))
  assert.equal(find(b), undefined)
  h.message(a, { t: 'input', x: 1, y: 0 })
  h.tick()
  assert.ok(find(c).x > before.x)
  assert.equal(find(b), undefined)
  p.zone = 'lab'
  h.tick()
  assert.equal(find(c), undefined)
  for (const ws of [a, b, c]) ws.close()
})
test('the place you chose on the start screen reaches the server', async () => {
  const { readFile } = await import('node:fs/promises')
  assert.match(await readFile(new URL('../client/network.js', import.meta.url), 'utf8'), /start: profile\.start/)
})
