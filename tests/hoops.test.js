import './no-errand.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import game from '../client/core/games/hoops.js'
import { flight, sample, HEIGHT, RIM, BALL, REPLAY } from '../client/core/games/hoops/shot.js'
import { acts, active, meter, span, GREEN, POINTS, SWAY } from '../client/core/games/hoops/timing.js'
import { rng } from '../client/core/config.js'
import { Hub } from '../server/hub.js'
import { socket } from './socket.js'

function match(level = 1, seed = 7, bots = false) {
  const m = {
    now: 10, rounds: 1, options: { level }, rand: rng(seed), events: [],
    seats: [0, 1].map((i) => ({ id: bots ? null : 'p' + i, name: 'P' + i, bot: bots })),
    clock(seat, s) { m.turn = seat === null ? null : { seat, until: m.now + s } },
    emit(kind, data) { m.events.push({ kind, ...data }) },
  }
  game.begin(m)
  return m
}
const act = (m, type, data, seat = m.play.seat) => game.act(m, seat, { type, id: m.play.id, at: m.now, ...data })
function shoot(m, good = true) {
  for (const phase of ['aim', 'power']) {
    assert.equal(m.play.phase, phase)
    let at = m.play.since + (good ? span(phase) : 0.1)
    while (at < m.now) at += 2 * span(phase)
    // Wait for the needle itself, wherever the acts have thrown it.
    if (good) for (let k = 0, mid = at; Math.abs(meter(m.play, at)) > 0.05; k++) at = Math.max(m.now, mid + (k % 2 ? 1 : -1) * k * 0.003)
    m.now = at
    act(m, phase)
  }
  assert.equal(m.play.phase, 'flight')
  assert.equal(m.play.shot.made, good)
}
function advance(m) {
  m.now = m.play.shot.at + m.play.shot.verdict + 3
  game.tick(m)
}

