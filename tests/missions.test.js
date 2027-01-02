import './no-errand.js'
import { question } from '../client/core/exam.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { sites } from '../client/core/world.js'
import { leaderboard } from '../server/ranking.js'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
function setup(i, n = 2) {
  const log = [],
    g = new Game((p, m) => log.push(m)),
    a = g.add('a', { name: 'A' }),
    b = g.add('b', { name: 'B' })
  const act = (p, t, props = {}) => g.action(p, { t, ...props })
  const tick = (sec = 0.05) => {
    for (let i = 0; i < Math.round(sec * 20); i++) g.tick(0.05)
  }
  const go = (p, id) => {
    p.x = sites[id].x
    p.y = sites[id].y
  }
  if (i != null) {
    act(a, 'start', { i })
    if (n > 1) act(b, 'joinTask', { id: a.task.id })
  }
  const results = () => log.filter((m) => m.t === 'result')
  return { a, b, g, act, tick, go, results }
}
test('party team completes supplies, handles all disruptions together', () => {
  const { a, b, g, act, tick, go, results } = setup(1)
  go(a, 'mu')
  go(b, 'taco')
  tick()
  go(a, 'loft')
  go(b, 'loft')
  tick()
  assert.equal(a.zone, b.zone)
  assert.ok(a.zone.startsWith('party:'))
  for (let i = 0; i < 31; i++) {
    act(i % 2 ? b : a, 'action')
    tick(1)
  }
  assert.equal(results().length, 2)
  assert.equal(results()[1].reward, 110)
  assert.equal(g.runs.size, 0)
})
test('delivery handoff and server score persistence', () => {
  const { a, b, g, act, tick, go, results } = setup(2)
  const dir = mkdtempSync(tmpdir() + '/campus-scores-')
  try {
    const db = leaderboard(dir)
    g.record = db.record
    go(a, 'taco')
    go(b, 'taco')
    tick()
    act(a, 'action')
    go(b, 'dorm')
    tick()
    assert.equal(results()[0].reward, 80)
    db.flush()
    assert.equal(leaderboard(dir).top().length, 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
test('prank distraction + decorator', () => {
  const { a, b, act, tick, go, results } = setup(3)
  tick()
  act(a, 'action')
  go(b, 'main')
  for (let i = 0; i < 3; i++) {
    act(b, 'action')
    tick(1.3)
  }
  assert.equal(results().length, 2)
  assert.equal(results()[0].reward, 95)
})
test('scooter checkpoints in order and live ranking', () => {
  const { a, b, g, tick, go, results } = setup(4)
  tick(9.1)
  for (const id of ['mu', 'palm', 'dorm', 'hall', 'plaza']) {
    go(a, id)
    tick()
  }
  assert.equal(g.snapshot(a).race[0].name, 'A')
  tick(1.5)
  for (const id of ['mu', 'palm', 'dorm', 'hall', 'plaza']) {
    go(b, id)
    tick()
  }
  assert.equal(results()[0].reward, 125)
  assert.equal(results()[1].reward, 113)
  assert.equal(a.vehicle, 0)
})
test('finals revive, three rounds, exam ends', () => {
  const { a, b, act, tick, results, g } = setup(5)
  tick()
  b.task.hp = 0
  act(a, 'action')
  assert.equal(b.task.hp, 2)
  // Move to the edge of the arena before the first wave.
  for (const p of [a, b]) act(p, 'input', { x: 0, y: 1,run:true })
  tick(1.59)
  for (const p of [a, b]) act(p, 'input', { x: 0, y: 0 })
  for (let round = 0; round < 3; round++) {
    const r = g.runs.get(a.task.id)
    for (const p of [a, b]) act(p, 'answer', { value: question(r.seed, r.round).answer })
    tick([9.9, 9.45, 0.05][round])
  }
  assert.equal(results().length, 2)
  assert.equal(results()[0].reward, 150)
})
test('vehicle transfer, attention loss, gigs, studying, event and disconnect', () => {
  const { a, b, act, tick, g, go } = setup(null)
  const vehicle = g.parked.find((v) => v.mode === 5)
  for (const p of [a, b]) {
    p.x = vehicle.x
    p.y = vehicle.y
    act(p, 'use')
  }
  assert.equal(b.ride, a.id)
  act(a, 'input', { x: -1, y: 0 })
  tick(0.4)
  assert.equal(a.x, b.x)
  assert.equal(a.stars, 1)
  act(a, 'input', { x: 0, y: 0 })
  act(a, 'use')
  assert.equal(b.ride, null)
  go(a, 'eng')
  act(a, 'use')
  act(a, 'action')
  tick()
  assert.equal(a.stars, 0)
  assert.equal(a.cash, 97)
  act(a, 'use')
  go(a, 'main')
  act(a, 'use')
  act(a, 'action')
  act(a, 'study', { value: a.quiz.answer })
  assert.ok(a.gpa > 3.2)
  act(a, 'use')
  tick(35)
  go(a, 'palm')
  act(a, 'emote', { i: 2 })
  assert.equal(a.cash, 122)
  act(a, 'start', { i: 2 })
  act(b, 'joinTask', { id: a.task.id })
  go(a, 'taco')
  tick()
  go(b, 'taco') // Close enough to take over if the carrier disconnects.
  g.remove(a)
  go(b, 'dorm')
  tick()
  assert.equal(b.cash, 155)
})

test('a departing taco carrier cannot relay the bag to a remote finish camper', () => {
  const { a, b, g, act, tick, go, results } = setup(2)
  go(a, 'taco')
  go(b, 'dorm')
  tick()
  const run = g.runs.get(b.task.id)
  assert.equal(run.carrier, a.id)
  const before = b.score
  act(a, 'leaveTask')
  tick()
  assert.equal(run.carrier, undefined)
  assert.equal(b.score, before)
  assert.equal(results().length, 0)
  assert.equal(b.task.objective, 'Pick up the tacos')
  go(b, 'taco')
  tick()
  assert.equal(run.carrier, b.id)
  go(b, 'dorm')
  tick()
  assert.equal(results()[0].reward, 80)
})
test('a failed mission gives the plain reason and a line of its own, a new one on the retry', () => {
  const { a, g, tick, act, results } = setup(0, 1)
  a.task.left = 0.01
  g.runs.get(a.task.id).left = 0.01
  tick()
  act(a, 'retryTask')
  g.runs.get(a.task.id).left = 0.01
  tick()
  const [first, second] = results()
  assert.equal(first.note, 'Time ran out.')
  assert.ok(first.quip && second.quip && first.quip !== second.quip)
})
test('an exam question can be read standing still, and the Fs fly only between questions', () => {
  const { a, act, tick, g } = setup(5, 1)
  tick()
  const r = g.runs.get(a.task.id)
  tick(10)
  assert.equal(a.task.hp, 3)
  assert.equal(r.notes.length, 0)
  act(a, 'answer', { value: question(r.seed, r.round).answer })
  tick(0.5)
  assert.ok(r.notes.some((note) => !note.coffee))
  assert.equal(a.task.answers, false)
  const asked = r.round
  act(a, 'answer', { value: true })
  assert.equal(r.round, asked)
  tick(4)
  assert.equal(a.task.answers, true)
  assert.equal(r.notes.length, 0)
})
test('the answer that clears a phase costs nobody a heart, even on the last tick of the clock', () => {
  for (const before of [1, 3, 5]) {
    const { a, b, act, tick, g } = setup(5)
    tick()
    const r = g.runs.get(a.task.id), mine = b.task
    Object.assign(r, { correct: before, phase: Math.floor(before / 2), newRound: r.elapsed })
    act(a, 'answer', { value: question(r.seed, r.round).answer })
    tick()
    assert.equal(mine.hp, 3, before + 1 + ' correct')
  }
})
