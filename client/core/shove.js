// Shoving. Characters only: players can never shove each other. Shove somebody often enough
// and they come back for you.
import { startle } from './surprise-timer.js'
import { byId, crowdLines, gags, grunts } from './npc-cast.js'
import { dist } from './config.js'
import { down, topple, reachOut, heading, FALL } from './falls.js'
import { attention } from './streets.js'
import { around, say, chat, walk, stand, run, finish, recall, crowded, vibe, busy, idleHands } from './npcs.js'
import { scatter } from './lost-tour.js'
import { onlookers } from './campus-life.js'

export const REACH = 1.5
// Whoever is closest, strongly preferring people in front of the camera.
export function shovable(p, list, time, look) {
  const ahead = (n) => ((n.x - p.x) * Math.sin(look) + (n.y - p.y) * Math.cos(look)) / Math.max(0.1, dist(n, p))
  const score = (n) => dist(n, p) - (Number.isFinite(look) ? 0.8 * ahead(n) : 0)
  return list.filter((n) => dist(n, p) < REACH && !down(n, time)).sort((a, b) => score(a) - score(b))[0]
}
export const canShove = (p, time) => !busy(p) && !p.vehicle && !p.ride && p.seated == null && !down(p, time)
const patience = { rude: 2, crying: Infinity }

export function shove(g, p, look) {
  const m = recall(g, p)
  if (!canShove(p, g.time) || m.nextShove > g.time) return
  m.nextShove = g.time + 0.8
  const n = shovable(p, around(g, p, REACH), g.time, look)
  const dir = n ? heading(p, n) : p.shoveDir ?? 0
  reachOut(g, p, dir)
  if (!n) return
  const c = byId[n.who]
  if (c?.role === 'cat') {
    // Nobody shoves the Dean.
    topple(g, p, dir)
    return say(g, n, c.lines.shoved, p)
  }
  if (c?.role === 'dancer') {
    Object.assign(n, { slideDir: dir, slideEnd: g.time + 1.3 })
    return say(g, n, c.lines.shoved, p)
  }
  topple(g, n, dir)
  onlookers(g, n)
  const count = m.shoves.get(n.id)?.end > g.time ? m.shoves.get(n.id).count + 1 : 1
  m.shoves.set(n.id, { count, end: g.time + 45 })
  // A shove always gets something out of them.
  if (!chat(g, n, count === 2 && !c ? gags.shove.again : c ? c.lines.shoved : crowdLines[n.mood].shoved, p)) say(g, n, grunts, p)
  m.witness = { at: g.time + 1.4, x: n.x, y: n.y, id: n.id }
  if ((c?.mood || n.mood) === 'crying' && !(m.guilt > g.time)) {
    m.guilt = g.time + 60
    vibe(g, p, n, -3, 'shoved crier', 'Shoved somebody who was already crying')
  }
  if (n.tour) scatter(g, n.tour, p)
  else if (count >= (patience[c?.mood || n.mood] || 3) && !n.script && !p.zone) {
    m.shoves.delete(n.id)
    startle(g, p, 'payback') // earned, so it may come early, but nothing else follows it
    payback(g, p, n)
  }
  if (p.zone) return
  m.spree = m.spree.filter((t) => t > g.time - 25).concat(g.time)
  if (m.spree.length < 6) return
  m.spree = []
  attention(g, p)
  g.tip(p, 'Six shoves in a row. Campus security would like a word.')
}
// They get up, run at you and return the favour.
function payback(g, p, n) {
  run(g, {
    type: 'payback',
    move(n, dt) {
      if (this.stage) return stand(n)
      this.near = walk(g, n, p, 0.95, dt, 1.12, true)
    },
    tick(s) {
      const age = g.time - s.at
      if (s.stage ? g.time - s.hit > 3 : age > FALL + 8 || !g.players.has(p.id) || p.zone || !canShove(p, g.time) || dist(n, p) > 15) return finish(g, s)
      if (s.stage || !s.near || down(n, g.time)) return
      Object.assign(s, { stage: 'hit', hit: g.time })
      const dir = heading(n, p)
      reachOut(g, n, dir)
      topple(g, p, dir)
      say(g, n, gags.shove.payback, p)
    },
  }, [n])
}
// Ride into somebody at any speed and they go over, and you lose most of yours.
export function bump(g, p) {
  const speed = Math.hypot(p.vx, p.vy)
  if (!p.vehicle || p.ride || p.alt > 0.5 || speed < 2.2) return
  const n = around(g, p, 0.6).find((n) => !down(n, g.time) && byId[n.who]?.role !== 'cat' && (n.x - p.x) * p.vx + (n.y - p.y) * p.vy > 0)
  if (!n) return
  topple(g, n, heading(p, n))
  onlookers(g, n)
  // Running one of the tour over counts as running into the tour.
  if (n.tour) scatter(g, n.tour, p)
  p.vx *= 0.35
  p.vy *= 0.35
}
// A moment later somebody nearby has an opinion.
export function gossip(g, p, m) {
  const w = m.witness
  if (!w || w.at > g.time) return
  m.witness = null
  if (crowded(g, p, 3)) return
  const n = around(g, p, 7).find((n) => n.id !== w.id && !n.who && idleHands(g, n) && crowdLines[n.mood]?.witness)
  if (n) chat(g, n, crowdLines[n.mood].witness, p)
}
