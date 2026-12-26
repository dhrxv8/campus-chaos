// The client draws these sweeps and sends only tap times. The server reads the same dial.
export const acts = [
  { name: 'Cactus', line: 'The cactus signed up for tap.', cool: 16 },
  { name: 'Textbook', line: 'Just a little light reading.', cool: 18 },
  { name: 'Prof. Hoot', line: 'Who has the homework?', cool: 20 },
  { name: 'Parade', line: 'Make way for the duck dean.', cool: 15 },
  { name: 'Blower', line: 'Fall semester, delivered.', cool: 16 },
  { name: 'Donut', line: 'A hoop with sprinkles!', cool: 17 },
  { name: 'UFO', line: 'They came for the last slice.', cool: 19 },
  { name: 'Alarm', line: 'Your 8 a.m. is here.', cool: 18 },
]
export const SHOW = 2.4, GREEN = 0.19
// The balance of the game. `through` is the extra for a basket during an act, `streak` for the
// next ones in a row, `steal` what the defender gets when that shot misses. SWAY is how far an act
// throws the needle (1 is half the dial). With less sway, opening the curtain only helps the shooter.
export const POINTS = { basket: 2, through: 1, streak: 2, steal: 1 }, SWAY = 0.35
export const span = (phase) => phase === 'aim' ? 1.15 : 0.95
export const winding = (p) => p.phase === 'aim' || p.phase === 'power'
export const active = (a, now) => now >= a.at && now < a.at + SHOW
export const performer = (seat, id) => seat < 0 ? 'w' + id : 's' + seat

export function meter(p, now) {
  const k = Math.max(0, now - p.since) / span(p.phase) % 4
  const base = 1 - Math.abs(k - 2)
  // Even a packed house can't throw the needle further than SWAY or move either end,
  // so every sweep still crosses the green. What you see is what counts.
  let pull = 0
  for (const a of p.shows) if (active(a, now)) {
    const t = now - a.at
    pull += Math.sin(t * Math.PI / SHOW) * Math.sin(t * 7 + a.i * 1.7)
  }
  return base + (1 - Math.abs(base)) * SWAY * Math.tanh(pull * 1.6)
}
