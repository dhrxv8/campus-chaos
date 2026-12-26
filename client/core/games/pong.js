// Placeholder rules. Proves the match core; replaced by the real game.
export default {
  id: 'pong', title: 'Cup pong', blurb: 'Zero beer. The cups hold energy drinks and dining hall soup of unknown origin.', how: 'Aim, hold for power, release. Clear their cups first.', seats: [2,4], tint: '#2a1d52',
  begin(m) { m.play = { score: m.seats.map(() => 0), left: m.seats.length * 2 }; m.clock(0, 6) },
  act(m, seat, a) { if (m.turn?.seat === seat && a.type === 'go') this.go(m, seat) },
  go(m, seat) {
    m.play.score[seat] += Math.floor(m.rand() * 5)
    m.play.left--
    m.emit('go', { seat })
    m.clock((seat + 1) % m.seats.length, 6)
  },
  timeout(m, seat) { this.go(m, seat) },
  bot(m, seat) { if (m.turn?.seat === seat && m.turn.until - m.now < 5) this.go(m, seat) },
  tick() {},
  result(m) {
    if (m.play.left > 0) return null
    const best = Math.max(...m.play.score)
    return { winners: m.play.score.flatMap((v, i) => (v === best ? [i] : [])), headline: 'Done', sub: '', places: m.play.score.map((v, seat) => ({ seat, label: v + ' points' })).sort((a, b) => m.play.score[b.seat] - m.play.score[a.seat]) }
  },
}
