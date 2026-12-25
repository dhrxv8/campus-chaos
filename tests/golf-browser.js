// Real browser captures and a two-player check for mini golf. Run one job at a time:
//   node tests/golf-browser.js holes | play | duo | phone
import assert from 'node:assert/strict'
import { mkdirSync, rmdirSync, statSync } from 'node:fs'
import { arena, play } from './arcade-kit.js'
const [job = 'holes', only = '0,1,2,3,4,5'] = process.argv.slice(2), out = 'test-results/golf', lock = '/tmp/campus-chaos-browser.lock'
mkdirSync(out, { recursive: true })
try { mkdirSync(lock) } catch { if (Date.now() - statSync(lock).mtimeMs < 9e5) { console.error('Another browser run holds the lock.'); process.exit(3) } }
const a = await arena()
// Solo rules run in the page, so a capture may pick its hole by rewriting the order it is served.
const order = (page, list) => page.context().route('**/core/games/golf/holes.js', async (r) => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace(/export const quick = .*/, `export const quick = [[${list}]]`) }) })
const golfUp = (page, phase) => page.waitForFunction((p) => { const g = document.querySelector('.golf'); return g && (p === 'title' ? !g.querySelector('.title.off') : p === 'aim' ? /Drag back/.test(g.querySelector('.tip:not(.off)')?.textContent || '') : p === 'card' ? !g.querySelector('.card.off') : false) }, phase, { timeout: 90000 })
async function solo(list, o = {}) {
  const page = await a.player('Ann', { query: '?solo&quality=high' }).catch((e) => { throw e })
  await order(page, list)
  await page.reload()
  await page.locator('body.three').waitFor({ state: 'attached' })
  if (await page.locator('#bypass').isVisible()) await page.click('#bypass')
  await page.locator('#nick').fill('Ann')
  await page.click('#play')
  if (o.width) await page.setViewportSize(o)
  await page.waitForTimeout(800)
  await play(page, 'golf')
  return page
}
const pull = async (page, dx, dy, shot, hold = 350) => {
  const { width, height } = page.viewportSize(), x = width / 2, y = height * 0.55
  await page.mouse.move(x, y); await page.mouse.down()
  for (let i = 1; i <= 6; i++) await page.mouse.move(x + (dx * i) / 6, y + (dy * i) / 6)
  await page.waitForTimeout(hold)
  if (shot) await page.screenshot({ path: shot })
  await page.mouse.up()
}
try {
  if (job === 'holes') for (const id of only.split(',')) {
    const page = await solo([id])
    await golfUp(page, 'title')
    await page.waitForTimeout(300)
    for (let i = 0; i < 3; i++) { await page.screenshot({ path: `${out}/h${id}-fly${i}.png` }); await page.waitForTimeout(500) }
    await golfUp(page, 'aim')
    await page.waitForTimeout(300)
    await pull(page, 6, 200, `${out}/h${id}-aim.png`)
    for (let i = 0; i < 4; i++) { await page.waitForTimeout(id === '2' ? 750 : 420); await page.screenshot({ path: `${out}/h${id}-shot${i}.png` }) }
    await page.context().close()
  }
  if (job === 'play') {
    const page = await solo([only])
    await golfUp(page, 'aim')
    // Frame rate and draw calls with the whole hole on screen.
    const fps = await page.evaluate(() => new Promise((done) => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t > 3000 ? done((n / (performance.now() - t)) * 1000) : requestAnimationFrame(f) }; f() }))
    console.log('fps', fps.toFixed(1))
    await page.keyboard.press('ArrowRight')
    await page.keyboard.down('Space'); await page.waitForTimeout(760); await page.keyboard.up('Space')
    for (let i = 0; i < 9; i++) { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/p${only}-${i}.png` }) }
    await golfUp(page, 'card')
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${out}/p${only}-card.png` })
    await page.locator('.places').waitFor({ timeout: 60000 })
    await page.waitForTimeout(900)
    await page.screenshot({ path: `${out}/p${only}-done.png` })
  }
  if (job === 'phone') {
    const page = await solo([only], { width: 390, height: 844 })
    await golfUp(page, 'title')
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${out}/phone-title.png` })
    await golfUp(page, 'aim')
    const cdp = await page.context().newCDPSession(page), touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 195, y }] })
    await touch('touchStart', 480)
    for (let y = 500; y <= 660; y += 20) await touch('touchMove', y)
    await page.waitForTimeout(300)
    await page.screenshot({ path: `${out}/phone-aim.png` })
    await touch('touchEnd')
    await page.waitForTimeout(1300)
    await page.screenshot({ path: `${out}/phone-shot.png` })
  }
  if (job === 'duo') {
    const ann = await a.player('Ann'), room = await a.room(ann), bob = await a.player('Bob', { query: '?room=' + room }), cy = await a.player('Cy', { query: '?room=' + room, width: 640, height: 400 })
    await play(ann, 'golf', 'create')
    await bob.click('#arcade-invite .hot')
    await ann.locator('.seats').filter({ hasText: 'Bob' }).waitFor()
    await cy.click('#arcade-invite [data-go=refuse]').catch(() => {})
    await ann.click('[data-go=start]')
    await cy.keyboard.press('g'); await cy.click('.live button'); await cy.locator('body.gaming').waitFor({ state: 'attached' })
    const both = [ann, bob]
    let shots = 0
    const end = Date.now() + 75000
    while (shots < 4 && Date.now() < end) for (const p of both) {
      if (await p.evaluate(() => /Drag back/.test(document.querySelector('.golf .tip:not(.off)')?.textContent || ''))) {
        await p.bringToFront(); await pull(p, 0, 150, null, 200); shots++
        await p.waitForTimeout(900)
        for (const [n, q] of [['ann', ann], ['bob', bob], ['cy', cy]]) await q.screenshot({ path: `${out}/duo-${n}.png` })
        await p.waitForTimeout(2500)
      } else await p.waitForTimeout(150)
    }
    assert.ok(shots >= 4, 'both players took turns')
    await bob.close()
    await ann.locator('#arcade-seats').filter({ hasText: '(bot)' }).waitFor()
    console.log('Two players took turns while a third watched; a leaver was covered by a bot.')
  }
  assert.deepEqual(a.errors, [])
  console.log(job, 'ok')
} finally {
  await a.close()
  rmdirSync(lock)
}
