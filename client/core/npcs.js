// Everything that isn't a player: crowd, named characters, people indoors and the
// small surprises. It runs inside Game, so solo, open and private rooms all get it,
// and everyone in a room sees the same person say the same thing.
//
// Speech is plain actor state (line, lineAt, lineTo), never a separate message.
// Reactions come from watching players, so missions and social code need no hooks here.
import { passerBy } from './bodies.js'
import { characters, byId, moods, crowdLines, roomLines, gags, studentDialogue, studentMore, chats, studentVoiceSlot, lifeLines, spent } from './npc-cast.js'
import { dist, rng, LAWN } from './config.js'
import { roofAt, inShade, seatAt } from '../geo/navigation.js'
import { sites, buildings, crowd, move, closest, blocked, path, door, hitsFurniture, students } from './world.js'
import { reach } from './rooms.js'
import { mod } from './story.js'
import { down } from './falls.js'
import { REPEAT, rested, startle } from './surprise-timer.js'
import { gossip } from './shove.js'
import { visitors, initTour, tourTick, tourMove, findWay } from './lost-tour.js'
import { movePedestrian, npcPose, passingPlayer, pedestrianClear, pedestrianGrid, pedestrianNeighbors, roomWalk } from './npc-motion.js'
import { initLife, lifeTick, live, release, company, newFace, facesNear, recast, errand, settled, head, freeBench, seatSide, crowdTarget, inWave, route, remark } from './campus-life.js'

export { REPEAT }
export const SEEN = 38.5 // the 3D view draws characters up to 38 tiles away
export const AWAKE = 50
export const AWAY = 'away' // nowhere near anyone: not drawn, not moved, waiting for a turn
const COMPANY = 1 // and one named character
const WAVE = 1, DANCE = 2, CRY = 5, HEART = 6, SHOW = 7
const nightSpots = ['mill', 'bar', 'GLVCC', 'GLVA', 'pizza']
const appointments = {
  study: ['hayden', 'hall', 'main', 'eng'], food: ['mu', 'cafe', 'pizza', 'taco'],
  rest: ['main', 'dorm', 'GLVA', 'lake'], social: ['plaza', 'palm', 'stage', 'mill'],
}
const lifestyles = {
  chill: { pace: 0.91, stops: 0.55, kind: 'food', idle: npcPose.check },
  rude: { pace: 1.21, stops: 0.14, kind: 'study', idle: npcPose.check },
  hyped: { pace: 1.11, stops: 0.57, kind: 'social', idle: npcPose.stretch },
  cooked: { pace: 0.77, stops: 0.76, kind: 'rest', idle: npcPose.stretch },
  crying: { pace: 0.83, stops: 0.63, kind: 'rest', idle: CRY },
  locked: { pace: 1.04, stops: 0.41, kind: 'study', idle: npcPose.check },
}
export const lifestyle = (n) => lifestyles[n.mood || byId[n.who]?.mood] || lifestyles.chill

const isParty = (zone) => zone.startsWith('party:')
const livable = (zone) => !!sites[zone] || isParty(zone)
// Anything scored: missions, races, and later the mini games.
export const busy = (p) => !!(p.task || p.match)

export function initNpcs(g) {
  const r = rng(Math.floor(Math.random() * 2 ** 31))
  const int = (n) => Math.floor(r() * n)
  g.npc = {
    r, int, memory: new Map(), rooms: new Map(), bags: new Map(), count: 0,
    scripts: [], nextLook: 0, nextShow: 50, talking: [], conversations: [],
  }
  // Named characters take places in the crowd, so the total stays the same. The people the
  // map puts on its new plazas are at the end of the list and keep their spots.
  const people = crowd()
  const tourists = visitors()
  people.splice(200, characters.length + tourists.length)
  people.forEach((n, i) => dress(g, n, i))
  g.npcs = people.concat(
    characters.map((c, i) => {
      const near = people[i * 7 % people.length], s = sites[c.home]
      const at = spot(g, s, 2, 9, () => true) || near
      return {
        id: 'c-' + c.id, who: c.id, name: c.name, kind: c.kind || 'character', ...c.style,
        x: at.x, y: at.y, home: { x: at.x, y: at.y }, face: 1, vx: 0, vy: 0, energy: 100, npc: true, zone: '',
      }
    }),
    tourists,
  )
  g.npcs.forEach((n, i) => (n.slot = i))
  initLife(g)
  initTour(g)
  for (const n of g.npcs) if (!n.tour) park(g, n)
}
function park(g, n) {
  release(g, n)
  Object.assign(n, { zone: AWAY, x: -999, y: -999, vx: 0, vy: 0, route: [], visit: null, line: undefined, until: 0, far: Infinity, yielding: null, boarded: false })
}
function dress(g, n, i, others = []) {
  const { int } = g.npc, slot = studentVoiceSlot(n)
  let nth = int(56)
  // Nobody in a room shares a face with somebody else in it.
  for (let k = 0; k < 8 && others.some((o) => o.body === passerBy(slot, nth)); k++) nth++
  Object.assign(n, {
    zone: '', mood: moods[(i * 7) % moods.length],
    // The first seven bodies are the playable cast and Sterling; passers-by wear the rest.
    body: passerBy(slot, nth), hair: int(8), shoes: 0, pack: int(5), outfit: int(8), extra: [0, 0, 0, 0, 1, 2, 3, 0][int(8)],
    hat: int(3) ? 0 : 1 + int(3), stride: 0.89 + (i % 13) * 0.018,
  })
}

// ---- Talking ---------------------------------------------------------------------
// A shuffled bag per list, so every version is heard before any repeats. With `used`, only one that
// nobody in earshot has heard lately, or nothing.
export function pick(g, list, used) {
  let choices = g.npc.bags.get(list)
  if (!choices) {
    choices = { bag: [], last: undefined }
    g.npc.bags.set(list, choices)
  }
  const refill = () => {
    const bag = [...list]
    for (let i = bag.length - 1; i > 0; i--) {
      const j = g.npc.int(i + 1)
      ;[bag[i], bag[j]] = [bag[j], bag[i]]
    }
    if (bag.length > 1 && bag.at(-1) === choices.last) [bag[0], bag[bag.length - 1]] = [bag.at(-1), bag[0]]
    choices.bag = bag
  }
  if (!choices.bag.length) refill()
  if (!used) return (choices.last = choices.bag.pop())
  const open = () => choices.bag.findLastIndex((x) => !used(x))
  if (open() < 0) refill()
  const i = open()
  return i < 0 ? undefined : (choices.last = choices.bag.splice(i, 1)[0])
}
// What each player has read lately. A line is not said again near somebody for this long.
export const FRESH = 600
const READ = 24
const readers = (g, n) => [...g.players.values()].filter((p) => (p.zone || '') === (n.zone || '') && dist(p, n) < READ)
export const heard = (g, n, text) => readers(g, n).some((p) => g.npc.memory.get(p.id)?.heard.get(text) > g.time - FRESH)
// For anything nobody is waiting for: quiet rather than say it again.
export function chat(g, n, list, to) {
  const text = typeof list === 'string' ? (heard(g, n, list) ? undefined : list) : pick(g, list, (t) => heard(g, n, t))
  if (text === undefined) return false
  say(g, n, text, to)
  return true
}
export const readingTime = (text) => Math.max(1.75, 0.68 + text.trim().split(/\s+/).length * 0.34 + (text.match(/[.!?…]/g)?.length || 0) * 0.13)
export function say(g, n, list, to) {
  const text = typeof list === 'string' ? list : pick(g, list, (t) => heard(g, n, t)) ?? pick(g, list)
  for (const p of readers(g, n)) g.npc.memory.get(p.id)?.heard.set(text, g.time)
  n.line = text
  // Rounded so it survives the wire unchanged.
  n.lineAt = Math.round(g.time * 100) / 100
  n.lineTo = to?.id
  n.until = g.time + readingTime(text)
  n.quiet = n.until + 5
  if (to && !n.tour && !n.script) face(n, to)
  if (!g.npc.talking.includes(n)) g.npc.talking.push(n)
}
// Never more than two people talking around one player, or nobody can read any of it.
export const crowded = (g, at, limit = 2) =>
  g.npc.talking.filter((n) => n.until > g.time && (n.zone || '') === (at.zone || '') && dist(n, at) < 14).length >= limit
