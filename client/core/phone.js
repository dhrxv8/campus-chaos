// Everything the in-game phone can do. It runs inside Game, so the server and solo play share it.
// Nothing here goes in the 20 Hz snapshot except crewmates: feeds are sent when an app is open.
// Yap is anonymous. Never send an author id, key or name to a client, only `mine` and counts.
import { clean, personal, Limiter } from './safety.js'
import { clamp, dist } from './config.js'
import { sites, privateZone } from './world.js'
import { safePoint } from '../geo/navigation.js'
import { joinParty, leaveRoom } from './community.js'
import { patrolTick, dispatch } from './patrol.js'
import { houseName } from './houses.js'
import { initSurprises, surpriseTick, startStorm, replyAll, mailPage, loud, orderBoba } from './surprises.js'
import { rumors, gossip, reasons, mom, sterling, posed } from './phone-lines.js'
export { patrol } from './patrol.js'

export const CREW = 8 // One microphone link per crewmate, and voice allows eight of them.
export const PARTY_MINUTES = 10
export const venues = ['plaza', 'stage', 'mu', 'main', 'mill', 'GLVCC', 'lake', 'hill', 'stadium']
const str = (v) => (typeof v === 'string' ? v : '')
const pick = (list) => list[Math.floor(Math.random() * list.length)]

export function initPhone(g) {
  g.limiter = new Limiter()
  g.clock = () => g.time
  g.phone = {
    handsets: new Map(), // player id -> handset
    saved: new Map(), // guest key -> handset, so a rejoin keeps blocks and hidden authors
    yaps: [], count: 0, quad: [], threads: new Map(), events: [], crews: new Map(), units: [],
    rev: 1, nextGossip: 0,
  }
  initSurprises(g)
  for (const [i, text] of rumors.entries()) addYap(g, text, null, -400 - i * 710, (i * 7) % 5 + 1)
}
export const allow = (g, p, kind) => g.limiter.allow(keyOf(g, p), kind, g.clock())
const keyOf = (g, p) => g.phone.handsets.get(p.id)?.key ?? p.id
export function openHandset(g, p, key = p.id, voter = null) {
  const old = g.phone.saved.get(key)
  const h = { key, voter, view: null, since: g.time, next: 0, seen: 0, read: new Map(), friendsOnly: false, hidden: new Set(), blocked: new Map(), ...old && { surprised: old.surprised, surprise: old.surprise, barred: old.barred, friendsOnly: old.friendsOnly, hidden: old.hidden, blocked: old.blocked } }
  g.phone.handsets.set(p.id, h)
  if (key !== p.id) g.phone.saved.set(key, h)
  if (g.phone.saved.size > 600) g.phone.saved.delete(g.phone.saved.keys().next().value)
  // A block follows the person through a rejoin, not just the session.
  for (const q of g.players.values()) {
    if (q === p) continue
    const other = g.phone.handsets.get(q.id)
    if (h.blocked.has(other?.key)) p.blocks.add(q.id)
    if (other?.blocked.has(key)) q.blocks.add(p.id)
  }
  g.phone.rev++
}
export function rememberBlock(g, p, q) {
  g.phone.handsets.get(p.id)?.blocked.set(keyOf(g, q), q.name)
  if (p.crew && p.crew === q.crew) leaveCrew(g, p)
  p.friends = p.friends.filter((id) => id !== q.id)
  q.friends = q.friends.filter((id) => id !== p.id)
  g.phone.rev++
}
export function closeHandset(g, p) {
  leaveCrew(g, p)
  const f = g.phone
  f.handsets.delete(p.id)
  for (const e of [...f.events]) {
    e.going.delete(p.id)
    if (e.host === p.id && (e.home || !e.going.size)) dropEvent(g, e, 'The host left, so the party is off.')
  }
  for (const [id, t] of f.threads) if (!t.ids.some((i) => f.handsets.has(i))) f.threads.delete(id)
  f.rev++
}
const strangers = (a, b) => a.blocks.has(b.id) || b.blocks.has(a.id)
export function note(g, p, app, title, text, id) {
  g.send(p, { t: 'phone', op: 'note', app, title, text, id })
}

