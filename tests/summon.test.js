import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Game } from '../client/core/game.js'
import { LAWN, dist } from '../client/core/config.js'
import { callSign, delivery, scooterClear, scooterReach, scooterStepTime } from '../client/core/scooter.js'
import { drop } from '../client/core/streets.js'
import { move, sites } from '../client/core/world.js'
import { addSolid, blocked, elevation, openWalk, path, roofAt } from '../client/geo/navigation.js'
import { deckAt, hasBridgeDeck } from '../client/geo/bridge-decks.js'
import { summonCamera, summonStage } from '../client/three/summon.js'
import { Hub } from '../server/hub.js'
import { socket } from './socket.js'

const dt = .05
const update = (g, time) => {
  for (let i = 0; i < Math.ceil(time / dt); i++) g.tick(dt)
}
const makeGame = (start = 'lawn') => {
  const tips = [], g = new Game((p, m) => { if (m.t === 'tip') tips.push(m.text) })
  const p = g.add('driver', { name: 'Driver', start })
  return { g, p, tips }
}
const summon = (g, p, data = {}) => g.action(p, { t: 'summon', look: Math.PI, ...data })
const use = (g, p) => g.action(p, { t: 'use' })
const scooterIn = (s) => s.parked.find((v) => v.summoned)

test('a single campus delivery settles on an open, reachable outdoor path', () => {
  for (const start of ['lawn', 'plaza']) {
    const { g, p, tips } = makeGame(start)
    summon(g, p)
    const event = g.snapshot(p).summons[0]
    assert.ok(event)
    assert.ok(path(event.x, event.y) && scooterClear(event.x, event.y, event.angle))
    assert.ok(!roofAt(event.x, event.y) && !roofAt(event.hx, event.hy))
    assert.ok(openWalk(p, event, .18) && openWalk(event, { x: event.hx, y: event.hy }, .25))
    assert.ok(dist(event, p) < 4)
    for (let i = 0; i < 12; i++) summon(g, p, { x: -90, y: -30, owner: 'anything', look: Infinity })
    assert.deepEqual(g.snapshot(p).summons, [event])
    assert.equal(g.summons.size, 1)
    assert.match(tips.at(-1), /moment/)
    assert.equal(scooterIn(g.snapshot(p)), undefined)
    update(g, delivery.ready - .15)
    assert.equal(scooterIn(g.snapshot(p)), undefined)
    update(g, .2)
    assert.equal(scooterIn(g.snapshot(p)).id, event.id)
    assert.equal(p.vehicle, 0)
    update(g, delivery.end)
    assert.deepEqual(g.snapshot(p).summons, [])
    assert.ok(scooterIn(g.snapshot(p)))
  }
})

test('indoor, airborne, busy and inaccessible starts fail without reserving a vehicle', () => {
  const { g, p, tips } = makeGame()
  for (const status of [{ zone: 'hayden' }, { vehicle: 1 }, { carrying: 'couch' }, { seated: 0 }, { task: { i: 1 } }, { jumpAt: 0 }]) {
    Object.assign(p, status)
    summon(g, p)
    assert.equal(g.summons.size, 0)
    assert.equal(p.summonAgain, undefined)
    if ('zone' in status) p.zone = ''
    if ('vehicle' in status) p.vehicle = 0
    if ('carrying' in status) delete p.carrying
    if ('seated' in status) delete p.seated
    if ('task' in status) delete p.task
    if ('jumpAt' in status) delete p.jumpAt
  }
  Object.assign(p, { x: sites.hayden.cx, y: sites.hayden.cy })
  assert.ok(blocked(p))
  summon(g, p)
  assert.match(tips.at(-1), /open path/)
  assert.equal(g.summons.size, 0)
})

