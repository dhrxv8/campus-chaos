// Two people play Couch Commute from the missions menu to the result: node tests/couch-browser.js
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { arena } from './arcade-kit.js'
import { paint } from './no-gpu.js'
const out = 'test-results/couch', wait = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(out, { recursive: true })
const a = await arena({ inside: true, light: true })
let failed = 1
try {
  const size = { width: 720, height: 450 }
  const ann = await a.player('Ann', size), room = await a.room(ann), bob = await a.player('Bob', { ...size, query: '?room=' + room })
  const pages = [ann, bob], { g } = a.hub.rooms.get(room), guests = [...g.players.values()]
  const both = (does) => Promise.all(pages.map(does))
  // Ann starts a crew from the missions menu and Bob joins it there.
  await ann.keyboard.press('j')
  await ann.click('[data-do="start:6"]')
  await ann.locator('#crew').filter({ hasText: 'Crew 1/4' }).waitFor()
  await wait(500) // The menu lists the crews it knows about when it opens.
  await bob.keyboard.press('j')
  await bob.click('[data-do^="joinTask:"]')
  await ann.locator('#crew').filter({ hasText: 'Crew 2/4' }).waitFor()
  await bob.locator('#crew').filter({ hasText: 'Crew 2/4' }).waitFor()
  const r = g.runs.get(guests[0].task.id)
  await ann.keyboard.press('Space')
  await bob.locator('#crew').filter({ hasText: 'Couch Commute' }).waitFor()
  assert.equal(r.bots.length, 0, 'two people need no classmates')
  const start = Date.now(), seen = new Set(), walking = [false, false], cash = guests.map((p) => p.cash)
  const walk = (on) => both(async (page, i) => {
    if (walking[i] === on) return
    walking[i] = on
    await page.keyboard[on ? 'down' : 'up']('w')
  })
  let braced = null
  while (!r.over) {
    assert.ok(Date.now() - start < 400000, 'too slow, stuck at ' + r.stage)
    assert.deepEqual(a.drops, [], 'nobody lost the connection')
    if (!seen.has(r.stage)) {
      seen.add(r.stage)
      console.log(((Date.now() - start) / 1000).toFixed(0) + ' s:', r.stage)
      if (r.stage !== 'over') both((p, i) => paint(p, `${out}/${r.stage}-${i}.png`)).catch(() => {})
    }
    const empty = guests.map((p) => !p.carrying)
    if (r.stage !== 'in' && empty.includes(true)) {
      await walk(false)
      await both((p, i) => empty[i] && p.keyboard.press('e'))
      await wait(300)
      continue
    }
    if (r.stage === 'carry') {
      await walk(true)
      const near = r.walkers.find((q) => !q.hit && r.couch.y - q.y < 3.5 && q.y < r.couch.y)
      if (near && near !== braced) { braced = near; await both((p) => p.keyboard.press('Space')) }
    } else {
      await walk(false)
      const ready = r.stage === 'steps' ? !(r.rest > r.elapsed) : r.stage === 'door' && Math.abs(r.couch.tilt) > 0.33 && !(r.rest > r.elapsed)
      if (ready && !r.pull) { await both((p) => p.keyboard.press('Space')); await wait(120) }
    }
    await wait(40)
  }
  await walk(false)
  const said = await both(async (p) => { await p.locator('#dialog[open]').waitFor(); return p.locator('#content').innerText() })
  await both((p, i) => paint(p, `${out}/result-${i}.png`))
  console.log(((Date.now() - start) / 1000).toFixed(0) + ' s:', JSON.stringify(said[0]))
  for (const text of said) { assert.match(text, /Couch condition/); assert.doesNotMatch(text, /Outdoor Living Room/) }
  assert.ok(guests.every((p, i) => p.cash > cash[i]), 'both were paid')
  assert.deepEqual([...seen].slice(0, 5), ['carry', 'steps', 'door', 'in'].slice(0, seen.size))
  assert.deepEqual(a.drops, [])
  assert.deepEqual(a.errors, [])
  console.log('Two players carried the couch home: menu, joining, scooters, stairs, door and reward.')
  failed = 0
} catch (e) {
  console.error(e, 'Connections lost:', a.drops, 'Page errors:', a.errors)
} finally {
  await a.close()
  process.exit(failed) // The server's timers would keep this process alive.
}
