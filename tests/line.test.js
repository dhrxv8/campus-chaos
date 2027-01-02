// The line between a player and the server: smooth on a bad one, forgiving when it drops.
import test, { mock } from 'node:test'
import assert from 'node:assert/strict'
import { Hub, GRACE } from '../server/hub.js'
import { Playback } from '../client/core/playback.js'
import { TICK } from '../client/core/config.js'
const TIME = 1000 / TICK
// A server and browsers in one process, joined by lines with their own delay. Nothing waits for real time.
function world(t, { lag = () => 20 } = {}) {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] })
  let now = 0
  const real = performance.now, hub = new Hub(), lines = [], old = {}
  performance.now = () => now
  class Line {
    constructor() {
      this.readyState = 0
      this.bufferedAmount = 0
      lines.push(this)
      const side = (this.server = { identity: null, bufferedAmount: 0, readyState: 1, close: () => this.end(1005), terminate: () => this.end(1006) })
      let due = 0
      // Messages keep their order, as on a real socket.
      const later = (fn) => setTimeout(() => this.cable && fn(), (due = Math.max(due, now + lag())) - now)
      side.send = (s) => this.cable && later(() => this.onmessage?.({ data: s }))
      this.send = (s) => this.cable && setTimeout(() => this.cable && hub.message(side, JSON.parse(s), 'ip'), lag())
      this.cable = world.up
      setTimeout(() => (this.cable ? ((this.readyState = 1), this.onopen?.()) : this.end(1006)), 5)
    }
    // Both ends hear about it, each in their own time.
    end(code) {
      if (this.readyState === 3) return
      this.readyState = 3
      this.server.readyState = 3
      hub.drop(this.server, code === 1006 || code === 4000)
      if (code !== 4000) setTimeout(() => this.onclose?.({ code }), 1)
    }
    close(code = 1005) { this.end(code) }
    // Pulled plug: no close, no messages, both sides still think it is open.
    cut() { this.cable = false }
  }
  world.up = true
  for (const [k, v] of Object.entries({ window: globalThis, WebSocket: Line, location: { protocol: 'http:', origin: 'http://x', search: '' }, document: { querySelector: () => ({ open: false }) }, addEventListener: () => {}, removeEventListener: () => {} })) (old[k] = Object.getOwnPropertyDescriptor(globalThis, k)), Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true })
  const nets = []
  t.after(() => {
    for (const n of nets) n.stop()
    performance.now = real
    mock.timers.reset()
    for (const k in old) old[k] ? Object.defineProperty(globalThis, k, old[k]) : delete globalThis[k]
  })
  let left = TIME
  return {
    hub, lines,
    // Move time forward in small steps. `each` sees every drawn frame.
    async run(seconds, each = () => {}) {
      const { connect } = await import('../client/network.js')
      this.connect ??= connect
      for (let i = 0; i < seconds * 250; i++) {
        now += 4
        mock.timers.tick(4)
        if ((left -= 4) <= 0) (left += TIME), hub.tick()
        if (i % 4 === 0) each(now)
      }
    },
    async join(profile = {}) {
      const { connect } = await import('../client/network.js')
      const heard = [], net = connect({ name: 'Ann', look: 1, ...profile }, (m) => m.t !== 'state' && heard.push(m))
      nets.push(net)
      return { net, heard, line: () => lines.at(-1) }
    },
  }
}
const said = (h, t) => h.filter((m) => m.t === t)
test('a dead line: the page notices, comes back, and nothing is lost', async (t) => {
  const w = world(t), a = await w.join()
  await w.run(1)
  const s = [...w.hub.sessions.values()][0], id = s.p.id
  Object.assign(s.p, { cash: 321, score: 77, voice: true })
  const spot = { x: s.p.x, y: s.p.y }
  a.line().cut()
  await w.run(5)
  assert.equal(said(a.heard, 'line').length, 0, 'a short silence is not a lost line')
  await w.run(6)
  assert.deepEqual(said(a.heard, 'line').map((m) => m.up), [false, true])
  assert.equal(said(a.heard, 'line').at(-1).same, true)
  const now = [...w.hub.sessions.values()]
  assert.equal(now.length, 1)
  assert.equal(now[0].p.id, id)
  assert.deepEqual([now[0].p.cash, now[0].p.score, now[0].p.x, now[0].p.y], [321, 77, spot.x, spot.y])
  assert.equal(now[0].away, 0)
  assert.equal(a.net.online && !a.net.waiting, true)
  // Walking works again, and the numbering of moves carried on.
  const go = setInterval(() => a.net.send({ t: 'input', x: 1, y: 0, run: false }), TIME)
  await w.run(1)
  clearInterval(go)
  assert.ok(now[0].p.x > spot.x + 0.7, 'walked ' + (now[0].p.x - spot.x))
  assert.ok(Math.abs(a.net.sample().me.x - now[0].p.x) < 0.5)
})
test('friends still see someone who dropped out, standing still, until the minute is up', async (t) => {
  const w = world(t), a = await w.join(), b = await w.join({ name: 'Bo' })
  await w.run(1)
  const [sa] = w.hub.sessions.values()
  sa.p.input = { x: 1, y: 0 }
  world.up = false // and it cannot get back in
  sa.ws.terminate()
  await w.run(20)
  assert.ok(b.net.sample().players.some((q) => q.id === sa.p.id))
  assert.ok(Math.hypot(sa.p.vx, sa.p.vy) < 0.05)
  await w.run(GRACE - 18)
  assert.equal(b.net.sample().players.length, 0)
  assert.equal(w.hub.sessions.size, 1)
  assert.equal(w.hub.tickets.size, 1)
  await w.run(60)
  assert.equal(said(a.heard, 'offline').length, 1)
  assert.equal(a.net.online, false)
  assert.ok(a.net.sample().me, 'the solo campus takes over')
})
test('leaving on purpose is not a dropped line', async (t) => {
  const w = world(t), a = await w.join(), b = await w.join()
  await w.run(1)
  a.net.stop()
  await w.run(0.2)
  assert.equal(w.hub.sessions.size, 1)
  assert.equal(b.net.sample().players.length, 0)
  b.net.stop()
  assert.equal(w.hub.rooms.size, 0)
})
test('a restarted server puts friends back on the same private campus', async (t) => {
  const w = world(t), a = await w.join({ private: true })
  await w.run(1)
  const code = a.net.room, b = await w.join({ room: code, name: 'Bo' })
  await w.run(1)
  assert.equal(b.net.room, code)
  const lines = [...w.hub.sessions.keys()]
  for (const m of [w.hub.sessions, w.hub.rooms, w.hub.tickets]) m.clear()
  for (const ws of lines) ws.terminate()
  await w.run(3)
  assert.deepEqual([a.net.room, b.net.room], [code, code])
  assert.equal(w.hub.rooms.size, 1)
  assert.ok(w.hub.rooms.get(code).private && a.net.private)
  assert.equal(a.net.sample().players.length, 1)
  assert.equal(said(a.heard, 'line').at(-1).same, false)
})
test('a ticket works once, for its owner, and never for somebody banned', () => {
  const h = new Hub(), sock = (identity) => ({ identity, msgs: [], readyState: 1, bufferedAmount: 0, send(s) { this.msgs.push(JSON.parse(s)) }, close() { h.leave(this) }, terminate() { this.gone = true } })
  const join = (ws, more = {}) => (h.message(ws, { t: 'join', name: 'x', ...more }, 'ip'), ws)
  const a = join(sock('ann'), { private: true }), { ticket, id, room } = a.msgs[0]
  assert.match(ticket, /^[0-9a-f]{32}$/)
  h.drop(a, true)
  const thief = join(sock('eve'), { ticket, room })
  assert.ok(thief.msgs[0].t === 'welcome' && thief.msgs[0].id !== id && !thief.msgs[0].back)
  const again = join(sock('ann'), { ticket })
  assert.deepEqual([again.msgs[0].id, again.msgs[0].back, a.gone], [id, true, true])
  // Banned while away.
  const guest = h.sessions.get(thief), t2 = thief.msgs[0].ticket
  h.drop(thief, true)
  h.message(again, { t: 'ban', id: guest.p.id })
  const back = join(sock('eve'), { ticket: t2, room })
  assert.equal(back.msgs[0].t, 'reject')
  const third = join(sock('ann'), { ticket })
  assert.notEqual(third.msgs[0].id, id, 'an old ticket is worth nothing')
})
test('starting over while the old self is still waiting leaves one of you, with the progress', () => {
  const kept = new Map(), h = new Hub(() => {}, undefined, {
    attach(id, p) { if (!id || kept.get(id)?.on) return false; Object.assign(p, { cash: kept.get(id)?.cash ?? p.cash }); kept.set(id, { on: true }); return true },
    release(id, p) { kept.set(id, { on: false, cash: p.cash }) },
  })
  const sock = () => ({ identity: 'ann', msgs: [], readyState: 1, bufferedAmount: 0, send(s) { this.msgs.push(JSON.parse(s)) }, close() {}, terminate() {} })
  const a = sock()
  h.message(a, { t: 'join', name: 'x' }, 'ip')
  h.sessions.get(a).p.cash = 999
  h.drop(a, true)
  const b = sock()
  h.message(b, { t: 'join', name: 'x' }, 'ip')
  assert.equal(h.sessions.size, 1)
  assert.equal(h.sessions.get(b).p.cash, 999)
  assert.equal(b.msgs[0].saving, true)
})
// How steadily somebody else walks across the screen when their snapshots come in clumps.
function steadiness(lateness, draw) {
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, shots = []
  let due = 0
  for (let i = 0; i < 200; i++) shots.push({ at: (due = Math.max(due, i / TICK + 0.03 + lateness(rand, i))), s: { time: i / TICK, me: { id: 'me', x: 0, y: 0 }, players: [{ id: 'a', x: i * 0.2, y: 0 }], npcs: [] } })
  const steps = []
  let last
  for (let f = 0, k = 0; f < 9 * 60; f++) {
    const now = 0.5 + f / 60
    while (k < shots.length && shots[k].at <= now) draw.push(shots[k].s, shots[k++].at)
    const x = draw.at(now, shots[k - 1].s)
    if (f > 90) steps.push(x - last)
    last = x
  }
  const mean = steps.reduce((a, b) => a + b) / steps.length
  return { jerk: Math.sqrt(steps.reduce((a, b) => a + (b - mean) ** 2, 0) / steps.length) / mean, worst: Math.max(...steps) / mean, stops: steps.filter((s) => s < mean * 0.05).length / steps.length }
}
const queued = () => { const p = new Playback(); return { push: (s, at) => p.push(s, at), at: (now, s) => (p.advance(now), p.place(s.players[0]).x) } }
// The way it was drawn before: from the last snapshot to this one, starting when it arrives.
const direct = () => { let a, b, got; return { push: (s, at) => ((a = b), (b = s), (got = at)), at: (now) => { const f = Math.min(1, (now - got) * TICK), x = a?.players[0].x ?? b.players[0].x; return x + (b.players[0].x - x) * f } } }
test('people walk evenly on a line that delivers unevenly', () => {
  const wifi = (rand) => rand() * 0.06, phone = (rand, i) => rand() * 0.05 + (i % 23 === 0 ? 0.12 : 0)
  for (const [name, late] of Object.entries({ wifi, phone })) {
    const now = steadiness(late, queued()), was = steadiness(late, direct())
    assert.ok(now.jerk < 0.14 && now.jerk < was.jerk / 4, name + ' ' + JSON.stringify({ now, was }))
    assert.ok(now.worst < 1.5 && now.stops < 0.01, name + ' ' + JSON.stringify({ now, was }))
  }
})
test('next to the server the queue stays short, and a new campus starts it afresh', () => {
  const p = new Playback(), shot = (time, x) => ({ time, me: { id: 'me', x: 0, y: 0 }, players: [{ id: 'a', x, y: 0, zone: '' }], npcs: [] })
  for (let i = 0; i < 60; i++) p.push(shot(100 + i / TICK, i * 0.2), i / TICK + 0.002 * (i % 2))
  p.advance(59 / TICK + 0.01)
  assert.ok(p.delay < 0.07, String(p.delay))
  p.push(shot(3, 50), 60 / TICK)
  p.advance(60 / TICK + 0.01)
  assert.equal(p.shots.length, 1)
  assert.equal(p.place({ id: 'a', x: 50, y: 0, zone: '' }).x, 50)
  // Through a door, or picked up and put down far away: no sliding across the map.
  p.push(shot(3.05, 90), 61 / TICK)
  p.advance(61 / TICK + 0.05)
  assert.equal(p.place({ id: 'a', x: 90, y: 0, zone: '' }).x, 50)
  assert.equal(p.place({ id: 'a', x: 7, y: 0, zone: 'lab' }).x, 7)
})

test('remote mount and dismount animation anchors stay at the latest endpoint', () => {
  const playback = new Playback()
  for (const [time, x, step] of [[1, 0], [1.05, 1.7, [1.05, 1, -1.7, 0]], [1.1, 1.7], [1.15, .6, [1.15, 0, 1.1, 0]]]) {
    const q = { id: 'rider', x, y: 0, scooterStep: step }
    playback.push({ time, me: { id: 'viewer' }, players: [q], npcs: [] }, time)
    playback.advance(time)
    assert.equal(playback.place(q).x, x)
  }
})
test('a crew is told why a dropped friend is standing still', async (t) => {
  const w = world(t), a = await w.join(), b = await w.join({ name: 'Bo' }), line = b.line()
  await w.run(1)
  const [sa] = w.hub.sessions.values()
  a.net.send({ t: 'start', i: 6 })
  await w.run(0.5)
  b.net.send({ t: 'joinTask', id: sa.p.task.id })
  await w.run(0.5)
  line.end(1006)
  await w.run(0.5)
  assert.ok(said(a.heard, 'tip').some((m) => m.text === 'Bo lost the signal. Holding their spot.'))
})
