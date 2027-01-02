// Cup pong in a real browser. Run one part at a time: node tests/pong-browser.js looks|cups|phone|pair [folder]
// "looks", "cups" and "phone" run the solo campus on a stepped clock, so every picture is repeatable.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { arena, play } from './arcade-kit.js'
const part = process.argv[2] || 'looks', out = process.argv[3] || 'test-results/pong', only = process.argv[4]?.split(',')
mkdirSync(out, { recursive: true })
const a = await arena()
const quit = async (code) => { await a.close(); process.exit(code) }
process.on('SIGTERM', () => quit(1))
const guard = setTimeout(() => { console.log('Out of time', a.errors); quit(1) }, +(process.env.LIMIT || 110) * 1000)
const shot = (page, name) => page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 })
const wanted = (name) => !only || only.includes(name)

// Solo runs the rules in the page, so a test can reach the match without a debug hook in the game.
async function solo({ width = 1280, height = 720, touch = false, options = {}, seats } = {}) {
  const context = await a.browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
  await context.addInitScript(() => {
    let n = 0, drawn = 0
    const count = (P) => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = P[k]; P[k] = function (...x) { n++; return f.apply(this, x) } } }
    count(WebGL2RenderingContext.prototype)
    globalThis.calls = () => { drawn = n; n = 0; return drawn }
  })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => a.errors.push(e.stack || String(e)))
  page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) a.errors.push(m.text()) })
  await page.clock.install()
  await page.goto(a.base + '/?solo&quality=' + (process.env.QUALITY || 'medium'))
  await page.locator('body.three').waitFor({ state: 'attached' })
  if (await page.locator('#bypass').isVisible()) await page.click('#bypass')
  await page.locator('#nick').fill('Dhruv')
  await page.evaluate(async ({ options, seats }) => {
    // Scripts are served under a build name. Only the same address gives the game's own copy.
    const at = new URL('.', document.querySelector('script[src$="main.js"]').src).href
    const rules = (await import(at + 'core/games/pong.js')).default, table = await import(at + 'core/games/pong/table.js'), { rng } = await import(at + 'core/config.js'), begin = rules.begin
    rules.begin = function (m) {
      Object.assign(m.options, options)
      m.rand = rng(20)
      while (seats && m.seats.length < seats) m.seats.push({ id: null, bot: true, wins: 0, name: ['Office Hours', 'Free Pizza Guy', 'Dorm RA Greg'][m.seats.length % 3], style: { look: m.seats.length, outfit: m.seats.length + 2, hair: 3, hat: 2, skin: m.seats.length } })
      begin.call(rules, m)
      globalThis.table = m
      globalThis.rules = rules
    }
    // Makes seat s throw a clean ball at a cup of the given kind, or at nothing.
    globalThis.cheat = (s, kind, { bounce = false, off = [0, 0] } = {}) => {
      const m = globalThis.table, foe = 1 - (s % 2), list = m.play.cups[foe], chef = m.memo.chef[foe]
      const i = list.findIndex((c, i) => c[3] && (kind === 'any' || (kind === 'chef' ? i === chef : i !== chef && c[2] === kind)))
      if (m.play.seat !== s) { m.play.stage = 'aim'; m.play.seat = s; m.play.team = s % 2; m.play.id++; m.play.since = m.now; m.play.jitter = -1; m.memo.queue = [s]; m.clock(s, 12) }
      const from = table.spot(s, m.seats.length), a = table.solve(from, s % 2, [list[i][0] + off[0], list[i][1] + off[1]], bounce), w = table.sway(m.now - m.play.since, m.play.id, m.play.jitter === s)
      m.skipSwat = true
      rules.act(m, s, { type: 'throw', x: a.x - w.x, p: a.p - w.p, at: m.now })
      return m.play.shot
    }
  }, { options, seats })
  await page.click('#play')
  await page.locator('#campus').filter({ hasText: 'Solo' }).waitFor()
  await play(page, 'pong')
  await page.waitForTimeout(400)
  await page.clock.pauseAt(new Date(Date.now() + 1500))
  const step = async (ms) => { for (let left = ms; left > 0; left -= 100) await page.clock.runFor(Math.min(100, left)) }
  return { page, step }
}
const hold = (page) => page.evaluate(() => { const m = globalThis.table; m.seats.forEach((s) => { s.wasBot ??= s.bot; s.bot = false }); m.turn && (m.turn.until = m.now + 600) })
const say = async (label, page) => console.log(label, await page.evaluate(() => JSON.stringify({ calls: globalThis.calls(), stage: globalThis.table?.play.stage, hits: globalThis.table?.play.shot?.hits.map((h) => h.slice(0, 3).join()) })))