test('calls under Palm Walk and on its deck or approach cannot place a scooter on another level', () => {
  const { g, p, tips } = makeGame()
  for (const spot of [{ x: 876, y: 942 }, { x: 875.95, y: 922 }, { x: 1165.5, y: 944 }]) {
    assert.ok(deckAt(spot.x, spot.y))
    assert.ok(hasBridgeDeck(spot.x, spot.y))
    Object.assign(p, spot)
    summon(g, p)
    assert.equal(g.summons.size, 0)
    assert.equal(p.summonAgain, undefined)
    assert.match(tips.at(-1), /clear of the bridge/)
  }
  // The scooter and courier must also clear the edges when called nearby.
  Object.assign(p, { x: 873.7, y: 942 })
  assert.equal(hasBridgeDeck(p.x, p.y), false)
  summon(g, p, { look: Math.PI / 2 })
  const event = g.summons.get(p.id)?.event
  assert.ok(event)
  for (const [a, b] of [[p, event], [event, { x: event.hx, y: event.hy }]]) {
    for (let i = 0; i <= 20; i++) {
      const t = i / 20
      assert.equal(hasBridgeDeck(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t), false)
    }
  }
})

test('boarding and stepping off cannot teleport a scooter across a bridge deck', () => {
  const { g, p, tips } = makeGame()
  summon(g, p)
  update(g, delivery.ready + dt)
  const reservation = g.summons.get(p.id)
  Object.assign(p, { x: 874, y: 942 })
  Object.assign(reservation.ride, { x: 875.8, y: 942 })
  assert.equal(hasBridgeDeck(p.x, p.y), false)
  assert.ok(dist(p, reservation.ride) < scooterReach)
  use(g, p)
  assert.equal(p.vehicle, 0)
  assert.equal(reservation.mounted, false)
  assert.match(tips.at(-1), /clear of the bridge/)

  Object.assign(p, { x: reservation.ride.x = 870, y: reservation.ride.y = 942 })
  use(g, p)
  assert.equal(reservation.mounted, true)
  update(g, scooterStepTime + dt)
  Object.assign(p, { x: 876, y: 942, vx: 0, vy: 0 })
  use(g, p)
  assert.equal(reservation.mounted, true)
  assert.equal(p.vehicle, 1)
  assert.match(tips.at(-1), /clear of the bridge/)
})

test('two live clients and a late joiner get the same delivery, mount and dismount', () => {
  const h = new Hub()
  const driver = socket(h, { start: 'lawn', name: 'Rider' })
  const room = driver.msgs.find((m) => m.t === 'welcome').room
  const viewer = socket(h, { room, start: 'lawn', name: 'Viewer' })
  const p = h.sessions.get(driver).p
  const other = h.sessions.get(viewer).p
  const state = (ws) => ws.msgs.findLast((m) => m.t === 'state')
  h.message(driver, { t: 'summon', look: Math.PI, owner: other.id })
  h.tick()
  const event = state(driver).summons[0]
  assert.equal(event.owner, p.id)
  assert.deepEqual(state(viewer).summons, [event])
  const late = socket(h, { room, start: 'lawn', name: 'Late' })
  h.tick()
  assert.deepEqual(state(late).summons, [event])
  assert.equal(scooterIn(state(late)), undefined)
  const dx = Math.sin(event.angle), dy = Math.cos(event.angle)
  Object.assign(p, { x: event.x - dx * .8, y: event.y - dy * .8 })
  h.message(driver, { t: 'use' })
  assert.equal(p.vehicle, 0)
  update(h, delivery.ready)
  assert.equal(scooterIn(state(viewer)).id, event.id)
  assert.equal(scooterIn(state(late)).owner, p.id)
  Object.assign(other, { x: event.x, y: event.y })
  h.message(viewer, { t: 'use' })
  assert.equal(other.vehicle, 0)
  Object.assign(other, { x: LAWN.x, y: LAWN.y + 1.1, zone: '' })
  h.message(driver, { t: 'use' })
  h.message(driver, { t: 'use' })
  assert.equal(p.vehicle, 1)
  assert.equal(p.summonRide, event.id)
  h.tick()
  for (const ws of [viewer, late]) {
    assert.equal(scooterIn(state(ws)), undefined)
    const remote = state(ws).players.find((q) => q.id === p.id)
    assert.equal(remote.summonRide, event.id)
    assert.equal(remote.scooterStep[1], 1)
  }
  h.message(viewer, { t: 'use' })
  assert.ok(!other.ride)
  update(h, scooterStepTime + .1)
  h.message(driver, { t: 'use' })
  h.tick()
  assert.equal(state(driver).me.vehicle, 0)
  assert.equal(state(viewer).players.find((q) => q.id === p.id).scooterStep[1], 0)
  assert.equal(state(late).players.find((q) => q.id === p.id).summonRide, undefined)
  assert.equal(scooterIn(state(viewer)).id, event.id)
  assert.equal(scooterIn(state(late)).id, event.id)
  driver.close()
  h.tick()
  assert.equal(scooterIn(state(viewer)), undefined)
  assert.deepEqual(state(late).summons, [])
  viewer.close()
  late.close()
})

