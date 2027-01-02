// What a player is told when the mic is refused, the server goes or the room is full: node tests/errors-browser.js
import assert from 'node:assert/strict'
import { arena, uncovered } from './arcade-kit.js'
const a = await arena({ inside: true, light: true })
let failed = 1
try {
  const page = await a.player('Sam', { width: 1280, height: 720 })
  const panel = async (heading) => {
    await page.locator('#heading').filter({ hasText: heading }).waitFor()
    return page.locator('#content').innerText()
  }
  await page.evaluate(() => (navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('no', 'NotAllowedError'))))
  await page.click('#voice')
  await page.click('[data-do="enable"]')
  assert.match(await panel('Your mic is off'), /Allow the microphone from the address bar, then press Voice again/)
  await page.click('#content [data-do="close"]')

  // The server goes: the socket drops and no new one can be opened.
  await page.evaluate(() => (window.WebSocket = class { constructor() { throw Error('down') } }))
  for (const room of a.hub.rooms.values()) for (const { ws } of room.clients.values()) ws.terminate()
  assert.match(await panel('Lost the server'), /solo campus/)
  // The panel waits to be answered, and offers the way back.
  await page.click('#content [data-do="quit"]')
  await uncovered(page)
  if (await page.locator('#bypass').isVisible()) await page.click('#bypass')
  await page.locator('#play').waitFor()

  a.hub.find = () => ({ text: 'Room full. Ask your friend to switch campuses.' })
  await page.click('#play')
  assert.match(await panel('You’re off campus'), /Room full/)
  await page.click('#content [data-do="close"]')
  await page.locator('#dialog').waitFor({ state: 'hidden' })
  assert.ok(await page.locator('#play').isVisible(), 'back on the title screen')
  assert.deepEqual(a.errors.filter((e) => !/down|WebSocket/.test(e)), [])
  console.log('Refused mic, lost server and full room each say what happened and what to press.')
  failed = 0
} catch (e) {
  console.error(e, 'Page errors:', a.errors)
} finally {
  await a.close()
  process.exit(failed) // The server's timers would keep this process alive.
}
