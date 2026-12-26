// A pose-off on the beat. Clients judge their own timing, because only they know when the
// sound reached them. The server decides whether that claim is plausible, scores it, and
// runs every phase from absolute times.
import { chart, bpm, wide, grade, times, FINISH } from './mogoff/chart.js'
import { botTalk } from '../slang.js'

const INTRO = 4.6, READY = 2.4, TALLY = 4.4, FINALE = 11, BREATH = 1.15
const EARLY = 0.16, LATE = 0.36 // how far arrival may sit from the claimed moment
const lines = [
  // sigma: timing scatter. slip: wrong pose or no pose. flinch: cannot do nothing.
  { sigma: 0.05, slip: 0.15, flinch: 0.25 }, // metronome
  { sigma: 0.045, slip: 0.21, flinch: 0.6 }, // show-off, cannot stand still
  { sigma: 0.064, slip: 0.12, flinch: 0.12 }, // unbothered, and it shows
  { sigma: 0.056, slip: 0.17, flinch: 0.35, late: 0.02 }, // eight a.m. section
]
const stat = () => ({ perfect: 0, good: 0, miss: 0, flinch: 0, chill: 0, best: 0, total: 0, off: null })
const gauss = (r) => (r() + r() + r() + r() - 2) * 1.73
const other = (i) => 1 - i

function startRound(m) {
  const { play, memo } = m, spb = 60 / bpm[play.round], beats = chart(memo.seed, play.round)
  Object.assign(play, {
    phase: 'round', at: m.now, score: [0, 0], streak: [0, 0], push: 0.5, tally: null,
    chart: { round: play.round, t0: +(m.now + READY).toFixed(3), spb, beats },
  })
  memo.done = [beats.map(() => null), beats.map(() => null)]
  memo.plan = [[], []]
  memo.active = [false, false]
  memo.off = [null, null]
}
const when = (m, b) => m.play.chart.t0 + b.t * m.play.chart.spb