test('recall, idle expiry, forced exit and visibility preserve a single reservation', () => {
  const { g, p } = makeGame()
  const a = g.add('viewer', { name: 'Viewer', start: 'lawn' })
  summon(g, p)
  const first = g.snapshot(p).summons[0].id
  update(g, 14.05)
  summon(g, p)
  const second = g.snapshot(p).summons[0]
  assert.notEqual(second.id, first)
  assert.equal(g.summons.size, 1)
  a.blocks.add(p.id)
  assert.deepEqual(g.snapshot(a).summons, [])
  update(g, delivery.ready + .1)
  assert.equal(scooterIn(g.snapshot(a)), undefined)
  a.blocks.clear()
  a.zone = 'hayden'
  assert.equal(scooterIn(g.snapshot(a)), undefined)
  a.zone = ''
  assert.equal(scooterIn(g.snapshot(a)).id, second.id)
  Object.assign(p, { x: second.x, y: second.y })
  use(g, p)
  assert.equal(p.summonRide, second.id)
  drop(g, p)
  assert.equal(p.vehicle, 0)
  assert.equal(p.summonRide, undefined)
  assert.equal(scooterIn(g.snapshot(a)), undefined)
  assert.equal(g.summons.size, 0)
  g.tick(14)
  summon(g, p)
  assert.ok(g.summons.has(p.id))
  g.tick(72)
  assert.equal(g.summons.size, 0)
  assert.equal(scooterIn(g.snapshot(a)), undefined)
})

test('two calls near each other land at separate positions', () => {
  const { g, p } = makeGame()
  const a = g.add('viewer', { name: 'Viewer', start: 'lawn' })
  summon(g, p)
  summon(g, a)
  const events = g.snapshot(a).summons
  assert.equal(events.length, 2)
  assert.ok(dist(...events) >= 1.35)
})

test('dismount leaves another parked scooter clear and avoids a steep step', () => {
  const { g, p, tips } = makeGame()
  const guest = g.add('guest', { name: 'Guest', start: 'lawn' })
  summon(g, p)
  summon(g, guest)
  update(g, delivery.ready + dt)
  const own = g.summons.get(p.id).ride
  const other = g.summons.get(guest.id).ride
  Object.assign(p, { x: own.x, y: own.y })
  use(g, p)
  update(g, scooterStepTime + dt)
  Object.assign(p, { x: other.x, y: other.y, vx: 0, vy: 0 })
  use(g, p)
  // Stopped right on top of a friend's scooter: the player still gets off, and theirs is nudged clear.
  assert.equal(p.summonRide, null)
  const left = g.summons.get(p.id).ride
  assert.ok(dist(left, other) >= 1.35 && dist(left, other) < 2, 'parked ' + dist(left, other) + ' away')
  update(g, scooterStepTime + dt)
  Object.assign(p, { x: left.x, y: left.y })
  use(g, p)
  update(g, scooterStepTime + dt)
  assert.deepEqual(g.snapshot(p).parked.filter((ride) => ride.summoned), [other])

  // Both side landings cross steps in Hayden's north court. The rear landing stays level.
  const stair = { x: 748.8, y: 1111.1 }
  const floor = elevation(stair.x, stair.y)
  assert.ok(Math.abs(elevation(stair.x, stair.y - 0.63) - floor) > 0.2)
  Object.assign(p, { ...stair, scooterHeading: Math.PI / 2 })
  use(g, p)
  assert.equal(p.vehicle, 0)
  assert.ok(p.x < stair.x && Math.abs(p.y - stair.y) < 0.001)
  assert.ok(Math.abs(elevation(p.x, p.y) - floor) <= 0.2)
  update(g, scooterStepTime + dt)
  Object.assign(p, { x: stair.x, y: stair.y - 0.63 })
  use(g, p)
  assert.equal(p.summonRide, null)
})

