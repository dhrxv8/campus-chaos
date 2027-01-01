import { createHmac } from 'node:crypto'
import { VOICE, dist } from '../client/core/config.js'
import { audible, shared } from '../client/core/spatial.js'
export function ice() {
  const { TURN_URLS, TURN_SECRET, STUN_URL } = process.env
  const servers = [{ urls: STUN_URL || 'stun:stun.l.google.com:19302' }]
  if (TURN_URLS && TURN_SECRET) {
    const username = Math.floor(Date.now() / 1000 + 14400) + ':campus'
    const credential = createHmac('sha1', TURN_SECRET).update(username).digest('base64')
    servers.push({ urls: TURN_URLS.split(',').map((s) => s.trim()), username, credential })
  }
  return servers
}
// A single undirected edge list keeps both ends under the cap even in a crowd.
export function pair(room) {
  const active = [...room.clients.values()].filter((s) => s.p.voice)
  const edges = []
  for (const [i, a] of active.entries())
    for (let j = 0; j < i; j++) {
      const b = active[j],
        d = dist(a.p, b.p)
      if (!audible(a.p, b.p)) continue
      const crew = !!a.p.crew && a.p.crew === b.p.crew
      edges.push([a, b, crew ? -20 : shared(a.p, b.p) ? -10 : d - (a.peers?.includes(b.p.id) ? 0.65 : 0)])
    }
  const byId = new Map(active.map((a) => [a.p.id, []]))
  for (const [a, b] of edges.sort((a, b) => a[2] - b[2])) {
    const x = byId.get(a.p.id),
      y = byId.get(b.p.id)
    if (Math.max(x.length, y.length) < VOICE.peers) {
      x.push(b.p.id)
      y.push(a.p.id)
    }
  }
  for (const s of room.clients.values()) {
    const ids = (byId.get(s.p.id) || []).sort()
    if ((s.peers || []).join() !== ids.join()) room.g.send(s.p, { t: 'peers', ids })
    s.peers = ids
  }
}
export function voiceMessage(s, m) {
  const { room, p } = s
  if (m.t === 'voice') {
    p.voice = !!m.on
    p.speaking = false
    if (p.voice) room.g.send(p, { t: 'ice', servers: ice() })
    pair(room)
    return true
  }
  if (m.t === 'talk') {
    p.speaking = !!(p.voice && m.on)
    return true
  }
  if (m.t !== 'signal') return false
  const q = room.clients.get(m.to)?.p
  if (
    !q ||
    !p.voice ||
    !q.voice ||
    !s.peers?.includes(q.id) ||
    !audible(p, q)
  )
    return true
  if (typeof m.tag !== 'string' || m.tag.length > 40) return true
  const out = { t: 'signal', from: p.id, tag: m.tag }
  if (m.reset) out.reset = true
  else if (['offer', 'answer'].includes(m.sdp?.type) && typeof m.sdp.sdp === 'string')
    out.sdp = { type: m.sdp.type, sdp: m.sdp.sdp }
  else if (typeof m.ice?.candidate === 'string') {
    const { candidate, sdpMid, sdpMLineIndex, usernameFragment } = m.ice
    out.ice = { candidate, sdpMid, sdpMLineIndex, usernameFragment }
  }
  else return true
  room.g.send(q, out)
  return true
}
