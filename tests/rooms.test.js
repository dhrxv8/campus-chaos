import test from 'node:test'
import assert from 'node:assert/strict'
import { plans, planOf, reach, inFurniture, kinds } from '../client/core/rooms.js'
import { sites, move, door } from '../client/core/world.js'
import { wipe } from '../client/three/wipe.js'
const zones = ['hall', 'main', 'cafe', 'mu', 'pizza', 'taco', 'gym', 'stadium', 'bar', 'lab', 'eng', 'dorm', 'loft', 'party:x']
test('every building has its own room, and the way in is clear', () => {
  assert.equal(new Set(zones.slice(0, 13).map(planOf)).size, 13)
  for (const z of zones) for (let a = 0; a < 6.3; a += 0.3) assert.ok(!inFurniture(z, Math.sin(a) * 0.5, 0.25 + Math.cos(a) * 0.5), z + ' is blocked at the door')
})
test('the game never puts anyone inside the furniture', () => {
  for (let i = 0; i < 9; i++) assert.ok(!inFurniture('party:x', (i % 3) - 1, Math.floor(i / 3) - 1), 'party guest ' + i)
  for (const z of zones) for (const s of [-0.9, 0.9]) assert.ok(!inFurniture(z, s, 0.6), 'door gag in ' + z)
})
test('furniture stands inside the walls and off other furniture', () => {
  for (const [name, { size: [w, d], items }] of Object.entries(plans)) {
    const at = items.map(([kind, x, z, turn = 0]) => { const [a, b] = kinds[kind]; return [kind, x, z, ...(turn % 2 ? [b, a] : [a, b])] })
    for (const [i, [kind, x, z, a, b]] of at.entries()) {
      assert.ok(Math.abs(x) + a < (w + 0.95) * 1.6 && Math.abs(z) + b < (d + 0.95) * 1.6, `${name} ${kind} ${i} is in the wall`)
      for (const [k2, x2, z2, a2, b2] of at.slice(i + 1)) assert.ok(Math.abs(x - x2) >= a + a2 - 0.06 || Math.abs(z - z2) >= b + b2 - 0.06, `${name}: ${kind} ${i} touches ${k2}`)
    }
  }
})
test('people stop at tables, and can walk out if they appear inside one', () => {
  const d = door('cafe'), walk = (x, y, input, n = 60) => { const p = { zone: 'cafe', x: d.x + x, y: d.y + y, vx: 0, vy: 0, energy: 100 }; for (let i = 0; i < n; i++) move(p, input, 1 / 20); return p }
  assert.ok(walk(0, 0.25, { x: 0, y: -1 }).y - d.y > -4.3 / 1.6 + 0.3)
  const out = walk(0, -4.3 / 1.6, { x: 0, y: 1 })
  assert.ok(!inFurniture('cafe', out.x - d.x, out.y - d.y))
  assert.ok(sites.cafe && reach('dorm')[0] < reach('mu')[0])
})
test('the wipe covers at once, opens again and always goes away', () => {
  const sheet = { style: {} }, w = wipe({ querySelector: () => ({ after() {} }), createElement: () => sheet })
  w.tick(1)
  assert.equal(w.close(), true)
  assert.equal(sheet.hidden, false)
  w.tick(0.08)
  assert.match(sheet.style.background, /radial/)
  for (let i = 0; i < 10; i++) w.tick(0.08)
  assert.equal(sheet.hidden, true)
  assert.equal(wipe({}).close(), false)
})