test('hoops: both green taps always fit, and a full house never hides the green', () => {
  for (const a of [-GREEN, -0.1, 0, 0.1, GREEN]) for (const b of [-GREEN, 0, GREEN]) {
    const s = flight(a, b), [x, y, z] = sample(s.path, s.verdict)
    assert.ok(s.made && Math.hypot(x, z) < RIM - BALL && Math.abs(y - HEIGHT) < 0.03)
  }
  for (const phase of ['aim', 'power']) {
    const p = { phase, since: 1, shows: [] }
    for (let i = 0; i < 13; i++) {
      p.shows.push({ at: 1 + i * 0.02, i: i % acts.length })
      for (let t = 1; t <= 10; t += 0.05) {
        const v = meter(p, t)
        assert.ok(Math.abs(v) <= 1 && Math.abs(v - meter({ ...p, shows: [] }, t)) <= SWAY)
      }
      const sweep = Array.from({ length: 200 }, (_, k) => meter(p, 1 + k / 100 * span(phase)))
      assert.ok(sweep.filter((v) => Math.abs(v) < GREEN).length > 6, 'the needle always crosses the green')
    }
  }
})
test('hoops: server paths are compact, finite and replayable on makes, banks and misses', () => {
  for (let a = -10; a <= 10; a++) for (let b = -10; b <= 10; b++) {
    const s = flight(a / 10, b / 10)
    assert.ok(s.path.length < 66 && s.path.flat().every(Number.isFinite))
    assert.ok(s.path.every(([t, , y], i) => y >= BALL && (!i || t > s.path[i - 1][0])))
    assert.deepEqual(sample(s.path, -1), s.path[0].slice(1))
    assert.equal(s.made, s.hits.some(([, k]) => k === 'net'))
    assert.ok(!s.bad || !s.made)
  }
  assert.ok(flight(0, 0.55).hits.some(([, k]) => k === 'board'))
  const m = match()
  shoot(m, false)
  const shot = m.play.shot
  assert.ok(shot.bad)
  m.now = shot.at + shot.verdict + REPLAY
  game.tick(m)
  assert.equal(m.play.shot, shot)
  assert.deepEqual(m.play.score, [0, 0])
  advance(m)
  assert.equal(m.play.seat, 1)
})
test('hoops: five equal pairs, then sudden death always includes the reply', () => {
  const m = match()
  for (let n = 0; n < 14; n++) {
    assert.equal(game.result(m), null)
    assert.equal(m.turn.seat, n % 2)
    assert.equal(m.play.overtime, n >= 10)
    const before = [...m.play.score]
    shoot(m, n !== 12)
    assert.equal(m.turn, null)
    game.tick(m)
    assert.deepEqual(m.play.score, before)
    advance(m)
  }
  const r = game.result(m)
  assert.deepEqual(r.winners, [1])
  assert.deepEqual(r.places.map((q) => q.seat), [1, 0])
  assert.deepEqual(m.play.score, [12, 14])
})
test('hoops: taps use server time, identity, phase and turn, never claimed power or score', () => {
  const m = match()
  m.now += 1
  for (const at of [NaN, null, Infinity, -1, m.now - 0.8, m.now + 0.2, '1']) act(m, 'aim', { at })
  act(m, 'aim', { id: '0:1' })
  act(m, 'power')
  act(m, 'aim', {}, 1)
  act(m, 'distract', { i: 0 })
  game.watch(m, 'fan', { type: 'aim', id: m.play.id, at: m.now })
  assert.equal(m.play.phase, 'aim')
  assert.deepEqual(m.play.shows, [])
  act(m, 'aim', { at: m.now - 0.24, aim: 0 })
  assert.ok(m.play.aim < -0.3)
  const aim = m.play.aim
  act(m, 'aim')
  assert.equal(m.play.aim, aim)
  m.now += 0.1
  act(m, 'power', { power: 0, points: 200, made: true })
  assert.ok(m.play.shot.power < -0.8 && !m.play.shot.made)
  act(m, 'distract', { i: 1 }, 1)
  assert.equal(m.play.shows.length, 0)
})
test('hoops: a tap that took half a second to arrive still counts, at the moment it was made', () => {
  const m = match()
  m.now = m.play.since + span('aim') + 0.5
  act(m, 'aim', { at: m.now - 0.5 })
  assert.equal(m.play.phase, 'power')
  assert.ok(Math.abs(m.play.aim) < 0.01)
})
test('hoops: independent cooldowns, one reveal per person per turn, no stacking bonus', () => {
  assert.ok(acts.length >= 8)
  for (const [i, a] of acts.entries()) {
    const m = match(), p = m.play, start = m.now
    const watch = (i, id = p.id) => game.watch(m, 'fan', { id, type: 'distract', i, by: 's0' })
    for (const junk of [-1, 0.5, null, '0', {}, Infinity, 500]) watch(junk)
    watch(i, 'stale')
    assert.equal(p.shows.length, 0)
    watch(i)
    watch((i + 1) % acts.length)
    act(m, 'distract', { i }, 1)
    assert.deepEqual(p.shows.map((q) => q.by), ['wfan', 's1'])
    assert.equal(p.ready.wfan[i], start + a.cool)
    shoot(m)
    m.now = p.shot.at + p.shot.verdict + 0.1
    game.tick(m)
    game.tick(m)
    assert.deepEqual(p.score, [3, 0])
    advance(m)
    watch(i)
    assert.deepEqual(p.shows, [])
    watch((i + 1) % acts.length)
    assert.equal(p.shows.length, 1)
    shoot(m)
    advance(m)
    m.now = start + a.cool
    watch(i)
    assert.equal(p.shows.length, 1)
    shoot(m)
    advance(m)
    assert.deepEqual(p.streak, [2, 1])
    assert.deepEqual(p.score, [7, 3])
    shoot(m, false)
    advance(m)
    assert.equal(p.streak[1], 0)
  }
})
test('hoops: a distracted miss pays the defender once, a plain miss pays nobody', () => {
  const m = match()
  game.watch(m, 'fan', { id: m.play.id, type: 'distract', i: 2 })
  shoot(m, false)
  m.now = m.play.shot.at + m.play.shot.verdict + 0.1
  game.tick(m)
  game.tick(m)
  assert.deepEqual(m.play.score, [0, POINTS.steal])
  assert.equal(m.events.findLast((e) => e.kind === 'basket').steal, POINTS.steal)
  advance(m)
  assert.equal(m.play.steal, 0)
  shoot(m, false)
  advance(m)
  assert.deepEqual(m.play.score, [0, POINTS.steal])
})
test('hoops: expired acts do not count, partial turns survive a sleeping tab', () => {
  const m = match()
  act(m, 'distract', { i: 1 }, 1)
  m.now += 3 * span('aim')
  assert.ok(!active(m.play.shows[0], m.now))
  act(m, 'aim')
  const aim = m.play.aim
  m.now = m.turn.until + 0.05
  game.timeout(m, 0)
  assert.equal(m.play.aim, aim)
  assert.equal(m.play.through, false)
  advance(m)
  assert.equal(m.turn.seat, 1)
  assert.equal(game.result(m), null)
})
test('hoops: all three bots use the dial and the curtain, with improving accuracy', () => {
  const rates = [0, 1, 2].map((level) => {
    let shots = 0, makes = 0, distractions = 0
    for (let n = 1; n <= 16; n++) {
      const m = match(level, n * 7919, true)
      for (let k = 0; k < 8000 && !game.result(m); k++) {
        m.now += 0.05
        assert.ok(!m.turn || m.turn.until >= m.now)
        const phase = m.play.phase
        for (const seat of [0, 1]) game.bot(m, seat)
        if (m.play.phase === 'flight' && phase !== 'flight') {
          assert.equal(phase, 'power')
          shots++
          makes += m.play.shot.made
          distractions += m.play.shows.length
        }
        game.tick(m)
      }
      assert.ok(game.result(m))
    }
    assert.ok(distractions > shots / 2 && makes > 0 && shots > makes)
    return makes / shots
  })
  assert.ok(rates[0] + 0.12 < rates[1] && rates[1] + 0.12 < rates[2], rates.join(', '))
})

