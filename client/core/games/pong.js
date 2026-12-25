// Cup pong. Nobody drinks anything: sinking a cup sets off whatever the dining hall put in it.
import { clamp } from '../config.js'
import { botTalk } from '../slang.js'
import { WINDUP, team, side, spot, rack, launch, landing, velocity, solve, steady, sway } from './pong/table.js'
import { HIT, fly, at, pace, warp } from './pong/flight.js'
export const KIND = { energy: 0, soup: 1, chef: 2 }
const TURN = 12, SAVE = 9 // seconds to throw, normally and on a redemption ball
const CLOSING = 270, LAST = 400 // the kitchen closes: most cups wins, then sudden death, then it ends
const REACH = 0.44 // how long a bounced ball stays swattable before it meets the cups
const swats = ['Return to sender.', 'Not in my dining hall.', 'Access denied.', 'That one had a parking ticket.']
const uid = (t, i) => t * 10 + i
const standing = (m, t) => m.play.cups[t].filter((c) => c[3]).length
const list = (m) => m.play.cups.flatMap((r, t) => r.flatMap(([x, z, , up], i) => (up ? [{ id: uid(t, i), team: t, x, z }] : [])))
const mates = (m, t) => m.seats.flatMap((_, i) => (team(i) === t ? [i] : []))
const pick = (m, a) => a[Math.floor(m.rand() * a.length)]
const bell = (m) => Math.sqrt(-2 * Math.log(1 - m.rand() * 0.9999)) * Math.cos(Math.PI * 2 * m.rand())

