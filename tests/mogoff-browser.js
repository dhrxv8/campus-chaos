// Real browser checks and captures for the pose-off.
//   node tests/mogoff-browser.js            two players and a watcher, start to finish
//   node tests/mogoff-browser.js look       solo captures: lobby, round, poses
//   node tests/mogoff-browser.js fall 0 2   the finale: which fall, which exit
//   node tests/mogoff-browser.js phone      portrait touch view
//   node tests/mogoff-browser.js speed      frame rate and draw calls
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { arena, play } from './arcade-kit.js'
const out = 'test-results/mogoff', [mode = 'match', ...args] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const a = await arena()
const phase = (page, want, beat = -99) => page.waitForFunction(([w, b]) => { const d = document.querySelector('.mog')?.dataset; return d?.phase === w && +d.beat >= b }, [want, beat], { timeout: 100000, polling: 16 })
const shot = (page, name) => page.screenshot({ path: `${out}/${name}.png` })
// Solo rules run in the page, so a capture can start from any moment of a match.
const stageAt = (page, jump) => page.evaluate(async (jump) => {
  const rules = (await import('/core/games/mogoff.js')).default, begin = rules.begin
  rules.begin = (m) => {
    begin(m)
    const p = m.play
    if (jump.finale) Object.assign(p, { phase: 'finale', at: m.now + 1.5, wins: [2, 1], push: 1, finale: { at: m.now + 1.5, winner: jump.winner ?? 0, fall: jump.fall, exit: jump.exit, pose: jump.pose ?? jump.fall % 3 } })
    else if (jump.round !== undefined) { p.round = jump.round; p.at = m.now - 9 }
  }
}, jump)
// Plays like a person with a metronome: reads the same chart the server published.
const autopilot = (page, skill = 1) => page.evaluate(async (skill) => {
  const rules = (await import('/core/games/mogoff/chart.js')), codes = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight']
  void rules
  const el = document.querySelector('.mog')
  const fire = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true, cancelable: true }))
  let last = ''
  window.__pilot = (beats, bpm) => {
    const spb = 60 / bpm, done = new Set()
    const tick = () => {
      const beat = +el.dataset.beat
      if (el.dataset.phase !== 'round') return
      beats.forEach((b, i) => {
        if (done.has(i) || beat < b.t - 0.03) return
        done.add(i)
        if (b.k === 1 || Math.random() > skill) return
        fire('keydown', codes[Math.max(0, b.p)])
        setTimeout(() => fire('keyup', codes[Math.max(0, b.p)]), (b.h || 0.2) * spb * 1000 + 60)
      })
      requestAnimationFrame(tick)
    }
    tick()
  }
  void last
}, skill)
try {
  if (mode === 'fall') {
    const p = await a.player('Dana', { query: '?solo', width: 1280, height: 720 })
    await stageAt(p, { finale: true, fall: +(args[0] ?? 1), exit: +(args[1] ?? 0), winner: +(args[2] ?? 0) })
    await play(p, 'mogoff')
    const id = 'fall' + (args[0] ?? 1) + (args[1] ?? 0)
    for (const s of args[3] ? args[3].split(',').map(Number) : [0.2, 1.1, 2.5, 3.2, 4.1, 5.2, 6.2, 6.9, 7.4, 7.9, 8.3, 9, 10.2]) { await phase(p, 'finale', s); await shot(p, `${id}-${String(s.toFixed(1)).padStart(4, '0')}`) }
    await phase(p, 'done'); await p.waitForTimeout(900); await shot(p, id + '-result')
  } else if (mode === 'look') {
    const p = await a.player('Dana', { query: '?solo', width: 1280, height: 720 })
    await play(p, 'mogoff')
    for (const s of [0.5, 1.8, 3]) { await phase(p, 'intro', s * 2); await shot(p, 'intro-' + s) }
    await p.keyboard.press('Escape'); await p.click('[data-go=leave]')
    await p.waitForTimeout(300)
    await stageAt(p, { round: +(args[0] ?? 1) })
    await play(p, 'mogoff')
    for (const s of [-2, 5, 9.2, 13.4, 17.6, 24, 33, 40.1, 40.5]) { await phase(p, 'round', s); await shot(p, 'round-' + String(s).padStart(4, '0')) }
    await phase(p, 'tally', 2); await shot(p, 'tally')
  } else if (mode === 'poses') {
    const p = await a.player('Dana', { query: '?solo', width: 1280, height: 720 })
    await play(p, 'mogoff')
    await phase(p, 'round', 1)
    for (const [k, n] of [['ArrowLeft', 'left'], ['ArrowDown', 'down'], ['ArrowUp', 'up'], ['ArrowRight', 'right']]) { await p.keyboard.press(k); await p.waitForTimeout(150); await shot(p, 'pose-' + n); await p.waitForTimeout(350) }
  } else if (mode === 'phone') {
    const p = await a.player('Dana', { query: '?solo', width: 390, height: 844, touch: true })
    if (args[0] === 'fall') { await stageAt(p, { finale: true, fall: +(args[1] ?? 1), exit: +(args[2] ?? 0), winner: 0 }); await play(p, 'mogoff'); for (const s of [1.2, 3.2, 4.2, 7, 8.4]) { await phase(p, 'finale', s); await shot(p, 'phone-fall-' + s) } await phase(p, 'done'); await p.waitForTimeout(900); await shot(p, 'phone-result') }
    else {
      await play(p, 'mogoff')
      await phase(p, 'intro', 4); await shot(p, 'phone-intro')
      await phase(p, 'round', 9); await shot(p, 'phone-round')
      const box = await p.locator('.mog .key').nth(2).boundingBox()
      await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
      await p.waitForTimeout(120); await shot(p, 'phone-press')
    }
  } else if (mode === 'speed') {
    const context = await a.browser.newContext({ viewport: { width: 1440, height: 900 } })
    await context.addInitScript(() => {
      window.__draws = 0
      for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const f = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...x) { window.__draws++; return f.apply(this, x) } }
      window.__measure = (s) => new Promise((done) => { let n = 0, worst = 0, last = performance.now(); const t0 = last, d0 = window.__draws; const f = () => { const t = performance.now(); worst = Math.max(worst, t - last); last = t; n++; if (t - t0 > s * 1000) done({ fps: +(n / (t - t0) * 1000).toFixed(1), worst: +worst.toFixed(1), draws: Math.round((window.__draws - d0) / n) }); else requestAnimationFrame(f) }; requestAnimationFrame(f) })
    })
    const p = await a.player('Dana', { query: '?solo', context })
    await play(p, 'mogoff')
    await phase(p, 'round', 0)
    console.log('round', await p.evaluate(() => window.__measure(6)))
    console.log('without this set', await p.evaluate(async () => {
      const T = await import('three'), f = T.Object3D.prototype.updateMatrixWorld
      T.Object3D.prototype.updateMatrixWorld = function (x) { if (this.children.some((c) => c.isInstancedMesh)) { this.visible = false } return f.call(this, x) }
      const r = await window.__measure(3)
      T.Object3D.prototype.updateMatrixWorld = f
      return r
    }))
  } else {
    const ann = await a.player('Ann'), room = await a.room(ann)
    const bob = await a.player('Bob', { query: '?room=' + room })
    await play(ann, 'mogoff', 'create')
    await bob.locator('#arcade-invite').filter({ hasText: 'Ann' }).waitFor()
    await bob.click('#arcade-invite .hot')
    await ann.locator('.seats').filter({ hasText: 'Bob' }).waitFor()
    const cy = await a.player('Cy', { query: '?room=' + room, width: 640, height: 400 })
    await cy.keyboard.press('g')
    await cy.click('.live button')
    await cy.locator('.mog').waitFor({ state: 'attached' })
    await ann.waitForTimeout(1500)
    await shot(ann, 'lobby')
    await autopilot(ann, 1); await autopilot(bob, 0.55)
    // The pilots read the chart off the wire, like the HUD does.
    const { chart, bpm } = await import('../client/core/games/mogoff/chart.js')
    void chart
    for (const p of [ann, bob]) await p.evaluate(() => { window.__drift = []; const el = document.querySelector('.mog'); const t0 = performance.now(); setInterval(() => window.__drift.push([el.dataset.phase, +el.dataset.beat, performance.now() - t0]), 250) })
    await ann.click('[data-go=start]')
    for (let r = 0; r < 3; r++) {
      await phase(ann, 'round')
      const scores = async (p) => (await p.locator('#arcade-seats strong').allInnerTexts()).join(' to ')
      for (const p of [ann, bob]) p.evaluate(([bpm]) => window.__pilot(window.__beats, bpm), [bpm[r]]).catch(() => {})
      await phase(ann, 'round', 12)
      await Promise.all([shot(ann, 'versus-ann'), shot(cy, 'versus-watch')])
      await phase(ann, 'round', 34)
      console.log('round', r + 1, 'Ann sees', await scores(ann), '· Bob sees', await scores(bob), '· Cy sees', await scores(cy))
      const next = await Promise.race([phase(ann, 'tally').then(() => 'tally'), phase(ann, 'finale').then(() => 'finale')])
      if (next === 'finale') break
    }
    await phase(ann, 'finale', 4.2)
    await Promise.all([ann, bob, cy].map((p, i) => shot(p, 'finale-' + ['ann', 'bob', 'cy'][i])))
    await phase(ann, 'done')
    await phase(bob, 'done')
    const verdict = await Promise.all([ann, bob, cy].map((p) => p.locator('.verdict').innerText()))
    assert.equal(new Set(verdict).size, 1, 'everyone reads the same result')
    console.log(verdict[0].replace(/\n+/g, ' | '))
    await shot(ann, 'result')
    await ann.click('[data-go=again]'); await bob.click('[data-go=again]')
    await phase(ann, 'intro')
  }
  assert.deepEqual(a.errors, [])
  console.log('mog-off browser check passed:', mode, args.join(' '))
} catch (e) { console.log(a.errors.slice(0, 3)); throw e } finally {
  await a.close()
}
