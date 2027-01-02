// What ordinary students are doing. Each one is on the way somewhere for a reason that fits the hour,
// alone or with friends, and does something when they get there. npcs.js decides who is on stage and
// when; this file only decides what they do there. Shared by solo play and the server.
//
// Nothing here is sent separately. A student on a bench has `seated`, a rider has `vehicle`, and
// everything else is position and an ordinary pose, so any renderer already draws most of it.
import { standIns } from './bodies.js'
import { dist, LAWN } from './config.js'
import { sites, destinations, blocked } from './world.js'
import { benches, openWalk, safePoint, seatAt, seatSide, tram } from '../geo/navigation.js'
import { walkRoute, searched, bypass, pieceAt } from '../geo/walks.js'
import { deckAt } from '../geo/bridge-decks.js'
import { coverAt } from '../geo/cartography.js'
import { props, platforms } from '../geo/streets-data.js'
import { chats, lifeLines } from './npc-cast.js'
import { movePedestrian, pedestrianClear, npcPose } from './npc-motion.js'
import { chat, pose, face, stand, crowded, spot, unseen, lifestyle, socialStop, pausing, startConversation, stopConversation, SEEN } from './npcs.js'
import { down } from './falls.js'

// Tiles a second. A walk is lifestyle pace, about one.
export const PACE = { jog: 2, skater: 2.4, bike: 3.6, scooter: 4.3 }
const RIDES = { bike: 3, scooter: 1 } // vehicle numbers the renderer draws
// Route searches are shared out: corners of the sidewalk graph per tick, and the most one walk may use.
const WAVE_EVERY = 150, WAVE_FOR = 40, SEARCH_PER_TICK = 600, LONGEST = 1500

export function initLife(g) {
  g.npc.life = { nextWave: 75, waveUntil: 0, seats: new Map(), queues: new Map(), waiting: new Map(), groups: new Set(), budget: SEARCH_PER_TICK, groupCount: 0 }
}
const hourOf = (g) => g.hour ?? 12
export const inWave = (g) => g.time < g.npc.life.waveUntil
const night = (h) => h >= 23 || h < 6

// ---- How many ----------------------------------------------------------------------
// The walks everybody uses. A player near one sees more people.
let hubs
const busyness = () => (hubs ??= [sites.palm, sites.plaza, sites.mu, sites.hayden, sites.main, LAWN])
export function crowdTarget(g, p) {
  const h = hourOf(g), busy = busyness().some((q) => dist(p, q) < 45), mill = dist(p, sites.mill) < 60
  if (night(h)) return mill ? 4 : 2
  const base = h < 8 || h >= 21 ? 3 : 4
  return base + (busy || (mill && h >= 18) ? 1 : 0) + (inWave(g) ? (busy ? 4 : 2) : 0)
}

