// Run the real lobby, controls, story and solo simulation with a deterministic media
// clock. No graphics device, speakers, browser permissions or listening socket needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { Writable } from 'node:stream'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { firstArrival } from '../client/arrival.js'
import { arrivalCues } from '../client/arrival-cues.js'
import { SPAWN, LAWN, TIMERS } from '../client/core/config.js'
import { Hub } from '../server/hub.js'
import { respond } from '../server/static.js'

const html = readFileSync('client/index.html', 'utf8')
const bundle = await build({
  entryPoints: ['client/main.js'], bundle: true, write: false, format: 'iife',
  plugins: [{
    name: 'headless-campus',
    setup(b) {
      b.onLoad({ filter: /three\/view\.js$/ }, () => ({ contents: 'export const view = () => window.scene, cameraSensitivity = { min: 50, max: 175 }' }))
      b.onLoad({ filter: /three\/people\.js$/ }, () => ({ contents: 'export const load = async () => {}, ahead = load, person = null, ready = () => false, bodyOf = () => 0, standIn = () => {}' }))
    },
  }],
})
const client = new Script(bundle.outputFiles[0].text)
const paint = new Proxy({ measureText: () => ({ width: 30 }) }, { get: (o, k) => o[k] ?? (() => paint) })
function element() {
  return {
    dataset: {}, style: {}, children: [], hidden: false, value: '', textContent: '', open: false,
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    append() {}, prepend() {}, remove() {},
    getContext() { return paint }, addEventListener() {}, blur() {}, focus() {}, setPointerCapture() {},
    showModal() { this.open = true }, close() { this.open = false },
    removeAttribute(name) { delete this[name] }, setAttribute() {},
    querySelector() { return this.child ??= element() },
    get lastElementChild() { return this.last ??= element() },
    insertBefore(node) { this.primary = node },
  }
}
async function boot({ data = new Map(), search = '', reduced = false, hub, flat = false } = {}) {
  const els = Object.fromEntries([...html.matchAll(/<\w+[^>]*?\sid="([^"]+)"[^>]*>/g)].map(([tag, id]) =>
    [id, { ...element(), id, hidden: /\bhidden\b/.test(tag) }]))
  const listeners = {}, intervals = [], film = els.arrivalFilm
  let ms = 0, frame, connect
  const scene = {
    draw(state) { this.state = state }, center() {}, cinematic() {}, face() {},
    enter(angle, { direct = false } = {}) { this.angle = angle; this.direct = direct },
    input(x, y) { return { x, y } }, yaw: () => 0, sensitivity: () => 100,
  }
  Object.assign(film, {
    currentTime: 0, duration: 30, muted: true, dataset: { src: html.match(/id="arrivalFilm" data-src="([^"]+)"/)[1] },
    play() { this.paused = false; return Promise.resolve() },
    pause() { this.paused = true }, load() { this.currentTime = 0 },
  })
  els.stick.firstElementChild = element()
  els.loadingBar.firstElementChild = element()
  els['actions [data-touch=Shove]'] = element()
  const addEventListener = (key, fn) => (listeners[key] ??= []).push(fn)
  const emit = (type, obj) => listeners[type].forEach(f => f({ type, preventDefault() {}, ...obj }))
  const document = {
    head: element(), body: element(), querySelector: s => els[s.replace(/^#/, '')], querySelectorAll: () => [],
    createElement: element, addEventListener,
  }
  const globals = {
    document, scene: flat ? null : scene, navigator: {}, atob, AbortController, URL, URLSearchParams, console, crypto,
    devicePixelRatio: 1, innerWidth: 1200, innerHeight: 780,
    performance: { now: () => ms }, location: { protocol: 'file:', search },
    localStorage: { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) },
    matchMedia: query => ({ matches: reduced && query.includes('reduced-motion') }),
    requestAnimationFrame: fn => { frame = fn }, addEventListener,
    setInterval(fn, period) { if (period === 50) intervals.push(fn) },
    clearInterval() {}, setTimeout() {}, clearTimeout() {},
    Event, dispatchEvent() {},
  }
  // Route the actual browser transport through the server without a listening socket.
  if (hub) {
    globals.location = { protocol: 'https:', origin: 'https://campus.test', search }
    globals.WebSocket = class {
      readyState = 1
      bufferedAmount = 0
      server = {
        readyState: 1, bufferedAmount: 0, send: data => this.onmessage({ data }),
        close: () => this.close(),
      }
      constructor() { connect = () => this.onopen() }
      send(data) { hub.message(this.server, JSON.parse(data), 'campus.test') }
      close() { this.readyState = 3; hub.leave(this.server) }
    }
  }
  globals.window = globals.self = globals
  client.runInNewContext(globals)
  await new Promise(resolve => setImmediate(resolve))
  function advance(dt = 50) {
    ms += dt
    connect?.()
    connect = null
    for (const fn of intervals) fn()
    hub?.tick()
    frame(ms)
  }
  const click = cmd => emit('click', { target: { closest: () => ({ dataset: { do: cmd }, blur() {} }) } })
  const submit = (id = 'startStory') => els.join.onsubmit({ preventDefault() {}, submitter: els[id] })
  els.join.requestSubmit = button => submit(button.id)
  for (let i = 0; i < 5; i++) advance()
  assert.equal(els.lobby.inert, false)
  // The arrival cover settles for a moment and waits for nearby models before it lifts.
  async function land() {
    for (let i = 0; i < 18; i++) {
      await new Promise(setImmediate)
      advance(100)
    }
  }
  return { els, scene, film, advance, land, click, submit, emit, data, document }
}

