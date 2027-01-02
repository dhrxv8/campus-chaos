// Optional layout check for a workstation with Chromium. Opens the main screens on two desktops and a
// phone held both ways, and fails when a control is off screen, too small for a finger, covered by
// something else, or when a touch screen is shown a keyboard key.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { skipPainting } from './no-gpu.js'

const sizes = [['desktop 1440', 1440, 900, false], ['desktop 1280', 1280, 720, false], ['phone 390', 390, 844, true], ['phone 844', 844, 390, true]]
const only = process.env.LAYOUT?.split(',')

// Runs in the page. `scope` is the panel on top, or the whole page.
function audit({ scope, touch }) {
  const problems = [], seen = []
  const name = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.dataset.do ? '[' + el.dataset.do + ']' : '') + ' "' + (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 30) + '"'
  const shown = (el) => !el.closest('[hidden],[inert]') && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
  // The part of a box its scrolling parents let you see.
  const clip = (el) => {
    let { left, top, right, bottom } = el.getBoundingClientRect(), scrolled = false
    for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
      const s = getComputedStyle(up)
      if (s.overflowX === 'visible' && s.overflowY === 'visible') continue
      const r = up.getBoundingClientRect()
      if (top < r.top - 1 || bottom > r.bottom + 1 || left < r.left - 1 || right > r.right + 1) scrolled = true
      left = Math.max(left, r.left); top = Math.max(top, r.top); right = Math.min(right, r.right); bottom = Math.min(bottom, r.bottom)
    }
    return { left, top, right, bottom, scrolled }
  }
  const root = scope ? document.querySelector(scope) : document.body
  if (!root) return ['missing panel ' + scope]
  for (const el of root.querySelectorAll('button,a[href],select,input,[role=button],label:has(>input[type=radio]),label:has(>input[type=checkbox])')) {
    if (!shown(el) || getComputedStyle(el).pointerEvents === 'none') continue
    // Radios and checkboxes are pressed through their labels.
    if (el.tagName === 'INPUT' && (el.type === 'radio' || el.type === 'checkbox')) continue
    const full = el.getBoundingClientRect()
    if (full.width < 2 || full.height < 2) continue
    const box = clip(el), w = box.right - box.left, h = box.bottom - box.top
    // Scrolled out of its panel: reachable by scrolling, so not a fault.
    if (box.scrolled && (w < full.width - 1 || h < full.height - 1)) continue
    seen.push(el)
    if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) problems.push('off screen: ' + name(el) + ' ' + JSON.stringify([full.left, full.top, full.right, full.bottom].map(Math.round)))
    // Links inside the legal line are text, not buttons.
    if (touch && !el.closest('#credit') && (full.width < 43.5 || full.height < 43.5)) problems.push('under 44 px: ' + name(el) + ' ' + Math.round(full.width) + 'x' + Math.round(full.height))
    const hit = document.elementFromPoint((box.left + box.right) / 2, (box.top + box.bottom) / 2)
    if (!hit || !(el === hit || el.contains(hit) || hit.closest('label')?.contains(el))) problems.push('covered: ' + name(el) + ' by ' + (hit ? name(hit) : 'nothing'))
  }
  if (!seen.length) problems.push('no controls found')
  // The map credit is a licence condition: on screen, and no control on top of it.
  const credit = document.querySelector('#credit')
  if (shown(credit)) {
    const c = credit.getBoundingClientRect()
    if (c.left < -1 || c.right > innerWidth + 1 || c.bottom > innerHeight + 1) problems.push('credit off screen')
    for (const el of seen) {
      const r = el.getBoundingClientRect()
      if (!credit.contains(el) && r.left < c.right - 1 && r.right > c.left + 1 && r.top < c.bottom - 1 && r.bottom > c.top + 1 && !clip(el).scrolled) problems.push('over the credit: ' + name(el))
    }
  } else problems.push('credit hidden')
  if (touch) for (const key of document.querySelectorAll('kbd')) if (shown(key) && key.getClientRects().length) problems.push('keyboard key on a touch screen: ' + key.textContent + ' in ' + name(key.parentElement))
  return problems
}