test('hoops: watcher can pull the curtain only, leaving preserves play, aura and rematch happen once', () => {
  const h = new Hub(), [a, b, c] = ['Ann', 'Bo', 'Cy'].map((name) => socket(h, { name }))
  const say = (ws, op, data) => h.message(ws, { t: 'match', op, ...data })
  const state = (ws) => ws.msgs.findLast((q) => q.t === 'state')
  const g = h.sessions.get(a).room.g
  say(a, 'create', { game: 'hoops' })
  const [m] = g.matches.values(), code = m.code
  say(a, 'invite', { id: h.sessions.get(b).p.id })
  for (let k = 0; k < 620; k++) h.tick()
  assert.equal(m.asked[0].state, 'quiet')
  say(b, 'join', { code })
  say(c, 'watch', { code })
  say(a, 'start')
  h.tick()
  const input = (ws, type, data) => say(ws, 'act', { id: m.play.id, type, at: g.time, ...data })
  input(c, 'aim', { seat: 0 })
  input(c, 'distract', { i: 3, by: 's1' })
  h.tick()
  assert.equal(state(c).match.you, -1)
  assert.equal(m.play.phase, 'aim')
  assert.equal(m.play.shows[0].by, 'w' + h.sessions.get(c).p.id)
  for (let i = 0; i < 1800 && !m.result; i++) {
    const p = m.play
    if (m.turn && g.time - p.since >= (p.seat ? 0.1 : span(p.phase))) input(p.seat ? b : a, p.phase)
    h.tick()
    if (p.shot && state(c).match) {
      assert.deepEqual(state(a).play.shot, state(c).play.shot)
      say(c, 'leave')
    }
  }
  assert.equal(state(c).match, null)
  assert.deepEqual(m.result.winners, [0])
  assert.equal(m.play.number, 10)
  assert.deepEqual([a, b, c].map((ws) => ws.msgs.filter((q) => q.t === 'aura').map((q) => q.d)), [[300], [-80], []])
  for (const ws of [b, a, a, b]) say(ws, 'again')
  h.tick()
  assert.equal(g.matches.size, 1)
  assert.equal(m.rounds, 2)
  assert.deepEqual(m.play.score, [0, 0])
  assert.equal(m.play.id, '2:1')
})

