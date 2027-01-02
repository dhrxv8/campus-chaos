import './no-errand.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import * as T from 'three'
import { Game } from '../client/core/game.js'
import { sites } from '../client/core/world.js'
import { dist, TIMERS, SPAWN } from '../client/core/config.js'
import { delivery } from '../client/core/scooter.js'
import { cast, chapters, ranks, chapterIndex, speech, beats, duration, lessons } from '../client/core/story.js'
import { pack, unpack } from '../client/core/wire.js'
import { blocked, openWalk } from '../client/geo/navigation.js'
import { guidePoint, markerRoute } from '../client/geo/walks.js'
import { lane } from '../client/core/crew.js'
import { profiles } from '../server/identity.js'
import { questions } from '../client/core/exam.js'
function world() {
  const log = [], g = new Game((p, m) => log.push({ to: p.id, ...m }))
  const act = (p, t, props = {}) => g.action(p, { t, ...props })
  const tick = (sec = .05) => { for (let i = 0; i < Math.round(sec * 20); i++) g.tick(.05) }
  const go = (p, id) => {
    const { x, y } = id ? sites[id] : p.task.mark
    Object.assign(p, { x, y })
  }
  return { g, log, act, tick, go }
}

// Looks the shown question up in the paper, as a student with the answers would.
const answer = (p) => {
  const shown = p.task.hint.replace('True or false: ', '')
  const [, choices, right] = questions.find(([text]) => text === shown) ?? assert.fail('the objective shows a question from the paper: ' + shown)
  return right === undefined ? choices : p.task.choices.indexOf(choices[right])
}

function walkToMarker(p, act, tick) {
  const { id, mark } = p.task
  const route = markerRoute(p, mark)
  assert.ok(route.length >= 2, 'there is a walking route to ' + mark.name)
  const sameGoal = () => p.task?.id === id && p.task.mark?.id === mark.id
  for (const point of route.slice(1)) {
    for (let i = 0; i < 2000 && sameGoal() && dist(p, point) > .1; i++) {
      const length = Math.max(1, dist(p, point))
      act(p, 'input', { x: (point.x - p.x) / length, y: (point.y - p.y) / length, run: true })
      tick()
    }
    if (!sameGoal()) break
    assert.ok(dist(p, point) <= .1, 'player can walk each leg of the route to ' + mark.name)
  }
  act(p, 'input', { x: 0, y: 0 })
  tick(.1)
}

test('the whole story runs from lost freshman to campus legend', () => {
  const { g, log, act, tick } = world(), p = g.add('a', { look: 1 })
  assert.equal(ranks[p.chapter], 'Lost Freshman')
  act(p, 'story')
  assert.equal(p.task.objective, 'Get to roll call')
  assert.equal(p.task.mark.name, 'Murdock Lecture Hall')
  assert.ok(!blocked(p.task.mark))
  const turn = guidePoint(p, p.task.mark)
  assert.ok(openWalk(p, turn) && dist(turn, p) < 16 && dist(turn, p.task.mark) > 2, 'the first arrow leads around obstacles')
  walkToMarker(p, act, tick)
  assert.equal(p.chapter, 1)
  act(p, 'story'); assert.equal(p.task.i, chapters[1].mission)
  act(p, 'leaveTask'); assert.equal(p.chapter, 1, 'leaving does not advance')
  act(p, 'story'); tick()
  assert.equal(p.task.action, 'Distract monitor')
  act(p, 'action')
  const bannerStops = new Set()
  for (let i = 0; i < 3; i++) {
    bannerStops.add(p.task.mark.id)
    assert.ok(!blocked(p.task.mark))
    walkToMarker(p, act, tick)
    assert.equal(p.task.action, 'Hang banner')
    act(p, 'action'); tick(1.3)
  }
  assert.equal(bannerStops.size, 3)
  assert.equal(p.chapter, 2)
  act(p, 'story')
  for (let i = 0; i < 3; i++) walkToMarker(p, act, tick)
  assert.ok(p.zone.startsWith('party:'))
  assert.equal(p.task.action, 'Dance')
  const actions = new Set()
  for (let i = 0; i < 31 && p.task; i++) { actions.add(p.task.action); act(p, 'action'); tick(1) }
  assert.deepEqual(actions, new Set(['Dance', 'Turn it down', 'Reconnect cable', 'Check tickets']))
  assert.equal(p.chapter, 3)
  act(p, 'story')
  act(p, 'input', { x: 0, y: 1, run: true }); tick(1.59)
  act(p, 'input', { x: 0, y: 0 })
  const phases = new Set()
  for (let i = 0; i < 1600 && p.task; i++) {
    if (p.task.answers) {
      phases.add(p.task.status.match(/Phase (\d)/)[1])
      act(p, 'answer', { value: answer(p) })
    }
    tick()
  }
  assert.deepEqual(phases, new Set(['1', '2', '3']))
  assert.equal(ranks[p.chapter], 'Campus Legend')
  act(p, 'story'); assert.equal(p.task, null)
  assert.deepEqual(log.filter(m => m.t === 'result').map(m => [m.story, m.chapter]), [[0, 1], [1, 2], [2, 3], [3, 4]])
})

