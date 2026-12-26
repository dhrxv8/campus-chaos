// Mini golf rules. Turns, scores and shots live here; the ball itself is in golf/sim.js.
import { holes, quick, full, BALL } from './golf/holes.js'
import { simulate, lie } from './golf/sim.js'
const CAPPED = 7, TURN = 20, QUIET = 6, LEAD = 0.1, FLY = 3.6, CARD = 4.2
const mm = (v) => Math.round(v * 1000) / 1000
const place = (hole, x, z) => [mm(x), mm(lie(hole, x, z)), mm(z)]
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')
const names = ['Hole in one', 'Eagle', 'Birdie', 'Par', 'Bogey', 'Double bogey', 'Triple bogey']
export const verdict = (strokes, par, sunk = true) => (!sunk ? 'Picked up' : strokes === 1 ? names[0] : names[Math.min(6, Math.max(1, strokes - par + 3))])
const spread = (m) => (m.rand() + m.rand() + m.rand() - 1.5) / 0.75

export default {
  id: 'golf', title: 'Mini golf', blurb: 'Six holes of bad decisions. One of them starts on a roof.',
  how: 'Drag back to aim, let go to putt. Or arrows to aim, hold Space for power. Lowest score wins.',
  seats: [2, 4], tint: '#f58b51', options: [{ key: 'holes', label: 'Holes', values: ['Quick 3', 'Full 6'] }],

  begin(m) {
    const n = m.seats.length
    m.memo = { shot: 0, quiet: {}, skill: m.seats.map(() => 0.55 + m.rand() * 0.9), first: Math.floor(m.rand() * n) }
    m.play = { score: Array(n).fill(0), order: m.options.holes ? full : quick[(m.rounds - 1) % quick.length], card: [] }
    this.open(m, 0)
  },
  open(m, at) {
    const p = m.play, n = m.seats.length, id = p.order[at], hole = holes[id]
    Object.assign(p, {
      at, hole: id, phase: 'intro', until: mm(m.now + FLY), shot: null, aim: null, skip: [],
      balls: m.seats.map(() => place(hole, hole.tee.x, hole.tee.z)), strokes: Array(n).fill(0), done: Array(n).fill(false),
    })
    m.memo.plan = null
    // Whoever is ahead plays first. The first hole draws straws.
    const seats = m.seats.map((_, i) => i)
    m.memo.turns = at ? seats.sort((a, b) => p.score[a] - p.score[b] || a - b) : seats.map((i) => (i + m.memo.first) % n)
    m.memo.next = -1
    m.clock(null)
  },
  turn(m) {
    const p = m.play, { turns } = m.memo
    for (let k = 1; k <= turns.length; k++) {
      const i = (m.memo.next + k) % turns.length, seat = turns[i]
      if (p.done[seat]) continue
      m.memo.next = i
      m.memo.plan = null
      p.phase = 'aim'
      p.aim = null
      // Someone who let the last clock run out gets a short one until they move again.
      return m.clock(seat, m.memo.quiet[seat] ? QUIET : TURN)
    }
    p.card = [...p.card, p.strokes]
    p.phase = 'card'
    p.until = mm(m.now + CARD)
    m.clock(null)
  },

  act(m, seat, a) {
    const p = m.play
    if (a.type === 'skip' && p.phase === 'intro' && !p.skip.includes(seat)) p.skip = [...p.skip, seat]
    if (m.turn?.seat !== seat || p.phase !== 'aim' || !Number.isFinite(a.angle) || !Number.isFinite(a.power)) return
    if (a.type !== 'aim' && a.type !== 'putt') return
    if (m.memo.quiet[seat]) { m.memo.quiet[seat] = false; m.clock(seat, TURN) }
    const angle = a.angle % (Math.PI * 2), power = Math.min(1, Math.max(0, a.power))
    if (a.type === 'aim') p.aim = { seat, a: mm(angle), p: mm(power) }
    // Trust the player's own release moment within reason, so obstacles are where they saw them.
    else this.putt(m, seat, angle, power, Number.isFinite(a.at) ? Math.min(m.now, Math.max(m.now - 0.3, a.at)) : m.now)
  },
  putt(m, seat, angle, power, at = m.now) {
    const p = m.play, hole = holes[p.hole], [x, , z] = p.balls[seat], start = mm(at + LEAD)
    const s = simulate(hole, { x, z }, angle, power, start)
    m.memo.last = { seat, end: s.end, sunk: s.sunk, out: s.out }
    const cost = s.out ? 2 : 1, total = p.strokes[seat] + cost
    m.memo.cost = cost
    const flair = s.sunk ? (total === 1 ? 3.6 : 2.3) : s.out || total >= CAPPED ? 2.1 : 0.55
    p.shot = {
      id: m.rounds * 1000 + ++m.memo.shot, seat, start, a: mm(angle), p: mm(power), path: s.path, hits: s.hits,
      len: mm(s.time), sunk: s.sunk, out: s.out, n: p.strokes[seat] + 1, capped: !s.sunk && total >= CAPPED,
    }
    p.phase = 'shot'
    p.aim = null
    p.until = mm(start + s.time + flair)
    m.memo.scored = false
    m.clock(null)
  },
  // Scores wait for the ball to stop, so the numbers never spoil the shot.
  settle(m) {
    const p = m.play, hole = holes[p.hole], { seat, end, sunk, out } = m.memo.last, had = p.strokes[seat]
    m.memo.scored = true
    const strokes = Math.min(CAPPED, had + m.memo.cost), done = sunk || strokes >= CAPPED
    p.strokes = p.strokes.with(seat, strokes)
    p.score = p.score.with(seat, p.score[seat] + strokes - had)
    if (done) p.done = p.done.with(seat, true)
    if (!out && !sunk) p.balls = p.balls.with(seat, place(hole, end.x, end.z))
    if (done) m.emit('holed', { seat, strokes, sunk, par: hole.par })
    else if (out) m.emit('lost', { seat })
  },
  tick(m) {
    const p = m.play
    if (p.phase === 'shot') {
      if (!m.memo.scored && m.now >= p.shot.start + p.shot.len) this.settle(m)
      if (m.now >= p.until) this.turn(m)
    } else if (p.phase === 'intro') {
      const waiting = m.seats.some((s, i) => s.id && !s.away && !p.skip.includes(i))
      if (m.now >= p.until || !waiting) this.turn(m)
    } else if (p.phase === 'card' && m.now >= p.until) {
      if (p.at + 1 < p.order.length) this.open(m, p.at + 1)
      else p.phase = 'end'
    }
  },

  // One trial shot a tick until the planned moment, then the best of them with a human wobble.
  bot(m, seat) {
    const p = m.play
    if (p.phase !== 'aim' || m.turn?.seat !== seat) return
    let plan = m.memo.plan
    if (plan?.seat !== seat) plan = m.memo.plan = { seat, best: null, tries: 0, at: m.now + 2 + m.rand() * 0.9, wild: m.rand() < 0.07 }
    if (plan.at - m.now > 0.4) this.trial(m, seat, plan)
    if (plan.tries % 8 === 0 && plan.best && plan.at - m.now > 0.3) p.aim = { seat, a: mm(plan.best.a), p: mm(plan.best.p * Math.min(1, plan.tries / 32)) }
    if (m.now < plan.at) return
    const b = plan.best || { a: 0, p: 0.4 }, k = m.memo.skill[seat] * (p.strokes[seat] > 3 ? 0.6 : 1)
    if (plan.wild) this.putt(m, seat, b.a + spread(m) * 0.5, Math.min(1, b.p * 1.5 + 0.15))
    else this.putt(m, seat, b.a + spread(m) * 0.022 * k, b.p * (1 + spread(m) * 0.035 * k))
  },
  trial(m, seat, plan) {
    const p = m.play, hole = holes[p.hole], [x, , z] = p.balls[seat], b = plan.best
    let a, power
    if (b && plan.tries > 18 && plan.tries % 3) { a = b.a + spread(m) * 0.07; power = b.p * (1 + spread(m) * 0.12) }
    else {
      // Look at a random point further along the intended line, sometimes off a wall.
      const left = hole.left(x, z), ahead = hole.route.filter((q) => q[2] < left - 0.2), q = ahead[Math.floor(m.rand() ** 2 * ahead.length)] || hole.route.at(-1)
      a = Math.atan2(q[0] - x, -(q[1] - z)) + spread(m) * (m.rand() < 0.25 ? 0.9 : 0.16)
      power = Math.min(1, ((Math.hypot(q[0] - x, q[1] - z) + 1) / 22) ** 0.5 * (0.7 + m.rand() * 0.8))
    }
    power = Math.min(1, Math.max(0.03, power))
    const s = simulate(hole, { x, z }, a, power, mm((plan.at || m.now) + LEAD), { record: false })
    const value = s.sunk ? -20 : hole.left(s.end.x, s.end.z) + (s.out ? 40 : 0)
    if (!b || value < b.value) plan.best = { a, p: power, value }
    plan.tries++
  },
  timeout(m, seat) {
    // Asleep at the tee, or in another tab: a quick, modest swing on their behalf.
    m.memo.quiet[seat] = true
    const plan = { tries: 0, best: null }
    for (let i = 0; i < 6; i++) this.trial(m, seat, plan)
    this.putt(m, seat, plan.best.a, plan.best.p)
  },

  result(m) {
    const p = m.play
    if (p.phase !== 'end') return null
    const order = m.seats.map((_, i) => i).sort((a, b) => p.score[a] - p.score[b])
    const best = p.score[order[0]], winners = order.filter((i) => p.score[i] === best), last = order.at(-1), name = (i) => m.seats[i].name
    const pars = p.order.map((h) => holes[h].par), par = pars.reduce((a, b) => a + b, 0)
    const label = (i) => { const d = p.score[i] - par; return `${p.score[i]} (${d > 0 ? '+' + d : d || 'even'})` }
    // The hole that did the most damage to whoever came last tells the story.
    const over = p.order.map((h, k) => p.card[k][last] - pars[k]), k = over.indexOf(Math.max(...over)), hole = holes[p.order[k]]
    const ace = p.card.flatMap((row, h) => row.flatMap((v, i) => (v === 1 ? [[i, h]] : [])))[0]
    let headline
    if (winners.length === m.seats.length) headline = 'A tie. Nobody grew as a person.'
    else if (winners.length > 1) headline = winners.map(name).join(' and ') + ' share the green jacket'
    else if (best < par) headline = name(winners[0]) + ' clears. Certified putt demon.'
    else if (p.score[order[1]] - best === 1) headline = name(winners[0]) + ' wins by one. Insufferable already.'
    else headline = name(winners[0]) + (best - par > 5 ? ' wins, somehow' : ' wins. Touch grass achieved.')
    let sub = p.score[last] === best ? 'Settle it with a rematch.' : `${name(last)} ${hole.ruin} (${plural(p.card[k][last], 'stroke')}).`
    if (ace) sub = `${name(ace[0])} aced “${holes[p.order[ace[1]]].name}”. ` + sub
    return { winners, headline, sub, places: order.map((i) => ({ seat: i, label: label(i) })) }
  },
}
export { BALL }
