// Starts a private server and real browser players for mini game checks and captures.
// With `inside`, the server runs in this process, so a check can place players and read the
// server's side through `hub`. Everything a player does still goes through their own page.
// With `light`, a machine without a graphics card skips painting. Take pictures with `paint` then.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join as path } from 'node:path'
import { skipPainting } from './no-gpu.js'
async function host() {
  process.env.DATA_DIR = mkdtempSync(path(tmpdir(), 'chaos-'))
  const [{ serve }, { respond }] = await Promise.all([import('../server/socket.js'), import('../server/static.js')])
  const http = createServer(respond), hub = serve(http)
  http.listen(0, '127.0.0.1')
  await once(http, 'listening')
  return { hub, base: 'http://localhost:' + http.address().port }
}
export async function arena({ shots = false, inside = false, light = false } = {}) {
  const proc = !inside && spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0', DATA_DIR: mkdtempSync(path(tmpdir(), 'chaos-')) },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const { hub, base } = inside ? await host() : { base: (await once(proc.stdout, 'data'))[0].toString().match(/http:\/\/localhost:\d+/)[0] }
  const browser = await chromium.launch({
    args: ['--mute-audio', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required',
      ...(process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader'])],
  })
  const errors = [], drops = []
  return {
    base, browser, errors, drops, hub,
    // Each player has their own cookies, so seats and saves behave as they do for real guests.
    async player(name, { query = '', width = 1280, height = 800, touch = false, context, rejoin = false } = {}) {
      context ??= await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch })
      const page = await context.newPage()
      page.setDefaultTimeout(60000)
      // The checks are about play, not looks, and several players share one computer.
      if (!shots) await page.addInitScript(() => localStorage.getItem('cc:quality') || localStorage.setItem('cc:quality', 'low'))
      if (light) await skipPainting(page)
      // Why a connection ended: 1008 is the server's limit, 1006 is a cut or a missed heartbeat.
      await page.exposeFunction('dropped', (code, reason) => drops.push({ name, code, reason, at: new Date().toISOString() }))
      await page.addInitScript(() => {
        const Socket = window.WebSocket
        window.WebSocket = class extends Socket {
          constructor(...a) { super(...a); this.addEventListener('close', (e) => window.dropped(e.code, e.reason).catch(() => {})) }
        }
      })
      page.on('pageerror', (e) => errors.push(name + ': ' + (e.stack || e)))
      page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(name + ': ' + m.text()) })
      const url = new URL('/' + query, base)
      url.searchParams.set('muted', '')
      await page.goto(url.href)
      await page.locator('body.three').waitFor({ state: 'attached' })
      if (!query.includes('room=') && (await page.locator('#bypass').isVisible())) await page.click('#bypass')
      await page.locator('#nick').fill(name)
      await page.click('#play')
      // A returning player may already be inside the game, where the campus button is hidden.
      await page.locator('#campus').filter({ hasText: query.includes('solo') ? 'Solo' : 'online' })
        .waitFor({ state: rejoin ? 'attached' : 'visible' })
      if (rejoin) await page.locator('body.gaming').waitFor({ state: 'attached' })
      await uncovered(page)
      return page
    },
    room: async (page) => (await page.locator('#campus').innerText()).split(' ')[0],
    async close() { await browser.close(); if (proc) proc.kill() },
  }
}
// The game takes no keys until the loading cover has gone.
export const uncovered = (page) => page.locator('#loading').waitFor({ state: 'hidden' })
// Opens the picker and starts one game. mode: 'solo' (bots) or 'create' (a lobby for friends).
export async function play(page, game, mode = 'solo') {
  await uncovered(page)
  await page.keyboard.press('g')
  await page.click(`[data-go="${mode}:${game}"]`)
  await page.locator('body.gaming').waitFor({ state: 'attached' })
}
