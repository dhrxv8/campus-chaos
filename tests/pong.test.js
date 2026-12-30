import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { socket } from './socket.js'
import pong from '../client/core/games/pong.js'
import { rng } from '../client/core/config.js'
import { TABLE, CUP, BALL, rack, spot, solve, launch, team, sway } from '../client/core/games/pong/table.js'
import { HIT, fly, at, touch, warp, unwarp, pace } from '../client/core/games/pong/flight.js'

// A match without the server around it, on a clock the test owns.
function table(seed, { seats = 2, cups = 0, bots = true } = {}) {
  const m = {
    now: 100, seats: Array.from({ length: seats }, (_, i) => ({ id: bots ? null : 'p' + i, name: 'P' + i, bot: bots })),
    options: { cups }, rand: rng(seed * 7919 + 13), events: [], play: {}, memo: {}, turn: null,
    emit: (kind, data) => m.events.push({ ...data, kind, at: m.now }),
    clock: (seat, s) => (m.turn = seat === null ? null : { seat, until: m.now + s }),
  }
  pong.begin(m)
  return m
}
function step(m, dt = 0.05) {
  m.now += dt
  if (m.turn && m.now > m.turn.until) { const { seat } = m.turn; m.turn = null; pong.timeout(m, seat) }
  m.seats.forEach((s, i) => s.bot && pong.bot(m, i, dt))
  pong.tick(m, dt)
  return pong.result(m)
}
function finish(m, limit = 900, each) {
  for (let r; m.now < 100 + limit; ) { r = step(m); each?.(m); if (r) return r }
  assert.fail('match never ended')
}
const until = (m, f, limit = 60) => { const end = m.now + limit; while (!f(m)) { assert.ok(m.now < end, 'timed out'); step(m) } }
const cupsOf = (t, n) => rack(t, n).map(([x, z], i) => ({ id: t * 10 + i, team: t, x, z }))
const finite = (v) => (typeof v === 'number' ? assert.ok(Number.isFinite(v)) : v && typeof v === 'object' && Object.values(v).forEach(finite))

