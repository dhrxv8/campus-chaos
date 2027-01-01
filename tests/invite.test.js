import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { blocked } from '../client/geo/navigation.js'
import { TICK, dist } from '../client/core/config.js'
import { socket } from './socket.js'

const session = (hub, ws) => hub.sessions.get(ws)
const code = (ws) => ws.msgs.findLast((m) => m.t === 'welcome').room
const minutes = (hub, n) => (hub.frame += n * 60 * TICK)

for (const secret of [true, false])
  test((secret ? 'a private' : 'an open') + ' invite still works ten minutes after everyone left', () => {
    const hub = new Hub(), host = socket(hub, { private: secret }), link = code(host)
    host.close()
    assert.equal(hub.rooms.size, 0)
    minutes(hub, 10)
    const late = socket(hub, { room: link })
    assert.equal(code(late), link)
    assert.equal(session(hub, late).room.private, secret)
    late.close()
    minutes(hub, 12)
    assert.equal(socket(hub, { room: link }).msgs[0].t, 'reject')
  })
test('a removal from a private campus outlasts the campus emptying', () => {
  const hub = new Hub(), host = socket(hub, { private: true }), link = code(host)
  const guest = 'guest-abcdefghijklmnop', pest = socket(hub, { room: link, guest })
  hub.message(host, { t: 'ban', id: session(hub, pest).p.id })
  host.close()
  assert.equal(socket(hub, { room: link, guest }).msgs[0].t, 'reject')
})
test('a friend who joins by invite appears beside the host, on free ground', () => {
  const hub = new Hub(), host = socket(hub, { private: true, start: 'lawn' }), p = session(hub, host).p
  Object.assign(p, { x: 876, y: 1100 })
  const friend = socket(hub, { room: code(host), start: 'lawn' }), q = session(hub, friend).p
  assert.ok(dist(p, q) < 5, 'near, at ' + dist(p, q).toFixed(1) + ' tiles')
  assert.ok(!blocked(q))
  // Without an invite you start where you always did.
  const solo = socket(hub, { start: 'lawn' })
  assert.ok(dist(p, session(hub, solo).p) > 20)
})
test('a crew invite leads to the crew, and survives the crew breaking up', () => {
  const hub = new Hub(), a = socket(hub), b = socket(hub)
  hub.message(b, { t: 'campus', crew: true })
  const p = session(hub, b).p, crew = p.crew
  Object.assign(p, { x: 876, y: 1100 })
  const c = socket(hub, { room: crew })
  assert.equal(session(hub, c).p.crew, crew)
  assert.ok(dist(p, session(hub, c).p) < 5)
  b.close()
  c.close()
  const d = socket(hub, { room: crew })
  assert.equal(code(d), code(a))
  assert.equal(session(hub, d).p.crew, crew)
})
