// The camera goes everywhere a player can, and is never inside anything. Also: it behaves the
// same at any frame rate, and stops short of people and parked trucks.
import test from 'node:test'
import assert from 'node:assert/strict'
import { createBoom, floor, hit, roomFor, solid } from '../client/three/boom.js'
import { glide } from '../client/three/view.js'
import { blocked, roofAt, trees } from '../client/geo/navigation.js'
import '../client/geo/boulders.js'
import { geo } from '../client/geo/tempe.js'
import { unit } from '../client/three/geometry.js'
import { sites } from '../client/core/world.js'
import { plans, planOf, reach } from '../client/core/rooms.js'
import { palm, main } from '../client/geo/bridge-decks.js'
import { canopy } from '../client/geo/planting.js'
import { deckHeight } from '../client/three/places/bridges.js'
import { rng } from '../client/core/config.js'

const r = rng(77), dt = 1 / 60
const open = (x, y) => !blocked({ x, y })
// Open spots of one kind, looked for near seeds all over the map.
function find(n, seeds, wants, spread = 2, tries = 200) {
  const out = []
  for (let i = 0; out.length < n && i < n * tries; i++) {
    const [x, y] = seeds[(r() * seeds.length) | 0], at = { x: x + (r() - 0.5) * spread, y: y + (r() - 0.5) * spread }
    if (open(at.x, at.y) && wants(at)) out.push(at)
  }
  return out
}
const walls = geo.buildings.flatMap((b) => b[1][0])
const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]]
const near = (p, d) => dirs.filter(([a, b]) => !open(p.x + a * d, p.y + b * d))
const spots = {
  'against walls': find(160, walls, (p) => near(p, 0.4).length > 0),
  alleys: find(80, walls, (p) => (!open(p.x - 1.2, p.y) && !open(p.x + 1.2, p.y)) || (!open(p.x, p.y - 1.2) && !open(p.x, p.y + 1.2)), 5),
  // Rare: about one try in 400 lands under a roof, so this search is given longer. It stops at 32, as many as
  // the old search usually found: more of them would change the mix that the crowding limit below was set on.
  'arcades and porches': find(32, walls, (p) => roofAt(p.x, p.y) > 2, 4, 1000),
  doorways: find(80, Object.values(sites).map((s) => [s.x, s.y]), () => true, 1),
  'under and on bridges': find(60, [...palm.points, ...main.points, [875.95, 942], [1165.6, 944]], () => true, 8),
  'by trees': find(60, trees.map((t) => [t.x, t.y]), () => true, 2),
  anywhere: find(120, walls, () => true, 60),
}

function settle(p, yaw, pitch, wanted, room, height = 0, extras = []) {
  const boom = createBoom(), focus = { x: p.x * unit, y: height, z: p.y * unit }
  let arm
  for (let i = 0; i < 4; i++) arm = boom.place({ focus, eye: 1.18, shoulder: 0.347, yaw, pitch, wanted, dt, room, extras })
  return arm
}
const where = (p, yaw, pitch) => p.x.toFixed(2) + ',' + p.y.toFixed(2) + ' yaw ' + yaw.toFixed(2) + ' pitch ' + pitch.toFixed(2)

