// Isolated, muted rendering and settings check. Performance is measured on this
// particular device. It is not a minimum-spec guarantee.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { arena } from './arcade-kit.js'
import { sites } from '../client/core/world.js'
import { DAY } from '../client/core/config.js'

const out = 'test-results/graphics'
mkdirSync(out, { recursive: true })
const run = await arena({ shots: true, inside: true })
let code = 1, page
try {
  page = await run.browser.newPage({ viewport: { width: 1920, height: 1080 } })
  page.setDefaultTimeout(45000)
  const cdp = await page.context().newCDPSession(page)
  page.on('pageerror', err => run.errors.push(err.message))
  page.on('console', msg => { if (msg.type() === 'error') run.errors.push(msg.text().slice(0, 300)) })
  page.on('response', response => { if (response.status() >= 400) run.errors.push([response.status(), response.url()]) })
  page.on('requestfailed', r => { if (!r.failure().errorText.includes('ABORTED')) run.errors.push([r.url(), r.failure().errorText]) })
  const ready = async () => {
    await page.locator('body.three').waitFor({ state: 'attached' })
    await page.locator('#loading').waitFor({ state: 'hidden' })
  }
  const shot = name => page.screenshot({ path: out + '/' + name + '.jpg', quality: 85 })
  const press = op => page.locator('dialog #content [data-do="' + op + '"]').click()
  const heap = async () => {
    await cdp.send('HeapProfiler.collectGarbage')
    return Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576)
  }
  const then = Date.now()
  await page.goto(run.base + '/?muted')
  await ready()
  console.log('First menu ms', Date.now() - then, await page.evaluate(() => {
    const gl = document.querySelector('#perspective').getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || gl.RENDERER)
  }))
  // Decode only in an offline context. Nothing connects to an output device.
  const durations = await page.evaluate(async () => {
    const { takes } = await import('/dialogue-takes.js')
    const ctx = new OfflineAudioContext(2, 1, 48000)
    const length = async clip => (await ctx.decodeAudioData(Uint8Array.from(atob(clip), c => c.charCodeAt(0)).buffer)).duration
    const speech = []
    for (const [bank, i] of takes.values()) speech.push(await length((await bank()).default[i]))
    const { palms } = await import('/voices/set.js')
    const decode = (c, encoded) => c.decodeAudioData(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)).buffer)
    const bed = await palms(ctx, decode)
    return { clips: speech.length, min: Math.min(...speech), max: Math.max(...speech), bed: Math.min(bed.buffer.duration, bed.to) - bed.from }
  })
  console.log('Decoded seconds', durations)
  assert.ok(durations.clips === 56 && durations.min > .2 && durations.bed >= 26)
  await page.click('#lobby [data-do=graphics]')
  await press('graphics:medium')
  await page.locator('#camera-sensitivity').press('ArrowRight')
  const sensitivity = await page.locator('#camera-sensitivity').inputValue()
  await press('meter')
  await page.reload()
  await ready()
  assert.equal(await page.evaluate(() => localStorage.getItem('cc:quality')), 'medium')
  await page.click('#lobby [data-do=graphics]')
  assert.equal(await page.locator('#camera-sensitivity').inputValue(), sensitivity)
  assert.equal(await page.locator('[data-do="graphics:medium"]').getAttribute('aria-pressed'), 'true')
  await shot('options')
  await press('close')
  await page.click('#walk')
  await page.locator('#campus').filter({ hasText: /online/ }).waitFor()
  await page.locator('#performance').waitFor()
  const [{ p, g }] = [...run.hub.rooms.values()].flatMap(r => [...r.clients.values()].map(({ p }) => ({ p, g: r.g })))
  const measure = async name => {
    await page.waitForTimeout(2500)
    const sample = await page.evaluate(async () => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      const start = await frame(), gaps = []
      let last = start
      while (last - start < 5000) {
        const now = await frame()
        gaps.push(now - last)
        last = now
      }
      gaps.sort((a, b) => a - b)
      const pct = q => +gaps[Math.floor(q * gaps.length)].toFixed(1)
      return { meter: document.querySelector('#performance').textContent, fps: +(1000 * gaps.length / (last - start)).toFixed(1), p50: pct(.5), p95: pct(.95) }
    })
    console.log(name, JSON.stringify({ ...sample, heapMiB: await heap() }))
    await shot(name)
  }
  for (const name of ['medium', 'low', 'high', 'medium']) {
    if (name === 'medium' && await page.evaluate(() => localStorage.getItem('cc:quality') === 'medium')) {
      await measure('medium')
      continue
    }
    await page.keyboard.press('Escape')
    await press('graphics')
    await press('graphics:' + name)
    await press('close')
    await measure(name === 'medium' ? 'return' : name)
  }
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(550)
  await page.keyboard.up('ArrowRight')
  await shot('orbit')
  await page.keyboard.press('h')
  for (const [id, hour] of [['mu', 21], ['STADS', 13]]) {
    Object.assign(p, { x: sites[id].x, y: sites[id].y })
    g.time = DAY * (hour - 7.2) / 24
    g.weather = { f: 79, rain: id === 'mu' ? .75 : 0, cloud: id === 'mu' ? 1 : 0, text: 'Rendering check' }
    await measure(id)
  }
  assert.deepEqual(run.errors, [])
  console.log('Graphics, camera settings, offline decoding, network and console passed')
  code = 0
} catch (e) {
  console.error(String(e.stack).slice(0, 750), run.errors.slice(0, 3))
  await page?.screenshot({ path: out + '/failure.jpg', timeout: 4000 }).catch(() => {})
} finally {
  await run.close()
  process.exit(code)
}
