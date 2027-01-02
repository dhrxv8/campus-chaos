// Ground plans of landmarks, measured from the USGS lidar survey of 2020-21 (public domain) where the
// OpenStreetMap outline is a roof edge or is metres off. The 3D models, the map and collision share them.
// Plan lengths are map units (1.6 m), heights are metres above the 355 m datum.
import { geo } from './tempe.js'
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

// Old Main. The porch and both stairs are open, so people can climb to the first floor.
export const oldMain = {
  id: 30406665, lawn: 1.47, roof: 19.7,
  // North wings, body and south projection, clockwise from the north-west corner of the west wing.
  walls: [[792.3, 1032.85], [798.7, 1032.85], [798.7, 1034.5], [805.9, 1034.5], [805.9, 1032.85], [814.15, 1032.85], [814.15, 1034.5], [816.05, 1034.5], [816.05, 1046.4],
    [814.15, 1046.4], [814.15, 1048.1], [792.35, 1048.1], [792.35, 1046.4], [790.42, 1046.4], [790.42, 1034.5], [792.3, 1034.5]],
  porch: [[805.9, 1032.75], [803.45, 1032.1], [800.75, 1032.1], [798.7, 1032.75]],
  stair: { x: 802.08, half: 1.07, flare: 1.85, run: [[1026.85, 0.3], [1029, 1.85], [1030.05, 1.85], [1032.05, 3.45]] },
  yard: [816.4, 1042, 819.5, 1048.35], stone: [801.7, 998.7],
  mulberries: [[799.35, 1028.4], [805, 1028.85]],
  shaft: [801.5, 1051.2, 804.4, 1054.1], core: [806.9, 1053, 809.3, 1055.5], tower: [806.2, 1051.35, 810.85, 1056.6],
}
const o = oldMain, foot = o.stair
// Things that stop walkers. Everything else inside the old outline is open ground now.
const solids = [
  o.walls, ...o.mulberries.map(([x, z]) => Array.from({ length: 8 }, (_, i) => [x + 0.8 * Math.cos((i * Math.PI) / 4), z + 0.8 * Math.sin((i * Math.PI) / 4)])), rect(o.stone[0] - 0.17, o.stone[1] - 0.17, o.stone[0] + 0.17, o.stone[1] + 0.17), rect(...o.yard), rect(...o.shaft), rect(...o.core), rect(801.1, 1054.1, 804.5, 1056.5),
  // Parapets of the north stair, flaring at the foot, and the railings of the bowed porch.
  ...[-1, 1].flatMap((s) => { const x = (h) => foot.x + s * h; return [
    [[x(foot.half), 1028.6], [x(foot.half + 0.35), 1028.6], [x(foot.half + 0.35), 1032.2], [x(foot.half), 1032.2]],
    [[x(foot.flare), 1026.4], [x(foot.flare + 0.45), 1026.4], [x(foot.half + 0.35), 1028.7], [x(foot.half), 1028.7]]] }),
  [[798.7, 1032.6], [800.75, 1031.98], [801.02, 1031.98], [801.02, 1032.25], [798.7, 1032.9]], [[803.14, 1031.98], [803.45, 1031.98], [805.9, 1032.6], [805.9, 1032.9], [803.14, 1032.25]],
  // Low walls of the double stair on the west side.
  rect(787.2, 1036.65, 790.4, 1036.95), rect(787.2, 1038.05, 789, 1038.35), rect(787.2, 1042.65, 789, 1042.95), rect(787.2, 1044.05, 790.4, 1044.35), rect(788.95, 1038.05, 789.2, 1042.95),
  // Steel columns of the lift tower.
  ...[[806.3, 1051.45], [810.75, 1051.45], [806.3, 1056.5], [810.75, 1056.5]].map(([x, z]) => rect(x - 0.15, z - 0.15, x + 0.15, z + 0.15)),
]
// Raised surfaces to walk on: a plan rectangle, the axis it climbs along, and [position, height above the lawn].
const west = [[787.3, 0], [789.15, 1.9]]
const floors = [
  [798.75, 1032.08, 805.85, 1034.45, 1, [[1032, 3.45]]],
  [787.2, 1036.95, 789.2, 1038.05, 0, west], [789.2, 1036.95, 790.4, 1039.5, 1, [[1038.05, 1.9], [1039.5, 3.4]]],
  [789.2, 1039.5, 790.4, 1041.5, 1, [[1040, 3.4]]], [789.2, 1041.5, 790.4, 1044.05, 1, [[1041.5, 3.4], [1042.95, 1.9]]], [787.2, 1042.95, 789.2, 1044.05, 0, west],
].map((f) => [...f, o.lawn])
const along = (run, v) => {
  let [a, h] = run[0]
  if (v <= a) return h
  for (const [b, g] of run) { if (v <= b) return h + ((g - h) * (v - a)) / (b - a || 1); a = b; h = g }
  return h
}
// The front stair is drawn as two flights of ten treads. Feet follow the line through the middle of
// the treads, from the lowest one, so they are never more than half a step in or above one.
const treads = (() => {
  const [a, b, c, d] = foot.run, flight = ([z0, low], [z1, high]) => [[z0, low + (high - low) / 20], [z1 - (z1 - z0) / 20, high], [z1, high]]
  return [...flight(a, b), ...flight(c, d)]
})()
// Height in metres of a stair, porch or landing at this spot, or null on open ground.
export function raised(x, z) {
  if (z >= foot.run[0][0] && z <= 1032.08 && Math.abs(x - foot.x) <= foot.half + 0.1 + (foot.flare - foot.half) * Math.max(0, (1028.7 - z) / 2.2)) return o.lawn + along(treads, z)
  for (const [x0, z0, x1, z1, axis, run, base] of floors) if (x >= x0 && x <= x1 && z >= z0 && z <= z1) return base + along(run, axis ? z : x)
  return null
}