// ---- Campus chat history (the live messages still travel as normal chat) ----
export function quadPost(g, p, text) {
  g.phone.quad.push({ id: p.id, name: p.name, text, at: g.time })
  if (g.phone.quad.length > 40) g.phone.quad.shift()
  g.phone.rev++
}

// ---- Yap ----
function addYap(g, text, p, at = g.time, base = 0) {
  g.phone.yaps.unshift({
    id: String(++g.phone.count), key: p && keyOf(g, p), by: p?.id, text, at, base,
    votes: new Map(), replies: [], reports: new Set(),
  })
  const extra = g.phone.yaps.length - 60
  if (extra > 0) g.phone.yaps.splice(-extra)
  g.phone.rev++
}
// The campus itself posts about chaos that really happened. Labelled, so nobody mistakes it for a student.
export function spill(g, kind, data = {}) {
  if (g.phone.nextGossip > g.time) return
  g.phone.nextGossip = g.time + 25
  addYap(g, pick(gossip[kind]).replace(/\{(\w+)\}/g, (_, k) => data[k] || 'someone'), null, g.time, 1)
}
const score = (y) => y.base + [...y.votes.values()].reduce((a, b) => a + b, 0)
const shown = (g, h, y) => y.reports.size < 3 && score(y) > -5 && !(y.key && h.hidden.has(y.key)) && !y.reports.has(h.key)
const publicYap = (h, y) => ({
  id: y.id, text: y.text, at: y.at, score: score(y), vote: y.votes.get(h.key) || 0,
  replies: y.replies.length, mine: !!y.key && y.key === h.key, campus: !y.key,
})
function yapText(g, p, value, len) {
  const text = clean(value, len)
  if (!text) return void g.tip(p, 'Keep it campus friendly.')
  if (personal(text)) return void g.tip(p, 'No links, numbers or contact info on Yap.')
  return text
}
function yapping(g, p, h, a) {
  const f = g.phone
  if (a.op === 'yap') {
    const text = yapText(g, p, a.text, 160)
    if (!text) return
    if (f.yaps.some((y) => y.key === h.key && y.text === text)) return g.tip(p, 'You already yapped that.')
    if (!allow(g, p, 'yap')) return g.tip(p, 'Two yaps every 40 seconds. Let it marinate.')
    addYap(g, text, p)
    return g.send(p, { t: 'phone', op: 'sent' })
  }
  const y = f.yaps.find((y) => y.id === a.id)
  if (!y) return g.tip(p, 'That yap is gone.')
  const r = a.reply ? y.replies.find((r) => r.id === a.reply) : null
  if (a.reply && !r) return
  const post = r || y
  if (a.op === 'vote' && [1, 0, -1].includes(a.v)) {
    if (post !== y || y.key === h.key || !allow(g, p, 'vote')) return
    if (a.v) y.votes.set(h.key, a.v)
    else y.votes.delete(h.key)
    const total = score(y), author = g.players.get(y.by)
    if (author && [5, 10, 25].includes(total) && !(y.best >= total)) {
      y.best = total
      author.vibes = Math.min(100, author.vibes + 10)
      note(g, author, 'yap', 'Yap', 'Your yap hit ' + total + ' upvotes. Aura rising.', y.id)
    }
  }
  if (a.op === 'reply') {
    const text = yapText(g, p, a.text, 140)
    if (!text) return
    if (y.replies.length >= 40) return g.tip(p, 'This thread is full.')
    if (!allow(g, p, 'reply')) return g.tip(p, 'Slow down a little.')
    y.replies.push({ id: String(++f.count), key: h.key, by: p.id, text, at: g.time, reports: new Set() })
    const author = g.players.get(y.by)
    if (author && author !== p) note(g, author, 'yap', 'Yap', 'New reply to your yap', y.id)
    g.send(p, { t: 'phone', op: 'sent' })
  }
  if (a.op === 'yapDelete' && post.key === h.key) {
    if (r) y.replies.splice(y.replies.indexOf(r), 1)
    else f.yaps.splice(f.yaps.indexOf(y), 1)
  }
  if (a.op === 'yapReport' && post.key !== h.key && !post.reports.has(h.key)) {
    if (!allow(g, p, 'report')) return g.tip(p, 'Too many reports at once.')
    post.reports.add(h.key)
    g.report?.({ kind: 'yap', by: p.id, target: post.by, text: post.text })
    g.tip(p, 'Reported and hidden for you.')
  }
  // Hides this author on Yap only. Blocking their player too would make them vanish and give them away.
  if (a.op === 'yapHide' && post.key && post.key !== h.key) {
    h.hidden.add(post.key)
    g.tip(p, 'You won’t see yaps from that person.')
  }
  // A shared yap's web page follows the yap: new replies appear, and a deleted or reported one comes down.
  if (y.page) publish(g, y)
  f.rev++
}
// ---- Web pages for shared yaps (the server supplies g.shared, and only on the open campus) ----
function publish(g, y) {
  const up = g.phone.yaps.includes(y) && y.reports.size < 3 && score(y) > -5
  const names = new Map(y.key ? [[y.key, 'OP']] : [])
  const replies = y.replies.filter((r) => r.reports.size < 3).map((r) => {
    if (!names.has(r.key)) names.set(r.key, 'Anon ' + (names.size + (y.key ? 0 : 1)))
    return { who: names.get(r.key), text: r.text }
  })
  const slug = g.shared.save(y.page, up ? { text: y.text, at: Date.now() - (g.time - y.at) * 1000, score: score(y), campus: !y.key, replies } : null, y.key)
  y.page = (up && slug) || null
}
function share(g, p, h, a) {
  if (!g.shared) return g.tip(p, 'Only open campus yaps can be shared.')
  if (a.op === 'unshare') {
    const n = g.shared.removeAll(h.key)
    for (const y of g.phone.yaps) if (y.key === h.key) y.page = null
    return g.tip(p, n ? 'Taken off the web: ' + n + '.' : 'None of your yaps are on the web.')
  }
  const y = g.phone.yaps.find((y) => y.id === a.id)
  if (!y || !shown(g, h, y)) return g.tip(p, 'That yap is gone.')
  if (!allow(g, p, 'share')) return g.tip(p, 'Give it a minute before sharing more.')
  if (y.page && !g.shared.get(y.page)) y.page = null
  publish(g, y)
  if (!y.page) return g.tip(p, 'That yap can’t go on the web.')
  g.send(p, { t: 'phone', op: 'link', path: '/yap/' + y.page })
}

