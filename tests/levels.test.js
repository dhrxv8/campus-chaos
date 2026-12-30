// Built ground: the terraces, ramps, steps and sunken court of Hayden Library, the walkways of Orange Mall, the terraces of Discovery Hall, Social Sciences, Human Evolution and the Education Lecture Hall.
import test from 'node:test'
import assert from 'node:assert/strict'
import { SPAWN, SPEED, TICK } from '../client/core/config.js'
import { sky, outdoorRooms, stops, stauffer } from '../client/geo/facility-plans.js'
import { courts } from '../client/geo/east-courts.js'
import { move, places, shaded } from '../client/core/world.js'
import { blocked, built, elevation } from '../client/geo/navigation.js'
import { geo } from '../client/geo/tempe.js'
import { mall } from '../client/geo/additions.js'
import { sites, rowAt } from '../client/geo/levels.js'
import { coverAt } from '../client/geo/cartography.js'

const metres = (x, z) => elevation(x, z) * geo.unit
// Walk from point to point the way a player does. Returns the lowest and highest ground crossed, or where it stopped.
function walk(points, seconds = 60) {
  const p = { ...SPAWN, x: points[0][0], y: points[0][1], vehicle: 0, speed: SPEED[0], vx: 0, vy: 0, energy: 100 }, seen = [metres(p.x, p.y)]
  assert.ok(!blocked(p), 'start is free: ' + points[0])
  for (const [x, z] of points.slice(1)) {
    let left = seconds * TICK
    while (Math.hypot(x - p.x, z - p.y) > 0.25 && left--) { move(p, { x: x - p.x, y: z - p.y }, 1 / TICK); seen.push(metres(p.x, p.y)) }
    if (left < 0) return { stopped: [+p.x.toFixed(2), +p.y.toFixed(2)], before: [x, z] }
  }
  const steps = seen.slice(1).map((h, i) => Math.abs(h - seen[i]))
  return { low: Math.min(...seen), high: Math.max(...seen), step: Math.max(...steps), end: seen.at(-1) }
}