test('first arrival honors invitations, existing progress and previous orientation', () => {
  assert.ok(firstArrival(() => null, {}))
  for (const field of ['room', 'party', 'match']) assert.ok(!firstArrival(() => null, { [field]: 'invite' }))
  for (const flag of ['oriented', 'arrivalSeen']) assert.ok(!firstArrival(k => k === flag, {}))
  assert.ok(!firstArrival(() => null, { save: { chapter: 2 } }))
  assert.ok(firstArrival(() => null, { save: { chapter: 20 } }))
  assert.ok(arrivalCues.every(([start, end], i) => start < end && start >= (arrivalCues[i - 1]?.[1] ?? 0) && end <= 30))
})

test('replay is muted, follows the media clock and never consumes the story or enters a room', async () => {
  const data = new Map([['cc:arrivalVolume', '42']])
  const { els, click, advance, film, document, emit } = await boot({ data })
  click('replay')
  assert.ok(els.arrival.open && film.muted)
  assert.equal(film.volume, 0.42)
  assert.equal(els.arrivalSound.ariaPressed, 'false')
  film.currentTime = 1.5
  advance()
  assert.match(els.arrivalLine.textContent, /Tempe/)
  film.currentTime = 21
  advance()
  assert.match(els.arrivalLine.textContent, /ninety seconds/)
  els.arrivalCC.onclick()
  assert.equal(els.arrivalLine.textContent, '')
  assert.equal(data.get('cc:arrivalCaptions'), 'false')
  els.arrivalPause.onclick()
  advance(9000)
  assert.ok(film.paused && els.arrival.open)
  els.arrivalPause.onclick()
  document.hidden = true
  emit('visibilitychange')
  advance(9000)
  assert.ok(film.paused)
  document.hidden = false
  emit('visibilitychange')
  assert.ok(!film.paused)
  film.currentTime = 29
  advance()
  film.onended()
  advance(350)
  assert.ok(!els.arrival.open && !els.lobby.hidden && els.game.hidden)
  assert.ok(!data.has('cc:arrivalSeen'))
  click('replay')
  assert.ok(els.arrival.open && film.muted)
  assert.equal(els.arrivalCC.ariaPressed, 'false')
  emit('keydown', { code: 'Escape' })
  advance(350)
  assert.ok(!els.arrival.open && !els.lobby.hidden && els.game.hidden)
  click('watch')
  assert.equal(document.body.dataset.stage, 'cinema')
  click('skip')
  assert.equal(document.body.dataset.stage, 'cast')
  click('title')
  assert.equal(document.body.dataset.stage, 'poster')
})

