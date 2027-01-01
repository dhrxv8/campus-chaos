// Matches: invite, join, take turns, watch, rematch, and bots for empty seats.
// Runs inside Game, so the server and the solo campus share every rule.
// A match is a private zone named "game:CODE". Voice and chat then work as they do at a party.
import { drop } from './streets.js'
import { sites } from './world.js'
import { rng } from './config.js'
import { games } from './games/index.js'
import { aura } from './aura.js'
import { award } from './missions.js'
import { report } from './bucket.js'

export { games }
export const WATCHERS = 12
export const CHEERS = ['😂', '💀', '🔥', '👏', '🍅', '🧍']
const TURNOVER = 9 // seconds a finished match waits for the rest to press rematch
export const ANSWER = 30 // seconds an invite stays open
const bots = [
  'Curve Wrecker', 'Dorm RA Greg', 'Parking Ticket', 'Group Project', 'Syllabus Steve', '8 AM Survivor',
  'Free Pizza Guy', 'Office Hours', 'Wi-Fi Pending', 'Extra Credit',
]
const styleKeys = ['look', 'outfit', 'hat', 'hair', 'extra', 'skin', 'features', 'shoes', 'pack']
const style = (p) => Object.fromEntries(styleKeys.map((k) => [k, p[k]]))
const blocks = (a, b) => a.blocks.has(b.id) || b.blocks.has(a.id)

export function initArcade(g) {
  g.matches = new Map()
  g.keys = new WeakMap() // player -> returning guest key. Never enters a snapshot.
}
export const matchOf = (g, p) => g.matches.get(p.match)
const seatOf = (m, p) => m.seats.findIndex((s) => s.id === p.id)
const crew = (g, m) => [...g.players.values()].filter((p) => p.match === m.code)
const humans = (m) => m.seats.filter((s) => s.id)
const sameGuest = (a, b) => !!a.key && a.key === b.key
// Only actions that actually change the game count as play. Aiming, skipping an intro,
// changing bot settings and sending invalid inputs cannot earn a match reward alone.
const plays = {
  golf: ['putt'], pong: ['throw', 'swat'], pool: ['shoot'], hoops: ['aim', 'power', 'distract'], mogoff: ['pose'],
}
const opposing = (m, a, b) => a !== b && (m.game !== 'pong' || a % 2 !== b % 2)

