// Stands a player at a place for a few minutes and reports what the students around them did
// wrong: appearing or vanishing in view, jumping, standing stuck, ending up in walls or on the
// track, friends coming apart and lines heard twice.
//   node tools/watch-places.js [seconds] [place] [hour]
import { Game } from '../client/core/game.js'
import { dist, DAY, TEXT, rng } from '../client/core/config.js'
import { blocked } from '../client/core/world.js'
import { tram, safePoint } from '../client/geo/navigation.js'
import { deckAt } from '../client/geo/bridge-decks.js'
import { spans } from '../client/geo/lake-bridges.js'
import { npcTick, unseenBy } from '../client/core/npcs.js'

const seconds = Number(process.argv[2]) || 240, only = process.argv[3], wanted = Number(process.argv[4])
const middle = (id) => {
  const points = spans.find((s) => s.id === id).points, [x, y] = points[points.length >> 1]
  return { x, y }
}
const places = {
  cady: { x: 739, y: 1142 },
  'palm-bridge': { x: 875.95, y: 945 },
  ...Object.fromEntries(spans.filter((s) => s.road).slice(0, 2).map((s) => ['bridge-' + s.id, middle(s.id)])),
  'rail-mill-3rd': { x: 417, y: 561 },
  'rail-veterans': { x: 679, y: 650 },
  'rail-rural': { x: 1213, y: 1028 },
  'rail-9th': { x: 456, y: 1022 },
  'a-mountain': { x: 697, y: 511 },
}
const hours = wanted >= 0 ? [wanted] : [8, 12.5, 17.5, 22]
const dt = 0.05, IN_SIGHT = 26

function watch(name, place, hour) {
  Math.random = rng(11)
  const g = new Game(() => {}), p = g.add('a', {})
  Object.assign(p, blocked(place) ? safePoint(place.x, place.y) : place)
  g.time = (((hour - 7.2 + 24) % 24) * DAY) / 24
  g.npc.nextShow = Infinity
  const last = new Map(), still = new Map(), said = new Map(), found = {}
  const note = (kind, n, detail) => (found[kind] ||= []).push(`${n.id} ${n.kind} ${n.activity?.why || n.trip?.why || ''} ${detail}`.trim())
  let most = 0, sum = 0, first = 0, arrivals = 0
  for (let tick = 0; tick < seconds / dt; tick++) {
    g.time += dt
    g.hour = (7.2 + (g.time * 24) / DAY) % 24
    npcTick(g, dt)
    const car = tram(g.time), ahead = tram(g.time + 0.5)
    let count = 0
    for (const n of g.npcs) {
      const was = last.get(n.id), here = !n.zone
      const seen = here && !unseenBy(p, n), close = here && dist(p, n) < IN_SIGHT
      if (tick * dt > 1) {
        if (seen && !was?.here) note('appeared in view', n, `${dist(p, n).toFixed(0)} away at ${(tick * dt).toFixed(0)}s`)
        if (!here && was?.seen) note('vanished in view', n, `${dist(p, was).toFixed(0)} away`)
        // Further off they are only moved a few times a second, so a longer step there is no jump.
        if (close && was?.here && dist(n, was) > 0.6) note('jumped', n, `${dist(n, was).toFixed(1)} at ${(tick * dt).toFixed(0)}s`)
        if (close && was && !was.close) arrivals++
      }
      last.set(n.id, { here, seen, close, x: n.x, y: n.y })
      if (!here || dist(p, n) > IN_SIGHT) { still.delete(n.id); continue }
      count++
      if (blocked(n) && !n.seated && n.seated !== 0 && !deckAt(n.x, n.y)) note('inside a wall', n, `${n.x.toFixed(1)},${n.y.toFixed(1)}`)
      // The train is moving and they are right in front of it.
      if (dist(car, ahead) > 1 && dist(n, ahead) < 0.9 && !(n.yielding?.end > g.time)) note('in front of the train', n, '')
      const idle = !n.activity && !n.script && !n.who && !n.tour && n.seated == null && !n.conversation && !(n.until > g.time) && !(n.actEnd > g.time) && Math.hypot(n.vx, n.vy) < 0.05 && !n.group
      const since = idle ? still.get(n.id) ?? g.time : undefined
      if (since === undefined) still.delete(n.id)
      else {
        still.set(n.id, since)
        if (g.time - since > 12) { note('stuck', n, `at ${n.x.toFixed(1)},${n.y.toFixed(1)} after ${(tick * dt).toFixed(0)}s`); still.set(n.id, Infinity) }
      }
      if (n.group?.members[0] === n) {
        const apart = Math.max(...n.group.members.map((q) => dist(n, q)))
        if (apart > 7) note('friends apart', n, apart.toFixed(0))
      }
      if (n.line && n.lineAt !== said.get(n.id) && dist(p, n) < TEXT) {
        said.set(n.id, n.lineAt)
        const times = said.get(n.line) || 0
        if (times) note('line heard again', n, JSON.stringify(n.line))
        said.set(n.line, times + 1)
      }
    }
    most = Math.max(most, count)
    sum += count
    if (Math.abs(tick * dt - 1) < dt / 2) first = count
  }
  // One line for each fault and student, not one for each tick it lasted.
  const faults = Object.entries(found).map(([kind, list]) => {
    const each = [...new Map(list.map((s) => [s.split(' ')[0] + kind, s])).values()]
    return `    ${kind}: ${each.length}  e.g. ${each.slice(0, 3).join(' | ')}`
  })
  console.log(`${name} ${hour}h: ${first} in sight at first, ${(sum / (seconds / dt)).toFixed(1)} on average, ${most} at most, ${arrivals} arrivals`)
  for (const line of faults) console.log(line)
}

for (const [name, place] of Object.entries(places))
  if (!only || only === 'all' || name.startsWith(only)) for (const hour of hours) watch(name, place, hour)