// Free to say or do something.
export const idleHands = (g, n) => !n.script && !(n.until > g.time) && !down(n, g.time) && !(n.mount === 'bike' || n.mount === 'scooter')
export const pose = (g, n, emote, seconds) => Object.assign(n, { act: emote, actEnd: g.time + seconds })
export const face = (n, to) => { n.heading = Math.round(Math.atan2(to.x - n.x, to.y - n.y) * 100) / 100 }
export function vibe(g, p, n, by, key, text) {
  p.vibes = Math.min(100, Math.max(0, p.vibes + by))
  if (key) g.aura?.(p, { key, amount: by * 25, text, group: 'social', badge: key === 'door held' ? 'neighbor' : undefined }, {
    unique: by > 0 ? 'encounter:' + key : '',
  })
}

// ---- Places ----------------------------------------------------------------------
export function spot(g, at, near, far, ok) {
  for (let i = 0; i < 26; i++) {
    const a = g.npc.r() * Math.PI * 2, d = near + g.npc.r() * (far - near)
    const q = { x: at.x + Math.cos(a) * d, y: at.y + Math.sin(a) * d }
    // Prefer pavement. Lawns and lots will do when a place has none.
    if (!blocked(q) && (i > 15 || path(q.x, q.y)) && ok(q)) return q
  }
}
export function clear(a, b) {
  const n = Math.ceil(dist(a, b) / 0.35)
  for (let i = 1; i < n; i++)
    if (blocked({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n })) return false
  return true
}
export const outdoors = (g) => [...g.players.values()].filter((p) => !p.zone)
// Behind a building, wherever the camera behind the player happens to be.
const eyes = [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]
function covered(p, q) {
  if (p.alt > 1.5) return false
  return eyes.every(([u, v]) => {
    const x = p.x + u, y = p.y + v, n = Math.floor(Math.hypot(q.x - x, q.y - y) / 1.3)
    for (let i = 1; i < n; i++) if (roofAt(x + ((q.x - x) * i) / n, y + ((q.y - y) * i) / n) > 4) return true
    return false
  })
}
export const unseenBy = (p, q) => dist(p, q) > SEEN || (dist(p, q) > 13 && covered(p, q))
export const unseen = (g, q) => outdoors(g).every((p) => unseenBy(p, q))
// Where somebody can start walking towards a player without popping into anyone's view.
// With a little to spare, since whoever arrives takes their first step in the same moment.
export const entry = (g, p) => spot(g, p, 14, SEEN + 5, (q) => unseen(g, q) && unseen(g, { x: q.x + Math.sign(p.x - q.x) * 0.15, y: q.y + Math.sign(p.y - q.y) * 0.15 }))
export function relocate(g, n, q, home = q) {
  release(g, n)
  Object.assign(n, { zone: '', x: q.x, y: q.y, vx: 0, vy: 0, enteredAt: g.time, owed: 0, route: [], passed: false, pause: 0, stuck: 0, home: { x: home.x, y: home.y }, jam: 0, detour: 0, line: undefined, until: 0, heading: undefined, actEnd: 0, yielding: null })
  n.nightlife = !n.who && nightSpots.includes(closest(n.home).id)
}

// ---- Walking ---------------------------------------------------------------------
// Returns true on arrival. When a wall stops someone they sidestep, then give up.
export function walk(g, n, goal, stop, dt, pace = 1, run = false) {
  const d = dist(n, goal)
  if (d <= stop) {
    n.vx = n.vy = 0
    n.jam = 0
    return true
  }
  let x = (goal.x - n.x) / d, y = (goal.y - n.y) / d
  if (n.detour > g.time) [x, y] = [-y * n.side + x * 0.2, x * n.side + y * 0.2]
  const { x: ox, y: oy } = n
  move(n, { x, y, run }, dt * pace)
  if (Math.hypot(n.x - ox, n.y - oy) < 0.35 * dt * pace) {
    n.jam = (n.jam || 0) + dt
    if (n.jam > 0.3 && !(n.detour > g.time)) {
      n.side = n.side === 1 ? -1 : 1
      n.detour = g.time + 0.8 + g.npc.r() * 1.8
      n.jam = 0
      n.stuck = (n.stuck || 0) + 1
    }
  }
  return false
}
// Along a route found around the buildings. True at the end of it.
export function follow(g, n, dt, pace = 1, run = false) {
  if (!n.route?.length) return true
  if (walk(g, n, n.route[0], 0.5, dt, pace, run)) n.route.shift()
  return !n.route.length
}
const late = (g) => g.hour < 5 || g.hour >= 19
export const socialStop = (g, n, seconds, act) => {
  n.pause = g.time + seconds
  n.idleAt = g.time + 0.35 + g.npc.r() * 0.75
  n.idlePose = act
}
export function pausing(g, n) {
  if (!(n.pause > g.time)) return false
  if (n.idleAt && g.time >= n.idleAt && !n.emote) {
    n.idleAt = 0
    pose(g, n, n.idlePose, Math.min(n.pause - g.time, 1.4 + g.npc.r() * 1.35))
  }
  return true
}
function onward(g, n, profile) {
  const kind = late(g) && (n.nightlife || profile.kind === 'social') ? 'social' : profile.kind
  const nearby = appointments[kind].map((id) => sites[id]).filter((s) => s && dist(n, s) > 7 && dist(n, s) < 28 && s.id !== n.lastSite)
  const site = nearby[g.npc.int(nearby.length)]
  const named = site && spot(g, site, 1.4, 6, (q) => path(q.x, q.y) && (kind !== 'rest' || inShade(q)))
  const goal = named || spot(g, n, 12, 28, (q) => path(q.x, q.y))
  if (!goal) return []
  const route = clear(n, goal) ? [goal] : findWay(n, goal, 560)
  if (route.length) n.lastSite = named ? site.id : null
  return route
}
function passBy(g, n, dt, neighbors) {
  if (n.conversation || (n.until > g.time && n.lineTo) || pausing(g, n) || n.emote === DANCE) return stand(n)
  const profile = lifestyle(n)
  if (!n.route?.length) {
    stand(n)
    if (n.nextRoute > g.time) return
    n.nextRoute = g.time + 1.0 + g.npc.r() * 1.8
    n.route = onward(g, n, profile)
    return
  }
  const pace = profile.pace * (n.stride || 1)
  const goal = n.route[0], before = dist(n, goal)
  if (movePedestrian(n, goal, 0.28, dt, pace, neighbors)) {
    n.route.shift()
    n.jam = 0
    if (!n.route.length) {
      n.passed = true
      if (g.npc.r() < profile.stops) socialStop(g, n, 2.1 + g.npc.r() * 6.2, n.nightlife && late(g) ? npcPose.stretch : profile.idle)
    }
  } else {
    n.jam = dist(n, goal) < before - dt * 0.13 ? Math.max(0, (n.jam || 0) - dt * 2) : (n.jam || 0) + dt
    if (n.jam > 2.5) { n.route = []; n.jam = 0 }
  }
}
export const stand = (n) => { n.vx = n.vy = 0 }

