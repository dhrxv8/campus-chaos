import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { missions } from '../client/core/missions.js'
import { crewSize, lane } from '../client/core/crew.js'
import { fits, load } from '../client/core/carry.js'
import { blocked, sites } from '../client/core/world.js'
import { facts } from '../client/core/tour.js'
import { pack, unpack } from '../client/core/wire.js'
import { chapters } from '../client/core/story.js'
function crew(i, n = 2, begin = true) {
  const log = [], g = new Game((p, m) => log.push({ to: p.id, ...m }))
  const all = Array.from({ length: n }, (_, k) => g.add('p' + k, { name: 'P' + k }))
  const act = (p, t, props = {}) => g.action(p, { t, ...props })
  const tick = (sec = 0.05, each) => { for (let k = 0; k < Math.round(sec * 20); k++) { each?.(); g.tick(0.05) } }
  act(all[0], 'start', { i })
  const r = g.runs.get(all[0].task.id)
  for (const p of all.slice(1)) act(p, 'joinTask', { id: r.id })
  if (begin && r.stage === 'lobby') act(all[0], 'action')
  const results = () => log.filter((m) => m.t === 'result')
  return { g, r, all, act, tick, log, results }
}
const push = (all, act, x, y, run = false) => all.forEach((p) => act(p, 'input', { x, y, run }))
// Walks the couch from pick-up to the door the way real players would.
function carryHome({ g, r, all, act, tick, results }, limit = 400) {
  for (let s = 0; s < limit * 20 && !results().length; s++) {
    for (const p of all) {
      if (!p.task) continue
      if (!p.carrying) {
        const dx = r.couch.x - p.x, dy = r.couch.y - p.y
        act(p, 'input', { x: dx, y: dy, run: true })
        if (Math.hypot(dx, dy) < 1.8) act(p, 'use')
        continue
      }
      const near = r.walkers.some((q) => !q.hit && r.couch.y - q.y < 2.4 && q.y < r.couch.y)
      act(p, 'input', { x: 0, y: -1 })
      if (near || (r.stage === 'steps') || (r.stage === 'door' && Math.abs(r.couch.tilt) > 0.33)) act(p, 'action')
    }
    tick()
  }
}
test('new missions sit after the six the story uses', () => {
  assert.deepEqual(missions.slice(6).map((m) => m[0]), ['Couch Commute', 'Group Project', 'Totally Real Campus Tour'])
  assert.ok(chapters.every((c) => c.mission < 6))
  assert.deepEqual([6, 7, 8].map(crewSize), [[2, 4], [4, 6], [2, 6]])
})
test('the couch fits along the whole Palm Walk route, lengthways and turned', () => {
  const y = sites.palm.y
  for (let k = y + 32; k > y - 175; k -= 0.5) {
    assert.ok(fits(load('t', 'couch', lane(k), k, Math.PI / 2)), 'blocked at ' + k)
    assert.ok(Math.abs(lane(k) - lane(k - 0.5)) < 0.5)
  }
})
test('a lobby waits without using up the clock, then classmates fill in', () => {
  const { r, all, act, tick } = crew(6, 1, false)
  tick(20)
  assert.equal(r.stage, 'lobby')
  assert.equal(r.elapsed, 0)
  act(all[0], 'crew', { id: 'begin' })
  assert.equal(r.bots.length, 1)
  assert.equal(r.members.length, 1)
})
test('only the host starts, crews stop at their limit, projects close once they begin', () => {
  const a = crew(6, 5, false)
  assert.equal(a.r.members.length, 4)
  assert.equal(a.all[4].task, undefined)
  const b = crew(7, 4, false)
  b.act(b.all[1], 'action')
  assert.equal(b.r.stage, 'lobby')
  b.act(b.all[0], 'action')
  const late = b.g.add('late', { name: 'Late' })
  b.act(late, 'joinTask', { id: b.r.id })
  assert.ok(!late.task)
})
for (const n of [1, 2, 4])
  test('couch reaches the door with ' + n + ' player(s)', () => {
    const c = crew(6, n)
    carryHome(c)
    assert.equal(c.results().length, n)
    assert.ok(c.results()[0].reward > 100, JSON.stringify(c.results()[0]))
    assert.ok(c.r.elapsed > 60 && c.r.elapsed < 300, 'took ' + c.r.elapsed)
    assert.ok(c.all.every((p) => !p.carrying && !p.task && !blocked(p)))
    assert.equal(c.g.runs.size, 0)
  })
