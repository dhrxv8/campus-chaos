import test, { beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../client/core/game.js'
import { dist, rng, LAWN } from '../client/core/config.js'
import { blocked, sites } from '../client/core/world.js'
import { benches, tram, openWalk } from '../client/geo/navigation.js'
import { walkRoute, searched } from '../client/geo/walks.js'
import { npcTick, relocate, recall } from '../client/core/npcs.js'
import { deckAt } from '../client/geo/bridge-decks.js'
import { npcPose } from '../client/core/npc-motion.js'
import { band, company, localTrip, live, head, release, route, queueSpots, seatSide, freeBench, crowdTarget, reason, inWave, onlookers, PACE } from '../client/core/campus-life.js'
import { topple } from '../client/core/falls.js'
import { lifeLines } from '../client/core/npc-cast.js'

beforeEach((t) => {
  t.mock.method(Math, 'random', rng(7))
})

const dt = 0.05
const advance = (g, seconds, each) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    g.time += dt
    npcTick(g, dt)
    each?.()
  }
}
// A player who is there to keep people awake, with the crowd and the jokes switched off.
function scene(at = LAWN) {
  const g = new Game(() => {}), p = g.add('a', {})
  Object.assign(p, { x: at.x, y: at.y })
  const m = recall(g, p)
  Object.assign(m, { nextGreet: Infinity, nextIdle: Infinity, fresh: false })
  g.npc.nextLook = g.npc.nextShow = g.npc.life.nextWave = Infinity
  g.npc.tour.guide.zone = 'away'
  g.hour = 12
  return { g, p }
}
const pool = (g) => g.npcs.filter((n) => n.kind === 'student' && n.zone === 'away' && !n.who)
function student(g, at, far = 5) {
  const n = pool(g)[0]
  relocate(g, n, at)
  Object.assign(n, { far, nextRoute: Infinity, mood: 'chill', stride: 1 })
  return n
}

test('how many are about depends on the hour, the walk and the class change', () => {
  const { g } = scene()
  const at = (hour, place) => ((g.hour = hour), crowdTarget(g, place))
  assert.ok(at(3, sites.palm) < at(7, sites.palm))
  assert.ok(at(7, sites.palm) < at(13, sites.palm))
  assert.ok(at(13, sites.dorm) < at(13, sites.palm))
  const calm = at(13, sites.palm)
  g.npc.life.waveUntil = g.time + 10
  assert.ok(crowdTarget(g, sites.palm) >= calm + 3)
  assert.equal(reason(g), 'class')
  // Never a crowd, even between classes on Palm Walk.
  assert.ok(crowdTarget(g, sites.palm) <= 10)
})

test('a walk follows the mapped paths around buildings, and a search never runs away', () => {
  const way = route(sites.mu, sites.hayden)
  assert.ok(way.length > 0)
  assert.ok(way.every((q) => !blocked(q)))
  for (const lane of [0, -0.6, 0.6]) {
    const path = route(sites.mu, sites.hayden, lane)
    assert.equal(path.at(-1)?.x, sites.hayden.x)
    assert.equal(path.at(-1)?.y, sites.hayden.y)
    assert.ok(path.every((q, i) => openWalk(path[i - 1] || sites.mu, q, 0)))
    assert.ok(searched <= 1500)
  }
  assert.deepEqual(walkRoute(sites.palm, sites.mill, 50), [])
  assert.ok(searched <= 51)
})

test('friends walk side by side, and nobody is left behind', () => {
  const { g } = scene({ x: 877, y: 1190 })
  const lead = student(g, { x: 876.5, y: 1196 }), b = student(g, { x: 877.5, y: 1197 }), c = student(g, { x: 876, y: 1197.5 })
  band(g, [lead, b, c])
  lead.route = [{ x: 877, y: 1170 }]
  let widest = 0
  advance(g, 20, () => {
    widest = Math.max(widest, dist(lead, b), dist(lead, c))
    for (const n of [lead, b, c]) assert.ok(!blocked(n))
  })
  assert.ok(lead.y < 1184, 'got to ' + lead.y)
  assert.ok(widest < 5, 'spread out to ' + widest.toFixed(1))
})