// Thrown a little way, then flat on the floor. Reported as standing, so nobody turns to walk.
function tumble(g, n, dt) {
  const age = g.time - n.fellAt
  n.emote = 0
  if (age < 0.45) move(n, { x: Math.sin(n.fellDir), y: Math.cos(n.fellDir), run: true }, dt * (1 - age / 0.45) * (n.zone ? 2 : 1))
  stand(n)
}

function yieldToPlayer(g, n, dt, neighbors) {
  const threat = passingPlayer(n, neighbors)
  if (threat && (!(n.yielding?.end > g.time) || threat.event === 'bump' && n.yielding.event !== 'bump')) {
    const { p, event, x, y } = threat, m = p.npc ? null : recall(g, p)
    const range = event === 'scooter' ? 1.65 : event === 'bump' ? 0.86 : 1.1
    const side = { x: n.x + x * range, y: n.y + y * range }
    const other = { x: n.x - x * range * 0.82, y: n.y - y * range * 0.82 }
    const goal = [side, other].find((q) => pedestrianClear(n, q))
    const cooldown = event === 'bump' ? 5 : 11
    const audible = m && !(n.quiet > g.time) && !(m.nextHazard > g.time) && !crowded(g, n, 1)
    stopConversation(n.conversation)
    n.yielding = { end: g.time + (event === 'scooter' ? 1.55 : 1.05), event, goal }
    face(n, p)
    pose(g, n, event === 'bump' ? npcPose.recover : npcPose.brace, event === 'scooter' ? 1.23 : 0.82)
    const named = event === 'scooter' && byId[n.who]?.lines.zoom
    if (audible && (named || studentReaction(g, n, event, p))) {
      m.nextHazard = g.time + cooldown
      if (named) chat(g, n, named, p)
    }
  }
  const yielding = n.yielding
  if (!(yielding?.end > g.time)) return false
  if (yielding.goal) movePedestrian(n, yielding.goal, 0.14, dt, yielding.event === 'scooter' ? 2.8 : 1.8, neighbors)
  else stand(n)
  return true
}

function step(g, n, dt) {
  if (down(n, g.time)) {
    // Off the bench, off the bike.
    if (n.seated != null || n.mount) release(g, n)
    return tumble(g, n, dt)
  }
  n.emote = n.actEnd > g.time ? n.act : 0
  if (n.slideEnd > g.time) {
    // Shoving a moonwalker only helps him.
    n.emote = SHOW
    move(n, { x: Math.sin(n.slideDir), y: Math.cos(n.slideDir) }, dt * 2.2 * Math.min(1, n.slideEnd - g.time))
    return stand(n)
  }
  if (n.script) return n.script.move?.(n, dt)
  if (n.zone) return stand(n)
  if (n.tour) return tourMove(g, n.tour, n, dt)
  const neighbors = pedestrianNeighbors(g.npc.nearby, n)
  const rolling = n.mount === 'bike' || n.mount === 'scooter'
  if (!rolling && n.seated == null && yieldToPlayer(g, n, dt, neighbors)) return
  if (n.conversation) return stand(n)
  if (n.who) return n.visit ? stroll(g, n, dt, neighbors) : passBy(g, n, dt, neighbors)
  return live(g, n, dt, neighbors)
}
// Named characters. A visit brings one to a player, then they hang around that spot.
function stroll(g, n, dt, neighbors) {
  const c = byId[n.who], p = g.players.get(n.visit)
  if (!p || n.stuck > 5 || p.zone || n.visitEnd < g.time || dist(n, p) > 45) {
    n.visit = null
    n.stuck = 0
    n.home = { x: n.x, y: n.y }
    return passBy(g, n, dt, neighbors)
  }
  if (n.until > g.time && n.lineTo && dist(n, p) < 4.6) return stand(n)
  if (c.role === 'runner') {
    // Pick clear routes between intervals and stop to catch a breath.
    if (pausing(g, n)) return stand(n)
    if (!n.lap || dist(n, n.lap) < 1.2 || n.lapEnd < g.time) {
      const wasRunning = !!n.lap
      n.lap = spot(g, p, 3.5, 9, (q) => dist(n, q) > 2.5 && clear(n, q))
      n.lapEnd = g.time + 7
      if (!n.lap || wasRunning && g.npc.r() < 0.55) {
        socialStop(g, n, 1.4 + g.npc.r() * 2.6, npcPose.stretch)
        return stand(n)
      }
    }
    return movePedestrian(n, n.lap, 0.7, dt, 2.65, neighbors)
  }
  const gap = { clingy: 1.7, filmer: 2.6, warden: 2, cat: 2.4 }[c.role] || 2.8
  const d = dist(n, p)
  if (c.role === 'clingy' && n.met && d > 4.5 && !(n.whined > g.time) && !crowded(g, p, 1)) {
    n.whined = g.time + 14
    chat(g, n, c.lines.follow, p)
  }
  if (d < gap + 0.8) n.met = true
  if (!n.met && n.route.length && d > 5) return void follow(g, n, dt, 0.94, d > 10)
  if (!n.met || c.role === 'clingy' || c.role === 'filmer') {
    if (d <= gap) return stand(n)
    return movePedestrian(n, p, gap, dt, Math.min(p.vehicle ? 1.1 : 1.8, 0.75 + d * 0.09), neighbors)
  }
  n.home = { x: n.x, y: n.y }
  n.visit = null
  n.route = []
  socialStop(g, n, c.role === 'warden' ? 2.0 : 4.7, c.role === 'weeper' ? CRY : lifestyle(n).idle)
}

