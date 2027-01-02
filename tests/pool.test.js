import './no-errand.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import pool, { ruling } from '../client/core/games/pool.js'
import { X, Z, R, D, pockets, group, rack, free, spot, distance, target, guide } from '../client/core/games/pool/table.js'
import { simulate, sample, warp, pace } from '../client/core/games/pool/sim.js'
import { choose } from '../client/core/games/pool/bot.js'
import { rng } from '../client/core/config.js'
import { Game } from '../client/core/game.js'
import { ANSWER } from '../client/core/arcade.js'

function match(seed = 3, level = 0) {
  const m = {
    now: 14, options: { level }, rand: rng(seed), events: [], rounds: 1,
    seats: ['Ann', 'Bo'].map((name) => ({ bot: true, name })),
    emit(kind, data) { this.events.push({ kind, ...data }) },
    clock(seat, seconds) { this.turn = seat === null ? null : { seat, until: this.now + seconds } },
  }
  pool.begin(m)
  return m
}
const shoot = (m, a = {}) => pool.act(m, m.play.seat, { type: 'shoot', id: m.play.id, angle: 0, power: 1, ...a })
function land(m) {
  m.now = m.memo.lands
  pool.tick(m)
}
const layout = (balls) => Object.assign(Array(16).fill(null), balls)
const stroke = (first, sunk = [], rail = false, rails = 0, pocket = 1) => ({
  first, sunk, rail, rails, hits: sunk.map((i) => [333, 'pot', i, pocket]),
})

test('pool: a full rack with the 8 in the middle and opposite back corners', () => {
  for (let n = 0; n < 32; n++) {
    const balls = rack(rng(n * 197))
    assert.equal(balls.filter(Boolean).length, 16)
    const row = balls.flatMap((b, i) => b[0] > 0.89 ? [i] : []).sort((a, b) => balls[a][1] - balls[b][1])
    assert.equal(row.length, 5)
    assert.notEqual(group(row[0]), group(row[4]))
    assert.ok(Math.abs(balls[8][0] - 0.778) < 0.001 && balls[8][1] === 0)
    assert.ok(balls.every((a, i) => balls.slice(i + 1).every((b) => distance(a, b) >= D)))
    assert.ok(free(balls, balls[0], true))
  }
})

test('pool: the break needs a pot or four different object balls to a rail and never assigns groups', () => {
  const m = match(), p = m.play
  assert.ok(ruling(p, stroke(1, [], true, 3)).rerack)
  assert.ok(!ruling(p, stroke(1, [], true, 4)).foul)
  const legal = ruling(p, stroke(1, [11]))
  assert.ok(legal.keep && !legal.take)
  const black = ruling(p, stroke(1, [8, 0]))
  assert.ok(black.respot && black.foul && !black.keep && black.winner === undefined)
  const after = p.balls.with(8, null)
  assert.ok(free(after, spot(after, true)))
  const onSpot = layout({ 0: [X / 2, 0] })
  assert.ok(distance(onSpot[0], spot(onSpot, true)) >= D, 'respot the 8 clear of the cue')
  shoot(m, { power: 0.06 })
  land(m)
  assert.ok(p.break && p.hand && p.kitchen && p.seat === 1)
  shoot(m)
  land(m)
  assert.ok(!p.break && !p.hand)
  assert.deepEqual(p.groups, [0, 0])
})

