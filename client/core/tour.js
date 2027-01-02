import { dist } from './config.js'
import { places, sites } from './world.js'
import { classmate, cue, lane, note, say, seats, stroll, team } from './crew.js'
import { settle } from './missions.js'
// Totally Real Campus Tour. The guide invents a fact while the visitors look away,
// and everyone else has a few seconds to make it true.
const SETUP = 13, WINDOW = 1.9
const stops = [-8, -34, -62, -92]
const E = (n) => (q, g) => q.emote === n && q.poseEnd > g.time
// Performers have to be where the visitors can see them, unless hiding is the point.
const NEAR = 4.5
const seen = (f, q, r) => f.hide || dist(q, r.spot) < (f.run ? NEAR + 2.5 : NEAR)
const speed = (q) => Math.hypot(q.vx, q.vy)
// `once` acts must happen during the turn. `hold` acts must last through all of it.
export const facts = [
  { text: 'At this exact spot, the ground makes you dance.', ask: 'Dance as they turn · 2', once: E(2), emote: 2 },
  { text: 'Students here wave at every single cloud.', ask: 'Wave as they turn · 1', once: E(1), emote: 1 },
  { text: 'Nobody here has ever known the answer to anything.', ask: 'Shrug as they turn · 4', once: E(4), emote: 4 },
  { text: 'This is where everyone checks their grades.', ask: 'Facepalm as they turn · 5', once: E(5), emote: 5 },
  { text: 'Everyone on campus is in love with that palm tree.', ask: 'Heart as they turn · 6', once: E(6), emote: 6 },
  { text: 'The sidewalk is 160 degrees, so nobody touches it for long.', ask: 'Jump as they turn · Q', once: (q, g) => g.time - (q.jumpAt ?? -9) < 0.7, jump: true },
  { text: 'Those are bronze statues. Very lifelike. Do not feed them.', ask: 'Freeze. Do not move at all.', hold: (q) => speed(q) < 0.15 && !q.emote },
  { text: 'Class started four minutes ago. It is always four minutes ago.', ask: 'Keep running as they turn', hold: (q) => speed(q) > 1.6, run: true },
  { text: 'We have no students. We have never had students.', ask: 'Hide! Get 9 metres away.', hold: (q, g, r) => dist(q, r.spot) > 5.6, hide: true },
  { text: 'Shade is limited, so eleven people share each patch.', ask: 'Huddle on the gold ring', hold: (q, g, r) => dist(q, r.spot) < 0.95, huddle: true },
]
const wow = ['My son is transferring here.', 'It is TRUE!', 'Put that on the brochure.', 'I am moving in. I am 54.', 'Finally, a real university.', 'Take a photo, Gerald!']
const meh = ['That one is not doing it.', 'Is that person okay?', 'The website said more people.', 'I have notes.']
const boo = ['I want my parking back.', 'Gerald, get the car.', 'We drove nine hours.', 'The other school had a lazy river.']
const stalls = ['Look! A squirrel with a job!', 'Please admire this brick. It is original.', 'Notice the sky. We installed it.', 'Any questions about gravel?', 'That building is taller on the inside.']
const parents = ['Gerald', 'Linda', 'Prospective Tyler', 'Grandma Jo', 'Uncle Rick']
const next = (r, list) => list[(r.lines = (r.lines ?? Number(r.id)) + 1) % list.length]
const place = (r) => { const y = sites.palm.y + stops[Math.min(r.stop, stops.length - 1)]; return { x: lane(y), y } }
const crowdSpot = (r, i) => ({ x: r.spot.x + (i - 2) * 0.62, y: r.spot.y + 3.1 + (i % 2) * 0.65 })
const leader = (g, r) => { const all = seats(g, r); return all.find((q) => q.id === r.guide) }
const cast = (g, r) => seats(g, r).filter((q) => q.id !== r.guide)
function arrive(g, r) {
  r.stage = 'pick'
  r.until = r.elapsed + 12
  const all = seats(g, r)
  // Everyone gets a turn at lying.
  r.guide = all[r.stop % all.length].id
  const deck = facts.map((_, i) => i).filter((i) => !r.used.includes(i))
  r.cards = [0, 1, 2].map(() => deck.splice(Math.floor(Math.random() * deck.length), 1)[0])
  r.stalled = 0
  r.fact = null
  const q = leader(g, r)
  if (!q.npc) g.tip(q, 'You are the guide. Pick a fact.')
  q.think = r.elapsed + 2.5
  cue(g, r, 'slide')
}
function choose(g, r, i) {
  if (r.stage !== 'pick' || !r.cards.includes(i)) return
  r.fact = i
  r.used.push(i)
  r.stage = 'setup'
  r.until = r.elapsed + SETUP
  r.score = new Map()
  say(g, leader(g, r), facts[i].text)
  cue(g, r, 'bell')
}
function turn(g, r) {
  r.stage = 'turn'
  r.until = r.elapsed + WINDOW
  for (const q of cast(g, r)) r.score.set(q.id, { once: false, hold: true })
  cue(g, r, 'drum')
}
function judge(g, r) {
  const f = facts[r.fact], list = cast(g, r)
  const good = list.filter((q) => { const s = r.score.get(q.id); return s && (f.once ? s.once : s.hold) }).length
  const part = good / Math.max(1, list.length)
  r.stage = 'react'
  r.until = r.elapsed + 4
  r.belief = Math.min(100, Math.max(0, r.belief + (part === 1 ? 18 : part >= 0.5 ? 4 : -16)))
  r.hits += part === 1 ? 1 : 0
  note(r, good + '/' + list.length + (part === 1 ? ' sold it. The visitors believe you.' : part >= 0.5 ? ' sold it. Somebody missed the memo.' : ' sold it. That was a lie and they saw it.'))
  r.walkers.forEach((v, i) => {
    if (i < 3) say(g, v, next(r, part === 1 ? wow : part >= 0.5 ? meh : boo))
    if (part === 1) Object.assign(v, { emote: 3, poseEnd: 0 })
  })
  cue(g, r, part === 1 ? 'win' : part >= 0.5 ? 'heave' : 'fail')
}
function performers(g, r, dt) {
  const f = facts[r.fact]
  r.bots.forEach((b, i) => {
    const spare = { x: r.spot.x + ((i % 3) - 1) * 1.1, y: r.spot.y - 0.5 - Math.floor(i / 3) }
    if (b.poseEnd <= g.time) b.emote = 0
    if (b.id === r.guide) {
      stroll(b, { x: r.spot.x + 1.6, y: r.spot.y + 1.7 }, dt, true)
      if (r.stage === 'pick' && b.think < r.elapsed) choose(g, r, r.cards[0])
      return
    }
    const active = f && ['setup', 'turn'].includes(r.stage)
    if (active && f.hide) return stroll(b, { x: r.spot.x, y: r.spot.y - 8 }, dt, true)
    if (active && f.huddle) return stroll(b, { x: r.spot.x + 0.3, y: r.spot.y - 0.4 }, dt, true)
    if (active && f.run && r.until - r.elapsed < 3.5) {
      const a = r.elapsed * 1.4
      return stroll(b, { x: r.spot.x + Math.cos(a) * 1.6, y: r.spot.y - 1 + Math.sin(a) * 2.6 }, dt, true, 0)
    }
    stroll(b, spare, dt, true)
    if (r.stage === 'turn' && !b.cued) {
      b.cued = true
      if (f.emote) Object.assign(b, { emote: f.emote, poseEnd: g.time + 2.6 })
      if (f.jump) b.jumpAt = g.time
    }
    if (r.stage !== 'turn') b.cued = false
  })
}
export const tour = {
  min: 2, max: 6, fill: 4, late: true,
  meet: 'Wait for friends, or press Space to start',
  spawn: (r, i) => {
    const s = r.spot || { x: lane(sites.palm.y + stops[0]), y: sites.palm.y + stops[0] }
    return { x: s.x + ((i % 3) - 1) * 0.95, y: s.y - 0.4 - Math.floor(i / 3) * 1.1 }
  },
  begin(g, r) {
    Object.assign(r, { stop: 0, used: [], belief: 50, hits: 0, stage: 'walk' })
    r.spot = place(r)
    r.walkers = parents.map((name, i) => ({
      id: 'visitor' + r.id + '-' + i, name, npc: true, kind: 'visitor', look: (i * 2 + 1) % 6, body: [13, 14, 11, 16, 10][i], outfit: [3, 5, 0, 7, 2][i], hat: i % 2, extra: 1, hair: [0, 6, 5, 7, 2][i], pack: 4,
      x: crowdSpot(r, i).x, y: r.spot.y + 12 + (i % 2) * 0.7, vx: 0, vy: 0, face: 1, emote: 0, zone: '', energy: 100, heading: Math.PI,
    }))
    r.props = [{ id: 'ring' + r.id, kind: 'ring', angle: 0, ...r.spot }]
    note(r, 'The visitors have been told to ask questions.')
  },
  enter(g, r, p) { g.tip(p, 'You joined a tour. Whatever the guide says is true.') },
  exit(g, r, p) {
    if (r.members.length < 2) return
    if (r.members.length + r.bots.length - 1 < 2) classmate(r, p.x, p.y)
    if (r.guide === p.id) r.guide = r.bots[0]?.id || r.members.find((id) => id !== p.id)
  },
  tick(g, r, dt) {
    r.spot = place(r)
    Object.assign(r.props[0], r.spot)
    if (r.stage === 'walk') {
      const there = r.walkers.map((v, i) => stroll(v, crowdSpot(r, i), dt, true)).every(Boolean)
      if (there || r.elapsed > (r.until || 0) + 25) arrive(g, r)
    } else r.walkers.forEach((v) => (v.vx = v.vy = 0))
    const away = ['pick', 'setup'].includes(r.stage)
    for (const v of r.walkers) {
      v.heading = away ? 0 : Math.PI
      if (r.stage === 'walk') v.emote = 0
    }
    performers(g, r, dt)
    if (r.stage === 'pick' && r.elapsed > r.until) choose(g, r, r.cards[0])
    else if (r.stage === 'setup' && r.elapsed > r.until) turn(g, r)
    else if (r.stage === 'turn') {
      const f = facts[r.fact]
      for (const q of cast(g, r)) {
        const s = r.score.get(q.id)
        // Someone who joined during the turn is not judged on it.
        if (!s) { r.score.set(q.id, { once: true, hold: true }); continue }
        if (f.once?.(q, g, r) && seen(f, q, r)) s.once = true
        // Give people a beat to settle before a pose has to hold.
        if (f.hold && r.until - r.elapsed < WINDOW - 0.35 && !(f.hold(q, g, r) && seen(f, q, r))) s.hold = false
      }
      if (r.elapsed > r.until) judge(g, r)
    } else if (r.stage === 'react' && r.elapsed > r.until) {
      r.stop++
      if (r.stop >= stops.length || r.left <= 0) {
        const b = r.belief, n = r.hits
        settle(g, r, () => ({
          ok: b >= 50, grade: b >= 95 ? 'A+' : b >= 75 ? 'A' : b >= 50 ? 'B' : 'D', reward: b >= 50 ? 50 + b : 0,
          title: b >= 95 ? 'Head Of Admissions' : b >= 50 ? 'Mostly Accredited' : 'Banned From Orientation',
          note: n + ' of ' + stops.length + ' facts are now true. Visitors who believe you: ' + b + '%.',
        }))
        return
      }
      r.stage = 'walk'
      r.until = r.elapsed
      r.fact = null
    }
    for (const p of team(g, r)) {
      const mine = p.id === r.guide, f = facts[r.fact], here = dist(p, r.spot) < 3
      // Which way to face: north while walking, back at the visitors on arrival.
      if (r.stage === 'walk') p.task.look = r.stop ? -1 : 1
      else if (here) p.task.look = 1
      // Once there is a fact, the job is the fact, even for someone who has to run from the ring.
      const moving = r.stage === 'walk' || (r.stage === 'pick' && !here)
      // Only what the visitors can see counts, which nobody new would guess.
      const unseen = r.stage === 'setup' && !mine && !seen(f, p, r)
      Object.assign(p.task, {
        goal: null, mark: { id: 'stop' + r.id + r.stop, name: 'Stop ' + (r.stop + 1) + ' of ' + stops.length, ...r.spot },
        done: r.stop, total: stops.length, milestone: 'Tour stop ' + r.stop + ' complete',
        objective: moving ? 'Reach the next tour stop' : r.stage === 'pick' ? (mine ? 'Invent a campus fact' : 'Wait for the guide’s story') : (mine ? 'Keep the visitors watching you' : 'Act out the guide’s fact'),
        hint: r.stage === 'walk' ? 'Lead the visitors to the next stop'
          : moving ? 'Get to the gold ring'
          : r.stage === 'pick' ? (mine ? 'Pick a fact before they turn around' : 'The guide is making something up')
          : r.stage === 'setup' ? (mine ? 'Space buys your friends time · ' + (2 - r.stalled) + ' left' : (unseen ? 'Get near the ring. ' : '') + f.ask)
          : r.stage === 'turn' ? (mine ? 'Smile' : f.ask) : r.log[0],
      })
    }
  },
  action(g, r, p, a) {
    if (r.guide !== p.id) return false
    if (a.t === 'crew' && r.stage === 'pick') { if (typeof a.id === 'string') choose(g, r, Number(a.id)); return true }
    if (r.stage !== 'setup') return false
    if (a.t === 'crew' && a.id === 'turn') { r.until = Math.min(r.until, r.elapsed + 2); return true }
    if ((a.t === 'action' || (a.t === 'crew' && a.id === 'stall')) && r.stalled < 2) {
      r.stalled++
      r.until += 4
      say(g, p, next(r, stalls))
      return true
    }
    return false
  },
  panel(g, r, p) {
    const mine = p.id === r.guide, f = facts[r.fact], guide = leader(g, r)?.name
    const secs = Math.max(0, Math.ceil(r.until - r.elapsed))
    const acts = !mine && f && ['setup', 'turn'].includes(r.stage)
    return {
      title: r.stage === 'walk' ? 'Totally Real Campus Tour' : r.stage === 'setup' ? 'They turn in ' + secs : r.stage === 'turn' ? 'THEY ARE LOOKING' : mine ? 'You are the guide' : guide + ' is the guide',
      ready: r.stage === 'turn',
      line: r.stage === 'walk' ? 'Next stop: near ' + nearestName(r.spot) + '.'
        : r.stage === 'pick' ? (mine ? 'Which one is true today?' : 'Get to the gold ring. Get ready to make it true.')
        : r.stage === 'react' ? r.log[0] : '“' + f.text + '”',
      role: acts ? f.ask : undefined,
      meters: [{ name: 'They believe you', value: r.belief }],
      choices: mine && r.stage === 'pick' ? r.cards.map((i, k) => ({ id: String(i), label: facts[i].text, key: String(k + 1) }))
        : mine && r.stage === 'setup' ? [...(r.stalled < 2 ? [{ id: 'stall', label: 'Stall', key: 'Space' }] : []), { id: 'turn', label: 'Turn them around', key: '1' }]
        : [],
      // Emote buttons, so this can be played by touch.
      acts: !!acts && !!(f.emote || f.jump),
    }
  },
}
const nearestName = (s) => places.reduce((a, b) => (dist(b, s) < dist(a, s) ? b : a)).name
