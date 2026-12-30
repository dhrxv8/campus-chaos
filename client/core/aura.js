import { clamp, dist, TIMERS } from './config.js'
import { down } from './falls.js'
import { angleDelta } from './scooter.js'
import { visible } from './social.js'
import { auraOutfits, auraPeak } from './aura-rewards.js'

export const reasons = {
  win: { amount: 300, text: 'Won in front of witnesses', group: 'challenge', badge: 'contender' },
  'bot win': { amount: 60, text: 'Beat a robot. It counts, barely', group: 'practice' },
  loss: { amount: -80, text: 'Took the L' },
  mogged: { amount: -250, text: 'Got frame checked' },
  mogger: { amount: 450, text: 'Frame checked them', group: 'challenge', badge: 'contender' },
  mission: { amount: 200, text: 'Mission cleared', group: 'mission' },
  flop: { amount: -120, text: 'Mission failed, publicly' },
  caught: { amount: -120, text: 'Escorted to a courtesy workshop' },
  crash: { amount: -90, text: 'Folded by traffic' },
  'campus event': { amount: 115, text: 'Joined a campus event', group: 'event', badge: 'good-timing' },
  cringe: { amount: -150, text: 'Held it too long. The crowd felt that' },
}
export const tiers = [
  [-Infinity, 'Aura debt'], [0, 'Background extra'], [500, 'Has a theme song'], [2000, 'Main character'],
  [6000, 'Walks in slow motion'], [15000, 'Campus myth'],
]
export const tier = (n) => tiers.findLast(([from]) => n >= from)[1]
export const achievements = {
  'first-clear': ['Showed Up', 'Clear any mission.'],
  'honor-roll': ['Curve Breaker', 'Earn an A+ on three different missions.'],
  pathfinder: ['Campus Cartographer', 'Discover eight campus locations.'],
  spotlight: ['Working the Crowd', 'Bank a show with three distinct emotes and people watching.'],
  'good-timing': ['Right Place, Right Time', 'Join a live campus event.'],
  neighbor: ['Good Neighbor', 'Help someone during a campus encounter.'],
  'smooth-stop': ['Campus License', 'Ride a summoned scooter for 40 m and brake smoothly.'],
  slalom: ['Monsoon Maneuver', 'Ride, carve left and right, and brake to a clean stop.'],
  contender: ['A Win Is a Win', 'Win an arcade game against another player.'],
  momentum: ['Made It a Moment', 'Earn Aura in three different activities within 90 seconds.'],
  'hidden-tempe': ['Hidden Tempe', 'Complete the Hidden Tempe trail.'],
}
export const trailPeak = 500
export const auraTrail = [
  { id: 'CHAPL', clue: 'Find a place for quiet reflection, just off Cady Mall.' },
  { id: 'X62', clue: 'Look for a work of art that frames the evening sky.' },
  { id: 'w418165470', clue: 'Finish in the garden tucked between the old halls.' },
]

const FLOOR = -5000, DAILY = 6000, STREAK = 90, FADE = 600
const today = (now) => Math.floor((now - 7 * 3600) / 86400)
const clock = (g) => g.auraNow?.() ?? Date.now() / 1000
const fixed = (n, low, high) => Number.isFinite(n) ? clamp(Math.round(n), low, high) : low
const blanks = (day) => ({ day, gained: 0, uses: {} })
const runtime = new WeakMap(), linked = new WeakMap()
const mind = (p) => runtime.get(p) || runtime.set(p, { history: [] }).get(p)
const array = (value, valid) => Array.isArray(value) ? [...new Set(value.filter(valid))] : []
const missionId = (i) => Number.isInteger(i) && i >= 0 && i < TIMERS.length

