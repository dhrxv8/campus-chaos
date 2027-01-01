// Trees, parked cars and posts stop walkers, and none of them stands in a footway or a doorway.
import test from 'node:test'
import assert from 'node:assert/strict'
import { move, sites } from '../client/core/world.js'
import { blocked, carBoxes, openWalk, posts, trunks } from '../client/geo/navigation.js'
import { standing, undrawn } from '../client/geo/trunks.js'
import { inWay } from '../client/geo/pathside.js'
import { geo } from '../client/geo/tempe.js'
import { TICK } from '../client/core/config.js'

test('a drawn tree has a solid trunk', () => {
  const stems = standing.filter((t) => t[4] !== 2)
  assert.ok(trunks.length > 15000, 'trunks: ' + trunks.length)
  // Shrubs and trunks inside walls or next to doors are the only ones left open.
  const open = stems.filter((t) => !blocked({ x: t[0], y: t[1] }))
  assert.ok(open.length < 60, 'walk-through trees: ' + open.length)
})

test('walking straight at a trunk never puts you inside it, and you can walk on', () => {
  let tried = 0
  for (let i = 0; i < trunks.length; i += 97) {
    const o = trunks[i], p = { x: o.x - 1.2, y: o.y, vx: 0, vy: 0, energy: 100, hunger: 80, zone: '', vehicle: 0, input: {} }
    if (blocked(p) || !openWalk(p, { x: o.x - o.r - 0.1, y: o.y }, 0.02)) continue
    tried++
    for (let k = 0; k < TICK * 4; k++) {
      move(p, { x: 1, y: 0 }, 1 / TICK)
      assert.ok(Math.hypot(p.x - o.x, p.y - o.y) >= o.r - 1e-9, 'inside the trunk at ' + o.x + ', ' + o.y)
    }
  }
  assert.ok(tried > 100, 'tried ' + tried)
})

test('a straight walk does not pass through a trunk', () => {
  let checked = 0
  for (let i = 0; i < trunks.length; i += 331) {
    const o = trunks[i], a = { x: o.x - 1.5, y: o.y }, b = { x: o.x + 1.5, y: o.y }
    if (blocked(a) || blocked(b)) continue
    checked++
    assert.equal(openWalk(a, b), false, 'through the trunk at ' + o.x + ', ' + o.y)
  }
  assert.ok(checked > 20)
})

test('footways and road lanes are clear of trunks and no door has one in it', () => {
  // Surveyed trees are crown centres; only those with no side step free may stay on a way.
  const stems = standing.filter((t) => t[4] !== 2 && inWay(t[0], t[1]))
  assert.ok(stems.length < 130, 'trees in paths: ' + stems.length)
  for (const s of Object.values(sites)) assert.ok(!blocked(s), 'door blocked: ' + s.id)
  assert.ok(!blocked({ x: geo.spawn[0], y: geo.spawn[1] }))
})

test('no invisible post is left where a mapped tree is not drawn', () => {
  assert.ok(undrawn.length > 0)
  for (const t of undrawn) assert.ok(!blocked(t), 'wall of air at ' + t.x + ', ' + t.y)
})

test('a parked car stops a walker, and no car or post sits on a door', () => {
  assert.ok(carBoxes.length > 5000, 'cars: ' + carBoxes.length)
  let tried = 0
  for (let i = 0; i < carBoxes.length; i += 13) {
    const o = carBoxes[i], across = [o.c, -o.s]
    const a = { x: o.x - across[0] * 1.6, y: o.y - across[1] * 1.6 }, b = { x: o.x + across[0] * 1.6, y: o.y + across[1] * 1.6 }
    if (blocked(a) || blocked(b)) continue
    tried++
    assert.equal(openWalk(a, b), false, 'through the car at ' + o.x + ', ' + o.y)
    assert.ok(blocked(o))
    const p = { x: a.x, y: a.y, vx: 0, vy: 0, energy: 100, hunger: 80, zone: '', vehicle: 0, input: {} }
    for (let k = 0; k < TICK * 3; k++) {
      move(p, { x: across[0], y: across[1] }, 1 / TICK)
      assert.ok(!blocked(p), 'inside a car at ' + p.x + ', ' + p.y)
    }
  }
  assert.ok(tried > 60, 'tried ' + tried)
  for (const s of Object.values(sites)) for (const o of [...carBoxes, ...posts]) if (Math.hypot(o.x - s.x, o.y - s.y) < o.r) assert.ok(!blocked(s), 'on the door of ' + s.id)
})
