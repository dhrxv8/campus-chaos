import { visitor,profiles } from './identity.js'
import { WebSocketServer } from 'ws'
import { TICK } from '../client/core/config.js'
import { leaderboard } from './ranking.js'
import { Hub } from './hub.js'
import { ballot } from './ballot.js'
import { sharedYaps, pages } from './pages.js'
import { extra } from './static.js'
import { walkRoute } from '../client/geo/walks.js'
import { sites } from '../client/core/world.js'
export function serve(http) {
  const db = leaderboard(process.env.DATA_DIR || './data')
  const guests=profiles(process.env.DATA_DIR||'./data')
  const dir=process.env.DATA_DIR||'./data',votes=ballot(dir),shared=sharedYaps(dir)
  const flush=()=>{db.flush();guests.flush();votes.flush();shared.flush()}
  const hub = new Hub((entry) => console.warn('REPORT', JSON.stringify(entry)), db,guests,{ballot:votes,shared})
  extra.push(pages({ballot:votes,shared,db}))
  walkRoute(sites.mu, sites.plaza) // Build the path network now, not during the first patrol call.
  setInterval(flush, 2500).unref()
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
  wss.on('connection', (ws, req) => {
    ws.identity=visitor(req)
    ws.alive = true
    const auth = setTimeout(() => {
      if (!hub.sessions.has(ws)) ws.close(1008)
    }, 8000)
    let credits = 90,
      prev = Date.now()
    ws.on('pong', () => (ws.alive = true))
    ws.on('error', () => ws.terminate())
    ws.on('close', () => {
      clearTimeout(auth)
      hub.leave(ws)
    })
    ws.on('message', (bytes, binary) => {
      const now = Date.now()
      credits = Math.min(90, credits + (now - prev) * 0.045) - 1
      prev = now
      if (binary || credits < 0) return ws.close(1008)
      let m
      try {
        m = JSON.parse(bytes.toString())
      } catch {
        return ws.close(1007)
      }
      hub.message(ws, m, req.socket.remoteAddress)
    })
  })
  setInterval(() => hub.tick(), 1000 / TICK)
  setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) ws.terminate()
      else {
        ws.alive = false
        ws.ping()
      }
    }
  }, 20000)
  return hub
}
