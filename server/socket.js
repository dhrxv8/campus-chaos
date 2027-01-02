import { visitor,profiles,useSecret } from './identity.js'
import { address } from './address.js'
import { moderation } from './moderation.js'
import { admin } from './admin.js'
import { WebSocketServer } from 'ws'
import { TICK } from '../client/core/config.js'
import { leaderboard } from './ranking.js'
import { Hub } from './hub.js'
import { guard } from './guard.js'
import { weather } from './weather.js'
import { allowance } from './allowance.js'
import { ballot } from './ballot.js'
import { sharedYaps, pages } from './pages.js'
import { extra, setBook } from './static.js'
import { walkRoute } from '../client/geo/walks.js'
import { sites, crowd } from '../client/core/world.js'
export function serve(http) {
  const db = leaderboard(process.env.DATA_DIR || './data')
  const guests=profiles(process.env.DATA_DIR||'./data')
  const dir=process.env.DATA_DIR||'./data',votes=ballot(dir),shared=sharedYaps(dir)
  useSecret(dir)
  setBook(guests)
  const mod=moderation(dir)
  const flush=()=>{db.flush();guests.flush();votes.flush();shared.flush();mod.flush()}
  const limit = (name) => Number(process.env[name]) || undefined
  const hub = new Hub((entry) => console.warn('REPORT', JSON.stringify(entry)), db,guests,
    {ballot:votes,shared,mod,maxRooms:limit('MAX_ROOMS'),roomsPerAddress:limit('ROOMS_PER_ADDRESS')})
  extra.push(admin(hub), pages({ballot:votes,shared,db}))
  crowd() // Place the crowd before anyone is waiting on it.
  walkRoute(sites.mu, sites.plaza) // Build the path network now, not during the first patrol call.
  weather.start()
  hub.weather = weather.now
  const save=()=>{for(const file of [db,guests,votes,shared,mod])guard('save',()=>file.persist())}
  setInterval(save, 2500).unref()
  process.on('exit', flush)
  // Stopping: save, tell every player to come back (1012, which they retry), then leave.
  let stopping = false
  const stop = () => {
    if (stopping) return
    stopping = true
    guard('save', flush)
    http.close?.()
    for (const ws of wss.clients) guard('close', () => ws.close(1012))
    // Saving again on the way out covers whoever left in between.
    setTimeout(() => process.exit(0), wss.clients.size ? 500 : 0)
  }
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
  const wss = new WebSocketServer({
    server: http,
    path: '/play',
    maxPayload: 24576,
    // A snapshot is much like the one before it, so a window big enough to hold one cuts the traffic
    // to about a quarter. Each line keeps about 70 KB for it. Nothing from the players needs one.
    perMessageDeflate: {
      serverMaxWindowBits: 13,
      clientNoContextTakeover: true,
      zlibDeflateOptions: { level: 3, memLevel: 6 },
    },
    verifyClient: ({ origin, req }) => {
      if (!origin) return true
      try {
        return process.env.ALLOWED_ORIGINS
          ? process.env.ALLOWED_ORIGINS.split(',').includes(origin)
          : new URL(origin).host === req.headers.host
      } catch {
        return false
      }
    },
  })
  wss.on('connection', (ws, req) => guard('connection', () => {
    ws.identity=visitor(req)
    ws.alive = true
    const auth = setTimeout(() => {
      if (!hub.sessions.has(ws)) guard('auth', () => ws.close(1008))
    }, 8000)
    const spend = allowance(), ip = address(req)
    ws.on('pong', () => (ws.alive = true))
    ws.on('error', () => ws.terminate())
    ws.on('close', (code) => {
      clearTimeout(auth)
      // 1006 is a line that went dead, 4000 a page that gave up on a silent one. Both come back.
      guard('close', () => hub.drop(ws, code === 1006 || code === 4000))
    })
    ws.on('message', (bytes, binary) => guard('socket', () => {
      const state = spend()
      if (binary || state === 'flood') return ws.close(1008)
      let m
      try {
        m = JSON.parse(bytes.toString())
      } catch {
        return ws.close(1007)
      }
      if (state === 'late' && m?.t === 'input') return
      hub.message(ws, m, ip)
    }))
  }))
  setInterval(() => guard('tick', () => hub.tick()), 1000 / TICK)
  setInterval(() => guard('ping', () => {
    for (const ws of wss.clients) {
      if (!ws.alive) ws.terminate()
      else {
        ws.alive = false
        ws.ping()
      }
    }
  }), 20000)
  return hub
}