// ---- Watching players ------------------------------------------------------------
export function recall(g, p) {
  let m = g.npc.memory.get(p.id)
  if (!m) {
    m = { born: g.time, x: p.x, y: p.y, zone: p.zone, stillAt: g.time, met: new Map(),
      poseEnd: p.poseEnd, jumpAt: p.jumpAt, nextGreet: g.time + 3, nextReact: 0, nextIdle: g.time + 5, nextCast: 0, fresh: true, shoves: new Map(), spree: [], heard: new Map() }
    g.npc.memory.set(p.id, m)
    g.npc.nextLook = 0
  }
  return m
}
export const around = (g, p, r) => {
  const pool = p.zone ? (g.npc.rooms.get(p.zone) || []).concat(g.npcs.filter((n) => n.zone === p.zone)) : g.npcs.filter((n) => !n.zone)
  return pool.filter((n) => dist(n, p) < r).sort((a, b) => dist(a, p) - dist(b, p))
}
function react(g, p, m, event, emote = 0) {
  if (m.nextReact > g.time || p.vehicle || p.ride || busy(p)) return
  const near = around(g, p, event === 'trouble' ? 6 : event === 'jump' ? 2.6 : 4.5)
  const n = near.find((n) => !n.tour && !n.conversation && !(n.yielding?.end > g.time) && idleHands(g, n) && (p.zone || clear(n, p)))
  if (!n) return
  m.nextReact = g.time + (event === 'emote' ? 5.5 : 9)
  const c = byId[n.who], audible = !(n.quiet > g.time) && !crowded(g, n, 1)
  let lines = c?.lines[event], studentEvent
  if (event === 'emote') {
    if (c?.role === 'weeper' && [WAVE, DANCE, HEART, SHOW].includes(emote)) {
      pose(g, n, DANCE, 3.6)
      lines = c.lines.cheer
    } else if (emote === WAVE) {
      pose(g, n, lifestyle(n).stops > 0.5 ? npcPose.wave : npcPose.nod, 1.25)
      studentEvent = 'wave'
    } else if (emote === DANCE || emote === SHOW) {
      pose(g, n, n.mood === 'hyped' || c?.role === 'dancer' ? DANCE : npcPose.nod, 1.6)
      studentEvent = 'dance'
    } else if (emote === HEART) {
      pose(g, n, npcPose.nod, 1.15)
      studentEvent = 'wave'
    } else {
      pose(g, n, npcPose.listen, 1.1)
      lines ||= g.npc.r() < 0.24 ? crowdLines[n.mood]?.emote : undefined
    }
  } else if (event !== 'still') pose(g, n, event === 'jump' ? npcPose.recover : npcPose.listen, 0.85)
  face(n, p)
  if (audible && lines) chat(g, n, lines, p)
  else if (audible && studentEvent) studentReaction(g, n, studentEvent, p)
  // A dance is catching.
  if (event === 'emote' && (emote === DANCE || emote === SHOW))
    for (const q of near.filter((q) => q !== n && !q.who && !q.tour && !q.activity && q.mood === 'hyped' && idleHands(g, q)).slice(0, 2)) {
      face(q, p)
      pose(g, q, DANCE, 2.4)
    }
}
// Something overhead or flat out on the road: heads turn, and somebody says so.
function noise(g, p, m, speed) {
  const flying = p.alt > 0.8, revving = (p.vehicle === 5 || p.vehicle === 8) && speed > 7
  if (p.zone || (!flying && !revving) || m.loud > g.time) return
  const heads = around(g, p, 9).filter((n) => !n.who && !n.tour && !n.conversation && idleHands(g, n)).slice(0, 3)
  if (!heads.length) return
  m.loud = g.time + 12
  for (const n of heads) {
    face(n, p)
    pose(g, n, npcPose.listen, 1.8)
  }
  remark(g, heads[0], flying ? lifeLines.flying : lifeLines.revving, 12, 0.7)
}
// Talking out loud beside somebody who is studying.
function hush(g, p, m) {
  if (!p.speaking || m.shushed > g.time) return
  const n = around(g, p, 4).find((n) => n.activity?.why === 'bench' && idleHands(g, n))
  if (!n) return
  m.shushed = g.time + 90
  face(n, p)
  chat(g, n, lifeLines.shush, p)
}
function studentReaction(g, n, event, p) {
  const spoken = n.studentReactAt ||= {}
  if (spoken[event] > g.time) return false
  spoken[event] = g.time + 33
  // The recorded line first, then the others.
  const line = [studentDialogue[event][studentVoiceSlot(n)], ...studentMore[event]].find((text) => !heard(g, n, text))
  if (!line) return false
  say(g, n, line, p)
  return true
}
function watch(g, p, m) {
  if (p.zone !== m.zone || Math.hypot(p.x - m.x, p.y - m.y) > 5) {
    m.fresh = true // walked out of a door or teleported
    g.npc.nextLook = 0
    m.stillAt = g.time
  }
  const speed = Math.hypot(p.vx, p.vy)
  if (speed > 0.1) m.stillAt = g.time
  const emoted = p.poseEnd !== m.poseEnd && p.emote
  const jumped = p.jumpAt !== m.jumpAt
  Object.assign(m, { x: p.x, y: p.y, zone: p.zone, poseEnd: p.poseEnd, jumpAt: p.jumpAt })
  if (emoted) {
    m.emoted = { i: p.emote, at: g.time }
    m.pendingEmote = { i: p.emote, at: g.time + 0.22 + g.npc.r() * 0.23 }
  }
  if (m.pendingEmote && g.time >= m.pendingEmote.at) {
    const { i } = m.pendingEmote
    m.pendingEmote = null
    if (p.emote === i && speed < 2) react(g, p, m, 'emote', i)
  } else if (jumped && speed < 2) react(g, p, m, 'jump')
  else if (p.stars > 0 && !m.stars) react(g, p, m, 'trouble')
  else if (!p.zone && !p.vehicle && g.time - m.stillAt > 12 && !(m.loitered > g.time)) {
    if (around(g, p, 4.8).some((n) => n.who && byId[n.who].lines.still && !n.script && !(n.until > g.time))) {
      m.loitered = g.time + 25
      react(g, p, m, 'still')
    }
  }
  m.stars = p.stars
  // Somebody nearby asks after you when you go over.
  if (p.fellAt != null && p.fellAt !== m.fellAt) {
    m.fellAt = p.fellAt
    const n = g.time - p.fellAt < 1 && around(g, p, 6).find((n) => !n.who && !n.tour && !n.conversation && idleHands(g, n))
    if (n && !crowded(g, n, 1)) {
      face(n, p)
      chat(g, n, lifeLines.down, p)
    }
  }
  noise(g, p, m, speed)
  hush(g, p, m)
}
function greet(g, p, m) {
  if (m.nextGreet > g.time || p.ride || p.vehicle || busy(p) || Math.hypot(p.vx, p.vy) > 2.1 || crowded(g, p, 1)) return
  const near = around(g, p, 3.6).filter((n) => !n.tour && !n.conversation && idleHands(g, n) && !(n.quiet > g.time) && (p.zone || clear(n, p)))
  const n = near.find((n) => n.who && !(m.met.get(n.who) > g.time))
  if (!n) {
    if (m.nextNod > g.time || Math.hypot(p.vx, p.vy) < 0.25) return
    const student = near.find((q) => !q.who && lifestyle(q).stops > 0.54 && dist(q, p) < 2.1 && !(q.nextNod > g.time) &&
      p.vx * (q.x - p.x) + p.vy * (q.y - p.y) > 0.25)
    if (student) {
      student.nextNod = m.nextNod = g.time + 12
      face(student, p)
      pose(g, student, npcPose.nod, 1.1)
    }
    return
  }
  const c = byId[n.who], late = g.hour > 21 || g.hour < 5
  m.met.set(n.who, g.time + 75)
  m.nextGreet = g.time + 7
  chat(g, n, late && c.lines.night && g.npc.r() < 0.4 ? c.lines.night : c.lines.greet, p)
}
// Space beside a named character.
export const TALK = 1.9
export function talk(g, p) {
  if (p.zone || p.vehicle || p.ride) return false
  const n = around(g, p, TALK).find((n) => n.who && n.script?.type !== 'show' && !down(n, g.time) && clear(n, p))
  if (!n) return false
  const m = recall(g, p)
  if (m.nextTalk > g.time) return true
  if (n.lineTo === p.id && n.until > g.time) return true
  stopConversation(n.conversation)
  m.met.set(n.who, g.time + 75)
  if (!(m.cheered?.[n.who] > g.time)) {
    vibe(g, p, n, 2)
    g.aura?.(p, { key: 'conversation', amount: 30, text: 'Met ' + n.name, group: 'social' }, { unique: 'conversation:' + n.who })
    m.cheered = { ...m.cheered, [n.who]: g.time + 60 }
  }
  // Asked for, so there is always an answer, even when the material has run out.
  if (!chat(g, n, byId[n.who].lines.talk, p)) say(g, n, spent, p)
  m.nextTalk = n.until + 0.35
  return true
}
export function stopConversation(c) {
  if (!c) return
  c.done = true
  for (const n of c.pair) if (n.conversation === c) n.conversation = null
}
export function startConversation(g, a, b, topic) {
  const lines = pick(g, topic, ([first]) => heard(g, a, first))
  if (!lines) return false
  stopConversation(a.conversation)
  stopConversation(b.conversation)
  const c = { pair: studentVoiceSlot(a) ? [b, a] : [a, b], lines, zone: a.zone || '', turn: 0 }
  a.conversation = b.conversation = c
  g.npc.conversations.push(c)
  takeTurn(g, c)
  return true
}
function takeTurn(g, c) {
  const [speaker, listener] = c.turn === 0 ? c.pair : [c.pair[1], c.pair[0]]
  face(listener, speaker)
  pose(g, speaker, npcPose.explain, 1.6 + g.npc.r() * 0.45)
  pose(g, listener, npcPose.listen, 1.3 + g.npc.r() * 0.5)
  say(g, speaker, c.lines[c.turn++], listener)
  c.next = speaker.until + 0.4 + g.npc.r() * 0.33
}
function conversations(g) {
  const s = g.npc
  for (const c of s.conversations) {
    if (c.done || c.pair.some((n) => (n.zone || '') !== c.zone || n.script || down(n, g.time)) ||
        ![...g.players.values()].some((p) => p.zone === c.zone && dist(p, c.pair[0]) < 13)) {
      stopConversation(c)
    } else if (g.time >= c.next) {
      if (c.turn >= c.lines.length) stopConversation(c)
      else if (!crowded(g, c.pair[0], 1)) takeTurn(g, c)
      else if (g.time - c.next > 1.6) stopConversation(c)
    }
  }
  s.conversations = s.conversations.filter((c) => !c.done)
}
function chatter(g, p, m) {
  if (m.nextIdle > g.time) return
  m.nextIdle = g.time + 5.2 + g.npc.r() * 4.1
  if (crowded(g, p, 1) || g.npc.conversations.some((c) => c.zone === p.zone && dist(c.pair[0], p) < 13)) return
  const near = around(g, p, p.zone ? 11 : 12).filter((n) => !n.conversation && !n.tour && idleHands(g, n) && !(n.quiet > g.time) && !(n.yielding?.end > g.time) && (p.zone || clear(n, p)))
  const students = near.filter((n) => !n.who && (n.kind === 'student' || n.kind === 'club'))
  for (const n of students) {
    const slot = studentVoiceSlot(n)
    const friend = students.find((q) => studentVoiceSlot(q) !== slot && dist(q, n) > 0.85 && dist(q, n) < 3.8 && pedestrianClear(n, q))
    if (!friend || crowded(g, n, 1)) continue
    const job = sites[p.zone]?.job
    const topic = job === 'study' || job === 'private' ? 'study' : job === 'food' || job === 'coffee' ? 'food' : n.groove || n.nightlife && late(g) ? 'night' : 'walk'
    startConversation(g, n, friend, chats[topic])
    return
  }
  const n = near[g.npc.int(near.length)]
  if (!n || crowded(g, n, 1)) return
  const lines = n.who ? byId[n.who].lines.idle : n.room || crowdLines[n.mood]?.idle
  if (lines) chat(g, n, lines)
}