const proc = spawn(process.execPath, ['server/index.js'], {
  env: { ...process.env, HOST: '127.0.0.1', PORT: '0', WEATHER: 'off' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
const failures = []
try {
  const started = await Promise.race([
    once(proc.stdout, 'data'),
    once(proc, 'exit').then(() => {
      throw Error('Game server could not start')
    }),
  ])
  const url = started[0].toString().match(/http:\/\/localhost:\d+/)[0]
  browser = await chromium.launch({
    args: ['--mute-audio', ...(process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader'])],
  })
  for (const [size, width, height, touch] of sizes) {
    if (only && !only.some((o) => size.endsWith(o))) continue
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' })
    const page = await context.newPage()
    page.setDefaultTimeout(180000)
    await page.addInitScript(() => localStorage.setItem('cc:quality', 'low'))
    await skipPainting(page)
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    const click = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel)
    const check = async (screen, scope) => {
      await page.waitForTimeout(600)
      const found = await page.evaluate(audit, { scope, touch })
      for (const f of found) failures.push(size + ' · ' + screen + ' · ' + f)
      console.log(size, screen, found.length ? found.join('\n    ') : 'ok')
    }
    const dialog = async (screen, open) => {
      await click(open)
      await page.locator('#dialog[open]').waitFor()
      await check(screen, '#dialog')
      // The last control must be reachable by scrolling.
      await page.evaluate(() => { const d = document.querySelector('#dialog'); d.scrollTop = d.scrollHeight })
      await check(screen + ' (end)', '#dialog')
      await page.keyboard.press('Escape')
      await page.locator('#dialog[open]').waitFor({ state: 'detached' })
    }
    // A notice must not land on something the player is reading or pressing.
    const notice = (under) => page.evaluate(async (under) => {
      const at = new URL('.', document.querySelector('script[src$="main.js"]').src).href
      ;(await import(at + 'ui.js')).toast('Paper cut! Dodge the red Fs.')
      const a = document.querySelector('#toast').getBoundingClientRect(), el = document.querySelector(under), b = el.getBoundingClientRect()
      const over = a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
      document.querySelector('#toast').hidden = true
      return !el.closest('[hidden]') && b.width > 0 && !over
    }, under)
    // The audit lets a panel scroll. These must be in view without scrolling.
    const inView = async (screen, panel, ...controls) => {
      const lost = await page.evaluate(([panel, controls]) => {
        const p = document.querySelector(panel).getBoundingClientRect()
        return controls.filter((c) => { const r = document.querySelector(c).getBoundingClientRect(); return r.top < p.top - 1 || r.bottom > p.bottom + 1 || r.left < p.left - 1 || r.right > p.right + 1 })
      }, [panel, controls])
      if (lost.length) failures.push(size + ' · ' + screen + ' · out of view: ' + lost.join(' '))
    }
    await page.goto(url + '/?muted')
    await page.waitForFunction(() => document.querySelector('#loading').hidden)
    await page.waitForTimeout(1000)
    await check('title')
    await click('#bypass')
    await check('character picker')
    await inView('character picker', '#join', '#play', '#code')
    if (width > height && touch) {
      // The shortest phones held sideways. Nothing in the picker may scroll, spill or overlap.
      for (const [w, h] of [[667, 340], [667, 320], [568, 320]]) {
        await page.setViewportSize({ width: w, height: h })
        for (const field of ['', ' with a room code']) {
          if (field) await click('#code')
          await check(`character picker ${w}x${h}${field}`, '#join')
          const wrong = await page.evaluate(() => {
            const join = document.querySelector('#join'), panel = join.getBoundingClientRect()
            const boxes = [...join.querySelectorAll('button,input,label')].filter((el) => el.offsetWidth).map((el) => [el.id || el.textContent.trim(), el.getBoundingClientRect()])
            const found = boxes.filter(([, r]) => r.left < panel.left - 1 || r.right > panel.right + 1 || r.top < panel.top - 1 || r.bottom > panel.bottom + 1).map(([name]) => 'outside the panel: ' + name)
            const names = [...join.querySelectorAll('#swatches button')].map((el) => [el.textContent, el.getBoundingClientRect()])
            for (const [i, [a, r]] of names.entries()) for (const [b, q] of names.slice(i + 1))
              if (r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1) found.push(a + ' overlaps ' + b)
            if (join.scrollHeight > join.clientHeight) found.push('scrolls ' + (join.scrollHeight - join.clientHeight) + ' px')
            return found
          })
          for (const f of wrong) failures.push(`${size} · ${w}x${h}${field} · ${f}`)
          if (field) await click('#code')
        }
      }
      await page.setViewportSize({ width, height })
    }
    // The longest sort of name, for the score chips of a mini game.
    await page.locator('#nick').fill('Wolfgang McMurphy')
    await click('#play')
    await page.waitForFunction(() => document.querySelector('#loading').hidden && !document.querySelector('#game').hidden && document.querySelector('#stats').children.length)
    await page.waitForTimeout(5000)
    if (await page.locator('#skit:not([hidden])').count()) assert.ok(await notice('#skit'), size + ': a notice covers the arrival shout')
    // One bar of controls at a time: Sterling's box and the bottom hint said much the same.
    assert.ok(await page.evaluate(() => !document.querySelector('#skit:not([hidden]) small:not(:empty)') || !document.querySelector('#hint').textContent), size + ': two hint bars at once')
    await check('campus')
    await click('#stats')
    await check('status open', '#game')
    await click('#stats')
    await dialog('missions and chapters', '[data-do=missions]')
    await click('[data-do=missions]')
    await click('#content [data-do="start:0"]')
    await page.locator('#quest').waitFor()
    await page.waitForTimeout(5000)
    await check('walking with a mission')
    await dialog('menu', '[data-do=pause]')
    await click('[data-do=pause]')
    await dialog('settings', '#content [data-do=graphics]')
    await click('[data-do=phone]')
    await page.locator('#phone.up').waitFor()
    await check('phone', '#phone')
    await page.keyboard.press('Escape')
    await page.locator('#phone').waitFor({ state: 'hidden' })
    await click('[data-do=pause]')
    await click('#content [data-do=close]')
    await click('[data-do=missions]')
    await click('#content [data-do=cancel]')
    await page.locator('#quest').waitFor({ state: 'hidden' })
    await click('[data-do=missions]')
    await click('#content [data-do="start:5"]')
    await page.locator('#questAnswers').waitFor()
    assert.ok(await notice('#questAnswers'), size + ': a notice covers the quiz answers')
    await click('[data-do=missions]')
    await click('#content [data-do=cancel]')
    await click('#comms [data-do=chat]')
    await check('chat', '#chatbox')
    await page.keyboard.press('Escape')
    if (touch) {
      await click('[data-do=emotes]')
      await check('emotes', '#emotes')
      await page.keyboard.press('Escape')
    }
    // Keyboard: the menu opens from its button and hands focus back.
    await page.focus('#tools [data-do=pause]')
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await page.locator('#dialog[open]').waitFor()
    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    assert.equal(await page.evaluate(() => document.activeElement?.dataset?.do), 'pause', size + ': focus did not return to the menu button')
    // Gamepad: down moves focus inside a menu, B closes it.
    await click('[data-do=pause]')
    await page.evaluate(() => {
      window.pad = { axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }
      navigator.getGamepads = () => [window.pad]
    })
    const press = async (i) => {
      for (const down of [true, false]) {
        await page.evaluate(([i, down]) => (window.pad.buttons[i] = { pressed: down, value: +down }), [i, down])
        await page.waitForTimeout(200)
      }
    }
    const before = await page.evaluate(() => document.activeElement?.textContent)
    await press(13)
    assert.notEqual(await page.evaluate(() => document.activeElement?.textContent), before, size + ': the d-pad did not move focus')
    await press(1)
    await page.locator('#dialog[open]').waitFor({ state: 'detached' })
    await page.evaluate(() => (navigator.getGamepads = () => []))
    await click('[data-do=games]')
    await page.locator('#arcade-panel:not([hidden])').waitFor()
    await check('mini games', '#arcade-panel')
    await click('#arcade [data-go="solo:golf"]')
    // A game against bots may open a lobby first.
    await page.waitForTimeout(3000)
    if (await page.locator('#arcade [data-go=start]').count()) {
      await check('game lobby', '#arcade-panel')
      await click('#arcade [data-go=start]')
    }
    await page.waitForFunction(() => /putt|Drag back/.test(document.querySelector('.golf .tip:not(.off)')?.textContent || ''), null, { timeout: 180000 })
    await check('mini golf')
    if (width < 760) {
      const cut = await page.evaluate(() => [...document.querySelectorAll('#arcade-seats b')].filter((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2).map((el) => el.textContent))
      for (const name of cut) failures.push(size + ' · mini golf · name cut short on the scoreboard: ' + name)
    }
    if (touch) {
      // The aiming bar of a game, not only its buttons, must stay clear of the social buttons.
      await page.keyboard.press('Escape')
      await click('#arcade [data-go=leave]')
      await page.locator('body.gaming').waitFor({ state: 'detached' })
      await click('[data-do=games]')
      await click('#arcade [data-go="solo:hoops"]')
      await page.waitForTimeout(3000)
      if (await page.locator('#arcade [data-go=start]').count()) await click('#arcade [data-go=start]')
      await page.locator('.hoops .dock .dial').waitFor({ timeout: 180000 })
      const under = await page.evaluate(() => {
        const a = document.querySelector('.hoops .dock').getBoundingClientRect()
        return [...document.querySelectorAll('#comms button')].some((el) => {
          const b = el.getBoundingClientRect()
          return b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
        })
      })
      if (under) failures.push(size + ' · hoops · the social buttons cover the aiming bar')
    }
    assert.deepEqual(errors, [], size + ' page errors')
    await context.close()
  }
  assert.deepEqual(failures, [])
  console.log('Layout: four sizes, every control on screen, big enough for a finger and uncovered.')
} finally {
  await browser?.close()
  proc.kill()
}