test('the library ground stands at its surveyed heights', () => {
  for (const [name, x, z, h, off = 0.06] of [
    ['south terrace', 768, 1182.6, 1.92], ['west terrace', 744.8, 1160, 1.92], ['sunken court', 765, 1117, -1.93], ['west stair landing', 748.7, 1112.4, -0.41], ['east stair landing', 787, 1111, 0.35],
    ['walk below the main steps', 768, 1187.4, 0.98, 0.15], ['mall under the solar roof', 777, 1191, 1.05, 0.2],
  ]) assert.ok(Math.abs(metres(x, z) - h) <= off, `${name}: ${metres(x, z).toFixed(2)} m, surveyed ${h}`)
})
test('people walk up the main steps and the ramps to the library doors', () => {
  for (const [name, path, from, to] of [
    ['main steps', [[768.4, 1187.6], [768.4, 1182.8]], 0.95, 1.92], ['long south ramp', [[791, 1187], [790.6, 1184.75], [774, 1184.75], [772, 1182.8]], 1, 1.92],
    ['west entrance steps', [[741.6, 1149.3], [745.2, 1149.3]], 1.4, 1.92], ['west ramp', [[741.6, 1145.5], [747.3, 1145.5]], 1.4, 1.92], ['south-west corner', [[742.4, 1187], [745.4, 1184]], 0.85, 1.92],
  ]) {
    const w = walk(path); assert.ok(!w.stopped, `${name}: stopped at ${w.stopped} before ${w.before}`)
    assert.ok(Math.abs(w.end - to) < 0.08 && w.low < from + 0.25, `${name}: ${JSON.stringify(w)}`); assert.ok(w.step < 0.2, `${name}: jump of ${w.step} m`)
  }
})
test('both stairs lead into the sunken court and nobody falls in over its edge', () => {
  for (const path of [[[748.7, 1108.6], [748.7, 1116], [765, 1117]], [[792, 1111], [787, 1111], [787, 1116], [765, 1117]]]) {
    const w = walk(path); assert.ok(!w.stopped, `stopped at ${w.stopped} before ${w.before}`); assert.ok(w.end < -1.85 && w.step < 0.3, JSON.stringify(w))
  }
  // Pushing straight at the edge from the walk in the north and from the terrace side.
  for (const [from, to] of [[[768, 1109], [768, 1117]], [[760, 1108.8], [760, 1118]], [[787, 1137.5], [787, 1125]]]) {
    const w = walk([from, to], 8); assert.ok(w.stopped, 'fell in from ' + from); assert.ok(metres(...w.stopped) > 0.9, 'stopped too low: ' + w.stopped)
  }
})
test('every drop of the built ground that is too high to step down has a solid behind it', () => {
  for (const s of built) for (const d of s.drops) {
    const fall = Math.max(d.hi[0] - d.lo[0], d.hi[1] - d.lo[1]); if (fall < 0.35 || Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]) < 0.4) continue
    const [x, z] = [(d.a[0] + d.b[0]) / 2, (d.a[1] + d.b[1]) / 2], hit = [-0.25, -0.12, 0, 0.12, 0.25].some((q) => blocked(d.n === 'x' ? { x: x + q, y: z } : { x, y: z + q }))
    assert.ok(hit, `${s.name}: open drop of ${(fall * geo.unit).toFixed(2)} m at ${x.toFixed(2)}, ${z.toFixed(2)}`)
  }
})
test('Orange Mall is open between its piers, tables and seats', () => {
  for (const [x, z] of [...mall.piers, ...mall.posts, ...mall.lamps, ...mall.tables, ...mall.umbrellas]) assert.ok(blocked({ x, y: z }), 'no solid at ' + [x, z])
  for (const path of [
    [[799.5, 1190.8], [768.8, 1191.4], [766.9, 1195.6], [751, 1195.6], [747.8, 1190.9], [733.5, 1190.7]], // through the middle, round the seat and the island
    [[799, 1186.55], [791.5, 1186.55], [786.5, 1187.6], [783.6, 1186.9], [743, 1186.7]], // along the library wall, round its lamp
    [[738.4, 1206.2], [738.4, 1219]], // under the second roof
  ]) { const w = walk(path, 90); assert.ok(!w.stopped, `stopped at ${w.stopped} before ${w.before}`); assert.ok(w.step < 0.12) }
})
test('people walk up the steps to the round entrance of Discovery Hall, between its low walls', () => {
  const w = walk([[713.1, 1311.8], [713.1, 1315.2], [707.5, 1316.6]]); assert.ok(!w.stopped, `stopped at ${w.stopped} before ${w.before}`)
  assert.ok(Math.abs(w.end - 1.17) < 0.04 && w.step < 0.25, JSON.stringify(w))
  for (const [from, to] of [[[707.5, 1311.9], [707.5, 1316]], [[718.7, 1311.9], [718.7, 1316]]]) assert.ok(walk([from, to], 6).stopped, 'walked through the terrace wall at ' + from)
})
test('both entrances of Social Sciences are open and short stairs lead up to the brick terrace behind the screens', () => {
  for (const path of [[[752.5, 1085.7], [756.9, 1085.7], [756.6, 1088.4], [756.6, 1090.6], [756.4, 1098], [756.4, 1103.6], [774, 1103.6]], [[794.6, 1085.6], [790.6, 1085.6], [790.4, 1088.4], [790.4, 1090.2]]]) {
    const w = walk(path, 90); assert.ok(!w.stopped, `stopped at ${w.stopped} before ${w.before}`); assert.ok(Math.abs(w.end - 1.7) < 0.06 && w.step < 0.25, JSON.stringify(w))
  }
  for (const [from, to] of [[[774, 1064.6], [774, 1069]], [[753.4, 1074], [756.5, 1074]], [[794, 1098], [790.5, 1098]]]) assert.ok(walk([from, to], 6).stopped, 'walked through the screen from ' + from)
})
test('the court of the School of Human Evolution leads up its stair to the portico and both terraces', () => {
  for (const z of [1036.7, 1045.2]) { const w = walk([[736, 1041], [727, 1040.8], [719, 1040.8], [719, z], [724, z]]); assert.ok(!w.stopped, `stopped at ${w.stopped} before ${w.before}`); assert.ok(Math.abs(w.end - 3.6) < 0.08 && w.step < 0.3, JSON.stringify(w)) }
  for (const [from, to] of [[[728, 1038.8], [720.5, 1038.8]], [[727.5, 1044.4], [721, 1044.4]]]) assert.ok(walk([from, to], 8).stopped, 'walked through a planter from ' + from)
})
test('the terrace of the Education Lecture Hall is reached by its steps, and its porch and low arcade are open', () => {
  for (const path of [[[584, 1207.8], [584, 1212.5], [578, 1213.4], [578, 1217.4]], [[592.3, 1216.6], [583, 1216.6], [580.5, 1216.6], [573, 1216.4]]]) { const w = walk(path); assert.ok(!w.stopped, `stopped at ${w.stopped} before ${w.before}`); assert.ok(Math.abs(w.end - 1.07) < 0.06 && w.step < 0.25, JSON.stringify(w)) }
  assert.ok(walk([[576, 1207.5], [576, 1213.5]], 8).stopped, 'climbed the terrace wall')
})
test('the ground cover follows the plan: planting in the beds, concrete on the terrace and the mall', () => {
  assert.equal(coverAt(757, 1185), 2); assert.equal(coverAt(780, 1186), 2); assert.equal(coverAt(768, 1182.6), 8); assert.equal(coverAt(777, 1191), 9); assert.equal(coverAt(793, 1196), 2)
  assert.equal(rowAt(768, 1183)?.[4], 'flat'); assert.equal(rowAt(900, 900), undefined); assert.equal(sites[0].name, 'Hayden Library')
})