// ---- Nobody arrives to an empty campus -------------------------------------------
function populate(g) {
  const people = outdoors(g)
  for (const n of g.npcs) {
    n.far = n.zone && n.zone !== AWAY ? 0 : Infinity
    if (!n.zone) for (const p of people) n.far = Math.min(n.far, dist(n, p))
    // Out of everyone's sight again, so somebody else gets a turn.
    const free = !n.zone && !n.tour && !n.script && !n.conversation && !(n.who && g.players.has(n.visit)) && !down(n, g.time)
    if (free && (n.boarded || n.far > SEEN + 8 || (n.passed && unseen(g, n)))) park(g, n)
  }
  for (const p of people) {
    const m = recall(g, p), others = people.filter((q) => q !== p)
    // The moment a player appears somewhere, people are simply there, unless a friend is watching
    // that spot. After that everyone walks in from out of sight.
    const fresh = m.fresh
    // Somebody who has just joined looks at Old Main from the lawn, or up Palm Walk, so the first two are ahead.
    let ahead = fresh && g.time - m.born < 1 ? 2 : 0
    const front = dist(p, LAWN) < 5 ? 1 : -1, inView = (q) => (q.y - p.y) * front > 1.3 * Math.abs(q.x - p.x)
    const place = () => {
      if (!fresh) return entry(g, p)
      const free = (q) => others.every((o) => unseenBy(o, q))
      return (ahead-- > 0 && spot(g, p, 6, 16, (q) => inView(q) && free(q))) || spot(g, p, 6, 21, free) || entry(g, p)
    }
    m.fresh = false
    const idle = g.npcs.filter((n) => n.zone === AWAY && !n.who && n.kind !== 'club' && !n.tour)
    // Somebody is already on a bench when you first look.
    if (fresh) for (let i = g.npc.int(2); i >= 0 && idle.length; i--) {
      const bench = freeBench(g, p, 28, 5)
      if (!bench || !others.every((o) => unseenBy(o, bench))) break
      const n = newFace(g, idle, p)
      relocate(g, n, seatAt(bench, seatSide(bench)))
      settled(g, n, bench)
      n.far = dist(n, p)
    }
    const near = g.npcs.filter((n) => !n.zone && !(n.tour && !g.npc.tour.live) && dist(n, p) < SEEN + 6), named = near.filter((n) => n.who && !n.tour).length
    const target = crowdTarget(g, p)
    let need = target - near.length + Math.min(named, COMPANY)
    // However many are sitting about, a couple are always on their way past.
    if (near.length < target + 3) need = Math.max(need, 2 - near.filter((n) => !n.who && !n.tour && !n.activity).length)
    if (!fresh) need = Math.min(need, inWave(g) ? 2 : 1)
    while (need > 0 && idle.length) {
      const n = newFace(g, idle, p), at = place()
      if (!at) break
      // Most are walking past. Some have come to sit, queue or wait within sight.
      const stay = g.npc.r() < 0.35 ? errand(g, p) : null
      const by = stay || spot(g, p, 2.5, 8, () => true)
      let first = by ? route(at, by) : []
      if (!first.length && stay) first = route(at, p)
      if (!first.length && !fresh) break
      relocate(g, n, at)
      Object.assign(n, { route: first, far: dist(n, p), nextRoute: 0 })
      if (first.length && stay) head(g, n, stay)
      need--
      const clearly = (q) => clear(at, q) && (fresh ? others.every((o) => unseenBy(o, q)) : unseen(g, q))
      company(g, n, idle, (friend) => {
        relocate(g, friend, spot(g, at, 0.7, 1.7, clearly) || at)
        friend.far = n.far
        need--
      })
    }
    if (busy(p) || (m.nextCast > g.time && !fresh) || named >= COMPANY) continue
    m.nextCast = g.time + 9
    const free = g.npcs.filter((n) => n.who && n.zone === AWAY && !n.tour && !n.script && !['dancer', 'cat'].includes(byId[n.who].role))
    // Whoever this player has not met for longest, and last of all somebody whose double is about.
    const worn = facesNear(g, p), last = (n) => (m.met.get(n.who) || 0) + g.npc.r() + (worn.has(n.body) ? 1e6 : 0)
    const n = free.sort((a, b) => last(a) - last(b))[0], at = n && place()
    if (!at) continue
    relocate(g, n, at)
    Object.assign(n, { route: findWay(at, p), visit: p.id, visitEnd: g.time + 60, met: false, lap: null, far: dist(n, p) })
  }
  recast(g)
}
// Buildings and parties get people when somebody walks in, and forget them when it empties.
function house(g) {
  const rooms = g.npc.rooms, used = new Set([...g.players.values()].map((p) => p.zone).filter((z) => z && livable(z)))
  for (const zone of rooms.keys()) if (!used.has(zone)) rooms.delete(zone)
  for (const zone of used) {
    if (rooms.has(zone)) continue
    const d = door(zone), job = isParty(zone) ? 'party' : sites[zone].job
    const inside = []
    rooms.set(zone, inside)
    for (let i = 0; i < (isParty(zone) ? 4 : 3); i++) {
      const n = {
        id: 'in' + ++g.npc.count, name: students[g.npc.int(16)], look: g.npc.int(6), kind: 'student', face: 1,
        vx: 0, vy: 0, energy: 100, npc: true, room: roomLines[job] || roomLines.study,
        groove: job === 'dance' || job === 'party',
      }
      dress(g, n, i + g.npc.int(9), inside)
      n.zone = zone
      for (let k = 0; k < 30; k++) {
        const side = (i % 2 ? 1 : -1) * (1.9 + g.npc.r() * 3.4)
        Object.assign(n, { x: d.x + side, y: d.y - 3 + g.npc.r() * 5.6 })
        if (!hitsFurniture(n)) break
      }
      n.home = { x: n.x, y: n.y }
      n.nextRoute = g.time + 1.2 + i * 0.85
      inside.push(n)
    }
  }
}
function indoors(g, n, dt) {
  if (down(n, g.time)) return tumble(g, n, dt)
  n.emote = n.actEnd > g.time ? n.act : 0
  const neighbors = pedestrianNeighbors(g.npc.nearby, n)
  if (yieldToPlayer(g, n, dt, neighbors)) return
  if (n.conversation || (n.until > g.time && n.lineTo) || pausing(g, n)) return stand(n)
  if (n.indoorRoute?.length) {
    if (n.indoorUntil > g.time && movePedestrian(n, n.indoorRoute[0], 0.16, dt, lifestyle(n).pace * 0.87, neighbors)) n.indoorRoute.shift()
    if (n.indoorRoute.length && n.indoorUntil > g.time) return
    n.indoorRoute = null
    socialStop(g, n, 3.7 + g.npc.r() * 7.4, n.groove && g.npc.r() < 0.38 ? DANCE : lifestyle(n).idle)
    return
  }
  stand(n)
  if (n.nextRoute > g.time) return
  const a = g.npc.r() * Math.PI * 2
  const q = { x: n.home.x + Math.sin(a) * 1.7, y: n.home.y + Math.cos(a) * 1.9 }
  n.nextRoute = g.time + 1.2 + g.npc.r() * 2.7
  if (dist(n, q) > 0.55) {
    n.indoorRoute = roomWalk(n, q)
    n.indoorUntil = g.time + 7.5
  }
}

