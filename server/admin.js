// The operator's door. It does not exist unless ADMIN_TOKEN is set (16 characters or more).
//   curl -H "Authorization: Bearer $ADMIN_TOKEN" https://host/admin/reports
//   curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" "https://host/admin/ban?key=KEY&note=why"
//   curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" "https://host/admin/unban?key=KEY"
import { createHash, timingSafeEqual } from 'node:crypto'
import { address } from './address.js'

const digest = (s) => createHash('sha256').update(s).digest()
export function admin(hub, token = process.env.ADMIN_TOKEN) {
  const on = typeof token === 'string' && token.length >= 16
  if (token && !on) console.warn('ADMIN_TOKEN is too short, so the admin routes stay off.')
  const wrong = new Map()
  return (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    if (!on || !url.pathname.startsWith('/admin/')) return false
    const say = (status, body) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
      res.end(JSON.stringify(body))
      return true
    }
    // Ten wrong guesses a minute from one address, then it waits.
    const who = address(req), now = Date.now(), tries = wrong.get(who)
    if (tries && now - tries.since < 60000 && tries.count >= 10) return say(429, { error: 'Wait a minute.' })
    const given = /^Bearer (.+)$/.exec(req.headers.authorization || '')?.[1]
    if (!given || !timingSafeEqual(digest(given), digest(token))) {
      if (wrong.size > 1000) wrong.clear()
      wrong.set(who, tries && now - tries.since < 60000 ? { since: tries.since, count: tries.count + 1 } : { since: now, count: 1 })
      return say(401, { error: 'No.' })
    }
    const key = url.searchParams.get('key')
    if (url.pathname === '/admin/reports' && req.method === 'GET') return say(200, hub.moderation.list())
    if (req.method !== 'POST' || !key || key.length > 100) return say(400, { error: 'POST /admin/ban or /admin/unban with ?key=' })
    if (url.pathname === '/admin/ban') return say(200, { banned: key, disconnected: hub.ban(key, (url.searchParams.get('note') || '').slice(0, 200)) })
    if (url.pathname === '/admin/unban') return say(200, { unbanned: hub.moderation.unban(key) })
    return say(404, { error: 'Unknown.' })
  }
}