export function initAura(g) {
  g.auraBook = new Map()
}
export function restoreAura(p, score = 0, saved) {
  const m = mind(p)
  m.spawn ??= { x: p.x, y: p.y }
  p.aura = fixed(score, FLOOR, Number.MAX_SAFE_INTEGER)
  const day = Number.isInteger(saved?.daily?.day) ? saved.daily.day : -1
  const daily = blanks(day)
  daily.gained = fixed(saved?.daily?.gained, 0, DAILY)
  for (const [id, use] of Object.entries(saved?.daily?.uses || {}).slice(0, DAILY * 2)) {
    if (!id.includes(':') || id.length > 200 || !Number.isFinite(use?.at) || !Number.isFinite(use?.n)) continue
    daily.uses[id] = { at: use.at, n: clamp(use.n, 0, DAILY), count: fixed(use.count, 0, DAILY) }
  }
  p.auraLog = {
    peak: Math.max(p.aura, fixed(saved?.peak, 0, Number.MAX_SAFE_INTEGER)),
    badges: array(saved?.badges, (id) => Object.hasOwn(achievements, id)),
    claimed: array(saved?.claimed, (id) => typeof id === 'string' && id.includes(':') && id.length <= 150).slice(0, 1024),
    clears: array(saved?.clears, missionId),
    honors: array(saved?.honors, missionId),
    trail: fixed(saved?.trail, -1, auraTrail.length),
    daily,
  }
}
export const saveAura = (p) => p.auraLog && structuredClone(p.auraLog)

export function bindAura(g, p) {
  if (linked.has(p)) return
  const key = g.keys?.get(p) || p.id
  const day = today(clock(g))
  const entry = g.auraBook.get(key) || { daily: p.auraLog.daily, players: 0 }
  if (!entry.players && !g.auraBook.has(key)) {
    for (const [id, other] of g.auraBook) if (!other.players && other.daily.day < day) g.auraBook.delete(id)
    g.auraBook.set(key, entry)
  }
  entry.players++
  linked.set(p, entry)
  p.auraLog.daily = entry.daily
}
export function unbindAura(p) {
  const entry = linked.get(p)
  if (entry) entry.players--
  linked.delete(p)
}

const policy = {
  mission: { max: 3, wait: 150 },
  performance: { max: 4, wait: 30, grouped: true },
  ride: { max: 3, wait: 75, grouped: true },
  practice: { max: 3, wait: 75, grouped: true },
  challenge: { max: 3, wait: 0 },
  social: { max: 3, wait: 45 },
}
const ordinary = { max: 5, wait: 12 }
const distinct = new Set(['mission', 'exploration', 'social', 'performance', 'ride', 'challenge', 'event'])
function streakAt(p, now) {
  const streak = mind(p).streak
  return streak?.end > now ? streak : null
}
export function auraState(g, p) {
  const streak = streakAt(p, clock(g)), { badges, trail } = p.auraLog
  return { peak: auraPeak(p), badges, trail, streak: streak?.groups.length || 0, history: mind(p).history }
}
function earnBadges(p, ids) {
  const earned = p.auraLog.badges
  const fresh = ids.filter((id) => Object.hasOwn(achievements, id) && !earned.includes(id))
  if (fresh.length) p.auraLog.badges = [...earned, ...fresh]
  return fresh
}
function record(p, key, range, now) {
  const use = p.auraLog.daily.uses[key]
  if (!use) return { n: 0, at: -Infinity, count: 0 }
  return { ...use, n: Math.max(0, use.n - Math.max(0, now - use.at) / range) }
}
function updated(use, now) {
  return { at: now, n: use.n + 1, count: use.count + 1 }
}