// ---- House of the month ----
function castVote(g, p, h, a) {
  if (!g.ballot) return g.tip(p, 'Play online to vote.')
  if (!h.voter) return g.tip(p, 'Allow cookies for this site to vote. It keeps the count honest.')
  if (!allow(g, p, 'ballot')) return g.tip(p, 'Slow down a little.')
  if (g.ballot.vote(h.voter, str(a.id))) g.tip(p, houseName(a.id) + ' has your vote. You can change it until the month ends.')
  g.phone.rev++
}

// ---- Direct messages ----
const threadId = (a, b) => [a, b].sort().join('+')
function message(g, p, h, a) {
  const f = g.phone, q = g.players.get(a.id)
  if (!q || q === p) return g.tip(p, 'They left campus.')
  const id = threadId(p.id, q.id)
  if (a.op === 'dmReport') {
    const theirs = (f.threads.get(id)?.list || []).filter((m) => m.by === q.id).slice(-5).map((m) => m.text)
    if (!theirs.length) return g.tip(p, 'There’s nothing from them to report.')
    if (!allow(g, p, 'report')) return g.tip(p, 'Too many reports at once.')
    g.report?.({ kind: 'dm', by: p.id, target: q.id, name: q.name, text: theirs })
    return g.tip(p, 'Messages reported to the server moderator.')
  }
  const other = f.handsets.get(q.id)
  if (strangers(p, q) || (other.friendsOnly && !q.friends.includes(p.id) && !(p.crew && p.crew === q.crew)))
    return g.tip(p, 'That message can’t be delivered.')
  const text = clean(a.text, 200)
  if (!text) return g.tip(p, 'Keep it campus friendly.')
  if (!allow(g, p, 'dm')) return g.tip(p, 'Slow down a little.')
  if (!f.threads.has(id)) f.threads.set(id, { ids: [p.id, q.id], names: { [p.id]: p.name, [q.id]: q.name }, list: [], total: 0 })
  const t = f.threads.get(id)
  t.list.push({ by: p.id, text, at: g.time })
  t.total++
  if (t.list.length > 30) t.list.shift()
  h.read.set(id, t.total)
  if (!(other.view?.app === 'dm' && other.view.id === p.id)) note(g, q, 'dm', p.name, text, p.id)
  g.send(p, { t: 'phone', op: 'sent' })
  f.rev++
}

