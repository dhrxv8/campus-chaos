// Cactus Patrol: a made-up campus safety crew that drives over when a player calls.
// Units live in their own list and join the NPCs only inside snapshot(), so both renderers draw them.
// A call never fines or chases another player. The worst anyone gets is a slideshow.
import { dist } from './config.js'
import { sites, move, door } from './world.js'
import { safePoint } from '../geo/navigation.js'
import { walkRoute } from '../geo/walks.js'
import { attention } from './streets.js'
import { officers, scene } from './phone-lines.js'
import { spill, partyNear } from './phone.js'
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const CART = 4
const stay = { escort: 60, scooter: 16, noise: 22, squirrel: 20, lost: 16 }

function officer(unit, i, name, at) {
  return {
    id: 'patrol' + unit + (i ? 'b' : 'a'), name, npc: true, kind: 'security', look: i ? 4 : 2, outfit: 4, hat: 1, hair: 0,
    skin: i ? 3 : 1, pack: 4, zone: '', face: 1, vx: 0, vy: 0, energy: 100, emote: 0, ...at,
  }
}
const outside = (p) => (p.zone ? { x: door(p.zone).x, y: door(p.zone).y } : { x: p.x, y: p.y })
// Start on the way in from a nearby building, just past where players can see.
function approach(spot) {
  const starts = Object.values(sites)
    .map((s) => ({ s, d: dist(s, spot) }))
    .filter((a) => a.d > 24 && a.d < 90)
    .sort((a, b) => a.d - b.d)
    .slice(0, 6)
  for (const { s } of starts) {
    const route = walkRoute(s, spot)
    if (route.length < 2) continue
    let left = 34, i = route.length - 1
    while (i > 0 && left > 0) left -= dist(route[i], route[--i])
    return route.slice(i)
  }
  const a = Math.random() * 6.28
  return [safePoint(spot.x + Math.cos(a) * 9, spot.y + Math.sin(a) * 9), spot]
}
export function dispatch(g, p, why) {
  const f = g.phone, h = f.handsets.get(p.id)
  if (f.units.some((u) => u.caller === p.id)) return ['They’re already on the way. Patience, scholar.']
  if (f.units.length >= 3) return ['Actually, every cart is out right now. Try again in a minute.']
  if (why !== 'escort') {
    h.calls = (h.calls || []).filter((t) => g.time - t < 300)
    h.calls.push(g.time)
    if (h.calls.length > 2) {
      h.calls = []
      attention(g, p, 2)
      spill(g, 'prank')
      return [scene.prank]
    }
  }
  const spot = outside(p), route = approach(spot), n = ++f.count, names = pick(officers)
  const [a, b] = names.map((name, i) => officer(n, i, name, route[0]))
  Object.assign(a, { vehicle: CART, speed: 8 })
  Object.assign(b, { vehicle: CART, ride: a.id })
  f.units.push({ n, caller: p.id, why, crew: [a, b], route, home: [...route].reverse(), step: 1, phase: 'drive', since: g.time, mark: g.time, said: 0, line: 0 })
  return []
}
export const patrol = (g) => g.phone.units.flatMap((u) => u.crew)

