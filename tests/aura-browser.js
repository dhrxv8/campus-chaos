// Captures the aura meter on a laptop and a phone. Run with: node tests/aura-browser.js
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { arena } from './arcade-kit.js'
const out = 'test-results/arcade'
mkdirSync(out, { recursive: true })
const a = await arena()
async function pose(name, options) {
  const p = await a.player(name, options)
  for (const k of ['2', '3', '2', '6']) { await p.keyboard.press(k); await p.waitForTimeout(1500) }
  await p.screenshot({ path: `${out}/aura-${name}-farm.png` })
  await p.waitForFunction(() => document.querySelector('#aura-pops div'), null, { timeout: 9000 })
  await p.waitForTimeout(350)
  await p.screenshot({ path: `${out}/aura-${name}-pop.png` })
}
try {
  await Promise.all([pose('laptop'), pose('phone', { width: 390, height: 844, touch: true })])
  assert.deepEqual(a.errors, [])
  console.log('Aura meter passed.')
} finally { await a.close() }