test('hundreds of places outdoors, every way round: the camera is never in a wall, trunk or the ground', (t) => {
  let shots = 0, total = 0
  const open = { n: 0, short: 0 }
  for (const [kind, list] of Object.entries(spots)) {
    assert.ok(list.length >= 30, kind + ' only ' + list.length)
    for (const p of list) for (let k = 0; k < 4; k++) {
      const yaw = (k * Math.PI) / 2 + r(), pitch = [-0.08, 0.125, 0.5, 1.1][(r() * 4) | 0]
      const feet = deckHeight('cam' + ++shots, p.x, p.y, floor(p.x * unit, p.y * unit) / unit) * unit
      const arm = settle(p, yaw, pitch, 4.4, null, feet)
      // Right against a wall there may be no arm at all. The lens is then at the player's own shoulder.
      if (arm.back > 0.05) assert.ok(!hit(arm.x, arm.y, arm.z, 0.05), kind + ': inside something at ' + where(p, yaw, pitch))
      assert.ok(arm.y > floor(arm.x, arm.z) + 0.15, kind + ': underground at ' + where(p, yaw, pitch))
      total += arm.back
      // With nothing near the player the arm should be long nearly every time.
      if (!near(p, 1.2).length) {
        open.n++
        if (arm.back < 2) open.short++
      }
    }
  }
  t.diagnostic(shots + ' shots, mean arm ' + (total / shots).toFixed(2) + ', ' + open.short + ' of ' + open.n + ' in the open under 2')
  assert.ok(total / shots > 2.8, 'the camera is crowding the player: ' + total / shots)
  assert.ok(open.n > 100 && open.short < open.n * 0.1, open.short + ' of ' + open.n + ' crowded with nothing near')
})
test('indoors it stays in the room, off the furniture and under the ceiling', () => {
  const zones = Object.keys(sites).filter((id) => sites[id].w)
  let shots = 0
  for (const zone of [...zones, 'party:1', 'study:1']) {
    const s = sites[zone] || (zone.startsWith('study') ? sites.hayden : sites.loft), [w, d] = reach(zone)
    assert.ok(plans[planOf(zone)])
    for (let i = 0; i < 20; i++) {
      const p = { x: s.x + (r() - 0.5) * w * 2, y: s.y + (r() - 0.5) * d * 2, zone }, room = roomFor(p)
      const yaw = r() * 6.3, arm = settle(p, yaw, 0.2 + r() * 0.8, 3.4, room)
      if (arm.back > 0.05) assert.ok(!solid(arm.x, arm.y, arm.z, 0.05, room), zone + ' at ' + where(p, yaw, 0))
      assert.ok(Math.abs(arm.x / unit - s.x) <= w + 1.2 && Math.abs(arm.z / unit - s.y) <= d + 1.2 && arm.y < 4.6, zone)
      shots++
    }
  }
  assert.ok(shots > 200)
})
test('walking past things, the arm pulls in at once and eases back out without jitter', () => {
  let worst = 0
  for (const start of spots['against walls'].slice(0, 25)) {
    const boom = createBoom(), yaw = r() * 6.3
    let x = start.x, last = null
    for (let i = 0; i < 180; i++) {
      if (open(x + 0.03, start.y)) x += 0.03
      const arm = boom.place({ focus: { x: x * unit, y: floor(x * unit, start.y * unit), z: start.y * unit }, eye: 1.18, shoulder: 0.347, yaw, pitch: 0.125, wanted: 4.4, dt })
      if (arm.back > 0.05) assert.ok(!hit(arm.x, arm.y, arm.z, 0.04), 'inside while walking at ' + where({ x, y: start.y }, yaw, 0))
      if (last != null) worst = Math.max(worst, arm.back - last)
      last = arm.back
    }
  }
  assert.ok(worst < 0.4, 'snapped out by ' + worst + ' in one frame')
})
test('the camera is never inside one of the big bushes, with the player standing clear of it', () => {
  const big = canopy.filter((c) => c[4] === 2 && c[3] >= 1.2)
  let shots = 0, total = 0
  for (const [bx, by, h, br] of big.filter((_, i) => i % 3 === 0)) {
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + r(), p = { x: bx + Math.sin(a) * (br + 0.9), y: by + Math.cos(a) * (br + 0.9) }
      if (!open(p.x, p.y)) continue
      // The camera looks at the player from the far side of the bush.
      const arm = settle(p, Math.atan2(bx - p.x, by - p.y), 0.125, 4.4, null, floor(p.x * unit, p.y * unit))
      const out = Math.hypot(arm.x / unit - bx, arm.z / unit - by) / (br * 0.85)
      const top = h * unit * 0.72 * (1 - 0.4 * out * out)
      assert.ok(arm.back <= 0.05 || out >= 1 || arm.y - floor(arm.x, arm.z) >= top, 'in the leaves at ' + where(p, a, 0))
      shots++
      total += arm.back
    }
  }
  assert.ok(shots > 100 && total / shots > 1.2, shots + ' shots, mean arm ' + total / shots)
})
test('the camera is not inside the mulberry by the front steps of Old Main', () => {
  // Walking east along the top of the steps, where the whole screen used to be leaves.
  const p = { x: 802.1, y: 1027.4 }, boom = createBoom()
  let arm
  for (let i = 0; i < 60; i++) arm = boom.place({ focus: { x: p.x * unit, y: floor(p.x * unit, p.y * unit), z: p.y * unit }, eye: 1.18, shoulder: 0.347, yaw: -Math.PI / 2, pitch: 0.125, wanted: 4.4, dt })
  const out = Math.hypot(arm.x / unit - 799.35, arm.z / unit - 1028.4)
  assert.ok(out > 1.3 || arm.y - floor(arm.x, arm.z) > 3.65, 'in the leaves, ' + out.toFixed(2) + ' from the trunk and ' + (arm.y - floor(arm.x, arm.z)).toFixed(2) + ' up')
})
test('coming past a corner, the arm comes in by degrees and not in one picture', () => {
  // Three walks on which the arm used to snap in by two and a half metres or more.
  for (const [x0, y0, heading, yaw] of [[1068.5, 1588.9, 2.356, 3.928], [1082.5, 1357.2, 0.785, 5.497], [671.2, 954.6, 3.142, 4.713]]) {
    const boom = createBoom()
    let x = x0, y = y0, last = null, worst = 0, longest = 0
    for (let i = 0; i < 120; i++) {
      x += Math.sin(heading) * 1.9 * dt
      y += Math.cos(heading) * 1.9 * dt
      assert.ok(open(x, y), 'the walk is blocked at ' + where({ x, y }, yaw, 0))
      const arm = boom.place({ focus: { x: x * unit, y: floor(x * unit, y * unit), z: y * unit }, eye: 1.18, shoulder: 0.347, yaw, pitch: 0.125, wanted: 4.37, dt })
      if (arm.back > 0.05) assert.ok(!hit(arm.x, arm.y, arm.z, 0.04), 'inside at ' + where({ x, y }, yaw, 0))
      if (last != null) worst = Math.max(worst, last - arm.back)
      longest = Math.max(longest, arm.back)
      last = arm.back
    }
    assert.ok(longest > 3.5 && worst < 0.6, 'came in by ' + worst.toFixed(2) + ' in one frame near ' + x0 + ',' + y0)
  }
})
test('with your back to a wall the lens comes up over your head, not into your back', () => {
  // The flat east side of a building, with the player looking out from it and the camera on the wall side.
  for (const d of [0.22, 0.6, 1.1]) {
    const p = { x: 774.54 + d, y: 998.68 - 0.008 * d }, y = floor(p.x * unit, p.y * unit), boom = createBoom()
    let arm
    for (let i = 0; i < 90; i++) arm = boom.place({ focus: { x: p.x * unit, y, z: p.y * unit }, eye: 1.18, shoulder: 0.347, yaw: -Math.PI / 2, pitch: 0.125, wanted: 4.4, dt })
    assert.ok(arm.back < 1.9 && arm.y - y > 1.95 && arm.y - y < 2.3, d + ' from the wall: arm ' + arm.back.toFixed(2) + ', lens ' + (arm.y - y).toFixed(2) + ' up')
    assert.ok(!solid(arm.x, arm.y, arm.z, 0.05), 'in the wall ' + d + ' from it')
  }
})
test('walking past somebody does not snap the camera, and it still settles short of one who stays', () => {
  // An open lawn with nothing else for the arm to mind.
  const at = { x: 802.2, y: 985 }, y = floor(at.x * unit, at.y * unit)
  const someone = { x: (at.x + 0.19) * unit, y, z: (at.y - 2) * unit, r: 0.36, h: 1.9, soft: true }
  const boom = createBoom()
  let last = null, worst = 0, nearest = 9
  for (let i = 0; i < 300; i++) {
    const arm = boom.place({ focus: { x: at.x * unit, y, z: (at.y + 3 - i * dt * 1.9) * unit }, eye: 1.18, shoulder: 0.347, yaw: 0, pitch: 0.125, wanted: 4.4, dt, extras: [someone] })
    if (last != null) worst = Math.max(worst, Math.abs(last - arm.back))
    last = arm.back
    nearest = Math.min(nearest, arm.back)
  }
  assert.ok(worst < 0.25, 'moved ' + worst.toFixed(2) + ' m in one frame')
  assert.ok(nearest < 4.2, 'never gave way at all')
  // Standing, with somebody standing where the camera would be.
  let arm
  const still = createBoom(), me = { x: at.x * unit, y, z: at.y * unit }
  const here = () => (arm = still.place({ focus: me, eye: 1.18, shoulder: 0.347, yaw: 0, pitch: 0.125, wanted: 4.4, dt, extras: [guest] }))
  let guest = { x: 0, y: 0, z: 0, r: 0.36, h: 1.9, soft: true }
  for (let i = 0; i < 30; i++) here()
  guest = { x: arm.x, y, z: arm.z, r: 0.36, h: 1.9, soft: true }
  for (let i = 0; i < 90; i++) here()
  assert.ok(Math.hypot(arm.x - guest.x, arm.z - guest.z) > 0.36, 'still inside them')
})
test('in a narrow way the offset to the shoulder does not put the lens in your back', () => {
  // A way a pace wide, where the line from the right shoulder runs into its side and the middle does not.
  const at = { x: 1494.44 * unit, z: 1692.44 * unit }, boom = createBoom()
  let arm
  for (let i = 0; i < 90; i++) arm = boom.place({ focus: { x: at.x, y: floor(at.x, at.z), z: at.z }, eye: 1.18, shoulder: 0.347, yaw: Math.PI, pitch: 0.125, wanted: 4.4, dt })
  assert.ok(arm.back > 3, 'only ' + arm.back.toFixed(2) + ' m back')
})
test('it stops short of a person or a truck standing where it would go', () => {
  const p = { x: 802.2, y: 985 }, y = floor(p.x * unit, p.y * unit), free = settle(p, 0, 0.125, 4.4, null, y)
  assert.equal(free.back, 4.4)
  for (const o of [{ r: 0.36, h: 1.9 }, { r: 1.35, h: 1.9 }]) {
    const at = { x: free.x, y, z: free.z, ...o }, arm = settle(p, 0, 0.125, 4.4, null, y, [at])
    assert.ok(arm.back < 4.4 && Math.hypot(arm.x - at.x, arm.z - at.z) > o.r, 'inside, at ' + arm.back)
  }
})
test('the follow and the arm do the same at 30, 60, 144 frames a second and with uneven frames', () => {
  const uneven = rng(5), rates = [() => 1 / 30, () => 1 / 60, () => 1 / 144, () => 0.005 + uneven() * 0.05]
  const runs = rates.map((next) => {
    const boom = createBoom(), path = (t) => 802.2 * unit + Math.min(t, 2) * 6.5
    let t = 0, x = path(0), arm
    while (t < 2.4 - 1e-9) {
      const step = Math.min(next(), 2.4 - t), goal = path(t)
      t += step
      x = glide(x, goal, path(t), 28, step)
      arm = boom.place({ focus: { x, y: floor(x, 985 * unit), z: 985 * unit }, eye: 1.18, shoulder: 0.347, yaw: 0.4, pitch: 0.125, wanted: 4.4, dt: step })
    }
    return [x, arm.x, arm.y, arm.z]
  })
  for (const run of runs) run.forEach((v, i) => assert.ok(Math.abs(v - runs[1][i]) < 0.02, 'differs by ' + Math.abs(v - runs[1][i])))
})