test('mount state survives reconnect and is removed on departure', () => {
  const h = new Hub()
  const driver = socket(h, { start: 'lawn', name: 'Rider' })
  const welcome = driver.msgs.find((m) => m.t === 'welcome')
  const { p, room } = h.sessions.get(driver)
  h.message(driver, { t: 'summon', look: Math.PI })
  update(h, delivery.ready + dt)
  const ride = room.g.summons.get(p.id).ride
  Object.assign(p, { x: ride.x, y: ride.y })
  h.message(driver, { t: 'use' })
  assert.equal(p.summonRide, ride.id)
  h.drop(driver, true)
  const next = socket(h, { room: welcome.room, ticket: welcome.ticket })
  assert.equal(next.msgs.find((m) => m.t === 'welcome').back, true)
  assert.equal(h.sessions.get(next).p, p)
  assert.equal(room.g.summons.get(p.id).ride.id, ride.id)
  assert.equal(p.summonRide, ride.id)
  assert.equal(h.sessions.has(driver), false)
  next.close()
  assert.equal(room.g.summons.size, 0)
  assert.equal(h.sessions.size, 0)
})

test('stale scooter reservations or mount markers are cleared before moving', () => {
  for (const missing of ['reservation', 'mount marker']) {
    const { g, p } = makeGame()
    summon(g, p)
    update(g, delivery.ready + dt)
    const ride = g.summons.get(p.id).ride
    Object.assign(p, { x: ride.x, y: ride.y })
    use(g, p)
    assert.equal(p.summonRide, ride.id)
    if (missing === 'reservation') g.summons.delete(p.id)
    else delete p.summonRide
    g.tick(dt)
    assert.equal(p.vehicle, 0, missing)
    assert.equal(p.summonRide, undefined, missing)
    assert.equal(p.scooterHeading, undefined, missing)
    assert.equal(p.scooterStep, undefined, missing)
    assert.equal(g.summons.size, 0, missing)
  }
})

test('mount and dismount timing gate movement and require a safe braking speed', () => {
  const { g, p, tips } = makeGame()
  summon(g, p)
  update(g, delivery.ready + .05)
  const ride = scooterIn(g.snapshot(p))
  // On a clear path the player can mount immediately without taking a step.
  assert.ok(dist(p, ride) < scooterReach)
  use(g, p)
  assert.equal(p.scooterStep[1], 1)
  const start = { x: p.x, y: p.y }
  g.action(p, { t: 'input', x: Math.sin(ride.angle), y: Math.cos(ride.angle) })
  update(g, .10)
  assert.equal(dist(p, start), 0)
  update(g, .78)
  assert.equal(p.scooterStep, undefined)
  assert.ok(Math.hypot(p.vx, p.vy) > 1.05)
  use(g, p)
  assert.match(tips.at(-1), /Brake/)
  assert.equal(p.vehicle, 1)
  g.action(p, { t: 'input', x: 0, y: 0, run: true })
  update(g, .6)
  use(g, p)
  assert.equal(p.vehicle, 0)
  assert.equal(p.scooterStep[1], 0)
  assert.equal(blocked(p), false)
  const parked = scooterIn(g.snapshot(p))
  assert.equal(parked.id, ride.id)
  assert.ok(dist(parked, p) > .55 && dist(parked, p) < .72)
  use(g, p)
  assert.equal(p.vehicle, 0)
  update(g, scooterStepTime + .1)
  use(g, p)
  assert.equal(p.summonRide, ride.id)
})

