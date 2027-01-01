import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { unpack } from '../client/core/wire.js'
import { Hub } from '../server/hub.js'
import { ballot } from '../server/ballot.js'
import { sharedYaps, pages } from '../server/pages.js'
import { houses, houseName, blurbs, monthOf, monthEnds, tally } from '../client/core/houses.js'
import { sites } from '../client/core/world.js'
import { frameBox, verdict, clock } from '../client/camera.js'
const dir = () => mkdtempSync(join(tmpdir(), 'chaos-'))
function guest(hub, id, data = {}) {
  const cache = {}, msgs = [], ws = { msgs, identity: id, readyState: 1, bufferedAmount: 0, close: () => hub.leave(ws), send: (s) => { const m = JSON.parse(s); msgs.push(m.t === 'state' ? unpack(m, cache) : m) } }
  hub.message(ws, { t: 'join', name: 'Guest ' + id, ...data }, '10.0.0.1')
  ws.phone = (op, rest) => hub.message(ws, { t: 'phone', op, ...rest })
  ws.page = (app, x) => { ws.phone('open', { app, id: x }); for (let i = 0; i < 8; i++) hub.tick(); return msgs.findLast((m) => m.op === 'page' && m.app === app) }
  ws.tips = () => msgs.filter((m) => m.t === 'tip').map((m) => m.text)
  return ws
}
function setup(clock) {
  const d = dir(), votes = ballot(d, clock), shared = sharedYaps(d), db = { top: () => [{ name: '<b>Al</b>', score: 1200 }], record() {} }
  const hub = new Hub(() => {}, db, undefined, { ballot: votes, shared }), route = pages({ ballot: votes, shared, db }, false)
  const get = (url, over = {}) => {
    const r = { status: 0, headers: {}, body: '' }
    const hit = route({ url, method: 'GET', headers: { host: 'localhost:3240', ...over.headers }, socket: { remoteAddress: over.from || '127.0.0.1' } }, { writeHead: (s, h) => { r.status = s; r.headers = h }, end: (b) => (r.body = b) })
    return hit ? r : null
  }
  return { d, hub, votes, shared, get }
}
test('27 invented houses all exist on the map and have a joke', () => {
  assert.equal(houses.length, 27)
  for (const h of houses) assert.ok(sites[h] && houseName(h) && blurbs[h], h)
})
test('months follow Arizona time and ties go to the first to get there', () => {
  assert.equal(monthOf(Date.UTC(2027, 0, 1, 6, 59)), '2026-12')
  assert.equal(monthOf(Date.UTC(2027, 0, 1, 7)), '2027-01')
  assert.equal(monthEnds(Date.UTC(2026, 11, 25)), Date.UTC(2027, 0, 1, 7))
  assert.deepEqual(tally({ a: { house: 'GLV09', at: 5 }, b: { house: 'GLV02', at: 9 } }).slice(0, 2).map((r) => r.id), ['GLV09', 'GLV02'])
})
test('one vote per guest, changeable, saved without identities, and a new month crowns the winner once', () => {
  const d = dir()
  let now = Date.UTC(2026, 11, 25)
  const v = ballot(d, () => now)
  assert.ok(v.vote('ann', 'GLV07') && v.vote('ann', 'GLV24') && v.vote('bob', 'GLV24'))
  assert.ok(!v.vote('ann', '__proto__') && !v.vote('ann', 'plaza') && !v.vote(null, 'GLV01'))
  assert.equal(v.standing('ann').total, 2)
  assert.equal(v.standing('ann').mine, 'GLV24')
  assert.equal(v.standing('cat').mine, null)
  v.flush()
  assert.doesNotMatch(readFileSync(join(d, 'houses.json'), 'utf8'), /ann|bob/)
  now = Date.UTC(2027, 0, 2)
  const later = ballot(d, () => now)
  assert.deepEqual(later.fresh(), { month: '2026-12', id: 'GLV24', votes: 2 })
  assert.equal(later.fresh(), null)
  assert.equal(later.champion(), 'GLV24')
  assert.equal(later.standing('ann').total, 0)
  rmSync(d, { recursive: true })
})
test('votes count across campuses, and only for guests with a cookie', () => {
  const { hub } = setup(), a = guest(hub, 'aaa'), b = guest(hub, 'bbb', { private: true }), c = guest(hub, null)
  a.phone('houseVote', { id: 'GLV16' })
  b.phone('houseVote', { id: 'GLV16' })
  c.phone('houseVote', { id: 'GLV16' })
  assert.equal(a.page('houses').list[0].votes, 2)
  assert.equal(a.page('houses').mine, 'GLV16')
  assert.match(c.tips().at(-1), /cookies/)
})
test('a shared yap gets a page that is safe, anonymous, follows edits and comes down', () => {
  const { hub, get } = setup(), a = guest(hub, 'aaa'), b = guest(hub, 'bbb', { room: a.msgs[0].room })
  a.phone('yap', { text: '<script>alert(1)</script> & tacos' })
  const id = b.page('yap').yaps.find((y) => /tacos/.test(y.text)).id
  assert.equal(get('/yap').body.includes('tacos'), false)
  b.phone('yapShare', { id })
  const { path } = b.msgs.findLast((m) => m.op === 'link')
  let r = get(path)
  assert.equal(r.status, 200)
  assert.ok(r.body.includes('&#60;script&#62;') && !r.body.includes('<script'))
  assert.match(r.headers['Content-Security-Policy'], /default-src 'none'/)
  assert.ok(!r.body.includes('Guest') && !r.body.includes('aaa'))
  b.phone('reply', { id, text: 'extra salsa' })
  assert.match(get(path).body, /extra salsa/)
  assert.match(get('/yap').body, /tacos/)
  a.phone('yapDelete', { id })
  assert.equal(get(path).status, 404)
})
test('the author can take pages down after the campus has closed', () => {
  const { hub, get } = setup(), a = guest(hub, 'aaa')
  a.phone('yap', { text: 'my roommate is three raccoons' })
  a.phone('yapShare', { id: a.page('yap').yaps.find((y) => y.mine).id })
  const { path } = a.msgs.findLast((m) => m.op === 'link')
  a.close()
  assert.equal(get(path).status, 200)
  guest(hub, 'zzz').phone('unshare')
  assert.equal(get(path).status, 200)
  guest(hub, 'aaa').phone('unshare')
  assert.equal(get(path).status, 404)
})
test('a page taken down stays down when another campus still has the yap', () => {
  const { hub, get } = setup(), b = guest(hub, 'aaa'), reader = guest(hub, 'bbb', { room: b.msgs[0].room })
  b.phone('yap', { text: 'the elevator knows my name' })
  const id = b.page('yap').yaps.find((y) => y.mine).id
  b.phone('yapShare', { id })
  const { path } = b.msgs.findLast((m) => m.op === 'link')
  while ([...hub.rooms.values()].filter((r) => !r.private).length < 2) guest(hub, 'fill' + Math.random())
  // The author leaves, someone else takes the free spot, and they turn up on the other campus.
  b.close()
  guest(hub, 'fill-in')
  const other = guest(hub, 'aaa')
  assert.notEqual(other.msgs[0].room, b.msgs[0].room)
  other.phone('unshare')
  assert.equal(get(path).status, 404)
  reader.phone('reply', { id, text: 'it told me too' })
  assert.equal(get(path).status, 404)
  // Sharing it again on purpose makes a new page.
  reader.phone('yapShare', { id })
  const again = reader.msgs.findLast((m) => m.op === 'link').path
  assert.notEqual(again, path)
  assert.equal(get(again).status, 200)
})
test('three reports take a page down', () => {
  const { hub, get } = setup(), a = guest(hub, 'aaa'), room = a.msgs[0].room
  a.phone('yap', { text: 'free parking behind the gym' })
  const id = a.page('yap').yaps.find((y) => y.mine).id
  a.phone('yapShare', { id })
  const { path } = a.msgs.findLast((m) => m.op === 'link')
  for (const n of ['r1', 'r2', 'r3']) {
    assert.equal(get(path).status, 200)
    guest(hub, n, { room }).phone('yapReport', { id })
  }
  assert.equal(get(path).status, 404)
})
test('when a month ends every campus hears the winner and newcomers see the crown', () => {
  let now = Date.UTC(2026, 11, 31)
  const { hub } = setup(() => now), a = guest(hub, 'aaa'), b = guest(hub, 'bbb', { private: true })
  assert.equal(a.msgs[0].champion, null)
  a.phone('houseVote', { id: 'GLV19' })
  now = Date.UTC(2027, 0, 1, 8)
  for (let i = 0; i < 220; i++) hub.tick()
  for (const w of [a, b]) {
    assert.deepEqual(w.msgs.filter((m) => m.t === 'champion'), [{ t: 'champion', id: 'GLV19' }])
    assert.ok(w.msgs.some((m) => /Lambda Lambda Llama is house of the month/.test(JSON.stringify(m))))
  }
  assert.equal(a.page('houses').last.id, 'GLV19')
  assert.equal(guest(hub, 'ccc').msgs[0].champion, 'GLV19')
})
test('no real chapter name reaches the game', () => {
  for (const h of houses) {
    assert.equal(sites[h].name, houseName(h))
    assert.ok(sites[h].info.startsWith(houseName(h)))
  }
})
test('private campus yaps never reach the web', () => {
  const { hub, get } = setup(), a = guest(hub, 'aaa', { private: true })
  a.phone('yap', { text: 'secret taco stash' })
  a.phone('yapShare', { id: a.page('yap').yaps.find((y) => y.mine).id })
  assert.ok(!a.msgs.some((m) => m.op === 'link'))
  assert.ok(!get('/yap').body.includes('stash'))
})
test('pages answer only on this computer until launch, and rankings escape names', () => {
  const { get } = setup()
  assert.equal(get('/rankings').status, 200)
  assert.ok(get('/rankings').body.includes('&#60;b&#62;Al'))
  assert.equal(get('/rankings', { from: '192.168.1.20' }).status, 404)
  assert.equal(get('/rankings', { headers: { 'x-forwarded-for': '9.9.9.9' } }).status, 404)
  assert.equal(get('/rankings', { headers: { host: 'evil.example' } }).status, 404)
  assert.equal(get('/yap/constructor').status, 404)
  assert.equal(get('/rankingsx'), null)
})
test('taking a photo tells bystanders but never sends the picture', () => {
  const { hub } = setup(), a = guest(hub, 'aaa'), b = guest(hub, 'bbb', { room: a.msgs[0].room })
  for (let i = 0; i < 30; i++) a.phone('snap', { selfie: true, blob: 'x'.repeat(50) })
  const flashes = b.msgs.filter((m) => m.op === 'flash')
  assert.equal(flashes.length, 5)
  assert.deepEqual(Object.keys(flashes[0]).sort(), ['id', 'op', 't'])
})
test('camera frame fits every screen and always has something to say', () => {
  for (const [w, h] of [[1280, 800], [390, 780], [780, 390], [2560, 1300]]) {
    const b = frameBox(w, h)
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= w && b.y + b.h <= h - 60, w + 'x' + h)
  }
  for (const people of [0, 1, 2, 9]) for (const selfie of [true, false]) for (const stars of [0, 2]) assert.ok(verdict({ people, selfie, stars, vehicle: 0, hour: 12, zone: '' }))
  assert.equal(clock(0.5), '12:30 AM')
  assert.equal(clock(13.25), '1:15 PM')
})
