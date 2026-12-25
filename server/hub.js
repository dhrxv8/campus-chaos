import { pack } from '../client/core/wire.js'
import { joinParty } from '../client/core/community.js'
import { resume, joinMatch } from '../client/core/arcade.js'
import { pair, voiceMessage } from './voice.js'
import { randomBytes } from 'node:crypto'
import { Game, idle } from '../client/core/game.js'
import { CAP, TICK } from '../client/core/config.js'
const unique = () => randomBytes(4).toString('hex')
export function transmit(ws, m) {
  if (ws.readyState === 1 && ws.bufferedAmount < 512 * 1024) ws.send(JSON.stringify(m))
}
export class Hub {
  constructor(report = () => {}, db, profiles) {
    this.profiles=profiles
    this.db = db
    this.report = report
    this.auraBook = new Map()
    this.bans = new Set()
    this.rooms = new Map()
    this.sessions = new Map()
    this.frame = 0
  }
  join(ws, data, ip) {
    if (this.sessions.has(ws)) return
    const guest =ws.identity??(
      typeof data.guest === 'string' && /^[a-z0-9-]{16,64}$/i.test(data.guest) ? data.guest : ip)
    if (this.bans.has(guest)) {
      transmit(ws, { t: 'reject', text: 'Banned from this server.' })
      ws.close()
      return
    }
    const code = typeof data.room === 'string' ? data.room.trim().toUpperCase() : ''
    let room = code ? this.rooms.get(code) : [...this.rooms.values()].find((r) => r.clients.size < CAP)
    if (code && (!room || room.clients.size >= CAP)) {
      transmit(ws, {
        t: 'reject',
        text: !room
          ? 'Room not found. Check the code or clear it.'
          : 'Room full. Ask your friend to switch campuses.',
      })
      ws.close()
      return
    }
    if (!room) {
      const clients = new Map()
      let code
      do {
        code = unique().slice(0, 6).toUpperCase()
      } while (this.rooms.has(code))
      room = { code, clients, g: new Game((p, m) => transmit(clients.get(p.id)?.ws ?? {}, m)) }
      room.g.auraBook = this.auraBook
      room.g.best = this.db?.top
      room.g.record = this.db?.record
      room.g.report = (m) => this.report({ ...m, time: new Date().toISOString(), room: code })
      this.rooms.set(code, room)
    }
    const p = room.g.add(unique(), data),
      session = { cache: {}, p, room, ws, guest, ip, last: this.frame }
    const key = ws.identity ?? data.guest
    if (typeof key === 'string') room.g.keys.set(p, key)
    const saving=this.profiles?.attach(ws.identity,p)
    if (!room.clients.size) room.host = p.id
    room.clients.set(p.id, session)
    this.sessions.set(ws, session)
    room.g.host = room.host
    transmit(ws, { t: 'welcome', id: p.id, room: room.code, saving:!!saving })
    if (resume(room.g, p)) return
    if (typeof data.match === 'string' && data.match) joinMatch(room.g, p, data.match)
    else if (typeof data.party === 'string' && data.party) joinParty(room.g, p, data.party)
  }
  leave(ws) {
    const s = this.sessions.get(ws)
    if (!s) return
    const { room, p } = s
    this.profiles?.release(ws.identity,p)
    room.g.remove(p)
    room.clients.delete(p.id)
    pair(room)
    this.sessions.delete(ws)
    if (!room.clients.size) this.rooms.delete(room.code)
    else if (p.id === room.host) room.host = room.clients.keys().next().value
    room.g.host = room.host
  }
  message(ws, msg, ip = '') {
    if (!msg || typeof msg.t !== 'string') return
    if (msg.t === 'input' && ![msg.x, msg.y].every(Number.isFinite)) return
    if (msg.t === 'join' && msg.look != null && !Number.isFinite(msg.look)) return
    const s = this.sessions.get(ws)
    if (!s) {
      if (msg.t === 'join') this.join(ws, msg, ip)
      return
    }
    const { p, room } = s
    if (voiceMessage(s, msg)) return
    if (['block', 'report', 'kick', 'ban'].includes(msg.t)) {
      const target = room.clients.get(msg.id)
      if (!target || target === s) return
      if (msg.t === 'block') {
        p.blocks.add(msg.id)
        pair(room)
        room.g.tip(p, 'Blocked for this session.')
        return
      }
      if (msg.t === 'report') {
        if ((s.reportAt || 0) > this.frame) return
        s.reportAt = this.frame + TICK * 5
        this.report({
          time: new Date().toISOString(),
          room: room.code,
          by: p.id,
          target: target.p.id,
          name: target.p.name,
          kind: 'player',
        })
        room.g.tip(p, 'Report sent to the server moderator.')
        return
      }
      if (room.host !== p.id) return
      if (msg.t === 'ban') this.bans.add(target.guest)
      transmit(target.ws, { t: 'reject', text: 'Removed by room host.' })
      this.leave(target.ws)
      target.ws.close()
      return
    }
    if (msg.t === 'input') {
      s.last = this.frame
      p.seq = Number.isFinite(msg.seq) ? msg.seq >>> 0 : 0
    }
    room.g.action(p, msg)
  }
  tick() {
    this.frame++
    for (const room of this.rooms.values()) {
      for (const s of room.clients.values()) if (this.frame - s.last > 8) s.p.input = idle()
      room.g.tick(1 / TICK)
      if (this.frame % 3 === 0 || [...room.clients.values()].some((s) => s.zone !== s.p.zone)) {
        pair(room)
        for (const s of room.clients.values()) s.zone = s.p.zone
      }
      // Reuse only public actor fields for this simulation step. Visibility
      // and recipient-specific state are evaluated separately for every guest.
      const publicActors = new Map()
      for (const { p, ws, cache } of room.clients.values()) {
        if (ws.bufferedAmount > 256 * 1024) continue
        const state = room.g.snapshot(p, publicActors)
        transmit(ws, pack({ ...state, host: room.host, count: room.clients.size }, cache))
      }
    }
  }
}
