// Optional live check of the phone: three real browser clients, desktop and phone size.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const shots = process.env.SHOTS
const proc = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, HOST: '127.0.0.1', PORT: '0' }, stdio: ['ignore', 'pipe', 'inherit'] })
let browser
for (const sig of ['SIGTERM', 'SIGINT', 'SIGALRM']) process.on(sig, () => { proc.kill(); browser?.close().finally(() => process.exit(1)) })
const step = (t) => console.log('·', t)
try {
  const url = (await once(proc.stdout, 'data'))[0].toString().match(/http:\/\/localhost:\d+/)[0]
  browser = await chromium.launch({ args: ['--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--enable-unsafe-swiftshader', '--use-angle=metal', '--ignore-gpu-blocklist'] })
  const errors = []
  const shot = (p, name) => shots && p.screenshot({ path: shots + '/' + name + '.png' })
  async function join(name, { priv, small, link = url } = {}) {
    const ctx = await browser.newContext({ viewport: small ? { width: 390, height: 780 } : { width: 1280, height: 800 }, deviceScaleFactor: name === 'Alex' ? 2 : 1, hasTouch: !!small })
    // Three 3D clients on one computer: the extra ones use the flat view.
    if (name !== 'Alex')
      await ctx.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest) }
      })
    const page = await ctx.newPage()
    page.setDefaultTimeout(30000)
    page.on('pageerror', (e) => errors.push(name + ': ' + e.stack))
    await page.goto(link + (link.includes('?') ? '&' : '?') + 'muted')
    if (name === 'Alex') await page.locator('body.three').waitFor({ state: 'attached' })
    if (name === 'Alex') await page.click('#bypass')
    await page.locator('#nick').fill(name)
    if (priv) await page.click('label:has(#pickPrivate)')
    await shot(page, 'join-' + name)
    await page.click('#play')
    await page.locator('#campus').filter({ hasText: 'online' }).waitFor({ state: 'attached' })
    // The game takes no keys until the loading cover has gone.
    await page.locator('#loading').waitFor({ state: 'hidden' })
    return page
  }
  const tap = (p, id) => p.click(`#phone [data-tap="${id}"]`)
  const type = async (p, text) => { await p.locator('#ph-text').fill(text); await p.keyboard.press('Enter') }
  const body = (p, text) => p.locator('#ph-body').filter({ hasText: text }).waitFor({ timeout: 40000 })
  const home = async (p) => { if (!(await p.locator('#phone.up').count())) await p.keyboard.press('t'); await p.waitForTimeout(350); if ((await p.locator('#phone').getAttribute('data-app')) !== 'home') await tap(p, 'home') }

  const a = await join('Alex', { priv: true })
  assert.match(await a.locator('#campus').textContent(), /Private/)
  await a.locator('#ping').filter({ hasText: 'friend code' }).waitFor()
  await shot(a, '01-private-ping')
  await home(a)
  await a.waitForTimeout(400)
  await shot(a, '02-home')
  await tap(a, 'open:crew')
  await body(a, 'Friend code')
  const code = await a.locator('.ph-code b').innerText()
  step('private campus code ' + code)
  const b = await join('Blake')
  assert.match(await b.locator('#campus').textContent(), /Open/)
  await home(b)
  await tap(b, 'open:crew')
  await b.locator('#ph-code').fill(code.toLowerCase())
  await b.keyboard.press('Enter')
  await b.locator('#campus').filter({ hasText: 'Private' }).waitFor({ state: 'attached' })
  await body(b, 'Friend code')
  step('code typed in the phone moves you to the private campus')
  const c = await join('Casey', { small: true, link: url + '/?room=' + code })
  await c.locator('#campus').filter({ hasText: '3 online' }).waitFor({ state: 'attached' })
  step('invite link works at phone size')

  // Typing game keys inside the phone does nothing in the game.
  await a.locator('#ph-text').click()
  await a.keyboard.type('vmbt hello crew')
  assert.equal(await a.locator('#ph-text').inputValue(), 'vmbt hello crew')
  assert.equal(await a.locator('dialog[open]').count(), 0)
  await a.keyboard.press('Enter')
  await body(b, 'hello crew')
  await shot(a, '03-crew')
  step('crew chat')

  await home(a); await tap(a, 'open:yap')
  await body(a, 'Campus rumor')
  await type(a, 'the squirrel by Hayden has a landlord')
  await body(a, 'landlord')
  await home(b); await tap(b, 'open:yap'); await tap(b, 'sort:new')
  const yap = b.locator('.ph-yap', { hasText: 'landlord' })
  await yap.locator('[aria-label=Upvote]').click()
  await yap.locator('[aria-label=Replies]').click()
  await type(b, 'he raised my rent')
  await body(b, 'raised my rent')
  assert.doesNotMatch(await b.locator('#ph-body').innerText(), /Alex/)
  await a.waitForTimeout(400)
  await shot(a, '04-yap')
  await shot(b, '05-thread')
  step('yap, vote, anonymous reply')

  await home(b); await tap(b, 'open:dm')
  await b.locator('#ph-body .ph-row', { hasText: 'Alex' }).click()
  await type(b, 'bring tacos')
  await a.locator('#ping').filter({ hasText: 'bring tacos' }).waitFor()
  await a.click('#ping')
  await body(a, 'bring tacos')
  await type(a, 'define bring')
  await body(b, 'define bring')
  await shot(b, '06-dm')
  step('direct messages and tapping a banner')

  await home(a); await tap(a, 'open:party'); await tap(a, 'open:new')
  await a.locator('#ph-title').fill('Foam party (no foam)')
  await a.locator('#ph-site').selectOption('lake')
  await a.waitForTimeout(1500)
  assert.equal(await a.locator('#ph-site').inputValue(), 'lake')
  await shot(a, '07-host')
  await a.click('#ph-host .ph-go')
  await body(a, 'Foam party')
  await home(b); await tap(b, 'open:party'); await body(b, 'Foam party')
  await shot(b, '08-party')
  await b.locator('.ph-party .ph-go', { hasText: 'Teleport' }).click()
  await b.waitForTimeout(1500)
  await shot(b, '09-at-party')
  step('party hosted and teleported to')

  await home(a); await tap(a, 'open:call'); await tap(a, 'ring:patrol')
  await a.locator('[data-tap="why:squirrel"]').waitFor()
  await tap(a, 'why:squirrel')
  await a.waitForTimeout(2200)
  await shot(a, '10-call')
  await a.keyboard.press('Escape'); await a.keyboard.press('t')
  for (let i = 0; i < 9; i++) { await a.waitForTimeout(3000); await shot(a, '11-patrol-' + i) }
  step('patrol called')

  for (const [i, app] of ['map', 'friends', 'missions', 'boards', 'settings'].entries()) {
    await home(a); await tap(a, 'open:' + app); await a.waitForTimeout(700); await shot(a, 20 + i + '-' + app)
  }
  await tap(a, 'paper:2'); await home(a); await a.waitForTimeout(300); await shot(a, '26-neon')
  await c.click('#pocket'); await c.waitForTimeout(600); await shot(c, '30-small-home')
  await tap(c, 'open:crew'); await c.waitForTimeout(500); await shot(c, '31-small-crew')
  await tap(c, 'open:campus'); await tap(c, 'travel:open')
  await c.locator('#campus').filter({ hasText: 'Open' }).waitFor({ state: 'attached' })
  step('switching back to the open campus')

  // Crew voice reaches a friend who is far away.
  for (const p of [a, b]) {
    await p.evaluate(() => document.querySelector('#phone.up') && window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT', key: 't', bubbles: true })))
    await p.click('#voice'); await p.click('[data-do=enable]')
  }
  for (const p of [a, b]) await p.locator('#mode').filter({ hasText: '· 1' }).waitFor({ timeout: 40000 })
  step('crew voice linked at a distance')
  // Walking with the phone out.
  await home(a)
  const before = await a.locator('#campus').textContent()
  assert.ok(before)
  assert.deepEqual(errors, [])
  console.log('Phone live check passed.')
} catch (e) {
  for (const [i, p] of (browser?.contexts() || []).entries()) await p.pages()[0].screenshot({ path: (shots || '.') + '/fail-' + i + '.png' }).catch(() => {})
  throw e
} finally {
  await browser?.close()
  proc.kill()
}