test('the Monsoon Courier can carry party supplies and clears the ride at the venue', () => {
  const { g, act, tick, go } = world(), p = g.add('a', {})
  p.chapter = 2
  act(p, 'story')
  act(p, 'summon', { look: 0 })
  const event = g.snapshot(p).summons[0]
  assert.ok(event)
  tick(delivery.ready + .05)
  Object.assign(p, { x: event.x, y: event.y })
  act(p, 'use'); tick(.4)
  assert.equal(p.summonRide, event.id)
  for (let i = 0; i < 3; i++) { go(p); tick() }
  assert.ok(p.zone.startsWith('party:'))
  assert.equal(p.vehicle, 0)
  assert.equal(g.summons.size, 0)
  act(p, 'summon')
  assert.equal(g.summons.size, 0)
})

test('party failure saves supplies and resumes outside the venue without a reward', () => {
  const { g, log, act, tick, go } = world(), p = g.add('a', {})
  p.chapter = 2
  const cash = p.cash
  act(p, 'story')
  for (let i = 0; i < 3; i++) { go(p); tick() }
  tick(22)
  const result = log.findLast((m) => m.t === 'result')
  assert.ok(result.retry && !result.ok)
  assert.match(result.checkpoint, /Supplies saved/)
  assert.equal(p.chapter, 2)
  assert.equal(p.cash, cash)
  act(p, 'retryTask'); tick()
  assert.equal(p.zone, '')
  assert.equal(p.task.done, 2)
  assert.equal(p.task.mark.id, 'loft')
  assert.equal(g.runs.size, 1)
  g.runs.get(p.task.id).left = .2
  go(p); tick()
  assert.equal(p.task.action, 'Dance')
  assert.equal(p.task.left, 30, 'arriving before the deadline gives a full DJ set')
  for (let i = 0; i < 31 && p.task; i++) { act(p, 'action'); tick(1) }
  assert.equal(p.chapter, 3)
  assert.equal(log.findLast((m) => m.t === 'result').ok, true)
})

test('banner and taco checkpoints save the work when a mission times out', () => {
  const { g, log, act, tick, go } = world(), p = g.add('a', {})
  const timeout = () => { g.runs.get(p.task.id).left = .01; tick() }
  p.chapter = 1
  act(p, 'story'); tick(); act(p, 'action')
  go(p); tick(); act(p, 'action'); tick(1.3)
  assert.equal(p.task.done, 1)
  const second = p.task.mark.id
  timeout()
  assert.match(log.findLast((m) => m.t === 'result').checkpoint, /Banners hung/)
  act(p, 'retryTask'); tick()
  assert.equal(p.task.done, 1)
  assert.equal(p.task.mark.id, second)
  act(p, 'leaveTask')

  act(p, 'start', { i: 2 }); go(p); tick()
  assert.equal(p.task.done, 1)
  timeout()
  assert.match(log.findLast((m) => m.t === 'result').checkpoint, /Tacos picked up/)
  act(p, 'retryTask'); tick()
  assert.equal(p.task.mark.id, 'dorm')
  assert.ok(dist(p, sites.taco) < 8)
  go(p); tick()
  assert.equal(log.findLast((m) => m.t === 'result').ok, true)
  assert.equal(p.chapter, 1, 'a side mission does not advance the story')
})