function code(g) {
  const letters = 'ACDEFGHJKLMNPQRTUVWXY'
  let c
  do c = Array.from({ length: 4 }, () => letters[(Math.random() * letters.length) | 0]).join('')
  while (g.matches.has(c))
  return c
}
function botSeat(m) {
  const taken = new Set(m.seats.map((s) => s.name)),
    names = bots.filter((n) => !taken.has(n)),
    look = [0, 1, 2, 3, 4, 5].filter((i) => !m.seats.some((s) => s.style.look === i))
  const i = look[(Math.random() * look.length) | 0] ?? 0
  return {
    id: null, bot: true, name: names[(Math.random() * names.length) | 0], wins: 0,
    style: { look: i, outfit: (Math.random() * 8) | 0, hair: (Math.random() * 6) | 0, hat: (Math.random() * 4) | 0, skin: (Math.random() * 6) | 0 },
  }
}
const humanSeat = (g, p) => ({ id: p.id, bot: false, name: p.name, wins: 0, style: style(p), key: g.keys.get(p) })
function emit(m, kind, data) {
  m.events.push({ ...data, n: ++m.count, kind })
  if (m.events.length > 14) m.events.shift()
}
function enter(g, p, m) {
  if (p.match === m.code) return true
  if (p.task) return (g.tip(p, 'Finish or leave your mission first.'), false)
  if (p.match) leaveMatch(g, p)
  drop(g, p)
  m.asked = m.asked.filter((q) => q.id !== p.id)
  m.homes.set(p.id, { x: p.x, y: p.y, zone: p.zone })
  Object.assign(p, {
    match: m.code, zone: 'game:' + m.code, seated: null, following: null, guide: false, vx: 0, vy: 0,
    x: sites.loft.x, y: sites.loft.y,
  })
  return true
}
export function leaveMatch(g, p) {
  const m = matchOf(g, p)
  p.match = null
  if (!m) return
  const home = m.homes.get(p.id)
  m.homes.delete(p.id)
  // The party this player came from may have ended while they were playing.
  if (home?.zone.startsWith('party:') && !g.parties.has(home.zone.slice(6)))
    Object.assign(home, { zone: '', x: sites.loft.x, y: sites.loft.y })
  Object.assign(p, home || { x: sites.loft.x, y: sites.loft.y, zone: '' })
  const i = seatOf(m, p)
  if (i >= 0) {
    const s = m.seats[i]
    if (m.phase === 'play') {
      // A bot keeps the game moving. The seat stays reserved for whoever left it.
      Object.assign(s, { id: null, away: true })
      emit(m, 'left', { seat: i })
    } else m.seats.splice(i, 1)
  }
  settle(g, m)
}
function settle(g, m) {
  const people = crew(g, m)
  if (!people.length) return g.matches.delete(m.code)
  if (!people.some((p) => p.id === m.host)) m.host = (humans(m)[0] || people[0]).id
}
function sit(g, p, m) {
  if (seatOf(m, p) >= 0) return true
  const mine = m.seats.find((s) => !s.id && s.away && s.key && s.key === g.keys.get(p))
  if (mine) {
    Object.assign(mine, { id: p.id, away: false, idle: 0 })
    emit(m, 'back', { seat: m.seats.indexOf(mine) })
    return true
  }
  const key = g.keys.get(p)
  if (key && m.seats.some((s) => s.id && s.key === key)) return false
  if (m.phase === 'play') return false
  const max = games[m.game].seats[1],
    spare = m.seats.findIndex((s) => !s.id)
  if (m.seats.length < max) m.seats.push(humanSeat(g, p))
  else if (spare >= 0) m.seats[spare] = humanSeat(g, p)
  else return false
  return true
}
function begin(g, m) {
  const game = games[m.game]
  while (m.seats.length < game.seats[0] || (game.even && m.seats.length % 2)) m.seats.push(botSeat(m))
  for (const s of m.seats) Object.assign(s, { idle: 0, away: false, played: false })
  Object.assign(m, { phase: 'play', result: null, again: [], againAt: null, turn: null, play: {}, memo: {}, now: g.time, rounds: m.rounds + 1 })
  game.begin(m)
}
function finish(g, m) {
  const r = m.result
  m.phase = 'done'
  m.turn = null
  for (const i of r.winners) m.seats[i].wins++
  for (const [i, s] of m.seats.entries()) {
    const p = g.players.get(s.id)
    if (!p || !s.played || s.away) continue
    report(g, p, 'game')
    // Guard older or resumed matches as well as the seat admission check.
    if (m.seats.some((q, j) => j !== i && sameGuest(s, q) && q.id)) continue
    const rivals = m.seats.filter((q, j) => opposing(m, i, j) && q.id && q.played && !q.away && !sameGuest(s, q))
    const opponents = m.seats.filter((_, j) => opposing(m, i, j))
    const practice = !rivals.length && opponents.some((q) => q.bot) && opponents.every((q) => q.bot)
    if (!rivals.length && !practice) continue
    const social = rivals.length > 0
    const won = r.winners.includes(i)
    // Bots pay pocket change, so nobody farms the board against them.
    const pay = social ? (won ? 20 : 8) : won ? 5 : 2
    if (social) award(g, p, pay)
    else p.cash += pay
    p.vibes = Math.min(100, p.vibes + (won ? 10 : 5))
    const rival = m.seats.find((q, j) => rivals.includes(q) && r.winners.includes(j) !== won)
    const mog = m.game === 'mogoff' && rival
    if (r.winners.length < m.seats.length && (!won || !s.away))
      aura(g, p, won ? (mog ? 'mogger' : rival ? 'win' : 'bot win') : mog ? 'mogged' : 'loss', {
        against: m.game + '|' + (rival ? rival.key || rival.id : ''),
        rival: rival ? rival.key || rival.id : '',
      })
  }
  m.seats = m.seats.map((s) => (s.id || s.bot ? s : { ...s, bot: true, away: false, key: null }))
}
// Every invite ends in an answer the sender can see: in, no, busy, gone or quiet.
function ask(g, p, m, q) {
  p.invites ??= {}
  if (p.invites[q.id] > g.time) return (g.tip(p, 'Give them a second to answer.'), false)
  p.invites[q.id] = g.time + 10
  const busy = q.task || matchOf(g, q)?.phase === 'play', until = +(g.time + ANSWER).toFixed(2)
  m.asked = [...m.asked.filter((a) => a.id !== q.id), { id: q.id, name: q.name, state: busy ? 'busy' : 'waiting', until }].slice(-8)
  if (busy) return true
  g.send(q, { t: 'match', kind: 'invite', code: m.code, game: m.game, from: p.name, id: p.id, duel: m.duel, seconds: ANSWER })
  return true
}
function answer(g, m, id, state) {
  const a = m.asked.find((a) => a.id === id && a.state === 'waiting')
  if (a) a.state = state
  return !!a
}
export function joinMatch(g, p, key, watch = false) {
  const m = g.matches.get(typeof key === 'string' ? key.toUpperCase() : '')
  if (!m) return g.tip(p, 'That game has ended.')
  if (crew(g, m).some((q) => q !== p && blocks(p, q))) return g.tip(p, 'You can’t join that game.')
  if (crew(g, m).length >= WATCHERS + games[m.game].seats[1]) return g.tip(p, 'That game is packed.')
  if (!enter(g, p, m)) return
  if (!watch && m.duel && m.phase === 'lobby' && sit(g, p, m)) return void (humans(m).length > 1 && begin(g, m))
  if (watch || !sit(g, p, m)) g.tip(p, m.phase === 'play' ? 'Watching. Grab a seat at the rematch.' : 'Watching.')
}
// A dropped player who comes back to the same room gets the same seat.
export function resume(g, p) {
  const key = g.keys.get(p)
  if (!key) return false
  for (const m of g.matches.values())
    if (m.phase === 'play' && m.seats.some((s) => !s.id && s.key === key)) return (joinMatch(g, p, m.code), true)
  return false
}
export function matchAction(g, p, a) {
  const m = matchOf(g, p)
  if (a.op === 'create' || a.op === 'challenge') {
    if (typeof a.game !== 'string' || !Object.hasOwn(games, a.game)) return
    if (p.task) return g.tip(p, 'Finish or leave your mission first.')
    const duel = a.op === 'challenge', rival = duel && g.players.get(a.id)
    if (duel) {
      if (!rival || rival === p || blocks(p, rival)) return g.tip(p, 'They are not on this campus right now.')
      if (m?.phase === 'play') return g.tip(p, 'Finish this game first.')
      // They already challenged you to the same thing: that is a yes, not a second lobby.
      const theirs = matchOf(g, rival)
      if (theirs?.duel && theirs.game === a.game && theirs.asked.some((q) => q.id === p.id && q.state === 'waiting')) return joinMatch(g, p, theirs.code)
      if (p.invites?.[rival.id] > g.time) return g.tip(p, 'Give them a second to answer.')
    }
    const now = {
      code: code(g), game: a.game, host: p.id, phase: 'lobby', open: !a.solo && !duel, duel, asked: [], seats: [], homes: new Map(), rounds: 0,
      options: Object.fromEntries((games[a.game].options || []).map((o) => [o.key, 0])),
      events: [], count: 0, again: [], play: {}, memo: {}, rand: rng((Math.random() * 1e9) | 0),
    }
    now.emit = (kind, data) => emit(now, kind, data)
    // Give a seat a deadline. The game's timeout() plays for them when it passes.
    now.clock = (seat, seconds) => (now.turn = seat === null ? null : { seat, until: +(now.now + seconds).toFixed(2) })
    g.matches.set(now.code, now)
    if (!enter(g, p, now)) return
    sit(g, p, now)
    if (duel) return void ask(g, p, now, rival)
    if (a.solo) return begin(g, now)
    if (!(p.nextOpen > g.time)) {
      p.nextOpen = g.time + 30
      for (const q of g.players.values())
        if (q !== p && !blocks(p, q) && !q.match)
          g.send(q, { t: 'match', kind: 'open', code: now.code, game: now.game, from: p.name })
    }
    return
  }
  if (a.op === 'join' || a.op === 'watch') return joinMatch(g, p, a.code, a.op === 'watch')
  if (a.op === 'decline') {
    const theirs = g.matches.get(a.code)
    if (theirs && answer(g, theirs, p.id, 'no')) {
      const from = g.players.get(theirs.host)
      if (from) (from.invites ??= {})[p.id] = g.time + 60
    }
    return
  }
  if (a.op === 'roster') {
    const list = [...g.players.values()].filter((q) => q !== p && !blocks(p, q) && q.match !== p.match)
      .map((q) => ({ id: q.id, name: q.name, busy: !!q.match || !!q.task, friend: p.friends.includes(q.id) }))
      .sort((x, y) => y.friend - x.friend || x.busy - y.busy).slice(0, 24)
    return g.send(p, { t: 'match', kind: 'roster', list })
  }
  if (!m) return
  const i = seatOf(m, p),
    host = m.host === p.id,
    waiting = m.phase !== 'play'
  if (a.op === 'leave') return leaveMatch(g, p)
  if (a.op === 'invite') {
    const q = g.players.get(a.id)
    if (!q || q === p || blocks(p, q) || q.match === m.code) return
    return void ask(g, p, m, q)
  }
  if (a.op === 'cheer') {
    if (!Number.isInteger(a.i) || !CHEERS[a.i] || p.nextCheer > g.time) return
    p.nextCheer = g.time + 0.35
    return emit(m, 'cheer', { i: a.i, id: p.id })
  }
  if (a.op === 'sit' && waiting && !sit(g, p, m)) return g.tip(p, 'Every seat is taken.')
  if (a.op === 'stand' && waiting && i >= 0) return void m.seats.splice(i, 1)
  if (a.op === 'bot' && host && waiting && m.seats.length < games[m.game].seats[1]) return void m.seats.push(botSeat(m))
  if (a.op === 'unbot' && host && waiting) {
    const at = m.seats.findLastIndex((s) => s.bot)
    if (at >= 0) m.seats.splice(at, 1)
    return
  }
  if (a.op === 'open' && host) return void (m.open = !m.open)
  if (a.op === 'option' && host && waiting) {
    const o = games[m.game].options?.find((o) => o.key === a.key)
    if (o && Number.isInteger(a.i) && o.values[a.i]) m.options[o.key] = a.i
    return
  }
  if (a.op === 'start' && host && m.phase === 'lobby' && humans(m).length) return begin(g, m)
  if (a.op === 'again' && m.phase === 'done' && i >= 0 && !m.again.includes(p.id)) {
    m.again.push(p.id)
    m.againAt ??= +(g.time + TURNOVER).toFixed(2)
    return
  }
  if (a.op === 'act' && m.phase === 'play') {
    m.now = g.time
    if (i < 0) return games[m.game].watch?.(m, p.id, a)
    const before = { count: m.count, phase: m.play.phase, stage: m.play.stage, shot: m.play.shot,
      aim: m.play.aim, balls: m.play.balls, shows: m.play.shows?.length, skip: m.play.skip }
    games[m.game].act(m, i, a)
    const changed = before.count !== m.count || before.phase !== m.play.phase || before.stage !== m.play.stage ||
      before.shot !== m.play.shot || before.aim !== m.play.aim || before.balls !== m.play.balls ||
      before.shows !== m.play.shows?.length || before.skip !== m.play.skip
    if (changed) {
      Object.assign(m.seats[i], { idle: 0, away: false })
      if (plays[m.game]?.includes(a.type)) m.seats[i].played = true
    }
  }
}
export function arcadeTick(g, dt) {
  for (const m of g.matches.values()) {
    m.now = g.time
    const game = games[m.game]
    for (const a of m.asked)
      if (a.state === 'waiting') a.state = !g.players.has(a.id) ? 'gone' : g.time > a.until ? 'quiet' : 'waiting'
    if (m.phase === 'play') {
      if (m.turn && g.time > m.turn.until) {
        const s = m.seats[m.turn.seat],
          seat = m.turn.seat
        // Two missed turns in a row and a bot steps in until they touch the controls.
        s.idle = (s.idle || 0) + 1
        if (s.idle > 1 && !s.bot) s.away = true
        m.turn = null
        game.timeout?.(m, seat)
      }
      for (const [i, s] of m.seats.entries()) if (s.bot || s.away) game.bot(m, i, dt)
      game.tick(m, dt)
      m.result = game.result(m)
      if (m.result) finish(g, m)
    } else if (m.againAt && (g.time > m.againAt || humans(m).every((s) => m.again.includes(s.id)))) {
      // Anyone who did not ask for a rematch gives up the seat but keeps watching.
      m.seats = m.seats.filter((s) => s.bot || m.again.includes(s.id))
      begin(g, m)
    }
  }
}
const seen = (g) => {
  if (g.matchListAt !== g.time) {
    g.matchListAt = g.time
    g.matchList = [...g.matches.values()].filter((m) => m.open).slice(0, 20).map((m) => ({
      code: m.code, game: m.game, phase: m.phase, taken: m.seats.filter((s) => !s.bot).length,
      max: games[m.game].seats[1], host: g.players.get(m.host)?.name || 'Guest',
    }))
  }
  return g.matchList
}
export function arcadeState(g, p) {
  const m = matchOf(g, p)
  if (!m) return { matches: seen(g), match: null, play: null }
  return {
    matches: [],
    match: {
      code: m.code, game: m.game, phase: m.phase, host: m.host, open: m.open, options: m.options, rounds: m.rounds,
      seats: m.seats.map(({ id, bot, away, name, wins, style }) => ({ id, bot, away: !!away, name, wins, style })),
      watchers: crew(g, m).filter((q) => seatOf(m, q) < 0).map((q) => ({ id: q.id, name: q.name })),
      you: seatOf(m, p), turn: m.turn, again: m.again, againAt: m.againAt, result: m.result, duel: m.duel, asked: m.asked,
    },
    play: { ...m.play, events: m.events },
  }
}