try {
  if (part === 'looks' || part === 'cups') {
    const { page, step } = await solo({ options: { cups: 1 }, seats: part === 'cups' ? 4 : 2 })
    await hold(page)
    await page.evaluate(() => { const m = globalThis.table; if (m.play.seat !== 0) { m.play.seat = 0; m.play.team = 0; m.memo.queue = [0] } m.turn = { seat: 0, until: m.now + 600 } })
    await step(1800)
    if (part === 'looks') {
      await shot(page, 'ready')
      await page.mouse.move(640, 380)
      await page.mouse.down()
      await page.mouse.move(655, 480, { steps: 3 })
      await page.mouse.move(650, 562, { steps: 3 })
      await step(500)
      await shot(page, 'aim')
      await page.evaluate(() => globalThis.calls())
      await step(100)
      await say('aim, 6 frames:', page)
      await page.mouse.up()
      await step(500)
      await shot(page, 'flight')
      await step(400)
      await shot(page, 'flight2')
      await step(4500)
      await page.evaluate(() => { const m = globalThis.table; if (m.play.stage === 'aim' && m.play.seat !== 1) { m.play.seat = 1; m.play.team = 1; m.memo.queue = [1] } })
      await step(900)
      await shot(page, 'guard')
    } else {
      for (const [name, kind, opt] of [['energy', 0], ['soup', 1], ['bounce', 1, { bounce: true }], ['chef', 'chef'], ['rattle', 'any', { off: [0.05, 0.04] }]]) {
        if (!wanted(name)) continue
        const s = await page.evaluate(([kind, opt]) => globalThis.cheat(0, kind, opt), [kind, opt])
        await step(300 + (s.end + (s.slow ? (s.slow[1] - s.slow[0]) * 2.33 : 0)) * 1000 - 120)
        await shot(page, name + '1')
        await step(name === 'chef' ? 900 : 350)
        await shot(page, name + '2')
        await step(name === 'chef' ? 700 : 850)
        await shot(page, name + '3')
        await say(name, page)
        await page.evaluate(() => { const m = globalThis.table; m.memo.next = m.now + 0.1 })
        await step(500)
        await hold(page)
      }
      if (wanted('results')) {
        await page.evaluate(() => { const m = globalThis.table; m.play.cups[1] = m.play.cups[1].map((c, i) => [c[0], c[1], i ? c[2] : 1, i ? 0 : 1]); m.memo.chef = [-1, -1]; m.play.redeem = -1; m.memo.sunk = new Set(); globalThis.cheat(0, 'any') })
        await step(1500)
        await shot(page, 'final')
        await page.evaluate(() => { const m = globalThis.table; m.play.redeem = 1 })
        await step(5200)
        await shot(page, 'results')
      }
    }
  }
  if (part === 'phone') {
    const { page, step } = await solo({ width: 390, height: 844, touch: true })
    await hold(page)
    await page.evaluate(() => { const m = globalThis.table; m.play.seat = 0; m.play.team = 0; m.memo.queue = [0]; m.turn = { seat: 0, until: m.now + 600 } })
    await step(1800)
    await shot(page, 'phone-ready')
    const cdp = await page.context().newCDPSession(page), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
    await touch('touchStart', 195, 480)
    await touch('touchMove', 200, 560)
    await touch('touchMove', 198, 660)
    await step(400)
    await shot(page, 'phone-aim')
    await touch('touchEnd')
    await step(700)
    assert.equal(await page.evaluate(() => globalThis.table.play.stage), 'fly', 'a touch pull throws')
    await shot(page, 'phone-flight')
    await step(3500)
    await page.evaluate(() => { globalThis.cheat(1, 1, { bounce: true }) })
    await step(1750)
    await shot(page, 'phone-swat')
  }
  if (part === 'phone' || part === 'speed') {
    // Real clock: how fast does it draw, and what does a lobby look like?
    const page = await a.player('Dhruv', { width: 1280, height: 720 })
    await play(page, 'pong', 'create')
    await page.waitForTimeout(3500)
    await shot(page, 'lobby')
    await page.click('[data-go=start]')
    await page.waitForTimeout(3000)
    const fps = await page.evaluate(() => new Promise((done) => { let n = 0, from = performance.now(), worst = 0, last = from; const tick = (t) => { n++; worst = Math.max(worst, t - last); last = t; if (t - from > 6000) done({ fps: +((n * 1000) / (t - from)).toFixed(1), worst: Math.round(worst) }); else requestAnimationFrame(tick) }; requestAnimationFrame(tick) }))
    console.log('Frame rate over 6 s of play at 1280x720 medium:', JSON.stringify(fps))
    await shot(page, 'live')
  }
  if (part === 'pair') {
    // Two people on one server, a third watching. Real time, small windows.
    // A page can stop drawing, as a hidden tab does. Three campuses loading at once is too much for a small laptop.
    const sleep = (p) => p.evaluate(() => { const real = window.requestAnimationFrame.bind(window), held = []; window.requestAnimationFrame = (f) => held.push(f); window.wake = () => { window.requestAnimationFrame = real; held.splice(0).forEach((f) => real(f)) } })
    const wake = (p) => p.evaluate(() => window.wake())
    const size = { width: 480, height: 300, query: '?quality=low' }
    const ann = await a.player('Ann', size), room = await a.room(ann), more = { ...size, query: '?quality=low&room=' + room }
    await sleep(ann)
    const bob = await a.player('Bob', more)
    await sleep(bob)
    const cy = await a.player('Cy', more)
    await wake(ann)
    await wake(bob)
    await play(ann, 'pong', 'create')
    // The notice that a table opened is brief, and a busy machine can miss it. A direct invite can be sent again.
    for (let i = 0; !(await bob.locator('#arcade-invite .hot').isVisible()); i++) {
      if (i === 8) { await Promise.all([shot(ann, 'stuck-ann'), shot(bob, 'stuck-bob')]); throw new Error('Bob never saw an invite') }
      await ann.click('[data-go=roster]')
      await ann.locator('[data-go^="invite:"]').first().waitFor({ timeout: 5000 }).catch(() => {})
      const guest = ann.locator('.guest').filter({ hasText: 'Bob' }).locator('[data-go^="invite:"]')
      if (await guest.count()) await guest.click()
      await bob.locator('#arcade-invite .hot').waitFor({ timeout: 11000 }).catch(() => {})
    }
    await bob.click('#arcade-invite .hot')
    await ann.locator('.seats').filter({ hasText: 'Bob' }).waitFor()
    await shot(ann, 'lobby')
    await cy.keyboard.press('g')
    await ann.click('[data-go=start]')
    await cy.click('.live button')
    await cy.locator('body.gaming').waitFor({ state: 'attached' })
    const threw = { ann: 0, bob: 0 }, end = Date.now() + 60000
    while ((!threw.ann || !threw.bob) && Date.now() < end) for (const [name, page] of [['ann', ann], ['bob', bob]]) {
      if (!(await page.locator('.pong .foot.aiming').count())) continue
      await page.waitForTimeout(700)
      await page.keyboard.down('Space')
      await page.waitForTimeout(1400)
      await page.keyboard.up('Space')
      await page.locator('.pong .foot.aiming').waitFor({ state: 'detached' })
      threw[name]++
      if (threw[name] === 1) await Promise.all([shot(ann, name + '-throw-ann'), shot(bob, name + '-throw-bob'), shot(cy, name + '-throw-watch')])
    }
    assert.ok(threw.ann && threw.bob, 'both players threw')
    const racks = await Promise.all([ann, bob, cy].map((p) => p.locator('.pong .rack b').allInnerTexts()))
    console.log('Racks seen by Ann, Bob and the watcher:', JSON.stringify(racks))
    assert.deepEqual([...racks[0]].reverse(), racks[1])
    // Bob's tab stops drawing, as a hidden tab does, while Ann plays on. Then it comes back.
    await sleep(bob)
    await ann.waitForTimeout(32000)
    assert.ok(await ann.locator('.pong .foot').count(), 'the match goes on for Ann')
    await wake(bob)
    await bob.waitForTimeout(900)
    const after = await Promise.all([ann, bob].map((p) => p.locator('.pong .rack b').allInnerTexts()))
    console.log('After Bob slept 32 s:', JSON.stringify(after))
    await Promise.all([shot(ann, 'woke-ann'), shot(bob, 'woke-bob')])
    assert.deepEqual([...after[0]].reverse(), after[1])
  }
  assert.deepEqual(a.errors, [])
  console.log(part, 'passed')
} catch (e) {
  console.log(e, a.errors)
  process.exitCode = 1
} finally {
  clearTimeout(guard)
  await a.close()
}
