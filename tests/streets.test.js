import test from 'node:test'
import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import * as T from 'three'
import { geo } from '../client/geo/tempe.js'
import { Grid, inWall as blocked, benches, elevation } from '../client/geo/navigation.js'
import * as data from '../client/geo/streets-data.js'
import { unpack, polyline, paint, build } from '../client/three/places/streetscape.js'

const near = (x, z, [a, b], [c, d]) => {
  const u = c - a, v = d - b, k = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)))
  return Math.hypot(x - a - k * u, z - b - k * v)
}
const roads = new Grid(), walks = new Grid(), rails = new Grid()
for (const [kind, w, , pts] of geo.lines) for (let i = 1; i < pts.length; i++) {
  const g = kind === 'road' ? roads : kind === 'rail' ? rails : walks
  g.add([pts[i - 1], pts[i], w / 2], [pts[i - 1], pts[i]], w / 2 + 2)
}
const gap = (grid, x, z, edge = true) => grid.at(x, z).reduce((m, [a, b, w]) => Math.min(m, near(x, z, a, b) - (edge ? w : 0)), Infinity)
const objects = Object.entries(data.props).flatMap(([kind, s]) => unpack(s).map((p) => [kind, ...p]))
for (const s of data.signals) objects.push(['signal', ...s])
for (const s of data.masts) objects.push(['mast', ...s])
for (const s of data.plates) objects.push(['plate', ...s])
const corners = ([x, z, a], w, d) => [[0, 0], [-w, -d], [w, -d], [w, d], [-w, d]].map(([u, v]) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)])

test('street furniture stays out of lanes, path centres, doorways, walls and Palm Walk', () => {
  assert.ok(objects.length > 1000)
  assert.ok(statSync(new URL('../client/geo/streets-data.js', import.meta.url)).size < 300e3)
  for (const [kind, x, z] of objects) {
    const at = kind + ' ' + x.toFixed(1) + ',' + z.toFixed(1)
    assert.ok(gap(roads, x, z) > 0, 'in a lane: ' + at)
    assert.ok(gap(walks, x, z, false) > 0.4, 'on a path centre line: ' + at)
    assert.ok(!blocked({ x, y: z }), 'inside a wall: ' + at)
    assert.ok(!(x > 866 && x < 889 && z > 1028 && z < 1284), 'on Palm Walk: ' + at)
    assert.ok(Math.hypot(x - geo.fountain[0], z - geo.fountain[1]) > geo.fountain[2] + 1, 'fountain: ' + at)
    assert.ok(Math.hypot(x - geo.spawn[0], z - geo.spawn[1]) > 3, 'spawn: ' + at)
    for (const s of geo.sites) assert.ok(Math.hypot(s[5] - x, s[6] - z) > 1.5, 'site ' + s[0] + ': ' + at)
    if (kind === 'bench') for (const b of benches) assert.ok(Math.hypot(b.x - x, b.y - z) > 1, 'bench twice: ' + at)
  }
})
test('parked cars keep clear of aisles, paths, tracks, walls and entrances', () => {
  const cars = unpack(data.cars)
  assert.ok(cars.length > 300)
  for (const c of cars) {
    const at = 'car ' + c.map((v) => v.toFixed(1))
    for (const [x, z] of corners(c, 0.55, 1.45)) {
      assert.ok(gap(roads, x, z) > -0.05, 'lane: ' + at)
      assert.ok(gap(walks, x, z) > 0.2, 'path: ' + at)
      assert.ok(gap(rails, x, z, false) > 0.8, 'rail: ' + at)
      assert.ok(!blocked({ x, y: z }), 'wall: ' + at)
    }
    for (const s of geo.sites) assert.ok(Math.hypot(s[5] - c[0], s[6] - c[1]) > 2.4, 'site ' + s[0] + ': ' + at)
  }
})
test('street cells build finite geometry within budget and are released again', () => {
  const pen = new Proxy({}, { get: () => () => pen }), before = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  const root = new T.Group(), update = build(root, { geo, elevation })
  const junction = data.signals[0]
  let most = 0
  for (const [x, z] of [junction, geo.spawn, [450, 700], [1390, 980]]) {
    for (let i = 0; i < 90; i++) update(i / 10, 0.2, x, z)
    let calls = 0
    root.traverse((o) => {
      if (!o.isMesh) return
      if (o.visible) calls++
      if (!o.isInstancedMesh) o.geometry.computeBoundingSphere()
      assert.ok(Number.isFinite((o.boundingSphere || o.geometry.boundingSphere).radius), o.name)
    })
    most = Math.max(most, calls)
    assert.ok(root.children.length < 260)
  }
  assert.ok(most > 5)
  paint(pen, 400, 600, 64, 64)
  for (const [ring] of data.platforms) assert.ok(polyline(ring).flat().every(Number.isFinite))
  globalThis.document = before
})