export function aura(g, p, reason, { scale = 1, against = '', unique = '', rival = '', text, badges = [] } = {}) {
  const r = typeof reason === 'string' && Object.hasOwn(reasons, reason) ? { key: reason, ...reasons[reason] } : reason
  if (!Number.isFinite(r?.amount) || typeof r.key !== 'string' || !Number.isFinite(scale) || scale <= 0) return 0
  if (rival && rival === g.keys?.get(p)) return 0
  let d = r.amount * scale
  let streak = 0, multiplier = 1
  const progress = p.auraLog, beforePeak = auraPeak(p), m = mind(p)
  if (d > 0) {
    const now = clock(g), day = today(now)
    if (!linked.has(p)) bindAura(g, p)
    const daily = progress.daily
    if (daily.day !== day) Object.assign(daily, blanks(day))
    if (unique && progress.claimed.includes(unique)) return 0
    const rule = policy[r.group] || ordinary
    const key = unique ? 'once:' + unique : 'action:' + (rule.grouped ? r.group : r.key + '|' + against)
    const use = record(p, key, FADE, now)
    const opponent = rival && 'rival:' + rival
    const pair = opponent && record(p, opponent, FADE, now)
    if (unique ? use.count > 0 : use.count >= rule.max || now - use.at < rule.wait) return 0
    if (pair && pair.count >= 3) return 0

    const previous = streakAt(p, now), groups = previous?.groups || []
    const chain = distinct.has(r.group) && !groups.includes(r.group)
    if (chain) {
      streak = groups.length + 1
      multiplier = streak >= 3 ? 1.5 : streak === 2 ? 1.25 : 1
    }
    const repeat = pair ? Math.max(use.n, pair.n) : use.n
    d = Math.min(Math.round(d * 0.62 ** repeat * multiplier), DAILY - daily.gained)
    if (d > 0) {
      daily.uses[key] = updated(use, now)
      if (pair) daily.uses[opponent] = updated(pair, now)
      daily.gained += d
      if (unique) progress.claimed.push(unique)
      if (chain) m.streak = { groups: [...groups, r.group], end: previous?.end || now + STREAK }
    }
  } else if (d < 0) m.streak = null

  const before = p.aura
  p.aura = fixed(before + d, FLOOR, Number.MAX_SAFE_INTEGER)
  d = p.aura - before
  progress.peak = Math.max(beforePeak, p.aura)
  const unlocked = auraOutfits.filter((a) => beforePeak < a.peak && progress.peak >= a.peak).map((a) => a.name + ' outfit')
  if (beforePeak < trailPeak && progress.peak >= trailPeak) unlocked.push('Hidden Tempe trail')
  const earned = earnBadges(p, [...badges, ...(d > 0 && r.badge ? [r.badge] : []), ...(d > 0 && streak === 3 ? ['momentum'] : [])])
  if (d) m.history = [{ d, text: text || r.text || '' }, ...m.history].slice(0, 5)
  if (d || earned.length) g.send(p, {
    t: 'aura', d, total: p.aura, text: text || r.text || '', streak: d > 0 ? streak : 0,
    multiplier: d > 0 ? multiplier : 1, earned, unlocked,
  })
  return d
}

export function awardMissionAura(g, p, i, { ok, grade, story = false }) {
  if (!ok) return aura(g, p, 'flop')
  const { clears, honors } = p.auraLog
  const first = !clears.includes(i), mastered = grade === 'A+' && !honors.includes(i)
  if (first) clears.push(i)
  if (mastered) honors.push(i)
  const amount = (first ? 200 : 90) + (grade === 'A+' ? 60 : grade === 'A' ? 30 : 0) + (story ? 80 : 0)
  return aura(g, p, { key: 'mission', amount, text: 'Mission cleared' + (story ? ' · Chapter complete' : grade ? ' · ' + grade : ''), group: 'mission' }, {
    against: String(i), unique: first ? 'mission:' + i : mastered ? 'honors:' + i : '',
    badges: ['first-clear', ...(honors.length >= 3 ? ['honor-roll'] : [])],
  })
}
const hidden = new Set(['CHAPL', 'X62', 'L20', 'w418165470'])
export function discoveryAura(g, p, id, name) {
  if (dist(p, mind(p).spawn) < 5) return
  aura(g, p, { key: 'discovery', amount: hidden.has(id) ? 65 : 25, text: 'Discovered ' + name, group: 'exploration' }, {
    unique: 'place:' + id, badges: p.list.seen.length >= 8 ? ['pathfinder'] : [],
  })
}
export function auraAction(g, p, a) {
  if (a.op !== 'trail') return
  if (auraPeak(p) < trailPeak) return g.tip(p, 'Hidden Tempe opens at 500 Aura.')
  if (p.auraLog.trail < 0) p.auraLog.trail = 0
  g.send(p, { t: 'auraTrail', step: p.auraLog.trail })
}
export function visitAuraTrail(g, p, id) {
  const progress = p.auraLog, next = progress.trail
  if (p.vehicle || p.ride || auraTrail[next]?.id !== id) return
  progress.trail++
  if (progress.trail === auraTrail.length)
    aura(g, p, { key: 'trail', amount: 350, text: 'Hidden Tempe trail complete', group: 'exploration' }, { unique: 'trail:hidden-tempe', badges: ['hidden-tempe'] })
  g.send(p, { t: 'auraTrail', step: progress.trail })
}