// ---- Crews: a code, a group chat and a voice channel that ignores distance ----
export const sameCrew = (a, b) => !!a.crew && a.crew === b.crew
const crewOf = (g, p) => g.phone.crews.get(p.crew)
export function joinCrew(g, p, code) {
  if (p.crew === code) return true
  const crew = g.phone.crews.get(code) || { code, ids: [], list: [] }
  if (crew.ids.length >= CREW) return void g.tip(p, 'That crew is full. Eight students maximum.')
  if (crew.ids.some((id) => strangers(p, g.players.get(id)))) return void g.tip(p, 'You can’t join that crew.')
  leaveCrew(g, p)
  g.phone.crews.set(code, crew)
  for (const id of crew.ids) note(g, g.players.get(id), 'crew', 'Crew', p.name + ' joined your crew')
  crew.ids.push(p.id)
  p.crew = code
  g.phone.rev++
  return true
}
export function leaveCrew(g, p) {
  const crew = crewOf(g, p)
  p.crew = null
  if (!crew) return
  crew.ids = crew.ids.filter((id) => id !== p.id)
  if (!crew.ids.length) g.phone.crews.delete(crew.code)
  for (const id of crew.ids) note(g, g.players.get(id), 'crew', 'Crew', p.name + ' left the crew')
  g.phone.rev++
}
function crewSay(g, p, a) {
  const crew = crewOf(g, p), text = clean(a.text, 200)
  if (!crew) return g.tip(p, 'Join a crew first.')
  if (!text) return g.tip(p, 'Keep it campus friendly.')
  if (!allow(g, p, 'crew')) return g.tip(p, 'Slow down a little.')
  crew.list.push({ by: p.id, name: p.name, text, at: g.time })
  if (crew.list.length > 40) crew.list.shift()
  for (const id of crew.ids)
    if (id !== p.id && g.phone.handsets.get(id)?.view?.app !== 'crew') note(g, g.players.get(id), 'crew', p.name + ' · Crew', text)
  g.send(p, { t: 'phone', op: 'sent' })
  g.phone.rev++
}
export function crewState(g, p) {
  const crew = crewOf(g, p)
  if (!crew) return []
  return crew.ids.filter((id) => id !== p.id).map((id) => {
    const q = g.players.get(id)
    return { id, name: q.name, x: Math.round(q.x), y: Math.round(q.y), voice: !!q.voice, talking: !!q.speaking }
  })
}

