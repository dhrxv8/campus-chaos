import { blocked, elevation, openWalk, path, roofAt } from '../geo/navigation.js'
import { bridgeClearance, hasBridgeDeck } from '../geo/bridge-decks.js'
import { dist } from './config.js'
import { down } from './falls.js'
import { visible } from './social.js'
import { callSign, canSummonDuring, delivery, scooterClear, scooterReach, scooterStepTime } from './scooter.js'

const cooldown = 14, idleLimit = 70, maxSpeed = 5.65
const parkingGap = 1.35
const offsets = [0, 0.42, -0.42, 0.84, -0.84, 1.25, -1.25, 1.7, -1.7, Math.PI]
const shift = (p, direction, length) => ({ x: p.x + Math.sin(direction) * length, y: p.y + Math.cos(direction) * length })
const round = (n) => Math.round(n * 1000) / 1000

function occupied(g, point, owner, space) {
  for (const q of g.players.values())
    if (q !== owner && !q.zone && dist(point, q) < space) return true
  return false
}

function parkedRides(g, p) {
  const rides = [...g.parked]
  for (const [owner, reservation] of g.summons)
    if (owner !== p.id && !reservation.mounted) rides.push(reservation.ride)
  return rides
}

function crossesBridgeDeck(from, to) {
  const steps = Math.max(1, Math.ceil(dist(from, to) / (bridgeClearance / 2)))
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    if (hasBridgeDeck(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t)) return true
  }
  return false
}

function location(g, p, look) {
  if (blocked(p)) return
  const nearby = parkedRides(g, p)
  const floor = elevation(p.x, p.y)
  // Place the scooter in front of the player and leave a separate clear spot for the courier.
  for (const radius of [1.7, 1.46, 2.3, 2.85, 3.55]) for (const offset of offsets) {
    const angle = look + offset, q = shift(p, angle, radius), hero = shift(q, angle, 0.78)
    if (!path(q.x, q.y) || !openWalk(p, q, 0.2) || !openWalk(q, hero, 0.28)) continue
    if (!scooterClear(q.x, q.y, angle) || blocked(hero) || roofAt(q.x, q.y) || roofAt(hero.x, hero.y)) continue
    if (Math.abs(elevation(q.x, q.y) - floor) > 0.34 || Math.abs(elevation(hero.x, hero.y) - elevation(q.x, q.y)) > 0.2) continue
    if (occupied(g, q, p, 1.2) || occupied(g, hero, p, 1.2)) continue
    if (nearby.some((ride) => dist(q, ride) < parkingGap || dist(hero, ride) < 1.3)) continue
    if (crossesBridgeDeck(p, q) || crossesBridgeDeck(q, hero)) continue
    return { x: round(q.x), y: round(q.y), hx: round(hero.x), hy: round(hero.y), angle: round(Math.atan2(Math.sin(angle), Math.cos(angle))) }
  }
}

export function summon(g, p, command) {
  if (p.zone || !canSummonDuring(p.task) || p.ride || p.vehicle || p.carrying || p.match || p.seated != null ||
      p.scooterStep || down(p, g.time) || g.time - (p.jumpAt ?? -1) < 0.74) {
    g.tip(p, 'Call the Monsoon Courier from an open path while on foot.')
    return
  }
  if ((p.summonAgain ?? 0) > g.time) {
    g.tip(p, 'Give the Monsoon Courier a moment.')
    return
  }
  if (hasBridgeDeck(p.x, p.y)) {
    g.tip(p, 'Move clear of the bridge before calling the Monsoon Courier.')
    return
  }
  const look = Number.isFinite(command.look) ? command.look % (Math.PI * 2)
    : Math.hypot(p.vx, p.vy) > 0.2 ? Math.atan2(p.vx, p.vy) : p.face < 0 ? -Math.PI / 2 : Math.PI / 2
  const spot = location(g, p, look)
  if (!spot) {
    g.tip(p, 'Find a wider stretch of open path to summon a scooter.')
    return
  }
  const n = ++g.summonSequence, id = 'monsoon:' + n
  const start = g.time
  const event = { ...spot, id, owner: p.id, n, start }
  const ride = { x: spot.x, y: spot.y, id, owner: p.id, mode: 1, summoned: true, angle: spot.angle }
  g.summons.set(p.id, { event, ride, ready: start + delivery.ready, expires: start + idleLimit, mounted: false })
  p.summonAgain = start + cooldown
}

function step(g, p, ride, to, mount) {
  const from = { x: p.x, y: p.y }
  Object.assign(p, {
    ...to, vx: 0, vy: 0, speed: mount ? maxSpeed : 0, vehicle: mount ? 1 : 0,
    summonRide: mount ? ride.id : null, scooterHeading: ride.angle,
    scooterStep: [g.time, mount ? 1 : 0, round(from.x - to.x), round(from.y - to.y)],
    following: null, guide: false,
  })
}