test('hoops: each 3D act moves and sounds once, stays still in reduced motion and wakes quietly', async () => {
  const { Group } = await import('three')
  const { theatre } = await import('../client/three/games/hoops/acts.js')
  const root = new Group(), heard = []
  const sfx = { tone: (...a) => heard.push(a), hiss: (a) => heard.push(a) }
  const show = theatre({ root, sfx }, () => {})
  const matrices = () => {
    root.updateMatrixWorld(true)
    const seen = []
    root.traverseVisible((o) => {
      if (o.isMesh) {
        assert.ok(o.matrixWorld.elements.every(Number.isFinite))
        seen.push(...o.matrixWorld.elements)
      }
    })
    assert.ok(seen.length)
    return seen
  }
  globalThis.document = { hidden: false }
  try {
    for (const i of acts.keys()) {
      const p = { id: '1:' + i, shows: [{ at: 5, by: 'wfriend', i }] }
      heard.length = 0
      show(p, 5.1, false)
      const a = matrices(), sounds = heard.length
      assert.ok(sounds > 1)
      show(p, 5.44, false)
      assert.notDeepEqual(matrices(), a)
      assert.equal(heard.length, sounds)
      show(p, 5.7, true)
      const frozen = matrices()
      show(p, 6.4, true)
      assert.deepEqual(matrices(), frozen)
      assert.equal(show(p, 65, false), 0)
      assert.equal(heard.length, sounds)
    }
  } finally { delete globalThis.document }
})

test('hoops: shared stage builds, swaps seats, replays and releases its geometry', async () => {
  const T = await import('three'), { arcadeStage } = await import('../client/three/arcade.js')
  const paint = new Proxy({}, { get: () => () => paint })
  function element() {
    return {
      dataset: {}, hidden: false, classList: { toggle() {} }, style: {},
      get children() { return [element(), element(), element()] },
      get firstElementChild() { return element() }, get lastElementChild() { return element() },
      getContext: () => paint, querySelector: element, querySelectorAll: () => acts.map(element),
      append() {}, replaceChildren() {},
    }
  }
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(52, 1.55, 0.05, 200), focus = new T.Vector3()
  const m = match(), stage = arcadeStage(scene, () => 0, camera)
  const motion = { matches: false }
  globalThis.document = { createElement: element }
  globalThis.matchMedia = () => motion
  m.seats.forEach((s, i) => { s.style = { look: i } })
  const matchState = { code: 'TEST', game: 'hoops', phase: 'lobby', seats: m.seats, options: m.options, watchers: [{ id: 'cy', name: 'Cy' }], you: 0, rounds: 1 }
  function draw(t, me) {
    matchState.you = me
    const state = { match: matchState, time: t, play: matchState.phase === 'lobby' ? {} : m.play, me: { id: 'cy' } }
    stage.sync(state)
    stage.frame(state, t, 0.05, focus, () => {})
    scene.updateMatrixWorld(true)
    scene.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
  }
  try {
    stage.wire({ hud: element() })
    draw(9, 0)
    matchState.phase = 'play'
    for (const i of [0, 1, 2]) {
      motion.matches = i === 2
      camera.aspect = i ? 0.49 : 1.55
      draw(m.now, m.play.seat)
      const eye = camera.position.clone()
      act(m, 'distract', { i }, 1 - m.play.seat)
      draw(m.now + 0.5, -1)
      shoot(m, i !== 1)
      draw(m.play.shot.at + 0.85, 0)
      if (motion.matches) assert.ok(eye.distanceTo(camera.position) < 0.001)
      m.now = m.play.shot.at + 2
      game.tick(m)
      draw(m.now, 1)
      advance(m)
    }
    matchState.watchers = []
    draw(m.now, 0)
    const owned = new Set()
    scene.traverse((o) => {
      if (o.geometry?.userData.own) {
        owned.add(o.geometry)
        o.geometry.addEventListener('dispose', () => owned.delete(o.geometry))
      }
    })
    assert.ok(owned.size > 10)
    stage.sync({})
    assert.equal(owned.size, 0)
    assert.equal(scene.children.length, 0)
  } finally {
    delete globalThis.document
    delete globalThis.matchMedia
  }
})