test('a student sits on a real bench, holds the seat against a player, and gets up again', () => {
  const { g, p } = scene()
  const bench = freeBench(g, LAWN, 400)
  assert.ok(bench)
  const n = student(g, { x: bench.x, y: bench.y + seatSide(bench) * 1.2 })
  head(g, n, { why: 'bench', bench: bench.index, x: bench.x, y: bench.y + seatSide(bench) * 0.392 })
  assert.notEqual(freeBench(g, bench, 0.1)?.index, bench.index)
  n.route = [{ x: n.trip.x, y: n.trip.y }]
  // Not snapped onto the seat: a walk to its front, a turn, then down.
  let jump = 0, last = { x: n.x, y: n.y }, turned = 0
  advance(g, 6, () => {
    jump = Math.max(jump, dist(n, last))
    last = { x: n.x, y: n.y }
    if (n.activity?.step === 'turn') turned++
  })
  assert.equal(n.seated, bench.index)
  assert.ok(n.sitSide === 1 || n.sitSide === -1)
  assert.ok(jump < 0.15, 'moved ' + jump.toFixed(2) + ' in one tick')
  assert.ok(turned >= 5, 'turned for ' + turned + ' ticks')
  Object.assign(p, { x: bench.x, y: bench.y - seatSide(bench) * 0.9, zone: '', vehicle: 0 })
  g.action(p, { t: 'sit' })
  assert.notEqual(p.seated, bench.index)
  n.activity.until = g.time
  advance(g, 0.1)
  assert.equal(n.seated, undefined)
  // On their feet where they sat, for a moment, before they walk off.
  const up = { x: n.x, y: n.y }
  advance(g, 1)
  assert.ok(dist(n, up) < 0.05 && g.npc.life.seats.has(bench.index))
  advance(g, 0.4)
  assert.ok(!g.npc.life.seats.has(bench.index))
})

test('a line forms at a food door and moves up as people are served', () => {
  const site = sites.mu, spots = queueSpots(site)
  assert.ok(spots.length >= 2)
  assert.ok(spots.every((q) => !blocked(q)))
  const { g } = scene(site)
  const people = spots.map((q) => {
    const n = student(g, { x: q.x, y: q.y })
    head(g, n, { why: 'queue', site: 'mu', x: site.x, y: site.y })
    return n
  })
  // They walk up one behind the other.
  for (const n of people) n.route = [{ x: n.x + 0.2, y: n.y }]
  advance(g, 3)
  const line = () => g.npc.life.queues.get('mu')
  assert.equal(line().length, people.length)
  const first = people.find((n) => n.id === line()[0]), second = people.find((n) => n.id === line()[1])
  advance(g, 16)
  assert.ok(!line().includes(first.id))
  assert.ok(line()[0] === second.id || !line().includes(second.id))
})

test('a cyclist keeps rolling, walkers step out of the way, and a shove puts the rider on foot', () => {
  const { g } = scene({ x: 883, y: 1186 })
  const walker = student(g, { x: 877, y: 1186 }), rider = student(g, { x: 877, y: 1196 })
  Object.assign(rider, { mount: 'bike', vehicle: 3, route: [{ x: 877, y: 1170 }] })
  let dodged = false, fastest = 0, nearest = Infinity
  advance(g, 6, () => {
    dodged ||= walker.yielding?.end > g.time
    fastest = Math.max(fastest, Math.hypot(rider.vx, rider.vy))
    nearest = Math.min(nearest, dist(rider, walker))
    assert.ok(!blocked(rider) && Number.isFinite(rider.x))
  })
  assert.ok(dodged, 'nobody moved')
  assert.ok(fastest > PACE.bike - 0.5, 'top speed ' + fastest)
  assert.ok(nearest > 0.4, 'passed at ' + nearest)
  // Somebody who does not look round is steered round.
  const deaf = student(g, { x: 877, y: rider.y - 5 })
  deaf.script = { move: () => {} }
  let closest = Infinity
  advance(g, 3, () => (closest = Math.min(closest, dist(rider, deaf))))
  assert.ok(rider.y < deaf.y - 0.5, 'stuck behind them at ' + rider.y)
  assert.ok(closest > 0.4, 'rode into them, ' + closest)
  topple(g, rider, 0)
  advance(g, 0.1)
  assert.equal(rider.vehicle, 0)
  assert.equal(rider.mount, null)
  advance(g, 3)
  assert.ok(Number.isFinite(rider.x) && Number.isFinite(rider.y))
})