test('an exam retry starts at the last cleared phase', () => {
  const { g, log, act, tick } = world(), p = g.add('a', {})
  p.chapter = 3
  act(p, 'story')
  act(p, 'input', { x: 0, y: 1, run: true }); tick(1.59)
  act(p, 'input', { x: 0, y: 0 })
  for (let i = 0; i < 600 && p.task.done < 2; i++) {
    if (p.task.answers) act(p, 'answer', { value: answer(p) })
    tick()
  }
  assert.equal(p.task.done, 2)
  // Stop answering until the hearts run out. Coffee can stretch that a while.
  for (let i = 0; i < 400 && p.task; i++) tick(.5)
  assert.equal(p.task, null)
  assert.equal(p.chapter, 3)
  assert.match(log.findLast((m) => m.t === 'result').checkpoint, /last exam phase/)
  act(p, 'retryTask'); tick()
  assert.equal(p.task.done, 2)
  assert.match(p.task.status, /Phase 2\/3/)
})

test('the race clock waits for the countdown and racers can reset to the last gate', () => {
  const { g, act, tick, go } = world(), p = g.add('a', {})
  act(p, 'start', { i: 4 }); tick(8)
  assert.equal(p.task.left, TIMERS[4])
  tick(1.1)
  assert.ok(p.task.left < TIMERS[4])
  go(p); tick()
  assert.equal(p.task.done, 1)
  const left = p.task.left
  go(p, 'hall')
  act(p, 'retryTask')
  assert.equal(p.vehicle, 1)
  assert.equal(p.task.done, 1)
  assert.equal(p.task.left, left)
  assert.ok(dist(p, sites.mu) < .5)
  assert.equal(p.task.mark.id, 'palm')
})
test('replays and losses never move the story', () => {
  const { g, act, tick, go } = world(), p = g.add('a', {})
  p.chapter = 1
  act(p, 'start', { i: 0 }); go(p, 'hall'); tick()
  assert.equal(p.chapter, 1)
  p.chapter = 0
  act(p, 'story'); Object.assign(p, { x: sites.plaza.x, y: sites.plaza.y }); tick(91)
  assert.equal(p.task, null); assert.equal(p.chapter, 0)
})
test('hosting the current chapter from the mission list also counts', () => {
  const { g, act, tick, go } = world(), p = g.add('a', {})
  act(p, 'start', { i: 0 }); go(p, 'hall'); tick()
  assert.equal(p.chapter, 1)
})
test('friends on the same chapter progress together, others just help', () => {
  const { g, act, tick, go } = world(), [a, b, c, late] = ['a', 'b', 'c', 'late'].map(id => g.add(id, {}))
  a.chapter = b.chapter = 1; c.chapter = 0
  late.chapter = 1
  act(a, 'story'); act(b, 'joinTask', { id: a.task.id }); act(c, 'joinTask', { id: a.task.id })
  tick(); act(a, 'action'); go(b, 'main')
  for (let i = 0; i < 2; i++) { act(b, 'action'); tick(1.3) }
  act(b, 'action')
  act(late, 'joinTask', { id: a.task.id })
  assert.equal(late.task, undefined, 'a completed run is closed before the result tick')
  tick()
  assert.deepEqual([a.chapter, b.chapter, c.chapter], [2, 2, 0])
  assert.equal(late.chapter, 1)
})
test('chapter survives a return visit and bad saves are ignored', () => {
  const dir = mkdtempSync(tmpdir() + '/campus-story-')
  try {
    const db = profiles(dir), { g } = world(), p = g.add('a', { look: 2 })
    db.attach('guest', p); p.chapter = 3; db.release('guest', p); db.flush()
    const q = g.add('b', { look: 2 })
    profiles(dir).attach('guest', q)
    assert.equal(q.chapter, 3)
  } finally { rmSync(dir, { recursive: true, force: true }) }
  for (const bad of [-1, 5, 1.5, '2', null, undefined, NaN]) assert.equal(chapterIndex(bad), 0)
})
test('every character has a complete identity and each perk works', () => {
  assert.equal(new Set(cast.map(c => c.signature)).size, 6)
  assert.equal(new Set(cast.map(c => JSON.stringify(c.style))).size, 6)
  for (const c of cast) assert.ok(c.lines.length >= 4 && c.perk && Object.keys(c.mods).length)
  const { g, act, tick, go } = world(), p = cast.map((_, look) => g.add('p' + look, { look }))
  for (const q of p) { q.vibes = 50; act(q, 'emote', { i: 7 }) }
  assert.deepEqual(p.map(q => q.vibes), [54, 50, 50, 50, 50, 50])
  act(p[0], 'emote', { i: 2 }); assert.equal(p[0].vibes, 54, 'dance perk has a cooldown')
  for (const q of p) { q.zone = 'eng'; Object.assign(q, { x: sites.eng.x, y: sites.eng.y, cash: 0, energy: 90 }); act(q, 'action') }
  assert.deepEqual(p.map(q => q.cash), [22, 22, 22, 22, 25, 22])
  for (const q of p) { q.gpa = 3; q.quiz = { answer: 1, end: 1e9 }; act(q, 'study', { value: 1 }) }
  assert.deepEqual(p.map(q => +q.gpa.toFixed(3)), [3.075, 3.075, 3.075, 3.1, 3.075, 3.075])
  const run = look => { const w = world(), q = w.g.add('r', { look }); q.heat = 0; w.act(q, 'input', { x: 0, y: -1, run: true }); w.tick(2); return 95 - q.energy }
  assert.ok(run(2) < run(1) * .85)
  const ride = look => { const w = world(), q = w.g.add('r', { look }); Object.assign(q, { vehicle: 1, speed: 9 }); w.act(q, 'input', { x: 0, y: -1 }); w.tick(.4); return Math.hypot(q.vx, q.vy) }
  assert.ok(ride(5) > ride(0) * 1.05)
  const hype = look => { const w = world(), q = w.g.add('r', { look }); w.act(q, 'start', { i: 1 }); for (const id of ['mu', 'taco', 'loft']) { w.go(q, id); w.tick() } const r = w.g.runs.get(q.task.id), before = r.partyVibe; w.act(q, 'action'); return r.partyVibe - before }
  assert.equal(hype(1), 8); assert.equal(hype(0), 6)
})
test('friends in earshot hear the same voice line, blocked and distant players do not', () => {
  const { g, log, act, tick } = world(), [a, b, c, d] = ['a', 'b', 'c', 'd'].map(id => g.add(id, { look: 4 }))
  c.blocks.add('a'); d.x += 25
  act(a, 'emote', { i: 7 }); act(a, 'emote', { i: 7 })
  const lines = log.filter(m => m.t === 'quip')
  assert.deepEqual(lines.map(m => m.to).sort(), ['a', 'b'], 'one line, two listeners, no spam')
  assert.equal(new Set(lines.map(m => m.line)).size, 1)
  tick(2); act(a, 'emote', { i: 7 })
  assert.equal(log.filter(m => m.t === 'quip').at(-1).line, 1)
})
test('signature pose and talking state fit the wire format together', () => {
  const { g } = world(), a = g.add('a', {}), b = g.add('b', {})
  Object.assign(b, { emote: 7, speaking: true })
  const got = unpack(JSON.parse(JSON.stringify(pack(g.snapshot(a), {}))), {}).players[0]
  assert.equal(got.emote, 7); assert.equal(got.speaking, true)
})
test('speech, lessons and camera cuts stay in order at every beat', async () => {
  assert.ok(speech.every(([t], i) => !i || t > speech[i - 1][0]) && speech.at(-1)[0] < duration)
  assert.equal(new Set(lessons.map(l => l.key)).size, lessons.length)
  const paint = new Proxy({}, { get: () => () => paint })
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  const { opening } = await import('../client/three/opening.js')
  for (const aspect of [16 / 9, .46]) {
    const camera = new T.PerspectiveCamera(55, aspect), focus = new T.Vector3(), stage = opening(new T.Scene(), () => 0)
    for (const s of [-1, 0, ...Object.values(beats), beats.crash - .1, beats.crash + .1, beats.crash + 3.5]) {
      stage.frame(Math.max(0, s), s, camera, focus)
      stage.root.updateMatrixWorld(true)
      const eye = stage.root.worldToLocal(camera.position.clone())
      assert.ok(eye.toArray().every(Number.isFinite) && eye.z > .7 && eye.y > .5, 'camera at ' + s)
    }
  }
})

