// One real browser, two independent guests, local server. Run with node tests/pool-browser.js.
// The optional "solo" job checks the bot selector and the spin pad on a phone.
import assert from 'node:assert/strict'
import { mkdirSync, rmdirSync } from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { arena, play } from './arcade-kit.js'
import { rng } from '../client/core/config.js'
import { choose } from '../client/core/games/pool/bot.js'
import { simulate } from '../client/core/games/pool/sim.js'
import { ruling } from '../client/core/games/pool.js'
import { target, distance } from '../client/core/games/pool/table.js'

const out = 'test-results/pool', lock = '/tmp/campus-chaos-browser.lock'
const owner = lock + '/pool-' + process.pid
mkdirSync(out, { recursive: true })
async function acquire() {
  let waiting = false
  for (;;) {
    try {
      mkdirSync(lock)
      mkdirSync(owner)
      console.log('Acquired browser lock')
      return
    }
    catch (e) {
      if (e.code !== 'EEXIST') throw e
      if (!waiting) console.log('Waiting for', lock)
      waiting = true
      await wait(2000)
    }
  }
}
const photo = (page, name) => page.screenshot({ path: out + '/' + name + '.jpg', type: 'jpeg', quality: 90 })
const rand = rng(594)
async function player(a, name, room, phone) {
  const viewport = phone ? { width: 390, height: 800 } : { width: 900, height: 560 }
  const context = await a.browser.newContext({ viewport, isMobile: phone, hasTouch: phone })
  // Read only the public frame and projection, to aim via real screen coordinates.
  // No server hooks, hidden inputs, patched positions, skipped clocks or forced scores.
  await context.route('**/three/games/pool.js', async (route) => {
    const res = await route.fetch(), src = await res.text()
    await route.fulfill({ response: res, body: src.replace('panel.frame(f,', 'window.tableView = { play, match, screen, slow, aim, moving }; panel.frame(f,') })
  })
  const query = '?quality=low' + (room ? '&room=' + room : '')
  return a.player(name, { context, query })
}
const state = (page) => page.evaluate(() => {
  const { match, play } = window.tableView
  return { phase: match.phase, round: match.rounds, me: match.you, play }
})
const tap = async (page, x, y) => page.viewportSize().width < 500 ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)
const waitTurn = (page, old) => page.waitForFunction((id) => {
  const v = window.tableView
  return v && (v.match.phase === 'done' || v.play.phase === 'aim' && v.play.id !== id)
}, old, { timeout: 65000 })

async function stroke(page, p, number) {
  const a = choose(p, 2, rand)
  await page.bringToFront()
  await page.locator('.pool .dock').waitFor()
  if (p.hand && a.from && distance(p.balls[0], a.from) > 0.001) {
    await page.click('.pool .place')
    await page.waitForFunction(() => window.tableView.moving)
    const q = await page.evaluate((q) => window.tableView.screen(...q), a.from)
    await tap(page, ...q)
    await page.waitForFunction(() => !window.tableView.moving)
    await page.waitForFunction(([x, z]) => {
      const b = window.tableView.play.balls[0]
      return Math.hypot(x - b[0], z - b[1]) < 0.015
    }, a.from)
  }
  if (target(p) === 8) {
    assert.ok(a.pocket >= 0)
    await page.locator('.pool .call').nth(a.pocket).click()
  }
  // Aim as far along the line as possible, avoiding the pocket buttons.
  const q = await page.evaluate((angle) => {
    const { screen, play } = window.tableView
    for (let d = 2.9; d > 0.04; d -= 0.02) {
      const [x, y] = screen(play.balls[0][0] + Math.cos(angle) * d, play.balls[0][1] + Math.sin(angle) * d)
      if (document.elementFromPoint(x, y)?.id === 'arcade-touch') return [x, y]
    }
  }, a.angle)
  assert.ok(q, 'clear aim point')
  await tap(page, ...q)
  // Use the actual pointer direction, including the phone's pixel rounding.
  // Select a safe strength in the test runner so the exercise reaches the called 8.
  const { angle, balls } = await page.evaluate(() => ({ angle: window.tableView.aim.angle, balls: window.tableView.play.balls }))
  const desired = Math.round(a.power * 100)
  let power = desired
  for (let i = 0; i <= 100; i++) {
    const n = desired + (i % 2 ? 1 : -1) * Math.ceil(i / 2)
    if (n < 9 || n > 100) continue
    const s = simulate(balls, { angle: +((angle % (2 * Math.PI)).toFixed(4)), power: n / 100 })
    const d = ruling({ ...p, balls }, s, a.pocket)
    if (d.winner === 1 - p.seat || d.rerack) continue
    power = n
    if (d.winner === p.seat || (target(p) !== 8 && !d.foul) || i >= 12) break
  }
  await page.locator('.pool input').fill(String(power))
  assert.ok(await page.locator('.pool .note').isHidden(), 'the last reaction clears on aim')
  if (number === 1 || number === 2 || a.pocket >= 0) await photo(page, 'aim-' + number)
  await page.click('.pool .shoot')
  await page.waitForFunction((id) => window.tableView.play.id !== id || window.tableView.play.phase !== 'aim', p.id, { timeout: 7500 })
  if (a.pocket >= 0 && await page.evaluate(() => !!window.tableView.play.shot?.slow)) {
    await page.waitForFunction(() => !!window.tableView.slow)
    await wait(550)
    await photo(page, 'eight')
  }
}

