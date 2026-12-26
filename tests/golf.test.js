import test from 'node:test'
import assert from 'node:assert/strict'
import golf from '../client/core/games/golf.js'
import { holes, quick, full, BALL, CUP } from '../client/core/games/golf/holes.js'
import { simulate, sample, speedOf } from '../client/core/games/golf/sim.js'
import { rng } from '../client/core/config.js'

// The match core in miniature, with a repeatable random source.
function match(players, { seed = 1, options = 0, bots = true, rounds = 1 } = {}) {
  const m = {
    now: 50 + seed * 7, rounds, options: { holes: options }, rand: rng(seed), turn: null, events: [],
    seats: Array.from({ length: players }, (_, i) => ({ id: bots ? null : 'p' + i, name: 'P' + i, bot: bots, away: false })),
    emit(kind, data) { this.events.push({ kind, ...data }) },
    clock(seat, s) { m.turn = seat === null ? null : { seat, until: m.now + s } },
  }
  golf.begin(m)
  return m
}
function step(m) {
  m.now += 0.05
  if (m.turn && m.now > m.turn.until) { const { seat } = m.turn; m.turn = null; golf.timeout(m, seat) }
  m.seats.forEach((s, i) => { if (s.bot || s.away) golf.bot(m, i, 0.05) })
  golf.tick(m, 0.05)
  return golf.result(m)
}
const until = (m, test, seconds = 60) => { for (let i = 0; i < seconds * 20; i++) { if (test()) return true; step(m) } return test() }