test('Art Museum stair pyramid rises to a short landing and descends under the concrete gate', () => {
  for (const [x, h] of [[535, 0.35], [531.5, 2.7], [529, 4.91], [527.5, 4.91], [525, 2.57], [522, 0.35]]) {
    assert.ok(Math.abs(metres(x, 1172.2) - h) < 0.12, 'stair section at x = ' + x)
  }
  for (const z of [1170, 1172.2, 1174.3]) {
    const route = [[536, z], [521.6, z]]
    for (const path of [route, [...route].reverse()]) {
      const w = walk(path)
      assert.ok(!w.stopped && w.high > 4.89 && w.end < 0.5 && w.step < 0.2, JSON.stringify(w))
    }
  }
  for (const z of [1168, 1176]) assert.ok(walk([[528, 1172.2], [528, z]], 6).stopped)
})

test('museum approaches stay open between the pillars and up the side steps', () => {
  for (const [path, h] of [
    [[[487, 1172.2], [508.5, 1172.2]], 0.35],
    [[[531, 1184], [531, 1178.2], [524.8, 1178.2]], 3.1],
    [[[531, 1182.5], [538.32, 1182.5], [538.32, 1178], [544.6, 1178]], 3.94],
    [[[538.3, 1192], [538.3, 1173.22], [536.56, 1173.22], [528, 1172.2]], 4.91],
    [[[533, 1180.5], [523.6, 1180.5]], 0.35],
  ]) {
    const w = walk(path)
    assert.ok(!w.stopped && Math.abs(w.end - h) < 0.12 && w.step < 0.25, JSON.stringify(w))
  }
  for (const [x, y] of [[489.85, 1170.8], [523, 1168], [523, 1176], [527, 1179.75], [537.25, 1180.65]]) assert.ok(blocked({ x, y }), 'missing solid at ' + [x, y])
})

test('players can pass through the brick arches and walk behind the piers at the playhouse', () => {
  const w = walk([[568, 1198], [568, 1193], [573.2, 1193], [573.2, 1198]])
  assert.ok(!w.stopped, JSON.stringify(w))
  for (const [x, y] of [[565.7, 1193.88], [571.15, 1194.38], [575.62, 1194.38], [568, 1190]]) assert.ok(blocked({ x, y }))
})

test('Student Services has two shallow flights and open walks behind its round columns', () => {
  const entrance = walk([[694, 1299.8], [686.55, 1299.8]])
  assert.ok(!entrance.stopped && entrance.low < 0.05 && Math.abs(entrance.end - 0.76) < 0.02 && entrance.step < 0.15, JSON.stringify(entrance))
  const curve = Array.from({ length: 21 }, (_, i) => [674.2 + 13 * Math.cos(i / 10 - 1), 1299.8 + 13 * Math.sin(i / 10 - 1)])
  for (const path of [curve, [[669, 1251], [669, 1256.3], [678.5, 1256.3]], [[669, 1256.3], [662, 1256.3]]]) {
    const w = walk(path)
    assert.ok(!w.stopped, JSON.stringify(w))
  }
  for (const [x, y] of [[685.8, 1299.8], [688, 1303.18], [671, 1254.8], [669, 1258.5], [660, 1255]]) assert.ok(blocked({ x, y }), 'missing solid at ' + [x, y])
})

test('Life Sciences C steps reach both lobbies and the walks continue behind the piers', () => {
  for (const path of [
    [[816.3, 1064], [816.3, 1070.6], [806, 1070.6], [827, 1070.6]],
    [[812, 1097], [812, 1091.6], [806, 1091.7], [827, 1091.7]],
  ]) {
    const w = walk(path)
    assert.ok(!w.stopped && w.low < 1.66 && w.high > 2.09 && w.step < 0.21, JSON.stringify(w))
  }
  for (const [x, y] of [[816.3, 1090.9], [815.21, 1092.65], [817.34, 1069.65], [810, 1067], [816.3, 1095], [822, 1096]]) assert.ok(blocked({ x, y }), 'missing solid at ' + [x, y])
})

