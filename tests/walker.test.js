// A seeded walker bumps into things all over campus: walls, benches, planters, palms, lamps, boulders,
// tree trunks, parked cars, posts, stairs, bridges and doorways. Nobody who keeps pushing may get caught on a corner or a post, end up
// trapped, inside something, through the ground or thrown up in the air. On foot and on a scooter.
import test from 'node:test'
import assert from 'node:assert/strict'
import { geo } from '../client/geo/tempe.js'
import { move, sites } from '../client/core/world.js'
import { scooterClear } from '../client/core/scooter.js'
import { benches, bikeStands, blocked, carBoxes, elevation, palmCourt, posts, trunks, walkLamps } from '../client/geo/navigation.js'
import { solidRocks } from '../client/geo/boulders.js'
import { sites as built } from '../client/geo/levels.js'
import { main, north, palm, south } from '../client/geo/bridge-decks.js'
import { rng, TICK } from '../client/core/config.js'

const dt = 1 / TICK, r = rng(1911), pick = (list) => list[Math.floor(r() * list.length)]
const kinds = {
  walls: geo.buildings.flatMap((b) => b[1][0]),
  benches: benches.map((b) => [b.x, b.y]),
  planters: built.flatMap((s) => s.rows.filter((row) => ['bed', 'block'].includes(row[4])).map((row) => [row[0], row[1]])),
  palms: [...palmCourt.map((t) => [t.x, t.y]), ...walkLamps, ...bikeStands.map((b) => [b.x, b.y])],
  boulders: solidRocks.map((b) => [b[1], b[2]]),
  stairs: built.flatMap((s) => s.rows.filter((row) => ['steps', 'ramp'].includes(row[4])).map((row) => [(row[0] + row[2]) / 2, (row[1] + row[3]) / 2])),
  bridges: [palm, main, north, south].flatMap((p) => p.points),
  doorways: Object.values(sites).map((s) => [s.x, s.y]),
  trunks: trunks.map((t) => [t.x, t.y]),
  cars: carBoxes.map((c) => [c.x, c.y]),
  posts: posts.map((c) => [c.x, c.y]),
}

const walker = (at, extra) => ({ x: at.x, y: at.y, vx: 0, vy: 0, energy: 100, hunger: 80, zone: '', vehicle: 0, input: {}, ...extra })
const scooter = (at, heading) => walker(at, { vehicle: 1, speed: 5.65, summonRide: 's', scooterHeading: heading })
const toward = (a, run) => ({ x: Math.sin(a), y: Math.cos(a), run })
const along = (p, from, a) => (p.x - from.x) * Math.sin(a) + (p.y - from.y) * Math.cos(a)

// Pushes one way. Reports what went wrong on the way, or nothing.
function push(p, way, seconds, run) {
  for (let i = 0; i < seconds * TICK; i++) {
    const x = p.x, y = p.y, h = elevation(x, y)
    move(p, toward(way, run), dt)
    if (blocked(p)) return 'inside'
    const moved = Math.hypot(p.x - x, p.y - y), climb = elevation(p.x, p.y) - h
    if (!Number.isFinite(climb)) return 'no ground'
    // Half a metre of step, on top of the steepest slope of the butte.
    if (Math.abs(climb) > 0.3 + moved * 1.6) return climb > 0 ? 'popped up' : 'dropped'
  }
}
// Held somewhere that no direction gets out of.
const trapped = (p, fresh) => Array.from({ length: 8 }, (_, i) => {
  const q = fresh(p)
  for (let k = 0; k < TICK * 3; k++) move(q, toward((i * Math.PI) / 4, false), dt)
  return Math.hypot(q.x - p.x, q.y - p.y)
}).every((d) => d < 0.6)
// Stopped by something that a hand's width to one side gets straight past: a post or the tip of a corner.
function snagged(p, way, fresh) {
  const before = fresh(p)
  for (let k = 0; k < TICK; k++) move(before, toward(way, false), dt)
  // Sliding off sideways is fine. Standing still is what counts.
  if (Math.hypot(before.x - p.x, before.y - p.y) > 0.25) return false
  // Pushing into an inside corner, with wall both ahead and alongside, is meant to stop you.
  if (blocked({ x: p.x + Math.sign(Math.sin(way)) * 0.06, y: p.y }) && blocked({ x: p.x, y: p.y + Math.sign(Math.cos(way)) * 0.06 })) return false
  return [-0.1, 0.1].some((off) => {
    const q = fresh(p)
    q.x += Math.cos(way) * off
    q.y -= Math.sin(way) * off
    if (blocked(q)) return false
    for (let k = 0; k < TICK * 2; k++) move(q, toward(way, false), dt)
    // Straight past, that is. Turning away along the wall of an inside corner does not count.
    return along(q, p, way) > 1.5 && Math.abs(along(q, p, way + Math.PI / 2) - off) < 0.35
  })
}

function campaign(riding) {
  const found = [], seen = {}
  for (const [kind, spots] of Object.entries(kinds)) {
    let routes = 0
    for (let tries = 0; routes < 150 && tries < 1500; tries++) {
      const [x, y] = pick(spots), a = r() * Math.PI * 2, back = 1.5 + r() * 3
      const from = { x: x - Math.sin(a) * back, y: y - Math.cos(a) * back }
      if (blocked(from) || (riding && !scooterClear(from.x, from.y, a))) continue
      routes++
      const p = riding ? scooter(from, a) : walker(from), run = r() < 0.4
      const fresh = (q) => (riding ? scooter(q, q.scooterHeading) : walker(q))
      const where = () => kind + ' at ' + p.x.toFixed(2) + ', ' + p.y.toFixed(2) + ' from ' + from.x.toFixed(2) + ', ' + from.y.toFixed(2) + ' heading ' + a.toFixed(2)
      let wrong = push(p, a, 2.5, run)
      if (!wrong && !riding && snagged(p, a, fresh)) wrong = 'snagged'
      // Then wriggle about against whatever is there.
      for (let turn = 0; !wrong && turn < 3; turn++) wrong = push(p, a + (r() - 0.5) * 3, 0.8, run)
      if (!wrong && trapped(p, fresh)) wrong = 'trapped'
      if (wrong) found.push(wrong + ': ' + where())
    }
    seen[kind] = routes
  }
  return { found, seen }
}

for (const riding of [false, true])
  test((riding ? 'a scooter' : 'a walker') + ' never sticks, sinks or ends up inside anything', (t) => {
    const { found, seen } = campaign(riding)
    t.diagnostic(JSON.stringify(seen))
    assert.deepEqual(found, [])
  })

test('a walker who meets a thick trunk almost dead centre gets round it', () => {
  // The approach that used to stop for good: a hand's width off the middle of a trunk, 0.32 thick.
  const a = 0.08784539991350955, back = 1.5282091805711389
  const from = { x: 1105.5 - Math.sin(a) * back, y: 1786.5 - Math.cos(a) * back }
  assert.ok(blocked({ x: 1105.5, y: 1786.5 }), 'the tree is still there')
  const p = walker(from)
  assert.equal(push(p, a, 2.5, false), undefined)
  assert.ok(along(p, from, a) > 2.5, 'went ' + along(p, from, a).toFixed(2))
})