test('pong: every flight clears every rim, and a sink ends inside the cup it names', () => {
  const r = rng(5)
  let sunk = 0, rattled = 0
  for (let i = 0; i < 1600; i++) {
    const seat = i % 4, t = team(seat), from = spot(seat, 4), cups = [...cupsOf(0, i % 2 ? 6 : 10), ...cupsOf(1, i % 2 ? 6 : 10)]
    const v = launch(from, t, r() * 2.4 - 1.2, r(), cups), f = fly([from.x, from.y, from.z], v, cups)
    assert.ok(f.path.length <= 210 && f.end < 3.5)
    for (let s = 0; s < f.end; s += 0.004) {
      const [x, y, z] = at(f.path, s), c = touch(x, y, z, cups)
      // The last few milliseconds of a sink are under the surface, where the ball may brush the wall.
      assert.ok(!c || c.gap > (f.cup >= 0 && f.end - s < 0.004 ? -0.005 : -0.0012), `throw ${i} overlaps ${JSON.stringify(c)} at ${s}`)
    }
    for (const [k, seg] of f.path.entries()) if (k) {
      const b = at(f.path.slice(0, k), seg[0])
      assert.ok(Math.hypot(b[0] - seg[1], b[1] - seg[2], b[2] - seg[3]) < 0.001, 'no jumps between segments')
    }
    const end = at(f.path, f.end)
    if (f.cup >= 0) {
      const c = cups.find((q) => q.id === f.cup)
      assert.ok(Math.hypot(end[0] - c.x, end[2] - c.z) < CUP.rim && end[1] < TABLE.top + CUP.height)
      assert.equal(f.hits.at(-1)[1], HIT.sink)
      sunk++
    }
    rattled += f.hits.filter((h) => h[1] === HIT.rim).length > 1
  }
  assert.ok(sunk > 60 && rattled > 20)
})
test('pong: a clean aim at any cup goes in, direct or off the table, from every seat', () => {
  for (let seat = 0; seat < 4; seat++) for (const bounce of [false, true]) {
    const t = team(seat), from = spot(seat, 4), cups = [...cupsOf(0, 10), ...cupsOf(1, 10)]
    for (const c of cups.filter((q) => q.team !== t)) {
      const a = solve(from, t, [c.x, c.z], bounce)
      assert.ok(Math.abs(a.x) < 1 && a.p > 0 && a.p < 1)
      const f = fly([from.x, from.y, from.z], launch(from, t, a.x, a.p, cups), cups)
      assert.equal(f.cup, c.id)
      assert.equal(f.hits.filter((h) => h[1] === HIT.table).length, bounce ? 1 : 0)
    }
  }
})
test('pong: slow motion only stretches time', () => {
  const shot = { slow: [1, 1.4, 0.3] }
  let last = -1
  for (let t = 0; t < 4; t += 0.01) {
    const w = warp(shot, t)
    assert.ok(w > last)
    assert.ok(Math.abs(unwarp(shot, w) - t) < 1e-9)
    last = w
  }
  assert.ok(Math.abs(warp(shot, 3) - (3 - pace(shot))) < 1e-9)
})
for (const [seats, cups, lo, hi] of [[2, 0, 70, 210], [2, 1, 110, 270], [4, 0, 70, 210], [4, 1, 110, 270]])
  test(`pong: ${seats} bots with ${cups ? 10 : 6} cups play a fair match of sane length`, () => {
    const times = [], wins = [0, 0], all = { ot: 0, bounce: 0, swat: 0, sink: 0, miss: 0, saved: 0, time: 0, first: 0 }
    for (let seed = 1; seed <= 120; seed++) {
      const m = table(seed, { seats, cups }), first = m.play.team, r = finish(m)
      finite(m.play)
      times.push(m.now - 100)
      wins[team(r.winners[0])]++
      all.first += team(r.winners[0]) === first
      all.ot += m.play.ot
      all.time += m.play.why === 'time'
      for (const e of m.events) {
        if (e.kind === 'sink') { all.sink++; all.bounce += e.bounce }
        if (e.kind in all && e.kind !== 'sink') all[e.kind]++
      }
      assert.deepEqual(r.places.map((p) => p.seat).sort(), m.seats.map((_, i) => i))
      assert.ok(r.headline && r.sub && !/undefined|NaN/.test(JSON.stringify(r)))
    }
    times.sort((a, b) => a - b)
    const mid = times[60]
    console.log(`  ${seats} seats ${cups ? 10 : 6} cups: median ${mid.toFixed(0)}s, 5–95% ${times[6].toFixed(0)}–${times[113].toFixed(0)}s, max ${times[119].toFixed(0)}s`, JSON.stringify(all), 'hit rate', (all.sink / (all.sink + all.miss)).toFixed(2))
    assert.ok(mid > lo && mid < hi, 'median ' + mid)
    assert.ok(times.at(-1) < 480)
    assert.ok(wins[0] > 36 && wins[1] > 36, 'wins ' + wins)
    assert.ok(all.first > 36 && all.first < 84, 'first thrower wins ' + all.first)
  })
