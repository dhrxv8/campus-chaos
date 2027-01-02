// node tests/hoops-browser.js  (or "solo" to check the bot controls)
// One Chromium process, three independent guests, no time skips or game state injection.
import assert from 'node:assert/strict'
import { mkdirSync, rmdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { arena, play } from './arcade-kit.js'

const out = 'test-results/hoops', lock = '/tmp/campus-chaos-browser.lock'
mkdirSync(out, { recursive: true })
process.env.TMPDIR = resolve(out)
const snap = (page, name) => page.screenshot({ path: out + '/' + name + '.png' })
const stage = (page, attrs) => page.locator('.hoops' + attrs).waitFor({ timeout: 24000 })
const phase = (page, turn, step) => stage(page, `[data-shot="${turn}"][data-phase="${step}"]`)

// Press when the actual rendered needle reaches the requested band.
async function press(page, turn, step, good, touch) {
  const { width, height } = page.viewportSize()
  const at = [Math.floor(width * 0.43), Math.floor(height * 0.43)]
  const selector = `.hoops[data-shot="${turn}"][data-phase="${step}"]`
  await page.bringToFront()
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.waitForFunction(({ good, selector }) => {
      const marker = document.querySelector(selector + ' .dial b')
      if (!marker) return true
      const x = parseFloat(marker.style.left)
      return good ? Math.abs(x - 50) < 5 : x < 12 || x > 88
    }, { good, selector }, { timeout: 6500 })
    if (!await page.locator(selector).count()) break
    if (touch) await page.touchscreen.tap(...at)
    else await page.mouse.click(...at)
    // A late frame is allowed to miss the network window. Try the same step on the next sweep.
    const changed = await page.locator(selector).waitFor({ state: 'detached', timeout: 950 }).then(() => true, (e) => {
      if (e.name !== 'TimeoutError') throw e
      return false
    })
    if (changed) break
    console.log('Retrying', turn, step, 'on the next sweep')
  }
  await phase(page, turn, step === 'aim' ? 'power' : 'flight')
}

async function solo(a) {
  const p = await a.player('Ann', { query: '?solo&quality=low', width: 1000, height: 680 })
  await play(p, 'hoops')
  await phase(p, 1, 'aim')
  for (const i of [1, 0, 2]) {
    await p.click(`[data-level="${i}"]`)
    await p.locator(`[data-level="${i}"][aria-pressed=true]`).waitFor({ timeout: 4000 })
  }
  await snap(p, 'solo')
  await p.keyboard.press('Space')
  await phase(p, 1, 'power')
  await stage(p, '[data-shows="1"]')
  await snap(p, 'bot-show')
  await p.keyboard.press('Space')
  await phase(p, 2, 'aim')
  await p.keyboard.press('ArrowRight')
  await p.keyboard.press('Space')
  await stage(p, '[data-shows="1"]')
  await phase(p, 2, 'flight')
  await phase(p, 3, 'aim')
  console.log('Solo difficulty, keyboard, bot shooting and both curtain controls passed.')
}