test('people look round when somebody goes over, and one of them films it', () => {
  const { g } = scene()
  const victim = student(g, { x: LAWN.x, y: LAWN.y })
  const near = [2, -2.4, 3].map((dx) => student(g, { x: LAWN.x + dx, y: LAWN.y + 0.5 }))
  onlookers(g, victim)
  for (const n of near) {
    assert.ok(Math.abs(n.heading - Math.atan2(victim.x - n.x, victim.y - n.y)) < 0.02)
    assert.ok(n.actEnd > g.time)
  }
  assert.equal(near.filter((n) => n.act === 22).length, 1)
})

test('local errands stay on the bridge, stop on Cady Mall and take a breather on the summit', () => {
  for (const [x, y, why, pose] of [[738,1132,'cady',npcPose.check], [696,508,'summit',npcPose.recover],
    [875.95,940,'bridge',npcPose.stretch], [431.3,200.5,'bridge',npcPose.stretch]]) {
    const { g } = scene({ x, y })
    const n = student(g, { x, y })
    const trip = localTrip(g, n)
    assert.equal(trip?.why, why)
    assert.ok(!blocked(trip))
    if (why === 'bridge') {
      const start = deckAt(x, y), end = deckAt(trip.x, trip.y)
      assert.equal(end.path, start.path)
      assert.ok(end.off < start.path.half - 0.38)
    }
    head(g, n, trip)
    n.route = route(n, trip)
    assert.ok(n.route.length)
    for (let tick = 0; tick < 650 && !n.activity; tick++) {
      live(g, n, dt, [])
      g.time += dt
      assert.ok(!blocked(n))
    }
    assert.equal(n.activity?.why, why)
    assert.equal(n.act, pose)
    assert.ok(Number.isFinite(n.heading))
    g.time = n.activity.until + 1
    live(g, n, dt, [])
    assert.equal(n.activity, null)
  }
})

test('students take an open rail platform and turn toward a train before it arrives', () => {
  const {g} = scene({x:422, y:565})
  const trip = localTrip(g, {x:422, y:565})
  assert.ok(trip.stop.rail)
  const car = tram(g.time)
  const n = student(g, {x:car.x + 7, y:car.y})
  n.stop = {x:n.x, y:n.y, rail:true, a:0}
  n.activity = {why:'stop', until:40}
  live(g, n, dt, [])
  assert.equal(n.act, npcPose.wave)
  assert.equal(n.heading, -1.57)
  assert.ok(!n.boarded)
})

test('nobody stands on the track while the light rail comes through', () => {
  const { g } = scene()
  // A stretch with room on both sides.
  g.time = 5
  const car = tram(g.time + 0.5), ahead = tram(g.time + 0.9)
  Object.assign(g.players.get('a'), { x: ahead.x + 10, y: ahead.y + 10 })
  const n = student(g, { x: ahead.x, y: ahead.y })
  advance(g, 0.4)
  assert.ok(n.yielding?.end > g.time || dist(n, ahead) > 0.5)
})

test('somebody at a stop only boards where no one can see', () => {
  const { g, p } = scene()
  const stop = { x: LAWN.x + 3, y: LAWN.y, a: 0, rail: true }
  const n = student(g, { x: stop.x, y: stop.y })
  Object.assign(n, { stop, activity: { why: 'stop', until: g.time + 1000 } })
  stop.x = tram(g.time).x
  stop.y = tram(g.time).y
  Object.assign(n, { x: stop.x, y: stop.y })
  Object.assign(p, { x: n.x + 3, y: n.y })
  advance(g, 0.1)
  assert.ok(!n.boarded, 'vanished in front of a player')
  Object.assign(p, { x: n.x + 42, y: n.y })
  n.stop = stop
  n.activity = { why: 'stop', until: g.time + 1000 }
  const now = tram(g.time + dt)
  Object.assign(stop, { x: now.x, y: now.y })
  advance(g, dt)
  assert.ok(n.boarded)
})

test('friends stop to say something, then carry on', () => {
  const { g } = scene({ x: 883, y: 1190 })
  const lead = student(g, { x: 876.5, y: 1196 }), b = student(g, { x: 877.5, y: 1196.5 })
  const group = band(g, [lead, b])
  lead.route = [{ x: 877, y: 1150 }]
  group.nextTalk = g.time + 2
  advance(g, 2.5)
  assert.ok(group.talkUntil > g.time)
  assert.ok(lead.conversation || lead.actEnd > g.time)
  const stopped = lead.y
  advance(g, 2)
  assert.ok(Math.abs(lead.y - stopped) < 0.2, 'walked on while talking')
  advance(g, 16)
  assert.ok(lead.y < stopped - 3, 'never carried on')
})