test('pong: junk, wrong seats and wrong moments change nothing', () => {
  const m = table(3, { bots: false })
  const before = JSON.stringify(m.play), me = m.play.seat, them = 1 - me
  for (const v of [NaN, Infinity, 'x', null, {}, [], undefined]) for (const type of ['throw', 'aim', 'swat', '__proto__', 7, null]) pong.act(m, me, { type, x: v, p: v, at: v })
  pong.act(m, them, { type: 'throw', x: 0, p: 0.8, at: m.now })
  pong.act(m, them, { type: 'swat', at: m.now })
  assert.equal(JSON.stringify(m.play), before)
  pong.act(m, me, { type: 'throw', x: 1e9, p: -1e9, at: -1e9 })
  assert.equal(m.play.stage, 'fly')
  finite(m.play)
  const id = m.play.shot.id
  pong.act(m, me, { type: 'throw', x: 0, p: 0.8, at: m.now })
  assert.equal(m.play.shot.id, id, 'one ball at a time')
})
// Throws a perfect ball for a seat by cancelling the sway the player would have seen.
function perfect(m, seat, bounce = false, cup) {
  const p = m.play, foe = 1 - team(seat), [x, z] = cup ?? p.cups[foe].find((c) => c[3]), a = solve(spot(seat, m.seats.length), team(seat), [x, z], bounce), w = sway(m.now - p.since, p.id, p.jitter === seat)
  pong.act(m, seat, { type: 'throw', x: a.x - w.x, p: a.p - w.p, at: m.now })
}
const ready = (m) => until(m, () => m.play.stage === 'aim')
test('pong: a sink scores only on landing, energy gives the ball back with the shakes, and the chef stays secret', () => {
  const m = table(4, { bots: false }), seat = m.play.seat, foe = 1 - team(seat)
  assert.ok(!JSON.stringify(m.play.cups).includes(',2,1]'))
  const i = m.play.cups[foe].findIndex((c) => c[2] === 0)
  perfect(m, seat, false, m.play.cups[foe][i])
  assert.equal(m.play.score[seat], 0)
  until(m, () => m.play.score[seat] === 1)
  assert.ok(m.now >= m.play.shot.at + m.play.shot.end)
  assert.equal(m.play.cups[foe][i][3], 0)
  ready(m)
  assert.equal(m.play.seat, seat)
  assert.equal(m.play.jitter, seat)
  const chef = m.memo.chef[foe]
  perfect(m, seat, false, m.play.cups[foe][chef])
  until(m, () => m.play.cups[foe][chef][3] === 0)
  assert.equal(m.play.cups[foe][chef][2], 2)
  assert.equal(m.play.score[seat], 3, 'the eruption takes a neighbour')
  ready(m)
  assert.equal(m.play.jitter, -1)
})
test('pong: a bounce takes two, a timed swat stops it, an early one does not', () => {
  for (const when of ['none', 'good', 'early', 'late']) {
    const m = table(6, { bots: false }), seat = m.play.seat, foe = 1 - seat, soup = m.play.cups[foe].find((c, i) => c[2] === 1 && i !== m.memo.chef[foe])
    perfect(m, seat, true, soup)
    const { shot } = m.play, first = shot.path.slice()
    assert.ok(shot.swat && shot.swat[1] - shot.swat[0] > 0.3)
    const tap = { good: (shot.swat[0] + shot.swat[1]) / 2, early: shot.swat[0] - 0.1, late: shot.swat[1] + 0.03 }[when]
    if (tap) {
      until(m, () => m.now >= shot.at + tap)
      pong.act(m, foe, { type: 'swat', at: shot.at + tap })
      if (when !== 'good') pong.act(m, foe, { type: 'swat', at: m.now })
    }
    ready(m)
    assert.equal(m.play.score[seat], when === 'good' ? 0 : 2, when)
    if (when === 'good') {
      assert.equal(m.play.shot.id, shot.id)
      assert.deepEqual(m.play.shot.path[0], first[0])
    }
  }
})
test('pong: clearing the rack gives one redemption, and a full answer forces overtime', () => {
  for (const answer of [false, true]) {
    const m = table(8, { bots: false }), a = m.play.seat, b = 1 - a
    for (const t of [a, b]) m.play.cups[t] = m.play.cups[t].map((c, i) => (i ? [c[0], c[1], c[2], 0] : [c[0], c[1], 1, 1]))
    m.memo.chef = [-1, -1]
    perfect(m, a)
    until(m, () => m.play.redeem === b && m.play.stage === 'aim')
    assert.equal(m.play.seat, b)
    if (answer) perfect(m, b)
    else pong.act(m, b, { type: 'throw', x: 1, p: 1, at: m.now })
    if (answer) {
      until(m, () => m.play.ot && m.play.stage === 'aim')
      assert.equal(m.play.cups[0].filter((c) => c[3]).length, 3)
    } else {
      let r
      until(m, () => (r = pong.result(m)))
      assert.deepEqual(r.winners, [a])
    }
  }
})
test('pong: partners both sinking get their balls back', () => {
  const m = table(9, { seats: 4, bots: false }), t = m.play.team
  for (let i = 0; i < 2; i++) {
    const foe = 1 - t, soup = m.play.cups[foe].find((c, j) => c[3] && c[2] === 1 && j !== m.memo.chef[foe])
    perfect(m, m.play.seat, false, soup)
    until(m, () => m.play.stage === 'fly')
    ready(m)
  }
  assert.ok(m.events.some((e) => e.kind === 'ballsback'))
  assert.equal(m.play.team, t)
})
test('pong: a leaver mid-throw and an idle table still finish', () => {
  const m = table(11, { bots: false })
  perfect(m, m.play.seat)
  step(m)
  m.seats[0].bot = true
  m.seats[0].id = null
  const r = finish(m)
  assert.ok(r.winners.length === 1)
})
// The scene runs headless against a stand-in page.
async function stage(m, { scale = 1 } = {}) {
  const T = await import('three'), blank = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === 'style' ? { setProperty() {} } : k === 'querySelectorAll' ? () => [blank(), blank()] : blank()), set: () => true, apply: () => blank() })
  globalThis.document = { createElement: () => blank(), querySelector: () => null, head: blank() }
  globalThis.matchMedia ??= () => ({ matches: false })
  globalThis.innerWidth ??= 1280
  globalThis.innerHeight ??= 720
  const { create } = await import('../client/three/games/pong.js'), { student } = await import('../client/three/actors.js')
  const root = new T.Group(), camera = new T.PerspectiveCamera(50, 1.6, 0.05, 300), focus = new T.Vector3(), heard = []
  const sfx = Object.fromEntries(['tone', 'hiss', 'bounce', 'whoosh', 'gasp', 'cheer', 'win', 'sad', 'ooh', 'boom', 'splash'].map((k) => [k, () => heard.push(k)]))
  m.seats.forEach((s, i) => (s.style = { look: i, outfit: i, hair: i, hat: 0, skin: i }))
  const body = (style) => {
    const g = new T.Group(), person = student(style), bones = {}
    person.scale.setScalar(scale)
    g.add(person)
    person.traverse((o) => { if (o.isBone) bones[o.name] = o })
    return { root: g, person, bones, animate: (t, o) => {
      person.userData.animate(t, 0, o.emote || 0, 0, !!o.sitting, 0)
      if (o.pose) for (const [n, r] of Object.entries(o.pose)) finite(r)
    }, remove: () => g.removeFromParent() }
  }
  const game = create({ T, root, scene: new T.Scene(), camera, unit: 1.6, height: () => 0, sites: {}, body, sfx, hud: { append() {} }, act() {}, shake() {} })
  let seen = 0
  return {
    game, root, camera, heard,
    draw(phase = 'play', me = 0) {
      const match = { phase, seats: m.seats, rounds: 1 }, state = { time: m.now, match }
      for (; seen < m.events.length; seen++) game.event({ n: seen + 1, ...m.events[seen] }, state)
      game.frame({ state, match, play: phase === 'lobby' ? {} : m.play, me, now: m.now, t: m.now, dt: 0.05, focus, tag() {} })
      finite([...camera.position.toArray(), ...camera.quaternion.toArray(), camera.fov, ...focus.toArray()])
    },
  }
}
test('pong: the scene replays a whole match from both ends and the stands', async () => {
  for (const me of [0, 1, -1]) {
    const m = table(20 + me, { seats: me < 0 ? 4 : 2 }), s = await stage(m, { scale: me === 1 ? 0.9 : 1 })
    s.draw('lobby', me)
    for (let i = 0; i < 9000; i++) {
      const done = step(m)
      if (i % 40 === 0) { s.game.key('Space', true); s.game.pointer('down', 10, 10) }
      s.draw(done ? 'done' : 'play', me)
      if (done) break
    }
    assert.ok(s.heard.length > 50)
    s.game.dispose()
  }
})
test('pong: a tab that slept for a minute wakes up in the present, quietly', async () => {
  for (const asleep of ['aim', 'fly', 'over']) {
    const m = table(31), s = await stage(m)
    s.draw()
    for (let i = 0; i < 200 || (asleep !== 'over' && m.play.stage !== asleep); i++) { step(m); s.draw() }
    // The match carries on without this tab.
    let over = null
    for (let i = 0; (asleep === 'over' ? !over : i < 1200) && !over; i++) over = step(m)
    s.heard.length = 0
    s.draw(over ? 'done' : 'play')
    assert.equal(s.heard.length, 0, 'no burst of old sound: ' + s.heard)
    const cups = s.root.getObjectByName('Pong cups'), e = cups.instanceMatrix.array
    m.play.cups.flat().forEach((c, i) => {
      const id = i < m.play.size ? i : 10 + i - m.play.size
      assert.equal(e[id * 16] !== 0 || e[id * 16 + 2] !== 0, !!c[3], `cup ${id} matches the rules on the first frame back`)
      if (c[3]) assert.ok(Math.hypot(e[id * 16 + 12] - c[0], e[id * 16 + 14] - c[1]) < 0.001)
    })
    if (over) continue
    const before = s.heard.length
    for (let i = 0; i < 400; i++) { step(m); s.draw() }
    assert.ok(s.heard.length > before, 'sound returns with the next throw')
  }
})
test('pong: a silent player never stalls or ends the match for the other', () => {
  const m = table(12, { bots: false })
  let turns = 0
  // Seat 1 is asleep in another tab. The clock throws for them, and nobody is thrown out.
  for (let i = 0; i < 20 * 60 && m.play.stage !== 'over'; i++) {
    if (m.play.stage === 'aim' && m.play.seat === 0 && m.now > m.play.since + 1) { perfect(m, 0); turns++ }
    step(m)
  }
  assert.ok(turns >= 3)
  assert.ok(m.play.stage !== 'over' || m.play.winner === 0)
})
test('pong: two players and a watcher see one match through the real hub, and a silent player hands over', () => {
  const hub = new Hub(), all = ['Ann', 'Bob', 'Cy'].map((name, i) => socket(hub, { name, guest: 'abc'[i].repeat(20) })), [ann, bob, cy] = all
  const last = (ws) => ws.msgs.findLast((x) => x.t === 'state'), say = (ws, op, data = {}) => hub.message(ws, { t: 'match', op, ...data })
  say(ann, 'create', { game: 'pong' })
  hub.tick()
  const { code } = last(ann).match
  say(bob, 'join', { code })
  say(cy, 'watch', { code })
  say(ann, 'start')
  hub.tick()
  assert.deepEqual(all.map((w) => last(w).match.you).slice(0, 2), [0, 1])
  assert.equal(last(cy).match.watchers.length, 1)
  const threw = [0, 0]
  let id = null, away = false, done = false
  for (let i = 0; i < 900 * 20 && !done; i++) {
    hub.tick()
    const p = last(ann).play
    assert.deepEqual(last(bob).play, p)
    assert.deepEqual(last(cy).play, p)
    done = last(ann).match.phase === 'done'
    away ||= last(ann).match.seats[1].away
    // Bob throws twice, then his tab goes quiet for good. Ann plays to the end.
    const seat = p.seat
    if (done || p.stage !== 'aim' || (seat === 1 && threw[1] >= 2)) continue
    const key = p.since + ':' + seat
    if (key === id) continue
    id = key
    threw[seat]++
    hub.message(cy, { t: 'match', op: 'act', type: 'throw', x: 0, p: 0.5 })
    assert.equal([...hub.rooms.values()][0].g.matches.get(code).play.stage, 'aim', 'a watcher cannot throw')
    // Intentionally throw wide until the handover. Perfect shots can end
    // a randomly seeded game before Bob has missed two consecutive turns.
    const a = !away ? { x: .97, p: .05 } :
      solve(spot(seat, 2), team(seat), p.cups[1 - seat].find((c) => c[3])?.slice(0, 2) || [0, 0], false)
    say(all[seat], 'act', { type: 'throw', x: a.x, p: a.p })
  }
  assert.ok(done, 'the match ends')
  assert.ok(threw[0] > 2 && threw[1] === 2)
  assert.ok(away, 'a bot steps in for Bob')
  assert.ok(last(bob).match, 'Bob is still in the match, not thrown out')
})
