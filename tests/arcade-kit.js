// Starts a private server and real browser players for mini game checks and captures.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join as path } from 'node:path'
export async function arena({ shots = false } = {}) {
  const proc = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0', DATA_DIR: mkdtempSync(path(tmpdir(), 'chaos-')) },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const base = (await once(proc.stdout, 'data'))[0].toString().match(/http:\/\/localhost:\d+/)[0]
  const browser = await chromium.launch({
    args: ['--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required',
      ...(process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader'])],
  })
  const errors = []
  return {
    base, browser, errors,
    // Each player has their own cookies, so seats and saves behave as they do for real guests.
    async player(name, { query = '', width = 1280, height = 800, touch = false, context } = {}) {
      context ??= await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
      const page = await context.newPage()
      page.setDefaultTimeout(60000)
      // The checks are about play, not looks, and several players share one computer.
      if (!shots) await page.addInitScript(() => localStorage.getItem('cc:quality') || localStorage.setItem('cc:quality', 'low'))
      page.on('pageerror', (e) => errors.push(name + ': ' + (e.stack || e)))
      page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(name + ': ' + m.text()) })
      await page.goto(base + '/' + query)
      await page.locator('body.three').waitFor({ state: 'attached' })
      if (!query.includes('room=') && (await page.locator('#bypass').isVisible())) await page.click('#bypass')
      await page.locator('#nick').fill(name)
      await page.click('#play')
      await page.locator('#campus').filter({ hasText: query.includes('solo') ? 'Solo' : 'online' }).waitFor()
      return page
    },
    room: async (page) => (await page.locator('#campus').innerText()).split(' ')[0],
    async close() { await browser.close(); proc.kill() },
  }
}
// Opens the picker and starts one game. mode: 'solo' (bots) or 'create' (a lobby for friends).
export async function play(page, game, mode = 'solo') {
  await page.keyboard.press('g')
  await page.click(`[data-go="${mode}:${game}"]`)
  await page.locator('body.gaming').waitFor({ state: 'attached' })
}
