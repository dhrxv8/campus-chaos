// Two people ride over both Mill Avenue bridges: node tests/bridge-browser.js
// South over the 1931 bridge on a scooter each, back over the 1994 bridge sharing a golf cart.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { dist } from '../client/core/config.js'
import { spans } from '../client/geo/lake-bridges.js'
import { arena } from './arcade-kit.js'
import { paint } from './no-gpu.js'
import { pilot } from './ride-kit.js'
const out = 'test-results/bridge', wait = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(out, { recursive: true })
const a = await arena({ inside: true, light: true })
let failed = 1
try {
  const size = { width: 480, height: 300 }
  const ann = await a.player('Ann', size), room = await a.room(ann), bob = await a.player('Bob', { ...size, query: '?room=' + room })
  const pages = [ann, bob], { g } = a.hub.rooms.get(room), guests = [...g.players.values()]
  for (const page of pages) await page.evaluate(() => { window.drawn = 0; const f = () => { window.drawn++; requestAnimationFrame(f) }; f() })
  const line = (id) => spans.find((s) => s.id === id).points
  async function ride(id, points, mode, shared) {
    const [from] = points, bay = (i) => ({ x: from[0] + i * 1.2, y: from[1] })
    guests.forEach((p, i) => Object.assign(p, bay(i), { vx: 0, vy: 0 }))
    for (let i = 0; i < (shared ? 1 : 2); i++) g.parked.push({ mode, ...bay(i), id: id + i, angle: 0 })
    await wait(1500)
    for (const page of pages) { await page.keyboard.press('e'); await wait(400) }
    assert.deepEqual(guests.map((p) => p.vehicle), [mode, mode], 'both are riding')
    assert.equal(guests[1].ride || null, shared ? guests[0].id : null)
    const riders = pages.slice(0, shared ? 1 : 2).map((page, i) => pilot(page, guests[i], points))
    const start = Date.now(), before = await Promise.all(pages.map((p) => p.evaluate(() => window.drawn)))
    let apart = 0, shot = false
    for (let done = []; !done.length || done.includes(false); await wait(70)) {
      assert.ok(Date.now() - start < 120000, 'ride took too long, at ' + riders.map((r) => Math.round(r.along) + '/' + Math.round(r.length)))
      assert.deepEqual(a.drops, [], 'nobody lost the connection')
      done = await Promise.all(riders.map((r) => r.step()))
      apart = Math.max(apart, dist(...guests))
      if (!shot && riders[0].along > riders[0].length / 2) { shot = true; await Promise.all(pages.map((p, i) => paint(p, `${out}/${id}-${i}.png`))) }
    }
    const seconds = (Date.now() - start) / 1000, after = await Promise.all(pages.map((p) => p.evaluate(() => window.drawn)))
    console.log(id, seconds.toFixed(0) + ' s,', 'pictures a second', after.map((n, i) => ((n - before[i]) / seconds).toFixed(1)).join(' and ') + ',', 'at most', apart.toFixed(1), 'apart')
    for (const page of shared ? [bob, ann] : pages) { await page.keyboard.press('e'); await wait(300) }
    assert.deepEqual(guests.map((p) => p.vehicle), [0, 0], 'both got off')
  }
  await ride('mill-1931', line('mill-1931'), 1, false)
  await ride('mill-1994', [...line('mill-1994')].reverse(), 4, true)
  for (const page of pages) assert.match(await page.locator('#campus').innerText(), /2 online/)
  assert.deepEqual(a.drops, [])
  assert.deepEqual(a.errors, [])
  console.log('Two players rode over both Mill Avenue bridges and stayed connected.')
  failed = 0
} catch (e) {
  console.error(e, 'Connections lost:', a.drops, 'Page errors:', a.errors)
} finally {
  await a.close()
  process.exit(failed) // The server's timers would keep this process alive.
}
