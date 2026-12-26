// Line up the centre of the cue one diameter behind the object ball. The same
// decisions drive a bot, a covered seat and a player who ran out of clock.
import { clamp } from '../../config.js'
import { D, R, X, Z, pockets, target, legal, free, point, distance } from './table.js'

function clear(balls, from, to, except) {
  const u = to[0] - from[0], v = to[1] - from[1], d = u * u + v * v
  return balls.every((b, i) => {
    if (!i || !b || i === except) return true
    const x = b[0] - from[0], z = b[1] - from[1], k = clamp((u * x + v * z) / d, 0, 1)
    return (x - k * u) ** 2 + (z - k * v) ** 2 >= D ** 2
  })
}
const direction = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0])
export function choose(p, level, rand) {
  const { balls } = p, set = target(p), choices = [], fallback = []
  const noise = () => rand() + rand() - 1
  if (p.break) return { angle: noise() * [0.03, 0.014, 0.008][level], power: 0.91 + rand() * 0.09, pocket: -1 }
  for (let i = 1; i < 16; i++) {
    const b = balls[i]
    if (!b || !legal(set, i)) continue
    const visible = clear(balls, balls[0], b, i)
    const nearest = pockets.map((q) => distance(b, q))
    fallback.push({ angle: direction(balls[0], b), power: 0.43 + rand() * 0.31, pocket: nearest.indexOf(Math.min(...nearest)), cost: distance(balls[0], b) + (visible ? 0 : 4) })
    for (const [pocket, q] of pockets.entries()) {
      const run = nearest[pocket], x = (q[0] - b[0]) / run, z = (q[1] - b[1]) / run
      const ghost = [b[0] - x * D, b[1] - z * D]
      if (Math.abs(ghost[0]) > X - R || Math.abs(ghost[1]) > Z - R || !clear(balls, b, q, i)) continue
      // A shallow line into a pocket can meet the cushion before the mouth.
      if (Math.abs(q[0]) && Math.abs(x) < 0.4 || Math.abs(z) < 0.4) continue
      const starts = [balls[0]]
      if (p.hand) for (const d of [0.32, 0.16, 0.65]) {
        const pos = point(ghost[0] - x * d, ghost[1] - z * d)
        if (free(balls, pos, p.kitchen)) starts.push(pos)
      }
      for (const from of starts) {
        const approach = distance(from, ghost), angle = direction(from, ghost)
        const cut = Math.cos(angle) * x + Math.sin(angle) * z
        if (approach < 0.001 || cut < 0.35 || !clear(balls, from, ghost, i)) continue
        const v = (Math.sqrt(1.34 * run + 0.52) + 0.17 * run) / (cut * 0.98)
        const power = (Math.sqrt(v * v + 1.48 * approach) + 0.19 * approach - 0.2) / 5.25
        const cost = (approach + 0.48) * (run + 0.48) / cut + (1 - cut) * 1.4
        if (power <= 1) choices.push({ cost, angle, power, pocket, from })
      }
    }
  }
  const list = (choices.length ? choices : fallback).sort((a, b) => a.cost - b.cost)
  const pick = list[Math.floor(rand() * Math.min(list.length, [4, 2, 1][level]))]
  const scatter = choices.length ? [0.038, 0.012, 0.002][level] : 0.048
  return {
    angle: pick.angle + noise() * scatter, power: clamp(pick.power + noise() * [0.085, 0.033, 0.008][level], 0.09, 1),
    pocket: set === 8 ? pick.pocket : -1, from: pick.from,
  }
}