// ---- Places to be -------------------------------------------------------------------
const code = new Map([...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'].map((c, i) => [c, i]))
// Seven characters a sign, as client/three/places/streetscape.js reads them.
function marks(text) {
  const out = []
  for (let i = 0; i < text.length; i += 7) {
    const v = [...text.slice(i, i + 7)].map((c) => code.get(c))
    out.push([(v[0] * 1024 + v[1] * 16 + (v[2] >> 2)) / 32, ((v[2] & 3) * 16384 + v[3] * 256 + v[4] * 4 + (v[5] >> 4)) / 32, (((v[5] & 15) * 64 + v[6]) / 1024) * Math.PI * 2])
  }
  return out
}
let stopList
export function stops() {
  return (stopList ??= [
    ...platforms.flatMap(([, name, spots]) => spots.map(([x, y, a]) => ({ x, y, a, rail: true, name }))),
    ...marks(props.busstop).map(([x, y, a]) => ({ x: x + Math.sin(a) * 0.5, y: y + Math.cos(a) * 0.5, a, rail: false })),
  ].filter((q) => !blocked(q)))
}
// A line starts at the door and runs whichever way is open.
const lines = new Map()
export function queueSpots(site) {
  let spots = lines.get(site.id)
  if (spots) return spots
  spots = []
  for (let i = 0; i < 12 && spots.length < 3; i++) {
    const a = i * Math.PI / 6, row = [1, 2, 3, 4, 5].map((k) => ({ x: site.x + Math.sin(a) * (0.5 + k * 0.8), y: site.y + Math.cos(a) * (0.5 + k * 0.8) }))
    const open = []
    for (const q of row) if (!blocked(q) && openWalk(open.at(-1) || site, q, 0.25)) open.push(q)
      else break
    if (open.length > spots.length) spots = open
  }
  lines.set(site.id, spots)
  return spots
}
export { seatSide }
const taken = (g, i) => g.npc.life.seats.has(i) || [...g.players.values()].some((p) => p.seated === i || p.toSeat?.bench === i)
export function freeBench(g, at, far, near = 0) {
  const list = benches.filter((b) => dist(b, at) < far && dist(b, at) >= near && !taken(g, b.index) && seatSide(b))
  return list[g.npc.int(list.length)]
}
function lawnSpot(g, at) {
  return spot(g, at, 3, 16, (q) => coverAt(q.x, q.y) === 1 && coverAt(q.x + 0.8, q.y) === 1 && coverAt(q.x - 0.8, q.y) === 1)
}

// ---- A player taking a seat -------------------------------------------------------------
// A player who asks for a bench walks the last steps to its front, turns round and sits, so
// nobody is seen to jump onto it. Any movement key calls it off.
const TURN = 0.4
const onIt = (g, p, bench, side) => {
  Object.assign(p, { ...seatAt(bench, side), vx: 0, vy: 0, seated: bench.index, sitSide: side, following: null })
  delete p.toSeat
  delete p.heading
}
export function takeSeat(g, p, bench, side) {
  const spot = seatAt(bench, side)
  // Already standing there.
  if (dist(p, spot) < 0.15) return onIt(g, p, bench, side), true
  let path = pedestrianClear(p, spot) ? [spot] : null
  // From behind: round whichever end is nearer.
  for (const end of p.x < bench.x ? [-1, 1] : [1, -1]) {
    if (path) break
    const x = bench.x + end * 0.95, way = [{ x, y: p.y }, { x, y: spot.y + side * 0.15 }, spot]
    if (way.every((q, i) => pedestrianClear(way[i - 1] || p, q))) path = way
  }
  if (!path) return false
  p.toSeat = { bench: bench.index, path, since: g.time, until: g.time + 6 }
  p.following = null
  return true
}
// The steering for this tick: the player's own, unless they are on their way to a seat.
export function seatWalk(g, p, input) {
  const walk = p.toSeat
  if (!walk) return input
  const bench = benches[walk.bench], side = seatSide(bench)
  if (input.x || input.y || p.zone || p.ride || p.vehicle || p.task || p.carrying || p.seated != null || p.jumpAt > walk.since || g.time > walk.until || dist(p, bench) > 3 || [...g.players.values(), ...g.npcs].some((a) => a !== p && a.seated === walk.bench)) {
    delete p.toSeat
    delete p.heading
    return input
  }
  const still = { x: 0, y: 0, run: false }
  if (walk.turned != null) {
    if (g.time >= walk.turned) onIt(g, p, bench, side)
    return still
  }
  while (walk.path.length > 1 && dist(p, walk.path[0]) < 0.25) walk.path.shift()
  const goal = walk.path[0], d = dist(p, goal)
  if (walk.path.length === 1 && d < 0.06) {
    walk.turned = g.time + TURN
    p.heading = side === 1 ? 0 : 3.14
    p.vx = p.vy = 0
    return still
  }
  // Eases off over the last step so as not to walk past.
  const pace = walk.path.length > 1 ? 1 : Math.min(1, Math.max(0.3, d * 1.6))
  return { x: ((goal.x - p.x) / d) * pace, y: ((goal.y - p.y) / d) * pace, run: false }
}

// ---- Getting there ------------------------------------------------------------------
// The mapped sidewalks, with the needless corners taken out and each walker keeping their own side.
export function route(from, to, lane = 0) {
  if (dist(from, to) < 20 && openWalk(from, to, 0.3)) return [{ x: to.x, y: to.y }]
  return longRoute(from, to, lane)
}
// Out on a lawn or a lot there may be no sidewalk near enough to start a search from, and whoever stood
// there never got another route. Walk straight to the nearest place that has one.
const ramps = new Map() // by spot and piece: the map does not move, and a hopeless spot is asked about often
function nearestOn(from, goal) {
  for (let r = 3; r <= 24; r += 3) {
    for (let k = 0; k < 12; k++) {
      const q = { x: from.x + Math.sin((k * Math.PI) / 6) * r, y: from.y + Math.cos((k * Math.PI) / 6) * r }
      if (openWalk(from, q, 0.1) && pieceAt(q) === goal) return q
    }
  }
  return null
}
function onRamp(from, to) {
  // Only if starting somewhere else could help.
  const goal = pieceAt(to)
  if (!goal || pieceAt(from) === goal) return []
  const key = `${Math.round(from.x)},${Math.round(from.y)},${goal}`
  let q = ramps.get(key)
  // The same square is not quite the same spot, so a remembered way is looked along again.
  if (q === undefined || (q && !openWalk(from, q, 0.1))) {
    if (ramps.size > 2000) ramps.clear()
    ramps.set(key, (q = nearestOn(from, goal)))
  }
  const path = q ? walkRoute(q, to, LONGEST) : []
  return path.length ? [{ x: from.x, y: from.y }, ...path] : []
}
function longRoute(from, to, lane) {
  let path = walkRoute(from, to, LONGEST)
  const out = []
  if (!path.length) path = onRamp(from, to)
  for (let i = 0; i < path.length - 1; ) {
    const before = out.at(-1) || from
    let next = i + 1
    while (next < path.length && blocked(path[next])) next++
    if (next === path.length) return []
    for (let k = next + 1; k < path.length && k <= i + 16 && dist(before, path[k]) < 12; k++)
      if (openWalk(before, path[k], 0.35)) next = k
    const q = path[next], d = dist(before, q) || 1
    i = next
    if (!openWalk(before, q, 0)) {
      const around = bypass(before, q, LONGEST)
      if (!around.length) return []
      out.push(...around.slice(1))
      continue
    }
    const moved = { x: q.x - ((q.y - before.y) / d) * lane, y: q.y + ((q.x - before.x) / d) * lane }
    out.push(lane && i < path.length - 1 && openWalk(before, moved) ? moved : { x: q.x, y: q.y })
  }
  return out
}
// True with a route to follow, false when there is no way there, nothing when this tick's
// searching is used up and it is worth asking again.
function planRoute(g, n, goal) {
  const life = g.npc.life
  if (life.budget <= 0) return
  const direct = dist(n, goal) < 20 && openWalk(n, goal, 0.3)
  n.route = direct ? [{ x: goal.x, y: goal.y }] : longRoute(n, goal, n.lane || 0)
  // A bridge walk or a summit has a clear line and no mapped path or room to spare.
  if (!n.route.length && dist(n, goal) < 20 && openWalk(n, goal, 0)) n.route = [{ x: goal.x, y: goal.y }]
  // A short hop costs a little too.
  life.budget -= 60 + (direct ? 0 : searched)
  return n.route.length > 0
}

// ---- Why ------------------------------------------------------------------------------
// [reason, weight] by hour. The first row whose hour has not passed applies.
const days = [
  [6, [['club', 4], ['home', 4], ['study', 1]]],
  [11, [['class', 10], ['coffee', 4], ['study', 2], ['stop', 2], ['gym', 2], ['bench', 2]]],
  [14, [['food', 7], ['class', 6], ['bench', 4], ['lawn', 3], ['study', 2], ['stop', 1]]],
  [18, [['class', 6], ['study', 4], ['gym', 3], ['food', 2], ['coffee', 2], ['bench', 3], ['lawn', 2], ['stop', 3]]],
  [23, [['food', 5], ['gym', 3], ['bench', 3], ['club', 4], ['home', 4], ['study', 2], ['stop', 2]]],
  [24, [['club', 4], ['home', 4], ['study', 1]]],
]
export function reason(g) {
  const h = hourOf(g)
  if (inWave(g)) return 'class'
  const mix = days.find(([until]) => h < until)[1]
  let roll = g.npc.r() * mix.reduce((a, [, w]) => a + w, 0)
  return mix.find(([, w]) => (roll -= w) < 0)?.[0] || mix[0][0]
}
const jobs = { food: ['food'], coffee: ['coffee'], gym: ['gym'], home: ['rest'], club: ['dance', 'party'] }
const notClass = new Set(['food', 'coffee', 'dance', 'party', 'rest', 'gym'])
const notBuildings = new Set(['stadium', 'lake', 'hill', 'palm', 'plaza', 'mill'])
const within = (g, n, list, near, far) => {
  const found = list.filter((q) => { const d = dist(n, q); return d > near && d < far && (q.id == null || q.id !== n.lastSite) })
  return found[g.npc.int(found.length)]
}
// Short breaks use the same pool and route budget as ordinary walks. No new
// actors arrive when someone enters a landmark. Keep bridge stops on the deck.
const breaks = [
  ...[[737,1115], [739,1142], [740,1170], [738,1184], [738,1213]].map(([x,y]) => ({ x, y, why: 'cady' })),
  ...[[692,508], [701,507], [697,514]].map(([x,y]) => ({ x, y, why: 'summit' })),
]
export function localTrip(g, n) {
  const hit = deckAt(n.x, n.y)
  if (hit && (hit.path.road || hit.path.id === 'palm' || hit.path.id === 'main')) {
    const { ux, uz, path } = hit
    // Follow the near railing, with enough clearance to pass a stopped walker.
    const segment = Math.max(1, path.at.findIndex(s => s >= hit.s))
    const [startX, startY] = path.points[segment - 1]
    const offset = (n.x - startX) * uz - (n.y - startY) * ux
    const side = Math.sign(offset) || (g.npc.r() < 0.5 ? 1 : -1)
    for (const sign of [side, -side]) for (const d of [10, -10, 6, -6]) {
      const across = sign * (path.half - 0.8) - offset
      const x = n.x + ux * d + uz * across, y = n.y + uz * d - ux * across
      const end = deckAt(x, y)
      if (end?.path !== path || end.off > path.half - 0.38 || !openWalk(n, { x, y }, 0.18)) continue
      return { x, y, why: 'bridge', view: { x: x + uz * sign, y: y - ux * sign } }
    }
    return
  }
  if (night(hourOf(g))) return
  const nearby = breaks.filter(q => dist(q, n) > 3 && dist(q, n) < 21 && !blocked(q))
  if (nearby.length) return { ...nearby[g.npc.int(nearby.length)] }
  const platform = stops().find(q => q.rail && dist(q, n) < 18 && dist(q, n) > 3 && !(g.npc.life.waiting.get(q)?.size >= 2))
  if (platform) return { why: 'stop', stop: platform, x: platform.x, y: platform.y }
}
// The far shore, the summit and parts of the lake bridges have nowhere mapped to go within
// reach. Anywhere that can be walked to in a straight line beats standing there all day.
function wander(g, n) {
  // Somebody pulled up tight against a rail has no clear line with room to spare.
  const q = spot(g, n, 2, 18, (q) => openWalk(n, q, 0.18)) || spot(g, n, 2, 8, (q) => openWalk(n, q, 0))
  return q && { why: 'walk', x: q.x, y: q.y }
}
// Where somebody goes next: { why, x, y, site?, bench?, stop? }, or nothing if the place is full.
export function destination(g, n, why = reason(g)) {
  if (why === 'bench') {
    const bench = freeBench(g, n, 40, 3)
    return bench ? { why, bench: bench.index, side: seatSide(bench), ...seatAt(bench, seatSide(bench)) } : destination(g, n, 'class')
  }
  if (why === 'lawn') {
    const at = lawnSpot(g, n)
    return at ? { why, ...at } : destination(g, n, 'bench')
  }
  if (why === 'stop') {
    const waiting = g.npc.life.waiting
    const stop = within(g, n, stops().filter((q) => !(waiting.get(q)?.size >= 2)), 4, 60)
    return stop ? { why, stop, x: stop.x, y: stop.y } : destination(g, n, 'class')
  }
  let site
  if (why === 'study') site = dist(n, sites.hayden) > 5 && dist(n, sites.hayden) < 110 && g.npc.r() < 0.6 ? sites.hayden : null
  if (jobs[why]) site = within(g, n, destinations.filter((q) => jobs[why].includes(q.job)), 4, 120)
  site ||= within(g, n, destinations.filter((q) => !notClass.has(q.job) && !notBuildings.has(q.id)), 14, 75)
  if (!site) return n.mount ? undefined : localTrip(g, n)
  const food = site.job === 'food' || site.job === 'coffee'
  const at = blocked(site) ? safePoint(site.x, site.y) : { x: site.x, y: site.y }
  return { why: food && (why === 'food' || why === 'coffee') ? 'queue' : why, site: site.id, ...at }
}

// ---- Coming and going ----------------------------------------------------------------
// Forgets everything somebody was doing, when they leave the stage or a joke borrows them.
export function release(g, n) {
  const life = g.npc.life
  if (n.seat_ != null && life.seats.get(n.seat_) === n.id) life.seats.delete(n.seat_)
  if (n.queue) life.queues.set(n.queue, (life.queues.get(n.queue) || []).filter((id) => id !== n.id))
  if (n.stop) life.waiting.get(n.stop)?.delete(n.id)
  if (n.group) leaveGroup(g, n)
  if (n.mount) n.vehicle = 0
  Object.assign(n, { seat_: null, seated: undefined, sitSide: undefined, queue: null, stop: null, trip: null, activity: null, mount: null })
}
function leaveGroup(g, n) {
  const group = n.group
  n.group = null
  if (!group) return
  group.members = group.members.filter((q) => q !== n)
  if (group.members.length < 2) {
    for (const q of group.members) q.group = null
    g.npc.life.groups.delete(group)
  }
}
export function band(g, members) {
  const group = { id: ++g.npc.life.groupCount, members, trail: [], nextTalk: g.time + 9 + g.npc.r() * 16, talkUntil: 0 }
  for (const n of members) n.group = group
  g.npc.life.groups.add(group)
  return group
}
// The bodies to be seen around a spot. Two students with one face side by side give the crowd away.
// The tour guide's is always taken, since she turns up anywhere and can't have another.
export const facesNear = (g, at, but) => new Set(g.npcs.filter((n) => n !== but && (n === g.npc.tour.guide || (!n.zone && dist(n, at) < 80))).map((n) => n.body))
const freshen = (n, worn) => { if (worn.has(n.body)) n.body = standIns(n.body).find((b) => !worn.has(b)) ?? n.body }
// Takes somebody out of `pool` at random, passing over faces already to be seen around `at`.
export function newFace(g, pool, at) {
  const start = g.npc.int(pool.length), worn = facesNear(g, at)
  const order = pool.map((_, i) => (start + i) % pool.length)
  const n = pool.splice(order.find((i) => !worn.has(pool[i].body)) ?? start, 1)[0]
  freshen(n, worn)
  return n
}
// Groups and walkers meet long after they set out, so whoever is out of sight and heading for somebody
// with their own face gets another one first.
export function recast(g) {
  for (const n of g.npcs) if (!n.zone && !n.who && n.body !== undefined && unseen(g, n)) freshen(n, facesNear(g, n, n))
}
// A share of newcomers jog, ride or come with friends. `bring` puts each friend beside the first.
export function company(g, n, pool, bring) {
  const h = hourOf(g), roll = g.npc.r()
  n.lane = (g.npc.r() - 0.5) * 1.8
  if (n.kind === 'skater') return
  if (!night(h) && roll < (h < 9 || h >= 17 ? 0.09 : 0.04)) {
    n.mount = 'jog'
    return
  }
  if (roll > 0.9) {
    n.mount = roll > 0.95 ? 'bike' : 'scooter'
    n.vehicle = RIDES[n.mount]
    return
  }
  const size = Math.min(pool.length, roll > 0.84 ? 2 : roll > 0.68 ? 1 : 0)
  if (!size) return
  const friends = []
  for (let i = 0; i < size; i++) {
    const q = newFace(g, pool, n)
    bring(q)
    q.lane = n.lane
    friends.push(q)
  }
  band(g, [n, ...friends])
}
// Something to do within sight of a player, so that not everybody only passes through.
export function errand(g, p) {
  const at = { x: p.x, y: p.y }, choices = [], { queues, waiting } = g.npc.life
  const bench = freeBench(g, at, 26, 4)
  if (bench) choices.push({ why: 'bench', bench: bench.index, ...seatAt(bench, seatSide(bench)) })
  const food = destinations.find((q) => (q.job === 'food' || q.job === 'coffee') && dist(p, q) < 34 && (queues.get(q.id)?.length || 0) < 3 && !blocked(q))
  if (food) choices.push({ why: 'queue', site: food.id, x: food.x, y: food.y })
  const stop = stops().find((q) => dist(p, q) < 30 && dist(p, q) > 4 && !(waiting.get(q)?.size >= 2))
  if (stop) choices.push({ why: 'stop', stop, x: stop.x, y: stop.y })
  const outing = localTrip(g, p)
  if (outing && (!outing.stop || outing.stop !== stop)) choices.push(outing)
  const lawn = choices.length < 2 && lawnSpot(g, at)
  if (lawn) choices.push({ why: 'lawn', x: lawn.x, y: lawn.y })
  return choices[g.npc.int(choices.length)]
}
// The seat is theirs from the moment they set off for it.
export function head(g, n, trip) {
  giveUp(g, n)
  n.trip = trip
  if (trip?.why === 'bench') {
    n.seat_ = trip.bench
    g.npc.life.seats.set(trip.bench, n.id)
  }
}
function giveUp(g, n) {
  if (n.seat_ != null && n.seated == null) {
    if (g.npc.life.seats.get(n.seat_) === n.id) g.npc.life.seats.delete(n.seat_)
    n.seat_ = null
  }
  n.trip = null
}
// Already sitting or queueing when somebody first looks, so a place is not only people passing through.
export function settled(g, n, bench) {
  const side = seatSide(bench)
  g.npc.life.seats.set(bench.index, n.id)
  Object.assign(n, { seat_: bench.index, seated: bench.index, sitSide: side, ...seatAt(bench, side), vx: 0, vy: 0, passed: false })
  n.activity = { why: 'bench', until: g.time + 25 + g.npc.r() * 40 }
}

// How long the drawing takes to get somebody back on their feet. They do not walk before then.
const RISE = 1.2
const getUp = (n) => { if (n.act === npcPose.lounge) n.actEnd = 0 }
// Nobody snaps onto a seat they are seen to take. They walk the last step to the front of it,
// turn round and then sit, and getting up they stand a moment before walking off.
function settling(g, n, dt, neighbors) {
  const a = n.activity, bench = benches[a.bench]
  if (a.step === 'rise') {
    stand(n)
    if (g.time < a.until) return
    if (g.npc.life.seats.get(n.seat_) === n.id) g.npc.life.seats.delete(n.seat_)
    Object.assign(n, { seat_: null, activity: null, heading: undefined })
    return
  }
  // A player got there first, or something is in the way.
  if ([...g.players.values()].some((p) => p.seated === a.bench) || (a.step === 'approach' && g.time > a.until)) return release(g, n)
  if (a.step === 'approach') {
    const side = seatSide(bench)
    if (!movePedestrian(n, seatAt(bench, side), 0.07, dt, 0.8, neighbors)) return
    n.heading = side === 1 ? 0 : 3.14
    n.activity = { why: 'bench', step: 'turn', bench: a.bench, until: g.time + 0.6 }
    return
  }
  stand(n)
  if (g.time >= a.until) settled(g, n, bench)
}

// ---- Arriving -------------------------------------------------------------------------
function arrive(g, n) {
  const trip = n.trip, life = g.npc.life
  n.trip = null
  stand(n)
  if (trip.site) n.lastSite = trip.site
  if (n.mount || n.kind === 'skater') return
  if (trip.why === 'bench') {
    // A player sat down in it first.
    const bench = benches[trip.bench]
    if (dist(n, bench) > 1.4 || [...g.players.values()].some((p) => p.seated === trip.bench)) {
      n.trip = trip
      return giveUp(g, n)
    }
    n.activity = { why: 'bench', step: 'approach', bench: trip.bench, until: g.time + 5 }
    return
  }
  if (['bridge', 'summit', 'cady'].includes(trip.why)) {
    const why = trip.why
    const seconds = (why === 'summit' ? 7 : 3) + 3 * g.npc.r()
    n.activity = { why, until: g.time + seconds }
    face(n, trip.view || (why === 'summit' ? sites.lake : sites.hayden))
    pose(g, n, why === 'summit' ? npcPose.recover : why === 'bridge' ? npcPose.stretch : npcPose.check, seconds * 0.6)
    remark(g, n, lifeLines[why], 9, 0.5)
    return
  }
  if (trip.why === 'lawn') {
    n.activity = { why: 'lawn', until: g.time + 16 + g.npc.r() * 30 }
    return
  }
  if (trip.why === 'stop') {
    if (life.waiting.get(trip.stop)?.size >= 2) return
    n.stop = trip.stop
    n.missed = false
    n.watching = false
    if (!life.waiting.has(trip.stop)) life.waiting.set(trip.stop, new Set())
    life.waiting.get(trip.stop).add(n.id)
    n.heading = Math.round(trip.stop.a * 100) / 100
    n.activity = { why: 'stop', until: g.time + 30 + g.npc.r() * 30 }
    return
  }
  if (trip.why === 'queue') {
    const spots = queueSpots(sites[trip.site]), line = life.queues.get(trip.site) || []
    if (line.length >= spots.length) return
    life.queues.set(trip.site, [...line, n.id])
    n.queue = trip.site
    n.activity = { why: 'queue', until: Infinity }
    return
  }
  // A door. A moment with the phone, then somewhere else.
  n.activity = { why: 'door', until: g.time + 2 + g.npc.r() * 4 }
  if (trip.x !== n.x) face(n, trip)
}

// ---- Being there ----------------------------------------------------------------------
const glance = (g, n, emote, chance, seconds = 2.4) => {
  if (!(n.actEnd > g.time) && g.npc.r() < chance) pose(g, n, emote, seconds)
}
const near = (g, n, r) => [...g.players.values()].some((p) => !p.zone && dist(p, n) < r)
export function remark(g, n, list, reach = 10, chance = 0.5) {
  if (n.quiet > g.time || n.until > g.time || g.npc.r() > chance || !near(g, n, reach) || crowded(g, n, 1)) return false
  return chat(g, n, list)
}
function busyAt(g, n, dt, neighbors) {
  const a = n.activity, life = g.npc.life
  if (['bridge', 'summit', 'cady'].includes(a.why)) {
    stand(n)
    if (g.time >= a.until) n.activity = null
    else if (a.until - g.time < 1.6 && !(n.actEnd > g.time)) pose(g, n, a.why === 'cady' ? npcPose.wave : npcPose.listen, a.until - g.time)
    return
  }
  if (a.why === 'bench') {
    if (a.step) return settling(g, n, dt, neighbors)
    stand(n)
    glance(g, n, n.id.length % 2 ? npcPose.check : npcPose.listen, dt * 0.8, 4)
    if (g.time % 9 < dt) remark(g, n, lifeLines.study, 7, 0.25)
    if (g.time > a.until) {
      Object.assign(n, { seated: undefined, sitSide: undefined, quiet: 0 })
      n.activity = { why: 'bench', step: 'rise', until: g.time + RISE }
    }
    return
  }
  if (a.why === 'lawn') {
    stand(n)
    if (a.step) {
      if (g.time >= a.until) n.activity = null
    } else if (g.time <= a.until) glance(g, n, npcPose.lounge, 1, 3)
    else {
      getUp(n)
      n.activity = { why: 'lawn', step: 'rise', until: g.time + RISE }
    }
    return
  }
  if (a.why === 'queue') {
    const site = sites[n.queue], line = life.queues.get(n.queue) || [], place = line.indexOf(n.id)
    const goal = queueSpots(site)[place]
    if (place < 0 || !goal) {
      release(g, n)
      return
    }
    if (dist(n, goal) > 0.3) return void movePedestrian(n, goal, 0.25, dt, 0.8, neighbors)
    stand(n)
    face(n, place ? queueSpots(site)[place - 1] : site)
    if (place) return glance(g, n, npcPose.check, dt * 0.25, 2.6)
    // At the counter.
    n.servedAt ||= g.time + 4 + g.npc.r() * 6
    if (g.time < n.servedAt) return glance(g, n, npcPose.explain, dt, 2)
    n.servedAt = 0
    remark(g, n, lifeLines.served, 9, 0.5)
    release(g, n)
    head(g, n, destination(g, n, g.npc.r() < 0.6 ? 'bench' : 'class'))
    return
  }
  if (a.why === 'stop') {
    stand(n)
    glance(g, n, npcPose.check, dt * 0.3, 2.8)
    const car = n.stop.rail && tram(g.time)
    if (car && dist(car, n.stop) < 16) {
      face(n, car)
      if (!n.watching) {
        n.watching = true
        pose(g, n, npcPose.wave, 1.4)
        remark(g, n, lifeLines.rail, 8, 0.45)
      }
    } else if (n.watching) {
      n.heading = Math.round(n.stop.a * 100) / 100
      n.watching = false
    }
    if (car && dist(car, n.stop) < 4) {
      // Only ever boards where nobody is looking.
      if (unseen(g, n)) {
        release(g, n)
        n.boarded = true
        return
      }
      if (!n.missed) n.missed = remark(g, n, lifeLines.missed, 9, 1)
    }
    if (g.time > a.until) {
      remark(g, n, lifeLines.gaveUp, 9, 0.6)
      release(g, n)
      head(g, n, destination(g, n, 'class'))
    }
    return
  }
  stand(n)
  glance(g, n, npcPose.check, 1, 2.2)
  if (g.time > a.until) n.activity = null
}

// ---- Moving ---------------------------------------------------------------------------
// Wheels do not sidestep. A rider follows the route, brakes late behind anybody in the way, so
// that they have heard it coming, and steers round whoever has not moved.
function ride(g, n, goal, dt, pace, neighbors, reach) {
  const d = dist(n, goal)
  if (d <= reach) return true
  const u = (goal.x - n.x) / d, v = (goal.y - n.y) / d
  let slow = 1, dodge = 0
  for (const q of neighbors) {
    const x = q.x - n.x, y = q.y - n.y, ahead = x * u + y * v, off = x * v - y * u
    if (ahead > 0 && ahead < 1.7 && Math.abs(off) < 0.9) {
      slow = Math.min(slow, Math.max(0.3, (ahead - 0.5) / 1.2))
      dodge ||= Math.abs(off) > 0.05 ? Math.sign(off) : n.slot % 2 ? 1 : -1
    }
  }
  const speed = Math.hypot(n.vx || 0, n.vy || 0)
  const now = speed + Math.max(-8 * dt, Math.min(2.5 * dt, pace * slow - speed))
  const step = Math.min(d, now * dt), size = dodge ? Math.SQRT2 : 1
  const hx = (u - v * dodge) / size, hy = (v + u * dodge) / size
  const next = { x: n.x + hx * step, y: n.y + hy * step }
  if (blocked(next)) {
    // Up against something: push it round the corner at a walk, which slides along walls.
    n.jam = (n.jam || 0) + dt
    return movePedestrian(n, goal, 0.6, dt, 1, neighbors)
  }
  Object.assign(n, { x: next.x, y: next.y, vx: hx * now, vy: hy * now })
  return false
}
function travel(g, n, dt, neighbors) {
  if (!n.route?.length) {
    stand(n)
    if (n.nextRoute > g.time) return
    if (n.trip) {
      // Routes are shared out a few to a tick. A place with no way to it is given up at once:
      // asking again and again would use up every tick's searching and nobody else would move.
      if (planRoute(g, n, n.trip) !== false) return
      if (n.trip.site) n.lastSite = n.trip.site
      giveUp(g, n)
    }
    n.nextRoute = g.time + 0.6 + g.npc.r()
    head(g, n, destination(g, n, n.mount ? 'class' : undefined) || wander(g, n))
    return
  }
  // The back of a line is further out than the door.
  if (n.trip?.why === 'queue' && dist(n, n.trip) < 1.6 + 0.8 * (g.npc.life.queues.get(n.trip.site)?.length || 0)) {
    n.route = []
    n.passed = true
    return arrive(g, n)
  }
  // Corners are cut as soon as the next stretch is open.
  // Sampling the line misses a thin post, and then nobody gets past it, so outdoors the edges are checked too.
  if (n.route.length > 1 && dist(n, n.route[0]) < 0.7 && pedestrianClear(n, n.route[1]) && (n.zone || openWalk(n, n.route[1], 0))) n.route.shift()
  const goal = n.route[0], before = dist(n, goal)
  // Going nowhere for a few seconds, whatever the reason: think again.
  if (!n.mark || dist(n, n.mark) > 0.5) Object.assign(n, { mark: { x: n.x, y: n.y }, still: 0 })
  else if ((n.still += dt) > 5) {
    n.route = []
    n.mark = null
    return giveUp(g, n)
  }
  const rolling = n.mount === 'bike' || n.mount === 'scooter'
  const pace = PACE[n.mount] || (n.kind === 'skater' ? PACE.skater : lifestyle(n).pace * (n.stride || 1) * (inWave(g) && n.trip?.why === 'class' ? 1.15 : 1))
  let reach = rolling ? 0.6 : 0.28
  // Turning early is no good if the next stretch is shut from here: go right up to the corner.
  if (!n.zone && n.route.length > 1 && before <= reach && !openWalk(n, n.route[1], 0)) reach = 0.08
  let there = rolling ? ride(g, n, goal, dt, pace, neighbors, reach) : movePedestrian(n, goal, reach, dt, pace, neighbors)
  // Near enough to a crowded spot counts.
  if (!there && n.trip && n.route.length === 1 && dist(n, goal) < 0.65) there = true
  if (there) {
    n.route.shift()
    n.jam = 0
    if (!n.route.length) {
      n.passed = true
      if (n.trip && dist(n, n.trip) < 2) arrive(g, n)
      else if (!n.trip && g.npc.r() < lifestyle(n).stops && !n.mount) socialStop(g, n, 2.1 + g.npc.r() * 6.2, lifestyle(n).idle)
    }
    return
  }
  n.jam = dist(n, goal) < before - dt * 0.13 ? Math.max(0, (n.jam || 0) - dt * 2) : (n.jam || 0) + dt
  if (n.jam > 2.5) { n.route = []; giveUp(g, n); n.jam = 0 }
  else if (!rolling && !n.mount) glance(g, n, npcPose.check, dt * 0.025, 3)
}
// Friends walk beside whoever knows the way, and stop when there is something to say.
function tagAlong(g, n, dt, neighbors) {
  const group = n.group, lead = group.members[0], i = group.members.indexOf(n)
  const speed = Math.hypot(lead.vx, lead.vy), d = dist(n, lead)
  if (lead.activity?.why === 'lawn' && d < 2.6) {
    stand(n)
    face(n, lead)
    if (!lead.activity.step) return glance(g, n, npcPose.lounge, 1, 3)
    return getUp(n)
  }
  if (group.talkUntil > g.time || speed < 0.1) {
    if (d > 2.1) return void movePedestrian(n, lead, 1.5, dt, 1.2, neighbors)
    stand(n)
    face(n, lead)
    // Standing by a friend who has sat down is still company.
    if (lead.activity) glance(g, n, [npcPose.explain, npcPose.nod, npcPose.check][g.npc.int(3)], dt * 0.35)
    return
  }
  const u = lead.vx / speed, v = lead.vy / speed, side = i === 1 ? 0.8 : -0.8
  let goal = { x: lead.x - v * side - u * 0.15, y: lead.y + u * side - v * 0.15 }
  // Walls and narrow doors: fall in behind.
  if (d > 4 || !pedestrianClear(n, goal)) goal = group.trail[Math.max(0, group.trail.length - 2 * i)] || lead
  const gap = dist(n, goal)
  if (gap < 0.15) return stand(n)
  movePedestrian(n, goal, 0.1, dt, Math.min(2.1, speed * (gap > 1 ? 1.4 : 1.05) + gap * 0.25), neighbors)
  // Nobody is ever left behind for good.
  if (d > 14) leaveGroup(g, n)
}

// One student, one tick.
export function live(g, n, dt, neighbors) {
  if (n.conversation || (n.until > g.time && n.lineTo) || n.emote === 2) return stand(n)
  if (n.activity) return busyAt(g, n, dt, neighbors)
  if (pausing(g, n)) return stand(n)
  if (n.group && n.group.members[0] !== n) return tagAlong(g, n, dt, neighbors)
  if (n.group) {
    if (n.group.talkUntil > g.time) return stand(n)
    const trail = n.group.trail
    if (!trail.length || dist(trail.at(-1), n) > 0.6) {
      trail.push({ x: n.x, y: n.y })
      if (trail.length > 12) trail.shift()
    }
    // Waits for anybody who has fallen behind.
    if (n.group.members.some((q) => q !== n && dist(q, n) > 5 && dist(q, n) < 14)) return stand(n)
  }
  travel(g, n, dt, neighbors)
}

// ---- Once a tick ------------------------------------------------------------------------
function groupTalk(g, group) {
  const [lead] = group.members
  if (g.time < group.nextTalk || lead.activity || lead.far > SEEN) return
  group.nextTalk = g.time + 16 + g.npc.r() * 20
  if (group.members.some((q) => q.script || down(q, g.time) || dist(q, lead) > 3)) return
  group.talkUntil = g.time + 5 + g.npc.r() * 5
  const other = group.members[1]
  face(lead, other)
  for (const q of group.members.slice(1)) face(q, lead)
  const topic = inWave(g) ? 'walk' : hourOf(g) >= 19 ? 'night' : g.npc.r() < 0.3 ? 'food' : 'walk'
  if (!near(g, lead, 11) || crowded(g, lead, 1) || !startConversation(g, lead, other, chats[topic])) {
    pose(g, lead, npcPose.explain, 2.5)
    pose(g, other, npcPose.nod, 2)
  }
}
// The light rail does not stop for anybody standing on the track.
function clearTrack(g, people) {
  const car = tram(g.time), u = Math.cos(car.angle), v = -Math.sin(car.angle)
  for (const n of people) {
    const x = n.x - car.x, y = n.y - car.y
    if (Math.abs(x) > 8 || Math.abs(y) > 8 || n.activity || n.script) continue
    const ahead = x * u + y * v, side = y * u - x * v
    if (ahead < -1 || ahead > 6 || Math.abs(side) > 1.3) continue
    // Off on the near side, or the far one if there is a wall there.
    const goal = (side >= 0 ? [1, -1] : [-1, 1]).map((k) => ({ x: n.x - v * k * 1.6, y: n.y + u * k * 1.6 })).find((q) => pedestrianClear(n, q))
    if (!(n.yielding?.end > g.time) && goal) n.yielding = { end: g.time + 1.4, event: 'scooter', goal }
  }
}
export function lifeTick(g, awake) {
  const life = g.npc.life
  // Nothing saved up from quiet ticks, and a long search is paid off over the next ones.
  life.budget = Math.min(SEARCH_PER_TICK, life.budget + SEARCH_PER_TICK)
  if (g.time >= life.nextWave) {
    life.nextWave = g.time + WAVE_EVERY
    if (hourOf(g) >= 8 && hourOf(g) < 18) life.waveUntil = g.time + WAVE_FOR
  }
  for (const group of life.groups) {
    // Whoever a joke or a shove has taken out of the walk stops leading it.
    for (const q of [...group.members]) if (q.script || q.zone) leaveGroup(g, q)
    if (group.members.length) groupTalk(g, group)
  }
  clearTrack(g, awake)
}
// Somebody went over. People nearby look round, and one of them gets their phone out.
export function onlookers(g, victim) {
  let filming = false, looked = 0
  for (const n of g.npcs) {
    if (n === victim || n.zone !== (victim.zone || '') || dist(n, victim) > 6 || n.who || n.tour || n.script || n.vehicle || down(n, g.time) || n.conversation) continue
    face(n, victim)
    stopConversation(n.conversation)
    if (!filming && dist(n, victim) > 1.5) {
      pose(g, n, npcPose.check, 3.2)
      filming = true
    } else pose(g, n, dist(n, victim) < 2 ? npcPose.brace : npcPose.listen, 1.8)
    if (!n.activity) socialStop(g, n, 1.4 + g.npc.r() * 1.8, npcPose.check)
    if (++looked >= 4) break
  }
}