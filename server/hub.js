import { carryOver, resumeRest } from '../client/core/surprise-timer.js'
import { houseName } from '../client/core/houses.js'
import { pack } from '../client/core/wire.js'
import { closet, joinParty } from '../client/core/community.js'
import { allow, joinCrew, openHandset, rememberBlock } from '../client/core/phone.js'
import { catchUp } from '../client/core/surprises.js'
import { Limiter } from '../client/core/safety.js'
import { resume, joinMatch } from '../client/core/arcade.js'
import { bindAura } from '../client/core/aura.js'
import { pair, voiceMessage, relayed } from './voice.js'
import { guard, report } from './guard.js'
import { valid } from './validate.js'
import { moderation } from './moderation.js'
import { tag } from './identity.js'
import { likeness, staffish } from '../client/core/safety.js'
import { blocked, openWalk } from '../client/geo/navigation.js'
import { door } from '../client/core/world.js'
import { randomBytes, randomInt } from 'node:crypto'
import { Game, idle } from '../client/core/game.js'
import { CAP, TICK, dist } from '../client/core/config.js'
// Seconds a player keeps their place after the line drops: same spot, mission, game seat, crew and call.
export const GRACE = 60
// A connection is dropped once its faults add up to this. A message that breaks a handler counts
// for twenty, a malformed one for one. A campus that fails this many ticks running is closed.
const FAULTS = 100, BROKEN = TICK * 5
const ASIDE = 0.35 // radians the arriving camera sits off the line to the host
// How long an invite still works after everyone has gone: a little over ten minutes.
const KEEP = TICK * 660
// What a muted player can't do. Everything else still works.
const posts = new Set(['yap', 'reply', 'dm', 'crewSay', 'host', 'yapShare', 'mailAll', 'mailReply'])
const speaks = (m) =>
  ['chat', 'pin', 'signal', 'talk'].includes(m.t) || (m.t === 'voice' && m.on) || (m.t === 'phone' && posts.has(m.op))