test('pool: first clean pot assigns groups, mixed pots, misses, wrong first contact and rail fouls', () => {
  const m = match(), p = m.play
  Object.assign(p, { break: false, balls: layout({ 0: [0, 0], 10: [0, -0.32], 8: [0.5, 0], 2: [-1, 0] }) })
  assert.equal(ruling(p, stroke(1, [12, 6])).take, 2)
  assert.equal(ruling(p, stroke(1, [12, 0])).take, 0)
  assert.equal(ruling(p, stroke(8, [10])).foul, 'Wrong ball first')
  shoot(m, { angle: -Math.PI / 2, power: 0.32 })
  assert.deepEqual(p.score, [0, 0], 'no scoreboard spoilers')
  land(m)
  assert.deepEqual(p.groups, [2, 1])
  assert.deepEqual(p.score, [7, 6])
  assert.equal(p.seat, 0)
  assert.equal(target(p), 8)
  p.seat = 1
  assert.equal(ruling(p, stroke(10, [2])).foul, 'Wrong ball first')
  assert.ok(ruling(p, stroke(2, [10, 2])).keep)
  assert.ok(!ruling(p, stroke(2, [10])).keep)
  assert.equal(ruling(p, stroke(0)).foul, 'Missed every ball')
  assert.equal(ruling(p, stroke(2)).foul, 'No rail after contact')
  const safe = ruling(p, stroke(2, [], true))
  assert.ok(!safe.foul && !safe.keep)
})

test('pool: scratch gives the other seat a clean placement, never on a ball, rail or pocket', () => {
  const m = match(), p = m.play
  const place = (x, z) => pool.act(m, p.seat, { type: 'place', id: p.id, x, z })
  place(-0.3, 0)
  assert.equal(p.balls[0][0], -X / 2)
  place(-1, 0.1)
  assert.deepEqual(p.balls[0], [-1, 0.1])
  Object.assign(p, { break: false, hand: false, balls: layout({ 0: [0, 0], 1: [0.6, 0], 8: [-0.66, 0] }) })
  place(-1, 0)
  assert.deepEqual(p.balls[0], [0, 0])
  shoot(m, { angle: Math.PI / 2 })
  land(m)
  assert.equal(p.seat, 1)
  assert.ok(p.hand && !p.kitchen && free(p.balls, p.balls[0]))
  assert.match(m.events.at(-1).text, /Scratch/)
  assert.ok(m.events.at(-1).joke)
  const start = p.balls[0]
  for (const pos of [[2, 0], [Infinity, 0], [0, -Z + R], p.balls[1], p.balls[8]]) place(...pos)
  assert.deepEqual(p.balls[0], start)
  place(0.9, 0.3)
  assert.deepEqual(p.balls[0], [0.9, 0.3])
})

test('pool: last solid and 8 together loses, as do scratch, wrong ball and wrong pocket on the 8', () => {
  const p = { break: false, seat: 1, groups: [2, 1], balls: layout({ 0: [0, 0], 1: [1, 0], 8: [0, -0.32] }) }
  assert.equal(ruling(p, stroke(1, [1, 8]), 1).winner, 0)
  p.balls[1] = null
  for (const [hit, pots, pocket] of [[8, [0, 8], 1], [8, [8, 0], 1], [9, [8], 1], [8, [8], 2]]) {
    assert.equal(ruling(p, stroke(hit, pots), pocket).winner, 0)
  }
  assert.equal(ruling(p, stroke(8, [8]), 1).winner, 1)
})

test('pool: winning roll requires a call and clients and server wait for the same slow finish', () => {
  const m = match(), p = m.play
  Object.assign(p, { break: false, groups: [1, 2], balls: layout({ 0: [0, 0], 8: [0, -0.32] }) })
  const shot = { power: 0.35, angle: -Math.PI / 2 }
  shoot(m, shot)
  assert.equal(p.phase, 'aim')
  shoot(m, { ...shot, pocket: 1 })
  const s = p.shot
  assert.ok(s.slow && pace(s) > 1)
  assert.ok(Math.abs(warp(s, s.time + pace(s)) - s.time) < 0.0001)
  m.now = s.at + s.time
  pool.tick(m)
  assert.equal(p.phase, 'shot')
  assert.equal(pool.result(m), null)
  land(m)
  m.now += 2
  assert.deepEqual(pool.result(m).winners, [0])
  assert.equal(p.score[0], 8)
})