function fill(m, n) {
  m.play.cups = [0, 1].map((t) => {
    const kinds = Array.from({ length: n }, (_, i) => (i < Math.max(1, Math.round(n * 0.32)) ? KIND.energy : KIND.soup))
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(m.rand() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]]
    }
    // One soup per rack is not soup. Only the server knows which until it goes in.
    const soups = kinds.flatMap((k, i) => (k === KIND.soup ? [i] : []))
    m.memo.chef[t] = n > 3 ? pick(m, soups) : -1
    return rack(t, n).map(([x, z], i) => [x, z, kinds[i], 1])
  })
  m.memo.racked = [n < 6, n < 6]
}
function aim(m, seat) {
  const p = m.play
  Object.assign(p, { stage: 'aim', seat, team: team(seat), id: p.id + 1, since: +m.now.toFixed(3), aim: [0, 0] })
  m.memo.plan = null
  m.clock(seat, p.redeem >= 0 ? SAVE : TURN)
}
function side1(m, t) {
  // A thin rack slides together once, so the last few cups are a target and not a lottery.
  const foe = 1 - t, left = standing(m, foe), when = m.play.size > 6 ? 4 : 3
  if (!m.memo.racked[foe] && left <= when && left > 1) {
    m.memo.racked[foe] = true
    const to = rack(foe, left)
    let i = 0
    m.play.cups[foe] = m.play.cups[foe].map((c) => (c[3] ? [...to[i++], c[2], 1] : c))
    m.emit('rerack', { team: foe })
  }
  const crew = mates(m, t), first = m.memo.opener[t]++ % crew.length
  m.memo.queue = [...crew.slice(first), ...crew.slice(0, first)]
  m.memo.sunk = new Set()
  m.play.balls = m.memo.queue.length
  aim(m, m.memo.queue[0])
}
function over(m, t, why) {
  Object.assign(m.play, { stage: 'over', winner: t, seat: -1, why })
  m.memo.done = m.now + 0.4
  m.clock(null)
}
function overtime(m, t) {
  m.play.ot = true
  m.play.redeem = -1
  m.play.size = 3
  fill(m, 3)
  m.emit('overtime', {})
  side1(m, t)
}
// Who throws next, once the last ball has stopped being interesting.
function next(m) {
  const p = m.play, me = p.seat, t = team(me), foe = 1 - t, { queue, sunk } = m.memo, hit = m.memo.landed
  if (!standing(m, foe)) {
    if (p.redeem === t) return m.emit('saved', { team: t }), overtime(m, foe)
    if (p.ot || p.redeem >= 0) return over(m, t, 'ot')
    p.redeem = foe
    m.emit('redeem', { team: foe })
    return side1(m, foe)
  }
  if (p.redeem === t) {
    // Last chance: keep the ball for as long as it keeps going in.
    if (hit) return aim(m, me)
    queue.shift()
    p.balls = queue.length
    return queue.length ? aim(m, queue[0]) : over(m, foe, 'clear')
  }
  if (m.memo.bonus) {
    m.memo.bonus = false
    return aim(m, me)
  }
  queue.shift()
  p.jitter = -1
  p.balls = queue.length
  if (queue.length) return aim(m, queue[0])
  const crew = mates(m, t)
  if (crew.length > 1 && sunk.size === crew.length) {
    m.emit('ballsback', { team: t })
    return side1(m, t)
  }
  // Late rounds end on even throws, so closing time never robs anyone of a turn.
  if (t !== m.memo.first && m.now - m.memo.began > (p.ot ? LAST : CLOSING)) {
    const gone = [0, 1].map((k) => p.cups[k].filter((c) => !c[3]).length)
    if (gone[0] !== gone[1]) return over(m, gone[1] > gone[0] ? 0 : 1, 'time')
    if (p.ot) return over(m, m.memo.last ?? foe, 'time')
    return overtime(m, foe)
  }
  side1(m, foe)
}
function slowmo(m, shot, flight, foe) {
  const rattle = flight.hits.filter((h) => h[1] === HIT.rim || h[1] === HIT.inside), sink = flight.hits.find((h) => h[1] === HIT.sink)
  const last = standing(m, foe) === 1 || m.play.redeem === 1 - foe
  if (rattle.length < 2 && !(last && (sink || rattle.length))) return
  const from = (rattle[0] || sink)[0] - (rattle.length > 1 ? 0.05 : 0.2), to = (sink || rattle.at(-1))[0] + 0.04
  shot.slow = [+from.toFixed(3), +Math.min(to, from + 0.42).toFixed(3), 0.3]
}
function release(m, seat, x, p) {
  const t = team(seat), from = spot(seat, m.seats.length), cups = list(m)
  const flight = fly([from.x, from.y, from.z], launch(from, t, x, p, cups), cups)
  const shot = { id: m.play.id, seat, at: +(m.now + WINDUP).toFixed(3), path: flight.path, hits: flight.hits, end: flight.end }
  // A ball that kissed the table first can be slapped away just before it reaches the cups.
  const [a, b] = flight.hits, theirs = a?.[1] === HIT.table && at(flight.path, a[0])[2] * side(t) < 0.35
  if (theirs) {
    const meets = b ? b[0] : flight.end
    if (meets - a[0] > 0.3) shot.swat = [+Math.max(a[0] + 0.08, meets - REACH).toFixed(3), +(meets - 0.03).toFixed(3)]
  }
  slowmo(m, shot, flight, 1 - t)
  Object.assign(m.play, { stage: 'fly', shot })
  Object.assign(m.memo, { flight, cup: flight.cup, bounced: a?.[1] === HIT.table, tried: new Set(), lands: shot.at + flight.end + pace(shot), next: 0, landed: false, swing: {} })
  m.clock(null)
  for (const i of mates(m, 1 - t)) {
    const s = m.memo.skill[i]
    if (shot.swat && m.rand() < 0.42 + s * 0.3) {
      const [lo, hi] = shot.swat
      m.memo.swing[i] = m.rand() < 0.38 + s * 0.24 ? lo + (hi - lo) * (0.35 + m.rand() * 0.6) : lo - 0.02 - m.rand() * 0.25
    }
  }
}
function swat(m, seat, when) {
  const { shot } = m.play, t = +when.toFixed(3)
  m.memo.tried.add(seat)
  if (!shot.swat || t < shot.swat[0] || t > shot.swat[1] || m.memo.swatted) return m.emit('whiff', { seat })
  const cut = shot.path.filter((s) => s[0] < t), q = at(shot.path, t), cups = list(m), s = side(team(seat))
  let off
  for (let i = 0; i < 12; i++) {
    const v = [(m.rand() < 0.5 ? -1 : 1) * (1.5 + m.rand() * 1.4), 1.3 + m.rand() * 1.2, -s * (0.9 + m.rand() * 1.4)]
    off = fly(q.slice(0, 3), v, cups, t)
    if (off.cup < 0) break
  }
  // Same shot, new ending. Clients replay the first part unchanged.
  const { slow, ...rest } = shot
  void slow
  m.play.shot = { ...rest, path: [...cut, ...off.path], hits: [...shot.hits.filter((h) => h[0] < t), ...off.hits], end: off.end, by: seat, cut: t }
  Object.assign(m.memo, { cup: off.cup, lands: shot.at + off.end, swatted: true })
  m.memo.stats[seat].swats++
  m.emit('swat', { seat, text: pick(m, swats) })
}
function drop(m, id, seat, how) {
  const t = Math.floor(id / 10), i = id % 10, c = m.play.cups[t][i]
  c[3] = 0
  if (i === m.memo.chef[t]) c[2] = KIND.chef
  m.play.score = m.play.score.map((v, s) => v + (s === seat))
  m.play.gone = [...m.play.gone.slice(-5), [m.play.shot.id, id, c[2], how]]
  return c[2]
}
const nearest = (m, id) => {
  const t = Math.floor(id / 10), [x, z] = m.play.cups[t][id % 10]
  return list(m).filter((c) => c.team === t).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]?.id
}
function land(m) {
  const { play: p, memo } = m, { seat } = p.shot, t = team(seat), foe = 1 - t, st = memo.stats[seat]
  memo.landed = memo.cup >= 0 && Math.floor(memo.cup / 10) === foe
  let hold = memo.swatted ? 1 : 0.75
  if (memo.landed) {
    const id = memo.cup, kind = drop(m, id, seat, 'sink'), took = [id]
    memo.last = t
    memo.sunk.add(seat)
    st.run++
    st.best = Math.max(st.best, st.run)
    hold = [1.7, 2, 3][kind]
    if (memo.bounced) {
      const extra = nearest(m, id)
      st.bounces++
      if (extra !== undefined) { drop(m, extra, seat, 'bounce'); took.push(extra) }
    }
    if (kind === KIND.chef) {
      st.chef++
      // The eruption launches a neighbour, but never steals the match by itself.
      const extra = standing(m, foe) > 1 ? nearest(m, id) : undefined
      if (extra !== undefined) { drop(m, extra, seat, 'chef'); took.push(extra) }
    }
    if (kind === KIND.energy && standing(m, foe) && p.redeem !== t) {
      memo.bonus = true
      p.jitter = seat
    }
    if (!standing(m, foe)) hold = Math.max(hold, 2.8)
    m.emit('sink', { seat, id, what: kind, took: took.length, bounce: memo.bounced, run: st.run })
  } else {
    if (memo.cup >= 0) m.emit('own', { seat })
    st.run = 0
    memo.bonus = false
    const rim = p.shot.hits.some((h) => h[1] === HIT.rim || h[1] === HIT.inside)
    m.emit('miss', { seat, rim, swat: !!memo.swatted })
    if (rim) hold += 0.5
  }
  chatter(m, seat, memo.landed)
  // Confidence comes and goes. This is what makes a bot look like it is having a night.
  memo.mood[seat] = clamp(memo.mood[seat] * 0.72 + (memo.landed ? 0.3 : -0.22) + (m.rand() - 0.5) * 0.3, -1, 1)
  memo.next = m.now + hold
}
function chatter(m, seat, good) {
  const s = m.seats[seat], foes = mates(m, 1 - team(seat)).filter((i) => m.seats[i].bot)
  if (m.now < m.memo.hush) return
  const who = s.bot && m.rand() < 0.5 ? seat : foes.length && m.rand() < 0.35 ? pick(m, foes) : -1
  if (who < 0) return
  const line = pick(m, botTalk[(who === seat) === good ? 'good' : 'bad'].filter((l) => l !== m.memo.said))
  m.memo.said = line
  m.memo.hush = m.now + 8
  m.emit('talk', { seat: who, text: line })
}
// Bots aim at a real cup, then miss like people do: a wobble in the hand, not a dice roll on the result.
function plan(m, seat) {
  const { memo, play: p } = m, t = team(seat), from = spot(seat, m.seats.length), cups = list(m).filter((c) => c.team !== t)
  const skill = memo.skill[seat], mood = memo.mood[seat], crowd = (c) => cups.filter((o) => Math.hypot(o.x - c.x, o.z - c.z) < 0.15).length
  const target = pick(m, [...cups].sort((a, b) => crowd(b) - crowd(a)).slice(0, 3)), bounce = cups.length > 2 && p.redeem < 0 && m.rand() < 0.1 + skill * 0.12
  const spread = (0.108 - skill * 0.042) * (1 - mood * 0.24) * (p.jitter === seat ? 1.2 : 1)
  const goal = solve(from, t, [target.x + bell(m) * spread, target.z + bell(m) * spread], bounce)
  const think = Math.min(1.5 + m.rand() * 1.9 + (1 - skill) * 0.7, (m.turn?.until ?? m.now + 4) - m.now - 0.5)
  memo.plan = { id: p.id, goal, from: m.now, at: m.now + Math.max(0.2, think), wander: [bell(m) * 0.5, m.rand() * 0.25], tick: 0 }
}
function settle(m, seat, x, p) {
  const t = team(seat), v = velocity(spot(seat, m.seats.length), t, x, p)
  return v.every(Number.isFinite) && landing(spot(seat, m.seats.length), v, p).every(Number.isFinite)
}
export default {
  id: 'pong', title: 'Cup pong', tint: '#2a1d52', seats: [2, 4], even: true,
  blurb: 'Zero beer. The cups hold energy drinks and dining hall soup of unknown origin.',
  how: 'Pull back, aim, let go. Clear their cups first. A soft throw that bounces once takes two cups, unless they swat it.',
  options: [{ key: 'cups', label: 'Cups', values: ['6', '10'] }],
  begin(m) {
    const n = m.seats.length, first = Math.floor(m.rand() * 2)
    m.play = { score: m.seats.map(() => 0), size: m.options.cups ? 10 : 6, cups: [], stage: 'aim', seat: -1, team: first, id: 0, since: m.now, aim: [0, 0], balls: 1, jitter: -1, shot: null, gone: [], redeem: -1, ot: false, winner: -1, why: '' }
    m.memo = {
      first, began: m.now, chef: [-1, -1], opener: [0, 0], hush: 0, last: null, bonus: false,
      skill: m.seats.map(() => 0.3 + m.rand() * 0.6), mood: m.seats.map(() => m.rand() * 0.6 - 0.3),
      stats: Array.from({ length: n }, () => ({ run: 0, best: 0, bounces: 0, swats: 0, chef: 0 })),
    }
    fill(m, m.play.size)
    side1(m, first)
    // Let everyone look around before the first clock starts.
    m.play.since = +(m.now + 1.2).toFixed(3)
  },
  act(m, seat, a) {
    const p = m.play, mine = p.stage === 'aim' && p.seat === seat
    if (a.type === 'swat') {
      if (p.stage !== 'fly' || team(seat) === team(p.shot.seat) || m.memo.tried.has(seat) || m.memo.next || !Number.isFinite(a.at)) return
      const when = warp(p.shot, clamp(a.at, m.now - 0.25, m.now) - p.shot.at)
      if (when > 0.1) swat(m, seat, when)
      return
    }
    if (!mine || !Number.isFinite(a.x) || !Number.isFinite(a.p)) return
    const x = clamp(a.x, -1, 1), power = clamp(a.p, 0, 1)
    if (a.type === 'aim') p.aim = [+x.toFixed(3), +power.toFixed(3)]
    else if (a.type === 'throw') {
      const seen = clamp(Number.isFinite(a.at) ? a.at : m.now, m.now - 0.4, m.now), s = steady(x, power, seen - p.since, p.id, p.jitter === seat)
      if (settle(m, seat, s.x, s.p)) release(m, seat, s.x, s.p)
    }
  },
  timeout(m, seat) {
    if (m.play.stage !== 'aim' || m.play.seat !== seat) return
    // Out of time: throw whatever they were lining up, or a nervous little lob.
    const [x, p] = m.play.aim
    m.emit('late', { seat })
    release(m, seat, p > 0.15 ? x : (m.rand() - 0.5) * 0.8, p > 0.15 ? p : 0.56 + m.rand() * 0.4)
  },
  bot(m, seat) {
    const { play: p, memo } = m
    if (p.stage === 'fly' && memo.swing?.[seat] !== undefined && !memo.tried.has(seat) && !memo.next) {
      if (warp(p.shot, m.now - p.shot.at) >= memo.swing[seat]) swat(m, seat, warp(p.shot, m.now - p.shot.at))
      return
    }
    if (p.stage !== 'aim' || p.seat !== seat || m.now < p.since) return
    if (memo.plan?.id !== p.id) plan(m, seat)
    const { goal, from, at: go, wander } = memo.plan, k = clamp((m.now - from) / (go - from), 0, 1), ease = 1 - (1 - k) ** 2
    const wave = sway(m.now - p.since, p.id, p.jitter === seat)
    if (k >= 1) return release(m, seat, clamp(goal.x + wave.x * 0.25, -1.2, 1.2), clamp(goal.p + wave.p * 0.25, 0, 1))
    if (memo.plan.tick++ % 5 === 0)
      p.aim = [+clamp(goal.x + wander[0] * (1 - ease) * Math.sin(k * 7), -1, 1).toFixed(3), +clamp(goal.p * ease + wander[1] * k * (1 - k) * 4, 0, 1).toFixed(3)]
  },
  tick(m) {
    const { play: p, memo } = m
    if (p.stage !== 'fly') return
    if (!memo.next) {
      if (m.now >= memo.lands) land(m)
    } else if (m.now >= memo.next) {
      memo.next = 0
      memo.swatted = false
      next(m)
    }
  },
  result(m) {
    const p = m.play
    if (p.stage !== 'over' || m.now < m.memo.done) return null
    const { stats } = m.memo, winners = mates(m, p.winner), losers = mates(m, 1 - p.winner), sum = (a) => a.reduce((n, i) => n + p.score[i], 0)
    const star = [...winners].sort((a, b) => p.score[b] - p.score[a])[0], s = stats[star], name = m.seats[star].name, foe = m.seats[losers[0]].name
    const left = standing(m, p.winner)
    const headline = p.ot ? 'Overtime. Nobody studied tonight' : p.why === 'time' ? 'Kitchen’s closed' : sum(losers) === 0 ? 'Served a shutout' : left >= p.size - 2 ? 'Absolutely cooked' : left === 1 ? 'Won by one cup' : 'Rack cleared'
    const sub = sum(losers) === 0 ? `${foe} hit everything except a cup. The table is filing a complaint.`
      : s.chef ? `${name} found the Chef’s special. The deck may never recover.`
      : s.swats > 1 ? `${name} swatted ${s.swats} balls like they owed rent.`
      : s.bounces > 1 ? `${name} bounced in ${s.bounces}. The table deserves an assist.`
      : s.best > 2 ? `${name} sank ${s.best} in a row and will mention it until graduation.`
      : left === 1 ? `One lukewarm soup stood between ${foe} and glory.`
      : `${name} sank ${p.score[star]}. ${foe} blames the wind.`
    const label = (i) => [`${p.score[i]} ${p.score[i] === 1 ? 'cup' : 'cups'}`, stats[i].bounces && `${stats[i].bounces} bounced`, stats[i].swats && `${stats[i].swats} swatted`].filter(Boolean).join(' · ')
    const order = (a) => [...a].sort((x, y) => p.score[y] - p.score[x])
    return { winners, headline, sub, places: [...order(winners), ...order(losers)].map((seat) => ({ seat, label: label(seat) })) }
  },
}