function lift(c) {
  const [a, b] = c.all, o = c.r.couch
  Object.assign(a, { x: o.x, y: o.y + 1.2 }); Object.assign(b, { x: o.x, y: o.y - 1.2 })
  c.act(a, 'use'); c.act(b, 'use')
  assert.ok(a.carrying && b.carrying)
  return o
}
test('pulling apart drops the couch, pushing opposite ways turns it, one person cannot lift', () => {
  const c = crew(6, 2), [a, b] = c.all, o = lift(c)
  push([a], c.act, 1, 0); push([b], c.act, -1, 0)
  const angle = o.angle
  c.tick(0.6)
  assert.ok(Math.abs(o.angle - angle) > 0.2, 'turned')
  assert.ok(o.grip > 80)
  o.angle = Math.PI / 2
  push([a], c.act, 0, 1); push([b], c.act, 0, -1)
  c.tick(4)
  assert.ok(!a.carrying && !b.carrying, 'dropped')
  assert.ok(o.condition < 100)
  Object.assign(a, { x: o.x, y: o.y + 1.2 })
  c.act(a, 'use')
  const y = o.y
  push([a], c.act, 0, 1)
  c.tick(1)
  assert.equal(o.y, y)
})
test('a heave needs everyone in the same moment', () => {
  const c = crew(6, 2), [a, b] = c.all, o = lift(c)
  Object.assign(o, { x: lane(c.r.props[1].y + 2.9), y: c.r.props[1].y + 2.9 })
  c.tick(0.5)
  assert.equal(c.r.stage, 'steps')
  c.act(a, 'action'); c.tick(1.2)
  assert.equal(c.r.done, 0)
  c.act(a, 'action'); c.tick(0.2); c.act(b, 'action'); c.tick(0.2)
  assert.equal(c.r.done, 1)
})
test('leaving or disconnecting while carrying keeps the couch playable', () => {
  const c = crew(6, 2), [a, b] = c.all
  lift(c)
  c.g.remove(b)
  c.tick(1)
  assert.equal(c.r.members.length, 1)
  assert.equal(c.r.bots.length, 1)
  assert.ok(!c.r.couch.hands.includes('p1'))
  c.all.pop()
  carryHome(c)
  assert.equal(c.results().length, 1)
  assert.ok(!blocked(a))
})
test('couch, headings and carrying survive the wire, and bystanders see the couch', () => {
  const c = crew(6, 2), by = c.g.add('by', { name: 'By' })
  lift(c); c.tick()
  Object.assign(by, { x: c.r.couch.x + 3, y: c.r.couch.y })
  for (const p of [c.all[0], by]) {
    const s = unpack(JSON.parse(JSON.stringify(pack(c.g.snapshot(p), {}))), {})
    const o = s.props.find((q) => q.kind === 'couch')
    assert.deepEqual(o.hands.sort(), ['p0', 'p1'])
    assert.ok(o.up)
    assert.equal(!!s.team, p !== by)
  }
  const t = crew(8, 2); t.tick()
  const s = unpack(JSON.parse(JSON.stringify(pack(t.g.snapshot(t.all[0]), {}))), {})
  assert.equal(s.npcs.filter((q) => q.kind === 'visitor').length, 5)
  assert.ok(Number.isFinite(s.npcs.find((q) => q.kind === 'visitor').heading))
})
function work(c, p) {
  const seat = c.r.seat.get(p.id), s = c.r.stations.find((s) => !s.busy && s.done < 4 && s.last !== p.id)
  if (seat.busy || !s) return
  Object.assign(p, { x: s.x, y: s.y + 0.55 })
  c.act(p, 'action')
}
test('nobody else’s data ever names the freeloader before the reveal', () => {
  const c = crew(7, 4)
  c.r.secret = 'p2'
  for (const p of c.all) p.task.role = p.id === 'p2' ? 'freeloader' : 'worker'
  const watch = () => {
    for (const p of c.all) {
      if (p.id === 'p2' || !p.task) continue
      const s = JSON.stringify(pack(c.g.snapshot(p), {}))
      assert.ok(!s.includes('freeloader"') && !/secret/.test(s) && !s.includes('You are the freeloader'))
    }
  }
  c.tick(30, () => { c.all.forEach((p) => work(c, p)); watch() })
  // Working and pretending look the same: same busy desk, no slide.
  const seen = c.r.stations.reduce((n, s) => n + s.done, 0)
  assert.ok(seen > 0)
  assert.equal(c.r.slides.length, seen)
})
test('fake work holds a desk like real work but adds no slide', () => {
  const c = crew(7, 4)
  c.r.secret = 'p0'
  const [a, b] = c.all, props = () => c.g.snapshot(c.all[3]).props.map((o) => [o.kind, (o.hands || []).length])
  Object.assign(a, { x: c.r.stations[0].x, y: c.r.stations[0].y + 0.5 }); c.act(a, 'action'); c.tick()
  const faking = props(); c.tick(6)
  assert.equal(c.r.stations[0].done, 0)
  Object.assign(b, { x: c.r.stations[0].x, y: c.r.stations[0].y + 0.5 }); c.act(b, 'action'); c.tick()
  assert.deepEqual(props(), faking); c.tick(6)
  assert.equal(c.r.stations[0].done, 1)
})
function finishDeck(c) {
  for (let k = 0; k < 230 * 20 && c.r.stage === 'work'; k++) { c.all.forEach((p) => p.task && work(c, p)); c.tick() }
  assert.equal(c.r.stage, 'vote')
}
test('catching the freeloader pays the workers, a tie lets them go', () => {
  for (const caught of [true, false]) {
    const c = crew(7, 4)
    c.r.secret = 'p1'
    finishDeck(c)
    assert.ok(c.r.finished)
    const votes = caught ? { p0: 'p1', p1: 'p0', p2: 'p1', p3: 'p1' } : { p0: 'p1', p1: 'p0', p2: 'p1', p3: 'p0' }
    c.act(c.all[0], 'crew', { id: 'p0' })
    assert.equal(c.r.seat.get('p0').vote, null, 'no voting for yourself')
    for (const p of c.all) c.act(p, 'crew', { id: votes[p.id] })
    c.tick(0.1)
    assert.equal(c.r.caught, caught)
    c.tick(10)
    const pay = Object.fromEntries(c.results().map((m) => [m.to, m.reward]))
    assert.equal(pay.p1 > 0, !caught)
    assert.equal(pay.p0, caught ? 165 : 85)
    assert.ok(c.all.every((p) => p.zone === '' && !p.task && !blocked(p)))
  }
})
test('running out of time leads to a vote, and quitting hands the seat to a classmate', () => {
  const c = crew(7, 4)
  c.r.secret = 'p3'
  c.g.remove(c.all[3])
  assert.ok(c.r.secret.startsWith('mate'))
  c.act(c.all[2], 'leaveTask')
  assert.equal(c.all[2].zone, '')
  c.tick(245)
  assert.equal(c.r.stage, 'vote')
  c.g.remove(c.all[1])
  c.tick(45); c.tick(12)
  assert.equal(c.results().length, 1)
  assert.equal(c.g.runs.size, 0)
})
test('alone, the group project still finishes with classmates', () => {
  for (const secret of [0, 1]) {
    const c = crew(7, 1), [p] = c.all
    if (secret) c.r.secret = 'p0'
    else if (c.r.secret === 'p0') c.r.secret = c.r.bots[0].id
    for (let k = 0; k < 330 * 20 && !c.results().length; k++) {
      if (c.r.stage === 'work') work(c, p)
      if (c.r.stage === 'vote') c.act(p, 'crew', { id: c.r.bots.find((b) => b.id === c.r.secret)?.id || c.r.bots[0].id })
      c.tick()
    }
    assert.equal(c.results().length, 1)
    assert.ok(c.r.finished, 'classmates and one player can finish the deck')
  }
})
function perform(c, p, good = true) {
  const f = facts[c.r.fact], left = c.r.until - c.r.elapsed, s = c.r.spot
  if (!f || p.id === c.r.guide) return
  if (!good) return c.act(p, 'input', { x: 0, y: 0 })
  let to = { x: s.x, y: s.y - 1 }
  if (f.hide) to = { x: s.x, y: s.y - 9 }
  if (f.huddle) to = s
  const d = Math.hypot(to.x - p.x, to.y - p.y)
  if (f.run && left < 4) c.act(p, 'input', { x: 0, y: Math.sin(c.g.time * 3) > 0 ? 1 : -1, run: true })
  else c.act(p, 'input', d > 0.3 ? { x: to.x - p.x, y: to.y - p.y, run: d > 1 } : { x: 0, y: 0 })
  if (c.r.stage === 'turn' && f.emote) c.act(p, 'emote', { i: f.emote })
  if (c.r.stage === 'turn' && f.jump) c.act(p, 'jump')
}
function runTour(c, good) {
  for (let k = 0; k < 400 * 20 && !c.results().length; k++) {
    const guide = c.all.find((p) => p.id === c.r.guide)
    if (guide && c.r.stage === 'pick') c.act(guide, 'crew', { id: String(c.r.cards[0]) })
    for (const p of c.all) {
      if (!p.task) continue
      if (['setup', 'turn'].includes(c.r.stage)) perform(c, p, good)
      else { const s = c.r.spot, d = Math.hypot(s.x - p.x, s.y - p.y); c.act(p, 'input', d > 1 ? { x: s.x - p.x, y: s.y - p.y, run: true } : { x: 0, y: 0 }) }
    }
    c.tick()
  }
}
for (const n of [1, 2, 6])
  test('tour with ' + n + ' player(s) can be aced', () => {
    const c = crew(8, n)
    runTour(c, true)
    assert.equal(c.results().length, n)
    assert.equal(c.r.hits, 4, c.results()[0].note)
    assert.ok(c.r.elapsed > 60 && c.r.elapsed < 300, 'took ' + c.r.elapsed)
  })