test('the Life Sciences bridge leaves the courtyard open under its decks and between the steel supports', () => {
  const w = walk([[804, 1101.4], [812.2, 1101.4], [812.2, 1097], [820, 1097.5]])
  assert.ok(!w.stopped, JSON.stringify(w))
  for (const x of [810.77, 814.1]) assert.ok(blocked({ x, y: 1099 }))
})

test('open campus roofs allow a walk through the centre, with collision only on furniture, screens and piers', () => {
  assert.equal(walk([sky(-5.6, 0), sky(5.6, 0)]).stopped, undefined)
  for (const [x, y] of [sky(0, 3.85), sky(-3.9, 2), [1019, 700.6], [1050.1, 1544.5], [1436, 722.6]])
    assert.ok(blocked({ x, y }), 'expected a wall or pier at ' + [x, y])
  for (const [x, y] of [[1024, 704], [1053, 1547], [1417, 708.2], [1438, 725]])
    assert.ok(!blocked({ x, y }), 'expected open at ' + [x, y])
  for (const { centres } of outdoorRooms) for (const [x, y] of centres) {
    assert.ok(shaded({ x, y }))
    assert.ok(blocked({ x, y: y + 0.52 }), 'desk at ' + [x, y])
    assert.equal(walk([[x - 1.35, y], [x + 1.35, y]]).stopped, undefined, 'aisle at ' + [x, y])
  }
})

test('Whiteman nets, baselines and map destinations agree with the revised building footprints', () => {
  assert.equal(courts.length, 8)
  for (const [x, y] of courts) {
    assert.ok(blocked({ x, y }))
    assert.equal(walk([[x - 2.4, y + 7.43], [x + 2.4, y + 7.43]]).stopped, undefined)
  }
  for (const id of ['183', '184', '185A', 'WTC', 'PBS', 'BRO', 'THERM', 'PSHED', 'FMMEY', 'X62', 'L20']) {
    const p = places.find(s => s.id === id)
    assert.ok(!blocked(p), id)
    assert.ok(Math.hypot(p.x - p.pinX, p.y - p.pinY) < 21, 'distant doorway for ' + id)
  }
})

test('the Brickyard entry descends off Myrtle and the lowered walls keep walkers on the ramp', () => {
  const route = [[558, 848.2], [558, 836], [558, 825]]
  const down = walk(route), up = walk([...route].reverse())
  assert.ok(!down.stopped && !up.stopped)
  assert.ok(down.low < -2.9 && up.high > 0.6 && down.step < 0.12 && up.step < 0.12)
  assert.ok(blocked({ x: 554.7, y: 830 }) && blocked({ x: 560.88, y: 830 }))
})

test('bus shelters keep a waiting space between the bench and the curb', () => {
  for (const { id, a: [x, y], n: [u, v], d } of stops) {
    assert.ok(blocked({ x: x - u * d * .23, y: y - v * d * .23 }), String(id))
    assert.ok(!blocked({ x: x + u * d * .32, y: y + v * d * .32 }), String(id))
  }
})

test('the Stauffer A doors open onto a walk behind the east columns', () => {
  const entry = walk([[645.77, 1087.3], [641.7, 1087.3], [641.7, 1096.9]])
  assert.ok(!entry.stopped, JSON.stringify(entry))
  assert.ok(blocked({ x: 640.99, y: 1087.3 }))
  for (const [x, y] of stauffer.piers) assert.ok(blocked({ x, y }), 'pier at ' + [x, y])
})

test('the campus-side Mill Avenue portal is open as far as the lobby glass', () => {
  const entry = places.find((s) => s.id === 'MASH')
  const w = walk([[562.46, 1105.04], [entry.x, entry.y], [552, 1102], [552, 1108]])
  assert.ok(!w.stopped, JSON.stringify(w))
  for (const [x, y] of [[550.8, 1105], [552, 1100.7], [552, 1109.3]]) assert.ok(blocked({ x, y }))
})

test('University Gateway has its own entry between the west columns', () => {
  const door = places.find((s) => s.id === 'UGB')
  const w = walk([[464, door.y], [door.x, door.y]])
  assert.ok(!w.stopped, JSON.stringify(w))
  for (const [x, y] of [[470.1, door.y], [468.8, 1094.6], [469.6, 1099.27]]) assert.ok(blocked({ x, y }))
})
