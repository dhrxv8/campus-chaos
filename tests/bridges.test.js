import test from 'node:test'
import assert from 'node:assert/strict'
import { deckHeight, deckAt, cameraReach, tracked } from '../client/three/places/bridges.js'
import { blocked, elevation } from '../client/geo/navigation.js'
import { spans } from '../client/geo/lake-bridges.js'
import { drawDistrict } from '../client/geo/cartography.js'
import * as T from 'three'
import { build } from '../client/three/places/lake-bridges.js'

// Walk a character through points the way the renderer sees it: a new object for every snapshot.
let serial = 0
function walk(points, extra = {}, id = 'walker' + serial++) {
  const heights = []
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]],
      n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.15)
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n,
        z = a[1] + ((b[1] - a[1]) * k) / n
      assert.ok(!blocked({ x, y: z }), `blocked at ${x.toFixed(1)}, ${z.toFixed(1)}`)
      const q = { id, vx: b[0] - a[0], vy: b[1] - a[1], ...extra },
        base = elevation(x, z),
        y = deckHeight(q, x, z, base)
      assert.equal(deckHeight({ ...q }, x, z, base), y, 'asking twice changes nothing')
      heights.push({ x, z, base, y, rise: y - base })
    }
  }
  return heights
}
const smooth = (path, limit = 0.12) => {
  for (let i = 1; i < path.length; i++) assert.ok(Math.abs(path[i].y - path[i - 1].y) < limit, `jump at ${path[i].x}, ${path[i].z}`)
}
const most = (path) => Math.max(...path.map((p) => p.rise))
const north = [875.9, 914],
  south = [875.9, 974]

test('Palm Walk Bridge: over from the north and from the south', () => {
  for (const route of [[north, south], [south, north]]) {
    const path = walk(route)
    smooth(path)
    assert.ok(most(path) > 3.8 && most(path) < 4.2, 'crown height from lidar')
    assert.equal(path[0].rise, 0)
    assert.equal(path.at(-1).rise, 0)
    // Turning round on the crown keeps the deck.
    assert.ok(walk([route[0], [875.9, 944], [876.6, 943], route[0]]).filter((p) => Math.abs(p.z - 943.5) < 0.6).every((p) => p.rise > 3.8))
  }
})
test('University Drive traffic and sidewalks pass under both bridges', () => {
  for (const [a, b, z] of [[888, 864, 941], [888, 864, 948], [890, 862, 935], [890, 862, 953], [1180, 1150, 941], [1180, 1150, 946], [1176, 1157, 935.2]])
    for (const extra of [{}, { vehicle: 5 }, { vehicle: 2 }]) {
      assert.equal(most(walk([[a, z], [b, z]], extra)), 0)
      assert.equal(most(walk([[b, z], [a, z]], extra)), 0)
    }
})
test('Rural Road bridge: up the north stairs, across and down the south stairs, and back', () => {
  const route = [[1175.5, 909.95], [1172.6, 910.9], [1166.61, 919.44], [1161.04, 921.34], [1156.95, 924.9], [1165.33, 933.46], [1165.95, 955.5], [1153.9, 956.4], [1151, 956.4]]
  for (const r of [route, [...route].reverse()]) {
    const path = walk(r)
    smooth(path)
    assert.ok(path.filter((p) => p.z > 936 && p.z < 952).every((p) => p.y === 5.75))
    assert.equal(path[0].rise, 0)
    assert.equal(path.at(-1).rise, 0)
  }
})
test('A teleport or first sight in mid span picks a sensible level', () => {
  const at = (q, x = 875.9, z = 944) => deckHeight(q, x, z, elevation(x, z)) - elevation(x, z)
  walk([[500, 944], [499, 944]], {}, 'jumper')
  assert.ok(at({ id: 'jumper', vx: 0, vy: 0 }) > 3.8, 'standing pedestrian lands on the deck')
  assert.equal(at({ id: 'driver', vx: 0, vy: 0, vehicle: 5 }), 0, 'car lands on the road')
  assert.equal(at({ id: 'jaywalker', vx: 3, vy: 0.2 }), 0, 'moving along the road')
  assert.ok(at({ id: 'student', vx: 0.2, vy: -3 }) > 3.8, 'moving along the deck')
  assert.ok(at({ id: 'w28740161' }) > 3.8, 'goal marker')
  assert.ok(at({}) > 3.8, 'no id, no history')
  assert.equal(at({ id: 7, mode: 5 }, 876, 947), 0, 'parked car')
  // A parked vehicle takes the level of its rider.
  walk([[890, 938.5], [876, 938.5]], { vehicle: 2 }, 'under')
  assert.equal(at({ id: 8, mode: 2 }, 876, 938.6), 0)
  walk([south, [876, 950.6]], { vehicle: 2 }, 'over')
  assert.ok(at({ id: 9, mode: 2 }, 876, 950.6) > 3)
})
test('Leaving the deck sideways drops to the ground, and history is dropped away from bridges', () => {
  const path = walk([north, [875.9, 941], [885, 941]])
  assert.equal(path.at(-1).rise, 0)
  const drops = path.filter((p, i) => i && Math.abs(p.y - path[i - 1].y) > 0.5)
  assert.equal(drops.length, 1, 'no flicker at the railing')
  const n = tracked()
  walk([[890, 941], [876, 941], [860, 941]])
  assert.equal(tracked(), n)
})
test('Nobody stands inside an abutment', () => {
  for (const z of [923, 926, 928.5, 961, 964]) {
    const path = walk([[880, z], [875.9, z]])
    assert.ok(path.at(-1).rise > 0 && path.at(-1).rise < 1.8, 'steps up at ' + z)
  }
})
test('The camera stops short of the deck', () => {
  const unit = 1.6,
    ground = elevation(876, 944) * unit,
    deck = deckAt(876, 944).y * unit
  const under = { x: 876 * unit, y: ground, z: 944 * unit },
    over = { ...under, y: deck }
  assert.equal(cameraReach(under, 1.18, Math.PI / 2, 0.12, 4.4), 4.4)
  assert.equal(cameraReach(over, 1.18, 0, 0.3, 4.4), 4.4)
  for (let yaw = 0; yaw < 6.2; yaw += 0.4)
    for (const [spot, side] of [[under, -1], [over, 1]]) {
      const pitch = side < 0 ? 1.2 : -0.08
      const d = cameraReach(spot, 1.18, yaw, pitch, 9)
      const x = 876 + (Math.sin(yaw) * d) / unit,
        z = 944 + (Math.cos(yaw) * d) / unit,
        y = spot.y + 1.18 + Math.tan(pitch) * d,
        hit = deckAt(x, z)
      if (hit) assert.ok(side * (y / unit - hit.y) > (side > 0 ? 0 : 0.5), `yaw ${yaw}`)
    }
  assert.equal(cameraReach({ x: 0, y: 0, z: 0 }, 1.18, 0, 0.1, 4), 4)
})
test('Only the flat maps paint the two bridges', () => {
  const count = (map) => {
    let strokes = 0
    const c = new Proxy({}, { get: (_, k) => (k === 'moveTo' ? (x, y) => { if (x === 875.83 && y === 917.83) strokes++ } : () => {}), set: () => true })
    drawDistrict(c, 832, 896, 64, 64, map)
    return strokes
  }
  assert.ok(count(true) > count(false))
})

