import { dist } from './config.js'
import { sites } from './world.js'
import { classmate, cue, moment, note, say, seats, stroll, team } from './crew.js'
import { settle } from './missions.js'
// Group Project. Five stations, twenty slides, four minutes, one person doing nothing.
// The freeloader's role lives only in r.secret and in that player's own task. It is
// never part of the public actor, the props or the panel anyone else receives.
const WORK = 5.5, NEED = 4, VOTE = 40, SCROLLS = 3
const stations = [
  ['Research', -5.2, -0.9, ['What Is A Source?', 'Our Hypothesis (A Vibe)', 'Wikipedia, But Shy', 'Prior Work We Skimmed']],
  ['Slides', -2.6, 1.1, ['Synergy, With Fonts', 'This Slide Has Four Arrows', 'Agenda For The Agenda', 'Thank You (Early)']],
  ['Graph', 0, -0.9, ['A Line That Goes Up', 'Pie Chart Of A Pie', 'Axis Pending', 'Correlation, Probably']],
  ['Citations', 2.6, 1.1, ['Personal Communication, 2 AM', 'Ibid. Ibid. Ibid.', 'A Tweet, Peer Reviewed', 'My Roommate, PhD (Pending)']],
  ['Speaker notes', 5.2, -0.9, ['Say This Louder', 'Pause For Applause', 'If Asked, Cough', 'Blame The Projector']],
]
const total = stations.length * NEED
const checks = [65, 140]
const excuses = ['My Wi-Fi was in another time zone.', 'I did the emotional labor.', 'I was the ideas person.', 'I thought we were due Thursday.', 'I made the group chat. That counts.', 'I named the file.']
const alibis = ['I did three slides. THREE.', 'Check the version history!', 'I have never slept.', 'It was not me. I have carpal tunnel now.', 'Ask the printer. The printer knows.', 'I cited everyone here.']
const room = (r) => 'study:' + r.id
const at = (x, y) => ({ x: sites.hayden.x + x, y: sites.hayden.y + y })
const deck = (r) => r.stations.reduce((n, s) => n + s.done, 0)
const seatOf = (r, q) => r.seat.get(q.id)
const sit = (r, q) => r.seat.set(q.id, { busy: 0, station: null, vote: null, scrolls: 0, idle: 0, think: 2 + r.seat.size * 0.7 })
const nearest = (r, q) => r.stations.find((s) => dist(s, q) < 1.15)
// Why this desk would refuse Space, so the card never asks for something the desk turns down.
const closed = (s, q) => s.busy && s.busy !== q.id ? 'Someone is typing here.' : s.done >= NEED ? s.name + ' is finished.' : s.last === q.id ? 'Fresh eyes rule here.' : ''
function advice(r, p, seat, secret) {
  if (seat.busy) return seat.station ? 'Typing… stay put, ' + Math.max(1, Math.ceil(seat.busy - r.elapsed)) + ' s' : 'Scrolling… act natural'
  const s = nearest(r, p), why = s && closed(s, p)
  const what = why ? why + ' Try another station.'
    : s ? s.name + ' ' + s.done + '/' + NEED + ' · Press Space, then stay put.'
    : r.warned ? 'Get to a station and press Space.'
    : secret ? 'Press Space away from a desk to scroll, or at a desk to fake work.'
    : 'Walk to a station with slides left and press Space.'
  // The warning also sits in the crew log, which nobody reads while walking.
  return r.warned ? 'Professor incoming! ' + what : what
}
function finishWork(g, r, q, seat) {
  const s = seat.station
  seat.busy = 0
  seat.station = null
  if (!s) {
    seat.scrolls++
    if (!q.npc) g.tip(q, seat.scrolls >= SCROLLS ? 'You have seen every video. Now do not get caught.' : 'Scrolled ' + seat.scrolls + '/' + SCROLLS + '. Very productive.')
    return
  }
  s.busy = null
  s.last = q.id
  if (q.id === r.secret || s.done >= NEED) return
  const title = s.titles[s.done++]
  r.slides.push(title)
  note(r, 'New slide: “' + title + '”')
  cue(g, r, 'slide')
}
function startWork(g, r, q, seat) {
  const tell = (text) => !q.npc && g.tip(q, text), s = nearest(r, q)
  if (seat.busy) return
  if (!s) {
    if (q.id !== r.secret) return tell('Stand at a station, then press Space to work.')
    Object.assign(seat, { busy: r.elapsed + 5, station: null, x: q.x, y: q.y })
    return
  }
  if (s.busy) return tell('Someone is already typing here.')
  if (s.done >= NEED) return tell(s.name + ' is finished. Do not touch it.')
  if (s.last === q.id) return tell('Fresh eyes rule: let someone else do the next one here.')
  s.busy = q.id
  Object.assign(seat, { busy: r.elapsed + WORK, station: s, x: q.x, y: q.y })
}
function bots(g, r, dt) {
  for (const b of r.bots) {
    const seat = seatOf(r, b)
    if (seat.busy) { b.vx = b.vy = 0; continue }
    if (r.stage !== 'work') { stroll(b, at(...circle(r, b)), dt, false, 0.2); continue }
    if (seat.think > r.elapsed) { b.vx = b.vy = 0; continue }
    if (!seat.want || seat.want.busy || seat.want.done >= NEED || seat.want.last === b.id) {
      const free = r.stations.filter((s) => !s.busy && s.done < NEED && s.last !== b.id && ![...r.seat.values()].some((o) => o !== seat && o.want === s))
      seat.want = free[Math.floor(Math.random() * free.length)]
      if (!seat.want) { seat.think = r.elapsed + 1; b.vx = b.vy = 0; continue }
    }
    if (stroll(b, { x: seat.want.x, y: seat.want.y + 0.55 }, dt, true, 0.2)) {
      startWork(g, r, b, seat)
      seat.want = null
      seat.think = r.elapsed + WORK + 1 + Math.random() * 4
    }
  }
}
const circle = (r, q) => {
  const all = [...r.seat.keys()], a = (all.indexOf(q.id) / all.length) * Math.PI * 2
  return [Math.sin(a) * 1.7, 0.3 + Math.cos(a) * 1.1]
}
function openVote(g, r) {
  r.stage = 'vote'
  r.finished = deck(r) >= total
  r.until = r.elapsed + VOTE
  for (const seat of r.seat.values()) Object.assign(seat, { busy: 0, station: null, think: r.elapsed + 5 + Math.random() * 12 })
  r.stations.forEach((s) => (s.busy = null))
  note(r, r.finished ? 'Deck submitted with ' + Math.ceil(r.left) + 's to spare.' : 'Time. ' + deck(r) + '/' + total + ' slides. One of them says “TODO”.')
  cue(g, r, 'vote')
  for (const q of seats(g, r)) if (q.npc) say(g, q, alibis[(Number(q.id.at(-1)) + Number(r.id)) % alibis.length])
}
function reveal(g, r) {
  const tally = new Map()
  for (const { vote } of r.seat.values()) if (vote) tally.set(vote, (tally.get(vote) || 0) + 1)
  const order = [...tally].sort((a, b) => b[1] - a[1])
  r.accused = order.length && order[0][1] > (order[1]?.[1] || 0) ? order[0][0] : null
  r.caught = r.accused === r.secret
  r.stage = 'reveal'
  r.until = r.elapsed + 9
  r.tally = tally
  const all = seats(g, r), guilty = all.find((q) => q.id === r.secret)
  Object.assign(guilty, { emote: 4, poseEnd: g.time + 6 })
  say(g, guilty, excuses[Number(r.id) % excuses.length])
  for (const p of team(g, r)) {
    if (p.id === r.secret && r.caught) moment(g, p, { key: 'freeloader', amount: -200, text: 'Voted the freeloader' })
    else if (p.id === r.accused) moment(g, p, { key: 'framed', amount: 80, text: 'Blamed for nothing. Tragic' })
  }
  cue(g, r, r.caught ? 'win' : 'fail')
}
export const project = {
  min: 4, max: 6, late: false,
  meet: 'Wait for friends, or press Space to start with classmates',
  spawn: (r, i) => ({ x: sites.plaza.x + ((i % 3) - 1) * 0.9, y: sites.plaza.y + Math.floor(i / 3) * 1.1 }),
  begin(g, r) {
    r.stage = 'work'
    r.slides = []
    r.check = 0
    r.stations = stations.map(([name, x, y, titles], i) => ({ id: i, name, titles, ...at(x, y), done: 0, busy: null, last: null }))
    r.props = r.stations.map((s) => ({ id: 'desk' + r.id + '-' + s.id, kind: 'desk', zone: room(r), x: s.x, y: s.y, angle: 0, name: s.name, n: s.id }))
    seats(g, r).forEach((q, i) => {
      Object.assign(q, { zone: room(r), ...at((i - (seats(g, r).length - 1) / 2) * 0.95, 0.15), vx: 0, vy: 0, seated: null })
      sit(r, q)
    })
    const all = seats(g, r)
    r.secret = all[Math.floor(Math.random() * all.length)].id
    for (const p of team(g, r)) p.task.role = p.id === r.secret ? 'freeloader' : 'worker'
    note(r, 'Due in four minutes. Nobody has started.')
  },
  exit(g, r, p) {
    if (r.members.length < 2) return
    // A classmate takes the same chair, including the secret if they had it.
    const b = classmate(r, ...Object.values(at(0, 1.5)), room(r)), seat = seatOf(r, p)
    if (seat.station) seat.station.busy = null
    r.seat.delete(p.id)
    sit(r, b)
    seatOf(r, b).think = r.elapsed + 3
    if (r.secret === p.id) r.secret = b.id
    if (r.accused === p.id) r.accused = b.id
    for (const s of r.seat.values()) if (s.vote === p.id) s.vote = b.id
    if (r.tally?.has(p.id)) r.tally.set(b.id, r.tally.get(p.id))
    note(r, p.name + ' dropped the class. ' + b.name + ' was added off the waitlist.')
  },
  tick(g, r, dt) {
    const all = seats(g, r)
    // The panel shows the clock, so it stays at zero while people argue.
    if (r.stage !== 'work') for (const p of team(g, r)) p.task.left = Math.max(0, r.until - r.elapsed)
    bots(g, r, dt)
    r.props.forEach((o, i) => {
      const s = r.stations[i]
      o.hands = s.busy ? [s.busy] : []
      o.name = s.name + ' ' + s.done + '/' + NEED
    })
    if (r.stage === 'work') {
      for (const q of all) {
        const seat = seatOf(r, q)
        if (!seat.busy) continue
        if (Math.hypot(q.x - seat.x, q.y - seat.y) > 0.5) {
          if (seat.station) seat.station.busy = null
          seat.busy = 0
          seat.station = null
        } else if (r.elapsed >= seat.busy) finishWork(g, r, q, seat)
      }
      const due = checks[r.check]
      if (due && r.elapsed > due - 8 && !r.warned) {
        r.warned = true
        note(r, 'The professor is coming. Everyone look busy!')
        cue(g, r, 'bell')
      }
      if (due && r.elapsed > due) {
        r.check++
        r.warned = false
        const lazy = all.filter((q) => !seatOf(r, q).station)
        const s = lazy.length && r.stations.find((s) => s.done && s.done < NEED)
        if (s) {
          s.done--
          r.slides.pop()
        }
        note(r, !lazy.length ? 'The professor nodded. That is basically an A.'
          : lazy.map((q) => q.name).join(', ') + (lazy.length > 1 ? ' were' : ' was') + ' not working.' + (s ? ' One slide is now a picture of a duck.' : ''))
        cue(g, r, lazy.length ? 'thunk' : 'heave')
      }
      if (deck(r) >= total || r.left <= 0) openVote(g, r)
    } else if (r.stage === 'vote') {
      for (const b of r.bots) {
        const seat = seatOf(r, b)
        if (seat.vote || seat.think > r.elapsed) continue
        // Classmates have a hunch. It is often wrong.
        const ballot = all.filter((q) => q !== b).flatMap((q) => Array(q.id === r.secret ? 2 : 1).fill(q.id))
        seat.vote = ballot[Math.floor(Math.random() * ballot.length)]
      }
      if (r.elapsed > r.until || [...r.seat.values()].every((s) => s.vote)) reveal(g, r)
    } else if (r.elapsed > r.until) {
      const guilty = all.find((q) => q.id === r.secret).name
      settle(g, r, (p) => {
        const lazy = p.id === r.secret, bonus = Math.min(SCROLLS, seatOf(r, p).scrolls) * 20
        const deckNote = r.finished ? 'The deck was finished.' : 'The deck was not finished.'
        if (lazy) return r.caught
          ? { ok: false, grade: 'D', reward: 0, title: 'Removed From The Group Chat', note: 'They knew. ' + deckNote }
          : r.finished
            ? { ok: true, grade: 'A', reward: 130 + bonus, title: 'Professional Freeloader', note: 'Same grade, no work. Videos watched: ' + seatOf(r, p).scrolls + '.' }
            : { ok: false, grade: 'D', reward: 0, title: 'Freeloading Requires Others To Work', note: 'Nobody caught you, but there was no grade to steal. ' + deckNote }
        if (!r.finished) return { ok: r.caught, grade: 'C', reward: r.caught ? 55 : 0, title: r.caught ? 'At Least We Know Who' : 'Extension Requested', note: 'It was ' + guilty + '. ' + deckNote }
        return r.caught
          ? { ok: true, grade: 'A+', reward: 165, title: 'Peer Review', note: 'It was ' + guilty + '. Their name is now in the smallest font.' }
          : { ok: true, grade: 'B', reward: 85, title: 'Carried By You', note: 'It was ' + guilty + '. They got a better grade.' }
      })
      return
    }
    for (const p of team(g, r)) {
      const seat = seatOf(r, p)
      const secret = p.id === r.secret, done = r.stage === 'work' ? 0 : r.stage === 'vote' ? 1 : 2
      Object.assign(p.task, {
        goal: null, done, total: 3, milestone: done === 1 ? 'Time to vote' : 'Votes counted',
        objective: r.stage === 'vote' ? 'Vote for the freeloader' : r.stage === 'reveal' ? 'See the vote results' : secret ? 'Blend in with the group' : 'Finish the slide deck',
        status: r.stage === 'work' ? deck(r) + '/' + total + ' slides' : '',
        hint: r.stage === 'vote' ? 'Pick a name in the crew panel.' : r.stage === 'reveal' ? 'Check the crew panel for the reveal.' : advice(r, p, seat, secret),
      })
    }
  },
  action(g, r, p, a) {
    const seat = seatOf(r, p)
    if (!seat) return false
    if (r.stage === 'work' && a.t === 'action') { startWork(g, r, p, seat); return true }
    if (r.stage === 'vote' && a.t === 'crew' && a.id !== p.id && r.seat.has(a.id)) {
      seat.vote = a.id
      return true
    }
    return false
  },
  panel(g, r, p) {
    const lazy = p.id === r.secret, seat = seatOf(r, p), all = seats(g, r), named = (id) => all.find((q) => q.id === id)?.name
    const base = {
      title: 'Group Project',
      role: r.stage === 'reveal' ? undefined : lazy ? 'You are the freeloader' : 'You are doing the work',
      bad: lazy,
      log: [...r.log],
    }
    if (r.stage === 'work') return {
      ...base,
      line: lazy ? 'Fake it: your typing adds nothing. Scroll your phone away from desks (' + Math.min(SCROLLS, seat.scrolls) + '/' + SCROLLS + ') and do not get caught.'
        : 'Someone’s typing adds no slides. Watch who.',
      meters: [{ name: 'Deck', value: Math.round((deck(r) / total) * 100) }],
    }
    if (r.stage === 'vote') return {
      ...base,
      line: lazy ? 'Blame somebody. Sound hurt.' : 'Who did nothing?',
      roster: all.map((q) => ({ name: q.name, me: q === p, tag: seatOf(r, q).vote ? 'voted' : 'thinking' })),
      choices: all.filter((q) => q !== p).map((q, i) => ({ id: q.id, label: q.name, key: String(i + 1), on: seat.vote === q.id })),
    }
    return {
      ...base,
      title: r.caught ? 'Caught.' : 'They got away with it.',
      line: 'It was ' + named(r.secret) + '. ' + (r.accused ? 'You all blamed ' + named(r.accused) + '.' : 'The vote was a tie, like every group decision.'),
      roster: all.map((q) => ({ name: q.name, me: q === p, tag: (r.tally.get(q.id) || 0) + (r.tally.get(q.id) === 1 ? ' vote' : ' votes'), bad: q.id === r.secret })),
    }
  },
}