// ---- Surprises -------------------------------------------------------------------
// The shared timer keeps them away from anything scored and ten minutes apart.
const eligible = (g, p, type) => rested(g, p, type) && !p.vehicle && !p.ride && !down(p, g.time)
// A script borrows people from the world and always gives them back.
export function run(g, script, cast) {
  script.cast = cast
  script.at = g.time
  for (const n of cast) {
    stopConversation(n.conversation)
    release(g, n)
    n.script = script
    n.visit = null
    n.stuck = 0
  }
  g.npc.scripts.push(script)
}
export function finish(g, script) {
  script.over = true
  for (const n of script.cast) if (n.script === script) {
    n.script = null
    if (!n.zone) n.home = { x: n.x, y: n.y }
  }
}
const bystander = (g) => (n) => !n.who && !n.script && n.kind === 'student' && !n.zone && n.mood !== 'crying' && !(n.until > g.time) && !down(n, g.time) && !n.mount && !n.activity && !n.group

// Somebody waves. You wave back. It was never about you.
function wrongWave(g, p) {
  const near = around(g, p, 9).filter(bystander(g))
  const n = near.find((n) => dist(n, p) > 3 && clear(n, p))
  if (!n) return
  const friend = near.filter((q) => q !== n).sort((a, b) => dist(b, n) - dist(a, n))[0]
  startle(g, p, 'wave')
  say(g, n, gags.wave.call, p)
  pose(g, n, WAVE, 9)
  run(g, {
    type: 'wave', move: stand,
    tick(s) {
      const m = recall(g, p), age = g.time - s.at
      if (!s.done && m.emoted?.at > s.at && m.emoted.i === WAVE) {
        s.done = g.time
        n.actEnd = 0
        say(g, n, gags.wave.wrong, p)
        vibe(g, p, n, -3, 'wrong wave', 'Waved at a stranger. They were not waving at you')
      }
      if (!s.done && (age > 9 || p.zone || dist(p, n) > 16)) {
        s.done = g.time
        n.actEnd = 0
        s.ignored = true
        if (!p.zone) say(g, n, gags.wave.missed, p)
      }
      if (s.done && !s.replied && friend && !s.ignored && g.time - s.done > 1.6) {
        s.replied = true
        pose(g, friend, WAVE, 3)
        say(g, friend, gags.wave.friend, n)
      }
      if (s.done && g.time - s.done > 5) finish(g, s)
    },
  }, friend ? [n, friend] : [n])
}
// Someone slightly too far away. Wait and they jog. Leave and they remember.
function holdDoor(g, p) {
  const site = closest(p, buildings)
  if (dist(p, site) > 3.4) return
  const n = around(g, p, 15).filter(bystander(g)).find((n) => dist(n, site) > 5.5 && clear(n, p))
  if (!n) return
  startle(g, p, 'door')
  say(g, n, gags.door.call, p)
  run(g, {
    type: 'door',
    move(n, dt) {
      if (this.stage) return stand(n)
      if (g.time - this.at < 0.7) return stand(n)
      walk(g, n, p, 1.5, dt, 0.62, true) // the awkward jog
    },
    tick(s) {
      const age = g.time - s.at
      if (!s.stage) {
        if (!s.jogged && age > 3 && dist(n, p) > 3 && !p.zone) {
          s.jogged = true
          say(g, n, gags.door.jog, p)
        }
        if (p.zone || dist(p, site) > 5.2 || p.vehicle || !g.players.has(p.id)) {
          s.stage = 'betrayed'
          vibe(g, p, n, -4, 'door', 'Let the door go. They saw your face')
          say(g, n, gags.door.betrayed, p)
        } else if (dist(n, p) < 1.9) {
          s.stage = 'thanks'
          vibe(g, p, n, 5, 'door held', 'Held the door for an awkward jog')
          say(g, n, gags.door.thanks, p)
        } else if (age > 16) s.stage = 'lost'
        s.stagedAt = g.time
        return
      }
      const since = g.time - s.stagedAt
      if (s.stage === 'betrayed' && since > 3 && p.zone === site.id) {
        // They used the handle.
        s.stage = 'revenge'
        s.stagedAt = g.time
        Object.assign(n, { zone: site.id, x: site.x + (p.x > site.x ? -0.9 : 0.9), y: site.y + 0.6 })
        say(g, n, gags.door.revenge, p)
        return
      }
      if (since < (s.stage === 'revenge' ? 12 : 5) && !(s.stage === 'revenge' && p.zone !== site.id)) return
      if (n.zone) {
        Object.assign(n, { zone: '', x: site.x, y: site.y })
        n.line = undefined
      }
      finish(g, s)
    },
  }, [n])
}
// Dean Whiskers walks up, stares, and docks you unless you pay your respects.
function stare(g, p) {
  const n = g.npcs.find((n) => n.who === 'dean'), lines = byId.dean.lines
  if (n.script || (n.zone && n.zone !== AWAY)) return
  if (n.zone || n.far > SEEN) {
    const at = entry(g, p)
    if (!at) return
    relocate(g, n, at)
    n.route = findWay(at, p)
  }
  startle(g, p, 'stare')
  run(g, {
    type: 'stare',
    move(n, dt) {
      if (this.stage) return stand(n)
      if (n.route.length && dist(n, p) > 5) return void follow(g, n, dt, 1.15, true)
      this.near = walk(g, n, p, 2.2, dt, 1.15, true)
    },
    tick(s) {
      if (!g.players.has(p.id) || p.zone || busy(p) || (!s.stage && g.time - s.at > 26) || (s.stage && dist(n, p) > 9)) return finish(g, s)
      if (!s.stage) {
        if (!s.near) return
        s.stage = 'stare'
        s.since = g.time
        return say(g, n, lines.stare, p)
      }
      const age = g.time - s.since, m = recall(g, p)
      if (s.stage === 'stare') {
        if (m.emoted?.at > s.since && (m.emoted.i === HEART || m.emoted.i === CRY)) {
          s.stage = 'end'
          s.since = g.time
          vibe(g, p, n, 6, 'cat respect', 'Dean Whiskers approves. For now')
          say(g, n, lines.pardon, p)
        } else if (age > 6.5) {
          s.stage = 'end'
          s.since = g.time
          vibe(g, p, n, -5, 'cat stare', 'Judged by a cat')
          say(g, n, lines.judge, p)
        }
      } else if (age > 5) {
        say(g, n, lines.bye)
        finish(g, s)
      }
    },
  }, [n])
}
// Moonwalk Guy arrives, anywhere at all, and gives everyone five seconds.
function ambush(g, p) {
  const n = g.npcs.find((n) => n.who === 'moonwalk'), lines = byId.moonwalk.lines
  if (!n || n.script) return
  const audience = () => [...g.players.values()].filter((q) => q.zone === p.zone && dist(q, p) < 11)
  if (audience().some((q) => !rested(g, q, 'show'))) return
  if (p.zone) {
    const d = door(p.zone), side = p.x > d.x ? -1 : 1, [w, h] = reach(p.zone)
    relocate(g, n, { x: d.x + side * (w - 1), y: d.y + h - 0.8 })
    n.zone = p.zone
  } else if (n.zone || dist(n, p) > 14 || !clear(n, p)) {
    // He comes from out of sight, and never vanishes in front of someone.
    if (!n.zone && !(n.far > SEEN)) return
    const at = entry(g, p)
    if (!at) return
    relocate(g, n, at)
    n.route = findWay(at, p)
  }
  audience().forEach((q) => startle(g, q, 'show'))
  say(g, n, lines.greet, p)
  const glide = (n, x, y, dt) => {
    move(n, { x, y }, dt)
    stand(n) // reported as standing, so he keeps facing you while travelling backwards
  }
  run(g, {
    type: 'show',
    move(n, dt) {
      if (!this.stage) {
        if (!p.zone && n.route.length && dist(n, p) > 5) return void follow(g, n, dt, 1, true)
        this.near = walk(g, n, p, 2.3, dt, 1, !p.zone)
        return
      }
      n.emote = SHOW
      const d = Math.max(0.1, dist(n, p)), ax = (n.x - p.x) / d, ay = (n.y - p.y) / d
      if (this.stage === 'leave') return glide(n, ax, ay, dt * (p.zone ? 0.9 : 1.5))
      const sway = Math.sin((g.time - this.since) * 1.7) * 0.55
      const keep = Math.max(-0.5, Math.min(0.5, (2.4 - d) * 0.8))
      glide(n, -ay * sway + ax * keep, ax * sway + ay * keep, dt)
    },
    tick(s) {
      const age = g.time - (s.since ?? s.at)
      const change = (stage) => Object.assign(s, { stage, since: g.time })
      if (!g.players.has(p.id) || p.zone !== n.zone || (!s.stage && age > 26)) return this.leave(s)
      if (!s.stage) {
        if (!s.near) return
        change('invite')
        s.joined = new Set()
        return say(g, n, lines.invite, p)
      }
      if (s.stage === 'invite' || s.stage === 'party') {
        for (const q of around(g, n, 9)) if (!q.who && !q.script && q.kind !== 'club') pose(g, q, DANCE, 1)
      }
      if (s.stage === 'invite') {
        for (const q of audience()) {
          const e = recall(g, q).emoted
          if (e?.at >= s.since && (e.i === DANCE || e.i === SHOW) && !s.joined.has(q)) {
            s.joined.add(q)
            vibe(g, q, n, 8 + mod(q, 'danceVibes', 0), 'flash mob', 'Joined the flash mob in time')
          }
        }
        if (age > 5) {
          change('party')
          say(g, n, s.joined.size ? lines.joined : lines.alone, p)
        }
      } else if (s.stage === 'party' && age > (s.joined.size ? 7 : 4)) {
        change('leave')
        say(g, n, lines.bye, p)
      } else if (s.stage === 'leave' && age > 4) this.leave(s)
    },
    leave(s) {
      if (n.zone) {
        const d = door(n.zone)
        const out = { x: d.x, y: d.y }
        n.zone = ''
        relocate(g, n, out)
      }
      n.line = undefined
      finish(g, s)
    },
  }, [n])
}
function surprise(g) {
  const s = g.npc, people = [...g.players.values()]
  for (const p of people) {
    const age = g.time - recall(g, p).born
    if (p.zone || age < 12) continue
    if (eligible(g, p, 'door')) holdDoor(g, p)
    if (eligible(g, p, 'wave')) wrongWave(g, p)
    if (age > 100 && eligible(g, p, 'stare')) stare(g, p)
  }
  if (g.time < s.nextShow) return
  const ready = people.filter((p) => (!p.zone || livable(p.zone)) && g.time - recall(g, p).born > 20 && eligible(g, p, 'show'))
  if (ready.length) ambush(g, ready[s.int(ready.length)])
  s.nextShow = g.time + (g.npcs.find((n) => n.who === 'moonwalk')?.script ? 40 : 4)
}