test('People and cars cross Tempe Town Lake on the road decks', () => {
  for (const span of spans.filter((s) => s.road)) {
    for (const [points, extra] of [[span.points, {}], [[...span.points].reverse(), { mode: 4 }]]) {
      const path = walk(points, extra)
      smooth(path, 0.2)
      const wet = path.filter((p) => p.base < -6)
      assert.ok(wet.length > 100, span.id + ' crosses water')
      assert.ok(wet.every((p) => p.y > 0), span.id + ' stays on the deck')
      for (const end of [path[0], path.at(-1)]) assert.ok(end.rise < 1.2, `${span.id} meets its bank, ${end.rise.toFixed(2)} at ${end.z}`)
    }
  }
})

test('No bridge face is drawn twice in the same place, which showed as dark squares on the road', () => {
  const paint = new Proxy({}, { get: () => () => paint }), old = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => paint }) }
  const root = new T.Group()
  build(root, { elevation, m: { brick: {} } })
  globalThis.document = old
  const faces = new Set()
  let twice = 0
  for (const { geometry } of root.children) {
    const p = geometry.attributes.position
    // Every face is four corners in a row. Pads and lamps are far smaller than a road face.
    for (let i = 0; i + 3 < p.count; i += 4) {
      const c = [0, 1, 2, 3].map((k) => [p.getX(i + k), p.getY(i + k), p.getZ(i + k)])
      if (Math.hypot(c[0][0] - c[2][0], c[0][2] - c[2][2]) < 2) continue
      const key = c.map((q) => q.map((v) => v.toFixed(3)).join()).sort().join('|')
      if (faces.has(key)) twice++
      faces.add(key)
    }
  }
  assert.ok(faces.size > 1000)
  assert.equal(twice, 0)
})
