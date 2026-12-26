// Eight-ball in the student lounge. Call the eight. All other pockets count.
import { clamp } from '../config.js'
import { rack, names, group, legal, target, left, free, spot, point, pockets, level } from './pool/table.js'
import { simulate, pace, DROP } from './pool/sim.js'
import { choose } from './pool/bot.js'

const TURN = 32
const scratches = ['The cue ball just dropped the class.', 'White ball thought it was a group project.', 'The cue ball found a study abroad program.']
const misses = ['Attendance taken. Contact absent.', 'That shot was mostly a suggestion.', 'The pockets have all left you on read.', 'Excellent work in the field of missing.']
const pick = (m, lines) => lines[Math.floor(m.rand() * lines.length)]
const round = (v) => +v.toFixed(4)

export function ruling(p, s, call) {
  const set = target(p), { first, sunk, rail, rails, hits } = s
  const scratch = sunk.includes(0), pots = sunk.filter(Boolean), eight = pots.includes(8)
  const weak = p.break && (!first || (!pots.length && rails < 4))
  const foul = scratch ? 'Scratch' : weak ? 'Short break' : !first ? 'Missed every ball'
    : !p.break && !legal(set, first) ? 'Wrong ball first' : !pots.length && !rail ? 'No rail after contact' : ''
  if (!p.break && eight) {
    const hole = hits.find((h) => h[1] === 'pot' && h[2] === 8)[3]
    const loss = set !== 8 ? 'Early 8' : foul || (hole !== call ? 'Wrong pocket' : '')
    return { winner: loss ? 1 - p.seat : p.seat, why: loss || 'Called 8', foul }
  }
  // The table stays open through the break and any fouls. On a mixed pot
  // the first ball down decides the groups.
  const take = !set && !p.break && !foul && pots.length ? group(pots[0]) : 0
  const keep = !foul && pots.some((i) => p.break || group(i) === (set || take))
  return { foul, keep, take, respot: eight, rerack: weak }
}

function turn(m, seat, hand = false, kitchen = false) {
  const p = m.play
  Object.assign(p, { phase: 'aim', seat, id: p.id + 1, hand, kitchen, shot: null, aim: null })
  m.memo.plan = null
  m.clock(seat, TURN)
}
function strike(m, a) {
  const p = m.play, s = simulate(p.balls, a), decision = ruling(p, s, a.pocket)
  const shot = { id: p.id, seat: p.seat, at: round(m.now + 0.16), paths: s.paths, hits: s.hits, time: s.time, ...a }
  if (decision.winner === p.seat) {
    const fall = s.hits.find((h) => h[1] === 'pot' && h[2] === 8)[0] / 1000
    shot.slow = [Math.max(0, fall - 0.33), fall + DROP, 0.23]
  }
  Object.assign(m.memo, { decision, end: s.end, lands: shot.at + s.time + pace(shot) + 0.22 })
  Object.assign(p, { phase: 'shot', shot, aim: null })
  m.clock(null)
}
function settle(m) {
  const p = m.play, { seat } = p, { decision: d, end } = m.memo
  p.balls = d.rerack ? rack(m.rand) : end
  if (d.respot) p.balls[8] = spot(p.balls, true)
  if (d.take) p.groups = seat === 0 ? [d.take, 3 - d.take] : [3 - d.take, d.take]
  p.score = p.groups.map((set) => set ? 7 - left(p.balls, set) : 0)
  if (d.foul) m.memo.fouls[seat]++
  if (d.winner !== undefined) {
    Object.assign(p, { phase: 'over', winner: d.winner, why: d.why })
    if (d.winner === seat) p.score[seat]++
    m.memo.done = m.now + 1.5
    m.emit('eight', { seat, at: m.now, won: d.winner === seat, why: d.why })
    return
  }
  const kitchen = p.break && !!d.foul
  if (d.foul && !d.rerack) p.balls[0] = spot(p.balls)
  const joke = d.foul === 'Scratch' ? pick(m, scratches) : !d.keep && (d.foul || p.shot.power > 0.65) ? pick(m, misses) : ''
  const text = d.rerack ? 'Short break · re-rack' : d.foul || (d.respot ? '8 spotted' : d.take ? names[d.take] : d.keep ? 'Shoot again' : 'Turn over')
  m.emit('ruling', { seat, at: m.now, text, joke, foul: !!d.foul })
  p.break = d.rerack
  turn(m, d.keep ? seat : 1 - seat, !!d.foul, kitchen)
}
function auto(m, level) {
  const p = m.play, a = choose(p, level, m.rand)
  if (a.from && p.hand) p.balls = p.balls.with(0, a.from)
  return { angle: a.angle, power: a.power, side: 0, follow: 0, pocket: a.pocket }
}