// Personal space. Nobody stands inside anybody else, players included.
const ROOM = 0.72
function shuffle(n, dx, dy) {
  const q = { x: n.x + dx, y: n.y + dy }
  if (n.zone ? !hitsFurniture({ ...n, ...q }) : !blocked(q)) Object.assign(n, q)
}
function spread(people, players) {
  people.sort((a, b) => a.x - b.x)
  for (let i = 0; i < people.length; i++) {
    const a = people[i]
    for (let j = i + 1; j < people.length && people[j].x - a.x < ROOM; j++) {
      const b = people[j], x = b.x - a.x, y = b.y - a.y, d = Math.hypot(x, y)
      if (d >= ROOM) continue
      const k = d > 0.01 ? ((ROOM - d) * 0.22) / d : 0, u = k ? x * k : 0.05, v = k ? y * k : 0.03
      shuffle(a, -u, -v)
      shuffle(b, u, v)
    }
    for (const p of players) {
      const x = a.x - p.x, y = a.y - p.y, d = Math.hypot(x, y)
      if (d < 0.85 && !p.vehicle) shuffle(a, d > 0.01 ? ((0.85 - d) * 0.3 * x) / d : 0.05, d > 0.01 ? ((0.85 - d) * 0.3 * y) / d : 0.05)
    }
  }
}

