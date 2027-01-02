// Captures the aura meter on a laptop and a phone. Run with: node tests/aura-browser.js
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { arena } from './arcade-kit.js'
const out = 'test-results/arcade'
mkdirSync(out, { recursive: true })
const a = await arena()
async function pose(p, name) {
  await p.locator('#aura').click()
  await p.getByRole('heading', { name: 'Aura journal' }).waitFor()
  await p.getByText('Hidden Tempe', { exact: true }).first().waitFor()
  await p.getByRole('button', { name: 'Close', exact: true }).click()
  for (const k of ['2', '3', '2', '6']) { await p.keyboard.press(k); await p.waitForTimeout(1500) }
  await p.screenshot({ path: `${out}/aura-${name}-farm.png` })
  await p.locator('#aura-pops strong').filter({ hasText: /\+[0-9,]+ Aura/ }).waitFor({ timeout: 9000 })
  await p.waitForTimeout(350)
  await p.screenshot({ path: `${out}/aura-${name}-pop.png` })
}
try {
  const laptop = await a.player('laptop')
  const room = await a.room(laptop)
  const phone = await a.player('phone', { query: '?room=' + room, width: 390, height: 844, touch: true })
  // Both players supply a nearby audience, independent of where pedestrians wander.
  await Promise.all([pose(laptop, 'laptop'), pose(phone, 'phone')])
  assert.deepEqual(a.errors, [])
  console.log('Aura meter passed.')
} finally { await a.close() }
