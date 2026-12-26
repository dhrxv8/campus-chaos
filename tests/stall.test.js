import { test } from 'node:test'
import assert from 'node:assert/strict'
import { patience } from '../client/network.js'
import { allowance } from '../server/allowance.js'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const block = (ms) => { for (const end = Date.now() + ms; Date.now() < end; ); }
test('a page that froze still hears the answer that was waiting', async () => {
  let gaveUp = false
  const enough = patience(0.3, () => (gaveUp = true), 50)
  setImmediate(enough)
  block(700)
  await wait(400)
  assert.equal(gaveUp, false)
})
test('a silent server is still given up on', async () => {
  let gaveUp = false
  patience(0.2, () => (gaveUp = true), 50)
  await wait(900)
  assert.equal(gaveUp, true)
})
test('movement that piled up during a stall is skipped, a real flood is not tolerated', () => {
  const spend = allowance(0)
  for (let ms = 50; ms < 60000; ms += 50) assert.equal(spend(ms), 'ok')
  const lump = Array.from({ length: 300 }, () => spend(75000))
  assert.ok(lump.includes('late') && !lump.includes('flood'))
  assert.equal(spend(90000), 'ok')
  let last
  for (let i = 0; i < 1000; i++) last = spend(90001)
  assert.equal(last, 'flood')
})
