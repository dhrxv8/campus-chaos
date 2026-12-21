import { Hub } from '../server/hub.js'
import { TICK, CAP } from '../client/core/config.js'
import assert from 'node:assert/strict'
const bots = Number(process.argv[2] || 100),
  frames = Number(process.argv[3] || 360),
  times = []
let bytes = 0,
  packets = 0
const hub = new Hub()
const clients = Array.from({ length: bots }, (_, i) => {
  const ws = {
    readyState: 1,
    bufferedAmount: 0,
    send(s) {
      bytes += Buffer.byteLength(s)
      packets++
    },
    close: () => hub.leave(ws),
  }
  hub.message(ws, { t: 'join', name: 'Player ' + i }, 'local' + i)
  hub.message(ws, { t: 'voice', on: true })
  return ws
})
assert.equal(hub.rooms.size, Math.ceil(bots / CAP))
for (let f = 1; f <= frames; f++) {
  const start = performance.now()
  for (const [i, client] of clients.entries()) {
    const a = i * 2.4 + Math.floor(f / 97)
    hub.message(client, { t: 'input', seq: f, x: Math.cos(a), y: Math.sin(a), run: i % 2 === 0 })
    if ((i + f) % 180 === 0) hub.message(client, { t: 'chat', text: 'Meet me on Palm Walk!' })
  }
  hub.tick()
  times.push(performance.now() - start)
}
for (const s of hub.sessions.values()) {
  assert.ok(s.peers.length <= 8 && Number.isFinite(s.p.x))
  assert.ok(s.room.clients.size <= CAP)
}
times.sort((a, b) => a - b)
console.log({
  bots,
  rooms: hub.rooms.size,
  frames,
  packets,
  meanMs: +(times.reduce((a, b) => a + b) / frames).toFixed(2),
  p95Ms: +times[Math.floor(frames * 0.95)].toFixed(2),
  p99Ms: +times[Math.floor(frames * 0.99)].toFixed(2),
  overBudget: times.filter((t) => t > 1000 / TICK).length,
  kilobytesPerSecondPerClient: +((bytes * TICK) / bots / frames / 1000).toFixed(1),
})
for (const ws of clients) ws.close()
assert.equal(hub.rooms.size, 0)