const REPLACED = 'Campus Chaos is open in a newer tab, so this one stopped.'
const unique = () => randomBytes(4).toString('hex')
// No 0/O or 1/I/L, so a code survives being read out loud. 31^8 is about 850 billion.
const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const friendCode = () => Array.from({ length: 8 }, () => letters[randomInt(letters.length)]).join('')
// Keys and passes stay out of the compressed stream, where their size could be probed.
const secret = new Set(['welcome', 'ice'])
export function transmit(ws, m) {
  if (ws.readyState === 1 && ws.bufferedAmount < 512 * 1024) ws.send(JSON.stringify(m), { compress: !secret.has(m.t) })
}
export class Hub {
  constructor(report = () => {}, db, profiles, { ballot, shared, maxRooms = 100, roomsPerAddress = 6, mod = moderation() } = {}) {
    this.moderation = mod
    // A campus costs memory and a share of every tick, so there is a limit to how many can run.
    this.maxRooms = maxRooms
    this.roomsPerAddress = roomsPerAddress
    this.ballot = ballot
    this.shared = shared
    this.profiles=profiles
    this.db = db
    this.report = report
    this.auraBook = new Map()
    this.bans = mod.bans
    this.rooms = new Map()
    this.kept = new Map() // codes of campuses and crews that emptied a short while ago
    this.sessions = new Map()
    this.tickets = new Map() // from the last welcome, good for getting back in
    this.retired = new Set() // tickets of tabs that a newer one replaced
    this.frame = 0
    this.limiter = new Limiter()
  }
  join(ws, data, ip) {
    if (this.sessions.has(ws)) return
    // A replaced tab that missed the news must not take the session back.
    if (this.retired.has(data.ticket)) {
      transmit(ws, { t: 'reject', text: REPLACED })
      ws.close()
      return
    }
    const guest =ws.identity??(
      typeof data.guest === 'string' && /^[a-z0-9-]{16,64}$/i.test(data.guest) ? data.guest : ip)
    const key = ws.identity ?? 'addr:' + tag(ip)
    if (this.bans.has(guest) || this.bans.has(key) || this.bans.has('addr:' + tag(ip))) {
      transmit(ws, { t: 'reject', text: 'Banned from this server.' })
      ws.close()
      return
    }
    if (this.back(ws, data, guest, ip)) return
    if (ws.identity) this.takeOver(ws.identity)
    const found = this.find(data, guest, undefined, ip)
    if (found.text) {
      transmit(ws, { t: 'reject', text: found.text })
      ws.close()
      return
    }
    this.enter(ws, found, data, guest, ip)
  }
  // The same person on a new connection. The ticket proves it, and the browser cookie has to agree.
  back(ws, data, guest, ip) {
    const s = typeof data.ticket === 'string' ? this.tickets.get(data.ticket) : null
    if (!s || (s.ws.identity ?? null) !== (ws.identity ?? null) || s.room.bans.has(guest)) return false
    const { p, room, ws: old } = s
    this.sessions.delete(old)
    old.terminate?.()
    // A new line starts with nothing cached, and hears again who is in its call.
    Object.assign(s, { ws, ip, cache: {}, away: 0, last: this.frame, peers: null })
    this.sessions.set(ws, s)
    this.greet(s, true)
    catchUp(room.g, p)
    pair(room)
    return true
  }
  // One guest, one session. The newest tab wins, so a reload never starts blank and unsaved.
  takeOver(identity) {
    for (const [old, s] of this.sessions) {
      if (old.identity !== identity) continue
      this.retired.add(s.ticket)
      if (this.retired.size > 1000) this.retired.delete(this.retired.values().next().value)
      if (!s.away) transmit(old, { t: 'reject', text: REPLACED })
      // Leaving first writes the save that the new tab is about to read.
      this.leave(old)
      guard('close', () => old.close())
    }
  }
  greet(s, back) {
    this.tickets.delete(s.ticket)
    s.ticket = randomBytes(16).toString('hex')
    this.tickets.set(s.ticket, s)
    const { room, p } = s
    transmit(s.ws, { t: 'welcome', id: p.id, room: room.code, private: room.private, saving: s.saving, champion: this.ballot?.champion(), ticket: s.ticket, back, relay: relayed() })
  }
  // Two kinds of campus. Open: matched with whoever is online. Private: only its code gets you in,
  // and it is never offered to anyone else. A crew code leads to the campus that crew is on.
  find(data, guest, current, ip) {
    const code = typeof data.room === 'string' ? data.room.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) : ''
    if (code) {
      let room = this.rooms.get(code) || [...this.rooms.values()].find((r) => r.g.phone.crews.has(code))
      // An invite outlives its campus: the first friend to use it opens the same one again.
      const kept = !room && this.kept.get(code)
      if (kept && kept.until > this.frame) {
        room = this.rooms.get(kept.room)
        if (!room) {
          const made = this.fresh(kept.private, kept.room, ip)
          if (made.text) return made
          room = made.room
          room.bans = new Set(kept.bans)
        }
      }
      // After a restart of the server everyone comes back with the code they had, and meets again.
      if (!room && data.ticket) {
        if (data.private !== true || code.length !== 8) return this.find({}, guest, current, ip)
        return this.fresh(true, code, ip)
      }
      if (!room) return { text: 'Room not found. Check the code or clear it.' }
      if (room.bans.has(guest)) return { text: 'The host removed you from that campus.' }
      if (room !== current && room.clients.size >= CAP) return { text: 'Room full. Ask your friend to switch campuses.' }
      return { room, crew: room.g.phone.crews.has(code) || room.private || kept?.crew ? code : '', invited: true }
    }
    if (data.private === true) return this.fresh(true, '', ip)
    const open = [...this.rooms.values()].find((r) => !r.private && r.clients.size < CAP && !r.bans.has(guest))
    return open ? { room: open } : this.fresh(false, '', ip)
  }
  // A new campus, if there is room on the server for one more. Only private ones count against an
  // address: open campuses fill up before another starts, and a dorm shares one address.
  fresh(secret, code, ip) {
    if (this.rooms.size >= this.maxRooms) return { text: 'The server is full. Try again in a few minutes.' }
    if (secret && ip && [...this.rooms.values()].filter((r) => r.by === ip).length >= this.roomsPerAddress)
      return { text: 'Too many private campuses from your network. Join one with its code.' }
    const room = this.open(secret, code)
    if (secret) room.by = ip
    return { room, crew: secret ? room.code : '' }
  }
  remember(code, room, crew) {
    this.kept.delete(code)
    this.kept.set(code, { room: room.code, private: room.private, bans: room.bans, crew, until: this.frame + KEEP })
    if (this.kept.size > 2000) this.kept.delete(this.kept.keys().next().value)
  }
  open(secret, code) {
    const clients = new Map()
    while (!code || this.rooms.has(code)) code = secret ? friendCode() : unique().slice(0, 6).toUpperCase()
    const room = { code, clients, private: secret, broken: 0, bans: new Set(), g: new Game((p, m) => transmit(clients.get(p.id)?.ws ?? {}, m)) }
    room.g.auraBook = this.auraBook
    room.g.best = this.db?.top
    room.g.record = this.db?.record
    room.g.report = (m) => this.reported(room, m)
    // Rate limits follow the guest from campus to campus.
    room.g.limiter = this.limiter
    room.g.ballot = this.ballot
    // What friends say on a private campus never gets a web page.
    if (!secret) room.g.shared = this.shared
    room.g.clock = () => this.frame / TICK
    this.rooms.set(code, room)
    return room
  }
  enter(ws, { room, crew, invited }, data, guest, ip, old) {
    const p = room.g.add(unique(), data),
      session = { cache: {}, p, room, ws, guest, ip, last: this.frame, said: [] }
    session.key = ws.identity ?? 'addr:' + tag(ip)
    const wanted = p.name
    p.name = this.naming(room, wanted)
    if (typeof guest === 'string' && guest !== ip) room.g.keys.set(p, guest)
    const saving=this.profiles?.attach(ws.identity,p)
    if (old) {
      // Needs belong to this session. A newly acquired save may be newer than this tab.
      for (const k of ['energy', 'hunger', 'vibes']) p[k] = old[k]
      if (!saving) {
        for (const k of ['chapter', 'cash', 'gpa', 'score', 'owned', ...Object.keys(closet)]) p[k] = old[k]
        Object.assign(p, { aura: old.aura, auraLog: old.auraLog, list: old.list })
      }
    }
    bindAura(room.g, p)
    // An address can be shared by a whole dorm, so it never stands in for a person here.
    openHandset(room.g, p, guest === ip ? p.id : guest, ws.identity)
    if (old) resumeRest(room.g, p, old.rest)
    if (!room.clients.size) room.host = p.id
    room.clients.set(p.id, session)
    this.sessions.set(ws, session)
    room.g.host = room.private ? room.host : null
    session.saving = !!saving
    this.greet(session)
    catchUp(room.g, p)
    if (p.name !== wanted) room.g.tip(p, 'That name isn’t free here, so you’re ' + p.name + '.')
    if (crew) joinCrew(room.g, p, crew)
    if (invited) this.beside(room, p)
    if (resume(room.g, p)) return
    if (typeof data.match === 'string' && data.match) joinMatch(room.g, p, data.match)
    else if (typeof data.party === 'string' && data.party) joinParty(room.g, p, data.party)
  }
  // One of each name on a campus, and none that pose as the people running it.
  naming(room, wanted) {
    if (staffish(wanted)) return 'Guest'
    if (wanted === 'Guest') return wanted
    const taken = new Set([...room.clients.values()].map((s) => likeness(s.p.name)))
    let name = wanted
    for (let n = 2; taken.has(likeness(name)); n++) name = [...wanted].slice(0, 15).join('') + ' ' + n
    return name
  }
  // Every report lands here: players, yaps, messages and memory pins.
  reported(room, m) {
    const by = room.clients.get(m.by), target = room.clients.get(m.target)
    const entry = { ...m, time: new Date().toISOString(), room: room.code }
    if (target) Object.assign(entry, { name: target.p.name, key: target.key, said: target.said.slice() })
    const muted = this.moderation.report(entry, by && tag(by.ip))
    this.report(entry)
    if (!muted) return
    for (const s of this.sessions.values())
      if (s.key === entry.key) {
        Object.assign(s.p, { voice: false, speaking: false })
        pair(s.room)
        s.room.g.tip(s.p, 'Several players reported you. You can’t talk or post for half an hour.')
      }
  }
  // The operator's ban. Returns how many connections it ended.
  ban(key, note) {
    this.moderation.ban(key, note)
    let ended = 0
    for (const [ws, s] of this.sessions) {
      if (s.key !== key && s.guest !== key && 'addr:' + tag(s.ip) !== key) continue
      transmit(ws, { t: 'reject', text: 'Banned from this server.' })
      this.leave(ws)
      guard('close', () => ws.close())
      ended++
    }
    return ended
  }
  // Whoever came by invitation starts a few steps from the crew or the host and facing them, on ground
  // they could walk from.
  beside(room, p) {
    const mate = room.g.phone.crews.get(p.crew)?.ids.find((id) => id !== p.id)
    const host = room.clients.get(mate ?? room.host)?.p
    if (!host || host === p || p.blocks.has(host.id) || host.blocks.has(p.id) || host.zone?.startsWith('game:')) return
    const at = host.zone ? door(host.zone) : host
    const others = [...room.g.players.values()].filter((o) => o !== p && !o.zone)
    // Closer in only where there is no room further out, between walls or among friends.
    const spot = (near, far, apart) => {
      for (let i = 0; i < 40; i++) {
        const a = i * 2.4, r = near + ((far - near) * i) / 40, q = { x: at.x + Math.sin(a) * r, y: at.y + Math.cos(a) * r }
        if (!blocked(q) && openWalk(at, q, 0.1) && others.every((o) => dist(o, q) > apart)) return q
      }
    }
    const q = spot(2.2, 3.4, 1.2) || spot(1.1, 2.2, 0.7)
    if (!q) return
    // Turned their way, body and camera. The camera a little off the line, or the newcomer's own back hides them.
    Object.assign(p, q, { heading: Math.atan2(at.x - q.x, at.y - q.y) })
    room.g.send(p, { t: 'face', yaw: Math.atan2(q.x - at.x, q.y - at.y) + ASIDE })
  }
  // The socket closed. Someone who left is gone; someone who was cut off gets a minute to return.
  drop(ws, cut) {
    const s = this.sessions.get(ws)
    if (!s) return
    const waiting = [...this.sessions.values()].filter((q) => q.away).length
    if (!cut || waiting >= CAP * 4) return this.leave(ws)
    s.away = this.frame + 1
    s.p.input = idle()
    s.p.speaking = false
    // A crew waiting on someone who cannot answer is told why they stand still.
    const run = s.p.task && s.room.g.runs.get(s.p.task.id)
    for (const id of run?.members ?? [])
      if (id !== s.p.id) guard('tip', () => s.room.g.tip(s.room.g.players.get(id), s.p.name + ' lost the signal. Holding their spot.'))
  }
  leave(ws) {
    const s = this.sessions.get(ws)
    if (!s) return
    const { room, p } = s
    this.tickets.delete(s.ticket)
    const crew = p.crew
    // Each step stands alone, so a broken player can still be taken off the campus.
    guard('save', () => this.profiles?.release(ws.identity, p))
    guard('leave', () => room.g.remove(p))
    room.clients.delete(p.id)
    guard('voice', () => pair(room))
    this.sessions.delete(ws)
    if (crew && !room.g.phone.crews.has(crew)) this.remember(crew, room, true)
    if (!room.clients.size) {
      this.remember(room.code, room)
      this.rooms.delete(room.code)
    } else if (p.id === room.host) room.host = room.clients.keys().next().value
    room.g.host = room.private ? room.host : null
  }
  // A failure costs the sender, and nobody else.
  fault(ws, weight) {
    ws.faults = (ws.faults || 0) + weight
    if (ws.faults < FAULTS) return
    report('a connection', 'dropped after repeated faults')
    guard('close', () => ws.close(1008))
  }
  message(ws, msg, ip = '') {
    if (ws.faults >= FAULTS) return
    if (!valid(msg)) return this.fault(ws, 1)
    try {
      this.handle(ws, msg, ip)
    } catch (err) {
      report('message ' + msg.t, err)
      this.fault(ws, 20)
    }
  }
  handle(ws, msg, ip) {
    const s = this.sessions.get(ws)
    if (!s) {
      if (msg.t === 'join') this.join(ws, msg, ip)
      return
    }
    const { p, room } = s
    if (speaks(msg)) {
      if (this.moderation.muted(s.key)) {
        // Signalling and talk flags arrive by themselves, so only a deliberate post gets an answer.
        if (msg.t !== 'signal' && msg.t !== 'talk') room.g.tip(p, 'You’re muted for a while after several reports.')
        return
      }
      if (typeof msg.text === 'string') {
        s.said.push(msg.text.slice(0, 200))
        if (s.said.length > 5) s.said.shift()
      }
    }
    if (msg.t === 'campus') return this.travel(s, msg)
    if (voiceMessage(s, msg)) return
    if (['block', 'report', 'kick', 'ban'].includes(msg.t)) {
      const target = room.clients.get(msg.id)
      if (!target || target === s) return
      if (msg.t === 'block') {
        p.blocks.add(msg.id)
        rememberBlock(room.g, p, target.p)
        pair(room)
        room.g.tip(p, 'Blocked. You can’t see, hear or message each other.')
        return
      }
      if (msg.t === 'report') {
        if ((s.reportAt || 0) > this.frame) return
        s.reportAt = this.frame + TICK * 5
        this.reported(room, { by: p.id, target: target.p.id, kind: 'player', why: ['voice', 'messages', 'behavior'].includes(msg.why) ? msg.why : 'behavior' })
        room.g.tip(p, 'Report sent to the server moderator.')
        return
      }
      // Only the owner of a private campus can remove people, and only from that campus.
      // On the open campus everyone is a stranger, so nobody gets that power.
      if (!room.private || room.host !== p.id) return
      if (msg.t === 'ban') room.bans.add(target.guest)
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
  // Move to another campus on the same connection, or start a crew on this one.
  travel(s, msg) {
    const { ws, p, room, guest, ip } = s
    const oops = (text) => room.g.send(p, { t: 'phone', op: 'oops', text })
    if (!allow(room.g, p, msg.room ? 'code' : 'campus')) return oops('Give it a few seconds and try again.')
    if (msg.crew === true) {
      if (!p.crew) joinCrew(room.g, p, friendCode())
      return
    }
    if (!msg.room && msg.private !== true && !room.private) return oops('You’re already on the open campus.')
    const found = this.find(msg, guest, room, ip)
    if (found.text) return oops(found.text)
    if (found.room === room) {
      if (!found.crew) oops('You’re already on that campus.')
      else if (p.crew === found.crew) oops('You’re already in that crew.')
      else joinCrew(room.g, p, found.crew)
      return
    }
    p.rest = carryOver(room.g, p)
    this.leave(ws)
    this.enter(ws, found, { name: p.name, look: p.look }, guest, ip, p)
  }
  tick() {
    this.frame++
    const weather = guard('weather', () => this.weather?.()) ?? null
    guard('ballot', () => {
      const won = this.frame % (TICK * 5) === 0 && this.ballot?.fresh()
      if (!won) return
      for (const room of this.rooms.values()) {
        room.g.announce(houseName(won.id) + ' is house of the month!')
        room.g.phone.rev++
        for (const { ws } of room.clients.values()) transmit(ws, { t: 'champion', id: won.id })
      }
    })
    for (const [ws, s] of this.sessions) if (s.away && this.frame - s.away > GRACE * TICK) guard('leave', () => this.leave(ws))
    for (const room of this.rooms.values()) {
      try {
        this.step(room, weather)
        room.broken = 0
      } catch (err) {
        report('campus tick', err)
        if (++room.broken >= BROKEN) this.shut(room)
      }
    }
  }
  // A campus that can't be simulated any more is closed. Its players come back to a new one.
  shut(room) {
    for (const { ws, ticket } of [...room.clients.values()]) {
      this.tickets.delete(ticket)
      this.sessions.delete(ws)
      guard('close', () => ws.close(1011))
    }
    room.clients.clear()
    this.rooms.delete(room.code)
  }
  step(room, weather) {
    room.g.weather = weather
    for (const s of room.clients.values()) if (this.frame - s.last > 8) s.p.input = idle()
    room.g.tick(1 / TICK)
    if (this.frame % 3 === 0 || [...room.clients.values()].some((s) => s.zone !== s.p.zone)) {
      pair(room)
      for (const s of room.clients.values()) s.zone = s.p.zone
    }
    // Reuse only public actor fields for this simulation step. Visibility
    // and recipient-specific state are evaluated separately for every guest.
    const publicActors = new Map()
    for (const s of room.clients.values()) {
      const { p, ws, cache, away } = s
      if (away || ws.bufferedAmount > 256 * 1024) continue
      try {
        const state = room.g.snapshot(p, publicActors)
        transmit(ws, pack({ ...state, host: room.private ? room.host : null, private: room.private, count: room.clients.size }, cache))
        s.broken = 0
      } catch (err) {
        report('snapshot', err)
        // One player's view failing must not stop the others getting theirs.
        if ((s.broken = (s.broken || 0) + 1) >= BROKEN) guard('close', () => ws.close(1011))
      }
    }
  }
}