test('pool: inputs are finite, bounded and tied to the right seat, phase, round and stroke', () => {
  const m = match(), p = m.play, id = p.id
  pool.act(m, 1, { type: 'shoot', angle: 0, power: 1, id })
  for (const v of [NaN, -Infinity, '1', null, {}, []]) for (const field of ['angle', 'power', 'side', 'follow', 'pocket']) shoot(m, { [field]: v })
  for (const a of [{ id: id - 1 }, { power: -1 }, { type: 'fake' }, { pocket: 6 }, { pocket: 1.2 }]) shoot(m, a)
  assert.equal(p.phase, 'aim')
  shoot(m, { power: 3, side: -3, follow: 2 })
  const saved = p.shot
  assert.deepEqual([saved.power, saved.side, saved.follow], [1, -1, 1])
  shoot(m)
  assert.equal(p.shot, saved)
  assert.equal(m.turn, null)
  land(m)
  shoot(m, { id })
  assert.equal(p.phase, 'aim')
  m.rounds++
  pool.begin(m)
  shoot(m, { id })
  assert.equal(m.play.phase, 'aim')
})

test('pool: all six mouths accept a centre hit, cushions take side spin and first impact takes draw or follow', () => {
  for (const [i, [x, z]] of pockets.entries()) {
    const s = simulate([[0, 0]], { angle: Math.atan2(z, x), power: 0.52 })
    assert.deepEqual(s.sunk, [0])
    assert.equal(s.hits.at(-1)[3], i)
    assert.equal(s.end[0], null)
  }
  for (const side of [-1, 1]) {
    const s = simulate([[0.7, 0]], { angle: 0, power: 0.24, side })
    assert.ok(s.end[0][0] < X - 0.2 && s.end[0][1] * side < -0.08)
    assert.equal(s.hits[0][1], 'rail')
    assert.ok(!s.rail, 'rails before contact do not make a shot legal')
  }
  for (const follow of [-1, 1]) {
    const s = simulate([[-0.35, 0], [0, 0]], { angle: 0, power: 0.22, follow })
    assert.equal(s.first, 1)
    assert.ok(s.end[1][0] > 0.6 && (s.end[0][0] + D) * follow > 0.08)
  }
})

test('pool: compact repeatable paths agree with the first contact guide and final positions', () => {
  const rand = rng(49)
  for (let n = 0; n < 56; n++) {
    const balls = rack(rand), a = { angle: rand() * 0.12 - 0.06, power: rand(), follow: rand() * 2 - 1, side: rand() * 2 - 1 }
    const s = simulate(balls, a)
    assert.deepEqual(simulate(balls, a), s)
    assert.ok(s.time < 8 && JSON.stringify([s.paths, s.hits]).length < 9500)
    if (s.first && s.hits[0]?.[1] === 'click') assert.equal(guide(balls, a.angle).id, s.first)
    s.paths.forEach((path, i) => {
      if (!path) return assert.deepEqual(s.end[i], balls[i])
      assert.ok(path.every(Number.isInteger))
      assert.deepEqual(sample(path, -1), balls[i])
      for (let k = 3; k < path.length; k += 3) assert.ok(path[k] > path[k - 3])
      if (s.end[i]) {
        const [x, z] = sample(path, s.time + 1)
        assert.deepEqual([x, z], s.end[i])
        assert.ok(Math.abs(x) <= X - R && Math.abs(z) <= Z - R)
        assert.ok(s.end.every((b, j) => !b || i === j || distance([x, z], b) >= D - 0.0002))
      }
    })
  }
})

test('pool: bots respect groups, blockers, ball in hand and the called pocket', () => {
  const rand = rng(927)
  const p = { balls: layout({ 0: [-1, 0], 2: [0, -0.3], 8: [0.5, 0], 10: [-0.4, 0] }), hand: true, seat: 0, groups: [1, 2] }
  const a = choose(p, 2, rand)
  assert.ok(free(p.balls, a.from))
  const s = simulate(p.balls.with(0, a.from), a)
  assert.equal(s.first, 2)
  assert.ok(s.sunk.includes(2))
  p.balls[2] = null
  const b = choose(p, 2, rand), last = simulate(p.balls.with(0, b.from), b)
  assert.ok(b.pocket >= 0 && ruling(p, last, b.pocket).winner === 0)
})

