import { visitor,profiles } from './identity.js'
import { WebSocketServer } from 'ws'
import { TICK } from '../client/core/config.js'
import { leaderboard } from './ranking.js'
import { Hub } from './hub.js'
import { guard } from './guard.js'
import { weather } from './weather.js'
import { allowance } from './allowance.js'
import { ballot } from './ballot.js'
import { sharedYaps, pages } from './pages.js'
import { extra } from './static.js'
import { walkRoute } from '../client/geo/walks.js'
import { sites, crowd } from '../client/core/world.js'
// Who is on the other end. Behind a proxy the socket only shows the proxy, which adds the real address
// to the end of X-Forwarded-For. That is believed from a private network, or for TRUST_PROXY hops.
const INSIDE = /^(::ffff:)?(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)|^(::1$|f[cd])/
export function address(req, hops = process.env.TRUST_PROXY) {
  const peer = req.socket.remoteAddress || ''
  const chain = String(req.headers['x-forwarded-for'] || '').split(',').map((s) => s.trim()).filter(Boolean)
  const back = hops === undefined || hops === '' ? (INSIDE.test(peer) ? 1 : 0) : Number(hops) || 0
  return (back && chain.at(-Math.min(back, chain.length))) || peer
}
export function serve(http) {
  const db = leaderboard(process.env.DATA_DIR || './data')
  const guests=profiles(process.env.DATA_DIR||'./data')
  const dir=process.env.DATA_DIR||'./data',votes=ballot(dir),shared=sharedYaps(dir)
  const flush=()=>{db.flush();guests.flush();votes.flush();shared.flush()}
  const limit = (name) => Number(process.env[name]) || undefined
  const hub = new Hub((entry) => console.warn('REPORT', JSON.stringify(entry)), db,guests,
    {ballot:votes,shared,maxRooms:limit('MAX_ROOMS'),roomsPerAddress:limit('ROOMS_PER_ADDRESS')})
  extra.push(pages({ballot:votes,shared,db}))
  crowd() // Place the crowd before anyone is waiting on it.
  walkRoute(sites.mu, sites.plaza) // Build the path network now, not during the first patrol call.
  weather.start()
  hub.weather = weather.now
  setInterval(() => guard('save', flush), 2500).unref()
  process.on('exit', flush)
  process.on('SIGTERM', () => {
    flush()
    process.exit(0)
  })
  const wss = new WebSocketServer({
    server: http,
    path: '/play',
    maxPayload: 24576,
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