export default {
  id: 'pool', title: '8-ball pool', seats: [2, 2], tint: '#106756',
  blurb: 'A study break that counts toward your geometry grade. Probably.',
  how: 'Tap or drag to aim. Set power and shoot. The first clean pot after the break picks your group. Clear it, then call a pocket for the 8. Fouls give ball in hand.',
  options: [{ key: 'level', label: 'Bot', values: level }],
  begin(m) {
    m.memo = { fouls: [0, 0] }
    m.play = { id: (m.rounds || 1) * 10000, score: [0, 0], groups: [0, 0], balls: rack(m.rand), break: true, winner: -1 }
    turn(m, m.seats[1].bot ? 0 : Math.floor(m.rand() * 2), true, true)
  },
  act(m, seat, a) {
    const p = m.play
    if (a.type === 'level' && m.seats[seat]?.id && m.seats[1 - seat]?.bot && Number.isInteger(a.i) && level[a.i]) {
      m.options.level = a.i
      return
    }
    if (p.phase !== 'aim' || p.seat !== seat || p.id !== a.id) return
    if (a.type === 'place') {
      if (!p.hand || !Number.isFinite(a.x) || !Number.isFinite(a.z)) return
      const q = point(a.x, a.z)
      if (free(p.balls, q, p.kitchen)) { p.balls = p.balls.with(0, q); p.aim = null }
      return
    }
    if (a.type !== 'aim' && a.type !== 'shoot') return
    const { angle, power, side = 0, follow = 0, pocket = -1 } = a
    if (![angle, power, side, follow].every(Number.isFinite) || !Number.isInteger(pocket) || pocket < -1 || pocket >= pockets.length) return
    const aim = { angle: round(angle % (2 * Math.PI)), power: clamp(round(power), 0.04, 1), side: clamp(round(side), -1, 1), follow: clamp(round(follow), -1, 1), pocket }
    if (a.type === 'aim') p.aim = aim
    else if (power > 0 && (target(p) !== 8 || pocket >= 0)) strike(m, aim)
  },
  timeout(m, seat) {
    if (m.play.phase !== 'aim' || m.play.seat !== seat) return
    m.emit('late', { seat, at: m.now })
    strike(m, auto(m, 0))
  },
  bot(m, seat) {
    const { play: p, memo } = m
    if (p.phase !== 'aim' || p.seat !== seat) return
    if (!memo.plan) {
      const aim = auto(m, m.options.level || 0)
      memo.plan = { aim, at: m.now + 1.5 + m.rand() * 0.85 }
      p.aim = aim
    }
    if (m.now >= memo.plan.at) strike(m, memo.plan.aim)
  },
  tick(m) {
    if (m.play.phase === 'shot' && m.now >= m.memo.lands) settle(m)
  },
  result(m) {
    const p = m.play
    if (p.phase !== 'over' || m.now < m.memo.done) return null
    const w = p.winner, name = m.seats[w].name
    const sub = p.why === 'Called 8' ? 'Called the pocket. Cleared the table. Still has a paper due.'
      : p.why === 'Early 8' ? 'The 8 graduated before the rest of its class.' : p.why === 'Wrong pocket' ? 'Right ball, wrong lecture hall.' : p.why + ' on the 8. That one hurts.'
    const places = [w, 1 - w].map((seat) => {
      const n = m.memo.fouls[seat]
      return { seat, label: [names[p.groups[seat]], p.score[seat] + ' down', n + (n === 1 ? ' foul' : ' fouls')].join(' · ') }
    })
    return { winners: [w], headline: name + ' wins the rack', sub, places }
  },
}
