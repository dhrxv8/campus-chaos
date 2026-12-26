import { aura } from './aura.js'
import {safePoint} from '../geo/navigation.js'
import { TIMERS, dist, clamp, SPAWN, EVENT_INTERVAL, EVENT_TIME, SPEED } from './config.js'
import { sites } from './world.js'
import { lifted } from './carry.js'
import { drop, attention } from './streets.js'
import { joinParty, leaveRoom } from './community.js'
import { chapters, mod } from './story.js'
import { report } from './bucket.js'
import { FIRST, canJoin, crewSize, crewState, crewTick, enrollCrew, leaveCrew, moment, openCrew } from './crew.js'
export const missions = [
  ['Be On Time', 'Reach Murdock Lecture Hall before roll call.'],
  ['Throw The Party', 'Collect two supplies, meet at Union Tempe, then keep the dance floor alive.'],
  ['Late Night Delivery', 'Grab tacos, pass the bag to a friend if you want, and get to the dorms.'],
  ['Rivalry Week Prank', 'Distract the patrol and hang three removable banners at Old Main.'],
  [
    'Scooter Rampage',
    'Race through five campus checkpoints. The timer starts after a short grid countdown.',
  ],
  ['Finals Week Boss', 'Dodge red F marks, collect caffeine, and use Z or X for quick answers.'],
  // Story chapters point at the missions above by position, so new ones go after them.
  ['Couch Commute', 'Two to four of you carry a free couch up Palm Walk: scooters, stairs, and a door nobody measured.'],
  ['Group Project', 'Finish the slides in four minutes. One of you is secretly doing nothing. Then vote.'],
  ['Totally Real Campus Tour', 'One friend invents a fact. Everyone else makes it true before the visitors turn around.'],
]
const titles = [
  'Attendance Legend',
  'Social Butterfly',
  'Salsa Courier',
  'Tape Artist',
  'Sidewalk Royalty',
  'Curve Bender',
]
const route = ['mu', 'palm', 'dorm', 'hall', 'plaza']
const hazards = [
  'Noise complaint · Space to turn it down',
  'DJ cable loose · Space to reconnect',
  'VIP line jam · Space to check tickets',
]
const events = [
  ['Flash mob', 'palm', 'Dance with 2'],
  ['Free-pizza stampede', 'pizza', 'Space for a slice'],
  ['Tabling gauntlet', 'plaza', 'Wave with 1'],
]
export function initMissions(g) {
  g.runs = new Map()
  g.nextRun = 0
  g.nextEvent = 35
  g.eventIndex = 0
  g.event = null
  g.winners = new Map()
}
const at = (p, id, r = 2.35) => !p.zone && dist(p, sites[id]) < r
const set = (p, goal, hint) => Object.assign(p.task, { goal, hint })
function enroll(g, p, r) {
  if (p.ride || p.vehicle) drop(g, p)
  if (p.zone) leaveRoom(g, p)
  p.seated=null;const slot = r.members.length
  r.members.push(p.id)
  p.task = {
    id: r.id,
    i: r.i,
    goal: null,
    hint: 'Meet your team',
    left: r.left,
    step: 0,
    points: 0,
    hp: 3,
  }
  // Anyone on this chapter gets credit, whether they hosted, joined or pressed Continue.
  if (chapters[p.chapter]?.mission === r.i) p.task.story = p.chapter
  if (r.i === 4 || r.i === 5) {
    Object.assign(p, {
      x: sites.plaza.x + ((slot % 3) - 1) * 1.11,
      y: sites.plaza.y + Math.floor(slot / 3) * 1.24,
      vx: 0,
      vy: 0,
      stars: 0,
    })
    if (r.i === 4) {
      p.vehicle = 1
      p.speed = SPEED[1]
    }
  }
  // Roll call is a sprint from Palm Walk. Nobody can make it from the far side of campus.
  if (r.i === 0 && dist(p, SPAWN) > 60) Object.assign(p, SPAWN, { vx: 0, vy: 0, zone: '' })
  if (r.i === 3) Object.assign(p, safePoint(sites.main.x-2+slot,sites.main.y-4))
  if (r.crew) enrollCrew(g, p, r, slot)
}
export function start(g, p, i) {
  if (!Number.isInteger(i) || !missions[i] || p.task || p.ride || p.passenger)
    return g.tip(p, 'Leave your current mission or shared ride first.')
  const r = {
    id: String(++g.nextRun),
    i,
    members: [],
    left: TIMERS[i],
    elapsed: 0,
    got: [],
    stage: 0,
    partyVibe: 65,
    fix: 0,
    progress: 0,
    distracted: 0,
    phase: 0,
    correct: 0,
    round: -1,
    results: [],
    target: 6,
  }
  if (i >= FIRST) openCrew(r)
  g.runs.set(r.id, r)
  enroll(g, p, r)
  if (i) g.announce(p.name + ' started ' + missions[i][0] + '. Press J to join.')
}
export function join(g, p, id) {
  const r = g.runs.get(id)
  if (
    !r ||
    p.task ||
    p.ride ||
    p.passenger ||
    !available(r) ||
    r.members.some((id) => p.blocks.has(id) || g.players.get(id)?.blocks.has(p.id))
  )
    return g.tip(p, 'That crew is unavailable.')
  enroll(g, p, r)
}
const available = (r) => r.crew ? canJoin(r) :
  r.i > 0 &&
  r.members.length < 6 &&
  r.left > 5 &&
  !(r.i === 4 && r.elapsed > 9) &&
  !(r.i === 1 && r.stage === 2)