test('steering turns progressively, brakes faster than coasting, and never gets through solid geometry', () => {
  const actor = { x: 39, y: 44, vx: 0, vy: 0, speed: 5.65, vehicle: 1, summonRide: 'monsoon:12', scooterHeading: Math.PI / 2 }
  for (let i = 0; i < 12; i++) move(actor, { x: 1, y: 0 }, dt)
  assert.ok(actor.vx > 4.8 && actor.vx < actor.speed)
  assert.ok(Math.abs(actor.vy) < .001)
  const coasting = { ...actor }, braking = { ...actor }, turning = { ...actor }
  for (let i = 0; i < 6; i++) {
    move(coasting, { x: 0, y: 0 }, dt)
    move(braking, { x: 1, y: 0, run: true }, dt)
    move(turning, { x: 0, y: 1 }, dt)
  }
  assert.ok(braking.vx < .1 * coasting.vx)
  assert.ok(turning.scooterHeading > .01 && turning.scooterHeading < .7)
  assert.ok(turning.vy > turning.vx)
  addSolid([[47, 42], [47.05, 42], [47.05, 47], [47, 47]])
  let nearest = 0
  for (let i = 0; i < 35; i++) {
    move(actor, { x: 1, y: 0 }, dt)
    nearest = Math.max(nearest, actor.x)
    assert.ok(scooterClear(actor.x, actor.y, actor.scooterHeading))
  }
  assert.ok(nearest > 46 && nearest < 46.9, 'reached the wall and did not get through it: ' + nearest)
  assert.ok(Math.abs(actor.y - 44) > 1, 'met head-on, it turns and rides along the wall: ' + actor.y)
})

test('a scooter that clips the corner of a wall glances off it and carries on', () => {
  // The wall starts a few centimetres inside the line of the ride. (Open ground at y 54.)
  addSolid([[57, 54.1], [57.05, 54.1], [57.05, 59], [57, 59]])
  const actor = { x: 52, y: 54, vx: 0, vy: 0, speed: 5.65, vehicle: 1, summonRide: 'monsoon:13', scooterHeading: Math.PI / 2 }
  for (let i = 0; i < 40; i++) {
    move(actor, { x: 1, y: 0 }, dt)
    assert.ok(scooterClear(actor.x, actor.y, actor.scooterHeading))
  }
  assert.ok(actor.x > 59 && Math.abs(actor.y - 54) < 1.5, 'stuck at the corner: ' + actor.x.toFixed(2) + ',' + actor.y.toFixed(2))
})

test('the 3D delivery descends, presents the scooter, salutes, ascends and releases its geometry', () => {
  const scene = new T.Scene(), stage = summonStage(scene)
  const event = { ...LAWN, hx: LAWN.x + .76, hy: LAWN.y, angle: 1.3, id: 'monsoon:1', n: 1, owner: 'driver', start: 4 }
  const state = { me: { id: 'driver', x: LAWN.x - 1, y: LAWN.y, vx: 0, vy: 0 }, players: [], parked: [], summons: [event] }
  const draw = (age) => { state.time = event.start + age; stage(state, () => 2, false) }
  draw(.31)
  const hero = scene.getObjectByName(callSign), scooter = scene.getObjectByName('Monsoon scooter')
  assert.ok(hero?.visible && hero.position.y > 2)
  assert.ok(scooter.visible)
  assert.ok(scene.getObjectByName('Monsoon lightning').visible)
  assert.ok(summonCamera(state).mix > .5)
  draw(.85)
  assert.ok(hero.position.y < .02)
  assert.ok(scooter.visible && scooter.position.y > 0)
  state.parked = [event]
  draw(1.42)
  assert.equal(scooter.visible, false)
  assert.ok(hero.visible && hero.scale.x > .8)
  draw(2.27)
  assert.ok(hero.position.y > 1.5)
  scene.traverse((o) => {
    if (o.geometry) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
  })
  draw(2.6)
  assert.equal(scene.getObjectByName(callSign), undefined)
  assert.equal(scene.children.find((o) => o.isPointLight).intensity, 0)
})

test('muted scooter delivery does not open an audio context', async () => {
  const before = { location: globalThis.location, document: globalThis.document, AudioContext: globalThis.AudioContext }
  globalThis.location = { search: '?muted' }
  globalThis.document = { hidden: false }
  globalThis.AudioContext = class { constructor() { assert.fail('created audio context with muted set') } }
  try {
    const { summonSounds } = await import('../client/summon-audio.js')
    const frame = summonSounds()
    const state = { me: { ...LAWN, id: 'driver', zone: '' }, summons: [{ ...LAWN, id: 'monsoon:1', start: 0 }] }
    for (const phase of Object.values(delivery)) frame({ ...state, time: phase + .05 })
  } finally {
    Object.assign(globalThis, before)
  }
})
