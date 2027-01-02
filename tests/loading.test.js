import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { loading } from '../client/loading.js'
import { bodies } from '../client/core/bodies.js'

const html = readFileSync('client/index.html', 'utf8')
const startup = html.split('<script id="startup">')[1].split('</script>')[0]
function screen(t) {
  const elements = new Map()
  const $ = (name) => {
    if (!elements.has(name)) elements.set(name, { hidden: false, firstElementChild: { style: {} } })
    return elements.get(name)
  }
  $('#loadingHelp').hidden = true
  $('#lobby').inert = true
  const window = new EventTarget()
  globalThis.window = window
  t.after(() => { delete globalThis.window })
  let timeout, retried = false
  runInNewContext(startup, {
    window, document: { querySelector: $ }, URL,
    location: { href: 'http://localhost/?room=ABCD&muted', reload() { retried = true } },
    setTimeout(fn) { timeout = fn }, clearTimeout() { timeout = null },
  })
  return { $, expire: () => timeout?.(), retried: () => retried }
}

test('startup gives recovery options without the main module and preserves an invite', (t) => {
  const { $, expire, retried } = screen(t)
  expire()
  assert.equal($('#loadingHelp').hidden, false)
  assert.match($('#loadingReason').textContent, /longer/)
  const link = new URL($('#flatLoad').href)
  assert.equal(link.searchParams.get('flat'), '1')
  assert.equal(link.searchParams.get('room'), 'ABCD')
  assert.ok(link.searchParams.has('muted'))
  $('#retryLoad').onclick()
  assert.ok(retried())
  window.dispatchEvent(new Event('error'))
  assert.match($('#loadingReason').textContent, /couldn’t start/)
})

test('only the selected character is needed to open the menu, even after a slow start', async (t) => {
  const { $, expire } = screen(t)
  const requests = []
  const cover = loading($, true, 4, (look) => {
    requests.push(look)
    return look === 4 ? Promise.resolve() : new Promise(() => {})
  })
  assert.deepEqual(requests, [4, 0, 1, 2, 3, 5, 6])
  expire()
  await Promise.resolve()
  for (const ms of [10, 30, 50, 70]) cover.tick(ms)
  assert.ok($('#loading').hidden && $('#loadingHelp').hidden)
  assert.equal($('#lobby').inert, false)
  const old = {}
  cover.arrive(old)
  expire()
  cover.tick(100, old)
  cover.tick(1400, old)
  assert.ok(!$('#loading').hidden && $('#loadingHelp').hidden)
  for (let i = 0; i <= 10; i++) cover.tick(1500 + i * 100, {})
  assert.ok($('#loading').hidden)
})

test('the files of everyone walking about follow the cast, and those near you are unpacked on arrival', async (t) => {
  const { $ } = screen(t), worn = [], files = []
  const cover = loading($, true, 4, async (i) => { worn.push(i) }, async (i) => { files.push(i) })
  await new Promise((done) => setImmediate(done))
  assert.deepEqual([...worn, ...files].sort((a, b) => a - b), [...bodies.keys()])
  assert.equal(files.slice(0, 6).map((i) => bodies[i][1]).join(''), 'fmfmfm')
  const me = { x: 0, y: 0, look: 4 }
  cover.arrive()
  cover.tick(10, { me, npcs: [{ x: 3, y: 3, look: 1, body: 12 }, { x: 90, y: 3, look: 1, body: 15 }] })
  assert.deepEqual(worn.slice(7), [12])
})

test('even a stalled player model releases the menu after a short preview', (t) => {
  const { $, expire } = screen(t)
  const cover = loading($, true, 3, () => new Promise(() => {}))
  for (let i = 0; i < 10; i++) cover.tick(10 + i * 100)
  assert.ok(!$('#loading').hidden)
  cover.tick(2600)
  expire()
  assert.ok($('#loading').hidden && $('#loadingHelp').hidden)
})

const arrivalState = () => ({
  me: { look: 0, x: 100, y: 100 },
  players: [{ look: 1, x: 105, y: 100 }],
  npcs: [{ look: 2, x: 108, y: 100 }, { look: 3, x: 200, y: 100 }, { kind: 'cat', look: 4, x: 100, y: 100 }],
})
function frames(cover, state, from, to) {
  for (let ms = from; ms <= to; ms += 100) cover.tick(ms, state)
}

test('arrival waits for nearby bodies and ignores distant students and cats', async (t) => {
  const { $ } = screen(t)
  let nearby
  const cover = loading($, true, 0, (i) => {
    if (i === 2) return new Promise((resolve) => { nearby = resolve })
    if (i >= 3) return new Promise(() => {})
    return Promise.resolve()
  })
  const state = arrivalState()
  cover.arrive()
  frames(cover, state, 100, 1300)
  assert.equal($('#loading').hidden, false)
  nearby()
  await new Promise(setImmediate)
  frames(cover, state, 1400, 1500)
  assert.equal($('#loading').hidden, true)
})

test('stalled bodies time out and rejected bodies do not block arrival', async (t) => {
  const { $ } = screen(t)
  const state = arrivalState()
  const cover = loading($, true, 0, (i) => i === 2 ? new Promise(() => {}) : Promise.reject(Error('offline')))
  cover.arrive()
  frames(cover, state, 100, 2000)
  assert.equal($('#loading').hidden, false)
  frames(cover, state, 2100, 2300)
  assert.equal($('#loading').hidden, true)

  const failed = loading($, true, 0, () => Promise.reject(Error('offline')))
  failed.arrive()
  failed.tick(100, state)
  await new Promise(setImmediate)
  frames(failed, state, 200, 1200)
  assert.equal($('#loading').hidden, true)
})

test('an earlier arrival cannot release the cover for a newer one', async (t) => {
  const { $ } = screen(t)
  let earlier
  const cover = loading($, true, 0, (i) => {
    if (i === 1) return new Promise((resolve) => { earlier = resolve })
    if (i === 2) return new Promise(() => {})
    return Promise.resolve()
  })
  cover.arrive()
  cover.tick(100, { me: { look: 1, x: 0, y: 0 } })
  cover.arrive()
  const state = { me: { look: 2, x: 0, y: 0 } }
  cover.tick(200, state)
  earlier()
  await new Promise(setImmediate)
  frames(cover, state, 300, 1400)
  assert.equal($('#loading').hidden, false)
  frames(cover, state, 1500, 2300)
  assert.equal($('#loading').hidden, true)
})