export function leave(g, p) {
  const r = g.runs.get(p.task?.id)
  if (!r) return
  if (r.i === 4) drop(g, p)
  if (r.crew) leaveCrew(g, r, p)
  r.members = r.members.filter((id) => id !== p.id)
  p.task = null
  if (r.carrier === p.id) r.carrier = r.members[0]
  if (!r.members.length) g.runs.delete(r.id)
}
export function award(g, p, amount) {
  p.cash += amount
  p.score += amount
  g.winners.set(p.id, { name: p.name, score: p.score })
  g.record?.(p)
}
function finish(g, r, won) {
  const race = r.i === 4
  const team = r.members.map((id) => g.players.get(id))
  if (race) team.sort((a, b) => b.task.points - a.task.points)
  team.forEach((p, i) => {
    const ok = race ? p.task.step === route.length : won
    const grade = !ok
      ? 'D'
      : race
        ? ['A+', 'A', 'B+', 'B', 'C+', 'C'][i]
        : r.left > TIMERS[r.i] * 0.35
          ? 'A+'
          : 'B'
    const reward = ok ? (race ? 125 - i * 12 : [45, 110, 80, 95, 125, 150][r.i]) : 0
    if (ok) {
      award(g, p, reward)
      p.gpa = clamp(p.gpa + (r.i === 5 ? 0.25 : 0.1), 0, 4)
      p.vibes = 100
    } else p.vibes = Math.max(0, p.vibes - 8)
    aura(g, p, ok ? 'mission' : 'flop', { against: String(r.i) })
    const story = p.task.story
    if (ok && story !== undefined && story === p.chapter) p.chapter++
    report(g, p, 'mission', { ok, i: r.i })
    g.send(p, {
      t: 'result', story, chapter: p.chapter,
      title: ok
        ? titles[r.i] + (race ? ' #' + (i + 1) : '')
        : r.i === 0
          ? 'Fashionably Late'
          : 'GPA Destroyer',
      grade,
      reward,
    })
    leave(g, p)
  })
}
// Ends a crew mission. Each player gets their own outcome.
export function settle(g, r, outcome) {
  r.over = true
  const results = r.members.map((id) => [g.players.get(id), outcome(g.players.get(id))])
  for (const [p, { ok, grade, reward, title, note }] of results) {
    if (ok) {
      award(g, p, reward)
      p.gpa = clamp(p.gpa + 0.1, 0, 4)
      p.vibes = 100
    }
    moment(g, p, ok ? 'mission' : 'flop', { against: String(r.i) })
    report(g, p, 'mission', { ok, i: r.i })
    leave(g, p)
    g.send(p, { t: 'result', chapter: p.chapter, title, grade, reward: ok ? reward : 0, note, again: r.i })
  }
}
function question(r) {
  const a = 3 + ((r.round * 3) % 14),
    b = 2 + ((r.round * 7) % 9),
    truth = r.round % 3 === 0 || r.round % 4 === 1
  return { text: a + ' + ' + b + ' = ' + (a + b + (truth ? 0 : 1)) + '?  Z yes / X no', truth }
}
function exam(g, r, team) {
  const phase = Math.min(2, Math.floor(r.correct / 2))
  const duration = [7, 5.6, 4.2][phase]
  if (r.round < 0 || r.elapsed >= r.newRound) {
    r.phase = phase
    r.round++
    r.newRound = r.elapsed + duration
    for (const p of team) if (p.task.answered === undefined && r.round > 0 && p.task.hp > 0) p.task.hp--
    for (const p of team) delete p.task.answered
  }
  const notes = []
  for (let i = 0; i < 4 + phase * 2; i++) {
    const a = r.elapsed * (0.83 + 0.16 * phase) + i * 1.95,
      rad = 1.24 + (i % 4) * 1.12
    notes.push({ x: sites.plaza.x + Math.sin(a) * rad, y: sites.plaza.y + Math.cos(a * 1.198) * rad, coffee: false })
  }
  notes.push({
    x: sites.plaza.x + 3 * Math.sin(r.elapsed * 0.37),
    y: sites.plaza.y + 2.56 * Math.cos(r.elapsed * 0.367),
    coffee: true,
  })
  r.notes = notes
  for (const p of team) {
    const m = p.task
    if (p.zone || dist(p, sites.plaza) > 6.2) Object.assign(p, { zone: '', x: sites.plaza.x, y: sites.plaza.y })
    for (const note of notes)
      if (dist(p, note) < 0.586) {
        if (note.coffee && !(m.coffee > r.elapsed)) {
          m.hp = Math.min(4, m.hp + 1)
          m.coffee = r.elapsed + 5
        }
        if (!note.coffee && !(m.safe > r.elapsed)) {
          m.hp = Math.max(0, m.hp - 1)
          m.safe = r.elapsed + 2.75
          g.tip(p, 'Paper cut! Dodge the red Fs.')
        }
      }
    set(
      p,
      null,
      m.hp <= 0
        ? 'Down! Teammate nearby + Space revives you.'
        : `Phase ${phase + 1}/3 · ${m.hp} hearts · ${r.correct}/6 correct · ${m.answered !== undefined ? 'Dodge!' : question(r).text}`,
    )
  }
  if (r.correct >= 6) return finish(g, r, true)
  if (team.every((p) => p.task.hp <= 0)) finish(g, r, false)
}
export function missionAction(g, p, a) {
  const m = p.task,
    r = g.runs.get(m?.id)
  if (!r) return false
  const team = r.members.map((id) => g.players.get(id))
  if (r.i === 5 && a.t === 'answer' && m.hp > 0 && m.answered === undefined && r.round >= 0) {
    m.answered = true
    if (a.value === question(r).truth) {
      r.correct = Math.min((r.phase + 1) * 2, r.correct + 1)
      g.tip(p, 'Correct! The curve is bending.')
    } else m.hp = Math.max(0, m.hp - 1)
    return true
  }
  if (a.t !== 'action') return false
  if (m.i === 1 && r.stage === 2 && p.zone === r.zone) {
    if (r.chaos) {
      r.chaos = ''
      r.partyVibe += 17
    } else if (!(m.dance > r.elapsed)) {
      r.partyVibe += mod(p, 'partyHype', 6)
      m.dance = r.elapsed + 1.1
    }
    p.emote = 2
    p.poseEnd = g.time + 1.2
    return true
  }
  if (m.i === 2 && r.carrier === p.id) {
    const q = team.find((q) => q !== p && q.zone === p.zone && dist(p, q) < 3)
    if (q) {
      r.carrier = q.id
      g.tip(q, 'You have the tacos!')
      g.tip(p, 'Relay complete.')
    } else g.tip(p, 'Stand close to a teammate for the handoff.')
    return true
  }
  if (m.i === 3 && r.guard) {
    if (at(p, 'main', 2.4) && !(m.busy > r.elapsed)) {
      m.busy = r.elapsed + 1.15
      if (dist(r.guard, p) < 3.45 && r.distracted < r.elapsed) {
        attention(g, p)
        r.progress = Math.max(0, r.progress - 1)
        g.tip(p, 'Spotted! Lose the patrol.')
      } else {
        r.progress++
        p.emote = 3
        p.poseEnd = g.time + 1
      }
    } else if (!at(p, 'main', 2.4) && dist(r.guard, p) < 6) {
      r.distracted = r.elapsed + 7
      p.emote = 2
      p.poseEnd = g.time + 3
    }
    return true
  }
  if (m.i === 5) {
    const q = team.find((q) => q !== p && !q.task.hp && dist(p, q) < 2.6)
    if (q && m.hp > 0) {
      q.task.hp = 2
      q.task.safe = r.elapsed + 4
      g.tip(q, 'Your study buddy saved you!')
    }
    return true
  }
  return false
}
function party(g, r, team, dt) {
  if (!r.stage) {
    for (const p of team)
      for (const site of ['mu', 'taco']) if (!r.got.includes(site) && at(p, site)) r.got.push(site)
    const next = ['mu', 'taco'].find((id) => !r.got.includes(id))
    if (!next) r.stage = 1
    else
      team.forEach((p) => set(p, next, 'Collect snacks • ' + r.got.length + '/2 • ' + sites[next].name))
  }
  if (r.stage === 1) {
    team.forEach((p) => set(p, 'loft', 'Meet at Union Tempe to set up'))
    if (!team.every((p) => at(p, 'loft', 3))) return
    r.stage = 2
    r.began = r.elapsed
    r.nextChaos = 5
    r.zone = 'party:' + crypto.randomUUID()
    g.parties.set(r.zone.slice(6), { host: team[0].id, music: 1 })
    for (const p of team) {
      drop(g, p)
      const task = p.task
      p.task = null
      joinParty(g, p, r.zone.slice(6))
      p.task = task
    }
  }
  if (r.stage === 2) {
    const age = r.elapsed - r.began
    if (age >= r.nextChaos) {
      r.chaos = hazards[Math.floor(age / 8) % 3]
      r.nextChaos += 8
    }
    r.partyVibe = clamp(r.partyVibe - dt * (r.chaos ? 7 : 1.65), 0, 100)
    for (const p of team)
      set(
        p,
        null,
        'Vibes ' +
          Math.ceil(r.partyVibe) +
          '% • ' +
          Math.ceil(30 - age) +
          's • ' +
          (r.chaos || 'Space to dance'),
      )
    if (!r.partyVibe || !g.parties.has(r.zone.slice(6))) finish(g, r, false)
    else if (age >= 30) finish(g, r, r.partyVibe >= 45)
  }
}
export function tasks(g, dt) {
  for (const r of g.runs.values()) {
    if (r.crew) {
      crewTick(g, r, dt)
      continue
    }
    r.left -= dt
    r.elapsed += dt
    const team = r.members.map((id) => g.players.get(id))
    team.forEach((p) => (p.task.left = r.left))
    if (r.left <= 0) {
      finish(g, r, false)
      continue
    }
    switch (r.i) {
      case 0:
        set(team[0], 'hall', 'Reach Murdock Lecture Hall')
        if (at(team[0], 'hall', 2)) finish(g, r, true)
        break
      case 1:
        party(g, r, team, dt)
        break
      case 2: {
        if (!r.carrier) r.carrier = team.find((p) => at(p, 'taco'))?.id
        const carrier = g.players.get(r.carrier)
        for (const p of team)
          set(
            p,
            carrier ? 'dorm' : 'taco',
            !carrier
              ? 'Pick up tacos at Taco Boy’s'
              : p === carrier
                ? 'Deliver to dorms • Space to hand off'
                : 'Escort ' + carrier.name + ' to the dorms',
          )
        if (carrier && at(carrier, 'dorm')) finish(g, r, true)
        break
      }
      case 3: {
        const lured = r.distracted > r.elapsed
        r.guard = {
          id: 'patrol',
          npc: true,
          kind: 'security',
          name: lured ? 'Distracted' : 'Hall monitor',
          look: 1,
          outfit: 4,
          x: lured ? sites.main.x-5 : sites.main.x + Math.sin(r.elapsed * 0.75) * 5,
          y: sites.main.y-1.3,
          vx: 1,
          vy: 0,
        }
        for (const p of team)
          set(
            p,
            'main',
            `Banners ${r.progress}/3 • Space ${at(p, 'main', 2.4) ? (lured || dist(r.guard, p) >= 3.45 ? 'to decorate' : 'unsafe! Retreat to distract') : 'near patrol to distract'}`,
          )
        if (r.progress >= 3) finish(g, r, true)
        break
      }
      case 4: {
        for (const p of team) {
          const m = p.task
          if (r.elapsed < 9) {
            set(p, 'mu', 'Starting grid • ' + Math.ceil(9 - r.elapsed) + 's')
            continue
          }
          if (m.step < route.length && at(p, route[m.step], 2.6)) {
            m.step++
            m.points = m.step * 100 + Math.ceil(r.left)
          }
          set(
            p,
            route[m.step],
            m.step === route.length
              ? 'Finished! Waiting for racers.'
              : 'Gate ' + (m.step + 1) + '/5 · ' + sites[route[m.step]].name,
          )
        }
        if (team.every((p) => p.task.step === route.length)) finish(g, r, true)
        break
      }
      case 5:
        exam(g, r, team)
    }
  }
  if (!g.event && g.time >= g.nextEvent) {
    const [name, site, hint] = events[g.eventIndex++ % events.length]
    g.event = { name, site, hint, end: g.time + EVENT_TIME }
    g.announce(name + ' at ' + sites[site].name + '! ' + hint)
  }
  if (g.event && g.time > g.event.end) {
    g.event = null
    g.nextEvent = g.time + EVENT_INTERVAL
  }
}
export function eventAction(g, p, a) {
  const e = g.event
  if (!e || p.claim === e.end || !at(p, e.site, 3)) return false
  const emote = e.site === 'palm' ? 2 : e.site === 'plaza' ? 1 : 0
  if (emote ? a.t !== 'emote' || a.i !== emote : a.t !== 'action') return false
  p.claim = e.end
  p.vibes = 100
  if (!emote) p.hunger = 100
  award(g, p, 25)
  g.tip(p, 'Campus legend! +$25')
  return true
}
export function missionState(g, p) {
  const r = g.runs.get(p.task?.id),
    runs = []
  for (const a of g.runs.values())
    if (available(a) && !a.members.some((id) => p.blocks.has(id) || g.players.get(id).blocks.has(p.id)))
      runs.push({ id: a.id, i: a.i, name: g.players.get(a.members[0]).name, count: a.members.length, max: crewSize(a.i)[1] })
  const race =
    r?.i === 4
      ? r.members
          .map((id) => {
            const q = g.players.get(id)
            return { name: q.name, points: q.task.points }
          })
          .sort((a, b) => b.points - a.points)
      : null
  const props = []
  for (const a of g.runs.values())
    for (const o of a.props || [])
      if ((o.zone || '') === p.zone && dist(o, p) < 34)
        props.push({
          id: o.id, kind: o.kind, x: +o.x.toFixed(3), y: +o.y.toFixed(3), angle: +o.angle.toFixed(3),
          hands: o.hands?.filter(Boolean), name: o.name, n: o.n, tilt: o.tilt && +o.tilt.toFixed(2), condition: o.condition,
          up: o.kind === 'couch' ? lifted(o) : undefined,
        })
  return {
    props,
    team: r?.crew ? crewState(g, r, p) : null,
    runs,
    race,
    event: g.event,
    notes: r?.notes,
    chasers: [...p.chase, ...(r?.guard ? [r.guard] : [])],
  }
}
