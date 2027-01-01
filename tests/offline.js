// Run the built, self-contained script without a network or a GPU and exercise the
// compatibility route. The Three.js object graph has its own scene test.
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import { SPAWN, TICK } from '../client/core/config.js'
import { GAIT, sites } from '../client/core/world.js'
const html = readFileSync('Tempe-Simulator.html', 'utf8')
const startup = html.split('<script id="startup">')[1].split('</script>')[0]
const js = html.split('<script>')[1].split('</script>')[0]
assert.ok(js.length > 400000 && !html.includes('src="./main.js"'))
const paint = new Proxy({ measureText: () => ({ width: 30 }) }, { get: (o, k) => o[k] ?? (() => paint) })
const element = () => ({
  open: false,
  hidden: true,
  style: {},
  dataset: {},
  children: [],
  classList: { add() {}, toggle() {} },
  value: '',
  textContent: '',
  getContext: (k) => (k === 'webgl2' ? null : paint),
  append() {},
  prepend() {},
  remove() {},
  setAttribute() {},
  addEventListener() {},
  blur() {},
  focus() {},
  showModal() {
    this.open = true
  },
  close() {
    this.open = false
  },
})
const data = new Map()
function boot({ search = '', failGL = false } = {}) {
  const elements = Object.fromEntries(
    [...html.matchAll(/id="([^"]+)"/g)].map(([, id]) => ['#' + id, element()]),
  )
  const callbacks = {},
    intervals = []
  const get = (k) => (k === 'dialog' ? elements['#dialog'] : elements[k])
  elements['#stick'].firstElementChild = element()
  elements['#actions [data-touch=Shove]'] = element()
  const label = element()
  elements['#summon'].querySelector = k => k === 'span' ? label : null
  elements['#summon'].lastElementChild = element()
  elements['#loading'].hidden = false
  let attemptedGL = false, recovered = false
  elements['#perspective'].getContext = () => {
    attemptedGL = true
    if (failGL) throw Error('Simulated graphics failure')
    return null
  }
  const document = {
    head: element(),
    body: element(),
    querySelector: get,
    querySelectorAll: () => [],
    createElement: element,
    addEventListener: (k, v) => (callbacks[k] = v),
  }
  let frame
  const globals = {
    document,
    navigator: {},
    atob,
    structuredClone,
    location: new URL('file:///Tempe-Simulator.html' + search),
    localStorage: { getItem: (k) => data.get(k) || null, setItem: (k, v) => data.set(k, v) },
    AbortController,
    console: {
      ...console,
      warn(message, error) {
        if (failGL && error?.message === 'Simulated graphics failure') recovered = true
        else console.warn(message, error)
      },
    },
    performance,
    URL,
    URLSearchParams,
    Event,
    crypto,
    setInterval: (v, n) => intervals.push([n, v]),
    setTimeout() {},
    clearTimeout() {},
    clearInterval() {},
    requestAnimationFrame: (f) => (frame = f),
    addEventListener: (k, v) => (callbacks[k] = v),
    removeEventListener: (k) => delete callbacks[k],
    dispatchEvent: (event) => callbacks[event.type]?.(event),
    innerWidth: 1200,
    innerHeight: 780,
    devicePixelRatio: 1,
  }
  globals.self = globals.window = globals
  vm.runInNewContext(startup, globals)
  vm.runInNewContext(js, globals, { timeout: 20000 })
  frame(1)
  assert.equal(get('#loading').hidden, true)
  assert.equal(get('#loadingHelp').hidden, true)
  assert.equal(callbacks.error, undefined)
  assert.equal(attemptedGL, !search.includes('flat'))
  assert.equal(recovered, failGL && attemptedGL)
  assert.equal(get('#lobby').inert, false)
  assert.equal(get('#join').hidden, false)
  get('#nick').value = 'Tester'
  get('#join').onsubmit({ preventDefault() {}, submitter: { id: 'play' } })
  let ms = 400
  const advance = (n) => {
    for (let i = 0; i < n; i++) {
      for (const [period, f] of intervals) if (period === 50 || ms % period === 0) f()
      ms += 50
    }
    frame(ms)
  }
  advance(1)
  const key = (code, down = true) => callbacks[down ? 'keydown' : 'keyup']({ code, preventDefault() {} })
  return { get, key, advance, callbacks }
}
const { get, key, advance, callbacks } = boot()
assert.match(get('#stats').innerHTML, /75/)
key('KeyJ')
assert.match(get('#content').innerHTML, /Be On Time/)
callbacks.click({ target: { closest: () => ({ dataset: { do: 'start:0' }, blur() {} }) } })
// Roll call puts the player on Palm Walk. Follow the same two turns
// as the browser check, at keyboard jogging speed in the flat renderer.
for (const [code, distance] of [['KeyA', SPAWN.x - sites.hall.x], ['KeyW', SPAWN.y - sites.hall.y]]) {
  key(code)
  advance(Math.round(distance * TICK / GAIT.jog))
  key(code, false)
}
assert.equal(get('#heading').textContent, 'Attendance Legend')
callbacks.pagehide()
const reloaded = boot({ failGL: true })
assert.match(reloaded.get('#stats').innerHTML, /120/)
assert.match(reloaded.get('#stats').innerHTML.replace(/<[^>]*>/g, ''), /3\.30 GPA/)
assert.match(reloaded.get('#stats').innerHTML, /Roll Call Rookie/)
const flat = boot({ search: '?flat=1&muted', failGL: true })
assert.match(flat.get('#stats').innerHTML, /Roll Call Rookie/)
// Sound starts off with or without ?muted.
for (const game of [get, flat.get]) assert.match(game('#sound').innerHTML, /Sound off/)
console.log('Offline script startup, menu, movement, tutorial and reload passed in the test harness.')
