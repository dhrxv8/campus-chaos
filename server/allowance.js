// How much one connection may send. A player sends about 20 messages a second. When this
// computer or the network stalls, those arrive in one lump, which must not count as an attack:
// extra movement is skipped, and only a flood that no stall explains ends the connection.
const RATE = 0.045, BURST = 90, DEBT = 600
export function allowance(start = Date.now()) {
  let credits = BURST, prev = start
  return (now = Date.now()) => {
    credits = Math.min(BURST, credits + Math.max(0, now - prev) * RATE) - 1
    prev = now
    return credits >= 0 ? 'ok' : credits > -DEBT ? 'late' : 'flood'
  }
}
