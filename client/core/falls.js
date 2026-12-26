// Falling over, as plain state: when it started and which way. Each view turns the age into
// its own movement, so new bodies need no change here.
export const FALL = 2.6 // seconds from the shove until they are standing again
export const down = (q, time) => q.fellAt != null && time - q.fellAt < FALL
const cents = (v) => Math.round(v * 100) / 100 // survives the wire unchanged
export const heading = (a, b) => cents(Math.atan2(b.x - a.x, b.y - a.y))
export function topple(g, q, dir) {
  Object.assign(q, { fellAt: cents(g.time), fellDir: dir, actEnd: 0, emote: 0, vx: 0, vy: 0 })
}
export function reachOut(g, q, dir) {
  Object.assign(q, { shoveAt: cents(g.time), shoveDir: dir })
}
