import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { address } from '../server/address.js'
import { crowd } from '../client/core/world.js'

const client = (hub, ip, data = {}) => {
  const msgs = [], ws = { msgs, readyState: 1, bufferedAmount: 0, send: (s) => msgs.push(JSON.parse(s)), close: () => hub.leave(ws) }
  hub.message(ws, { t: 'join', name: 'x', ...data }, ip)
  return ws
}
const refusal = (ws) => ws.msgs.find((m) => m.t === 'reject')?.text

test('the crowd is placed once, and every campus gets its own copy', () => {
  const a = crowd(), started = performance.now(), b = crowd()
  assert.ok(performance.now() - started < 50)
  assert.deepEqual(a, b)
  a[0].x += 5
  a[0].home.y += 5
  assert.notDeepEqual([a[0].x, a[0].home.y], [b[0].x, b[0].home.y])
})
test('campuses are capped per address and in total, and closing one frees its place', () => {
  const hub = new Hub(undefined, undefined, undefined, { maxRooms: 4, roomsPerAddress: 2 })
  const mine = [client(hub, 'a', { private: true }), client(hub, 'a', { private: true })]
  assert.match(refusal(client(hub, 'a', { private: true })), /Too many private/)
  // Others on the same address can still play: open campus, or a friend's code.
  assert.equal(refusal(client(hub, 'a')), undefined)
  assert.equal(refusal(client(hub, 'a', { room: mine[0].msgs[0].room })), undefined)
  client(hub, 'b', { private: true })
  assert.match(refusal(client(hub, 'c', { private: true })), /server is full/)
  assert.equal(hub.rooms.size, 4)
  mine[1].close()
  assert.equal(refusal(client(hub, 'a', { private: true })), undefined)
})
test('the address behind a proxy is read only from a trusted hop', () => {
  const req = (peer, chain) => ({ socket: { remoteAddress: peer }, headers: chain ? { 'x-forwarded-for': chain } : {} })
  assert.equal(address(req('203.0.113.5', '198.51.100.1')), '203.0.113.5')
  assert.equal(address(req('10.0.0.2', '198.51.100.9, 198.51.100.1')), '198.51.100.1')
  assert.equal(address(req('::ffff:127.0.0.1')), '::ffff:127.0.0.1')
  assert.equal(address(req('203.0.113.5', '198.51.100.9, 198.51.100.1'), '2'), '198.51.100.9')
  assert.equal(address(req('10.0.0.2', '198.51.100.1'), '0'), '10.0.0.2')
})
