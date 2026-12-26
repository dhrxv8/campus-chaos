// Optional end-to-end check for a workstation with Chromium and permission to bind loopback.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { skipPainting } from './no-gpu.js'
const proc = spawn(process.execPath, ['server/index.js'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const started = await Promise.race([
    once(proc.stdout, 'data'),
    once(proc, 'exit').then(() => {
      throw Error('Game server could not start')
    }),
  ])
  const url = started[0].toString().match(/http:\/\/localhost:\d+/)[0]
  browser = await chromium.launch({
    args: [
      '--mute-audio',
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      // Software rendering is too slow for the timed walk, so use the GPU on a Mac.
      ...(process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader']),
    ],
  })
  const errors = []
  async function join(name, link) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 820 } })
    await skipPainting(page)
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (msg) => {
      if (msg.type() === 'error' && msg.text().includes('Shader')) errors.push(msg.text())
    })
    await page.goto(link)
    await page.locator('body.three').waitFor({ state: 'attached' })
    if (!link.includes('?room=')) await page.click('#bypass')
    await page.locator('#nick').fill(name)
    await page.click('#play')
    await page.locator('#campus').filter({ hasText: 'online' }).waitFor()
    return page
  }
  const a = await join('First', url),
    room = (await a.locator('#campus').innerText()).split(' ')[0]
  const b = await join('Second', url + '/?room=' + room)
  await a.keyboard.press('Enter')
  await a.locator('#message').fill('Are you there?')
  await a.keyboard.press('Enter')
  await b.locator('#feed').filter({ hasText: 'Are you there?' }).waitFor()
  for (const p of [a, b]) {
    await p.click('#voice')
    await p.click('[data-do=enable]')
  }
  for (const p of [a, b]) await p.locator('#mode').filter({ hasText: 'Hold V · 1' }).waitFor()
  await a.keyboard.down('v')
  await a.locator('#voice.live').waitFor()
  await a.keyboard.up('v')
  await a.keyboard.press('m')
  assert.match(await a.locator('#toast').textContent(), /muted/)
  await a.keyboard.press('j')
  await a.click('[data-do="start:0"]')
  await a.locator('#quest').waitFor()
  await a.keyboard.down('Shift')
  for (const [key,duration] of [['s',1870],['a',7500],['w',3200]]){
   await a.keyboard.down(key)
   await a.waitForTimeout(duration)
   await a.keyboard.up(key)
  }
  await a.keyboard.up('Shift')
  await a.locator('#heading').filter({ hasText: 'Attendance Legend' }).waitFor({timeout:4000})
  assert.deepEqual(errors, [])
  console.log('3D, two clients, text, fake microphones, remote streams and tutorial passed.')
} finally {
  await browser?.close()
  proc.kill()
}
