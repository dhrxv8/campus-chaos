// Everything that isn't a player: crowd, named characters, people indoors and the
// small surprises. It runs inside Game, so solo, open and private rooms all get it,
// and everyone in a room sees the same person say the same thing.
//
// Speech is plain actor state (line, lineAt, lineTo), never a separate message.
// Reactions come from watching players, so missions and social code need no hooks here.
import { characters, byId, moods, crowdLines, dodged, roomLines, gags } from './npc-cast.js'
import { dist, rng, LAWN } from './config.js'
import { roofAt } from '../geo/navigation.js'
import { sites, buildings, crowd, move, closest, blocked, path, door, hitsFurniture, students } from './world.js'
import { reach } from './rooms.js'
import { dodge } from './streets.js'
import { mod } from './story.js'
import { down } from './falls.js'
import { REPEAT, rested, startle } from './surprise-timer.js'
import { gossip } from './shove.js'
import { visitors, initTour, tourTick, tourMove, findWay } from './lost-tour.js'

export { REPEAT }
export const SEEN = 38.5 // the 3D view draws characters up to 38 tiles away
export const AWAKE = 50
export const AWAY = 'away' // nowhere near anyone: not drawn, not moved, waiting for a turn
const PASSING = 4 // students walking past a player at any time
const COMPANY = 1 // and one named character
const WAVE = 1, DANCE = 2, CRY = 5, HEART = 6, SHOW = 7
const nightSpots = ['mill', 'bar', 'GLVCC', 'GLVA', 'pizza']

const isParty = (zone) => zone.startsWith('party:')
const livable = (zone) => !!sites[zone] || isParty(zone)
// Anything scored: missions, races, and later the mini games.
export const busy = (p) => !!(p.task || p.match)

