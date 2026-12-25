// Real browsers: challenge from afar, no thanks, hidden tab, double rematch. Run with: node tests/challenge-browser.js
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { arena } from './arcade-kit.js'
const out = 'test-results/arcade'
mkdirSync(out, { recursive: true })
const a = await arena()
const guard = setTimeout(async () => { console.log('Out of time', a.errors); await a.close(); process.exit(1) }, 200000)
// The phone will call games.challenge(). Until it is merged, send the same message by hand.
const context = async (width, height, touch) => {
  const c = await a.browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
  await c.addInitScript(() => { const send = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { window.wire = this; return send.call(this, d) } })
  return c
}
const say = (page, data) => page.evaluate((d) => window.wire.send(JSON.stringify({ t: 'match', ...d })), data)
try {
  const ann = await a.player('Ann', { context: await context(1280, 800, false) }), room = await a.room(ann)
  const bob = await a.player('Bob', { query: '?room=' + room, context: await context(390, 844, true) })
  // Bob's id, read from the roster in an ordinary lobby.
  await ann.keyboard.press('g')
  await ann.click('[data-go="create:mogoff"]')
  const id = (await ann.locator('[data-go^="invite:"]').first().getAttribute('data-go')).slice(7)
  await ann.click('[data-go=leave]')
  await say(ann, { op: 'challenge', id, game: 'mogoff' })
  await bob.locator('#arcade-invite').filter({ hasText: 'challenges you to' }).waitFor()
  await ann.locator('.guest.waiting').waitFor()
  await ann.screenshot({ path: out + '/challenge-wait.png' })
  await bob.screenshot({ path: out + '/challenge-phone.png' })
  await bob.click('#arcade-invite [data-go=refuse]')
  await ann.locator('.guest.no').waitFor()
  await ann.screenshot({ path: out + '/challenge-no.png' })
  await ann.click('[data-go=leave]')
  // The other way round, so the minute of peace after a no does not apply.
  await say(bob, { op: 'create', game: 'mogoff' })
  const annId = (await bob.locator('[data-go^="invite:"]').first().getAttribute('data-go')).slice(7)
  await say(bob, { op: 'challenge', id: annId, game: 'mogoff' })
  await ann.locator('#arcade-invite').filter({ hasText: 'challenges you to' }).waitFor()
  await ann.click('#arcade-invite .hot')
  await bob.locator('#arcade-seats > div').nth(1).waitFor()
  // Bob's tab stops drawing, as a hidden one does.
  await bob.evaluate(() => { window.raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => { (window.parked ??= []).push(f); return 0 } })
  await ann.locator('.places').waitFor({ timeout: 120000 })
  await bob.evaluate(() => { window.requestAnimationFrame = window.raf; window.parked.forEach((f) => window.raf(f)) })
  await bob.locator('.places').waitFor()
  await Promise.all([ann.click('[data-go=again]'), bob.click('[data-go=again]')])
  await ann.locator('#arcade-seats > div').nth(1).waitFor({ timeout: 6000 })
  await bob.locator('#arcade-seats .me').waitFor()
  assert.deepEqual(a.errors, [])
  console.log('Challenge, decline, accept, hidden tab and double rematch passed in real browsers.')
} finally {
  clearTimeout(guard)
  await a.close()
}