test('pool: harder bots make more called eights from the same long cut', () => {
  const p = { seat: 0, groups: [1, 2], balls: layout({ 0: [-1, 0.45], 8: [0.2, 0.08] }) }
  const counts = [0, 0, 0]
  for (const level of counts.keys()) {
    const rand = rng(22)
    for (let i = 0; i < 60; i++) {
      const a = choose(p, level, rand)
      if (ruling(p, simulate(p.balls, a), a.pocket).winner === 0) counts[level]++
    }
  }
  assert.ok(counts[0] < counts[1] && counts[1] < counts[2] && counts[2] > 48, counts.join())
})

test('pool: every bot level plays whole racks', () => {
  for (const level of [0, 1, 2]) for (let i = 1; i <= 6; i++) {
    const m = match(1493 * i, level)
    for (let n = 0; n < 11000 && !pool.result(m); n++) {
      m.now += 0.05
      for (let j = 0; j < 2; j++) pool.bot(m, j)
      pool.tick(m)
    }
    const r = pool.result(m)
    assert.ok(r && r.places[0].seat === r.winners[0])
  }
})

test('pool: expired invite, spectator, background turns, shared aura and simultaneous rematch', () => {
  const sent = [], g = new Game((p, a) => sent.push([p.id, a]))
  const [a, b, c] = ['Ann', 'Bo', 'Cy'].map((name) => g.add(name, { name }))
  const op = (p, op, data) => g.action(p, { t: 'match', op, ...data })
  op(a, 'create', { game: 'pool' })
  op(a, 'invite', { id: b.id })
  const m = g.matches.get(a.match)
  g.time += ANSWER
  g.tick(0.05)
  assert.equal(m.asked[0].state, 'quiet')
  op(a, 'invite', { id: b.id })
  op(b, 'join', { code: a.match })
  op(c, 'watch', { code: a.match })
  op(a, 'start')
  const act = { type: 'shoot', angle: 0, power: 1, id: m.play.id }
  op(c, 'act', act)
  assert.equal(m.play.phase, 'aim')
  g.time = m.turn.until
  g.tick(0.05)
  assert.equal(m.play.phase, 'shot')
  assert.equal(g.snapshot(c).match.you, -1)
  assert.deepEqual(g.snapshot(c).play.shot, g.snapshot(b).play.shot)
  assert.deepEqual(m.seats.map((s) => s.id), [a.id, b.id])
  g.time = m.memo.lands
  g.tick(0.05)
  const players = [a, b], first = m.play.seat
  // Both players take a real shot. The first misses, then the other calls the eight.
  Object.assign(m.play, { break: false, groups: [1, 2], balls: layout({ 0: [0, 0], 8: [0, -0.32] }) })
  op(players[first], 'act', { ...act, id: m.play.id, power: 0.15, pocket: 1 })
  assert.equal(m.play.phase, 'shot')
  assert.equal(m.seats[first].played, true)
  g.time = m.memo.lands
  g.tick(0.05)
  const seat = m.play.seat
  assert.equal(seat, 1 - first)
  Object.assign(m.play, { break: false, groups: [1, 2], balls: layout({ 0: [0, 0], 8: [0, -0.32] }) })
  op(players[seat], 'act', { ...act, id: m.play.id, angle: -Math.PI / 2, power: 0.35, pocket: 1 })
  assert.equal(m.seats[seat].played, true)
  g.time = m.memo.lands
  g.tick(0.05)
  g.time += 2
  g.tick(0.05)
  assert.equal(m.phase, 'done')
  assert.deepEqual([players[seat].aura, players[1 - seat].aura, c.aura], [300, -80, 0])
  assert.equal(sent.filter(([, a]) => a.t === 'aura').length, 2)
  for (const p of [a, b, b, a]) op(p, 'again')
  g.tick(0.05)
  g.tick(0.05)
  assert.ok(m.phase === 'play' && m.rounds === 2 && m.play.break && g.matches.size === 1)
})
