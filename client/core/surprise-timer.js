// One clock for every surprise in the game, whoever springs it: characters, the lost tour, the
// phone, the library and the cafe. Nobody gets two within ten minutes, and nobody gets one
// during a match, a mission or a race. It lives on the handset, which survives a reconnect.
export const REPEAT = 600
const own = (g, p) => g.phone?.handsets.get(p.id)
// Little ones happen on any walk. After one, the next has to be a bigger one, or the tour, the
// moonwalker and the reply-all storm would almost never find a free moment.
const little = new Set(['door', 'wave'])
export const scored = (g, p) => !!(p.task || p.match || (p.zone || '').startsWith('game:') || g.races?.has?.(p.id))
export function rested(g, p, kind) {
  const h = own(g, p)
  return !!h && !scored(g, p) && !(g.time - h.surprised < REPEAT) && !(little.has(kind) && little.has(h.surprise))
}
export function startle(g, p, kind) {
  const h = own(g, p)
  if (h) Object.assign(h, { surprised: g.time, surprise: kind })
}
// Campuses keep their own time, so a player who moves takes along how long ago it was.
export const carryOver = (g, p) => {
  const h = own(g, p)
  return h?.surprised === undefined ? null : { ago: g.time - h.surprised, kind: h.surprise }
}
export function resumeRest(g, p, was) {
  const h = own(g, p)
  if (h && was) Object.assign(h, { surprised: g.time - was.ago, surprise: was.kind })
}