export function initNpcs(g) {
  const r = rng(Math.floor(Math.random() * 2 ** 31))
  const int = (n) => Math.floor(r() * n)
  g.npc = {
    r, int, memory: new Map(), rooms: new Map(), bags: new Map(), count: 0,
    scripts: [], nextLook: 0, nextShow: 50, talking: [],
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
  initTour(g)
  for (const n of g.npcs) if (!n.tour) park(n)
}
const park = (n) => Object.assign(n, { zone: AWAY, x: -999, y: -999, vx: 0, vy: 0, route: [], visit: null, line: undefined, until: 0, far: Infinity })
function dress(g, n, i) {
  const { int } = g.npc
  Object.assign(n, {
    zone: '', mood: moods[(i * 7) % moods.length],
    skin: int(6), hair: int(8), shoes: int(5), pack: int(5), outfit: int(8), extra: int(4),
    hat: int(3) ? 0 : 1 + int(3),
  })
}

// ---- Talking ---------------------------------------------------------------------
// A shuffled bag per list, so every version is heard before any repeats.
export function pick(g, list) {
  let bag = g.npc.bags.get(list)
  if (!bag?.length) {
    bag = [...list]
    for (let i = bag.length - 1; i > 0; i--) {
      const j = g.npc.int(i + 1)
      ;[bag[i], bag[j]] = [bag[j], bag[i]]
    }
    g.npc.bags.set(list, bag)
  }
  return bag.pop()
}
export const readingTime = (text) => 2.4 + text.length * 0.045
export function say(g, n, list, to) {
  const text = typeof list === 'string' ? list : pick(g, list)
  n.line = text
  // Rounded so it survives the wire unchanged.
  n.lineAt = Math.round(g.time * 100) / 100
  n.lineTo = to?.id
  n.until = g.time + readingTime(text)
  n.quiet = n.until + 5
  if (!g.npc.talking.includes(n)) g.npc.talking.push(n)
}
// Never more than two people talking around one player, or nobody can read any of it.
export const crowded = (g, at, limit = 2) =>
  g.npc.talking.filter((n) => n.until > g.time && (n.zone || '') === (at.zone || '') && dist(n, at) < 14).length >= limit
// Free to say or do something.
export const idleHands = (g, n) => !n.script && !(n.until > g.time) && !down(n, g.time)
const pose = (g, n, emote, seconds) => Object.assign(n, { act: emote, actEnd: g.time + seconds })
// Every reward and penalty goes through here. When the aura score is merged, set
// g.aura = (p, ...rest) => aura(g, p, ...rest) in Game and it counts these too.
export function vibe(g, p, n, by, key, text) {
  p.vibes = Math.min(100, Math.max(0, p.vibes + by))
  if (key) g.aura?.(p, { key, amount: by * 25, text }, { against: n.id })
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
export const entry = (g, p) => spot(g, p, 14, SEEN + 5, (q) => unseen(g, q))
export function relocate(g, n, q, home = q) {
  Object.assign(n, { zone: '', x: q.x, y: q.y, vx: 0, vy: 0, route: [], passed: false, pause: 0, stuck: 0, home: { x: home.x, y: home.y }, jam: 0, detour: 0, line: undefined, until: 0 })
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
// Students cross the player's part of campus, sometimes stop for a moment, and walk on.
function passBy(g, n, dt) {
  if (n.pause > g.time) {
    if (!n.emote && n.mood === 'crying') n.emote = CRY
    else if (!n.emote && n.nightlife && (g.hour < 5 || g.hour > 18)) n.emote = DANCE
    return stand(n)
  }
  // People stop to say something to your face.
  if ((n.until > g.time && n.lineTo) || n.emote) return stand(n)
  if (n.stuck > 4) Object.assign(n, { stuck: 0, route: [] })
  if (!n.route?.length) {
    stand(n)
    if (n.nextRoute > g.time) return
    n.nextRoute = g.time + 1.5
    n.route = onward(g, n)
    return
  }
  if (follow(g, n, dt) && !n.passed) {
    n.passed = true
    n.pause = g.time + (n.mood === 'crying' ? 12 : g.npc.r() < 0.4 ? 3 + g.npc.r() * 6 : 0)
  }
}
function onward(g, n) {
  const goal = spot(g, n, 14, 30, (q) => path(q.x, q.y))
  return goal ? findWay(n, goal) : []
}
export const stand = (n) => { n.vx = n.vy = 0 }

// Thrown a little way, then flat on the floor. Reported as standing, so nobody turns to walk.
function tumble(g, n, dt) {
  const age = g.time - n.fellAt
  n.emote = 0
  if (age < 0.45) move(n, { x: Math.sin(n.fellDir), y: Math.cos(n.fellDir), run: true }, dt * (1 - age / 0.45) * (n.zone ? 2 : 1))
  stand(n)
}

function step(g, n, dt) {
  if (down(n, g.time)) return tumble(g, n, dt)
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
  if (dodge(g, n, dt)) {
    if (!(n.yelped > g.time) && !crowded(g, n, 3)) {
      n.yelped = g.time + 20
      say(g, n, n.who ? byId[n.who].lines.zoom || dodged : dodged)
    }
    return
  }
  return n.who && n.visit ? stroll(g, n, dt) : passBy(g, n, dt)
}
// Named characters. A visit brings one to a player, then they hang around that spot.
function stroll(g, n, dt) {
  const c = byId[n.who], p = g.players.get(n.visit)
  if (n.stuck > 5 || (p && (p.zone || n.visitEnd < g.time || dist(n, p) > 45))) {
    n.visit = null
    n.stuck = 0
    n.home = { x: n.x, y: n.y }
  }
  if (c.role === 'weeper' && !n.emote) n.emote = CRY
  if (c.role === 'runner') {
    // Laps, through wherever you happen to be.
    const centre = p && n.visit ? p : n.home
    if (!n.lap || dist(n, n.lap) < 1.2 || n.lapEnd < g.time) {
      const a = g.npc.r() * 6.28
      n.lap = { x: centre.x + Math.cos(a) * 7, y: centre.y + Math.sin(a) * 7 }
      n.lapEnd = g.time + 6
    }
    walk(g, n, n.lap, 1, dt, 1, true)
    n.stuck = 0
    return
  }
  if (n.visit && p) {
    const gap = { clingy: 1.7, filmer: 2.6, warden: 2, cat: 2.4 }[c.role] || 2.8
    const d = dist(n, p)
    if (c.role === 'clingy' && n.met && d > 4.5 && !(n.whined > g.time) && !crowded(g, p)) {
      n.whined = g.time + 11
      say(g, n, c.lines.follow, p)
    }
    if (d < gap + 1) n.met = true
    // Only the clingy ones and the camera keep following once they have met you.
    if (!n.met && n.route.length && d > 5) return void follow(g, n, dt, 1, d > 9)
    if (!n.met || c.role === 'clingy' || c.role === 'filmer') return walk(g, n, p, gap, dt, 1, d > 5)
    n.home = { x: n.x, y: n.y }
    n.visit = null
  }
  if (n.until > g.time || n.emote) return stand(n)
  n.phase = (n.phase || 0) + dt * 0.3
  move(n, {
    x: (n.home.x + Math.cos(n.phase) * 1.8 - n.x) * 0.3,
    y: (n.home.y + Math.sin(n.phase) * 1.4 - n.y) * 0.3,
  }, dt)
}

// ---- Watching players ------------------------------------------------------------
export function recall(g, p) {
  let m = g.npc.memory.get(p.id)
  if (!m) {
    m = { born: g.time, x: p.x, y: p.y, zone: p.zone, stillAt: g.time, met: new Map(),
      poseEnd: p.poseEnd, jumpAt: p.jumpAt, nextGreet: g.time + 3, nextReact: 0, nextIdle: g.time + 5, nextCast: 0, fresh: true, shoves: new Map(), spree: [] }
    g.npc.memory.set(p.id, m)
    g.npc.nextLook = 0
  }
  return m
}
export const around = (g, p, r) => {
  const pool = p.zone ? (g.npc.rooms.get(p.zone) || []).concat(g.npcs.filter((n) => n.zone === p.zone)) : g.npcs.filter((n) => !n.zone)
  return pool.filter((n) => dist(n, p) < r).sort((a, b) => dist(a, p) - dist(b, p))
}
function react(g, p, m, event, r = 4.8) {
  if (m.nextReact > g.time || crowded(g, p, 3)) return
  const near = around(g, p, r).filter((n) => idleHands(g, n))
  const n = near.find((n) => n.who && byId[n.who].lines[event]) || near.find((n) => !n.who && crowdLines[n.mood]?.[event])
  if (!n) return
  m.nextReact = g.time + 3.5
  if (byId[n.who]?.role === 'weeper' && event === 'emote') {
    pose(g, n, DANCE, 5)
    return say(g, n, byId[n.who].lines.cheer, p)
  }
  if (event === 'emote' && p.emote === WAVE && !n.who) pose(g, n, WAVE, 2)
  say(g, n, n.who ? byId[n.who].lines[event] : crowdLines[n.mood][event], p)
}
function watch(g, p, m) {
  if (p.zone !== m.zone || Math.hypot(p.x - m.x, p.y - m.y) > 5) {
    m.fresh = true // walked out of a door or teleported
    g.npc.nextLook = 0
    m.stillAt = g.time
  }
  const moved = Math.hypot(p.vx, p.vy) > 0.1
  if (moved) m.stillAt = g.time
  const emoted = p.poseEnd !== m.poseEnd && p.emote
  const jumped = p.jumpAt !== m.jumpAt
  Object.assign(m, { x: p.x, y: p.y, zone: p.zone, poseEnd: p.poseEnd, jumpAt: p.jumpAt })
  if (emoted) {
    m.emoted = { i: p.emote, at: g.time }
    if (p.emote === DANCE || p.emote === SHOW)
      for (const n of around(g, p, 5).filter((n) => !n.who && !n.script && n.mood !== 'locked' && n.mood !== 'crying').slice(0, 3))
        pose(g, n, DANCE, 3 + g.npc.r())
    react(g, p, m, 'emote')
  } else if (jumped) react(g, p, m, 'jump')
  else if (p.stars > 0 && !m.stars) react(g, p, m, 'trouble', 9)
  else if (!p.zone && p.vehicle && Math.hypot(p.vx, p.vy) > 6 && !(m.zoomed > g.time)) {
    if (around(g, p, 6).some((n) => n.who && !n.script)) {
      m.zoomed = g.time + 9
      react(g, p, m, 'zoom', 6)
    }
  } else if (!p.zone && !p.vehicle && g.time - m.stillAt > 9 && !(m.loitered > g.time)) {
    if (around(g, p, 4.8).some((n) => n.who && byId[n.who].lines.still && !n.script && !(n.until > g.time))) {
      m.loitered = g.time + 25
      react(g, p, m, 'still')
    }
  }
  m.stars = p.stars
}
function greet(g, p, m) {
  if (m.nextGreet > g.time || p.vehicle || crowded(g, p)) return
  const n = around(g, p, 4.2).find((n) => n.who && !n.script && !down(n, g.time) && !(n.quiet > g.time) && !(m.met.get(n.who) > g.time))
  if (!n) return
  const c = byId[n.who], late = g.hour > 21 || g.hour < 5
  m.met.set(n.who, g.time + 75)
  m.nextGreet = g.time + 7
  say(g, n, late && c.lines.night && g.npc.r() < 0.4 ? c.lines.night : c.lines.greet, p)
}
// Space beside a named character.
export const TALK = 1.9
export function talk(g, p) {
  if (p.zone || p.vehicle) return false
  const n = around(g, p, TALK).find((n) => n.who && n.script?.type !== 'show' && !down(n, g.time))
  if (!n) return false
  const m = recall(g, p)
  if (m.nextTalk > g.time) return true
  m.nextTalk = g.time + 1.2
  m.met.set(n.who, g.time + 75)
  if (!(m.cheered?.[n.who] > g.time)) {
    vibe(g, p, n, 2)
    m.cheered = { ...m.cheered, [n.who]: g.time + 60 }
  }
  say(g, n, byId[n.who].lines.talk, p)
  return true
}
function chatter(g, p, m) {
  if (m.nextIdle > g.time) return
  m.nextIdle = g.time + 5 + g.npc.r() * 6
  if (crowded(g, p)) return
  const near = around(g, p, p.zone ? 12 : 8).filter((n) => !n.script && !down(n, g.time) && !(n.quiet > g.time) && !(n.tour && n.tour.stage !== 'walk'))
  if (!near.length) return
  const n = near[g.npc.int(near.length)]
  if (n.room) return say(g, n, n.room)
  if (n.who) return byId[n.who].lines.idle && say(g, n, byId[n.who].lines.idle)
  const lines = crowdLines[n.mood]
  if (dist(n, p) < 4 && g.npc.r() < 0.6) return say(g, n, lines.greet, p)
  // Half the time they are complaining to somebody.
  const friend = near.find((q) => q !== n && dist(q, n) < 4)
  say(g, n, lines.idle, friend)
}

// ---- Nobody arrives to an empty campus -------------------------------------------
function populate(g) {
  const people = outdoors(g)
  for (const n of g.npcs) {
    n.far = n.zone && n.zone !== AWAY ? 0 : Infinity
    if (!n.zone) for (const p of people) n.far = Math.min(n.far, dist(n, p))
    // Out of everyone's sight again, so somebody else gets a turn.
    const free = !n.zone && !n.tour && !n.script && !(n.who && g.players.has(n.visit)) && !down(n, g.time)
    if (free && (n.far > SEEN + 8 || (n.passed && unseen(g, n)))) park(n)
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
    const near = g.npcs.filter((n) => !n.zone && !(n.tour && !g.npc.tour.live) && dist(n, p) < SEEN + 6), named = near.filter((n) => n.who && !n.tour).length
    let need = PASSING - near.length + Math.min(named, COMPANY)
    if (!fresh) need = Math.min(need, 1)
    if (need > 0) {
      const idle = g.npcs.filter((n) => n.zone === AWAY && !n.who && n.kind !== 'club' && !n.tour)
      while (need-- > 0 && idle.length) {
        const n = idle.splice(g.npc.int(idle.length), 1)[0], at = place()
        if (!at) break
        const by = spot(g, p, 2.5, 8, () => true), route = by ? findWay(at, by) : []
        if (!route.length && !fresh) break
        relocate(g, n, at)
        Object.assign(n, { route, far: dist(n, p), nextRoute: 0 })
      }
    }
    if (busy(p) || (m.nextCast > g.time && !fresh) || named >= COMPANY) continue
    m.nextCast = g.time + 9
    const free = g.npcs.filter((n) => n.who && n.zone === AWAY && !n.tour && !n.script && !['dancer', 'cat'].includes(byId[n.who].role))
    // Whoever this player has not met for longest.
    const last = (n) => (m.met.get(n.who) || 0) + g.npc.r()
    const n = free.sort((a, b) => last(a) - last(b))[0], at = n && place()
    if (!at) continue
    relocate(g, n, at)
    Object.assign(n, { route: findWay(at, p), visit: p.id, visitEnd: g.time + 60, met: false, lap: null, far: dist(n, p) })
  }
}
// Buildings and parties get people when somebody walks in, and forget them when it empties.
function house(g) {
  const rooms = g.npc.rooms, used = new Set([...g.players.values()].map((p) => p.zone).filter((z) => z && livable(z)))
  for (const zone of rooms.keys()) if (!used.has(zone)) rooms.delete(zone)
  for (const zone of used) {
    if (rooms.has(zone)) continue
    const d = door(zone), job = isParty(zone) ? 'party' : sites[zone].job
    rooms.set(zone, Array.from({ length: isParty(zone) ? 4 : 3 }, (_, i) => {
      const n = {
        id: 'in' + ++g.npc.count, name: students[g.npc.int(16)], look: g.npc.int(6), kind: 'student', face: 1,
        vx: 0, vy: 0, energy: 100, npc: true, room: roomLines[job] || roomLines.study,
        groove: job === 'dance' || job === 'party',
      }
      dress(g, n, i + g.npc.int(9))
      n.zone = zone
      for (let k = 0; k < 30; k++) {
        const side = (i % 2 ? 1 : -1) * (1.9 + g.npc.r() * 3.4)
        Object.assign(n, { x: d.x + side, y: d.y - 3 + g.npc.r() * 5.6 })
        if (!hitsFurniture(n)) break
      }
      n.home = { x: n.x, y: n.y }
      return n
    }))
  }
}
function indoors(g, n, dt) {
  if (down(n, g.time)) return tumble(g, n, dt)
  n.emote = n.actEnd > g.time ? n.act : n.groove && Math.sin(g.time * 0.35 + n.home.x * 3) > -0.3 ? DANCE : 0
  if (n.emote || (n.until > g.time && n.lineTo)) return stand(n)
  n.phase = (n.phase ?? g.npc.r() * 6) + dt * 0.35
  move(n, { x: (n.home.x + Math.cos(n.phase) - n.x) * 0.3, y: (n.home.y + Math.sin(n.phase) * 0.7 - n.y) * 0.3 }, dt)
}

// ---- Surprises -------------------------------------------------------------------
// The shared timer keeps them away from anything scored and ten minutes apart.
const eligible = (g, p, type) => rested(g, p, type) && !p.vehicle && !p.ride && !down(p, g.time)
// A script borrows people from the world and always gives them back.
export function run(g, script, cast) {
  script.cast = cast
  script.at = g.time
  for (const n of cast) {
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
const bystander = (g) => (n) => !n.who && !n.script && n.kind === 'student' && !n.zone && n.mood !== 'crying' && !(n.until > g.time) && !down(n, g.time)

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
  for (const n of g.npcs) if (n.far < AWAKE || n.script || (n.zone && n.zone !== AWAY) || (n.tour && n.tour.live)) step(g, n, dt)
  const up = (n) => !down(n, g.time)
  spread(g.npcs.filter((n) => !n.zone && n.far < AWAKE && up(n)), outdoors(g))
  for (const [zone, room] of s.rooms) {
    for (const n of room) indoors(g, n, dt)
    spread(room.concat(g.npcs.filter((n) => n.zone === zone)).filter(up), [...g.players.values()].filter((p) => p.zone === zone))
  }
}
export function npcsFor(g, p, near) {
  const all = g.npcs.filter((n) => (n.zone || '') === p.zone && (p.zone || dist(n, p) < SEEN + 0.5))
  return p.zone ? all.concat(g.npc.rooms.get(p.zone) || []) : all
}
