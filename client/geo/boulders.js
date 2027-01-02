// Where the rocks and scrub of A Mountain stand. Seeded, so every player and the server agree
// on which boulders are in the way. client/three/places/hillside.js draws them.
import { rng } from '../core/config.js'
import { onPath } from './cartography.js'
import { addSolid, blocked, elevation } from './navigation.js'

export const butte = [528, 372, 900, 652]
// Width of a boulder along its own two axes, as a share of its size.
export const stretch = (turn) => 0.9 + 0.5 * Math.abs(Math.sin(turn * 3))
// Rows of [kind, x, z, height, turn, size, slope x, slope z]. Kinds 0 and 1 are rock, 2 and 3 scrub.
export const hillside = []
const [x0, z0, x1, z1] = butte, rand = rng(4127)
for (let i = 0; i < 11000; i++) {
  const x = x0 + rand() * (x1 - x0), z = z0 + rand() * (z1 - z0), pick = rand(), size = rand(), turn = rand() * 6.283, y = elevation(x, z)
  if (y < 5 || (x > 679 && x < 693 && z > 525 && z < 540)) continue // the A stands clear
  const gx = elevation(x + 1.5, z) - elevation(x - 1.5, z), gz = elevation(x, z + 1.5) - elevation(x, z - 1.5), steep = Math.hypot(gx, gz) / 3
  // Rocks gather in outcrops on the steep parts, scrub in the hollows between them.
  const crag = Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) + Math.cos(z * 0.13 + x * 0.03) + steep * 3.4, stone = crag > 1.15
  if (pick > (stone ? 0.8 : 0.5)) continue
  const kind = stone && pick < 0.52 ? (turn > 3 ? 0 : 1) : pick < 0.3 ? 2 : 3, big = kind < 2 ? 0.25 + size ** 3 * 1.7 : 0.55 + size * 0.75
  // Boulders keep trails and roads open for their whole width.
  if (blocked({ x, y: z }) || onPath(x, z, kind < 2 ? Math.max(1.1, big * stretch(turn) + 0.7) : 1.1)) continue
  hillside.push([kind, x, z, y, turn, big, gx / 3, gz / 3])
}
// Knee-high stones can be stepped over. The bigger ones stop you.
export const solidRocks = hillside.filter(([kind, , , , , size]) => kind < 2 && size > 0.5)
for (const [, x, z, , turn, size] of solidRocks) addSolid(Array.from({ length: 8 }, (_, i) => {
  const a = (i * Math.PI) / 4, u = Math.cos(a) * size * stretch(turn) * 0.8, v = Math.sin(a) * size * 0.8
  return [x + u * Math.cos(turn) + v * Math.sin(turn), z - u * Math.sin(turn) + v * Math.cos(turn)]
}))
