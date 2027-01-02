// The orientation tour. One group a campus, led by somebody walking backwards. It wanders
// between buildings, gets the facts wrong and falls apart when shoved or driven through.
import { rested, startle } from './surprise-timer.js'
import { characters, gags } from './npc-cast.js'
import { dist } from './config.js'
import { passerBy } from './bodies.js'
import { places, blocked, closest } from './world.js'
import { down } from './falls.js'
import { recast } from './campus-life.js'
import { say, pick, walk, stand, spot, unseen, relocate, clear, crowded, recall, outdoors, vibe, busy, REPEAT, SEEN, AWAKE, AWAY, entry } from './npcs.js'

const VISITORS = 3, LEASH = 5.5, FLAIL = 3
const lines = gags.tour

export function visitors() {
  return Array.from({ length: VISITORS }, (_, i) => ({
    id: 'tour' + i, name: 'Tour visitor', kind: 'tour', mood: 'tour', look: (i * 5 + 1) % 6, body: passerBy(i & 1, i >> 1), outfit: 1, hat: i % 3 ? 1 : 2,
    hair: (i * 3) % 8, shoes: i % 5, pack: i % 2 ? 4 : 3, extra: i % 4, x: 0, y: 0, home: { x: 0, y: 0 }, face: 1, vx: 0, vy: 0, energy: 100, npc: true, zone: '',
  }))
}
export function initTour(g) {
  const guide = g.npcs.find((n) => n.who === characters.find((c) => c.role === 'guide').id), group = g.npcs.filter((n) => n.kind === 'tour')
  const t = (g.npc.tour = { guide, group, stage: 'walk', since: 0, trail: [], route: [], seen: [], cues: [], nextPlan: 0, live: false })
  for (const n of [guide, ...group]) n.tour = t
  leave(t)
}
function leave(t) {
  for (const n of [t.guide, ...t.group]) Object.assign(n, { zone: AWAY, x: -999, y: -999, vx: 0, vy: 0, line: undefined })
  Object.assign(t, { live: false, stage: 'walk', route: [], cues: [], asked: null, walked: false })
}
function gather(g, t, at) {
  relocate(g, t.guide, at)
  t.trail = [{ x: at.x, y: at.y }]
  t.group.forEach((n) => relocate(g, n, spot(g, at, 0.8, 2.6, (q) => clear(q, at) && unseen(g, q)) || at))
  recast(g)
  Object.assign(t, { stage: 'walk', since: g.time, route: [], cues: [], fan: null })
}

// A short walk around corners: A* over whole tiles, then the straight lines through it.
export function findWay(a, b, limit = 900) {
  const at = (i, j) => ({ x: a.x + i, y: a.y + j }), key = (i, j) => i * 4096 + j
  const gi = Math.round(b.x - a.x), gj = Math.round(b.y - a.y)
  if (Math.abs(gi) > 60 || Math.abs(gj) > 60) return []
  const open = [[]], best = new Map([[key(0, 0), 0]]), from = new Map()
  // Costs are close to whole numbers, so buckets do the job of a heap.
  const put = (f, item) => (open[Math.floor(f)] ??= []).push(item)
  put(0, [0, 0, 0])
  for (let f = 0; f < open.length && limit; ) {
    const item = open[f]?.pop()
    if (!item) { f++; continue }
    const [i, j, cost] = item
    if (cost > best.get(key(i, j))) continue
    if (i === gi && j === gj) {
      const points = [{ x: b.x, y: b.y }]
      for (let k = from.get(key(i, j)); k; k = from.get(key(k[0], k[1]))) points.push(at(k[0], k[1]))
      points.reverse()
      const out = []
      for (let k = 0; k < points.length - 1; ) {
        let far = Math.min(points.length - 1, k + 12)
        while (far > k + 1 && !clear(points[k], points[far])) far--
        out.push(points[(k = far)])
      }
      return out
    }
    limit--
    for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) {
      if (!u && !v) continue
      const x = i + u, y = j + v, next = cost + Math.hypot(u, v), k = key(x, y)
      if (next >= (best.get(k) ?? Infinity) || (blocked(at(x, y)) && !(x === gi && y === gj)) || !clear(at(i, j), at(x, y))) continue
      best.set(k, next)
      from.set(k, [i, j])
      put(Math.max(f, next + Math.hypot(gi - x, gj - y)), [x, y, next])
    }
  }
  return []
}

