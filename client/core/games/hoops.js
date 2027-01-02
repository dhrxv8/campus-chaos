// Distraction Curtain. Everyone sees the same two timing sweeps and the same flight.
import { flight, WINDUP, REPLAY } from './hoops/shot.js'
import { acts, active, meter, performer, span, winding, POINTS } from './hoops/timing.js'

const TURN = 14, SHOTS = 5, LATE = 0.7
const ms = (t) => Math.round(t * 1000) / 1000
const pick = (m, list) => list[Math.floor(m.rand() * list.length)]
const level = (m, i) => m.seats[i].bot ? m.options.level ?? 0 : 1

function turn(m) {
  const p = m.play, seat = p.number % 2
  p.number++
  Object.assign(p, {
    id: m.rounds + ':' + p.number, seat, round: Math.ceil(p.number / 2), overtime: p.number > SHOTS * 2,
    phase: 'aim', since: ms(m.now), aim: null, through: false, shows: [], shot: null, points: null, steal: 0,
  })
  for (const [by, times] of Object.entries(p.ready)) if (times.every((t) => t <= m.now)) delete p.ready[by]
  m.memo.tap = m.memo.trick = null
  m.clock(seat, TURN)
}

function distract(m, by, i) {
  const p = m.play
  if (!Number.isInteger(i) || !acts[i] || !winding(p) || p.shows.some((a) => a.by === by)) return
  const times = p.ready[by] ??= acts.map(() => 0)
  if (times[i] > m.now) return
  times[i] = ms(m.now + acts[i].cool)
  p.shows.push({ by, i, at: ms(m.now) })
}
function release(m, power) {
  const p = m.play, at = ms(m.now + WINDUP)
  p.shot = { at, power, ...flight(p.aim, power) }
  p.phase = 'flight'
  m.clock(null)
}
function tap(m, at) {
  const p = m.play, value = ms(meter(p, at))
  p.through ||= p.shows.some((a) => active(a, at))
  m.memo.tap = null
  if (p.phase === 'power') return release(m, value)
  Object.assign(p, { aim: value, phase: 'power', since: ms(m.now) })
}
function score(m) {
  const p = m.play, i = p.seat, { basket, through, streak, steal } = POINTS
  p.streak[i] = p.shot.made && p.through ? p.streak[i] + 1 : 0
  p.points = p.shot.made ? basket + [0, through, streak][Math.min(2, p.streak[i])] : 0
  p.steal = !p.shot.made && p.through ? steal : 0
  p.score[i] += p.points
  p.score[1 - i] += p.steal
  if (p.shot.made) p.makes[i]++
  m.emit('basket', { seat: i, points: p.points, steal: p.steal, streak: p.streak[i], at: ms(m.now) })
}

function botShow(m, seat, skill) {
  const p = m.play, by = performer(seat)
  if (p.shows.some((a) => a.by === by)) return
  // A rookie guesses. The hardest bot waits for the shooter to commit to a line.
  if (skill === 2 && p.phase === 'aim' && m.now - p.since < 3) return
  const at = m.memo.trick ??= m.now + [0.4 + m.rand() * 2.3, 0.5 + m.rand() * 0.55, 0.18 + m.rand() * 0.3][skill]
  if (m.now < at) return
  const ready = acts.map((_, i) => i).filter((i) => !(p.ready[by]?.[i] > m.now))
  if (ready.length) distract(m, by, pick(m, ready))
}
function botTap(m, skill) {
  const p = m.play, half = span(p.phase)
  if (m.memo.tap === null) {
    const delay = Math.max(0, Math.ceil(((m.now - p.since + 0.32) / half - 1) / 2))
    const error = (m.rand() + m.rand() - 1) * [0.83, 0.42, 0.24][skill]
    m.memo.tap = p.since + (1 + 2 * delay + error) * half
  }
  // The better two hold on for a moment when an act throws the needle off.
  const off = Math.abs(meter(p, m.now)) > [1, 0.4, 0.24][skill]
  if (m.now >= m.memo.tap + (off ? 0.4 : 0)) tap(m, m.now)
}

export default {
  id: 'hoops', title: 'Distraction Curtain', tint: '#bd3452', seats: [2, 2],
  blurb: 'Five free throws each. Your friends get a curtain and a very loud cactus.',
  how: 'Tap in green for aim, then power. Open the curtain to shake their shot: if it misses, the defender gets 1 point. A basket earns 2, plus 1 through a distraction or 2 on a streak. Ties go to sudden death.',
  options: [{ key: 'level', label: 'Bot', values: ['Easy', 'Medium', 'Hard'] }],
  begin(m) {
    m.memo = {}
    m.play = { score: [0, 0], streak: [0, 0], makes: [0, 0], number: 0, ready: {} }
    turn(m)
  },
  act(m, seat, a) {
    const p = m.play
    if ((seat !== 0 && seat !== 1) || !winding(p) || a.id !== p.id) return
    if (seat !== p.seat) {
      if (a.type === 'distract') distract(m, performer(seat), a.i)
      return
    }
    // Play bots starts immediately, bypassing the lobby's options.
    if (a.type === 'level' && m.seats[1 - seat].bot && Number.isInteger(a.i) && a.i >= 0 && a.i < 3) {
      m.options.level = a.i
      m.memo.trick = null
      return
    }
    if (a.type !== p.phase || !Number.isFinite(a.at)) return
    // Use the displayed frame within a bounded network window. Never accept a dial value.
    // Generous enough for campus wifi: a tap that does nothing feels broken.
    if (a.at < m.now - LATE || a.at > m.now + 0.08 || a.at < p.since) return
    tap(m, a.at)
  },
  watch(m, id, a) {
    if (a.type === 'distract' && a.id === m.play.id) distract(m, performer(-1, id), a.i)
  },
  bot(m, seat) {
    if (!winding(m.play)) return
    if (seat === m.play.seat) botTap(m, level(m, seat))
    else botShow(m, seat, level(m, seat))
  },
  timeout(m, seat) {
    const p = m.play
    if (seat !== p.seat || !winding(p)) return
    // Keep an aim they already locked when the tab went quiet.
    p.aim ??= ms((m.rand() - 0.5) * 0.95)
    release(m, ms((m.rand() - 0.5) * 0.95))
  },
  tick(m) {
    const p = m.play
    if (p.phase !== 'flight') return
    const s = p.shot, after = m.now - s.at - s.verdict
    if (after < 0) return
    if (p.points === null) score(m)
    if (after < (s.bad ? 0.55 + REPLAY : p.points > 2 ? 2.15 : 1.3)) return
    // Even in overtime the second shooter always gets a reply.
    if (p.round >= SHOTS && p.seat === 1 && p.score[0] !== p.score[1]) p.phase = 'end'
    else turn(m)
  },
  result(m) {
    const p = m.play
    if (p.phase !== 'end') return null
    const w = p.score[0] > p.score[1] ? 0 : 1
    const bonus = p.score[w] - POINTS.basket * p.makes[w]
    const label = (i) => p.score[i] + ' pts · ' + p.makes[i] + '/' + p.round + ' made'
    return {
      winners: [w], headline: m.seats[w].name + (p.overtime ? ' wins in sudden death' : ' takes the court'),
      sub: (bonus ? bonus + ' curtain bonus point' + (bonus === 1 ? '. ' : 's. ') : '') + 'The cactus wants a rematch.',
      places: [w, 1 - w].map((seat) => ({ seat, label: label(seat) })),
    }
  },
}