test('classes change every couple of minutes, in teaching hours only', () => {
  const { g } = scene()
  g.npc.life.nextWave = 0
  advance(g, dt)
  assert.ok(inWave(g))
  advance(g, 41)
  assert.ok(!inWave(g))
  g.npc.life.nextWave = 0
  g.hour = 22
  advance(g, dt)
  assert.ok(!inWave(g))
})

test('heads turn for somebody flying past, and talking by a bench gets a shush', () => {
  const { g, p } = scene()
  const n = student(g, { x: LAWN.x + 3, y: LAWN.y })
  Object.assign(p, { vehicle: 6, alt: 4 })
  advance(g, 1)
  assert.ok(Math.abs(n.heading - Math.atan2(p.x - n.x, p.y - n.y)) < 0.02)
  // Not every pass is worth a comment, but a few passes are.
  const said = []
  advance(g, 60, () => said.push(n.line))
  assert.ok(said.some((line) => lifeLines.flying.includes(line)))
  Object.assign(p, { vehicle: 0, alt: 0, speaking: true })
  Object.assign(n, { until: 0, quiet: 0, activity: { why: 'bench', until: g.time + 30 } })
  advance(g, 0.6)
  assert.ok(lifeLines.shush.includes(n.line), 'said ' + n.line)
})

test('a crowd asking for directions at once is answered a few at a time', () => {
  const { g } = scene()
  const people = Array.from({ length: 30 }, () => {
    const n = student(g, LAWN, 10)
    n.trip = { why: 'class', x: sites.hayden.x, y: sites.hayden.y }
    n.nextRoute = 0
    return n
  })
  advance(g, dt)
  const first = people.filter((n) => n.route.length).length
  assert.ok(first > 0 && first < people.length, first + ' routed in one tick')
  advance(g, 3)
  assert.ok(people.every((n) => n.route.length || n.activity || dist(n, LAWN) > 2))
})

test('people far from everybody take fewer, longer steps and still arrive', () => {
  const { g, p } = scene({ x: 877, y: 1190 })
  Object.assign(p, { x: 907, y: 1190 })
  const n = student(g, { x: 877, y: 1196 })
  n.route = [{ x: 877, y: 1170 }]
  let moves = 0, last = n.y
  advance(g, 4, () => {
    if (n.y !== last) moves++
    last = n.y
  })
  assert.ok(moves > 20 && moves <= 41, moves + ' steps in 80 ticks')
  assert.ok(n.y < 1193, 'only got to ' + n.y)
})

test('everything somebody was holding is given back when they leave', () => {
  const { g } = scene()
  const bench = freeBench(g, LAWN, 400)
  const n = student(g, { x: bench.x, y: bench.y + seatSide(bench) * 0.5 }), friend = student(g, LAWN)
  head(g, n, { why: 'bench', bench: bench.index, x: n.x, y: n.y })
  band(g, [n, friend])
  Object.assign(n, { mount: 'scooter', vehicle: 1 })
  release(g, n)
  assert.equal(g.npc.life.seats.size, 0)
  assert.equal(g.npc.life.groups.size, 0)
  assert.equal(friend.group, null)
  assert.equal(n.vehicle, 0)
  assert.ok(benches.length > 50)
})

test('over a few minutes people are seen doing things, and the first look is never a crowd', () => {
  const seen = new Set(), kinds = ['group', 'bench'], all = () => kinds.every((kind) => seen.has(kind))
  for (const [n, id] of ['palm', 'mu', 'hayden', 'main', 'gym', 'dorm', 'mill', 'plaza', 'cafe', 'stadium'].entries()) {
    if (n > 2 && all()) break
    const g = new Game(() => {}), p = g.add('a', {})
    Object.assign(p, { x: sites[id].x + 2, y: sites[id].y + 2 })
    for (let i = 0; i < 20 * 200; i++) {
      g.tick(dt)
      if (i % 20) continue
      const near = g.npcs.filter((n) => !n.zone && dist(n, p) < 26)
      assert.ok(near.length <= 13, id + ' had ' + near.length)
      if (i <= 200) assert.ok(near.length <= 9, id + ' started with ' + near.length)
      for (const n of near) {
        if (n.activity) seen.add(n.activity.why)
        if (n.group) seen.add('group')
        if (n.mount) seen.add(n.mount)
      }
    }
  }
  for (const kind of kinds) assert.ok(seen.has(kind), kind + ' never seen, only ' + [...seen])
})