// ---- Party calendar ----
const live = (g, e) => g.time >= e.at && g.time < e.end
function dropEvent(g, e, why) {
  g.phone.events = g.phone.events.filter((x) => x !== e)
  if (why) for (const id of e.going) if (g.players.has(id)) note(g, g.players.get(id), 'party', e.title, why)
  if (e.party && ![...g.players.values()].some((q) => q.zone === 'party:' + e.party)) g.parties.delete(e.party)
  g.phone.rev++
}
function hostEvent(g, p, a) {
  const title = clean(a.title, 40), home = a.site === 'home'
  if (!title) return g.tip(p, 'Give it a friendly name.')
  if (!home && !venues.includes(a.site)) return
  if (![0, 2, 5, 15, 30].includes(a.wait)) return
  if (g.phone.events.some((e) => e.host === p.id)) return g.tip(p, 'You already have a party on the calendar.')
  if (g.phone.events.length >= 12) return g.tip(p, 'The calendar is full tonight.')
  if (!allow(g, p, 'host')) return g.tip(p, 'Give it a couple of minutes before planning another.')
  const at = g.time + a.wait * 60
  const e = { id: String(++g.phone.count), title, site: home ? 'loft' : a.site, home, host: p.id, name: p.name, at, end: at + PARTY_MINUTES * 60, going: new Set([p.id]), told: a.wait === 0 }
  g.phone.events.push(e)
  g.phone.events.sort((x, y) => x.at - y.at)
  g.phone.rev++
  g.send(p, { t: 'phone', op: 'sent' })
  for (const q of g.players.values())
    if (q !== p && !strangers(p, q)) note(g, q, 'party', title, p.name + ' is hosting ' + (a.wait ? 'in ' + a.wait + ' min' : 'right now'), e.id)
}
function goTo(g, p, e) {
  if (!live(g, e)) return g.tip(p, e.at > g.time ? 'Doors aren’t open yet.' : 'That party is over.')
  if (e.party && p.zone === 'party:' + e.party) return g.tip(p, 'You’re already there.')
  if (p.task || p.ride || p.vehicle) return g.tip(p, 'Leave your mission or ride first.')
  if (privateZone(p.zone)) return g.tip(p, 'Leave the room you’re in first. Press E.')
  if (p.match) return g.tip(p, 'Finish your game first.')
  p.seated = null
  if (e.home) {
    if (!g.parties.has(e.party)) {
      e.party = crypto.randomUUID()
      g.parties.set(e.party, { host: e.host, music: 1 })
    }
    joinParty(g, p, e.party)
  } else {
    if (p.zone) leaveRoom(g, p)
    const s = sites[e.site], a = Math.random() * 6.28, r = 1.5 + Math.random() * 2.5
    Object.assign(p, safePoint(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r), { zone: '', vx: 0, vy: 0, following: null })
    g.tip(p, 'Welcome to ' + e.title + '!')
  }
  e.going.add(p.id)
  g.phone.rev++
}
function partying(g, p, a) {
  if (a.op === 'host') return hostEvent(g, p, a)
  const e = g.phone.events.find((e) => e.id === a.id), host = g.players.get(e?.host)
  if (!e || (host && strangers(p, host))) return g.tip(p, 'That party is off the calendar.')
  if (a.op === 'go') return goTo(g, p, e)
  if (a.op === 'rsvp') {
    if (e.going.has(p.id) && e.host !== p.id) e.going.delete(p.id)
    else {
      e.going.add(p.id)
      if (host && host !== p) note(g, host, 'party', e.title, p.name + ' is going', e.id)
    }
  }
  if (a.op === 'cancel' && e.host === p.id) dropEvent(g, e, 'The host cancelled this one.')
  g.phone.rev++
}
// Outdoor parties have music and lift your mood while you stay.
export const partyNear = (g, p) => !p.zone && g.phone.events.some((e) => !e.home && live(g, e) && dist(p, sites[e.site]) < 13)

// ---- Calls. Every contact is made up, and nothing here can reach a real phone ----
function call(g, p, a) {
  const h = g.phone.handsets.get(p.id)
  const answer = (lines, who) => g.send(p, { t: 'phone', op: 'line', to: a.to, who, lines })
  if (!allow(g, p, 'call')) return answer(['Your line is busy. Try again in a moment.'], 'Operator')
  if (a.to === 'patrol') {
    if (!Object.hasOwn(reasons, str(a.why))) return
    return answer([reasons[a.why][2], ...dispatch(g, p, a.why)].filter(Boolean), 'Dispatch')
  }
  if (a.to === 'mom') {
    // Kept with the server's rate limits, so rejoining or switching campus doesn't reset it.
    if (!allow(g, p, 'mom')) return answer([pick(mom.broke)], 'Mom')
    p.cash += 20
    return answer([pick(mom.money)], 'Mom')
  }
  if (a.to === 'boba') return answer(orderBoba(g, p), 'Zero-G Boba')
  if (a.to === 'sterling') return answer([pick(sterling)], 'Voicemail')
  if (p.task || p.vehicle || p.zone) return answer(['Call back when you’re outside, on foot and off the clock.'], a.to === 'taco' ? 'Nacho Professor' : 'Scooter Valet')
  if (a.to === 'taco') {
    if (p.cash < 12) return answer(['That’s $12 delivered. Your card says “lol.”'], 'Nacho Professor')
    p.cash -= 12
    p.hunger = 100
    p.vibes = Math.min(100, p.vibes + 6)
    return answer(['One Finals Week burrito, already at your feet. Don’t ask how. $12.'], 'Nacho Professor')
  }
  if (a.to === 'valet') {
    if (p.cash < 10) return answer(['Ten bucks, friend. The scooter has a family.'], 'Scooter Valet')
    p.cash -= 10
    const old = g.parked.findIndex((v) => v.id === 'valet' + p.id)
    if (old >= 0) g.parked.splice(old, 1)
    g.parked.push({ mode: 1, id: 'valet' + p.id, angle: 1, ...safePoint(p.x + 1.1, p.y + 0.4) })
    return answer(['Your scooter is right beside you. It’s warm. I don’t know why it’s warm. $10.'], 'Scooter Valet')
  }
}