function mark(m, seat, i, pose, kind, off = 0) {
  const { play, memo } = m, s = memo.stats[seat], b = play.chart.beats[i]
  let points = 0
  if (kind === 'perfect' || kind === 'good') {
    play.streak[seat]++
    s.best = Math.max(s.best, play.streak[seat])
    s[kind]++
    memo.active[seat] = true
    points = b.k === 2 ? Math.round(500 * (1 - Math.abs(off) / FINISH)) + 100 : (kind === 'perfect' ? 100 : 60) * times(play.streak[seat])
    if (b.k === 2) memo.off[seat] = s.off = Math.abs(off)
  } else if (kind === 'chill') {
    // Standing still only counts for somebody who has been moving.
    if (memo.active[seat]) { points = 150; s.chill++ }
  } else {
    play.streak[seat] = 0
    s[kind]++
    if (kind === 'flinch') points = -Math.min(200, play.score[seat])
  }
  memo.done[seat][i] = { kind, at: m.now, held: 0 }
  add(m, seat, points)
  m.emit('hit', { seat, beat: i, pose, grade: kind, points, off: Math.round(off * 1000) })
}
function add(m, seat, points) {
  const { score } = m.play
  score[seat] += points
  m.memo.stats[seat].total += points
  m.play.push = +(0.5 + 0.5 * Math.tanh((score[0] - score[1]) / 1100)).toFixed(3)
}
function hold(m, seat, i, held) {
  const { play, memo } = m, b = play.chart.beats[i], d = memo.done[seat][i]
  if (!b.h || !d || d.held || (d.kind !== 'perfect' && d.kind !== 'good')) return
  const f = Math.min(1, held, (m.now - when(m, b) + 0.12) / (b.h * play.chart.spb))
  if (!(f > 0)) return
  d.held = f
  const points = Math.round(100 * f) * times(play.streak[seat])
  add(m, seat, points)
  m.emit('held', { seat, beat: i, full: f > 0.9, points })
}
function endRound(m) {
  const { play, memo } = m, [a, b] = memo.off, s = play.score
  // The closer finisher takes the big bonus.
  const closer = a === b ? -1 : b === null || (a !== null && a < b) ? 0 : 1
  if (closer >= 0) add(m, closer, 700)
  const winner = s[0] !== s[1] ? (s[0] > s[1] ? 0 : 1) : closer
  if (winner >= 0) play.wins[winner]++
  play.rounds.push([...s])
  play.tally = { winner, closer, off: memo.off.map((v) => (v === null ? null : Math.round(v * 1000))), score: [...s] }
  for (const [i, seat] of m.seats.entries())
    if (seat.bot && winner >= 0 && (play.round || m.rand() < 0.7)) {
      const set = botTalk[winner === i ? 'good' : 'bad']
      m.emit('say', { seat: i, text: set[(m.rand() * set.length) | 0] })
    }
  if (Math.max(...play.wins) >= 2 || play.round === 2) finale(m)
  else Object.assign(play, { phase: 'tally', at: m.now })
}
function finale(m) {
  const { play, memo } = m, [a, b] = memo.stats
  const gap = play.wins[0] - play.wins[1] || a.total - b.total || a.perfect - b.perfect
  // Nobody moved for three rounds. Then nobody keeps their aura.
  const winner = gap > 0 ? 0 : gap < 0 ? 1 : -1
  Object.assign(play, {
    phase: 'finale', at: m.now, push: winner < 0 ? 0.5 : winner ? 0 : 1,
    finale: { at: m.now, winner, fall: (m.rand() * 4) | 0, exit: (m.rand() * 3) | 0, pose: (m.rand() * 3) | 0 },
  })
}
const n = (v) => v.toLocaleString('en-US')
const count = (k) => (k === 1 ? 'once' : k === 2 ? 'twice' : k + ' times')
function story(m, w, l) {
  const [W, L] = [m.memo.stats[w], m.memo.stats[l]], name = m.seats[l].name, win = m.seats[w].name
  if (!L.perfect && !L.good) return `${name} did not hit one pose. Technically a statue.`
  if (L.flinch > 1) return `${name} flinched at the nonchalant beat ${count(L.flinch)}. It asked for nothing.`
  if (L.flinch) return `${name} flinched at the nonchalant beat. The job was to do nothing.`
  if (W.off !== null && L.off !== null && L.off - W.off > 0.03) return `${win} froze ${Math.round(W.off * 1000)} ms off the finisher. ${name} was ${Math.round(L.off * 1000)} ms off, and fashionably lost.`
  if (W.best > 14) return `${win} landed ${W.best} poses in a row. ${name} was there too.`
  if (L.miss > 9) return `${name} missed ${L.miss} poses and blames the floor.`
  if (W.total - L.total < 400 && W.total > L.total) return `Only ${n(W.total - L.total)} points in it. ${name}’s aura left anyway.`
  return `${W.perfect} perfect poses to ${L.perfect}. The aura did the maths.`
}