test('the campus warms up during the last shot but roll call waits for control, then subsequent visits go straight in', async () => {
  const { els, scene, film, advance, land, click, submit, emit, data } = await boot()
  click('chooseStory')
  assert.equal(els.join.primary, els.startStory)
  click('look:3')
  submit()
  assert.ok(els.arrival.open && els.game.hidden && film.muted)
  film.currentTime = 28.6
  advance()
  advance()
  advance()
  assert.equal(scene.state.me.look, 3)
  assert.equal(scene.state.me.x, SPAWN.x)
  assert.equal(scene.state.me.y, SPAWN.y)
  assert.equal(scene.angle, 0)
  assert.ok(scene.direct)
  assert.ok(!scene.state.me.task)
  emit('keydown', { code: 'KeyJ' })
  assert.ok(!els.dialog.open)
  film.onended()
  els.arrivalSkip.onclick()
  await land()
  advance(350)
  advance(180)
  assert.ok(!els.arrival.open && !els.game.inert)
  assert.equal(scene.state.me.task.goal, 'hall')
  assert.ok(scene.state.me.task.left > 89)
  assert.match(els.questWhere.textContent, /Murdock Lecture Hall/)
  assert.equal(data.get('cc:arrivalSeen'), 'true')
  const next = await boot({ data })
  next.click('chooseStory')
  next.submit()
  assert.ok(!next.els.arrival.open && !next.els.game.hidden)
  await next.land()
  assert.equal(next.scene.state.me.task.goal, 'hall')
  assert.equal(next.scene.state.me.look, 3)
  assert.ok(next.scene.direct)
})

test('multiplayer joins only once, and the server starts the full clock after the film and fade', async () => {
  const hub = new Hub()
  const { els, film, advance, land, click, emit, submit, scene, data, document } = await boot({ hub })
  click('chooseStory')
  submit()
  film.currentTime = 27
  advance()
  assert.equal(hub.sessions.size, 0)
  film.currentTime = 29
  advance()
  advance()
  advance()
  assert.equal(hub.sessions.size, 1)
  const { p, room } = [...hub.sessions.values()][0]
  assert.equal(p.look, 0)
  assert.equal(p.x, SPAWN.x)
  assert.equal(p.y, SPAWN.y)
  emit('keydown', { code: 'Space' })
  advance(710)
  assert.ok(els.arrival.open)
  assert.equal(room.g.runs.size, 0)
  document.hidden = true
  advance(320)
  await land()
  assert.ok(!els.arrival.open && els.loading.hidden)
  assert.equal(room.g.runs.size, 0)
  document.hidden = false
  advance()
  assert.equal(p.task.left, TIMERS[0])
  advance(180)
  assert.equal(scene.state.me.task.goal, 'hall')
  assert.equal(room.g.runs.size, 1)
  assert.equal(data.get('cc:arrivalSeen'), 'true')
  emit('pagehide')
  assert.equal(hub.sessions.size, 0)
})

test('two separate game clients join the same room, exchange nearby chat and disconnect', async () => {
  const hub = new Hub()
  const first = await boot({ hub })
  first.els.nick.value = 'Juniper'
  first.click('walk')
  await first.land()
  const [{room, p}] = hub.sessions.values()
  const second = await boot({ hub, search: '?room=' + room.code })
  second.els.nick.value = 'Olive'
  second.submit('play')
  await second.land()
  first.advance()
  assert.equal(hub.sessions.size, 2)
  assert.equal(hub.rooms.size, 1)
  assert.equal(first.scene.state.me.id, p.id)
  assert.notEqual(second.scene.state.me.id, p.id)
  for (const [from, to, text] of [[first, second, 'Meet at the fountain'], [second, first, 'On my way']]) {
    let received
    to.els.feed.append = line => { received = line.textContent }
    from.els.message.value = text
    from.els.chatbox.onsubmit({ preventDefault() {} })
    to.advance()
    assert.equal(received, from.scene.state.me.name + ' • ' + text)
  }
  second.emit('pagehide')
  first.advance()
  assert.equal(hub.sessions.size, 1)
  assert.equal(first.scene.state.me.id, p.id)
  first.emit('pagehide')
  assert.equal(hub.sessions.size, 0)
})

test('a rejected join returns to character selection without consuming the first launch', async () => {
  const hub = new Hub()
  const { els, data, advance, emit, click, submit } = await boot({ hub })
  hub.bans.add(JSON.parse(data.get('cc:guest')))
  click('chooseStory')
  submit()
  emit('keydown', { code: 'Escape' })
  advance()
  assert.ok(!els.lobby.hidden && els.game.hidden && !els.arrival.open)
  assert.ok(!data.has('cc:arrivalSeen'))
  // A panel rather than a toast, so the reason waits to be read.
  assert.match(els.content.innerHTML, /Banned/)
  assert.ok(els.dialog.open)
  click('close')
  submit()
  assert.ok(els.arrival.open)
})

