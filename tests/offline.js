// Run the built, self-contained script without a network or a GPU and exercise the
// compatibility route. The Three.js object graph has its own scene test.
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const html = readFileSync('Tempe-Simulator.html', 'utf8')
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
function boot() {
  const elements = Object.fromEntries(
    [...html.matchAll(/id="([^"]+)"/g)].map(([, id]) => ['#' + id, element()]),
  )
  const callbacks = {},
    intervals = []
  const get = (k) => (k === 'dialog' ? elements['#dialog'] : elements[k])
  elements['#stick'].firstElementChild = element()
  elements['[data-do=sound]'] = element()
  const document = {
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
    location: { protocol: 'file:', search: '' },
    localStorage: { getItem: (k) => data.get(k) || null, setItem: (k, v) => data.set(k, v) },
    AbortController,
    console,
    performance,
    URL,
    URLSearchParams,
    crypto,
    setInterval: (v, n) => intervals.push([n, v]),
    setTimeout() {},
    clearTimeout() {},
    clearInterval() {},
    requestAnimationFrame: (f) => (frame = f),
    addEventListener: (k, v) => (callbacks[k] = v),
    innerWidth: 1200,
    innerHeight: 780,
    devicePixelRatio: 1,
  }
  globals.self = globals.window = globals
  vm.runInNewContext(js, globals, { timeout: 20000 })
  frame(1)
  get('#nick').value = 'Tester'
  get('#join').onsubmit({ preventDefault() {} })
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
key('KeyS')
advance(126)
key('KeyS',false)
key('KeyA')
advance(517)
key('KeyA',false)
key('KeyW')
advance(213)
key('KeyW',false)
assert.equal(get('#heading').textContent, 'Attendance Legend')
callbacks.pagehide()
const reloaded = boot()
assert.match(reloaded.get('#stats').innerHTML, /120/)
assert.match(reloaded.get('#stats').innerHTML, /3.30 GPA/)
assert.match(reloaded.get('#stats').innerHTML, /Roll Call Rookie/)
console.log('Offline script startup, menu, movement, tutorial and reload passed in the test harness.')