async function match(a) {
  const ann = await a.player('Ann', { query: '?quality=low', width: 1000, height: 682 })
  const query = '?room=' + await a.room(ann) + '&quality=low'
  const bob = await a.player('Bo', { query, width: 390, height: 812, touch: true })
  await bob.emulateMedia({ reducedMotion: 'reduce' })
  await play(ann, 'hoops', 'create')
  await bob.locator('#arcade-invite').filter({ hasText: 'Ann' }).waitFor()
  await ann.click('[data-go^="invite:"]')
  await bob.locator('#arcade-invite').filter({ hasText: 'wants you in' }).waitFor()
  await bob.tap('#arcade-invite .hot')
  await ann.locator('.seats').filter({ hasText: 'Bo' }).waitFor()
  const cy = await a.player('Cy', { query, width: 820, height: 604 })
  await cy.keyboard.press('g')
  await cy.click('[data-go^="watch:"]')
  await cy.locator('body.gaming').waitFor({ state: 'attached' })
  await ann.waitForTimeout(2200)
  await snap(ann, 'lobby')
  await ann.click('[data-go=start]')
  await stage(cy, '[data-role=watch]')
  const all = [ann, bob, cy]
  for (let n = 1; n <= 10; n++) {
    const shooter = n % 2 ? ann : bob
    await phase(shooter, n, 'aim')
    await phase(cy, n, 'aim')
    await stage(shooter, '[data-role=shoot]')
    if (n === 1) {
      await snap(ann, 'aim')
      await snap(bob, 'defend-phone')
      await snap(cy, 'watch')
    }
    const i = (n - 1) % 8
    await cy.click(`[data-act="${i}"]`)
    await cy.click('[data-open]')
    await stage(shooter, '[data-shows="1"]')
    await shooter.locator('.hoops .line').filter({ hasText: 'Cy' }).waitFor({ timeout: 3500 })
    if (n === 1) {
      await bob.tap('[data-act="2"]')
      await bob.tap('[data-open]')
      await stage(ann, '[data-shows="2"]')
    }
    if (n === 2) await snap(bob, 'shoot-phone')
    if (n <= 3) {
      await ann.waitForTimeout(330)
      await snap(ann, 'act-' + i)
    }
    await press(shooter, n, 'aim', shooter === ann, shooter === bob)
    await press(shooter, n, 'power', true, shooter === bob)
    if (n === 1 || n === 5) {
      await ann.locator('.hoops .verdict:visible').waitFor({ timeout: 8000 })
      await snap(ann, 'basket-' + n)
    }
    if (n === 2) {
      await ann.locator('.hoops .replay:visible').waitFor({ timeout: 3500 })
      await snap(ann, 'replay')
    }
    // Compare settled scores at the next turn. A background tab can skip the brief verdict frame.
    if (n < 10) {
      await Promise.all(all.map((p) => phase(p, n + 1, 'aim')))
      const scores = await Promise.all(all.map((p) => p.locator('#arcade-seats strong').allInnerTexts()))
      assert.equal(scores[0].length, 2)
      assert.deepEqual(scores[0], scores[1])
      assert.deepEqual(scores[0], scores[2])
      console.log('Shot', n, 'score', scores[0].join('–'), 'watcher act', i)
    }
  }
  for (const p of all) await p.locator('#arcade-panel .places').waitFor({ timeout: 18000 })
  const results = await Promise.all(all.map((p) => p.locator('#arcade-panel .verdict').innerText()))
  assert.equal(new Set(results).size, 1)
  assert.match(results[0], /Ann/)
  const places = await Promise.all(all.map((p) => p.locator('#arcade-panel .places span').allInnerTexts()))
  assert.deepEqual(places[0], places[1])
  assert.deepEqual(places[0], places[2])
  assert.equal(places[0].length, 2)
  for (const line of places[0]) assert.match(line, /\/5 made/)
  console.log('Shot 10, final scores', places[0])
  await snap(ann, 'result')
  await Promise.all([ann.click('[data-go=again]'), bob.tap('[data-go=again]')])
  for (const p of all) await stage(p, '[data-round="2"][data-shot="1"]')
  await cy.keyboard.press('Escape')
  await cy.click('[data-go=leave]')
  await cy.locator('body.gaming').waitFor({ state: 'detached' })
  await ann.keyboard.press('Space')
  await phase(bob, 1, 'power')
  console.log('Two players and an active watcher finished together.', results[0], 'Rematch and watcher departure passed.')
}

let waiting = false
for (;;) {
  try { mkdirSync(lock); break }
  catch (e) {
    if (e.code !== 'EEXIST') throw e
    if (!waiting) console.log('Waiting for', lock)
    waiting = true
    await wait(2500)
  }
}
let a
try {
  console.log('Acquired', lock)
  a = await arena()
  if (process.argv[2] === 'solo') await solo(a)
  else await match(a)
  assert.deepEqual(a.errors, [])
} catch (e) {
  console.error(a?.errors.slice(0, 4))
  for (const context of a?.browser.contexts() || []) for (const page of context.pages()) {
    console.error(await page.evaluate(() => ({ ...document.querySelector('.hoops')?.dataset, text: document.querySelector('#arcade-seats')?.innerText })))
  }
  throw e
} finally {
  await a?.close()
  rmdirSync(lock)
}