const due = (g, p) => rested(g, p, 'tour')
// Somewhere near a player who has not had the tour lately, or the next building along.
function plan(g, t) {
  const p = outdoors(g).filter((p) => due(g, p) && dist(p, t.guide) < 48).sort((a, b) => dist(a, t.guide) - dist(b, t.guide))[0]
  const goals = []
  // Nobody left to confuse here, so they wander off.
  if (!p) goals.push(spot(g, t.guide, 16, 34, (q) => unseen(g, q)))
  if (p) goals.push(spot(g, p, 2.5, 5, (q) => clear(q, p)))
  else {
    const near = places.filter((s) => !t.seen.includes(s.id) && dist(s, t.guide) > 7 && dist(s, t.guide) < 45).sort((a, b) => dist(a, t.guide) - dist(b, t.guide))[0]
    if (near && g.npc.r() < 0.6) {
      goals.push(spot(g, near, 1.5, 6, () => true))
      t.seen = [...t.seen, near.id].slice(-8)
    }
    // Buildings can be far apart. Being nowhere in particular suits this tour.
    for (let i = 0; i < 3; i++) goals.push(spot(g, t.guide, 9, 18, () => true))
  }
  for (const goal of goals) if (goal) {
    t.route = findWay(t.guide, goal)
    if (t.route.length) return
  }
}
// When nobody is around, the whole group turns up just out of sight of somebody.
function arrive(g, t) {
  const p = outdoors(g).filter((p) => due(g, p) && g.time - recall(g, p).born > 22)[0]
  if (!p) return
  const at = entry(g, p)
  // The guide is always the same person, so she waits while a student with her face is in view.
  if (g.npcs.some((n) => n !== t.guide && !n.zone && n.body === t.guide.body && !unseen(g, n))) return
  const goal = at && spot(g, p, 2.5, 5, (q) => clear(q, p))
  const route = goal ? findWay(at, goal) : []
  if (!route.length) return
  gather(g, t, at)
  t.route = route
}

