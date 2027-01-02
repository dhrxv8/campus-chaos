import { awardMissionAura } from './aura.js'
import { openWalk, safePoint } from '../geo/navigation.js'
import { TIMERS, dist, clamp, SPAWN, EVENT_INTERVAL, EVENT_TIME, SPEED } from './config.js'
import { sites } from './world.js'
import { lifted } from './carry.js'
import { drop, attention } from './streets.js'
import { joinParty, leaveRoom } from './community.js'
import { allow } from './phone.js'
import { chapters, mod } from './story.js'
import { report } from './bucket.js'
import { question } from './exam.js'
import { FIRST, canJoin, crewSize, crewState, crewTick, enrollCrew, leaveCrew, openCrew } from './crew.js'
export const missions = [
  ['Be On Time', 'Follow the gold route to the doors of Murdock Lecture Hall before roll call.'],
  ['Throw The Party', 'Summon a scooter. Pick up two orders, meet outside Union Tempe, and keep the party alive for 30 seconds.'],
  ['Late Night Delivery', 'Summon a scooter. Pick up tacos at Nacho Professor and deliver them outside Tooker House B. A teammate can take the bag.'],
  ['Rivalry Week Prank', 'Hang three correction banners at Old Main. Wait for the hall monitor to pass or distract him from the side path.'],
  [
    'Scooter Rampage',
    'Race through five campus checkpoints. The timer starts after a short grid countdown.',
  ],
  ['Finals Week Boss', 'Pass a pop quiz on student life: six right answers across three phases. Dodge red Fs and collect coffee to stay in the exam.'],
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
// A failed mission ends on one of these, next to the plain reason. They take turns, so a retry does
// not get the same one twice running. One list for each mission, in the order above.
const failLines = [
  ['Canvas marked you absent before you did.', 'Your seat has already moved on.', 'Roll call was the only thing graded today.'],
  ['The group chat is calling it a study session.', 'Final headcount: you and one very patient speaker.', 'Somewhere a resident advisor is smiling.'],
  ['The customer has moved on to cereal.', 'The sidewalk is keeping the tacos warm.', 'One star. The star is for the bag.'],
  ['The typo survives another semester.', 'The hall monitor expects a plaque.', 'Somewhere, a podium remains unreturned.'],
  ['A student carrying an iced coffee finished ahead of you.', 'Parking Services has seen enough.', 'The far lot is still closer than that finish line.'],
  ['The curve bent. Not your way.', 'Your GPA has asked for some space.', 'Office hours are Tuesday. It is Wednesday.'],
  ['The couch lives on Palm Walk now. It has a better social life than you.', 'A freshman is already living on it.'],
  ['Canvas is still waiting on slide one.', 'The group chat has gone very quiet.', 'Somebody will bring this up in the peer review.'],
  ['The visitors are applying somewhere with fewer facts.', 'A parent is writing all of this down for the dean.'],
]
const fails = new WeakMap()
function quip(p, i) {
  const n = fails.get(p) ?? 0
  fails.set(p, n + 1)
  return failLines[i][n % failLines[i].length]
}
const route = ['mu', 'palm', 'dorm', 'hall', 'plaza']
const raceCountdown = 9
const partySetDuration = 30
const stops = ['hall', 'mu', 'taco', 'loft', 'dorm', 'palm', 'plaza']
const marker = (id, name, x, y) => ({ id, name, ...safePoint(x, y) })
const entrances = Object.fromEntries(stops.map((id) => {
  const s = sites[id]
  return [id, marker(id, s.name, s.x, s.y)]
}))
const oldMain = (id, name, x, y) => marker(id, name, sites.main.x + x, sites.main.y + y)
const banners = [
  oldMain('banner-east', 'East stand', 1.7, -1),
  oldMain('banner-center', 'Center stand', 0, -1.95),
  oldMain('banner-west', 'West stand', -1.7, -1),
]
const lure = oldMain('patrol-lure', 'Side path', -4, -2)
const bannerLines = ['THE 8 AM WAS A TYPO', 'ATTENDANCE IS A FEELING', 'PLEASE RETURN THE PODIUM']
const pickups = ['mu', 'taco']
const hazards = [
  ['A downstairs neighbor filed a noise complaint in MLA format.', 'Turn it down'],
  ['The DJ tripped over the only important cable.', 'Reconnect cable'],
  ['Someone put their entire lab group on the guest list.', 'Check tickets'],
]
const events = [
  ['Flash mob', 'palm', 'Press 2 to dance'],
  ['Free-pizza stampede', 'pizza', 'Press Space for a slice'],
  ['Tabling gauntlet', 'plaza', 'Press 1 to wave'],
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
const reaches = (p, mark, radius = 2.35) => !!mark && !p.zone && !(p.alt > .7) && dist(p, mark) < radius && openWalk(p, mark, 0)
const atDoor = (p, id, radius) => reaches(p, entrances[id], radius)
const failures = new WeakMap()

function set(p, objective, hint, { mark = null, done = 0, total = 1, status = '', milestone = '', action = '', answers = false, choices = null } = {}) {
  if (p.zone && mark) hint = 'Use E to head outside and follow the gold route.'
  Object.assign(p.task, { objective, hint, goal: mark?.id ?? null, mark, done, total, status, milestone, action, answers, choices })
}

function moveTo(p, { x, y }) {
  Object.assign(p, { x, y, vx: 0, vy: 0, input: { x: 0, y: 0, run: false }, following: null, seated: null })
}

const grid = (slot) => safePoint(sites.plaza.x + ((slot % 3) - 1) * 1.11, sites.plaza.y + Math.floor(slot / 3) * 1.24)
function enroll(g, p, r) {
  if (p.ride || p.vehicle) drop(g, p)
  if (p.zone) leaveRoom(g, p)
  p.seated = null
  const slot = r.members.length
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
    moveTo(p, grid(slot))
    p.stars = 0
    if (r.i === 4) {
      p.vehicle = 1
      p.speed = SPEED[1]
    }
  }
  // Every attempt starts at Palm Walk, including replays from the finish ring.
  if (r.i === 0) moveTo(p, SPAWN)
  if (r.i === 3) moveTo(p, safePoint(sites.main.x - 2 + slot, sites.main.y - 4))
  if (!slot && r.resumed && r.i === 1 && r.stage === 1) moveTo(p, safePoint(sites.loft.x + 6, sites.loft.y, true))
  if (!slot && r.resumed && r.i === 2) {
    moveTo(p, safePoint(sites.taco.x + 3, sites.taco.y, true))
    r.carrier = p.id
  }
  if (r.crew) enrollCrew(g, p, r, slot)
  else guidance[r.i](g, p, r)
}
export function start(g, p, i, checkpoint = null) {
  if (!Number.isInteger(i) || !missions[i] || p.task || p.ride || p.passenger)
    return g.tip(p, 'Leave your current mission or shared ride first.')
  const r = {
    id: String(++g.nextRun),
    i,
    members: [],
    left: TIMERS[i],
    elapsed: 0,
    got: checkpoint?.got?.slice() ?? [],
    stage: checkpoint?.got?.length === pickups.length ? 1 : 0,
    partyVibe: 65,
    progress: checkpoint?.banners ?? 0,
    distracted: 0,
    phase: 0,
    correct: checkpoint?.correct ?? 0,
    round: -1,
    seed: Math.floor(Math.random() * 1000),
    results: [],
    resumed: !!checkpoint,
  }
  if (i >= FIRST) openCrew(r)
  failures.delete(p)
  g.runs.set(r.id, r)
  enroll(g, p, r)
  // One announcement per player every half minute, however often they start and leave.
  if (i && allow(g, p, 'announce')) g.announce(p.name + ' started ' + missions[i][0] + '. Press J to join.', p)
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
  failures.delete(p)
  enroll(g, p, r)
}
const available = (r) => r.crew ? canJoin(r) :
  r.i > 0 &&
  r.members.length < 6 &&
  r.left > 5 &&
  !(r.i === 3 && r.progress >= banners.length) &&
  !(r.i === 4 && r.elapsed >= raceCountdown) &&
  !(r.i === 5 && r.correct >= 6) &&
  !(r.i === 1 && r.stage === 2)
// Use the same reach rule for the prompt, explicit relay and a departing
// carrier. A distant teammate can collect a replacement at the counter.
const canPass = (p, q) => q && q !== p && q.zone === p.zone && dist(p, q) < 3 && (p.zone || openWalk(p, q, 0))
// `walkedOut`: they chose to go or lost the line, so whoever is left is told why there is a gap.
export function leave(g, p, walkedOut = false) {
  const r = g.runs.get(p.task?.id)
  if (!r) return
  if (r.i === 4) drop(g, p)
  const mates = r.bots?.length
  if (r.crew) leaveCrew(g, r, p)
  r.members = r.members.filter((id) => id !== p.id)
  p.task = null
  if (r.carrier === p.id) r.carrier = r.members.find(id => canPass(p, g.players.get(id)))
  if (!r.members.length) g.runs.delete(r.id)
  else if (walkedOut) for (const id of r.members) g.tip(g.players.get(id), p.name + ' left.' + (r.bots?.length > mates ? ' A classmate is filling in.' : ''))
}
export function award(g, p, amount) {
  p.cash += amount
  p.score += amount
  g.winners.set(p.id, { name: p.name, score: p.score })
  g.record?.(p)
}
export function retry(g, p) {
  if (p.task) {
    const r = g.runs.get(p.task.id)
    if (r?.i !== 4 || r.elapsed < raceCountdown || p.task.step >= route.length) return
    const last = entrances[route[p.task.step - 1]]
    moveTo(p, last ? { x: last.x, y: last.y } : grid(r.members.indexOf(p.id)))
    p.task.resets = (p.task.resets ?? 0) + 1
    return g.tip(p, last ? 'Back at ' + last.name + '. The race clock is still running.' : 'Back on the starting grid. The race clock is still running.')
  }
  const previous = failures.get(p)
  if (previous) start(g, p, previous.i, previous.checkpoint)
}

function recovery(r) {
  if (r.i === 1 && r.got.length) return { got: r.got, text: r.got.length === 2 ? 'Supplies saved. Resume at Union Tempe.' : 'Supplies collected so far are saved.' }
  if (r.i === 2 && r.carrier) return { text: 'Tacos picked up. Retry the delivery from Nacho Professor.' }
  if (r.i === 3 && r.progress) return { banners: r.progress, text: 'Banners hung so far are saved.' }
  if (r.i === 5 && r.correct >= 2) return { correct: r.correct - r.correct % 2, text: 'Resume from the last exam phase you unlocked.' }
  return null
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
        : !r.resumed && r.left > TIMERS[r.i] * 0.35
          ? 'A+'
          : 'B'
    const reward = ok ? (race ? 125 - i * 12 : [45, 110, 80, 95, 125, 150][r.i]) : 0
    if (ok) {
      award(g, p, reward)
      p.gpa = clamp(p.gpa + (r.i === 5 ? 0.25 : 0.1), 0, 4)
      p.vibes = 100
    } else p.vibes = Math.max(0, p.vibes - 8)
    const story = p.task.story
    const advanced = ok && story !== undefined && story === p.chapter
    if (advanced) p.chapter++
    const aura = awardMissionAura(g, p, r.i, { ok, grade, story: advanced, ...(race && { place: i }) })
    const checkpoint = ok ? null : recovery(r)
    if (!ok) failures.set(p, { i: r.i, checkpoint })
    report(g, p, 'mission', { ok, i: r.i })
    g.send(p, {
      t: 'result', story, chapter: p.chapter, ok, aura,
      title: ok
        ? titles[r.i] + (race ? ' #' + (i + 1) : '')
        : r.i === 0
          ? 'Fashionably Late'
          : 'GPA Destroyer',
      grade,
      reward,
      note: ok ? undefined : r.failure || 'Time ran out.',
      quip: ok ? undefined : quip(p, r.i),
      retry: !ok,
      checkpoint: checkpoint?.text,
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
    const aura = awardMissionAura(g, p, r.i, { ok, grade })
    report(g, p, 'mission', { ok, i: r.i })
    leave(g, p)
    g.send(p, { t: 'result', chapter: p.chapter, title, ok, aura, grade, reward: ok ? reward : 0, note, quip: ok ? undefined : quip(p, r.i), again: r.i })
  }
}
const watched = (p, r) => r.guard && r.distracted <= r.elapsed && dist(p, r.guard) < 3.45 && openWalk(p, r.guard, 0)
const canLure = (p, r) => !p.zone && r.guard && dist(r.guard, p) < 6 && openWalk(p, r.guard, 0)

function rollCallGoal(g, p) {
  set(p, 'Get to roll call', 'Follow the gold route to the doors. Reach the ring before the clock runs out.', { mark: entrances.hall })
}

function partyGoal(g, p, r) {
  const done = r.stage === 2 ? 3 : r.got.length
  if (r.stage === 2) p.task.left = Math.max(0, partySetDuration - (r.elapsed - r.began))
  const base = { done, total: 4, milestone: ['', 'First order picked up', 'Both orders picked up', 'The DJ is live!'][done] }
  if (!r.stage) {
    const site = pickups.filter((id) => !r.got.includes(id)).sort((a, b) => dist(p, entrances[a]) - dist(p, entrances[b]))[0]
    const goods = site === 'mu' ? 'snacks' : 'tacos'
    set(p, 'Pick up ' + goods, 'Ride or walk into the ring and the order is yours.', { ...base, mark: entrances[site], status: r.got.length + '/2 orders' })
  } else if (r.stage === 1 || p.zone !== r.zone) {
    const together = r.members.filter((id) => atDoor(g.players.get(id), 'loft', 3)).length
    const waiting = r.stage === 1 && atDoor(p, 'loft', 3) && together < r.members.length
    const rejoin = r.stage === 2 && atDoor(p, 'loft', 3)
    const hint = rejoin ? 'Go back inside before the set ends.' : waiting ? 'You’re here. Wait in the ring for your crew.' : 'Reach the gold ring outside the North Tower.'
    set(p, r.stage === 2 ? 'Return to the party' : 'Meet at Union Tempe', hint, { ...base, mark: entrances.loft, action: rejoin ? 'Go back inside' : '', status: r.stage === 1 && r.members.length > 1 ? together + '/' + r.members.length + ' here' : '' })
  } else {
    set(p, 'Keep the dance floor alive', r.chaos?.[0] || 'Dance to keep Vibes at 45% or higher when the set ends.', { ...base, status: Math.floor(r.partyVibe) + '% Vibes', action: r.chaos?.[1] || 'Dance' })
  }
}

function deliveryGoal(g, p, r) {
  const carrier = g.players.get(r.carrier)
  if (!carrier) {
    set(p, 'Pick up the tacos', 'Go to the gold ring outside Nacho Professor. Pickup is automatic.', { mark: entrances.taco, total: 2 })
    return
  }
  const handoff = p === carrier && r.members.some((id) => canPass(p, g.players.get(id)))
  set(p, p === carrier ? 'Deliver the tacos' : 'Escort ' + carrier.name,
    p === carrier ? 'Bring the bag to the ring outside Tooker House B.' : 'Meet the taco carrier at Tooker House B.', {
      mark: entrances.dorm, done: 1, total: 2, milestone: 'Tacos picked up', action: handoff ? 'Hand off bag' : '',
    })
}

function prankGoal(g, p, r) {
  const mark = banners[r.progress]
  const near = reaches(p, mark, 2.2), seen = near && watched(p, r)
  const base = { done: r.progress, total: banners.length, status: r.progress + '/3 banners', milestone: r.progress ? '“' + bannerLines[r.progress - 1] + '” is up' : '' }
  if (seen) {
    // The title holds still: it would otherwise change every time the monitor turns round.
    set(p, 'Hang a correction banner', 'The hall monitor is looking. Wait, or dance from the side path.', { ...base, mark: lure })
    return
  }
  const lureAction = !near && canLure(p, r) && r.distracted <= r.elapsed
  const hint = near ? 'Hang “' + bannerLines[r.progress] + '” before the monitor comes back.'
    : lureAction ? 'Dance to pull the hall monitor away, then go to the gold ring.' : 'Go to the next stand outside Old Main.'
  set(p, 'Hang a correction banner', hint, { ...base, mark, action: near && !(p.task.busy > r.elapsed) ? 'Hang banner' : lureAction ? 'Distract monitor' : '' })
}

function raceGoal(g, p, r) {
  const { step } = p.task
  const base = { done: step, total: route.length, milestone: step ? sites[route[step - 1]].name + ' gate cleared' : '' }
  if (r.elapsed < raceCountdown) {
    set(p, 'Get ready to race', 'Steer with movement controls. Brake before sharp turns.', { ...base, status: 'Starts in ' + Math.ceil(raceCountdown - r.elapsed) + 's' })
  } else if (step < route.length) {
    set(p, 'Ride through gate ' + (step + 1), 'Cross the gold ring. If stuck, reset to the previous gate from Missions.', { ...base, mark: entrances[route[step]], status: step + '/' + route.length + ' gates' })
  } else set(p, 'Race finished', 'Wait for the rest of the crew to finish.', base)
}

function examGoal(g, p, r) {
  const m = p.task, phase = r.phase + 1
  const asking = r.round >= 0 && r.rest === undefined
  const answers = m.hp > 0 && asking && m.answered === undefined && r.correct < phase * 2
  const canRevive = m.hp > 0 && r.members.some((id) => id !== p.id && !g.players.get(id).task.hp && dist(p, g.players.get(id)) < 2.6)
  const q = answers ? question(r.seed, r.round) : null
  const hint = !m.hp ? 'A teammate can revive you with Space nearby.'
    : answers ? q.text : r.rest !== undefined ? 'Here come the red Fs. Keep moving and grab the coffee.' : asking ? 'Your answer is in. Waiting for your team.' : 'Get ready for the first question.'
  set(p, m.hp ? 'Pass the scooter’s exam' : 'Down in the exam', hint, {
    done: r.correct, total: 6, status: 'Phase ' + phase + '/3 · ' + m.hp + (m.hp === 1 ? ' heart' : ' hearts') + ' · ' + r.correct + '/6 correct' + (answers ? ' · ' + Math.ceil(r.newRound - r.elapsed) + ' s to answer' : ''),
    milestone: r.correct ? (r.correct % 2 ? 'Correct answer!' : 'Exam phase cleared') : '',
    action: canRevive ? 'Revive teammate' : '', answers, choices: q?.choices ?? null,
  })
}

const guidance = [rollCallGoal, partyGoal, deliveryGoal, prankGoal, raceGoal, examGoal]

function exam(g, r, team) {
  const phase = Math.min(2, Math.floor(r.correct / 2))
  // Long enough to read a sentence and three choices.
  const duration = [11, 9.5, 8][phase]
  // A question, then a short rain of Fs. Nobody has to dodge while they are still reading.
  const asked = r.round >= 0 && r.rest === undefined
  // Counted in answers, because the last phase has no next one to move on to.
  const passed = r.correct >= (r.phase + 1) * 2
  if (asked && (r.elapsed >= r.newRound || passed || team.every((p) => p.task.hp <= 0 || p.task.answered !== undefined))) {
    for (const p of team) {
      if (!passed && p.task.answered === undefined && p.task.hp > 0) p.task.hp--
      // None strikes the moment it appears, and one rain costs one heart at most.
      p.task.safe = Math.max(p.task.safe || 0, r.elapsed + 1.5)
    }
    r.rest = r.elapsed + 4
  }
  if (r.round < 0 || r.elapsed >= r.rest) {
    const cleared = phase > r.phase
    r.phase = phase
    r.round++
    delete r.rest
    r.newRound = r.elapsed + duration
    for (const p of team) {
      delete p.task.answered
      if (cleared && p.task.hp > 0) {
        p.task.hp = Math.min(4, p.task.hp + 1)
        p.task.safe = r.elapsed + 2.75
      }
    }
  }
  const notes = []
  for (let i = 0; r.rest !== undefined && i < 4 + phase * 2; i++) {
    const a = r.elapsed * (0.83 + 0.16 * phase) + i * 1.95,
      rad = 1.24 + (i % 4) * 1.12
    notes.push({ x: sites.plaza.x + Math.sin(a) * rad, y: sites.plaza.y + Math.cos(a * 1.198) * rad, coffee: false })
  }
  if (r.rest !== undefined) notes.push({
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
  }
  if (r.correct >= 6) return finish(g, r, true)
  if (team.every((p) => p.task.hp <= 0)) {
    r.failure = 'The team ran out of hearts. Keep moving between questions and collect coffee to recover.'
    finish(g, r, false)
  }
}
export function missionAction(g, p, a) {
  const m = p.task,
    r = g.runs.get(m?.id)
  if (!r) return false
  const team = r.members.map((id) => g.players.get(id))
  if (r.i === 5 && a.t === 'answer') {
    if (m.hp <= 0 || m.answered !== undefined || r.round < 0 || r.rest !== undefined || r.correct >= (r.phase + 1) * 2) return true
    // The server holds the answers. Only the kind of answer this question asks for counts.
    const q = question(r.seed, r.round)
    if (q.choices ? !q.choices[a.value] || !Number.isInteger(a.value) : typeof a.value !== 'boolean') return true
    m.answered = true
    if (a.value === q.answer) {
      r.correct++
    } else {
      m.hp = Math.max(0, m.hp - 1)
      g.tip(p, 'Wrong answer. One heart lost.')
    }
    return true
  }
  if (a.t !== 'action') return false
  if (m.i === 1 && r.stage === 2 && p.zone !== r.zone && atDoor(p, 'loft', 3)) {
    enterMissionParty(g, r, p)
    return true
  }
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
    const q = team.find((q) => canPass(p, q))
    if (q) {
      r.carrier = q.id
      g.tip(q, 'You have the tacos!')
      g.tip(p, 'Relay complete.')
    } else g.tip(p, 'Stand close to a teammate for the handoff.')
    return true
  }
  if (m.i === 3 && r.guard) {
    const near = r.progress < banners.length && reaches(p, banners[r.progress], 2.2)
    if (near && !(m.busy > r.elapsed)) {
      m.busy = r.elapsed + 1.15
      if (watched(p, r)) {
        attention(g, p)
        g.tip(p, 'Spotted! Wait or distract him from the side path.')
      } else {
        r.progress++
        p.emote = 3
        p.poseEnd = g.time + 1
      }
    } else if (!near && r.progress < banners.length && canLure(p, r)) {
      r.distracted = r.elapsed + 7
      p.emote = 2
      p.poseEnd = g.time + 3
      g.tip(p, 'He’s watching the dance. Seven seconds to hang banners.')
    } else if (!near) g.tip(p, 'Walk into the gold ring to hang the next banner.')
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
function enterMissionParty(g, r, p) {
  drop(g, p)
  const task = p.task
  p.task = null
  joinParty(g, p, r.zone.slice(6))
  p.task = task
}

function party(g, r, team, dt) {
  if (!r.stage) {
    for (const p of team)
      for (const site of pickups) if (!r.got.includes(site) && atDoor(p, site)) r.got.push(site)
    if (r.got.length === pickups.length) r.stage = 1
  }
  if (r.stage === 1) {
    const there = (p) => atDoor(p, 'loft', 3)
    if (!team.every(there)) {
      // A crew member who never shows up can't hold the host at the door for good.
      if (!there(team[0])) return void delete r.waiting
      r.waiting ??= r.elapsed
      if (r.elapsed - r.waiting < STRAGGLE) return
    }
    r.stage = 2
    r.began = r.elapsed
    r.nextChaos = 5
    r.zone = 'party:' + crypto.randomUUID()
    g.parties.set(r.zone.slice(6), { host: team[0].id, music: 1 })
    for (const p of team) enterMissionParty(g, r, p)
  }
  if (r.stage === 2) {
    if (!g.parties.has(r.zone.slice(6))) {
      r.failure = 'The host left and the venue closed. Get the crew back to Union Tempe.'
      return finish(g, r, false)
    }
    const age = r.elapsed - r.began
    if (age >= r.nextChaos) {
      r.chaos = hazards[Math.floor(r.nextChaos / 8) % hazards.length]
      r.nextChaos += 8
    }
    r.partyVibe = clamp(r.partyVibe - dt * (r.chaos ? 7 : 1.65), 0, 100)
    if (!r.partyVibe || age >= partySetDuration) {
      r.failure = 'The dance floor fell below 45% Vibes. Fix interruptions quickly and dance between them.'
      finish(g, r, r.partyVibe >= 45)
    }
  }
}
// Anyone can press J to join, so blocking someone also takes them off your mission.
const STRAGGLE = 30
function removeBlocked(g, r) {
  const host = g.players.get(r.members[0])
  for (const id of r.members.slice(1)) {
    const q = g.players.get(id)
    if (!host.blocks.has(id) && !q.blocks.has(host.id)) continue
    leave(g, q)
    g.tip(q, 'You left that crew.')
  }
}
export function tasks(g, dt) {
  for (const r of g.runs.values()) {
    removeBlocked(g, r)
    if (r.crew) {
      crewTick(g, r, dt)
      continue
    }
    const gridWait = r.i === 4 ? Math.max(0, raceCountdown - r.elapsed) : 0
    r.left -= Math.max(0, dt - gridWait)
    r.elapsed += dt
    const team = r.members.map((id) => g.players.get(id))
    team.forEach((p) => (p.task.left = r.left))
    if (r.left <= 0 && !(r.i === 1 && r.stage === 2)) {
      finish(g, r, false)
      continue
    }
    switch (r.i) {
      case 0:
        if (atDoor(team[0], 'hall', 2)) finish(g, r, true)
        break
      case 1:
        party(g, r, team, dt)
        break
      case 2: {
        if (!r.carrier) r.carrier = team.find((p) => atDoor(p, 'taco'))?.id
        const carrier = g.players.get(r.carrier)
        if (carrier && atDoor(carrier, 'dorm')) finish(g, r, true)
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
        if (r.progress >= banners.length) finish(g, r, true)
        break
      }
      case 4: {
        for (const p of team) {
          const m = p.task
          if (r.elapsed >= raceCountdown && m.step < route.length && atDoor(p, route[m.step], 2.6)) {
            m.step++
            m.points = m.step * 100 + Math.ceil(r.left) - (m.resets ?? 0) * 3
          }
        }
        if (team.every((p) => p.task.step === route.length)) finish(g, r, true)
        break
      }
      case 5:
        exam(g, r, team)
    }
    if (g.runs.has(r.id)) for (const p of team) guidance[r.i](g, p, r)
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
  g.aura(p, 'campus event', { unique: 'event:' + e.site, text: e.name })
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
