import { clamp, dist } from './config.js'
import { cards, arrival } from './facts.js'
import { sites } from './world.js'
import { discoveryAura, visitAuraTrail } from './aura.js'
// The bucket list. Each item pays its points once. Points only ever add up, so a level never
// drops. The same number is paid as aura, which can: aura is your reputation this week, the
// level is everything you have ever done. Only the server's Game calls this.
export const groups = ['Sights', 'Traditions', 'Campus life', 'Bad ideas', 'Friends', 'Real weather']
const inTown = (p) => !p.zone && !(p.alt > 2), foot = (p) => !p.zone && !p.vehicle && !p.ride
const near = (p, id, r) => foot(p) && dist(p, cards.get(id) || sites[id]) < (r || 9)
const between = (h, a, b) => (a < b ? h >= a && h < b : h >= a || h < b)
// [id, group, name, how, points, place to point at, rules]
//   see:  arrive at that place        now(p, g, t): true at any moment, t is seconds since the last look
//   act:  { type, ok, times }         something the player did, optionally several times
//   on:   { what, ok }                reported by a mission or the patrol
const see = (id, name, how, points = 50) => ['see-' + id, 0, name, how, points, id, { see: id }]
const rows = [
  see('main', 'Where it all began', 'Find Old Main'),
  see('gammage', 'The pink birthday cake', 'Reach Gammage'),
  see('hayden', 'I go to the library now', 'Find Hayden Library'),
  see('stadium', 'Between two buttes', 'Reach the football stadium'),
  see('CHAPL', 'Tiny chapel, big finals', 'Find Danforth Chapel'),
  see('X62', 'Stare into space', 'Find the Skyspace', 75),
  see('L20', 'Touch grass, carefully', 'Find the Desert Arboretum'),
  see('w418165470', 'Keep a secret', 'Find the Secret Garden', 75),
  see('w28740161', 'Cross to the good side', 'Reach the Palm Walk Bridge'),
  see('mill', 'Mill about', 'Reach Mill Avenue', 75),
  see('city', 'Upside-down government', 'Find the pyramid at City Hall', 75),
  see('lake', 'Beach day, sort of', 'Reach Tempe Town Lake', 100),
  see('hill', 'An A at last', 'Climb to the A on the butte', 100),
  see('GLVCC', 'Rush hour', 'Walk into Greek Village', 75),
  ['places-20', 0, 'Not lost, exploring', 'Discover 20 places', 100, '', { count: 20 }],
  ['places-60', 0, 'Human campus map', 'Discover 60 places', 250, '', { count: 60 }],

  ['paint', 1, 'Repaint the A', 'Stand at the A and press Space six times', 100, 'hill', { act: { type: 'action', times: 6, ok: (p) => near(p, 'hill') } }],
  ['photo', 1, 'Graduate early', 'Do the heart at Old Main (6)', 50, 'main', { act: { type: 'emote', ok: (p, a) => a.i === 6 && near(p, 'main', 10) } }],
  ['pushups', 1, 'Touchdown workout', 'Jump seven times at the stadium, one per point', 75, 'stadium', { act: { type: 'jump', times: 7, ok: (p) => near(p, 'stadium', 13) } }],
  ['forks', 1, 'Forks up', 'Do Forks up at the stadium (3)', 50, 'stadium', { act: { type: 'emote', ok: (p, a) => a.i === 3 && near(p, 'stadium', 13) } }],
  ['curtain', 1, 'Ruin a free throw', 'Dance outside the basketball arena (2)', 50, 'DFA', { act: { type: 'emote', ok: (p, a) => a.i === 2 && near(p, 'DFA', 11) } }],
  ['palmwalk', 1, 'The full Palm Walk', 'Walk it end to end, bridge to gym, no wheels', 150, 'w28740161', { now: palmWalk }],
  ['sunset', 1, 'Main character sunset', 'Be at the A between 17:30 and 19:30', 100, 'hill', { now: (p, g) => near(p, 'hill') && between(g.hour, 17.5, 19.5) }],
  ['skyspace', 1, 'Professional sky watcher', 'Be at the Skyspace at sunrise or sunset', 75, 'X62', { now: (p, g) => near(p, 'X62') && (between(g.hour, 5, 7) || between(g.hour, 17.5, 19.5)) }],
  ['quiet', 1, 'Inner peace, 15 seconds', 'Stand still at Danforth Chapel', 50, 'CHAPL', { hold: 15, now: (p) => near(p, 'CHAPL') && !p.vx && !p.vy }],

  ['taco', 2, 'Balanced diet', 'Eat something', 50, 'taco', { job: 'food' }],
  ['coffee', 2, 'Vibrating in 4K', 'Get a coffee', 50, 'cafe', { job: 'coffee' }],
  ['nap', 2, 'Power nap', 'Rest at the dorms', 50, 'dorm', { job: 'rest' }],
  ['lift', 2, 'New year, new me', 'Work out once', 50, 'gym', { job: 'gym' }],
  ['mic', 2, 'Open mic, closed eyes', 'Dance at the open mic', 50, 'bar', { job: 'dance' }],
  ['gig', 2, 'Reboot a printer', 'Work a shift at Engineering', 50, 'eng', { job: 'gig' }],
  ['study', 2, 'Actually study', 'Get a study question right', 75, 'hayden', { act: { type: 'study', ok: (p, a, was) => p.gpa > was.gpa || (was.gpa === 4 && was.quiz !== undefined && was.quiz === a.value) } }],
  ['bench', 2, 'Sit with it', 'Sit on a bench', 25, 'palm', { now: (p) => p.seated != null }],
  ['wheels', 2, 'Licence to wobble', 'Ride a scooter, longboard, bike and golf cart', 100, 'plaza', { rides: 4 }],
  ['vote', 2, 'Civic duty', 'Cast a Plaza vote', 25, 'plaza', { now: (p, g) => g.votes.has(p.id) }],
  ['note', 2, 'I was here', 'Leave a note at a landmark (N)', 50, '', { now: (p, g) => g.pins.some((n) => n.author === p.id) }],
  ['event', 2, 'Right place, right time', 'Join a campus event', 75, '', { now: (p) => !!p.claim }],
  ['mission', 2, 'Showed up', 'Clear any mission', 75, 'hall', { on: { what: 'mission', ok: (e) => e.ok } }],
  ['couch', 2, 'Free couch', 'Clear Couch Commute', 150, '', { on: { what: 'mission', ok: (e) => e.ok && e.i === 6 } }],
  ['project', 2, 'We all did our part', 'Finish a Group Project', 150, '', { on: { what: 'mission', ok: (e) => e.i === 7 } }],
  ['tour', 2, 'Totally real guide', 'Clear the Campus Tour', 150, '', { on: { what: 'mission', ok: (e) => e.ok && e.i === 8 } }],

  ['flop', 3, 'Fail in public', 'Fail a mission', 50, '', { on: { what: 'mission', ok: (e) => !e.ok } }],
  ['caught', 3, 'Courtesy workshop', 'Get caught by campus patrol', 75, '', { on: { what: 'caught' } }],
  ['tired', 3, 'Out of battery', 'Sprint until you have nothing left', 50, '', { now: (p) => p.energy < 3 }],
  ['allnight', 3, 'It is due when?', 'Be inside Hayden Library at 3 AM', 100, 'hayden', { now: (p, g) => p.zone === 'hayden' && between(g.hour, 2.5, 4) }],
  ['midnight', 3, 'Suspicious gardening', 'Visit the Secret Garden at midnight', 100, 'w418165470', { now: (p, g) => near(p, 'w418165470', 7) && between(g.hour, 23.5, 0.8) }],
  ['cart', 3, 'Official business', 'Take a golf cart to City Hall', 100, 'city', { now: (p) => p.vehicle === 4 && dist(p, cards.get('city')) < 18 }],
  ['culture', 3, 'Red carpet arrival', 'Ride a scooter to Gammage', 75, 'gammage', { now: (p) => p.vehicle === 1 && dist(p, cards.get('gammage')) < 12 }],
  ['palm-face', 3, 'Relive the lecture', 'Facepalm outside Murdock (5)', 50, 'hall', { act: { type: 'emote', ok: (p, a) => a.i === 5 && near(p, 'hall') } }],
  ['spend', 3, 'Rent can wait', 'Buy a look you do not need', 50, '', { now: (p) => p.owned.length > 0 }],

  ['friend', 4, 'Made one', 'Add a friend', 75, '', { now: (p) => p.friends.length > 0 }],
  ['party', 4, 'It is a party now', 'Be at a party with someone else', 75, '', { now: (p, g) => p.zone.startsWith('party:') && others(g, p).some((q) => q.zone === p.zone) }],
  ['passenger', 4, 'You had one job: steer', 'Share a ride', 75, '', { now: (p) => !!(p.ride || p.passenger) }],
  ['dance', 4, 'Choreographed, allegedly', 'Dance next to someone who is dancing', 75, '', { now: (p, g) => p.emote === 2 && others(g, p).some((q) => q.emote === 2 && q.zone === p.zone && dist(p, q) < 5) }],

  ['hot', 5, 'It is a dry heat', 'Be outside when Tempe is really 110°F or more', 200, '', { now: (p, g) => inTown(p) && g.weather?.f >= 110 }],
  ['rain', 5, 'Proof that it happens', 'Be outside while it really rains in Tempe', 150, '', { now: (p, g) => inTown(p) && g.weather?.rain > 0 }],
]
export const items = rows.map(([id, group, name, how, points, site, rule]) => ({ id, group, name, how, points, site, rule }))
const byId = new Map(items.map((a) => [a.id, a]))
const others = (g, p) => [...g.players.values()].filter((q) => q !== p)
function palmWalk(p, g, t, m) {
  // Bridge end first or gym end first. Leaving the walk or getting on wheels starts over.
  if (!foot(p) || Math.abs(p.x - 877) > 11 || p.y < 930 || p.y > 1375) return (m.walk = null)
  if (p.y < 965) m.walk = m.walk === 'south' ? 'done' : 'north'
  if (p.y > 1325) m.walk = m.walk === 'north' ? 'done' : 'south'
  return m.walk === 'done'
}
// Reaching level L takes 25 (L - 1)(L + 2) points: 100, 250, 450, 700, 1000 and so on.
export const levelAt = (points) => Math.floor((Math.sqrt(9 + points / 6.25) - 1) / 2 + 1e-9)
export const pointsFor = (l) => 25 * (l - 1) * (l + 2)
export const total = (list) => list.done.reduce((n, id) => n + (byId.get(id)?.points || 0), 0)
export const level = (p) => levelAt(total(p.list))
// Vehicles that need a level, by their number in MODES, such as { 5: 4 }. Anything not listed
// is open to everyone. The helicopter and the sports car
// are the prizes for working through the list.
export const vehicleLevels = { 7: 4, 8: 2 }
// ---- Today's errand ----
// One small job a day, the same for everybody, turning over at midnight in Phoenix. It is mostly
// things from the list above, done again; only the mini game is its own.
export const errands = [
  ...['coffee', 'taco', 'lift', 'mic', 'gig', 'nap', 'photo', 'palm-face', 'mission', 'see-gammage', 'see-hayden', 'see-CHAPL', 'see-mill', 'see-lake', 'see-hill', 'see-X62'].map((id) => byId.get(id)),
  { id: 'game', name: 'Somebody has to lose', how: 'Finish any mini game', site: '', rule: { on: { what: 'game' } } },
]
export const errandDay = (now = Date.now()) => Math.floor((now - 7 * 3600000) / 86400000)
// Seven steps at a time, so tomorrow's is never the neighbour of today's.
export const errandOf = (day) => errands[(((day * 7) % errands.length) + errands.length) % errands.length]
export const errandPay = { aura: 60, cash: 10 }
// A streak survives until a whole day goes by without the errand.
export const streakOf = (list, day) => (list.daily?.day >= day - 1 ? list.daily.streak : 0)
function errand(g, p, test) {
  const day = errandDay(), a = errandOf(day)
  if (p.list.daily.day === day || !test(a.rule)) return
  p.list.daily = { day, streak: streakOf(p.list, day) + 1 }
  p.cash += errandPay.cash
  g.aura?.(p, { key: 'daily errand', amount: errandPay.aura, text: 'Today’s errand: ' + a.name })
  g.send(p, { t: 'bucket', id: 'daily', name: a.name, streak: p.list.daily.streak })
}
export const canRide = (p, mode) => level(p) >= (vehicleLevels[mode] || 1)
export const freshList = () => ({ done: [], n: {}, seen: [], rides: [], daily: { day: 0, streak: 0 } })
// Saved lists come back through here, so an old or edited save can only hold real entries.
export function restore(saved) {
  const list = freshList(), only = (a, ok) => (Array.isArray(a) ? [...new Set(a)].filter(ok) : [])
  list.done = only(saved?.done, (id) => byId.has(id))
  list.seen = only(saved?.seen, (id) => cards.has(id))
  list.rides = only(saved?.rides, (i) => Number.isInteger(i) && i > 0 && i < 5)
  for (const [k, v] of Object.entries(saved?.n || {})) if (byId.get(k)?.rule.act?.times > v && v > 0) list.n[k] = Math.floor(v)
  const { day, streak } = saved?.daily || {}
  if (Number.isInteger(day) && Number.isInteger(streak) && day > 0 && streak > 0) list.daily = { day, streak }
  return list
}
const memory = new WeakMap()
const mind = (p) => memory.get(p) || memory.set(p, { cards: new Map(), hold: {}, look: 0 }).get(p)
function complete(g, p, a) {
  if (p.list.done.includes(a.id)) return
  const before = level(p)
  p.list.done.push(a.id)
  delete p.list.n[a.id]
  const now = level(p)
  g.aura?.(p, { key: 'bucket ' + a.id, amount: a.points, text: 'Bucket list: ' + a.name }, { unique: 'bucket:' + a.id })
  g.send(p, { t: 'bucket', id: a.id, level: now > before ? now : 0 })
}
const open = (p) => items.filter((a) => !p.list.done.includes(a.id))
// Before and after every action a player sends.
export const glance = (p) => ({ gpa: p.gpa, quiz: p.quiz?.answer, jump: p.jumpAt, cooldown: p.cooldown, gig: p.nextGig, hunger: p.hunger, energy: p.energy, cash: p.cash })
export function acted(g, p, a, was) {
  if (a.t === 'input') return
  const job = a.t === 'action' && p.cooldown !== was.cooldown && sites[p.zone]?.job
  // A shift, a snack or a coffee only counts if it went through.
  const worked = job && (job === 'gig' ? p.nextGig !== was.gig : ['food', 'coffee'].includes(job) ? p.cash < was.cash : true)
  errand(g, p, (r) => (r.job && worked && r.job === job) || (r.act?.type === a.t && r.act.ok(p, a, was)))
  for (const item of open(p)) {
    const { act, job: wanted } = item.rule
    if (wanted && worked && wanted === job) complete(g, p, item)
    if (!act || act.type !== a.t || (a.t === 'jump' && p.jumpAt === was.jump) || !act.ok(p, a, was)) continue
    const n = (p.list.n[item.id] || 0) + 1
    if (n >= (act.times || 1)) complete(g, p, item)
    else {
      p.list.n[item.id] = n
      g.send(p, { t: 'bucket', id: item.id, n, of: act.times })
    }
  }
}
export function report(g, p, what, e = {}) {
  errand(g, p, (r) => r.on?.what === what && (!r.on.ok || r.on.ok(e)))
  for (const a of open(p)) if (a.rule.on?.what === what && (!a.rule.on.ok || a.rule.on.ok(e))) complete(g, p, a)
}
// Twice a second for each player, spread over the ticks.
const PACE = 0.5, AGAIN = 600
export function listTick(g, dt) {
  for (const p of g.players.values()) {
    const m = mind(p)
    m.look += dt
    if (m.look < PACE) continue
    const t = m.look
    m.look = 0
    if (p.vehicle && p.vehicle < 5 && !p.ride && !p.list.rides.includes(p.vehicle)) p.list.rides.push(p.vehicle)
    if (!p.zone) arrive(g, p, m)
    for (const a of open(p)) {
      const r = a.rule
      const ok = r.see ? p.list.seen.includes(r.see) : r.count ? p.list.seen.length >= r.count : r.rides ? p.list.rides.length >= r.rides : r.now?.(p, g, t, m)
      if (r.hold) m.hold[a.id] = ok ? (m.hold[a.id] || 0) + t : 0
      if (r.hold ? m.hold[a.id] >= r.hold : ok) complete(g, p, a)
    }
  }
}
function arrive(g, p, m) {
  const spot = arrival(p)
  // Leave a place properly before it can greet you again.
  if (m.here && spot?.id !== m.here && (!spot ? clear(p, m.here) : true)) m.here = null
  if (!spot || Math.hypot(p.vx, p.vy) > 5) return
  // Missions have their own screen. The place still counts once the mission is over.
  if (p.task) return
  visitAuraTrail(g, p, spot.id)
  errand(g, p, (r) => r.see === spot.id)
  if (spot.id === m.here) return
  m.here = spot.id
  const first = !p.list.seen.includes(spot.id)
  if (first) {
    p.list.seen.push(spot.id)
    discoveryAura(g, p, spot.id, cards.get(spot.id).name)
  }
  const last = m.cards.get(spot.id)
  if (last && g.time - last.at < AGAIN) return
  const n = last ? last.n + 1 : Math.floor(Math.random() * 3)
  m.cards.set(spot.id, { at: g.time, n })
  g.send(p, { t: 'arrive', id: spot.id, n, first })
}
const clear = (p, id) => dist(p, cards.get(id)) > 14
// `today` is the server's day, so a wrong clock on a phone cannot show yesterday's errand.
export const listState = (p) => ({ ...p.list, points: total(p.list), today: errandDay() })
// What to suggest next: the closest unfinished thing with a place on the map, easiest first.
export function suggest(list, p) {
  const left = items.filter((a) => a.group < 4 && !list.done.includes(a.id) && (cards.has(a.site) || sites[a.site]))
  const far = (a) => dist(p, cards.get(a.site) || sites[a.site])
  return left.sort((a, b) => a.group - b.group || far(a) - far(b))[0]
}
export const spotOf = (a) => cards.get(a.site) || sites[a.site]
export const progress = (points) => {
  const l = levelAt(points)
  return { level: l, part: clamp((points - pointsFor(l)) / (pointsFor(l + 1) - pointsFor(l)), 0, 1), next: pointsFor(l + 1) }
}