// ---- Camera. The picture stays on the player's device; the campus only learns that one was taken ----
function snap(g, p, selfie) {
  if (!allow(g, p, 'snap')) return
  const near = (q, d) => (q.zone || '') === (p.zone || '') && dist(p, q) < d
  for (const q of g.players.values()) if (q !== p && near(q, 10) && !strangers(p, q)) g.send(q, { t: 'phone', op: 'flash', id: p.id })
  const h = g.phone.handsets.get(p.id), witness = g.npcs.filter((n) => near(n, 5) && !n.guide)
  if (!witness.length || (h.nextPose || 0) > g.time) return
  h.nextPose = g.time + 7
  const n = pick(witness)
  for (const q of g.players.values()) if (near(q, 15)) g.send(q, { t: 'chat', id: n.id, name: n.name || 'Student', text: pick(posed[selfie ? 'selfie' : 'photo']) })
}

// ---- Pages ----
function page(g, p, h) {
  const f = g.phone, { app, id } = h.view, everyone = [...g.players.values()].filter((q) => q !== p && !strangers(p, q))
  const row = (q) => ({
    id: q.id, name: q.name, look: q.look,
    bond: p.friends.includes(q.id) ? 'friend' : p.requests.includes(q.id) ? 'asked' : q.requests.includes(p.id) ? 'sent' : '',
    crew: sameCrew(p, q), aura: q.aura,
  })
  const base = { t: 'phone', op: 'page', app, id, now: g.time }
  if (app === 'yap') {
    const y = id && f.yaps.find((y) => y.id === id)
    if (!id) return { ...base, yaps: f.yaps.filter((y) => shown(g, h, y)).map((y) => publicYap(h, y)) }
    if (!y || !shown(g, h, y)) return { ...base, gone: true }
    const names = new Map(y.key ? [[y.key, 'OP']] : [])
    const replies = []
    for (const r of y.replies) {
      if (!names.has(r.key)) names.set(r.key, 'Anon ' + (names.size + (y.key ? 0 : 1)))
      if (h.hidden.has(r.key) || r.reports.has(h.key) || r.reports.size >= 3) continue
      replies.push({ id: r.id, text: r.text, at: r.at, who: names.get(r.key), mine: r.key === h.key })
    }
    return { ...base, yap: publicYap(h, y), thread: replies }
  }
  if (app === 'dm') {
    if (id) {
      const t = f.threads.get(threadId(p.id, id)), q = g.players.get(id)
      if (t) h.read.set(threadId(p.id, id), t.total)
      return { ...base, name: q?.name || t?.names[id] || 'Student', here: !!q && !strangers(p, q), list: (t?.list || []).map((m) => ({ mine: m.by === p.id, text: m.text, at: m.at })) }
    }
    const threads = []
    for (const [key, t] of f.threads) {
      if (!t.ids.includes(p.id)) continue
      const other = t.ids.find((i) => i !== p.id)
      if (p.blocks.has(other)) continue
      const last = t.list.at(-1)
      threads.push({ id: other, name: t.names[other], text: last.text, at: last.at, mine: last.by === p.id, unread: t.total - (h.read.get(key) || 0) })
    }
    return { ...base, threads: threads.sort((a, b) => b.at - a.at), people: everyone.map(row) }
  }
  if (app === 'quad') return { ...base, list: f.quad.filter((m) => m.id === p.id || !p.blocks.has(m.id)).map((m) => ({ ...m, mine: m.id === p.id })) }
  if (app === 'crew') {
    const crew = crewOf(g, p)
    return { ...base, code: p.crew, people: crew ? crew.ids.map((i) => ({ ...row(g.players.get(i)), me: i === p.id })) : [], list: (crew?.list || []).filter((m) => !p.blocks.has(m.by)).map((m) => ({ name: m.name, text: m.text, at: m.at, mine: m.by === p.id })) }
  }
  if (app === 'party')
    return {
      ...base,
      events: f.events.filter((e) => !(g.players.get(e.host) && strangers(p, g.players.get(e.host)))).map((e) => ({
        id: e.id, title: e.title, site: e.site, home: e.home, host: e.name, mine: e.host === p.id,
        at: e.at, end: e.end, going: e.going.size, me: e.going.has(p.id),
      })),
    }
  if (app === 'houses') return { ...base, ...(g.ballot ? g.ballot.standing(h.voter) : { closed: true }) }
  if (app === 'boards') {
    // The same two lists the Leaderboards menu shows. Only a server keeps the all-time one.
    const top = [...g.winners.values()].sort((a, b) => b.score - a.score).slice(0, 10)
    return { ...base, campus: top, all: g.best?.() ?? null }
  }
  if (app === 'friends' || app === 'games') return { ...base, people: everyone.map(row) }
  if (app === 'mail') return { ...base, ...mailPage(g, p) }
  if (app === 'settings') return { ...base, friendsOnly: h.friendsOnly, blocked: [...h.blocked].map(([, name], i) => ({ i, name })) }
  return base
}
const apps = new Set(['yap', 'dm', 'quad', 'crew', 'party', 'friends', 'settings', 'houses', 'games', 'mail', 'boards'])
export function phoneAction(g, p, a) {
  const h = g.phone.handsets.get(p.id), op = a.op
  if (!h) return
  if (op === 'open') {
    if (!allow(g, p, 'page')) return
    h.view = apps.has(a.app) ? { app: a.app, id: str(a.id).slice(0, 40) } : null
    h.seen = h.next = 0
    return
  }
  if (op === 'close') h.view = null
  if (['yap', 'vote', 'reply', 'yapDelete', 'yapReport', 'yapHide'].includes(op)) return yapping(g, p, h, a)
  if (op === 'dm' || op === 'dmReport') return message(g, p, h, a)
  if (['host', 'rsvp', 'go', 'cancel'].includes(op)) return partying(g, p, a)
  if (op === 'call') return call(g, p, a)
  if (op === 'crewSay') return crewSay(g, p, a)
  if (op === 'yapShare' || op === 'unshare') return share(g, p, h, a)
  if (op === 'houseVote') return castVote(g, p, h, a)
  if (op === 'loud') return void (p.voice && allow(g, p, 'loud') && loud(g, p))
  if (op === 'mailAll') return void (allow(g, p, 'mail') && startStorm(g, p, a.i))
  if (op === 'mailReply') return void (allow(g, p, 'mail') && replyAll(g, p, a.i))
  if (op === 'snap') return snap(g, p, a.selfie === true)
  if (op === 'crewLeave') return leaveCrew(g, p)
  if (op === 'friendsOnly') h.friendsOnly = a.on === true
  if (op === 'decline') p.requests = p.requests.filter((id) => id !== a.id)
  if (op === 'unblock' && Number.isInteger(a.i)) {
    const key = [...h.blocked.keys()][a.i]
    if (!key) return
    h.blocked.delete(key)
    for (const q of g.players.values()) if (keyOf(g, q) === key) p.blocks.delete(q.id)
  }
  g.phone.rev++
}
export function phoneTick(g, dt) {
  const f = g.phone
  for (const e of [...f.events]) {
    if (!e.told && g.time >= e.at) {
      e.told = true
      f.rev++
      for (const id of e.going) if (g.players.has(id)) note(g, g.players.get(id), 'party', e.title, 'Doors are open. Tap to go.', e.id)
    }
    if (g.time >= e.end) dropEvent(g, e)
    else if (!e.home && live(g, e)) {
      let crowd = 0
      for (const p of g.players.values())
        if (!p.zone && dist(p, sites[e.site]) < 8) {
          crowd++
          p.vibes = clamp(p.vibes + dt * 1.5, 0, 100)
        }
      if (crowd > 2 && !e.famous) {
        e.famous = true
        spill(g, 'party', { where: sites[e.site].name })
      }
    }
  }
  patrolTick(g, dt)
  surpriseTick(g)
  for (const p of g.players.values()) {
    const h = f.handsets.get(p.id)
    if (!h?.view || h.seen === f.rev || h.next > g.time) continue
    h.seen = f.rev
    h.next = g.time + 0.25
    g.send(p, page(g, p, h))
  }
}
