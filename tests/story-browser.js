import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import { dist } from '../client/core/config.js'
import { openWalk } from '../client/geo/navigation.js'
import { arena } from './arcade-kit.js'
import { skipPainting } from './no-gpu.js'

const run = await arena({ inside: true })
const { browser, errors, hub } = run
const until = async (predicate, description) => {
  const end = Date.now() + 8000
  while (!predicate() && Date.now() < end && !errors.length) await sleep(25)
  assert.deepEqual(errors, [])
  assert.ok(predicate(), description)
}
async function dismiss(page, button) {
  await page.locator('#dialog').evaluate((dialog) => {
    delete dialog.dataset.closedForTest
    dialog.addEventListener('close', () => { dialog.dataset.closedForTest = 'true' }, { once: true })
  })
  await button.click()
  // Make sure the menu really closed and returned keyboard control.
  await page.locator('#dialog[data-closed-for-test="true"]').waitFor({ state: 'attached' })
}

let code = 1
try {
  // Start on the poster to exercise the real story entry point with a fresh guest profile.
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => errors.push(error.stack || String(error)))
  page.on('console', message => {
    if (message.type() === 'error' && !/404/.test(message.text())) errors.push(message.text())
  })
  await page.addInitScript(() => {
    localStorage.setItem('cc:quality', '"low"')
    // Observe the live route stroke before map labels and pins can cover its pixels.
    const stroke = CanvasRenderingContext2D.prototype.stroke
    CanvasRenderingContext2D.prototype.stroke = function (...args) {
      stroke.apply(this, args)
      if (this.canvas.id === 'big' && this.strokeStyle === '#ffda6c') this.canvas.dataset.goldRoute = 'shown'
    }
  })
  await skipPainting(page)
  await page.goto(run.base + '/?muted', { timeout: 60000 })
  // The speech is its own button now, and Skip goes straight to character select.
  await page.locator('#sterling').click()
  await page.locator('#line').filter({ hasText: 'Scholars!' }).waitFor()
  await page.locator('#cut').click()
  await page.locator('#backTitle').click()
  await page.locator('#tale').click()
  await page.getByRole('button', { name: 'Gym Mogger' }).click()
  assert.equal(await page.locator('#actor').textContent(), 'Gym Mogger')
  await page.locator('#nick').fill('First Day')
  await page.locator('#practice').check()
  await page.locator('#startStory').click()
  // A first story launch opens on the arrival film, which can be skipped.
  await page.locator('#arrivalSkip').click()
  await page.locator('#campus').filter({ hasText: 'online' }).waitFor()
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 45000 })
  await page.locator('#lesson').filter({ hasText: 'Freshman orientation' }).waitFor()
  assert.equal(await page.locator('#quest').isVisible(), false, 'the mission clock waits for orientation')

  const [{ p, g }] = [...hub.rooms.values()].flatMap(room => [...room.clients.values()].map(({ p }) => ({ p, g: room.g })))
  assert.equal(p.name, 'First Day')
  assert.equal(p.look, 2)
  assert.equal(p.task, undefined)

  await page.getByRole('button', { name: 'Skip to roll call' }).click()
  await page.locator('#questTitle').filter({ hasText: 'Get to roll call' }).waitFor()
  assert.match(await page.locator('#questContext').textContent(), /Chapter 1 of 4/)
  assert.match(await page.locator('#questWhere').textContent(), /Murdock Lecture Hall/)
  assert.match(await page.locator('#questClock').textContent(), /^[01]:\d{2}$/)
  assert.equal(await page.locator('#lesson').isVisible(), false)
  await page.getByRole('button', { name: 'Map', exact: true }).click()
  await page.locator('#heading').filter({ hasText: 'Campus map' }).waitFor()
  await page.locator('#big[data-gold-route="shown"]').waitFor()
  await dismiss(page, page.getByRole('button', { name: 'Close', exact: true }))

  // Move in the live campus before advancing the timeout of this private run.
  const start = { x: p.x, y: p.y }
  await page.keyboard.down('s')
  try {
    await until(() => dist(p, start) > .7, 'keyboard movement reaches the game server')
  } catch (error) {
    console.error('Movement state', { start, x: p.x, y: p.y, input: p.input, task: p.task?.objective })
    throw error
  } finally {
    await page.keyboard.up('s')
  }
  const first = p.task.id
  g.runs.get(first).left = .01
  await page.locator('#heading').filter({ hasText: 'Fashionably Late' }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Share', exact: true }).count(), 0, 'nothing to brag about yet')
  const retry = page.getByRole('button', { name: 'Retry mission' })
  await dismiss(page, retry)
  await until(() => p.task && p.task.id !== first, 'the retry button starts a fresh run')
  assert.equal(p.chapter, 0)

  // The Game tests walk the full route. Here, begin just outside the entrance ring
  // and walk through its open approach with the real player controls.
  const goal = p.task.mark, approach = { x: goal.x + 3, y: goal.y }
  assert.ok(openWalk(approach, goal, .08), 'the entrance has a clear approach')
  Object.assign(p, approach, { vx: 0, vy: 0 })
  await page.keyboard.down('a')
  try {
    await until(() => p.chapter === 1, 'walking into the ring advances the story')
  } finally {
    await page.keyboard.up('a')
  }
  await page.locator('#heading').filter({ hasText: 'Attendance Legend' }).waitFor()
  assert.match(await page.locator('.chapter-result').textContent(), /Chapter 1 complete.*Roll Call Rookie/)
  await page.getByRole('button', { name: 'Share', exact: true }).waitFor()
  await page.getByRole('button', { name: /Next chapter.*Public service announcement/i }).click()
  await page.locator('#questContext').filter({ hasText: 'Chapter 2 of 4' }).waitFor()
  assert.equal(p.task.i, 3)
  assert.deepEqual(errors, [])
  console.log('PASS muted speech, first-time story entry, mission map, retry, roll call, and next chapter')
  code = 0
} catch (error) {
  console.error(error, errors)
} finally {
  await run.close()
}
process.exit(code)