test('every fact can be acted out by a player, and doing nothing fails the ones that need it', () => {
  for (const [i, f] of facts.entries()) {
    for (const good of [true, false]) {
      const c = crew(8, 2)
      for (let k = 0; k < 40 * 20 && c.r.stage !== 'pick'; k++) c.tick()
      c.r.guide = 'p0'
      Object.assign(c.all[1], { x: c.r.spot.x, y: c.r.spot.y - 2 })
      c.r.cards = [i]
      c.act(c.all[0], 'crew', { id: String(i) })
      while (c.r.stage !== 'react') { perform(c, c.all[1], good); c.tick() }
      const s = c.r.score.get('p1'), did = f.once ? s.once : s.hold
      assert.equal(did, good || /Freeze/.test(f.ask), f.text)
    }
  }
})
test('acting out a fact from down the street does not count', () => {
  const c = crew(8, 2)
  for (let k = 0; k < 40 * 20 && c.r.stage !== 'pick'; k++) c.tick()
  c.r.guide = 'p0'
  c.r.cards = [0]
  c.act(c.all[0], 'crew', { id: '0' })
  while (c.r.stage !== 'react') {
    Object.assign(c.all[1], { x: c.r.spot.x, y: c.r.spot.y - 20 })
    if (c.r.stage === 'turn') c.act(c.all[1], 'emote', { i: 2 })
    c.tick()
  }
  assert.equal(c.r.score.get('p1').once, false)
})
test('the guide role changes hands, and a guide who quits is replaced', () => {
  const c = crew(8, 2), guides = new Set()
  for (let k = 0; k < 40 * 20 && c.r.stage !== 'pick'; k++) c.tick()
  assert.equal(c.r.guide, 'p0')
  c.act(c.all[1], 'crew', { id: String(c.r.cards[0]) })
  assert.equal(c.r.stage, 'pick', 'only the guide picks')
  c.g.remove(c.all[0])
  assert.notEqual(c.r.guide, 'p0')
  c.tick(200, () => c.r.guide && guides.add(c.r.guide))
  assert.ok(guides.size > 1)
  assert.equal(c.results().length, 1)
})
test('whoever is left on a crew is told who went and that a classmate took the spot', () => {
  const { g, all, log } = crew(6)
  g.remove(all[1])
  assert.deepEqual(log.filter((m) => m.t === 'tip' && m.to === 'p0').map((m) => m.text), ['P1 left. A classmate is filling in.'])
})