const audience = (g, t) => outdoors(g).filter((p) => dist(p, t.guide) < 14).sort((a, b) => dist(a, t.guide) - dist(b, t.guide))
const cue = (t, at, who, text, to) => t.cues.push({ at, who, text, to })
function stop(g, t) {
  const { int } = g.npc, listeners = audience(g, t)
  Object.assign(t, { stage: 'stop', since: g.time, cues: [], until: g.time + (listeners.length ? 13 : 5) })
  if (!listeners.length) return
  const place = closest(t.guide).name.split(' · ')[0]
  // Long names do not fit in a bubble.
  const facts = lines.facts.filter((f) => place.length < 27 || !f.includes('{place}'))
  cue(t, g.time + 0.4, t.guide, pick(g, place.length < 27 ? lines.facts : facts).replaceAll('{place}', place))
  const [q, a] = pick(g, lines.pairs), asker = t.group[int(VISITORS)]
  cue(t, g.time + 4.4, asker, q, t.guide)
  cue(t, g.time + 7.6, t.guide, a, asker)
  const p = listeners.find((p) => due(g, p) && !p.vehicle && dist(p, t.guide) < 8)
  if (p) {
    startle(g, p, 'tour')
    const curious = t.group.filter((n) => n !== asker).sort((a, b) => dist(a, p) - dist(b, p))[0]
    cue(t, g.time + 11, curious, lines.ask, p)
    t.asked = { n: curious, p, at: g.time + 11 }
    t.until = g.time + 18
  }
  cue(t, t.until - 0.5, t.guide, lines.onward)
}
function cues(g, t) {
  const now = t.cues.filter((c) => c.at <= g.time)
  if (!now.length) return
  t.cues = t.cues.filter((c) => c.at > g.time)
  for (const { who, text, to } of now)
    if (!down(who, g.time) && (text === lines.ask || !crowded(g, who, 3)) && outdoors(g).some((p) => dist(p, who) < 15)) say(g, who, text, to)
}
export function scatter(g, t, p) {
  if (t.stage === 'scatter') return
  Object.assign(t, { stage: 'scatter', since: g.time, cues: [], asked: null, route: [], fan: null })
  t.group.forEach((n, i) => {
    const away = Math.atan2(n.x - p.x, n.y - p.y)
    n.flee = null
    for (let k = 0; k < 12 && !n.flee; k++) {
      const a = away + (g.npc.r() - 0.5) * (1.2 + k * 0.5), d = 6 + g.npc.r() * 5 - k * 0.3
      const q = { x: n.x + Math.sin(a) * d, y: n.y + Math.cos(a) * d }
      if (!blocked(q) && clear(n, q)) n.flee = q
    }
    n.flee ||= { x: n.x, y: n.y }
    if (i < 2) cue(t, g.time + 0.25 + i * 0.7, n, lines.scatter)
  })
  cue(t, g.time + 1.9, t.guide, lines.panic, p)
  cue(t, g.time + 9, t.guide, lines.count)
  cue(t, g.time + 12.5, t.group[g.npc.int(VISITORS)], lines.lost)
  const m = recall(g, p)
  if (busy(p) || m.scattered > g.time - REPEAT) return
  m.scattered = g.time
  vibe(g, p, t.guide, 5, 'tour scattered', 'Turned the orientation tour into a self-guided one')
}
// Hit on a scooter, or simply sprinted through.
function crashed(g, t) {
  for (const p of outdoors(g)) {
    const speed = Math.hypot(p.vx, p.vy), reach = p.vehicle ? (speed > 3 ? 2.1 : 0) : p.input.run && speed > 2.5 ? 0.8 : 0
    if (reach && !p.ride && t.group.some((n) => dist(n, p) < reach)) return p
  }
}
export function tourTick(g) {
  const t = g.npc.tour, all = [t.guide, ...t.group], people = outdoors(g)
  const nearest = (n) => people.reduce((d, p) => Math.min(d, dist(p, n)), Infinity)
  const age = g.time - t.since
  if (g.time >= t.nextPlan) {
    t.nextPlan = g.time + 0.5
    const gone = t.guide.zone === AWAY
    if (gone) arrive(g, t)
    else if (t.stage === 'walk' && all.every((n) => unseen(g, n)) && !people.some((p) => due(g, p) && dist(p, t.guide) < 48)) leave(t)
    t.live = t.guide.zone !== AWAY && nearest(t.guide) < AWAKE + 6
    // Anybody left behind catches up when no one is looking.
    if (t.live && t.stage === 'walk' && unseen(g, t.guide))
      for (const n of t.group) if (dist(n, t.guide) > 12 && unseen(g, n)) relocate(g, n, { ...t.trail.at(-1) })
  }
  if (!t.live) return
  cues(g, t)
  if (t.stage === 'walk' || t.stage === 'stop') {
    const p = crashed(g, t)
    if (p) return scatter(g, t, p)
  }
  if (t.stage === 'walk' && !t.route.length) {
    if (t.walked) {
      t.walked = false
      return stop(g, t)
    }
    if (!(t.nextRoute > g.time)) {
      t.nextRoute = g.time + 1
      plan(g, t)
    }
  }
  if (t.stage === 'stop') {
    const a = t.asked
    if (a && g.time > a.at) {
      const m = g.npc.memory.get(a.p.id), waved = m?.emoted?.at > a.at
      if (waved || g.time > a.at + 5.5) {
        t.asked = null
        if (!down(a.n, g.time) && m && !a.p.zone && dist(a.p, a.n) < 12) say(g, a.n, waved ? lines.answered : lines.ignored, a.p)
      }
    }
    if (g.time > t.until) Object.assign(t, { stage: 'walk', since: g.time, asked: null })
  }
  if (t.stage === 'scatter') {
    if (age > 5 && !t.fan) {
      // Two of them pick a new guide: you.
      const p = people.filter((p) => !busy(p) && !p.vehicle && dist(p, t.guide) < 16).sort((a, b) => dist(a, t.guide) - dist(b, t.guide))[0]
      const two = p ? t.group.filter((n) => dist(n, p) < 14).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 2) : []
      t.fan = { p, two }
      if (two.length) cue(t, g.time + 0.8, two[0], lines.adopt, p)
    }
    if (age > 19) Object.assign(t, { stage: 'regroup', since: g.time, trail: [{ x: t.guide.x, y: t.guide.y }] })
  }
  if (t.stage === 'regroup' && (age > 14 || t.group.every((n) => dist(n, t.guide) < 3.4))) {
    Object.assign(t, { stage: 'walk', since: g.time, fan: null })
    cue(t, g.time + 0.2, t.guide, lines.regrouped)
    t.nextRoute = g.time + 3.5
  }
}
export function tourMove(g, t, n, dt) {
  if (n === t.guide) return lead(g, t, n, dt)
  const i = t.group.indexOf(n), age = g.time - t.since
  if (t.stage === 'scatter') {
    if (t.fan?.two.includes(n) && g.players.has(t.fan.p.id) && !t.fan.p.zone && dist(n, t.fan.p) < 20) return walk(g, n, t.fan.p, 1.5 + i * 0.15, dt, 1, dist(n, t.fan.p) > 3.5)
    if (age < 6 && !walk(g, n, n.flee, 0.6, dt, 0.85 + (i % 3) * 0.12, true)) n.emote = FLAIL
    else stand(n)
    return
  }
  if (t.stage === 'regroup') return walk(g, n, t.guide, 1.3 + i * 0.22, dt, 1, true)
  // In pairs along the way the guide came, so nobody cuts a corner through a building.
  const back = 1.5 + (i >> 1) * 0.85, last = t.trail[Math.max(0, t.trail.length - 1 - Math.round(back / 0.5))]
  const next = t.trail[Math.max(0, t.trail.length - Math.round(back / 0.5))] || last
  const d = Math.max(0.1, dist(last, next)), side = i % 2 ? 0.45 : -0.45
  const goal = { x: last.x - ((next.y - last.y) / d) * side, y: last.y + ((next.x - last.x) / d) * side }
  const spotFor = blocked(goal) ? last : goal
  const gap = dist(n, spotFor)
  walk(g, n, spotFor, 0.35, dt, gap > 1.4 ? 1 : 0.9, gap > 2)
}
function lead(g, t, n, dt) {
  const last = t.trail.at(-1)
  if (dist(last, n) > 0.5) {
    t.trail.push({ x: n.x, y: n.y })
    if (t.trail.length > 30) t.trail.shift()
  }
  if (t.stage !== 'walk' || !t.route.length) return stand(n)
  const behind = t.group.reduce((d, q) => Math.max(d, dist(q, n)), 0)
  if (behind > LEASH && !(t.waited > 6)) {
    t.waited = (t.waited || 0) + dt
    return stand(n)
  }
  if (behind < LEASH - 1) t.waited = 0
  if (walk(g, n, t.route[0], 0.4, dt, 1.2)) {
    t.route.shift()
    t.walked = true
    n.stuck = 0
  }
  if (n.stuck > 4) Object.assign(t, { route: [], walked: true }) && (n.stuck = 0)
  // Reported the other way round, so the guide really does walk backwards.
  n.vx = -n.vx
  n.vy = -n.vy
}
