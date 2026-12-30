// Optional live check that the voice effects leave voice chat alone. Two real browsers, fake microphones.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const data = mkdtempSync(tmpdir() + '/campus-voice-')
process.env.DATA_DIR = data
const { respond } = await import('../server/static.js'), { serve } = await import('../server/socket.js')
const http = createServer(respond), hub = serve(http)
await new Promise((r) => http.listen(0, '127.0.0.1', r))
const url = 'http://localhost:' + http.address().port
const shots = process.env.SHOTS, step = (...t) => console.log('·', ...t)
const session = (name) => [...hub.rooms.values()].flatMap((r) => [...r.clients.values()].map((s) => ({ ...s, g: r.g }))).find((s) => s.p.name === name)
let browser, code = 1
try {
  browser = await chromium.launch({ args: ['--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--use-angle=metal', '--ignore-gpu-blocklist'] })
  const errors = []
  const join = async (name, link, flat) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    await ctx.addInitScript((flat) => {
      if (flat) {
        const get = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : get.call(this, kind, ...rest) }
      }
      // Listen to exactly what reaches the speakers from the other player.
      const connect = AudioNode.prototype.connect, Peer = window.RTCPeerConnection
      window.calls = 0
      window.RTCPeerConnection = class extends Peer { constructor(...a) { super(...a); window.calls++ } }
      AudioNode.prototype.connect = function (to, ...rest) {
        if (this instanceof StereoPannerNode) {
          const ear = this.context.createAnalyser()
          ear.fftSize = 4096
          ear.smoothingTimeConstant = 0
          connect.call(to, ear)
          window.ear = ear
        }
        return connect.call(this, to, ...rest)
      }
      // The strongest pitch and level heard over a couple of seconds.
      window.hear = async (ms = 2500) => {
        const f = new Float32Array(2048), t = new Float32Array(4096), end = performance.now() + ms
        let hz = 0, best = -Infinity, peak = 0
        while (performance.now() < end) {
          window.ear.getFloatFrequencyData(f)
          window.ear.getFloatTimeDomainData(t)
          for (const v of t) peak = Math.max(peak, Math.abs(v))
          for (let i = 4; i < f.length; i++) if (f[i] > best) { best = f[i]; hz = (i * window.ear.context.sampleRate) / 4096 }
          await new Promise((r) => setTimeout(r, 40))
        }
        return { hz: Math.round(hz), peak: +peak.toFixed(3) }
      }
    }, flat)
    const page = await ctx.newPage()
    page.setDefaultTimeout(30000)
    page.on('pageerror', (e) => errors.push(name + ': ' + e.stack))
    await page.goto(link + (link.includes('?') ? '&' : '?') + 'muted')
    if (await page.locator('#bypass').isVisible()) await page.click('#bypass')
    await page.fill('#nick', name)
    await page.click('#play')
    await page.locator('#campus').filter({ hasText: 'online' }).waitFor({ state: 'attached' })
    return page
  }
  const a = await join('Alex', url), room = (await a.locator('#campus').textContent()).split(' ')[0]
  const b = await join('Blake', url + '/?room=' + room, true)
  for (const p of [a, b]) {
    await p.click('#voice')
    await p.click('[data-do=enable]')
  }
  for (const p of [a, b]) await p.locator('#mode').filter({ hasText: 'Hold V · 1' }).waitFor()
  const hear = () => b.evaluate(() => window.hear()), quiet = 0.01
  await b.waitForTimeout(1500)
  assert.ok((await hear()).peak < quiet, 'nothing before V')
  await a.keyboard.down('v')
  await b.waitForTimeout(500)
  const plain = await hear()
  step('normal voice', JSON.stringify(plain))
  assert.ok(plain.peak > quiet)

  const { g, p: alex } = session('Alex'), blake = session('Blake').p
  const { inhale } = await import('../client/core/surprises.js')
  inhale(g, alex)
  await b.waitForTimeout(500)
  const high = await hear()
  step('helium voice', JSON.stringify(high), 'pitch x' + (high.hz / plain.hz).toFixed(2))
  assert.ok(high.hz / plain.hz > 1.4 && high.hz / plain.hz < 1.8)
  assert.ok(high.peak > plain.peak * 0.4)
  await a.keyboard.press('m')
  await b.waitForTimeout(500)
  assert.ok((await hear()).peak < quiet, 'mute wins over helium')
  await a.keyboard.press('m')
  await b.waitForTimeout(500)
  assert.ok((await hear()).peak > quiet, 'and comes back')
  await a.keyboard.up('v')
  await b.waitForTimeout(500)
  assert.ok((await hear()).peak < quiet, 'letting go of V is silent')
  step('mute and push to talk work while squeaky')
  await a.keyboard.down('v')
  g.phone.handsets.get(alex.id).helium = g.time + 0.1
  await b.waitForTimeout(700)
  const after = await hear()
  step('after it wears off', JSON.stringify(after))
  assert.ok(Math.abs(after.hz - plain.hz) < plain.hz * 0.06)
  await a.keyboard.up('v')

  // Library. The fake microphone beeps in short bursts, so hold the meter up by hand for the picture.
  const { sites } = await import('../client/core/world.js')
  for (const p of [alex, blake]) Object.assign(p, { zone: 'hayden', x: sites.hayden.x + (p === blake ? 1.5 : 0), y: sites.hayden.y + 0.25 })
  await a.locator('#shush').waitFor()
  await a.locator('#shush b').filter({ hasText: 'Silent. Suspicious.' }).waitFor()
  await a.keyboard.down('v')
  await a.waitForFunction(() => document.querySelector('#shush b').textContent !== 'Silent. Suspicious.')
  step('shush meter reacts:', await a.locator('#shush b').textContent())
  const { loud } = await import('../client/core/surprises.js')
  g.phone.handsets.get(alex.id).surprised = undefined // any earlier surprise would keep the librarian quiet
  loud(g, alex)
  await b.locator('#feed').filter({ hasText: 'Librarian' }).waitFor()
  assert.ok((await hear()).peak > quiet, 'voice still works in the library')
  if (shots) await a.screenshot({ path: shots + '/library.png' })
  for (let i = 0; i < 2; i++) { g.phone.handsets.get(alex.id).shush.next = 0; loud(g, alex) }
  await a.keyboard.up('v')
  await a.locator('#shush').waitFor({ state: 'hidden' })
  assert.equal(alex.zone, '')
  step('three warnings, then outside')
  Object.assign(blake, { zone: '', x: alex.x + 1, y: alex.y })
  assert.deepEqual([await a.evaluate(() => window.calls), await b.evaluate(() => window.calls)].map((n) => n <= 2), [true, true], 'effects never redial')

  // Storm, started from the phone.
  for (const h of g.phone.handsets.values()) h.surprised = undefined
  await a.locator('#phone').count()
  await a.keyboard.press('t')
  await a.waitForTimeout(400)
  if (shots) await a.screenshot({ path: shots + '/home.png' })
  await a.click('#phone [data-tap="open:mail"]')
  await a.click('#phone [data-tap="do:mailAll:0"]')
  await b.locator('#ping').filter({ hasText: 'Whose scooter' }).waitFor()
  await a.waitForTimeout(9000)
  await a.click('#phone [data-tap="do:mailReply:0"]')
  await a.locator('#ph-body').filter({ hasText: 'Please stop replying all.' }).waitFor()
  await a.waitForTimeout(2500)
  if (shots) await a.screenshot({ path: shots + '/storm.png' })
  if (shots) await b.screenshot({ path: shots + '/storm-other.png' })
  step('reply-all storm reaches both phones')
  assert.deepEqual(errors, [])
  console.log('Voice chat, helium, the library and the storm passed.')
  code = 0
} catch (e) {
  console.log('FAIL', e.stack.slice(0, 1200))
} finally {
  await browser?.close()
  rmSync(data, { recursive: true, force: true })
  process.exit(code)
}
