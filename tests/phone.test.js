import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { Game } from '../client/core/game.js'
import { clean, personal } from '../client/core/safety.js'
import { patrol, openHandset } from '../client/core/phone.js'
import { sites } from '../client/core/world.js'
import { dist } from '../client/core/config.js'
function campus(...ids) {
  const log = [], g = new Game((p, m) => log.push({ to: p.id, ...m }))
  const people = ids.map((id) => g.add(id, { name: 'Name ' + id }))
  const act = (p, op, rest) => g.action(p, { t: 'phone', op, ...rest })
  const see = (p, app, id) => {
    act(p, 'open', { app, id })
    g.tick(0.05)
    return log.findLast((m) => m.to === p.id && m.op === 'page')
  }
  return { g, log, people, act, see, notes: (p) => log.filter((m) => m.to === p.id && m.op === 'note'), tips: (p) => log.filter((m) => m.to === p.id && m.t === 'tip').map((m) => m.text) }
}
test('filter keeps ordinary words, stops slurs and dodges, and spots contact details', () => {
  for (const s of ['wish it', 'finish it', 'class hits', 'cocktail hour', 'shiitake', 'I will shoot you a text', 'assassin']) assert.equal(clean(s), s)
  for (const s of ['sHiT', 'f u c k', 'fuuuck', 'b1tch', '$h!t', 'kys', 'kill yourself']) assert.equal(clean(s), '', s)
  for (const s of ['text 480-555-0100', 'see x.com/me', 'me@asu.edu']) assert.ok(personal(s), s)
  assert.ok(!personal('meet at 10 30 in room 204'))
})
test('yap is anonymous on the wire, one vote each, with replies, hide and report', () => {
  const { g, log, people: [a, b, c], act, see } = campus('aaa', 'bbb', 'ccc')
  const reports = []
  g.report = (m) => reports.push(m)
  act(a, 'yap', { text: 'the squirrels unionized' })
  let y = see(b, 'yap').yaps.find((y) => y.text.includes('unionized'))
  act(b, 'vote', { id: y.id, v: 1 })
  act(b, 'vote', { id: y.id, v: 1 })
  act(a, 'vote', { id: y.id, v: 1 })
  act(b, 'reply', { id: y.id, text: 'solidarity' })
  act(a, 'reply', { id: y.id, text: 'nut-ional labor board' })
  g.time += 1
  const page = see(c, 'yap', y.id)
  assert.equal(page.yap.score, 1)
  assert.deepEqual(page.thread.map((r) => r.who), ['Anon 1', 'OP'])
  assert.ok(see(a, 'yap', y.id).yap.mine)
  for (const m of log.filter((m) => m.app === 'yap' && (m.op === 'page' || m.op === 'note'))) {
    const { to, ...sent } = m
    assert.ok(!/aaa|bbb|ccc|Name/.test(JSON.stringify(sent)), 'no identity in ' + JSON.stringify(sent))
  }
  act(c, 'yapHide', { id: y.id })
  g.time += 1
  assert.ok(!see(c, 'yap').yaps.some((q) => q.id === y.id))
  assert.ok(!c.blocks.size, 'hiding a yap must not reveal who wrote it')
  act(b, 'yapReport', { id: y.id })
  assert.equal(reports[0].target, 'aaa')
  g.time += 1
  assert.ok(!see(b, 'yap').yaps.some((q) => q.id === y.id))
  act(a, 'yapDelete', { id: y.id })
  act(b, 'yap', { text: 'call me 480 555 0100' })
  act(b, 'yap', { text: 'fuck this' })
  assert.ok(!g.phone.yaps.some((q) => q.by))
})
test('rate limits hold for yaps, messages and calls', () => {
  const { g, people: [a, b], act, tips } = campus('a', 'b')
  for (let i = 0; i < 5; i++) act(a, 'yap', { text: 'take ' + 'abcde'[i] })
  assert.equal(g.phone.yaps.filter((y) => y.by === 'a').length, 2)
  for (let i = 0; i < 20; i++) act(a, 'dm', { id: 'b', text: 'hey ' + i })
  assert.equal([...g.phone.threads.values()][0].list.length, 6)
  assert.ok(tips(a).some((t) => /Slow down/.test(t)))
  g.time += 60
  act(a, 'yap', { text: 'fresh' })
  assert.equal(g.phone.yaps[0].text, 'fresh')
})
test('messages reach anyone on campus, respect blocks and friends-only, and report real text', () => {
  const { g, people: [a, b], act, see, notes, tips } = campus('a', 'b')
  const reports = []
  g.report = (m) => reports.push(m)
  Object.assign(b, { x: sites.mill.x, y: sites.mill.y })
  act(a, 'dm', { id: 'b', text: 'taco run?' })
  assert.equal(notes(b).at(-1).text, 'taco run?')
  assert.equal(see(b, 'dm').threads[0].unread, 1)
  assert.equal(see(b, 'dm', 'a').list[0].text, 'taco run?')
  act(b, 'dmReport', { id: 'a' })
  assert.deepEqual(reports[0].text, ['taco run?'])
  g.action(a, { t: 'friend', id: 'b', phone: true })
  assert.deepEqual(b.requests, ['a'])
  act(b, 'friendsOnly', { on: true })
  act(a, 'dm', { id: 'b', text: 'hello?' })
  assert.match(tips(a).at(-1), /can’t be delivered/)
  act(b, 'close')
  g.action(b, { t: 'friend', id: 'a', phone: true })
  act(a, 'dm', { id: 'b', text: 'friends now' })
  assert.equal(notes(b).at(-1).text, 'friends now')
  b.blocks.add('a')
  const n = notes(b).length
  act(a, 'dm', { id: 'b', text: 'blocked' })
  assert.equal(notes(b).length, n)
})
test('party calendar: invite, RSVP, doors, teleport, host already inside, cleanup', () => {
  const { g, people: [a, b], act, see, notes, tips } = campus('a', 'b')
  act(a, 'host', { title: 'Lake disco', site: 'lake', wait: 2 })
  const e = see(b, 'party').events[0]
  assert.equal(e.title, 'Lake disco')
  act(b, 'rsvp', { id: e.id })
  act(b, 'go', { id: e.id })
  assert.match(tips(b).at(-1), /aren’t open/)
  g.time += 121
  g.tick(0.05)
  assert.match(notes(b).at(-1).text, /Doors are open/)
  act(b, 'go', { id: e.id })
  assert.ok(dist(b, sites.lake) < 8)
  assert.equal(g.snapshot(b).music, 1)
  act(b, 'cancel', { id: e.id })
  assert.equal(g.phone.events.length, 1)
  act(a, 'cancel', { id: e.id })
  assert.equal(g.phone.events.length, 0)
  act(a, 'host', { title: 'My place', site: 'home', wait: 0 })
  const home = g.phone.events[0]
  act(a, 'go', { id: home.id })
  const zone = a.zone
  assert.match(zone, /^party:/)
  act(a, 'go', { id: home.id })
  assert.equal(a.zone, zone, 'the host tapping Go again must not end the party')
  act(b, 'go', { id: home.id })
  assert.equal(b.zone, zone)
  g.remove(a)
  assert.equal(b.zone, '')
  assert.equal(g.phone.events.length + g.parties.size, 0)
})
test('crew: chat at any distance, eight at most, no strangers after leaving', async () => {
  const { joinCrew, leaveCrew } = await import('../client/core/phone.js')
  const { audible } = await import('../client/core/spatial.js')
  const { g, people, act, notes } = campus(...'abcdefghi')
  const [a, b, c] = people
  for (const p of people) joinCrew(g, p, 'CREWCODE')
  assert.equal(g.phone.crews.get('CREWCODE').ids.length, 8)
  assert.ok(!people[8].crew)
  Object.assign(b, { x: sites.mill.x, y: sites.mill.y, zone: 'lab' })
  assert.ok(audible(a, b))
  assert.ok(!audible(b, people[8]))
  act(a, 'crewSay', { text: 'regroup' })
  assert.equal(notes(b).at(-1).text, 'regroup')
  assert.equal(notes(people[8]).length, 0)
  assert.equal(g.snapshot(a).crew.length, 7)
  a.blocks.add('b')
  assert.ok(!audible(a, b))
  leaveCrew(g, c)
  assert.ok(!audible(c, b))
  g.remove(a)
  assert.equal(g.phone.crews.get('CREWCODE').ids.length, 6)
})
test('patrol: arrives where both players can see it, never fines, leaves, and minds its cart', () => {
  const { g, people: [a, b], act, log } = campus('a', 'b')
  act(a, 'call', { to: 'patrol', why: 'lost' })
  assert.equal(patrol(g).length, 2)
  const cash = [a.cash, b.cash]
  let seen = 0, arrived = 0
  for (let i = 0; i < 20 * 60 && g.phone.units.length; i++) {
    g.tick(0.05)
    const mine = g.snapshot(a).npcs.filter((n) => n.id.startsWith('patrol')), theirs = g.snapshot(b).npcs.filter((n) => n.id.startsWith('patrol'))
    if (mine.length && theirs.length) seen++
    if (g.phone.units[0]?.phase === 'scene') arrived ||= dist(patrol(g)[0], a) < 6 ? g.time : 0
  }
  assert.ok(seen > 100)
  assert.ok(arrived > 0 && arrived < 20, 'arrived at ' + arrived)
  assert.equal(g.phone.units.length, 0)
  assert.ok(!g.parked.some((v) => v.patrol))
  assert.deepEqual([a.cash, b.cash], cash)
  assert.ok(log.some((m) => m.t === 'chat' && m.id.startsWith('patrol')))
  // Steal the cart while they are busy.
  g.time += 400
  act(a, 'call', { to: 'patrol', why: 'lost' })
  for (let i = 0; i < 1200 && g.phone.units[0].phase !== 'scene'; i++) g.tick(0.05)
  const cart = g.phone.units[0].cart
  Object.assign(b, { x: cart.x, y: cart.y })
  g.action(b, { t: 'use' })
  g.tick(0.05)
  assert.equal(b.rental, cart)
  assert.ok(b.stars >= 3 && !a.stars)
  for (let i = 0; i < 400; i++) g.tick(0.05)
  assert.equal(g.phone.units.length, 0)
})
test('patrol: a prank caller only ever troubles themself', () => {
  const { g, people: [a, b], act } = campus('a', 'b')
  for (let i = 0; i < 3; i++) {
    g.phone.units.length = 0
    g.time += 45
    act(a, 'call', { to: 'patrol', why: 'squirrel' })
  }
  assert.equal(g.phone.units.length, 0)
  assert.equal(a.stars, 2)
  assert.equal(b.stars, 0)
})
test('patrol reaches every party spot', () => {
  for (const id of ['plaza', 'stage', 'mu', 'main', 'mill', 'GLVCC', 'lake', 'hill', 'stadium', 'dorm', 'loft']) {
    const { g, people: [a], act } = campus('a')
    Object.assign(a, { x: sites[id].x, y: sites[id].y })
    act(a, 'call', { to: 'patrol', why: 'escort' })
    for (let i = 0; i < 700 && g.phone.units[0]?.phase !== 'scene'; i++) g.tick(0.05)
    assert.equal(g.phone.units[0]?.phase, 'scene', id)
    for (let i = 0; i < 100; i++) g.tick(0.05)
    assert.ok(dist(patrol(g)[0], a) < 4, id + ' ' + dist(patrol(g)[0], a))
  }
})
test('blocks survive a rejoin, and bad phone messages are ignored', async () => {
  const { rememberBlock } = await import('../client/core/phone.js')
  const { g, people: [a, b], act } = campus('a', 'b')
  openHandset(g, b, 'guest-b')
  a.blocks.add('b')
  rememberBlock(g, a, b)
  g.remove(b)
  const again = g.add('b2', {})
  openHandset(g, again, 'guest-b')
  assert.ok(a.blocks.has('b2'))
  act(a, 'unblock', { i: 0 })
  assert.ok(!a.blocks.has('b2'))
  const odd = [undefined, null, 5, {}, [], 'x', '__proto__', NaN]
  for (const op of ['open', 'yap', 'vote', 'reply', 'yapReport', 'yapHide', 'yapDelete', 'dm', 'dmReport', 'host', 'rsvp', 'go', 'cancel', 'call', 'crewSay', 'crewLeave', 'friendsOnly', 'decline', 'unblock', 'nope'])
    for (const v of odd) act(a, op, { id: v, text: v, app: v, to: v, why: v, site: v, wait: v, title: v, i: v, v, on: v, reply: v })
  for (const v of odd) act(a, 'call', { to: 'patrol', why: v })
  g.tick(0.05)
})
test('the phone cannot place a real call', () => {
  const files = ['client/index.html', ...readdirSync('client').filter((f) => /^(phone|main|social)/.test(f)).map((f) => 'client/' + f), 'client/core/phone.js', 'client/core/patrol.js', 'client/core/phone-lines.js']
  for (const f of files) assert.ok(!/\b(tel|sms|facetime|callto|skype):/i.test(readFileSync(f, 'utf8')), f)
  assert.match(readFileSync('client/index.html', 'utf8'), /format-detection" content="telephone=no"/)
})

test('the Boards app shows the money earned on this campus, best first, and the all-time list from a server', () => {
  const { g, people: [a, b], see } = campus('aaa', 'bbb')
  assert.deepEqual(see(a, 'boards').campus, [])
  g.winners.set(a.id, { name: a.name, score: 40 })
  g.winners.set(b.id, { name: b.name, score: 90 })
  g.time += 1
  assert.deepEqual(see(a, 'boards').campus.map((r) => r.score), [90, 40])
  assert.equal(see(a, 'boards').all, null)
  g.best = () => [{ name: 'Old Hand', score: 500 }]
  g.time += 1
  assert.deepEqual(see(a, 'boards').all, [{ name: 'Old Hand', score: 500 }])
})
