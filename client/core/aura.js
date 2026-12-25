// Aura: one score per player that rises and falls across the whole game.
//   aura(game, player, 'golf win')                                    a reason from the table
//   aura(game, player, { key: 'pranked', amount: -150, text: '…' })   anything else
// Options: { scale, against } where "against" is another player's id, so two friends
// trading wins fade out. Losses are never reduced. Only the server's Game calls this.
import { dist, clamp } from './config.js'
import { visible } from './social.js'

export const reasons = {
  win: { amount: 300, text: 'Won in front of witnesses' },
  'bot win': { amount: 60, text: 'Beat a robot. It counts, barely' },
  loss: { amount: -80, text: 'Took the L' },
  mogged: { amount: -250, text: 'Got frame checked' },
  mogger: { amount: 450, text: 'Frame checked them' },
  mission: { amount: 200, text: 'Mission cleared' },
  flop: { amount: -120, text: 'Mission failed, publicly' },
  caught: { amount: -120, text: 'Escorted to a courtesy workshop' },
  crash: { amount: -90, text: 'Folded by traffic' },
  farm: { amount: 1, text: 'Aura farmed' },
  cringe: { amount: -150, text: 'Held it too long. The crowd felt that' },
}
export const tiers = [
  [-Infinity, 'Aura debt'], [0, 'Background extra'], [500, 'Has a theme song'], [2000, 'Main character'],
  [6000, 'Walks in slow motion'], [15000, 'Campus myth'],
]
export const tier = (n) => tiers.findLast(([from]) => n >= from)[1]
const FLOOR = -5000,
  WINDOW = 600, // seconds before the same trick pays in full again
  DAILY = 6000 // the most one player can gain in a day
const today = () => Math.floor((Date.now() - 7 * 3600000) / 86400000)

export function initAura(g) {
  g.auraBook ??= new Map() // the server shares one book across every campus
}
function page(g, p) {
  const key = g.keys?.get(p) || p.id, day = today()
  let b = g.auraBook.get(key)
  if (b?.day !== day) {
    for (const [k, v] of g.auraBook) if (v.day !== day) g.auraBook.delete(k)
    g.auraBook.set(key, (b = { day, gained: 0, uses: {} }))
  }
  return b
}
export function aura(g, p, reason, { scale = 1, against = '' } = {}) {
  const r = typeof reason === 'string' ? { key: reason, ...reasons[reason] } : reason
  if (!r || !Number.isFinite(r.amount) || !Number.isFinite(scale)) return 0
  let d = r.amount * scale
  if (d > 0) {
    const b = page(g, p), key = r.key + '|' + against, now = Date.now() / 1000
    const u = (b.uses[key] ??= { n: 0, at: now })
    u.n = Math.max(0, u.n - (now - u.at) / WINDOW)
    d = Math.min(d * 0.7 ** u.n, DAILY - b.gained)
    u.n++
    u.at = now
    d = Math.max(0, Math.round(d))
    b.gained += d
  }
  const before = p.aura
  p.aura = Math.max(FLOOR, Math.round(p.aura + d))
  d = p.aura - before
  if (d) g.send(p, { t: 'aura', d, total: p.aura, text: r.text || '' })
  return d
}
// Push your luck: every second of posing in front of people fills a pot. Let the pose end
// to bank it. Hold on too long, and the crowd turns.
export function auraTick(g, dt) {
  for (const p of g.players.values()) {
    const live = p.emote && !p.match && !p.vehicle && !p.ride && !p.task && p.seated == null && !p.zone
    if (!live) {
      if (p.farm) bank(g, p)
      continue
    }
    const f = (p.farm ??= { pot: 0, crowd: 0, hold: 0, beat: 0, moves: [] })
    f.beat += dt
    if (!f.moves.includes(p.emote)) f.moves.push(p.emote)
    if (f.beat < 1) continue
    f.beat -= 1
    f.crowd = g.npcs.filter((q) => dist(p, q) < 6).length + [...g.players.values()].filter((q) => q !== p && !q.match && visible(p, q) && dist(p, q) < 7).length * 2
    if (f.crowd < 2) continue
    f.hold++
    f.pot += Math.round(Math.min(f.crowd, 12) * 3 * (1 + 0.35 * (f.moves.length - 1)))
    if (f.hold > 8 && Math.random() < clamp(0.07 * (f.hold - 8), 0, 0.5)) {
      p.farm = null
      p.emote = p.poseEnd = 0
      p.farmRest = g.time + 6
      aura(g, p, 'cringe')
    }
  }
}
function bank(g, p) {
  const { pot, hold } = p.farm
  p.farm = null
  // A single wave is just a wave.
  if (hold >= 3 && !(p.farmRest > g.time)) aura(g, p, 'farm', { scale: pot })
}
