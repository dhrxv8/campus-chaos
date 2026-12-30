// Two separate guest profiles, one private loopback server. Both game and Chromium are muted.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { setTimeout as sleep } from 'node:timers/promises'
import { arena } from './arcade-kit.js'
import { dist } from '../client/core/config.js'
import { blocked } from '../client/geo/navigation.js'

const out = 'test-results/courier'
mkdirSync(out, { recursive: true })
const run = await arena({ inside: true })
const { browser, errors, hub } = run
const peers = () => [...hub.rooms.values()].flatMap(r => [...r.clients.values()].map(({ p }) => ({ p, g: r.g })))
const until = async (f, label, ms = 5000) => {
  const end = Date.now() + ms
  while (!f() && Date.now() < end && !errors.length) await sleep(25)
  assert.deepEqual(errors, [])
  assert.ok(f(), label)
}
const frames = new Map()
async function join(name, room = '') {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const messages = []
  frames.set(name, messages)
  context.on('page', page => {
    page.on('websocket', ws => ws.on('framereceived', f => {
      if (String(f.payload).includes('monsoon:')) messages.push(String(f.payload))
    }))
    page.on('response', res => { if (res.status() >= 400) errors.push(res.status() + ' ' + res.url()) })
    page.on('requestfailed', req => {
      if (!req.failure().errorText.includes('ABORTED')) errors.push(req.url() + ' ' + req.failure().errorText)
    })
  })
  const page = await run.player(name, { context, query: '?muted' + (room ? '&room=' + room : '') })
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 45000 })
  return page
}
let code = 1, a, b
try {
  a = await join('Rider')
  b = await join('Observer', await run.room(a))
  const [{ p, g }, { p: other, g: otherGame }] = peers()
  assert.equal(g === otherGame, true)
  assert.equal(p.name, 'Rider')
  assert.ok(dist(p, other) < 12)
  await a.bringToFront()
  await a.locator('#summon').waitFor()
  await a.keyboard.press('u')
  await until(() => g.summons.has(p.id), 'U delivers a scooter')
  const first = g.summons.get(p.id)
  console.log('Delivery', first.event.id, 'distance', dist(p, first.ride))
  assert(!blocked(first.ride))
  await a.keyboard.press('u')
  await sleep(680)
  await a.screenshot({ path: out + '/delivery.jpg' })
  assert.equal(g.summons.size, 1)
  assert.equal(first, g.summons.get(p.id))
  await until(() => g.time >= first.ready, 'scooter ready')
  assert.ok(frames.get('Observer').some(m => m.includes(first.event.id)), 'observer received arrival')
  await a.locator('#summon').filter({ hasText: /mount scooter/i }).waitFor({ timeout: 6000 })
  const [button, prompt] = await Promise.all(['#summon', '#hint'].map(id => a.locator(id).boundingBox()))
  assert.ok(!prompt || button.y >= prompt.y + prompt.height || button.y + button.height <= prompt.y ||
    button.x >= prompt.x + prompt.width || button.x + button.width <= prompt.x, 'hint leaves the button visible')
  await a.keyboard.press('e')
  await until(() => p.summonRide === first.event.id && !p.scooterStep, 'E completes the mount')
  await until(() => g.snapshot(other).players.find(q => q.id === p.id)?.summonRide === first.event.id, 'shared rider state')
  await a.screenshot({ path: out + '/mounted.jpg' })
  const before = { x: p.x, y: p.y }
  await a.keyboard.down('w')
  await until(() => Math.hypot(p.vx, p.vy) > 1.6 && dist(p, before) > .6, 'accelerated')
  const heading = p.scooterHeading
  await a.keyboard.down('d')
  await until(() => Math.abs(p.scooterHeading - heading) > .1, 'steered')
  await a.keyboard.up('d')
  await a.keyboard.up('w')
  await a.keyboard.down('Shift')
  await until(() => Math.hypot(p.vx, p.vy) < .4, 'braked')
  await a.keyboard.up('Shift')
  await a.locator('#summon').click()
  await until(() => !p.summonRide && !p.scooterStep && !p.vehicle, 'dismounted')
  assert.equal(blocked(p), false)
  assert.equal(g.snapshot(other).parked.filter(q => q.owner === p.id).length, 1)
  await a.keyboard.press('q')
  await until(() => g.time - p.jumpAt < .65, 'jumped after dismount')
  await b.screenshot({ path: out + '/observer.jpg' })
  assert.deepEqual(errors, [])
  assert.deepEqual(run.drops, [])
  console.log('PASS muted scooter delivery, two profiles, mount, movement, steering, brake, dismount, jump', [...frames].map(([name, a]) => [name, a.length]))
  code = 0
} catch (err) {
  console.error(String(err), err.stack?.split('\n')[1], errors, await a?.locator('#hint').innerText())
  await a?.screenshot({ path: out + '/failure.jpg' })
} finally {
  await run.close()
}
process.exit(code)
