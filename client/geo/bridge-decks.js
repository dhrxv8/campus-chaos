// Bridge surfaces shared by the simulation and the renderer.
import { clamp } from '../core/config.js'
import { elevation as terrain } from './navigation.js'
import { spans } from './lake-bridges.js'
import { geo } from './tempe.js'

const unit = geo.unit

// Paths run along the deck: points [x, z], half = walkable half width, thick = girder depth,
// level = [distance along the path, height] in game units.
export const LOW = 1.8 // Below this rise, the space under the deck is a solid abutment.
export const deckEdgeMargin = 0.2
const metres = (rows) => rows.map(([s, y]) => [s, y / unit])
export const PALM = 875.95,
  NORTH = 921.2
// USGS lidar along the deck (metres above the 355 m datum). A tree hides z 955 to 965 from
// the scanner, so 958 and 962 are interpolated.
const arch = metres(
  [
    [921.2, 1.8], [923, 2.25], [925, 2.95], [927, 3.7], [930, 4.86], [934, 6.48], [938, 7.6], [942, 8.15], [945, 8.25],
    [948, 8.02], [950, 7.75], [952, 7.3], [954, 6.55], [958, 5.15], [962, 3.75], [966, 2.4], [967.5, 2.08],
  ].map(([z, y]) => [z - NORTH, y]),
)
// The bridge is newer than the lidar survey. Its height is an estimate: about 5.3 m clear over the road.
export const TOP = 5.75
const deck2 = [[1154.75, 922.75], [1156.85, 924.87], [1165.33, 933.46], [1165.99, 955.28], [1171.94, 962.81]]
const stairNorth = [[1156.85, 924.87], [1161.04, 921.34], [1166.61, 919.44], [1172, 911.75]]
const stairSouth = [[1165.99, 955.6], [1153.9, 956.4]]
function flights(points, breaks) {
  // breaks: fractions of the climb reached at distances along the path. The rest are landings.
  const low = terrain(...points.at(-1))
  return breaks.map(([s, f]) => [s, TOP - 0.012 + (low - TOP) * f])
}
const path = (id, points, half, thick, level) => {
  const at = [0]
  for (let i = 1; i < points.length; i++)
    at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  return { id, points, at, length: at.at(-1), half, thick, level }
}
export const palm = path('palm', [[PALM, NORTH], [PALM, 967.5]], 1.44, 0.55, arch)
export const main = path('main', deck2, 1.72, 0.95, [[0, TOP], [60, TOP]])
export const north = path('north', stairNorth, 1.2, 0.45, flights(stairNorth, [[0, 0], [2, 0], [5.3, 0.27], [7.6, 0.27], [10.3, 0.5], [12.6, 0.5], [18.6, 0.97], [20.7, 1]]))
export const south = path('south', stairSouth, 1.2, 0.45, flights(stairSouth, [[0, 0], [2.1, 0], [6, 0.47], [7.4, 0.47], [11.8, 1], [12.2, 1]]))
// Road decks over the lake, modelled in lake-bridges.js. Cars and people both belong on them.
const lake = spans.filter((s) => s.road).map((s) => ({ ...path(s.id, s.points, s.half + 0.1, 0.9, s.level), road: true }))
const groups = [[palm], [main, north, south], ...lake.map((p) => [p])].map((list) => {
  const all = list.flatMap((p) => p.points),
    xs = all.map((p) => p[0]),
    zs = all.map((p) => p[1])
  return { list, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }
})
export function levelAt(p, s) {
  const r = p.level
  let i = 1
  while (i < r.length - 1 && s > r[i][0]) i++
  const [a, b] = [r[i - 1], r[i]],
    t = clamp((s - a[0]) / (b[0] - a[0]), 0, 1)
  if (p !== palm) return a[1] + (b[1] - a[1]) * t
  // Catmull-Rom keeps the arch smooth under the feet.
  const slope = (j) => {
    const u = r[Math.max(0, j - 1)],
      v = r[Math.min(r.length - 1, j + 1)]
    return ((v[1] - u[1]) / (v[0] - u[0])) * (b[0] - a[0])
  }
  const k = t * t * (3 - 2 * t)
  return a[1] + (b[1] - a[1]) * k + slope(i - 1) * t * (1 - t) ** 2 - slope(i) * t * t * (1 - t)
}
export function project(p, x, z) {
  let best = null
  for (let i = 1; i < p.points.length; i++) {
    const [a, b] = [p.points[i - 1], p.points[i]],
      n = p.at[i] - p.at[i - 1],
      ux = (b[0] - a[0]) / n,
      uz = (b[1] - a[1]) / n
    const raw = (x - a[0]) * ux + (z - a[1]) * uz,
      t = clamp(raw, 0, n)
    const past = i === 1 && raw < 0 ? -raw : i === p.points.length - 1 && raw > n ? raw - n : 0
    const off = past ? Math.abs((z - a[1]) * ux - (x - a[0]) * uz) : Math.hypot(x - a[0] - t * ux, z - a[1] - t * uz)
    if (!best || Math.max(off - p.half, past) < Math.max(best.off - p.half, best.past)) best = { s: p.at[i - 1] + t, off, past, ux, uz }
  }
  return best
}
// Highest deck over a point: read only, for the camera and for things without a history.
export function deckAt(x, z, pad = 0) {
  let best = null
  for (const { list, box } of groups) {
    const r = pad + 2
    if (x < box[0] - r || z < box[1] - r || x > box[2] + r || z > box[3] + r) continue
    for (const p of list) {
      const hit = project(p, x, z)
      if (hit.off > p.half + pad || hit.past > pad) continue
      const y = levelAt(p, hit.s)
      if (!best || y > best.y) best = { ...hit, y, path: p }
    }
  }
  return best
}

// A scooter and its courier occupy space on either side of their centre line.
// Keep their whole footprint clear of decks, including ramps and road bridges.
export const bridgeClearance = 0.5
export function hasBridgeDeck(x, z) {
  return !!deckAt(x, z, bridgeClearance)
}