// Where feet stand, in map units: the ground, or the visible step above it.
export function approach(x, z, height) {
  const base = height(x, z), top = raised(x, z)
  return top === null ? base : Math.max(base, top / geo.unit)
}

// Swap the mapped outline for the measured one everywhere.
const inside = (x, z, ring) => ring.reduce((hit, [a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; return (b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a ? !hit : hit }, false)
function replace({ id, walls, roof }, at, list) {
  const row = geo.buildings.find((b) => b[0] === id), i = geo.solids.findIndex((p) => inside(...at, p[0]))
  if (!row || i < 0) throw new Error('No mapped outline for landmark ' + id)
  if (walls) row[1] = [walls]
  if (roof !== undefined) row[2] = roof / geo.unit
  geo.solids.splice(i, 1, ...list.map((ring) => [ring]))
}
replace(oldMain, [803, 1042], solids)
geo.trees = geo.trees.filter(([x, z]) => !oldMain.mulberries.some((m) => Math.hypot(m[0] - x, m[1] - z) < 2))
// The fountain rim, from 181 laser points.
geo.fountain = [802, 1015.74, 2.48]

// The mapped outline at Student Services follows the roof. The lobby glass is
// several metres behind it, and the north walk runs under the skylights.
const drum = (r, t) => [674.2 + r * Math.cos(t), 1299.8 + r * Math.sin(t)]
function arc(r, n) {
  const a = Math.acos(3.5 / r)
  return Array.from({ length: n + 1 }, (_, i) => drum(r, -a + (2 * a * i) / n))
}
export const services = {
  id: 28822055,
  block: [[658.2, 1262], [677.6, 1262], [677.7, 1284.9], [677.8, 1326.6], [658.7, 1326.7], [658.6, 1320.5], [656, 1320.4], [656, 1279.2], [658.1, 1279.1]],
  pier: rect(658.2, 1253.8, 661, 1256.2),
  curve: Array.from({ length: 11 }, (_, i) => { const t = -1 + i / 5; return [669.3 + t * 8, 1262.1 - 4.2 * (1 - t * t)] }),
  posts: [665.5, 671, 676.6].map(x => [x, 1254.8]),
  ring: arc(15.3, 26), lobby: arc(11.9, 22),
  columns: [-1.15, -0.7, -0.24, 0.24, 0.7, 1.15].map(t => drum(14.2, t)),
}
replace(services, [667, 1280], [
  services.block, services.pier, services.curve, arc(12.07, 22),
  ...[...services.posts, ...services.columns].map(([x, z]) => rect(x - 0.46, z - 0.46, x + 0.46, z + 0.46)),
])

// Life Sciences C. Recessed north and south walks under eleven bays of paired ribs.
export const lifeC = {
  id: 29215993, walls: rect(804.55, 1069.5, 828, 1092.85), roof: 20.46,
  bays: 11, depth: 1.85, pier: 0.56,
  // Red steel plates on either side of the two-level bridge. Keep the walk between them open.
  supports: [[810.77, 1099, 0.35, 2.42], [814.1, 1099.08, 0.48, 0.68]],
}
{
  const [[west, north], , [east, south]] = lifeC.walls
  const ends = [north, south].flatMap((z, i) => {
    const dir = i === 0 ? 1 : -1, inner = z + dir * lifeC.depth
    const piers = Array.from({ length: lifeC.bays + 1 }, (_, j) => {
      const x = Math.min(east - lifeC.pier / 2, Math.max(west + lifeC.pier / 2, west + (east - west) * j / lifeC.bays))
      const end = z + dir * lifeC.pier
      return rect(x - lifeC.pier / 2 - 0.1, Math.min(z, end) - 0.1, x + lifeC.pier / 2 + 0.1, Math.max(z, end) + 0.1)
    })
    return [...piers, ...[west, east].map(x => rect(x - 0.13, Math.min(z, inner), x + 0.13, Math.max(z, inner)))]
  })
  replace(lifeC, [814, 1080], [
    rect(west - 0.17, north + lifeC.depth - 0.17, east + 0.17, south - lifeC.depth + 0.17), ...ends,
    ...lifeC.supports.map(([x, z, w, d]) => rect(x - w / 2 - 0.12, z - d / 2 - 0.12, x + w / 2 + 0.12, z + d / 2 + 0.12)),
  ])
}