test('the compatibility renderer can start a story even when the browser refuses muted playback', async () => {
  const { els, film, document, advance, submit, data } = await boot({ flat: true })
  assert.equal(document.body.dataset.stage, 'cast')
  assert.ok(!els.startStory.hidden && !els.replay.hidden)
  film.play = () => Promise.reject({ name: 'NotAllowedError' })
  submit()
  await new Promise(resolve => setImmediate(resolve))
  for (let i = 0; i < 5; i++) advance(200)
  assert.ok(film.muted && !els.arrival.open && !els.game.hidden && !els.game.inert)
  assert.equal(data.get('cc:arrivalSeen'), 'true')
  assert.match(els.questWhere.textContent, /Murdock Lecture Hall/)
})

test('hold progress resets on release, then touch skip preserves the optional tutorial', async () => {
  const { els, click, advance, land, film, emit, submit, scene } = await boot({ reduced: true })
  click('chooseStory')
  els.practice.checked = true
  submit()
  emit('keydown', { code: 'Space' })
  advance(350)
  assert.equal(els.arrivalHold.style.transform, 'scaleX(0.5)')
  let suppressed = false
  emit('keyup', { code: 'Space', target: els.arrivalSkip, preventDefault() { suppressed = true } })
  assert.ok(suppressed, 'releasing Space early must not activate Skip')
  assert.equal(els.arrivalHold.style.transform, 'scaleX(0)')
  film.onpointerdown({ isPrimary: true, button: 0, pointerId: 1 })
  advance(750)
  assert.ok(!els.game.hidden)
  await land()
  assert.ok(!els.arrival.open && !els.lesson.hidden && !scene.state.me.task)
  click('skipLesson')
  advance(200)
  assert.equal(scene.state.me.task.goal, 'hall')
})

test('click skip, missing video, decoder failure and stalled playback all hand control to the story', async () => {
  for (const mode of ['click', 'missing', 'error', 'stall']) {
    const { els, scene, film, click, advance, land, submit, data } = await boot()
    click('chooseStory')
    if (mode === 'missing') film.dataset.src = ''
    submit()
    if (mode === 'click') els.arrivalSkip.onclick()
    if (mode === 'error') film.onerror()
    if (mode === 'stall') advance(7100)
    await land()
    assert.ok(!els.arrival.open && !els.game.inert, mode)
    assert.equal(scene.state.me.task.goal, 'hall', mode)
    assert.equal(data.get('cc:arrivalSeen'), 'true')
  }
})

test('walk and invited joins use their original start without touching the film', async () => {
  for (const search of ['', '?room=ABCDEF', '?party=BB', '?match=CC']) {
    const { els, document, film, scene, advance, submit, click } = await boot({ search })
    if (search) {
      assert.equal(document.body.dataset.stage, 'cast')
      assert.ok(els.startStory.hidden)
      submit('play')
    } else click('walk')
    advance()
    advance()
    assert.ok(!els.arrival.open && !film.src)
    assert.equal(scene.angle, Math.PI)
    assert.ok(!scene.direct)
    assert.equal(scene.state.me.x, LAWN.x)
    assert.ok(!scene.state.me.task)
  }
})

test('the film endpoint supports browser range probes and missing asset fallback', async () => {
  const file = 'client/assets/arrival.mp4'
  async function request(range, method = 'GET') {
    const chunks = [], headers = {}
    const res = new Writable({ write(chunk, enc, done) { chunks.push(chunk); done() } })
    res.statusCode = 200
    res.setHeader = (name, value) => { headers[name] = value }
    res.writeHead = code => { res.statusCode = code }
    await respond({ url: '/assets/arrival.mp4', method, headers: { range } }, res)
    return { status: res.statusCode, body: Buffer.concat(chunks), headers }
  }
  const probe = await request('bytes=0-1')
  if (!existsSync(file)) return assert.equal(probe.status, 404)
  const bytes = readFileSync(file)
  assert.equal(probe.status, 206)
  assert.equal(probe.headers['Content-Type'], 'video/mp4')
  assert.equal(probe.headers['Content-Range'], 'bytes 0-1/' + bytes.length)
  assert.deepEqual(probe.body, bytes.subarray(0, 2))
  assert.deepEqual((await request('bytes=-8')).body, bytes.subarray(-8))
  assert.equal((await request('bytes=' + bytes.length + '-')).status, 416)
  assert.equal((await request(undefined, 'HEAD')).headers['Content-Length'], bytes.length)
})
