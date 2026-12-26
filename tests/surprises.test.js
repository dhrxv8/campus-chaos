import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { startStorm, inhale, squeaky, swapCoffee, ready, shouting, catchUp, HELIUM } from '../client/core/surprises.js'
import { REPEAT } from '../client/core/surprise-timer.js'
import { rating, library, LOUD } from '../client/library.js'
import { sites } from '../client/core/world.js'
function campus(...ids) {
  const log = [], g = new Game((p, m) => log.push({ to: p.id, ...m }))
  g.phone.nextStorm = Infinity
  const people = ids.map((id) => g.add(id, { name: 'Name ' + id }))
  const act = (p, op, rest) => g.action(p, { t: 'phone', op, ...rest })
  const run = (s) => { for (let i = 0; i < s * 5; i++) g.tick(0.2) }
  const got = (p, op) => log.filter((m) => m.to === p.id && m.op === op)
  const mail = (p) => { act(p, 'open', { app: 'mail' }); g.tick(0.3); return got(p, 'page').at(-1) }
  return { g, log, people, act, run, got, mail }
}
test('reply-all storm: replying makes it worse, not replying is rewarded, then it ends', () => {
  const { g, people: [a, b, c], act, run, got, mail } = campus('a', 'b', 'c')
  act(a, 'mailAll', { i: 0 })
  run(2)
  assert.equal(got(b, 'note')[0].title, 'Name a')
  assert.equal(got(a, 'note').length, 0, 'no alert about your own email')
  act(b, 'mailReply', { i: 0 })
  act(b, 'mailReply', { i: 0 })
  act(b, 'mailReply', { i: 99 })
  run(3)
  const page = mail(c)
  assert.equal(page.mails.filter((m) => m.who === 'Name b').length, 1)
  assert.ok(page.mails.some((m) => /Name b/.test(m.text)), 'the campus snaps back')
  act(c, 'mailAll', { i: 1 })
  assert.equal(mail(c).subject, page.subject, 'one storm at a time')
  run(70)
  assert.equal(mail(a).live, false)
  assert.equal(got(a, 'note').at(-1).title, 'You did this')
  assert.equal(got(b, 'note').at(-1).title, 'It’s over')
  assert.equal(got(c, 'note').at(-1).title, 'Certificate of Restraint')
  act(b, 'mailAll', { i: 0 })
  assert.equal(mail(b).live, false, 'the server needs a rest')
})
test('surprises skip matches, missions and anyone surprised in the last ten minutes', () => {
  const { g, people: [a, b, c], run, got } = campus('a', 'b', 'c')
  a.zone = 'game:ABCD'
  b.task = { i: 0 }
  assert.ok(!ready(g, a) && !ready(g, b) && ready(g, c))
  startStorm(g)
  assert.deepEqual([...g.phone.storm.to], ['c'])
  assert.ok(!ready(g, c))
  g.time += REPEAT + 1
  assert.ok(ready(g, c))
  assert.equal(got(a, 'note').length, 0)
})
test('blocked people never see each other in a storm', () => {
  const { people: [a, b], act, run, got, mail } = campus('a', 'b')
  b.blocks.add('a')
  act(a, 'mailAll', { i: 0 })
  run(2)
  act(a, 'mailReply', { i: 1 })
  run(4)
  assert.ok(!JSON.stringify([mail(b), got(b, 'note')]).includes('Name a'))
})
test('library: three warnings, then outside for a moment', () => {
  const { g, log, people: [a, b], act, run, got } = campus('a', 'b')
  act(a, 'loud')
  assert.equal(got(a, 'shh').length, 0, 'needs a microphone')
  a.voice = true
  act(a, 'loud')
  assert.equal(got(a, 'shh').length, 0, 'only in the library')
  a.zone = b.zone = 'hayden'
  act(a, 'loud'); act(a, 'loud')
  assert.equal(got(a, 'shh').length, 1)
  assert.equal(got(b, 'shh').length, 1)
  run(4); act(a, 'loud'); run(4); act(a, 'loud')
  assert.equal(got(a, 'shh').at(-1).stage, 3)
  assert.equal(a.zone, '')
  Object.assign(a, { x: sites.hayden.x, y: sites.hayden.y })
  g.action(a, { t: 'use' })
  assert.equal(a.zone, '')
  assert.match(log.findLast((m) => m.to === 'a' && m.t === 'tip').text, /more seconds/)
  assert.equal(b.zone, 'hayden')
})
test('typing in capitals counts as shouting', () => {
  assert.ok(shouting('WHERE IS MY CHARGER') && !shouting('OK') && !shouting('Hello THERE friend') && !shouting('123456789'))
  const { g, people: [a], got } = campus('a')
  a.zone = 'hayden'
  g.action(a, { t: 'chat', text: 'WHERE IS MY CHARGER' })
  assert.equal(got(a, 'shh').length, 1)
})
test('the shush meter sends one word and never a level', () => {
  const sent = [], el = { style: { setProperty() {} }, classList: { toggle() {} }, children: [{}, {}, {}] }
  globalThis.document = { createElement: () => el, querySelector: () => ({ append() {} }) }
  const watch = library((t, m) => sent.push([t, m])), voice = { stream: {}, level: LOUD * 2 }
  watch('mu', voice, 0); watch('mu', voice, 9000)
  assert.equal(sent.length, 0)
  watch('hayden', voice, 10000); watch('hayden', voice, 10300)
  assert.equal(sent.length, 0, 'a cough is fine')
  watch('hayden', voice, 10500); watch('hayden', voice, 10600)
  assert.deepEqual(sent, [['phone', { op: 'loud' }]])
  assert.equal(rating(0), 'Silent. Suspicious.')
  delete globalThis.document
})
test('helium: ordered, shared with everyone but blocked people, and it wears off', () => {
  const { g, people: [a, b, c], act, run, got } = campus('a', 'b', 'c')
  c.blocks.add('a')
  const cash = a.cash
  act(a, 'call', { to: 'boba' })
  assert.equal(a.cash, cash - 6)
  assert.ok(squeaky(g, a))
  assert.deepEqual([got(b, 'helium')[0].id, got(b, 'helium')[0].seconds, got(c, 'helium').length], ['a', HELIUM, 0])
  act(a, 'call', { to: 'boba' })
  assert.equal(a.cash, cash - 6)
  run(5)
  catchUp(g, b)
  assert.ok(got(b, 'helium').at(-1).seconds < HELIUM)
  run(HELIUM)
  assert.equal(got(b, 'helium').at(-1).seconds, 0)
  // Something else on campus may have surprised them meanwhile, and one clock covers it all.
  g.phone.handsets.get('a').surprised = g.time
  assert.ok(!swapCoffee(g, a, 0))
  g.phone.handsets.get('a').surprised = undefined
  assert.ok(!swapCoffee(g, a, 0.9))
  assert.ok(swapCoffee(g, a, 0))
  a.zone = 'game:ABCD'
  g.tick(0.1)
  assert.equal(got(b, 'helium').at(-1).seconds, 0, 'matches start with normal voices')
})
