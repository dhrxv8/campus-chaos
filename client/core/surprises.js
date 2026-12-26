// Campus surprises that live on the phone and in the library: the reply-all storm, shushing and
// helium boba. Nobody is surprised during a match or a mission, or twice in ten minutes.
import { dist } from './config.js'
import { leaveRoom } from './community.js'
import { storms, starts, replies, script, snapback, snaps, buzzed, shush, boba } from './surprise-lines.js'

export const QUIET = 600 // seconds between surprises for one player
export const HELIUM = 45
export const BARRED = 20
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const some = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n)
const handset = (g, p) => g.phone.handsets.get(p.id)
const playing = (p) => !!p.match || (p.zone || '').startsWith('game:')
const strangers = (a, b) => a.blocks.has(b.id) || b.blocks.has(a.id)
export function ready(g, p) {
  const h = handset(g, p)
  return !!h && !playing(p) && !p.task && !(g.time - h.surprised < QUIET)
    && !(g.npc?.memory.get(p.id)?.gagAt > g.time - 30) // a character just had their turn
}
const mark = (g, p) => (handset(g, p).surprised = g.time)
const mailNote = (g, p, title, text, count = 1) => g.send(p, { t: 'phone', op: 'note', app: 'mail', title, text, count })

// ---- Reply all ----
export function initSurprises(g) {
  g.phone.nextStorm = 240 + Math.random() * 300
}
export function startStorm(g, by, i) {
  const f = g.phone
  if (by) {
    if (!starts[i]) return
    if (f.storm?.live) return g.tip(by, 'There’s already a storm. Reply all like everybody else.')
    if (f.storm && g.time - f.storm.end < 300) return g.tip(by, 'The mail server is lying down. Give it a few minutes.')
    if (playing(by) || by.task) return g.tip(by, 'Finish what you’re doing first.')
  }
  const to = new Set([...g.players.values()].filter((p) => p === by || ready(g, p)).map((p) => p.id))
  if (!to.size) return
  const first = by ? { by: by.id, who: by.name, text: starts[i] } : null, mail = first || pick(storms)
  const { early, middle, late, ending } = script
  let at = g.time
  const queue = [...some(early, 4), ...some(middle, 7), ...some(late, 4), ...ending].map(([who, text], n, all) => {
    at += n < 4 ? 3.4 : n > all.length - 3 ? 4 : 2
    return { at, who, text }
  })
  f.storm = { live: true, by: by?.id, subject: first ? starts[i] : mail.subject, to, queue, mails: [], replied: new Map(), snapped: 0, barks: [queue[4].at, queue[10].at], end: at + 3 }
  for (const id of to) mark(g, g.players.get(id))
  deliver(g, first || { who: mail.from, text: mail.text })
}
function deliver(g, mail) {
  const s = g.phone.storm
  s.mails.push({ ...mail, at: g.time })
  g.phone.rev++
  for (const id of s.to) {
    const p = g.players.get(id), author = g.players.get(mail.by || mail.about)
    if (!p || playing(p) || mail.by === id || (author && strangers(p, author))) continue
    mailNote(g, p, mail.who, mail.text, s.mails.length < 4 ? 1 : 7 + Math.floor(Math.random() * 40))
  }
}
export function replyAll(g, p, i) {
  const s = g.phone.storm
  if (!s?.live || !s.to.has(p.id) || !replies[i]) return
  const used = s.replied.get(p.id) || []
  if (used.includes(i)) return
  s.replied.set(p.id, [...used, i])
  deliver(g, { by: p.id, who: p.name, text: replies[i] })
  if (s.snapped++ < 6) s.queue.push({ at: g.time + 1.6, who: pick(snapback), text: pick(snaps).replace('{who}', p.name), about: p.id })
}
function stormTick(g) {
  const f = g.phone, s = f.storm
  if (!s?.live) {
    if (g.time < f.nextStorm) return
    f.nextStorm = g.time + 30
    const anyone = [...g.players.values()].some((p) => ready(g, p) && g.time - handset(g, p).since > 90)
    if (anyone && !(s && g.time - s.end < 300)) startStorm(g)
    return
  }
  for (const m of s.queue.filter((m) => m.at <= g.time)) {
    s.queue.splice(s.queue.indexOf(m), 1)
    deliver(g, m)
  }
  if (g.time >= s.barks[0]) {
    s.barks.shift()
    const said = new Set()
    for (const id of s.to) {
      const p = g.players.get(id)
      if (!p || p.zone || playing(p)) continue
      const n = g.npcs.find((n) => !n.zone && !said.has(n) && dist(n, p) < 8)
      if (!n) continue
      said.add(n)
      const text = pick(buzzed)
      for (const q of g.players.values()) if (!q.zone && dist(n, q) < 15) g.send(q, { t: 'chat', id: n.id, name: n.name || 'Student', text })
    }
  }
  if (g.time < s.end || s.queue.length) return
  s.live = false
  s.end = g.time
  f.nextStorm = g.time + 900 + Math.random() * 600
  f.rev++
  for (const id of s.to) {
    const p = g.players.get(id)
    if (!p || playing(p)) continue
    const n = (s.replied.get(id) || []).length
    p.vibes = Math.min(100, p.vibes + 10)
    mailNote(g, p, id === s.by ? 'You did this' : n ? 'It’s over' : 'Certificate of Restraint',
      id === s.by ? '48,211 people know your name now.' : n ? `You replied all ${n === 1 ? 'once' : n + ' times'}. History will judge.` : 'You did not reply all. A hero. Vibes up.')
  }
}
export function mailPage(g, p) {
  const s = g.phone.storm
  if (!s?.to.has(p.id)) return { live: false, busy: !!s?.live }
  const hidden = (id) => id && id !== p.id && g.players.has(id) && strangers(p, g.players.get(id))
  return {
    live: s.live, subject: hidden(s.by) ? 'No subject' : s.subject, used: s.replied.get(p.id) || [],
    mails: s.mails.filter((m) => !hidden(m.by) && !hidden(m.about)).map(({ who, text, at, by }) => ({ who, text, at, mine: by === p.id })),
  }
}

