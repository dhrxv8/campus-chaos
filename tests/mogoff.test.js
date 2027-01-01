import test from 'node:test'
import assert from 'node:assert/strict'
import game from '../client/core/games/mogoff.js'
import { chart, wide, bpm, GOOD } from '../client/core/games/mogoff/chart.js'
import { Hub } from '../server/hub.js'
import { rng } from '../client/core/config.js'
import { socket } from './socket.js'

function match({ bots = [false, true], seed = 5 } = {}) {
  const m = {
    now: 10, events: [], rand: rng(seed), turn: null,
    seats: bots.map((bot, i) => ({ id: bot ? null : 'p' + i, name: 'P' + i, bot, away: false, style: {} })),
    emit(kind, data) { this.events.push({ kind, ...data }) },
    clock() { throw Error('a turn clock would hand an idle human to a bot') },
  }
  for (let i = 0; i < 20; i++) m.rand()
  game.begin(m)
  return m
}
// people[seat](beat, index, m) returns null to do nothing, or { offset, pose, held }.
function run(m, people = {}, { lag = 0.09, until = () => false, limit = 200 } = {}) {
  let queue = [], round = -1
  for (let i = 0; i < limit * 20; i++) {
    m.now += 0.05
    const c = m.play.chart
    if (m.play.phase === 'round' && c.round !== round) {
      round = c.round
      for (const seat of Object.keys(people)) c.beats.forEach((b, beat) => {
        const p = people[seat](b, beat, m)
        if (!p) return
        const at = c.t0 + b.t * c.spb
        queue.push({ at: at + p.offset + lag, seat: +seat, a: { type: 'pose', beat, pose: p.pose ?? Math.max(0, b.p), offset: p.offset } })
        if (b.h) queue.push({ at: at + b.h * c.spb + lag, seat: +seat, a: { type: 'hold', beat, held: p.held ?? 1 } })
      })
      queue.sort((a, b) => a.at - b.at)
    }
    while (queue[0]?.at <= m.now) { const q = queue.shift(); game.act(m, q.seat, q.a) }
    m.seats.forEach((s, seat) => { if (s.bot || s.away) game.bot(m, seat, 0.05) })
    game.tick(m, 0.05)
    const r = game.result(m)
    if (r) return r
    if (until()) return null
  }
  assert.fail('the match never ended')
}
const clean = (b) => (b.k === 1 ? null : { offset: 0.01 })
function firstRound(bots) {
  const m = match({ bots })
  run(m, {}, { until: () => m.play.phase === 'round' })
  return m
}
const at = (m, i) => m.play.chart.t0 + m.play.chart.beats[i].t * m.play.chart.spb