// ---- One tick --------------------------------------------------------------------
export function npcTick(g, dt) {
  const s = g.npc
  for (const id of s.memory.keys()) if (!g.players.has(id)) s.memory.delete(id)
  s.talking = s.talking.filter((n) => n.until > g.time)
  house(g)
  conversations(g)
  for (const p of g.players.values()) {
    const m = recall(g, p)
    watch(g, p, m)
    if (p.zone && !livable(p.zone)) continue
    greet(g, p, m)
    chatter(g, p, m)
    gossip(g, p, m)
  }
  if (g.time >= s.nextLook) {
    s.nextLook = g.time + 0.5
    populate(g)
    surprise(g)
  }
  tourTick(g)
  for (const script of s.scripts) script.tick(script)
  s.scripts = s.scripts.filter((a) => !a.over)
  // Nobody can see the rest, so they wait.
  const awake = g.npcs.filter((n) => n.far < AWAKE || n.script || (n.zone && n.zone !== AWAY) || (n.tour && n.tour.live))
  // The patrol's carts count as traffic.
  const carts = (g.phone?.units || []).flatMap((u) => u.crew).filter((c) => c.vehicle && !c.ride)
  s.nearby = pedestrianGrid([...g.players.values(), ...awake, ...[...s.rooms.values()].flat(), ...carts])
  lifeTick(g, awake)
  s.ticks = (s.ticks || 0) + 1
  for (const n of awake) {
    // Publish the clear entry point once before moving. Distant actors can take
    // four ticks at a time, enough to cross the sight boundary in one step.
    if (n.enteredAt === g.time && !n.script) continue
    // The further off, the fewer and longer the steps.
    const every = n.script || n.tour || n.far < 22 ? 1 : n.far < SEEN ? 2 : 4
    if (every > 1) {
      n.owed = (n.owed || 0) + dt
      if ((s.ticks + n.slot) % every) continue
      step(g, n, Math.min(n.owed, every * dt))
    } else step(g, n, dt)
    n.owed = 0
  }
  const up = (n) => !down(n, g.time)
  spread(awake.filter((n) => !n.zone && n.far < AWAKE && up(n) && n.seated == null), outdoors(g))
  for (const [zone, room] of s.rooms) {
    for (const n of room) indoors(g, n, dt)
    spread(room.concat(awake.filter((n) => n.zone === zone)).filter(up), [...g.players.values()].filter((p) => p.zone === zone))
  }
}
export function npcsFor(g, p, near) {
  const all = g.npcs.filter((n) => (n.zone || '') === p.zone && (p.zone || dist(n, p) < SEEN + 1.2))
  return p.zone ? all.concat(g.npc.rooms.get(p.zone) || []) : all
}