export default {
  id: 'mogoff', title: 'Frame Check', blurb: 'Two people. One pose-off. The loser’s aura leaves the building.',
  how: 'Hit the matching pose as it lands in the frame. When it says nonchalant, do nothing. Best of three.',
  seats: [2, 2], tint: '#14101f',
  begin(m) {
    m.memo = { seed: (m.rand() * 1e6) | 0, stats: [stat(), stat()], done: [[], []], plan: [[], []], active: [false, false], off: [null, null], mood: m.seats.map(() => (m.rand() * lines.length) | 0) }
    m.play = { phase: 'intro', at: m.now, round: 0, wins: [0, 0], rounds: [], score: [0, 0], streak: [0, 0], push: 0.5, chart: null, tally: null, finale: null }
  },
  act(m, seat, a) {
    const { play, memo } = m
    if (play.phase !== 'round' || (seat !== 0 && seat !== 1)) return
    const i = a.beat, b = Number.isInteger(i) ? play.chart.beats[i] : null
    if (!b) return
    if (a.type === 'hold') return Number.isFinite(a.held) ? hold(m, seat, i, a.held) : undefined
    if (a.type !== 'pose' || memo.done[seat][i]) return
    if (!Number.isInteger(a.pose) || a.pose < 0 || a.pose > 3 || !Number.isFinite(a.offset) || Math.abs(a.offset) > wide(b)) return
    // The claim must match when it got here, give or take the network.
    const lag = m.now - (when(m, b) + a.offset)
    if (lag < -EARLY || lag > LATE) return
    const right = b.k === 2 || a.pose === b.p
    mark(m, seat, i, a.pose, b.k === 1 ? 'flinch' : right ? grade(a.offset) : 'miss', a.offset)
  },
  bot(m, seat) {
    const { play, memo } = m
    if (play.phase !== 'round') return
    const me = lines[memo.mood[seat]]
    for (const [i, b] of play.chart.beats.entries()) {
      const at = when(m, b)
      if (at > m.now + 0.3) break
      const done = memo.done[seat][i]
      if (done) {
        const p = memo.plan[seat][i]
        if (b.h && p && !done.held && m.now >= at + b.h * play.chart.spb * p.keep) hold(m, seat, i, p.keep)
        continue
      }
      const w = wide(b)
      const p = (memo.plan[seat][i] ??= {
        off: Math.max(-w, Math.min(w, (me.late || 0) + gauss(m.rand) * me.sigma)),
        slip: m.rand() < (b.k === 1 ? 1 - me.flinch : b.k === 2 ? 0.04 : me.slip), wrong: m.rand() < 0.4,
        pose: (m.rand() * 4) | 0, keep: m.rand() < 0.75 ? 1 : 0.3 + m.rand() * 0.5,
      })
      if (m.now < at + p.off || m.now > at + w + 0.2) continue
      if (b.k === 1) { if (!p.slip) mark(m, seat, i, p.pose, 'flinch', p.off) }
      else if (!p.slip) mark(m, seat, i, b.k === 2 ? p.pose : b.p, grade(p.off), p.off)
      else if (p.wrong) mark(m, seat, i, (b.p + 1 + (p.pose % 3)) % 4, 'miss', p.off)
    }
  },
  tick(m) {
    const { play, memo } = m
    if (play.phase === 'intro' && m.now > play.at + INTRO) startRound(m)
    else if (play.phase === 'tally' && m.now > play.at + TALLY) { play.round++; startRound(m) }
    else if (play.phase === 'round') {
      const { beats } = play.chart
      for (const [i, b] of beats.entries()) {
        if (m.now < when(m, b) + wide(b) + LATE) break
        for (const seat of [0, 1]) if (!memo.done[seat][i]) mark(m, seat, i, -1, b.k === 1 ? 'chill' : 'miss')
      }
      // Let the finisher hang in the air before anybody hears the verdict.
      if (memo.done.every((d) => d.at(-1)) && m.now > when(m, beats.at(-1)) + BREATH) endRound(m)
    }
  },
  result(m) {
    const { play, memo } = m
    if (play.phase !== 'finale' || m.now < play.at + FINALE) return null
    const w = play.finale.winner, l = other(w)
    const label = (i) => `${play.wins[i]} ${play.wins[i] === 1 ? 'round' : 'rounds'} · ${n(memo.stats[i].total)} pts`
    if (w < 0) return { winners: [0, 1], headline: 'Mutual aura loss', sub: 'Nobody posed. Both auras left together.', places: [0, 1].map((seat) => ({ seat, label: label(seat) })) }
    return { winners: [w], headline: `${m.seats[w].name} holds the frame`, sub: story(m, w, l), places: [w, l].map((seat) => ({ seat, label: label(seat) })) }
  },
}
