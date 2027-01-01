import './no-errand.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { arcadeTick, games } from '../client/core/arcade.js'
import { socket } from './socket.js'
const last = (ws) => ws.msgs.findLast((m) => m.t === 'state')
const run = (hub, seconds, until) => { for (let i = 0; i < seconds * 20; i++) { hub.tick(); if (until?.()) return true } return !until }
const say = (hub, ws, op, data = {}) => hub.message(ws, { t: 'match', op, ...data })
const room = (hub) => [...hub.rooms.values()][0]

for (const id of Object.keys(games)) {
  test(id + ': idle solo finishes without paying and rematches through the wire', () => {
    const hub = new Hub(), a = socket(hub)
    say(hub, a, 'create', { game: id, solo: true })
    hub.tick()
    const s = last(a)
    assert.equal(s.match.phase, 'play')
    assert.ok(s.me.zone.startsWith('game:'))
    assert.ok(s.match.seats.length >= games[id].seats[0])
    const { cash, score, aura } = s.me
    assert.ok(run(hub, 1500, () => last(a).match.phase === 'done'), 'an idle player must never stall a match')
    const r = last(a).match.result
    assert.ok(r.winners.length && r.headline)
    assert.equal(r.places.length, last(a).match.seats.length)
    assert.equal(last(a).me.cash, cash)
    assert.equal(last(a).me.score, score)
    assert.equal(last(a).me.aura, aura)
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

const idOf = (ws) => ws.msgs.find((m) => m.t === 'welcome').id
const pair = () => { const hub = new Hub(); return [hub, socket(hub, { name: 'Ann' }), socket(hub, { name: 'Bob' })] }

// Advance only the match clock for payout tests. Pose input still goes through the normal action path.
function poseRound(hub, players) {
  const g = room(hub).g, m = [...g.matches.values()][0]
  g.time += 5
  arcadeTick(g, 0)
  assert.equal(m.play.phase, 'round')
  const { chart } = m.play, beat = chart.beats.findIndex((b) => !b.k), b = chart.beats[beat]
  g.time = chart.t0 + b.t * chart.spb
  for (const [ws, correct] of players)
    say(hub, ws, 'act', { type: 'pose', beat, pose: correct ? b.p : (b.p + 1) % 4, offset: 0 })
  return { g, m }
}
function finishArcade(g, m, perfectPlayer) {
  for (let i = 0; i < 6000 && m.phase === 'play'; i++) {
    g.time += .05
    arcadeTick(g, .05)
    if (perfectPlayer && m.play.phase === 'round') {
      const { chart } = m.play
      for (const [beat, b] of chart.beats.entries()) {
        const at = chart.t0 + b.t * chart.spb
        if (b.k !== 1 && !m.memo.done[0][beat] && g.time >= at && g.time < at + .05)
          g.action(perfectPlayer, { t: 'match', op: 'act', type: 'pose', beat, pose: b.p, offset: 0 })
      }
    }
  }
  assert.equal(m.phase, 'done')
}
const balances = (p) => ({ cash: p.cash, score: p.score, aura: p.aura })

test('each game recognizes a valid playing action and ignores junk and setup input', () => {
  for (const game of Object.keys(games)) {
    const hub = new Hub(), a = socket(hub, { guest: 'a'.repeat(20) })
    say(hub, a, 'create', { game, solo: true })
    const g = room(hub).g, m = [...g.matches.values()][0], s = m.seats[0]
    let input
    for (let n = 0; n < 10000 && !input; n++) {
      const p = m.play
      if (game === 'golf' && p.phase === 'aim' && m.turn?.seat === 0) input = { type: 'putt', angle: 0, power: .7 }
      if (game === 'pool' && p.phase === 'aim' && p.seat === 0) input = { type: 'shoot', id: p.id, angle: 0, power: .7, pocket: -1 }
      if (game === 'pong' && p.stage === 'aim' && p.seat === 0 && g.time >= p.since) input = { type: 'throw', x: .1, p: .7, at: g.time }
      if (game === 'hoops' && p.phase === 'aim' && p.seat === 0 && g.time >= p.since) input = { type: 'aim', id: p.id, at: g.time }
      if (game === 'mogoff' && p.phase === 'round') {
        const beat = p.chart.beats.findIndex((b) => !b.k), b = p.chart.beats[beat]
        const at = p.chart.t0 + b.t * p.chart.spb
        if (g.time >= at && g.time < at + .1) input = { type: 'pose', beat, pose: b.p, offset: 0 }
      }
      if (!input) { g.time += .05; arcadeTick(g, .05) }
    }
    assert.ok(input, game + ' reaches a playable action')
    say(hub, a, 'act', { type: 'junk' })
    say(hub, a, 'act', { type: 'level', i: 0 })
    assert.equal(s.played, false, game + ' ignores junk and setup')
    say(hub, a, 'act', input)
    assert.equal(s.played, true, game + ' counts a valid action')
  }
})

test('a real move against a bot earns the practice cash and Aura only', () => {
  const hub = new Hub(), a = socket(hub, { guest: 'a'.repeat(20) })
  const p = room(hub).clients.get(idOf(a)).p, before = balances(p)
  say(hub, a, 'create', { game: 'mogoff', solo: true })
  const { g, m } = poseRound(hub, [[a, true]])
  assert.equal(m.seats[0].played, true)
  finishArcade(g, m, p)
  assert.deepEqual(m.result.winners, [0])
  assert.equal(p.cash, before.cash + 5)
  assert.equal(p.score, before.score)
  assert.ok(p.aura > before.aura)
})

test('distinct active rivals receive social rewards', () => {
  const hub = new Hub(), a = socket(hub, { guest: 'a'.repeat(20) }), b = socket(hub, { guest: 'b'.repeat(20) })
  const pa = room(hub).clients.get(idOf(a)).p, pb = room(hub).clients.get(idOf(b)).p
  const ba = balances(pa), bb = balances(pb)
  say(hub, a, 'create', { game: 'mogoff' })
  const code = [...room(hub).g.matches.values()][0].code
  say(hub, b, 'join', { code })
  say(hub, a, 'start')
  const { g, m } = poseRound(hub, [[a, true], [b, false]])
  finishArcade(g, m)
  assert.deepEqual(m.result.winners, [0])
  assert.equal(pa.cash, ba.cash + 20)
  assert.equal(pa.score, ba.score + 20)
  assert.ok(pa.aura > ba.aura)
  assert.equal(pb.cash, bb.cash + 8)
  assert.equal(pb.score, bb.score + 8)
  assert.ok(pb.aura < bb.aura)
})

test('one guest cannot take two seats and watching remains available', () => {
  const hub = new Hub(), key = 'a'.repeat(20), a = socket(hub, { guest: key }), b = socket(hub, { guest: key })
  say(hub, a, 'create', { game: 'mogoff' })
  const m = [...room(hub).g.matches.values()][0]
  say(hub, b, 'join', { code: m.code })
  say(hub, b, 'sit')
  assert.equal(m.phase, 'lobby')
  assert.equal(m.seats.length, 1)
  assert.equal(room(hub).clients.get(idOf(b)).p.match, m.code)
  say(hub, a, 'start')
  assert.equal(m.seats.filter((s) => s.id).length, 1)
})

test('a departed or bot-controlled rival cannot produce a social or practice payout', () => {
  for (const mode of ['left', 'away', 'idle']) {
    const hub = new Hub(), a = socket(hub, { guest: 'a'.repeat(20) }), b = socket(hub, { guest: 'b'.repeat(20) })
    const pa = room(hub).clients.get(idOf(a)).p, pb = room(hub).clients.get(idOf(b)).p, ba = balances(pa), bb = balances(pb)
    say(hub, a, 'create', { game: 'mogoff' })
    const m = [...room(hub).g.matches.values()][0]
    say(hub, b, 'join', { code: m.code })
    say(hub, a, 'start')
    const { g } = poseRound(hub, mode === 'idle' ? [[a, true]] : [[a, true], [b, false]])
    if (mode === 'left') hub.leave(b)
    if (mode === 'away') m.seats[1].away = true
    finishArcade(g, m)
    assert.deepEqual(balances(pa), ba, mode)
    assert.deepEqual(balances(pb), bb, mode)
  }
})
test('a challenge reaches a far player and starts when they accept', () => {
  const [hub, a, b] = pair(), far = room(hub).clients.get(idOf(b)).p
  Object.assign(far, { x: far.x + 200, y: far.y + 200 })
  say(hub, a, 'challenge', { id: idOf(b), game: 'golf' })
  hub.tick()
  assert.equal(last(a).match.asked[0].state, 'waiting')
  assert.ok(!last(a).match.open)
  const i = b.msgs.findLast((m) => m.kind === 'invite')
  assert.ok(i.duel)
  say(hub, b, 'join', { code: i.code })
  hub.tick()
  assert.equal(last(a).match.phase, 'play')
  assert.equal(last(b).match.you, 1)
  assert.equal(last(a).match.asked.length, 0)
})
test('every challenge gets an answer: no, busy, quiet or gone, and a bot is always one press away', () => {
  let [hub, a, b] = pair()
  say(hub, a, 'challenge', { id: idOf(b), game: 'pong' })
  say(hub, b, 'decline', { code: b.msgs.findLast((m) => m.kind === 'invite').code })
  hub.tick()
  assert.equal(last(a).match.asked[0].state, 'no')
  const asks = b.msgs.filter((m) => m.kind === 'invite').length
  say(hub, a, 'invite', { id: idOf(b) })
  run(hub, 12)
  say(hub, a, 'invite', { id: idOf(b) })
  assert.equal(b.msgs.filter((m) => m.kind === 'invite').length, asks, 'a no is respected for a minute')
  say(hub, a, 'start')
  hub.tick()
  assert.equal(last(a).match.phase, 'play');
  [hub, a, b] = pair()
  say(hub, a, 'challenge', { id: idOf(b), game: 'pong' })
  run(hub, 31)
  assert.equal(last(a).match.asked[0].state, 'quiet')
  say(hub, a, 'invite', { id: idOf(b) })
  hub.tick()
  assert.equal(last(a).match.asked[0].state, 'waiting')
  hub.leave(b)
  hub.tick()
  assert.equal(last(a).match.asked[0].state, 'gone');
  [hub, a, b] = pair()
  say(hub, b, 'create', { game: 'golf', solo: true })
  say(hub, a, 'challenge', { id: idOf(b), game: 'pong' })
  hub.tick()
  assert.equal(last(a).match.asked[0].state, 'busy')
  assert.equal(last(b).match.phase, 'play')
})
test('two players who challenge each other share one match', () => {
  const [hub, a, b] = pair()
  say(hub, a, 'challenge', { id: idOf(b), game: 'mogoff' })
  say(hub, b, 'challenge', { id: idOf(a), game: 'mogoff' })
  hub.tick()
  assert.equal(room(hub).g.matches.size, 1)
  assert.equal(last(a).match.phase, 'play')
  assert.equal(last(a).match.code, last(b).match.code)
})
test('a silent background tab never ends the match, and rematches never wait on each other', () => {
  for (const game of Object.keys(games)) {
    const [hub, a, b] = pair()
    say(hub, a, 'challenge', { id: idOf(b), game })
    say(hub, b, 'join', { code: b.msgs.findLast((m) => m.kind === 'invite').code })
    run(hub, 60)
    assert.ok(last(a).match, game)
    assert.equal(last(b).match.you, 1, game + ' keeps the seat of a hidden tab')
    assert.ok(run(hub, 1500, () => last(a).match.phase === 'done'), game + ' finishes')
    say(hub, a, 'again')
    say(hub, b, 'again')
    run(hub, 0.1)
    assert.equal(last(a).match.phase, 'play', game + ' starts at once when both ask')
    assert.ok(run(hub, 1500, () => last(a).match.phase === 'done'))
    say(hub, a, 'again')
    run(hub, 10)
    assert.equal(last(a).match.phase, 'play', game + ' does not wait for the other player forever')
    assert.equal(last(b).match.you, -1)
  }
})
