// Turntable and in-game captures. node tests/studio/shoot.js <label> [names...]
// One browser at a time: the machine has little memory, so a lock file serialises runs.
import { chromium } from 'playwright-core'
import { createServer } from 'node:http'
import { mkdirSync, readFileSync, writeFileSync, rmdirSync, statSync } from 'node:fs'
import { respond } from '../../server/static.js'
import { serve } from '../../server/socket.js'
const [label = 'now', ...names] = process.argv.slice(2)
const lock = '/tmp/campus-chaos-browser.lock', wait = ms => new Promise(r => setTimeout(r, ms))
// Shared with every other thread on this machine. A turn older than 15 minutes counts as abandoned.
for (;;) {
  try { mkdirSync(lock); break } catch {
    try { if (Date.now() - statSync(lock).mtimeMs > 9e5) rmdirSync(lock); else await wait(2000) } catch { await wait(2000) }
  }
}
const giveBack = () => { try { rmdirSync(lock) } catch {} }
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => process.exit(1))
process.on('exit', giveBack)
const out = 'test-results/studio/' + label
mkdirSync(out, { recursive: true })
process.env.DATA_DIR ??= './test-results/profiles'
const page404 = 'tests/studio/studio.html'
const http = createServer((q, r) => {
  if (q.url.startsWith('/studio')) { r.setHeader('Content-Type', 'text/html'); return r.end(readFileSync(page404)) }
  return respond(q, r)
})
serve(http)
await new Promise(r => http.listen(0, '127.0.0.1', r))
const base = 'http://localhost:' + http.address().port
const browser = await chromium.launch({ args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', ...(process.env.CAP ? [] : ['--disable-gpu-vsync', '--disable-frame-rate-limit'])] })
const studio = {
  cast: 'what=cast', castback: 'what=cast&turn=3.1', castwalk: 'what=cast&speed=2', castrun: 'what=cast&speed=4.5', signature: 'what=cast&emote=7',
  mwalk: 'what=motion&rows=walk:0:1.57,walk:2:0.5,walk:3:1.57&at=0,.15,.3,.45,.6,.75,.9,1.05', mwalk2: 'what=motion&rows=walk:1:0.5,walk:4:1.57,walk:5:0.6&at=0,.15,.3,.45,.6,.75,.9,1.05',
  mrun: 'what=motion&rows=run:0:1.57,jog:3:1.57,run:5:0.6&at=0,.1,.2,.3,.4,.5,.6,.7&gap=1.3', msit: 'what=motion&rows=sit:0:0.5,sit:4:1.57&at=1,2,3,4,5', mrest: 'what=motion&rows=idle:0:0.3,idle:4:0.3,jump:0:1&at=.1,.25,.4,.55,.72,.85,1',
  mtalk: 'what=motion&rows=e1:0:0.2,e4:0:0.2,e2:0:0.2&at=.3,.6,.9,1.2,1.5,1.8,2.1', mdance: 'what=motion&rows=e2:1:0.2,e2:3:0.2,e2:4:0.2,cheer:0:0.2&at=.3,.8,1.3,1.8,2.3,2.8,3.3', mhand: 'what=motion&rows=e3:0:0.2,e5:0:0.2,e6:0:0.2&at=.3,.6,.9,1.2,1.5',
  msign: 'what=motion&rows=e7:0:0.9,e7:1:0.2,e7:2:0.2&at=.3,.6,.9,1.2,1.5', msign2: 'what=motion&rows=e7:3:0.2,e7:4:0.2,e7:5:0.4&at=.3,.6,.9,1.2,1.5', ...Object.fromEntries([1, 2, 3, 4, 5].map(m => ['mride' + m, `what=motion&act=r${m}&rows=r${m}:0:0.7,r${m}:0:1.57&at=.3,.6,.9&gap=2.1`])),
  arm4: 'what=one&look=4&emote=7&zoomarm=1',
   arm4: 'what=one&look=4&emote=7&arm=1', t4walk: 'what=motion&file=t4&rows=walk:4:0.5,walk:4:1.57&at=0,.15,.3,.45,.6,.75,.9,1.05', t4idle: 'what=motion&file=t4&rows=idle:4:0.25,e7:4:0.25,e4:4:0.25&at=.3,.7,1.1,1.5,1.9,2.4', back4: 'what=one&look=4&turn=2.6',
  jet: 'what=prizes&solo=6', jetback: 'what=prizes&solo=6&turn=1', prizes: 'what=prizes', prizesback: 'what=prizes&turn=1',
  model: 'what=model', modelface: 'what=model&zoom=1', npc: 'what=npc', crowd: 'what=crowd&speed=2', vehicles: 'what=vehicles', car: 'what=car', carback: 'what=car&turn=2.6', cart: 'what=car&look=4', scooter: 'what=car&look=1', board: 'what=car&look=2', bike: 'what=car&look=3',
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].flatMap(i => [['one' + i, 'what=one&look=' + i], ['face' + i, 'what=face&look=' + i], ['front' + i, 'what=face&front=1&look=' + i], ['side' + i, 'what=face&turn=1.1&look=' + i], ['sig' + i, 'what=one&emote=7&look=' + i]])),
}
// emote8 to emote19: the same emote at several times, front row and back row. AT=0.5,1,2 picks the times.
import { emotes } from '../../client/core/emotes.js'
for (const { i, seconds } of emotes) studio['emote' + i] = `what=emote&emote=${i}&look=${process.env.LOOK || 0}&at=` + (process.env.AT || [.12, .26, .4, .54, .68, .82, .95].map(f => (f * seconds).toFixed(2)))
const game = {
  title: async p => { await p.waitForTimeout(9000) },
  select: async p => { await p.click('#bypass'); await p.waitForTimeout(3000) },
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ['tour' + n, async p => { await p.click('#tour'); for (let i = 1; i < n; i++) await p.click('#nextsight'); await p.waitForTimeout(3500) }])),
  cinema: async p => { await p.click('#tale'); await p.waitForTimeout(9500) },
  phonetitle: async p => { await p.waitForTimeout(9000) },
  play: async p => { await p.click('#walk'); await p.waitForTimeout(5000) },
  run: async p => { await p.click('#bypass'); await p.locator('#nick').fill('Alex'); await p.click('#play'); await p.waitForTimeout(3500); await p.keyboard.down('Shift'); await p.keyboard.down('w'); await p.waitForTimeout(1800) },
}
const panel = tap => async p => { await game.play(p); await (tap ? p.tap('.emotes') : p.keyboard.press('y')); await p.waitForTimeout(400) }
game.emotepanel = panel(false)
game.phoneemotes = panel(true)
// Start beside a ride, with enough of the bucket list done to be let on board.
const pilot = (mode, act) => async p => {
  const { garage } = await import('../../client/core/streets.js'), { items } = await import('../../client/core/bucket.js')
  const v = garage().find(v => v.mode === mode)
  await p.evaluate(done => localStorage.setItem('cc:solo', JSON.stringify({ cash: 75, gpa: 3.2, list: { done, n: {}, seen: [], rides: [] } })), items.map(a => a.id))
  await p.route('**/core/game.js', async r => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replaceAll("data.start === 'lawn' ? LAWN", `data.start === 'lawn' ? {x:${v.x + .3},y:${v.y + .3}}`) }) })
  await p.reload(); await p.locator('body.three').waitFor({ state: 'attached' })
  await p.click('#walk'); await p.waitForTimeout(3500); await p.keyboard.press('e'); await p.waitForTimeout(500)
  await act(p)
}
const lift = seconds => async p => { await p.keyboard.down(' '); await p.waitForTimeout(seconds * 1000); await p.keyboard.up(' '); await p.keyboard.down('w'); await p.waitForTimeout(1600) }
game.jetfly = pilot(6, lift(2.4))
game.chopper = pilot(7, lift(5))
game.sportcar = pilot(8, async p => { const hold = async (keys, ms) => { for (const k of keys) await p.keyboard.down(k); await p.waitForTimeout(ms); for (const k of keys) await p.keyboard.up(k) }; await hold(['s'], 1300); await hold(['w', 'd'], 900); await p.keyboard.down('w'); await p.waitForTimeout(2200) })
// Every scene in one visit: node tests/studio/shoot.js <label> audit, with STOPS=a,b to pick some.
// The page's own solo game is reached through window.solo and moved by hand.
const rooms = ['hall', 'cafe', 'gym', 'bar', 'hayden', 'lab', 'mu', 'dorm', 'pizza', 'taco', 'stadium', 'eng', 'main']
const stops = {
  ...Object.fromEntries(rooms.map(z => ['room-' + z, [z => { const s = solo.sites[z]; Object.assign(solo.p, { zone: z, x: s.x, y: s.y + 1.5 }) }, z]])),
  'room-party': [() => Object.assign(solo.p, { zone: 'party:x', x: solo.sites.loft.x, y: solo.sites.loft.y + 1.5 })],
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => ['mission' + i, [i => solo.g.action(solo.p, { t: 'start', i }), i, 1800]])),
  night: [() => { solo.g.time += 600 * 14 / 24 }], dusk: [() => { solo.g.time += 600 * 11 / 24 }], noon: [() => { solo.g.time += 600 * 5 / 24 }],
  rain: [() => { solo.g.weather = { f: 61, cloud: 1, rain: 2, storm: false, dust: false, fog: false, wind: 12, text: 'Rain', at: 0 }; solo.g.time += 600 * 6 / 24 }, 0, 9000],
  storm: [() => { solo.g.weather = { f: 88, cloud: 1, rain: 3, storm: true, dust: false, fog: false, wind: 40, text: 'Thunderstorm', at: 0 }; solo.g.time += 600 * 1 / 24 }, 0, 9000],
  stormnight: [() => { solo.g.weather = { f: 88, cloud: 1, rain: 3, storm: true, dust: false, fog: false, wind: 40, text: 'Thunderstorm', at: 0 }; solo.g.time += 600 * 13 / 24 }, 0, 9000],
  dust: [() => { solo.g.weather = { f: 104, cloud: .5, rain: 0, storm: false, dust: true, fog: false, wind: 45, text: 'Dust', at: 0 } }, 0, 9000],
  ...Object.fromEntries(['golf', 'pong', 'mogoff'].map(k => ['game-' + k, [k => { solo.g.action(solo.p, { t: 'match', op: 'create', game: k }); setTimeout(() => solo.g.action(solo.p, { t: 'match', op: 'start' }), 400) }, k, 6000]])),
  flyover: [() => { solo.g.action(solo.p, { t: 'match', op: 'create', game: 'golf' }); setTimeout(() => solo.g.action(solo.p, { t: 'match', op: 'start' }), 400) }, 0, 9000, 12],
  wipe: [() => { const s = solo.sites.cafe; Object.assign(solo.p, { zone: 'cafe', x: s.x, y: s.y + 1.5 }) }, 0, 300, 8],
  phone: ['key', 't'], missions: ['key', 'j'], social: ['key', 'c'], menu: ['key', 'Escape'], map: ['click', '#tools [data-do=map]'], bucket: ['click', '#tools [data-do=bucket]'], games: ['click', '#tools [data-do=games]'], voice: ['click', '#voice'], people: ['click', '#comms [data-do=people]'], chat: ['click', '#comms [data-do=chat]'],
}
const pauses = {}
game.audit = async p => {
  await p.route('**/network.js', async r => { const res = await r.fetch(); await r.fulfill({ response: res, body: (await res.text()).replace("p = g.add('solo', profile)", "p = g.add('solo', profile); import('/core/world.js').then(w => globalThis.solo = { g, p, sites: w.sites })") }) })
  await p.reload(); await p.locator('body.three').waitFor({ state: 'attached' }); await p.click('#walk'); await p.waitForFunction('window.solo'); await p.waitForTimeout(3500)
  const picked = process.env.STOPS?.split(',')
  for (const [name, [what, arg, pause = 1300, burst = 0]] of Object.entries(stops)) {
    if (picked && !picked.some(k => name.startsWith(k))) continue
    try {
      // Back to the lawn in the morning with nothing open.
      await p.evaluate(() => { const { g, p } = solo; if (p.match) g.action(p, { t: 'match', op: 'leave' }); if (p.task) g.action(p, { t: 'leaveTask' }); Object.assign(p, { x: 802.2, y: 1002.6, zone: '', vx: 0, vy: 0, heat: 0 }); solo.t0 ??= g.time; g.time = solo.t0; g.weather = null; document.querySelector('dialog')?.close?.() })
      await p.waitForTimeout(250)
      // The longest single frame while the scene appears: a pause a player would feel.
      await p.evaluate(() => { let last = performance.now(); solo.pause = 0; if (!solo.watch) { solo.watch = true; const f = t => { solo.pause = Math.max(solo.pause, t - last); last = t; requestAnimationFrame(f) }; requestAnimationFrame(f) } })
      if (what === 'key') await p.keyboard.press(arg); else if (what === 'click') await p.click(arg); else await p.evaluate(what, arg)
      // A burst follows something that moves: that many pictures, spread over the pause.
      for (let i = 0; i < burst; i++) { await p.screenshot({ path: `${out}/${name}-${i}.jpg`, type: 'jpeg', quality: 80 }); await p.waitForTimeout(pause / burst) }
      if (!burst) await p.waitForTimeout(pause)
      pauses[name] = Math.round(await p.evaluate(() => solo.pause))
      await p.screenshot({ path: `${out}/${p.viewportSize().width < 500 ? 'phone-' : ''}${name}.png` })
      if (typeof what === 'string') await p.keyboard.press('Escape')
    } catch (e) { console.log(name, String(e).slice(0, 160)) }
  }
  console.log('longest frame, ms', JSON.stringify(pauses))
}
game.phoneplay = game.play
game.phoneaudit = game.audit
game.phoneselect = game.select
const wanted = names.length ? names : ['cast', 'castback', 'castrun', 'signature', 'npc', 'vehicles', 'car', 'cart', 'face0', 'face2', 'face4', 'title', 'select', 'tour1', 'tour2', 'tour5', 'tour10', 'play', 'run']
const log = {}
try {
  for (const name of wanted) {
    const page = await browser.newPage({ ...(['phoneemotes', 'phoneaudit'].includes(name) && { hasTouch: true, isMobile: true }), viewport: name.startsWith('phone') ? { width: 390, height: 844 } : studio[name] && name.startsWith('emote') ? { width: 1600, height: 620 } : { width: 1600, height: 900 } })
    const errors = []
    page.on('pageerror', e => errors.push(String(e)))
    page.on('console', m => m.type() === 'error' && errors.push(m.text().slice(0, 400)))
    if (studio[name]) {
      await page.goto(base + '/studio?' + studio[name])
      await page.waitForFunction('window.ready', null, { timeout: 60000 }).catch(e => errors.push(String(e).slice(0, 200)))
      log[name] = await page.evaluate('({...window.info?.(),...window.bench?.(90)})')
    } else {
      await page.goto(base + '/?solo&openmap&quality=' + (name.startsWith('phone') ? 'low' : process.env.QUALITY || 'high'))
      await page.locator('body.three').waitFor({ state: 'attached' })
      await game[name](page)
      const fps = await page.evaluate(() => new Promise(done => { const a = []; let last = performance.now(); const f = t => { a.push(t - last); last = t; a.length < 150 ? requestAnimationFrame(f) : (a.sort((x, y) => x - y), done({ median: a[75], p95: a[142] })) }; requestAnimationFrame(f) }))
      log[name] = fps
    }
    await page.screenshot({ path: `${out}/${name}.png` })
    if (errors.length) log[name] = { ...log[name], errors: [...new Set(errors)].slice(0, 4) }
    console.log(name, JSON.stringify(log[name]))
    await page.close()
  }
} finally {
  writeFileSync(out + '/log.json', JSON.stringify(log, null, 1))
  await browser.close(); http.close(); process.exit()
}
