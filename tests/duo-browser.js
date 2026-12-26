// Two people play one whole match, first turn to rematch: node tests/duo-browser.js golf|pong
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { arena, play } from './arcade-kit.js'
const game = process.argv[2] || 'golf', out = 'test-results/duo'
mkdirSync(out, { recursive: true })
const a = await arena()
const guard = setTimeout(async () => { console.log('Out of time', a.errors); await a.close(); process.exit(1) }, 540000)
const turn = {
  golf: {
    up: (p) => p.evaluate(() => /Drag back/.test(document.querySelector('.golf .tip:not(.off)')?.textContent || '')),
    async go(p) {
      const { width, height } = p.viewportSize(), x = width / 2, y = height * 0.45
      await p.mouse.move(x, y); await p.mouse.down()
      for (let i = 1; i <= 5; i++) await p.mouse.move(x + (Math.random() - 0.5) * 12, y + (i * 130) / 5)
      await p.waitForTimeout(250); await p.mouse.up()
    },
  },
  pong: {
    up: (p) => p.locator('.pong .foot.aiming').count(),
    async go(p) { await p.waitForTimeout(300); await p.keyboard.down('Space'); await p.waitForTimeout(1000 + Math.random() * 700); await p.keyboard.up('Space') },
  },
}[game]
try {
  const size = { width: 720, height: 450, query: '?quality=low' }
  const ann = await a.player('Ann', size), room = await a.room(ann), bob = await a.player('Bob', { ...size, query: '?quality=low&room=' + room })
  await play(ann, game, 'create')
  await ann.locator('.guest').filter({ hasText: 'Bob' }).locator('[data-go^="invite:"]').click()
  await bob.locator('#arcade-invite').filter({ hasText: 'wants you in' }).waitFor()
  await bob.click('#arcade-invite .hot')
  await ann.locator('.seats').filter({ hasText: 'Bob' }).waitFor()
  await ann.click('[data-go=start]')
  const went = [0, 0], both = [ann, bob], t0 = Date.now()
  while (!(await ann.locator('.places').count())) for (const [i, p] of both.entries()) {
    if (await turn.up(p)) {
      await p.bringToFront(); await turn.go(p); went[i]++
      if (went[i] === 2) { await p.waitForTimeout(700); await ann.screenshot({ path: `${out}/${game}-${i}-ann.png` }); await bob.screenshot({ path: `${out}/${game}-${i}-bob.png` }) }
      await p.waitForTimeout(600)
    } else await p.waitForTimeout(120)
  }
  await bob.locator('.places').waitFor()
  const [x, y] = await Promise.all(both.map((p) => p.locator('.verdict').innerText()))
  assert.equal(x, y, 'both see the same result')
  assert.deepEqual(...(await Promise.all(both.map((p) => p.locator('.places').innerText()))))
  assert.ok(went[0] > 1 && went[1] > 1, 'both really played')
  assert.equal(await ann.locator('#arcade-seats').filter({ hasText: '(bot)' }).count(), 0)
  await ann.screenshot({ path: `${out}/${game}-end.png` })
  console.log(game, 'turns', went, 'seconds', Math.round((Date.now() - t0) / 1000), JSON.stringify(x))
  await ann.click('[data-go=again]'); await bob.click('[data-go=again]')
  await ann.locator('#arcade-seats > div').nth(1).waitFor({ timeout: 6000 })
  await ann.keyboard.press('Escape'); await ann.click('[data-go=leave]')
  await bob.locator('#arcade-seats').filter({ hasText: '(bot)' }).waitFor()
  assert.deepEqual(a.errors, [])
  console.log(game, 'passed: invite, whole match, same result, rematch, leave')
} finally { clearTimeout(guard); await a.close() }