async function duo(a) {
  const ann = await player(a, 'Ann'), bob = await player(a, 'Bo', await a.room(ann), true)
  const both = [ann, bob], went = [0, 0]
  await play(ann, 'pool', 'create')
  await ann.locator('.guest').filter({ hasText: 'Bo' }).locator('[data-go^="invite:"]').click()
  await bob.locator('#arcade-invite').filter({ hasText: 'wants you in' }).waitFor()
  await bob.tap('#arcade-invite .hot')
  await ann.locator('.seats').filter({ hasText: 'Bo' }).waitFor()
  await photo(ann, 'lobby')
  await ann.click('[data-go=start]')
  let old = -1, n = 0
  while (++n < 85) {
    await Promise.all(both.map((p) => waitTurn(p, old)))
    const [x, y] = await Promise.all(both.map(state))
    assert.equal(x.phase, y.phase)
    assert.equal(x.play.id, y.play.id)
    assert.deepEqual(x.play.balls, y.play.balls)
    assert.deepEqual(x.play.score, y.play.score)
    assert.equal(x.round, 1)
    if (x.phase === 'done') break
    const p = x.play, seat = p.seat
    if (n === 1) {
      assert.equal(p.balls.filter(Boolean).length, 16)
      await photo(ann, 'desktop')
      await photo(bob, 'phone')
    }
    await stroke(both[seat], p, n)
    went[seat]++
    console.log('stroke', n, 'seat', seat, 'score', p.score, 'group', target(p), p.hand ? 'in hand' : '')
    old = p.id
  }
  assert.ok(n < 85)
  assert.ok(went.every(Boolean))
  await Promise.all(both.map((p) => p.locator('.places').waitFor()))
  assert.deepEqual(...await Promise.all(both.map((p) => p.locator('.verdict').innerText())))
  assert.deepEqual(...await Promise.all(both.map((p) => p.locator('.places').innerText())))
  const result = await state(ann)
  assert.equal(result.play.why, 'Called 8')
  await wait(650)
  await photo(ann, 'result')
  console.log('Full rack', went, await ann.locator('.verdict').innerText())
  await Promise.all([ann.click('[data-go=again]'), bob.tap('[data-go=again]')])
  await Promise.all(both.map((p) => p.waitForFunction(() => window.tableView.match.rounds === 2)))
  await wait(350)
  for (const p of both) {
    const s = await state(p)
    assert.equal(s.round, 2)
    assert.ok(s.play.break && s.phase === 'play')
    assert.deepEqual(s.play.score, [0, 0])
  }
  await ann.keyboard.press('Escape')
  await ann.click('[data-go=leave]')
  await bob.locator('#arcade-seats').filter({ hasText: '(bot)' }).waitFor()
  console.log('Same results, one rematch and a bot covering the departing player.')
}
async function solo(a) {
  const page = await player(a, 'Ann', '', true)
  await play(page, 'pool')
  await waitTurn(page, -1)
  await page.selectOption('.pool select', '2')
  await page.waitForFunction(() => window.tableView.match.options.level === 2)
  const r = await page.locator('.pool .spin').boundingBox()
  await page.touchscreen.tap(r.x + r.width * 0.72, r.y + r.height * 0.25)
  await page.locator('.pool input').fill('94')
  await photo(page, 'solo-phone')
  await page.tap('.pool .shoot')
  await page.waitForFunction(() => window.tableView.play.phase === 'shot')
  const { play: p } = await state(page)
  assert.ok(p.shot.follow > 0 && p.shot.side > 0 && p.shot.power === 0.94)
  await page.waitForFunction(() => window.tableView.play.shot?.seat === 1, null, { timeout: 15000 })
  console.log('Phone spin, power, level and bot stroke passed.')
}
await acquire()
let a
try {
  a = await arena()
  await (process.argv[2] === 'solo' ? solo(a) : duo(a))
  assert.deepEqual(a.errors, [])
} catch (err) {
  console.error(err, a?.errors)
  for (const [i, c] of (a?.browser.contexts() || []).entries()) {
    const p = c.pages()[0]
    if (p) await photo(p, 'failure-' + i).catch(() => {})
  }
  throw err
} finally {
  if (a) await a.close()
  // Leave a lock alone if another process has replaced it.
  try { rmdirSync(owner); rmdirSync(lock) }
  catch (e) { if (e.code !== 'ENOENT') throw e }
}