test('charts repeat for a seed, get harder, and every beat can be hit', () => {
  for (let seed = 0; seed < 400; seed++) for (let r = 0; r < 3; r++) {
    const c = chart(seed, r), spb = 60 / bpm[r]
    assert.deepEqual(c, chart(seed, r))
    assert.equal(c.at(-1).k, 2)
    assert.ok(c.at(-1).t * spb < 23)
    if (!r) assert.ok(c.every((b) => b.k !== 1 && !b.h && b.t % 1 === 0), 'round one stays easy')
    else assert.ok(c.some((b) => b.k === 1) && c.some((b) => b.h), 'later rounds have a hold and a nonchalant beat')
    for (let i = 1; i < c.length; i++) {
      const gap = (c[i].t - c[i - 1].t - (c[i - 1].h || 0)) * spb
      assert.ok(gap > 0.2, 'beats are too close: ' + gap)
      if (c[i].k === 1 || c[i - 1].k === 1) assert.ok(gap > wide(c[i]) + GOOD, 'room to do nothing')
    }
  }
  assert.ok(new Set(Array.from({ length: 40 }, (_, s) => JSON.stringify(chart(s, 2)))).size > 35)
})
test('both seats answer the same published chart', () => {
  const m = match({ bots: [false, false] })
  const r = run(m, { 0: clean, 1: clean })
  assert.deepEqual(m.memo.stats[0], m.memo.stats[1])
  assert.deepEqual(r.winners, [0, 1], 'identical play is a draw')
})
test('hits are graded by the claimed offset and accepted once', () => {
  const m = firstRound([false, false]), [b] = m.play.chart.beats
  m.now = at(m, 0) + 0.1
  game.act(m, 0, { type: 'pose', beat: 0, pose: b.p, offset: 0.02 })
  game.act(m, 1, { type: 'pose', beat: 0, pose: b.p, offset: 0.09 })
  assert.deepEqual(m.play.score, [100, 60])
  game.act(m, 0, { type: 'pose', beat: 0, pose: b.p, offset: 0 })
  assert.equal(m.play.score[0], 100, 'a duplicate changes nothing')
  assert.ok(m.play.push > 0.5)
})
test('early, late, forged and malformed hits are refused', () => {
  const m = firstRound([false, false]), { beats } = m.play.chart
  const send = (now, a) => { m.now = now; game.act(m, 0, { type: 'pose', beat: 1, pose: beats[1].p, offset: 0, ...a }) }
  send(at(m, 1) - 1, {}) // claims a beat that has not happened
  send(at(m, 1) + 0.6, {}) // far too late to blame the network
  send(at(m, 1), { offset: 0.3 })
  send(at(m, 1), { offset: NaN })
  send(at(m, 1), { offset: '0' })
  send(at(m, 1), { pose: 9 })
  send(at(m, 1), { pose: 1.5 })
  send(at(m, 1), { beat: 999 })
  send(at(m, 1), { beat: '__proto__' })
  send(at(m, 1), { type: 'hold', held: 1 })
  assert.deepEqual(m.play.score, [0, 0])
  assert.equal(m.memo.done[0].filter(Boolean).length, 0)
  send(at(m, 1) + 0.25, {})
  assert.equal(m.play.score[0], 100, '250 ms of latency still counts')
})
test('a wrong pose is a miss and breaks the streak', () => {
  const m = firstRound([false, false]), { beats } = m.play.chart
  for (const i of [0, 1]) { m.now = at(m, i); game.act(m, 0, { type: 'pose', beat: i, pose: (beats[i].p + i) % 4, offset: 0 }) }
  assert.equal(m.play.streak[0], 0)
  assert.equal(m.memo.stats[0].miss, 1)
})
test('the nonchalant beat pays for stillness and punishes a flinch', () => {
  const m = match({ bots: [false, false] })
  run(m, { 0: clean, 1: (b) => ({ offset: 0.01 }) })
  const [a, b] = m.memo.stats
  assert.ok(a.chill >= 1 && a.flinch === 0)
  assert.ok(b.flinch >= 1 && b.chill === 0)
  assert.equal(m.play.finale.winner, 0)
  assert.match(game.result(m).sub, /nonchalant/)
})
test('standing still for the whole match never earns nonchalant points', () => {
  const m = match({ bots: [false, false] }), r = run(m)
  assert.deepEqual(m.memo.stats.map((s) => s.total), [0, 0])
  assert.deepEqual(r.winners, [0, 1])
})
test('the closer finisher takes the bonus', () => {
  const m = match({ bots: [false, false] })
  run(m, { 0: (b) => (b.k === 1 ? null : { offset: b.k === 2 ? 0.1 : 0.01 }), 1: clean }, { until: () => m.play.phase === 'tally' })
  assert.equal(m.play.tally.closer, 1)
  assert.equal(m.play.tally.winner, 1)
  assert.ok(m.play.score[1] - m.play.score[0] >= 700)
})
test('an early release earns part of a hold, once', () => {
  const full = match({ bots: [false, false] }), part = match({ bots: [false, false] })
  run(full, { 0: clean })
  run(part, { 0: (b) => clean(b) && { offset: 0.01, held: 0.3 } })
  assert.ok(full.memo.stats[0].total > part.memo.stats[0].total)
})
test('two bots finish, and an idle human loses without stalling', () => {
  for (let seed = 1; seed < 12; seed++) {
    const r = run(match({ bots: [true, true], seed }))
    assert.equal(r.places.length, 2)
    const m = match({ seed }), lost = run(m)
    assert.deepEqual(lost.winners, [1])
    assert.ok(m.now - 10 < 110)
    assert.ok(!m.seats[0].away)
  }
})
test('a decent new player wins about half against the bots', () => {
  let won = 0
  const games = 400
  for (let seed = 1; seed <= games; seed++) {
    const r = rng(seed * 31), g = () => (r() + r() + r() + r() - 2) * 1.73
    for (let i = 0; i < 9; i++) r()
    const human = (b) => (b.k === 1 ? (r() < 0.3 ? { offset: 0, pose: 1 } : null) : r() < (b.k ? 0.05 : 0.16) ? null : { offset: Math.max(-wide(b), Math.min(wide(b), 0.012 + g() * 0.055)), held: r() < 0.75 ? 1 : 0.5 })
    if (run(match({ seed }), { 0: human }).winners[0] === 0) won++
  }
  console.log('simulated new player win rate', won / games)
  assert.ok(won / games > 0.4 && won / games < 0.6, String(won / games))
})
test('all falls and exits are drawn by the server', () => {
  const falls = new Set(), exits = new Set()
  for (let seed = 1; seed < 40; seed++) { const m = match({ seed, bots: [true, true] }); run(m); falls.add(m.play.finale.fall); exits.add(m.play.finale.exit) }
  assert.equal(falls.size, 4)
  assert.equal(exits.size, 3)
})
test('a player who leaves mid-round is covered by a bot, on the wire', () => {
  const hub = new Hub(), a = socket(hub, { guest: 'a'.repeat(20) }), b = socket(hub, { guest: 'b'.repeat(20) })
  const last = (ws) => ws.msgs.findLast((m) => m.t === 'state')
  hub.message(a, { t: 'match', op: 'create', game: 'mogoff' })
  hub.tick()
  hub.message(b, { t: 'match', op: 'join', code: last(a).match.code })
  hub.message(a, { t: 'match', op: 'start' })
  for (let i = 0; i < 20 * 14; i++) hub.tick()
  assert.equal(last(a).play.phase, 'round')
  hub.leave(b)
  for (let i = 0; i < 20 * 120 && last(a).match.phase === 'play'; i++) hub.tick()
  const { result } = last(a).match
  assert.deepEqual(result.winners, [1], 'the bot in the empty seat beats somebody who does nothing')
  assert.ok(result.sub.length > 10)
})

