// The game over a bad line: 100 to 250 ms each way, and one packet in fifty lost and sent again
// (a WebSocket keeps order, so everything behind it waits). The real server and the real client,
// on a clock this test turns by hand.
import test from 'node:test'
import assert from 'node:assert/strict'
import { Hub } from '../server/hub.js'
import { connect } from '../client/network.js'
import { LAWN, TICK, rng } from '../client/core/config.js'
import { geo } from '../client/geo/tempe.js'

const metres = (v) => v * geo.unit
function world(seed) {
  const r = rng(seed), queue = [], timers = []
  let clock = 0, order = 0
  const at = (when, run) => queue.push({ when, run, order: order++ })
  const every = (run, ms) => { const t = { run, ms, next: clock + ms }; timers.push(t); return t }
  const line = () => {
    let last = 0
    return (run) => at((last = Math.max(last, clock + 100 + r() * 150 + (r() < 0.02 ? 300 : 0))), run)
  }
  const advance = (ms) => {
    const end = clock + ms
    for (;;) {
      queue.sort((a, b) => a.when - b.when || a.order - b.order)
      const t = timers.filter((t) => !t.off).sort((a, b) => a.next - b.next)[0]
      if (t && t.next <= end && (!queue[0] || t.next <= queue[0].when)) { clock = t.next; t.next += t.ms; t.run() }
      else if (queue[0]?.when <= end) { const e = queue.shift(); clock = e.when; e.run() }
      else break
    }
    clock = end
  }
  return { at, every, line, advance, now: () => clock }
}

test('your own player never rubber-bands, and others glide', (t) => {
  const net = world(11), hub = new Hub()
  const real = { setInterval, clearInterval, setTimeout, clearTimeout, performance: globalThis.performance }
  class Socket {
    readyState = 1
    bufferedAmount = 0
    constructor() {
      const up = net.line(), down = net.line()
      this.server = { readyState: 1, bufferedAmount: 0, close() {}, send: (s) => down(() => this.onmessage?.({ data: s })) }
      this.send = (s) => up(() => hub.message(this.server, JSON.parse(s)))
      up(() => this.onopen())
    }
    close() {}
  }
  Object.assign(globalThis, {
    location: { protocol: 'http:', origin: 'http://campus', search: '' },
    window: { WebSocket: Socket }, WebSocket: Socket,
    setInterval: net.every, clearInterval: (x) => x && (x.off = true), setTimeout: () => 0, clearTimeout: () => {},
  })
  Object.defineProperty(globalThis, 'performance', { value: { now: net.now }, configurable: true })
  try {
    const client = connect({ name: 'A', look: 0, start: 'lawn' }, () => {})
    net.every(() => hub.tick(), 1000 / TICK)
    net.advance(1500)
    const me = [...hub.sessions.values()][0].p, { room } = [...hub.sessions.values()][0]
    const other = room.g.add('other', { name: 'B', start: 'lawn' })
    const park = () => {
      Object.assign(me, { x: LAWN.x, y: LAWN.y })
      Object.assign(other, { x: LAWN.x + 2, y: LAWN.y })
    }
    park()
    net.advance(1500)
    let input = { x: 0, y: 0 }
    net.every(() => client.send({ t: 'input', ...input }), 1000 / TICK)
    // The other student walks up and down the lawn.
    net.every(() => (other.input = { x: 0, y: Math.sin(net.now() / 1900) > 0 ? -1 : 1 }), 50)
    const frame = 1000 / 60, mine = [], theirs = []
    const play = (seconds, keep) => {
      for (let i = 0; i < seconds * 60; i++) {
        net.advance(frame)
        const s = client.sample(net.now() / 1000) // as main.js draws it
        if (!keep) continue
        mine.push({ ...s.me })
        theirs.push({ ...s.players.find((q) => q.id === 'other') })
      }
    }
    input = { x: 0, y: -1 }
    play(0.6)
    play(5, true)
    let back = 0, worst = 0
    for (let i = 1; i < mine.length; i++) {
      const step = mine[i - 1].y - mine[i].y
      back = Math.max(back, -step)
      worst = Math.max(worst, step)
    }
    const jumps = theirs.slice(1).map((q, i) => Math.abs(q.y - theirs[i].y))
    t.diagnostic(`own: worst step back ${metres(back).toFixed(3)} m, longest step ${metres(worst).toFixed(3)} m, other: longest step ${metres(Math.max(...jumps)).toFixed(3)} m (one frame of jogging is 0.051 m)`)
    assert.ok(metres(back) < 0.04, 'pulled back ' + metres(back))
    assert.ok(metres(worst) < 0.2, 'jumped ' + metres(worst))
    assert.ok(metres(Math.max(...jumps)) < 0.15, 'the other player jumped ' + metres(Math.max(...jumps)))
    // Stopping: the screen and the server end up in the same place.
    input = { x: 0, y: 0 }
    play(1.5)
    const s = client.sample(net.now() / 1000).me
    assert.ok(metres(Math.hypot(s.x - me.x, s.y - me.y)) < 0.02, 'screen and server disagree')
    client.stop()
  } finally {
    Object.assign(globalThis, { setInterval: real.setInterval, clearInterval: real.clearInterval, setTimeout: real.setTimeout, clearTimeout: real.clearTimeout })
    Object.defineProperty(globalThis, 'performance', { value: real.performance, configurable: true })
  }
})