test('golf: every hole can be finished under the cap by its bots', () => {
  for (const [id, hole] of holes.entries()) {
    const m = match(2, { seed: 3 + id })
    m.play.order = [id]
    golf.open(m, 0)
    m.memo.skill = [0.3, 0.3]
    assert.ok(until(m, () => m.play.phase === 'card', 220), hole.id + ' ended')
    assert.ok(Math.min(...m.play.strokes) < 7, hole.id + ' was holed: ' + m.play.strokes)
  }
})
test('golf: a bot match ends with every seat placed and lowest score first', () => {
  const m = match(2, { seed: 5 })
  let r
  until(m, () => (r = golf.result(m)), 900)
  assert.ok(r)
  assert.equal(r.places.length, 2)
  const [a, b] = r.places.map((p) => m.play.score[p.seat])
  assert.ok(a <= b && r.winners.includes(r.places[0].seat))
  assert.equal(m.play.card.length, 3)
  m.play.score.forEach((v, i) => assert.equal(v, m.play.card.reduce((sum, row) => sum + row[i], 0)))
  assert.ok(r.headline && r.sub)
})
test('golf: shots stay compact, end, replay exactly and never rest inside a wall or a moving obstacle', () => {
  const rand = rng(9), at = {}
  for (const hole of holes) for (let i = 0; i < 40; i++) {
    const s = simulate(hole, hole.tee, rand() * 6.28, rand(), rand() * 40)
    assert.ok(JSON.stringify([s.path, s.hits]).length < 9000, hole.id + ' path size')
    assert.ok(s.time < 20 && s.path.every(Number.isInteger))
    sample(s.path, s.time + 1, at)
    assert.ok(Math.hypot(at.x - s.end.x, at.y - s.end.y, at.z - s.end.z) < 0.01)
    if (s.out || s.sunk) continue
    const { x, y, z } = s.end, floor = hole.floor(x, z)
    assert.ok(floor && Math.abs(y - floor.h(x, z) - BALL) < 0.03, hole.id + ' rests on the turf')
    for (const w of hole.walls) {
      const k = Math.min(1, Math.max(0, ((x - w.ax) * w.dx + (z - w.az) * w.dz) / w.len))
      const top = w.ay + (w.by - w.ay) * k + w.high
      if (y < top) assert.ok(Math.hypot(x - w.ax - k * w.dx, z - w.az - k * w.dz) > w.w + BALL - 0.03, hole.id + ' rests clear of walls')
    }
    if (s.time < 12.4) for (const o of hole.movers) for (let t = 0; t < 7; t += 0.1) {
      const a = o.at(200 + t), dx = a.bx - a.ax, dz = a.bz - a.az, l = dx * dx + dz * dz
      const k = l ? Math.min(1, Math.max(0, ((x - a.ax) * dx + (z - a.az) * dz) / l)) : 0
      if (!a.off) assert.ok(Math.hypot(x - a.ax - k * dx, z - a.az - k * dz) > o.r + BALL - 0.02, hole.id + ' ' + o.kind + ' never drives through a resting ball')
    }
  }
})
test('golf: wherever a ball stops, some putt gets it moving again', () => {
  const rand = rng(21)
  for (const hole of holes) {
    let from = hole.tee
    for (let i = 0; i < 60; i++) {
      const s = simulate(hole, from, rand() * 6.28, 0.2 + rand() * 0.7, rand() * 40, { record: false })
      if (s.out || s.sunk) { from = hole.tee; continue }
      from = s.end
      let far = 0
      for (let k = 0; k < 16 && far < 0.8; k++) { const q = simulate(hole, from, k * 0.4, 0.5, 0, { record: false }).end; far = Math.max(far, Math.hypot(q.x - from.x, q.z - from.z)) }
      assert.ok(far > 0.8, `${hole.id} traps a ball at ${from.x.toFixed(2)}, ${from.z.toFixed(2)}`)
    }
  }
})
test('golf: the cup takes a gentle putt and lips out a rocket', () => {
  const lab = { ...holes[0], jets: [], movers: [] }, from = { x: lab.cup.x, z: lab.cup.z + 1.2 }
  assert.ok(speedOf(0.24) < 2.2)
  assert.ok(simulate(lab, from, 0, 0.27, 0).sunk)
  assert.ok(simulate(lab, { ...from, x: from.x + CUP * 2 }, 0, 0.27, 0).sunk === false)
  assert.ok(!simulate(lab, from, 0, 0.8, 0).sunk)
})
test('golf: a weak climb on the butte comes back down', () => {
  const b = holes[5], s = simulate(b, b.tee, Math.PI, 0.5, 0)
  assert.ok(b.left(s.end.x, s.end.z) > b.left(b.tee.x, b.tee.z) - 6)
  assert.ok(Math.max(...s.raw.map((r) => r[2])) > s.end.y + 0.1)
})
test('golf: junk and out-of-turn input do nothing', () => {
  const m = match(2, { bots: false })
  until(m, () => m.play.phase === 'aim', 10)
  const seat = m.turn.seat, before = JSON.stringify(m.play)
  for (const v of [NaN, Infinity, 'x', null, {}, undefined]) for (const type of ['aim', 'putt', 'go', null])
    golf.act(m, seat, { type, angle: v, power: v, at: v })
  golf.act(m, 1 - seat, { type: 'putt', angle: 0, power: 0.5 })
  golf.act(m, seat, { type: 'win', angle: 0, power: 1 })
  assert.equal(JSON.stringify(m.play), before)
  golf.act(m, seat, { type: 'putt', angle: 1e6, power: 99, at: -1e9 })
  assert.equal(m.play.phase, 'shot')
  assert.ok(m.play.shot.p === 1 && m.play.shot.start > m.now - 0.5)
  golf.act(m, seat, { type: 'putt', angle: 0, power: 1 })
  assert.equal(m.memo.shot, 1, 'one shot at a time')
})
test('golf: a player is picked up at seven, penalties cost one, and the score waits for the ball', () => {
  const m = match(2, { bots: false })
  until(m, () => m.play.phase === 'aim', 10)
  const seat = m.turn.seat
  for (let i = 0; i < 40 && !m.play.done[seat]; i++) {
    until(m, () => m.play.phase === 'aim')
    if (m.turn.seat === seat) {
      const had = m.play.strokes[seat]
      golf.act(m, seat, { type: 'putt', angle: Math.PI, power: 0.05 })
      assert.equal(m.play.strokes[seat], had)
    } else golf.act(m, 1 - seat, { type: 'putt', angle: Math.PI, power: 0.05 })
    until(m, () => m.play.phase !== 'shot')
  }
  assert.equal(m.play.strokes[seat], 7)
  assert.ok(m.play.done[seat])
  assert.ok(m.events.some((e) => e.kind === 'holed' && !e.sunk))
  const r = match(2, { bots: false })
  r.play.order = [2]
  golf.open(r, 0)
  until(r, () => r.play.phase === 'aim', 10)
  const s = r.turn.seat, lie = r.play.balls[s]
  golf.act(r, s, { type: 'putt', angle: 0, power: 0.29 })
  assert.ok(r.play.shot.out, 'a timid roof shot is lost')
  until(r, () => r.play.phase !== 'shot')
  assert.equal(r.play.strokes[s], 2)
  assert.deepEqual(r.play.balls[s], lie)
})
test('golf: a player who leaves mid-aim or mid-shot never stalls the match', () => {
  const m = match(2, { bots: false, seed: 4 })
  until(m, () => m.play.phase === 'aim', 10)
  const a = m.turn.seat
  golf.act(m, a, { type: 'putt', angle: 0, power: 0.6 })
  m.seats[a].away = true
  until(m, () => m.play.phase === 'aim', 30)
  m.seats[1 - a].away = true
  assert.ok(until(m, () => m.play.at > 0, 260))
})
test('golf: quick rounds always include the roof and change with each rematch', () => {
  assert.ok(quick.every((q) => q.length === 3 && q.includes(2)))
  assert.deepEqual([...full].sort(), [0, 1, 2, 3, 4, 5])
  assert.notDeepEqual(match(2, { rounds: 1 }).play.order, match(2, { rounds: 2 }).play.order)
})
test('golf: someone sitting in a hidden tab only costs the others a few seconds a turn', () => {
  const m = match(3, { seed: 8 })
  m.seats[1] = { ...m.seats[1], id: 'hidden', bot: false }
  const waits = []
  let seen = null, r = null
  for (let i = 0; i < 20 * 900 && !r; i++) {
    if (m.turn?.seat === 1 && m.turn !== seen) { seen = m.turn; waits.push(m.turn.until - m.now) }
    r = step(m)
  }
  assert.ok(r, 'the match ended')
  assert.equal(r.places.length, 3)
  assert.ok(waits.length > 3 && waits[0] > 19 && waits.slice(1).every((s) => s < 7), waits.join())
  // Coming back restores the full clock with the first touch.
  const n = match(2, { bots: false })
  until(n, () => n.play.phase === 'aim')
  const seat = n.turn.seat
  n.memo.quiet[seat] = true
  golf.act(n, seat, { type: 'aim', angle: 0, power: 0.2 })
  assert.ok(n.turn.until - n.now > 19)
})