function say(g, o, text) {
  for (const q of g.players.values()) if (!q.zone && dist(q, o) < 15) g.send(q, { t: 'chat', id: o.id, name: o.name, text })
}
function drive(g, u, dt) {
  const [a, b] = u.crew, next = u.route[u.step]
  if (next) {
    const d = dist(a, next)
    if (d < 1.2) {
      u.step++
      u.mark = g.time
    } else if (g.time - u.mark > 2.5) {
      Object.assign(a, { x: next.x, y: next.y, vx: 0, vy: 0 })
      u.mark = g.time
    } else move(a, { x: (next.x - a.x) / d, y: (next.y - a.y) / d }, dt)
  }
  Object.assign(b, { x: a.x, y: a.y, vx: a.vx, vy: a.vy })
  return !next
}
// Walk toward someone: straight when close, along the paths when far.
function seek(g, o, to, gap, dt) {
  const d = dist(o, to)
  if (d < gap) {
    o.vx = o.vy = 0
    return true
  }
  if (d > 6 && !(o.replan > g.time)) {
    o.replan = g.time + 2.5
    o.path = walkRoute(o, to)
  }
  if (d <= 6) o.path = null
  while (o.path?.length && dist(o, o.path[0]) < 0.6) o.path.shift()
  const aim = o.path?.[0] || to, k = Math.max(0.01, dist(o, aim))
  move(o, { x: (aim.x - o.x) / k, y: (aim.y - o.y) / k, run: d > 3 }, dt)
  return false
}
function suspect(g, u) {
  const a = u.crew[0]
  const riders = [...g.players.values()].filter((q) => q.id !== u.caller && !q.zone && dist(q, a) < 28 && (q.stars > 0 || (q.vehicle && !q.ride)))
  return riders.sort((x, y) => dist(x, a) - dist(y, a))[0] || g.npcs.filter((q) => q.kind === 'skater' && dist(q, a) < 24)[0]
}
function park(g, u) {
  const [a, b] = u.crew
  u.cart = { mode: CART, patrol: true, id: 'patrolcart' + u.n, x: a.x, y: a.y, angle: Math.atan2(a.vx, a.vy) }
  g.parked.push(u.cart)
  for (const [i, o] of [a, b].entries()) {
    Object.assign(o, { vehicle: 0, ride: undefined, speed: 0, vx: 0, vy: 0 })
    Object.assign(o, safePoint(u.cart.x + (i ? 1.3 : -1.3), u.cart.y))
  }
  u.phase = 'scene'
  u.since = g.time
  const crowd = g.npcs.filter((q) => dist(q, a) < 9).length + [...g.players.values()].filter((q) => !q.zone && dist(q, a) < 9).length
  if (u.why === 'scooter') u.target = suspect(g, u)
  u.empty = (u.why === 'scooter' && !u.target) || (u.why === 'noise' && crowd < 4 && !partyNear(g, a))
  say(g, a, scene.arrive[u.why])
}
function perform(g, u, dt) {
  const [a, b] = u.crew, age = g.time - u.since, caller = g.players.get(u.caller)
  if (u.empty) {
    if (!u.line && age > 3) {
      u.line++
      say(g, b, scene.nothing[u.why === 'noise' ? 1 : 0])
    }
    return age > 7
  }
  const focus = u.why === 'scooter' ? u.target : u.why === 'squirrel' ? { x: u.cart.x + 5 * Math.sin(age * 0.7), y: u.cart.y + 4 * Math.cos(age * 0.9) } : caller && !caller.zone ? caller : u.cart
  let near = false
  if (dist(focus, a) < 45) {
    near = seek(g, a, focus, 1.5, dt)
    seek(g, b, focus, 2.3, dt)
  }
  a.emote = b.emote = u.why === 'noise' ? 2 : 0
  if (u.why === 'escort' && caller && dist(a, caller) < 6 && caller.stars) {
    caller.stars = 0
    caller.chase = []
    g.tip(caller, 'Your escort waved off the attention.')
  }
  if (age > 3.5 + u.line * (u.why === 'escort' ? 14 : 5) && u.line < 3 && (near || u.why !== 'scooter')) {
    const text = scene.during[u.why][u.line]
    say(g, u.line % 2 ? b : a, text)
    u.line++
  }
  if (age < stay[u.why]) return false
  if (u.why === 'noise') spill(g, 'dance')
  if (u.why === 'lost' && caller) caller.vibes = Math.min(100, caller.vibes + 25)
  if (u.why === 'scooter' && u.target?.input && dist(a, u.target) < 6) {
    u.target.stars = 0
    u.target.chase = []
    g.tip(u.target, 'Let off with a laminated warning.')
    spill(g, 'bust', { who: 'a scooter rider' })
  }
  return true
}
function stolen(g, u) {
  if (!u.cart || u.thief || g.parked.includes(u.cart)) return
  u.thief = [...g.players.values()].find((q) => q.rental === u.cart)
  u.gone = true
  if (!u.thief) return
  attention(g, u.thief, 3)
  g.tip(u.thief, 'You stole the patrol cart. Bold.')
  spill(g, 'cart')
  say(g, u.crew[0], pick(scene.stolen))
  u.phase = 'pursuit'
  u.since = g.time
}
export function patrolTick(g, dt) {
  const f = g.phone
  for (const u of [...f.units]) {
    const [a, b] = u.crew, age = g.time - u.since
    if (u.phase === 'scene') stolen(g, u)
    if (u.phase === 'drive') {
      if (drive(g, u, dt)) park(g, u)
    } else if (u.phase === 'scene') {
      if (perform(g, u, dt)) {
        Object.assign(u, { phase: 'return', since: g.time })
        a.emote = b.emote = 0
        say(g, a, pick(scene.leave))
      }
    } else if (u.phase === 'pursuit') {
      if (g.players.has(u.thief.id)) {
        seek(g, a, u.thief, 1.5, dt)
        seek(g, b, u.thief, 2, dt)
      }
      if (age > 12) f.units.splice(f.units.indexOf(u), 1)
    } else if (u.phase === 'return') {
      stolen(g, u)
      if (u.phase !== 'return') continue
      const back = seek(g, a, u.cart, 1.6, dt)
      seek(g, b, u.cart, 1.6, dt)
      if (back || age > 8) {
        g.parked = g.parked.filter((v) => v !== u.cart)
        Object.assign(a, { x: u.cart.x, y: u.cart.y, vehicle: CART, speed: 8 })
        Object.assign(b, { x: u.cart.x, y: u.cart.y, vehicle: CART, ride: a.id })
        Object.assign(u, { phase: 'leave', since: g.time, mark: g.time, route: u.home, step: 1, cart: null })
      }
    } else if (drive(g, u, dt) || age > 14) f.units.splice(f.units.indexOf(u), 1)
  }
  // Stolen carts and valet scooters go home once nobody is around to see it.
  if (!(f.sweep > g.time)) {
    f.sweep = g.time + 6
    g.parked = g.parked.filter((v) => {
      const extra = v.patrol || (String(v.id).startsWith('valet') && !g.players.has(v.id.slice(5)))
      return !extra || f.units.some((u) => u.cart === v) || [...g.players.values()].some((q) => dist(q, v) < 34)
    })
  }
}