function bank(g, p) {
  const { pot, hold, moves } = p.farm
  p.farm = null
  if (hold < 3 || p.farmRest > g.time) return
  const variety = Math.min(moves.length, 3)
  aura(g, p, {
    key: 'show', amount: Math.min(160, Math.round(pot * (1 + 0.25 * (variety - 1)))),
    text: variety >= 3 ? 'Three distinct moves. The crowd loved it' : 'Banked a campus performance',
    group: 'performance',
  }, { badges: variety >= 3 ? ['spotlight'] : [] })
}
function showmanship(g, p, dt) {
  const stage = !p.match && !p.vehicle && !p.ride && !p.task && p.seated == null && !p.zone && !down(p, g.time)
  if (!stage) { p.farm = null; return }
  if (!p.emote) {
    if (p.farm) bank(g, p)
    return
  }
  const f = (p.farm ??= { pot: 0, crowd: 0, hold: 0, beat: 0, moves: [], x: p.x, y: p.y })
  if (dist(p, f) > 5) { p.farm = null; return }
  f.beat += dt
  if (f.beat < 1) return
  f.beat -= 1
  f.crowd = g.npcs.filter((q) => !q.zone && dist(p, q) < 6).length +
    [...g.players.values()].filter((q) => q !== p && !q.match && visible(p, q) && dist(p, q) < 7).length * 2
  if (f.crowd < 2) return
  if (!f.moves.includes(p.emote)) f.moves.push(p.emote)
  f.hold++
  f.pot += Math.min(f.crowd, 12) * 3
  if (f.hold >= 11) {
    p.farm = null
    p.emote = p.poseEnd = 0
    p.farmRest = g.time + 8
    aura(g, p, 'cringe')
  }
}

function scooterSkill(g, p, dt) {
  const m = mind(p)
  if (!p.summonRide || p.zone || p.scooterStep || p.scooterBlocked || down(p, g.time)) {
    m.ride = null
    return
  }
  const speed = Math.hypot(p.vx, p.vy), ride = m.ride
  if (!ride || ride.id !== p.summonRide || dist(p, ride.last) > p.speed * dt + 0.12) {
    const first = { x: p.x, y: p.y }
    m.ride = { id: p.summonRide, first, last: first, length: 0, left: 0, right: 0, heading: p.scooterHeading, peak: speed }
    return
  }
  ride.length += dist(p, ride.last)
  ride.last = { x: p.x, y: p.y }
  ride.peak = Math.max(speed, ride.peak)
  const turn = angleDelta(p.scooterHeading, ride.heading)
  ride.heading = p.scooterHeading
  if (speed > 2.6) {
    ride.left += Math.max(0, -turn)
    ride.right += Math.max(0, turn)
  }
  if (speed > 0.42 || !p.input.run) return
  m.ride = null
  if (ride.length < 25 || dist(p, ride.first) < 20 || ride.peak < 4.2) return
  const carve = ride.left >= Math.PI / 5 && ride.right >= Math.PI / 5
  aura(g, p, {
    key: carve ? 'slalom' : 'smooth stop', amount: carve ? 150 : 85,
    text: carve ? 'Fast slalom and a clean stop' : 'Clean stop after a fast ride', group: 'ride',
  }, { badges: carve ? ['slalom', 'smooth-stop'] : ['smooth-stop'] })
}
export function auraTick(g, dt) {
  for (const p of g.players.values()) {
    showmanship(g, p, dt)
    scooterSkill(g, p, dt)
  }
}