export function useSummon(g, p) {
  if (p.scooterStep) return true
  const reservation = g.summons.get(p.id)
  if (!reservation) return false
  const { ride, ready, mounted, expires } = reservation
  if (p.summonRide && mounted) {
    if (Math.hypot(p.vx, p.vy) > 1.05) {
      g.tip(p, 'Brake before stepping off.')
      return true
    }
    const angle = p.scooterHeading
    if (crossesBridgeDeck(p, p)) {
      g.tip(p, 'Ride clear of the bridge before stepping off.')
      return true
    }
    // The scooter stays where it stopped, or is nudged to the nearest clear ground beside that.
    const nearby = parkedRides(g, p)
    const spot = [p, ...[.5, 1, 1.5].flatMap((reach) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => shift(p, angle + k * Math.PI / 4, reach)))]
      .find((q) => scooterClear(q.x, q.y, angle) && !nearby.some((r) => dist(q, r) < parkingGap) && (q === p || (openWalk(p, q, .085) && !crossesBridgeDeck(p, q))))
    if (!spot) {
      g.tip(p, 'Pull into a clear spot before stepping off.')
      return true
    }
    const parked = { ...ride, x: round(spot.x), y: round(spot.y), angle }
    const floor = elevation(p.x, p.y)
    // Either side, then behind or ahead, then a longer stride if the kerbside is crowded.
    const to = [.63, .95].flatMap((reach) => [1, -1, 2, 0].map((side) => shift(p, angle + side * Math.PI / 2, reach)))
      .find((q) => !blocked(q) && openWalk(p, q, 0.085) && !occupied(g, q, p, 0.45) &&
        Math.abs(elevation(q.x, q.y) - floor) <= 0.2 && !crossesBridgeDeck(p, q))
    if (!to) {
      g.tip(p, 'Pull alongside open, level ground before stepping off.')
      return true
    }
    reservation.ride = parked
    reservation.expires = g.time + idleLimit
    reservation.mounted = false
    step(g, p, reservation.ride, to, false)
    return true
  }
  if (p.zone || p.ride || p.vehicle || p.carrying || !canSummonDuring(p.task) || mounted || g.time >= expires ||
      g.time - (p.jumpAt ?? -1) < .74 || dist(p, ride) >= scooterReach) return false
  if (g.time < ready) {
    g.tip(p, 'Let the scooter touch down.')
    return true
  }
  if (crossesBridgeDeck(p, ride)) {
    g.tip(p, 'Move clear of the bridge to reach your scooter.')
    return true
  }
  if (!openWalk(p, ride, 0.09) || !scooterClear(ride.x, ride.y, ride.angle) ||
      Math.abs(elevation(p.x, p.y) - elevation(ride.x, ride.y)) > 0.34) return false
  reservation.mounted = true
  step(g, p, ride, { x: ride.x, y: ride.y }, true)
  g.tip(p, callSign + ' scooter · Shift to brake · E to step off')
  return true
}

export function discardSummon(g, p) {
  const mounted = g.summons.get(p.id)?.mounted || p.summonRide
  g.summons.delete(p.id)
  if (mounted && p.vehicle === 1 && !p.rental && !p.ride) p.vehicle = p.speed = p.vx = p.vy = 0
  delete p.summonRide
  delete p.scooterHeading
  delete p.scooterStep
}

export function summonTick(g) {
  for (const p of g.players.values()) {
    if (p.scooterStep && g.time - p.scooterStep[0] >= scooterStepTime) {
      delete p.scooterStep
      if (!p.summonRide) delete p.scooterHeading
    }
    const reservation = g.summons.get(p.id)
    const invalidRide = reservation?.mounted
      ? p.vehicle !== 1 || p.summonRide !== reservation.ride.id || p.zone || p.ride || p.match || p.carrying ||
        !Number.isFinite(p.scooterHeading)
      : !!p.summonRide
    if (invalidRide || (reservation && !reservation.mounted && g.time >= reservation.expires)) discardSummon(g, p)
  }
}

export function summonState(g, p, near) {
  const parked = [], summons = []
  if (p.zone) return { parked, summons }
  for (const { event, ride, mounted, ready } of g.summons.values()) {
    const owner = g.players.get(event.owner)
    if (!owner || !visible(p, owner)) continue
    if (!mounted && g.time >= ready && near(ride)) parked.push(ride)
    if (g.time < event.start + delivery.end && near(event)) summons.push(event)
  }
  return { parked, summons }
}