// ---- The library. The player's own device decides it was loud; no level or sound is ever sent ----
export function loud(g, p) {
  const h = handset(g, p)
  if (!h || p.zone !== 'hayden' || playing(p) || p.task) return
  if (!h.shush || h.shush.until < g.time) {
    if (!ready(g, p)) return
    mark(g, p)
    h.shush = { stage: 0, next: 0, until: 0 }
  }
  const s = h.shush
  if (s.stage > 2 || s.next > g.time) return
  s.stage++
  Object.assign(s, { next: g.time + 3, until: g.time + 60 })
  const text = pick(shush[['first', 'second', 'third'][s.stage - 1]])
  for (const q of g.players.values())
    if (q === p || (q.zone === 'hayden' && !strangers(p, q))) {
      g.send(q, { t: 'phone', op: 'shh', stage: s.stage })
      g.send(q, { t: 'chat', id: 'librarian', name: s.stage === 2 ? 'Everyone' : 'Librarian', text: s.stage === 1 ? text : p.name + ': ' + text })
    }
  if (s.stage < 3) return
  h.barred = g.time + BARRED
  leaveRoom(g, p)
  g.tip(p, 'You got shushed out of the library.')
}
// True, with a word from the librarian, while someone has to wait outside.
export function barred(g, p, site) {
  const left = (handset(g, p)?.barred || 0) - g.time
  if (site !== 'hayden' || left <= 0) return false
  g.tip(p, shush.barred.replace('{n}', Math.ceil(left)))
  return true
}
const SHOUT = /\p{Lu}[^\p{Ll}]{5,}/u
export const shouting = (text) => SHOUT.test(text) && !/\p{Ll}/u.test(text)

// ---- Helium boba. The squeak is added by whoever is listening, so the call itself never changes ----
export const squeaky = (g, p) => handset(g, p)?.helium > g.time
function tell(g, p, seconds) {
  for (const q of g.players.values()) if (q === p || !strangers(p, q)) g.send(q, { t: 'phone', op: 'helium', id: p.id, seconds })
}
export function inhale(g, p) {
  handset(g, p).helium = g.time + HELIUM
  p.vibes = Math.min(100, p.vibes + 8)
  tell(g, p, HELIUM)
}
export function orderBoba(g, p) {
  if (playing(p) || p.task) return ['We can’t deliver to someone who’s busy. Finish up and call back.']
  if (squeaky(g, p)) return [pick(boba.already)]
  if (p.cash < 6) return [pick(boba.broke)]
  p.cash -= 6
  inhale(g, p)
  return [pick(boba.sold)]
}
// Now and then the coffee isn't coffee.
export function swapCoffee(g, p, roll = Math.random()) {
  if (roll > 0.3 || squeaky(g, p) || !ready(g, p)) return false
  mark(g, p)
  inhale(g, p)
  g.tip(p, boba.cafe)
  return true
}
// Someone who arrives mid-squeak hears it too.
export function catchUp(g, p) {
  for (const q of g.players.values()) if (q !== p && squeaky(g, q) && !strangers(p, q)) g.send(p, { t: 'phone', op: 'helium', id: q.id, seconds: handset(g, q).helium - g.time })
}
export function surpriseTick(g) {
  stormTick(g)
  for (const p of g.players.values()) {
    const h = handset(g, p)
    if (!h?.helium) continue
    // A match starts with everyone's normal voice.
    if (playing(p) && h.helium > g.time) h.helium = 0, tell(g, p, 0)
    else if (h.helium <= g.time) {
      h.helium = 0
      tell(g, p, 0)
      g.tip(p, boba.over)
    }
  }
}