test('the group project card warns of the professor and never asks for a desk that will refuse', () => {
  const { r, all: [p], act, tick } = crew(7, 2)
  for (const seat of r.seat.values()) seat.think = Infinity
  const stand = (s) => { Object.assign(p, { x: s.x, y: s.y, vx: 0, vy: 0 }); tick() }
  const [desk, other] = r.stations
  stand(desk)
  assert.equal(p.task.hint, 'Research 0/4 · Press Space, then stay put.')
  desk.last = p.id
  tick()
  assert.equal(p.task.hint, 'Fresh eyes rule here. Try another station.')
  r.elapsed = 58
  tick()
  assert.equal(p.task.hint, 'Professor incoming! Fresh eyes rule here. Try another station.')
  stand(other)
  act(p, 'action')
  tick()
  assert.equal(p.task.hint, 'Typing… stay put, 6 s')
})

test('a tour performer who has to leave the ring is not told to go back to it', () => {
  const { r, all, tick } = crew(8, 2)
  for (let k = 0; k < 60 && r.stage === 'walk'; k++) tick(1)
  const p = all.find((q) => q.id !== r.guide)
  const put = (dy) => { Object.assign(p, { x: r.spot.x, y: r.spot.y + dy, vx: 0, vy: 0 }); tick() }
  r.fact = facts.findIndex((f) => f.hide)
  r.stage = 'setup'
  r.until = Infinity
  put(-9)
  assert.equal(p.task.objective, 'Act out the guide’s fact')
  assert.match(p.task.hint, /^Hide!/)
  r.fact = 0
  put(-9)
  assert.equal(p.task.hint, 'Get near the ring. ' + facts[0].ask)
  put(-1)
  assert.equal(p.task.hint, facts[0].ask)
})