test('roll call starts at Palm Walk even on a replay from the finish ring', () => {
  const { g, act, tick, go } = world(), p = g.add('repeat', {})
  act(p, 'start', { i: 0 })
  go(p, 'hall')
  tick()
  const balances = () => [p.cash, p.gpa, p.score, p.aura]
  const paid = balances()
  assert.equal(p.chapter, 1)
  act(p, 'start', { i: 0 })
  tick()
  assert.equal(p.task.i, 0)
  assert.ok(dist(SPAWN, p) < .1)
  assert.deepEqual(balances(), paid)
  const route = markerRoute(SPAWN, sites.hall)
  const length = route.reduce((sum, at, i) => sum + (i ? dist(route[i - 1], at) : 0), 0)
  assert.ok(length <= 1.18 * dist(SPAWN, sites.hall), 'no U-turn at Palm Walk')
  assert.ok(route.every((at, i) => !i || openWalk(route[i-1], at)))
})

test('the extra final has a full paper and only the server marks it', () => {
  assert.ok(questions.length >= 40)
  assert.equal(new Set(questions.map(([text]) => text)).size, questions.length)
  for (const [, choices, right] of questions)
    assert.ok(right === undefined ? typeof choices === 'boolean' : choices.length === 3 && new Set(choices).size === 3 && choices[right])
  const { g, act, tick } = world(), p = g.add('cheat', {}), asked = new Set()
  act(p, 'start', { i: 5 })
  for (let i = 0; i < 3000 && p.task; i++) {
    p.task.safe = 1e9
    if (p.task.answers && !asked.has(p.task.hint)) {
      asked.add(p.task.hint)
      const right = answer(p), done = p.task.done
      // Nonsense, and the wrong kind of answer, are ignored rather than marked.
      for (const value of ['yes', 7, -1, 1.5, null, typeof right === 'number' ? true : 0]) act(p, 'answer', { value })
      assert.equal(p.task.answered, undefined)
      assert.equal(p.task.done, done)
      act(p, 'answer', { value: right })
    }
    tick()
  }
  assert.ok(asked.size >= 6, 'six different questions on the way to passing')
})
test('the guide does not point back at the sidewalk node behind you', () => {
  const start = { x: sites.palm.x, y: sites.palm.y - 8 }, goal = { x: sites.palm.x, y: sites.palm.y - 92 }
  for (const dx of [-1, 0, 1]) for (const dy of [0, 0.5, 1.5]) {
    const from = { x: lane(start.y + dy) + dx, y: start.y + dy }
    assert.ok(guidePoint(from, { x: lane(goal.y), y: goal.y }).y < from.y + 0.5, 'points back from ' + from.x.toFixed(1) + ',' + from.y.toFixed(1))
  }
})
