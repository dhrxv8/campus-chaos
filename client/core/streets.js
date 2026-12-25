import {safePoint} from '../geo/navigation.js'
import { SPEED, MODES, clamp, dist } from './config.js'
import { closest, move, sites, blocked } from './world.js'
import { leaveRoom } from './community.js'
import { visible } from './social.js'
export const fleet=['plaza','plaza','plaza','plaza','plaza','mill','taco','loft','pizza','mu','main','hayden','palm','hall','eng','cafe','gym','dorm','stage','stadium','lake','bar','GLVA','gammage','lab','hill','BYENG','GLVCC'].map((id,i)=>{
 const p=sites[id],a=i*2.36
 const offset=[[1.98,-3.8],[-1.86,3.4],[1.89,-6.1],[4.7,6.05],[9,6.05]][i]
 const {x,y}=offset?safePoint(p.x+offset[0],p.y+offset[1]):safePoint(p.x+Math.cos(a)*4.2,p.y+Math.sin(a)*4.2,true)
 return [1+i%5,x,y]
})
export const garage = () =>
  fleet.map(([mode, x, y], i) => ({ mode, x, y, id: 'v' + i, angle: i===3||i===4?Math.PI/2:i*.82 }))
export const options = {
  food: 'Eat • $8',
  coffee: 'Get coffee • $5',
  gig: 'Work a shift • +$22',
  study: 'Study for GPA',
  private: 'Study for GPA',
  rest: 'Power nap',
  gym: 'Work out',
  dance: 'Dance',
  party: 'Meet up',
}
export function curb(g, p) {
  const ride = closest(p, g.parked || [])
  if (ride && dist(ride, p) < 1.58) return ride
}
export function drop(g, p) {
  if (p.ride) {
    const driver = g.players.get(p.ride)
    if (driver) driver.passenger = null
    p.ride = null
  } else if (p.passenger) {
    const passenger = g.players.get(p.passenger)
    if (passenger) drop(g, passenger)
    p.passenger = null
  }
  if (p.rental) {
    g.parked.push({ ...p.rental, x: p.x, y: p.y, angle: Math.atan2(p.vx, p.vy) })
    p.rental = null
  }
  p.vehicle = p.speed = p.vx = p.vy = 0
}
export function interact(g, p) {
  if (p.task?.i === 4) return g.tip(p, 'Finish the race or leave it with J.')
  if (p.ride || p.vehicle) {
    drop(g, p)
    return
  }
  if (p.zone) {
    leaveRoom(g, p)
    return
  }
  const s = closest(p),
    ride = curb(g, p)
  if (ride) {
    g.parked.splice(g.parked.indexOf(ride), 1)
    p.rental = ride
    p.vehicle = ride.mode
    p.speed = SPEED[p.vehicle]
    return g.tip(p, MODES[p.vehicle] + ' • E to get off. R changes the radio.')
  }
  const host = closest(
    p,
    [...g.players.values()].filter(
      (q) => q.vehicle && !q.ride && !q.passenger && q.task?.i !== 4 && visible(p, q),
    ),
  )
  if (host && dist(p, host) < 1.75) {
    p.ride = host.id
    host.passenger = p.id
    p.vehicle = host.vehicle
    return g.tip(p, 'Riding with ' + host.name + ' • E to leave')
  }
  if (s.id === 'plaza' && dist(s, p) < 3.3) return g.send(p, { t: 'board' })
  if (dist(s, p) > 2.45) return g.tip(p, 'Find a ride or walk up to a landmark.')

  if (s.w) Object.assign(p, { zone: s.id, x: s.x, y: s.y + 0.25 })
  g.tip(p, s.info)
}
export function activity(g, p) {
  if ((p.cooldown || 0) > g.time && p.cooldownZone === p.zone)
    return g.tip(p, 'Catch your breath for a second.')
  const s = sites[p.zone]
  if (!s) {
    if (p.zone || p.vehicle) {
      p.vibes = Math.min(100, p.vibes + 4)
      p.emote = 2
      p.poseEnd = g.time + 2
      return
    }
    const a = closest(p)
    if (dist(p, a) < 3) return g.tip(p, a.info)
    return g.tip(p, 'E enters a building or boards a ride.')
  }
  p.cooldown = g.time + 1
  p.cooldownZone = p.zone
  if (s.job === 'food' || s.job === 'coffee') {
    const cost = s.job === 'food' ? 8 : 5
    if (p.cash < cost) return g.tip(p, 'Low on flex. Try a shift at Engineering.')
    p.cash -= cost
    if (cost === 8) p.hunger = 100
    else p.energy = 100
    return g.tip(
      p,
      cost === 8 ? 'Hunger restored. No crumbs left.' : 'Energy restored. Now vibrating in 4K.',
    )
  }
  if (s.job === 'study' || s.job === 'private') {
    const a = Math.floor(Math.random() * 17 + 4),
      b = Math.floor(Math.random() * 17 + 3)
    p.quiz = { answer: a + b, end: g.time + 18 }
    return g.send(p, { t: 'quiz', a, b })
  }
  if (s.job === 'gig') {
    if (p.nextGig > g.time) return g.tip(p, 'Next shift in ' + Math.ceil(p.nextGig - g.time) + 's.')
    if (p.energy < 15) return g.tip(p, 'Get coffee or rest at the dorms.')
    const wage = p.look === 4 ? 25 : 22
    p.cash += wage
    p.energy -= 14
    p.nextGig = g.time + 12
    return g.tip(p, 'Rebooted a printer. Earned  Next shift in 12s.')
  }
  if (s.job === 'rest') {
    p.energy = 100
    p.heat = 0
  } else {
    p.vibes = 100
    p.emote = 2
    p.poseEnd = g.time + 3
  }
  g.tip(p, 'Campus life restored.')
}
export function study(g, p, a) {
  if (!p.quiz || !p.zone) return
  const ok = p.quiz.answer === a.value && g.time < p.quiz.end
  p.quiz = null
  if (ok) p.gpa = Math.min(4, p.gpa + (p.look === 3 ? 0.1 : 0.075))
  g.tip(p, ok ? 'Correct! GPA up.' : 'Try again. The curve is generous.')
}
export function attention(g, p, amount = 1) {
  p.stars = clamp(p.stars + amount, 0, 5)
  p.hotUntil = g.time + 10
}
export function chase(g, p, dt) {
  if (!p.stars) return
  const crowd =
    g.npcs.filter((q) => dist(q, p) < 2.8).length +
    [...g.players.values()].filter((q) => q !== p && !q.zone && dist(q, p) < 2.8).length
  if (p.zone || crowd >= 4 || g.time > p.hotUntil) {
    if (p.zone || crowd >= 4) p.stars = 0
    else {
      p.stars--
      p.hotUntil = g.time + 4
    }
    if (!p.stars) g.tip(p, 'Attention cleared. Just another student.')
  }
  p.chase.length = Math.min(p.stars, p.chase.length)
  while (p.chase.length < p.stars) {
    const i = p.chase.length,
      a = (i + 1) * 2.4
    let x = p.x + Math.sin(a) * 8,
      y = p.y + Math.cos(a) * 8
    if (blocked({ x, y })) {
      x = p.x
      y = p.y + 6
    }
    if (blocked({ x, y })) {
      x = p.x
      y = p.y - 7
    }
    if (blocked({ x, y })) {
      x = p.x
      y = p.y
    }
    p.chase.push({
      name: ['Parking patrol', 'Scooter security', 'Prof. Roll Call'][i % 3],
      x,
      y,
      id: p.id + 'chase' + i,
      kind: 'security',
      npc: true,
      look: i % 6,
      hat: 1,
      vehicle: i % 3 === 1 ? 1 : 0,
      speed: 6,
      face: 1,
      vx: 0,
      vy: 0,
    })
  }
  for (const a of p.chase) {
    const d = dist(a, p)
    move(a, { x: (p.x - a.x) / Math.max(d, 1), y: (p.y - a.y) / Math.max(d, 1) }, dt * 0.9)
    if (dist(a, p) < 0.69) {
      p.cash = Math.max(0, p.cash - 8)
      p.vibes = Math.max(0, p.vibes - 12)
      p.stars = 0
      p.chase = []
      return g.tip(p, 'Caught! $8 campus courtesy workshop.')
    }
  }
}
export function traffic(g, p, dt) {
  if (p.ride) {
    const q = g.players.get(p.ride)
    if (!q || !visible(p, q) || !q.vehicle || q.passenger !== p.id) drop(g, p)
    else Object.assign(p, { x: q.x, y: q.y, vx: q.vx, vy: q.vy })
  } else if (
    p.vehicle &&
    p.task?.i !== 4 &&
    Math.hypot(p.vx, p.vy) > 7.35 &&
    dist(p,sites.mill)>120 &&
    !(p.reckless > g.time)
  ) {
    attention(g, p)
    p.reckless = g.time + 4
  }
  chase(g, p, dt)
}
export function dodge(g, q, dt) {
  for (const p of g.players.values()) {
    if (!p.vehicle || p.ride || dist(p, q) > 2.07 || Math.hypot(p.vx, p.vy) < 2) continue
    const side = p.vx * (q.y - p.y) - p.vy * (q.x - p.x) < 0 ? -1 : 1
    move(q, { x: -p.vy * side, y: p.vx * side, run: true }, dt * 1.45)
    return true
  }
  return false
}
 + wage + '. Next shift in 12s.')
  }
  if (s.job === 'rest') {
    p.energy = 100
    p.heat = 0
  } else {
    p.vibes = 100
    p.emote = 2
    p.poseEnd = g.time + 3
  }
  g.tip(p, 'Campus life restored.')
}
export function study(g, p, a) {
  if (!p.quiz || !p.zone) return
  const ok = p.quiz.answer === a.value && g.time < p.quiz.end
  p.quiz = null
  if (ok) p.gpa = Math.min(4, p.gpa + 0.075)
  g.tip(p, ok ? 'Correct! GPA up.' : 'Try again. The curve is generous.')
}
export function attention(g, p, amount = 1) {
  p.stars = clamp(p.stars + amount, 0, 5)
  p.hotUntil = g.time + 10
}
export function chase(g, p, dt) {
  if (!p.stars) return
  const crowd =
    g.npcs.filter((q) => dist(q, p) < 2.8).length +
    [...g.players.values()].filter((q) => q !== p && !q.zone && dist(q, p) < 2.8).length
  if (p.zone || crowd >= 4 || g.time > p.hotUntil) {
    if (p.zone || crowd >= 4) p.stars = 0
    else {
      p.stars--
      p.hotUntil = g.time + 4
    }
    if (!p.stars) g.tip(p, 'Attention cleared. Just another student.')
  }
  p.chase.length = Math.min(p.stars, p.chase.length)
  while (p.chase.length < p.stars) {
    const i = p.chase.length,
      a = (i + 1) * 2.4
    let x = p.x + Math.sin(a) * 8,
      y = p.y + Math.cos(a) * 8
    if (blocked({ x, y })) {
      x = p.x
      y = p.y + 6
    }
    if (blocked({ x, y })) {
      x = p.x
      y = p.y - 7
    }
    if (blocked({ x, y })) {
      x = p.x
      y = p.y
    }
    p.chase.push({
      name: ['Parking patrol', 'Scooter security', 'Prof. Roll Call'][i % 3],
      x,
      y,
      id: p.id + 'chase' + i,
      kind: 'security',
      npc: true,
      look: i % 6,
      hat: 1,
      vehicle: i % 3 === 1 ? 1 : 0,
      speed: 6,
      face: 1,
      vx: 0,
      vy: 0,
    })
  }
  for (const a of p.chase) {
    const d = dist(a, p)
    move(a, { x: (p.x - a.x) / Math.max(d, 1), y: (p.y - a.y) / Math.max(d, 1) }, dt * 0.9)
    if (dist(a, p) < 0.69) {
      p.cash = Math.max(0, p.cash - 8)
      p.vibes = Math.max(0, p.vibes - 12)
      p.stars = 0
      p.chase = []
      return g.tip(p, 'Caught! $8 campus courtesy workshop.')
    }
  }
}
export function traffic(g, p, dt) {
  if (p.ride) {
    const q = g.players.get(p.ride)
    if (!q || !visible(p, q) || !q.vehicle || q.passenger !== p.id) drop(g, p)
    else Object.assign(p, { x: q.x, y: q.y, vx: q.vx, vy: q.vy })
  } else if (
    p.vehicle &&
    p.task?.i !== 4 &&
    Math.hypot(p.vx, p.vy) > 7.35 &&
    dist(p,sites.mill)>120 &&
    !(p.reckless > g.time)
  ) {
    attention(g, p)
    p.reckless = g.time + 4
  }
  chase(g, p, dt)
}
export function dodge(g, q, dt) {
  for (const p of g.players.values()) {
    if (!p.vehicle || p.ride || dist(p, q) > 2.07 || Math.hypot(p.vx, p.vy) < 2) continue
    const side = p.vx * (q.y - p.y) - p.vy * (q.x - p.x) < 0 ? -1 : 1
    move(q, { x: -p.vy * side, y: p.vx * side, run: true }, dt * 1.45)
    return true
  }
  return false
}