// Too few people jog to count on meeting one in a few minutes, so the share is measured at the source.
test('a few newcomers in a hundred jog, more of them early, and some ride', () => {
  const { g } = scene(), share = (hour) => {
    g.hour = hour
    const count = { jog: 0, bike: 0, scooter: 0, '': 0 }
    for (let i = 0; i < 2000; i++) {
      const n = { ...pool(g)[0], kind: 'student', mount: '' }
      company(g, n, [], () => {})
      count[n.mount]++
    }
    return Object.fromEntries(Object.entries(count).map(([k, v]) => [k, v / 2000]))
  }
  const noon = share(12), early = share(8)
  assert.ok(noon.jog > 0.02 && noon.jog < 0.06, `${noon.jog} jog at noon`)
  assert.ok(early.jog > noon.jog * 1.4 && early.jog < 0.13, `${early.jog} jog at 8`)
  for (const ride of ['bike', 'scooter']) assert.ok(noon[ride] > 0.02 && noon[ride] < 0.09, `${noon[ride]} on a ${ride}`)
})

test('somebody sitting on the grass is on their feet before they walk off', () => {
  const { g } = scene()
  const n = student(g, LAWN)
  n.activity = { why: 'lawn', until: g.time + 1 }
  advance(g, 0.5)
  assert.equal(n.emote, npcPose.lounge)
  advance(g, 0.7)
  assert.equal(n.emote, 0)
  const up = { x: n.x, y: n.y }
  advance(g, 0.9)
  assert.ok(dist(n, up) < 0.05 && n.activity?.step === 'rise')
  advance(g, 0.5)
  assert.equal(n.activity, null)
})

test('one place with no way to it does not use up everybody else\'s route searching', () => {
  const { g } = scene()
  // Out on the lake, where no walk goes.
  const lost = student(g, LAWN), walker = student(g, { x: LAWN.x + 2, y: LAWN.y })
  head(g, lost, { why: 'class', x: sites.lake.x, y: sites.lake.y })
  lost.nextRoute = 0
  head(g, walker, { why: 'class', x: sites.hayden.x, y: sites.hayden.y })
  walker.nextRoute = 0
  advance(g, 1)
  assert.notEqual(lost.trip?.x, sites.lake.x)
  assert.ok(walker.route.length, 'nobody else got a route')
})

// A spot on the lawn west of Cady Mall where students used to stand for the rest of the day.
const STRANDED = { x: 748.9, y: 1139.4 }
test('somebody left out on a lawn finds the way back to a sidewalk', () => {
  assert.equal(walkRoute(STRANDED, sites.hayden).length, 0, 'no sidewalk near enough to search from')
  assert.ok(route(STRANDED, sites.hayden).length)
})

test('a rider gets out past a thin post instead of cutting the corner into it', () => {
  const { g } = scene({ x: 739, y: 1142 })
  const rider = student(g, STRANDED)
  Object.assign(rider, { mount: 'bike', vehicle: 3, nextRoute: 0, trip: { why: 'class', site: 'CHAPL', x: 730.28, y: 1191.39 } })
  let far = 0
  advance(g, 30, () => (far = Math.max(far, dist(rider, STRANDED))))
  assert.ok(far > 15, 'got ' + far.toFixed(1) + ' tiles')
})

test('no two passers-by around a player share a face, and nobody in a room does', () => {
  const g = new Game(() => {}), p = g.add('a', {})
  let moments = 0, doubles = 0
  advance(g, 90, () => {
    const faces = g.npcs.filter((n) => !n.zone && dist(n, p) < 26).map((n) => n.body)
    moments++
    if (new Set(faces).size < faces.length) doubles++
  })
  // Named characters keep their face, so one of them may still walk up to somebody who has it.
  assert.ok(doubles < moments * 0.12, `${doubles} of ${moments}`)
  for (let i = 0; i < 12; i++) {
    g.npc.rooms.clear()
    p.zone = 'mu'
    npcTick(g, dt)
    const inside = g.npc.rooms.get('mu')
    assert.equal(new Set(inside.map((n) => n.body)).size, inside.length)
  }
})