test('a minute of silence from one player neither stalls nor ends the match for the other', () => {
  const m = match({ bots: [false, false] })
  const run = (seconds) => { for (let i = 0; i < seconds * 20; i++) { m.now += 0.05; hitDue(); game.tick(m, 0.05) } }
  const hit = new Set()
  function hitDue() {
    const c = m.play.chart
    if (m.play.phase !== 'round') return
    c.beats.forEach((b, i) => {
      const id = c.round + ':' + i
      if (hit.has(id) || m.now < c.t0 + b.t * c.spb) return
      hit.add(id)
      if (b.k !== 1) game.act(m, 0, { type: 'pose', beat: i, pose: Math.max(0, b.p), offset: 0.01 })
    })
  }
  run(12)
  assert.equal(m.play.phase, 'round')
  const score = m.play.score[0] + m.play.wins[0]
  run(60)
  assert.ok(m.play.score[0] + m.play.wins[0] * 1000 > score, 'the one who stayed keeps scoring')
  assert.ok(m.seats.every((s) => !s.away && !s.bot), 'nobody was replaced')
  // An answer from before the nap is refused, not applied to today.
  const calm = JSON.stringify(m.play)
  game.act(m, 1, { type: 'pose', beat: 0, pose: 0, offset: 0 })
  assert.equal(JSON.stringify(m.play), calm)
  run(60)
  assert.equal(m.play.finale.winner, 0)
  assert.ok(game.result(m))
})

test('the song clock and the band wake up in the present after 60 seconds', async (t) => {
  let ms = 1000, played = []
  t.mock.method(performance, 'now', () => ms)
  globalThis.localStorage ??= { getItem: () => null, setItem() {} }
  const { clock, band } = await import('../client/three/games/mogoff/music.js')
  const song = clock()
  let now = 50
  const step = (s) => { ms += s * 1000; now += s; return song.frame(now) }
  song.frame(now)
  assert.equal(song.woke, false)
  for (let i = 0; i < 120; i++) step(1 / 60)
  assert.equal(song.woke, false)
  assert.ok(Math.abs(step(60) - now) < 0.01, 'straight to now')
  assert.equal(song.woke, true)
  step(1 / 60)
  assert.equal(song.woke, false, 'only for one frame')
  // The same nap, heard through the band: only what is due now gets scheduled.
  globalThis.AudioContext ??= class { state = 'running'; currentTime = 0; outputLatency = 0 }
  const music = band({ time: () => ms / 1000, tone: (hz, o) => played.push(o.at), hiss: (o) => played.push(o.at) })
  const bar = () => music.play({ key: 'a', song: now, origin: 50, spb: 0.5, part: () => ({ kick: true, hat: true }) })
  for (let i = 0; i < 180; i++) { step(1 / 60); bar() }
  assert.ok(played.length > 8, 'it plays')
  played = []
  step(60); bar(); step(1 / 60); bar()
  assert.ok(played.length < 8, `${played.length} notes on waking`)
  assert.ok(played.every((at) => Number.isFinite(at) && at >= 0))
  for (let i = 0; i < 120; i++) { step(1 / 60); bar() }
  assert.ok(played.length > 6, 'and the groove goes on')
})

test('the beat follows the Music slider, and a scratch stays a game sound', async () => {
  const { band } = await import('../client/three/games/mogoff/music.js')
  globalThis.AudioContext ??= class { state = 'running'; currentTime = 0; outputLatency = 0 }
  const game = [], tune = [], into = (list) => ({ tone: () => list.push('tone'), hiss: () => list.push('hiss') })
  let t = 10
  const music = band({ time: () => t, ...into(game), music: into(tune) })
  for (let i = 0; i < 60; i++, t += 1 / 60) music.play({ key: 'b', song: t, origin: 10, spb: 0.5, part: () => ({ kick: true, hat: true, bass: true }) })
  assert.ok(tune.length > 4, 'the beat plays')
  assert.equal(game.length, 0)
  music.flinch()
  assert.ok(game.length > 0)
})
