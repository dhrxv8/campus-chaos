// Server cost of campus life: 50 players spread over the campus, walking, for a few game minutes.
// Prints milliseconds per server tick and what one client downloads, raw and compressed the way
// server/socket.js compresses it. Same players and same seed every run, so two commits compare.
//   node tools/life-bench.js [players=50] [seconds=120] [spread|lawn]
import { createDeflateRaw, constants } from 'node:zlib'
import { performance } from 'node:perf_hooks'

// Everything in the simulation draws from Math.random.
let seed = 11
Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296

const { Hub } = await import('../server/hub.js')
const { TICK, dist } = await import('../client/core/config.js')
const { sites, blocked } = await import('../client/core/world.js')

const players = Number(process.argv[2] || 50)
const seconds = Number(process.argv[3] || 120)
const where = process.argv[4] || 'spread'
const anchors = ['palm', 'plaza', 'mu', 'hayden', 'main', 'lake', 'dorm', 'gym', 'mill', 'eng', 'cafe', 'taco', 'pizza', 'stadium', 'gammage', 'hall', 'lab', 'GLVA', 'GLVCC', 'BYENG', 'HLMK', 'stage', 'loft', 'bar', 'hill']

const hub = new Hub()
const clients = Array.from({ length: players }, (_, i) => {
  const ws = {
    readyState: 1, bufferedAmount: 0, bytes: 0, deflated: 0,
    send(s) {
      this.bytes += Buffer.byteLength(s)
      this.zip.write(s)
      this.zip.flush(constants.Z_SYNC_FLUSH)
    },
    close: () => hub.leave(ws),
  }
  ws.zip = createDeflateRaw({ windowBits: 13, level: 3, memLevel: 6 })
  ws.zip.on('data', (d) => (ws.deflated += d.length))
  hub.message(ws, { t: 'join', name: 'Player ' + i }, 'bench' + i)
  return ws
})
const room = [...hub.rooms.values()][0], people = [...hub.sessions.values()].map((s) => s.p)
const home = people.map((p, i) => {
  if (where === 'lawn') return { x: p.x, y: p.y }
  const at = sites[anchors[i % anchors.length]]
  for (let k = 0; k < 80; k++) {
    const q = { x: at.x + Math.sin(i * 2.4 + k) * (1 + k * 0.2), y: at.y + Math.cos(i * 2.4 + k) * (1 + k * 0.2) }
    if (!blocked(q)) return q
  }
  return { x: p.x, y: p.y }
})
people.forEach((p, i) => Object.assign(p, home[i]))

const times = [], awake = [], seen = []
const settle = () => Promise.all(clients.map((ws) => new Promise((done) => ws.zip.flush(constants.Z_SYNC_FLUSH, () => setImmediate(done)))))
const frames = seconds * TICK, warm = 10 * TICK
for (let f = 1; f <= frames + warm; f++) {
  const start = performance.now()
  for (const [i, ws] of clients.entries()) {
    // A small square walk around the spot each one started on.
    const p = people[i], a = (Math.floor((f + i * 17) / 60) % 4) * Math.PI / 2
    const back = dist(p, home[i]) > 7
    const d = Math.max(0.1, dist(p, home[i]))
    hub.message(ws, { t: 'input', seq: f, x: back ? (home[i].x - p.x) / d : Math.cos(a) * 0.6, y: back ? (home[i].y - p.y) / d : Math.sin(a) * 0.6, run: false })
  }
  hub.tick()
  const took = performance.now() - start
  if (f === warm) {
    await settle()
    for (const ws of clients) ws.bytes = ws.deflated = 0
  }
  // The compressors work off the main thread. Let them keep up.
  else if (f % TICK === 0) await settle()
  if (f <= warm) continue
  times.push(took)
  if (f % TICK === 0) {
    const g = room.g
    awake.push(g.npcs.filter((n) => n.zone !== 'away').length)
    seen.push(people.reduce((a, p) => a + g.npcs.filter((n) => (n.zone || '') === p.zone && dist(n, p) < 38.5).length, 0) / players)
  }
}
await settle()
times.sort((a, b) => a - b)
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length
const perClient = (k) => +(mean(clients.map((c) => c[k])) / seconds / 1000).toFixed(2)
console.log({
  players, seconds, where,
  meanMs: +mean(times).toFixed(2),
  p95Ms: +times[Math.floor(times.length * 0.95)].toFixed(2),
  p99Ms: +times[Math.floor(times.length * 0.99)].toFixed(2),
  awakeMean: +mean(awake).toFixed(1),
  awakeMax: Math.max(...awake),
  peopleInViewMean: +mean(seen).toFixed(1),
  kBpsRaw: perClient('bytes'),
  kBpsCompressed: perClient('deflated'),
})
process.exit(0)
