// Every story chapter and friend mission, played to the end by one player and by two.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { sites } from '../client/core/world.js'
import { chapters } from '../client/core/story.js'
import { question } from '../client/core/exam.js'

function squad(n) {
  const log = [], g = new Game((p, m) => log.push({ to: p.id, ...m }))
  const all = Array.from({ length: n }, (_, k) => g.add('p' + k, { name: 'P' + k }))
  const act = (p, t, props = {}) => g.action(p, { t, ...props })
  const tick = (sec = 0.1) => { for (let k = 0; k < Math.round(sec * 20); k++) g.tick(0.05) }
  const go = (p, id) => Object.assign(p, { x: sites[id].x, y: sites[id].y, zone: p.zone.startsWith('party:') ? p.zone : '' })
  const results = () => log.filter((m) => m.t === 'result')
  return { g, all, act, tick, go, results }
}
// How a crew that knows what it is doing plays each one. Walking is tested in timing.test.js.
const plays = {
  0: ({ all, go, tick }) => { go(all[0], 'hall'); tick() },
  1: ({ all, go, tick, act }) => {
    go(all[0], 'mu'); go(all.at(-1), 'mu'); tick(); go(all.at(-1), 'taco'); tick()
    for (const p of all) go(p, 'loft')
    tick()
    for (let k = 0; k < 31; k++) { for (const p of all) act(p, 'action'); tick(1) }
  },
  3: ({ all, go, tick, act }) => {
    // Dance from the side path, then hang all three while the monitor watches.
    Object.assign(all[0], { x: sites.main.x - 4, y: sites.main.y - 2 }); tick(); act(all[0], 'action')
    go(all.at(-1), 'main')
    for (let k = 0; k < 3; k++) { act(all.at(-1), 'action'); tick(1.3) }
  },
  5: ({ g, all, tick, act }) => {
    for (let k = 0; k < 200 && all[0].task; k++) {
      const r = g.runs.get(all[0].task.id)
      for (const p of all) {
        if (!p.task) continue
        p.task.safe = 1e9
        if (r.round >= 0) act(p, 'answer', { value: question(r.seed, r.round).answer })
      }
      tick(1)
    }
  },
}
for (const n of [1, 2]) for (const [index, c] of chapters.entries()) test(`chapter ${index + 1} finishes with ${n} player(s)`, () => {
  const s = squad(n)
  for (const p of s.all) p.chapter = index
  s.act(s.all[0], 'story')
  assert.equal(s.all[0].task.i, c.mission)
  // Roll call is each person's own alarm; the rest can be joined.
  if (n > 1) c.mission ? s.act(s.all[1], 'joinTask', { id: s.all[0].task.id }) : s.act(s.all[1], 'story')
  if (c.mission) plays[c.mission](s)
  else for (const p of s.all) { s.go(p, 'hall'); s.tick() }
  assert.deepEqual(s.results().map((m) => [m.ok, m.chapter]), s.all.map(() => [true, index + 1]))
})
for (const n of [1, 2]) test(`delivery and the race finish with ${n} player(s)`, () => {
  const d = squad(n)
  d.act(d.all[0], 'start', { i: 2 })
  if (n > 1) d.act(d.all[1], 'joinTask', { id: d.all[0].task.id })
  d.go(d.all[0], 'taco'); d.tick(); d.go(d.all[0], 'dorm'); d.tick()
  assert.deepEqual(d.results().map((m) => m.ok), d.all.map(() => true))
  const race = squad(n)
  race.act(race.all[0], 'start', { i: 4 })
  if (n > 1) race.act(race.all[1], 'joinTask', { id: race.all[0].task.id })
  race.tick(10)
  for (const gate of ['mu', 'palm', 'dorm', 'hall', 'plaza']) { for (const p of race.all) race.go(p, gate); race.tick() }
  assert.deepEqual(race.results().map((m) => m.ok), race.all.map(() => true))
})
// Couch and tour are played through by one and two players in crew.test.js.
test('a pair can finish the group project, classmates doing their share', () => {
  const s = squad(2)
  s.act(s.all[0], 'start', { i: 7 })
  s.act(s.all[1], 'joinTask', { id: s.all[0].task.id })
  s.act(s.all[0], 'action')
  for (let k = 0; k < 400 && s.results().length < 2; k++) s.tick(1)
  assert.equal(s.results().length, 2)
  assert.equal(s.g.runs.size, 0)
})
