// Built ground: terraces, sunken courts, ramps and steps that the map's 5 m terrain grid is too coarse to hold.
// Every row is [x0, z0, x1, z1, kind, ...] in map units, heights in metres above the map's zero level:
//   flat, height            ramp or steps, axis, height at its west or north end, height at the other end
//   bed, block or pit, height       the same as flat, but nobody walks there: planting, walls and boxes, open shafts
//   rim, the same as ramp           a wall whose top slopes
//   corner, height outside, height inside, optional 'north' for the north-west corner
//   beside, axis, coordinate        natural ground, read along that line so that it runs level up to a wall
// The first row that holds a point decides. Walls, treads and the solids that stop walkers follow from the rows.
import { geo } from './tempe.js'
import { museum } from './nelson.js'
const T = 1.92
// The bowed front of the terrace at the Education Lecture Hall: z of the edge at x.
export const lectureFront = (x) => 1212.9 - 3.1 * Math.sin((Math.min(1, (x - 569.3) / 12.6) * Math.PI) / 2)
const lectureStrips = (off, h) => Array.from({ length: 12 }, (_, i) => { const x = 569.3 + i * 1.05; return [+x.toFixed(2), +(lectureFront(x + 0.35) + off).toFixed(2), +(x + 1.05).toFixed(2), 1212.9, 'flat', h] })
export const sites = [
  {
    // Hayden Library, from the laser survey of 2020-21, checked against the aerial of June 2025.
    name: 'Hayden Library',
    rows: [
      // Sunken court along the north side, 3.9 m below the terrace, a stair at each end and an arm along the east wall.
      [746.7, 1110.3, 750.7, 1111.95, 'steps', 'z', 1.24, -0.41], [746.7, 1111.95, 750.7, 1112.85, 'flat', -0.41], [746.7, 1112.85, 750.7, 1114.65, 'steps', 'z', -0.41, -1.93],
      [750.7, 1110.03, 751.06, 1114.2, 'block', 2.03],
      [784.2, 1110, 784.9, 1112, 'ramp', 'x', 1.38, 0.35], [784.9, 1110, 789.2, 1112, 'flat', 0.35], [789.2, 1110, 790.5, 1112, 'ramp', 'x', 0.35, 1.4], [784.9, 1112, 789.2, 1114.65, 'steps', 'z', 0.35, -1.93],
      [746.9, 1119.7, 750.3, 1121.75, 'pit', -5], [746.7, 1114.2, 789.2, 1119.7, 'flat', -1.93], [746.7, 1119.7, 751.1, 1121.75, 'flat', -1.93], [784, 1119.7, 789.2, 1129.2, 'flat', -1.93],
      // Stair shaft in the west terrace, light wells, planters on the south terrace, tree boxes and beds along the north walk.
      [747, 1162.8, 749.9, 1165.3, 'pit', -5],
      ...[[1128.6, 1132.3], [1138.1, 1141.2], [1157.1, 1160.1], [1170, 1173.3]].map(([a, b]) => [749.5, a, 751, b, 'block', 2.36]),
      [753.6, 1180, 758.4, 1181.9, 'bed', 2.5], [778.7, 1180, 784, 1181.9, 'bed', 2.5],
      [764, 1112, 765.8, 1113.84, 'bed', 2.45], [771, 1112, 772.4, 1113.84, 'bed', 2.4], [751.06, 1111.9, 755, 1113.84, 'bed', 1.86], [781.6, 1112, 784.54, 1113.84, 'bed', 1.94], [789.56, 1112, 791.4, 1113.5, 'bed', 1.97],
      [742.4, 1110, 746.34, 1122.95, 'bed', 1.93], [742.4, 1125.4, 743.9, 1144.6, 'bed', 2.01], [742.9, 1146.45, 747.6, 1146.95, 'bed', 2.3], [742.9, 1151.5, 747.6, 1151.95, 'bed', 2.3],
      // West side: three ramps, the entrance steps between two of them, and the steps round the south-west corner.
      [742.3, 1122.95, 746.5, 1125.4, 'ramp', 'x', 1.38, 1.9], [742.3, 1144.6, 746.5, 1146.45, 'ramp', 'x', 1.45, T], [742.3, 1151.95, 746.5, 1153.4, 'ramp', 'x', 1.34, T], [742.75, 1146.95, 743.65, 1151.5, 'steps', 'x', 1.38, T],
      [743.2, 1184.9, 744.4, 1186.05, 'corner', 0.87, T], [743.2, 1181.5, 744.4, 1184.9, 'steps', 'x', 0.9, T], [744.4, 1184.9, 749.55, 1186.05, 'steps', 'z', T, 0.87],
      // South side: planter, the main steps between two low walls, the long ramp beside them, agaves and a taller box in front of it.
      [749.55, 1184, 750.4, 1186.25, 'block', 2.62], [750.4, 1184, 763.95, 1186.25, 'bed', 1.42], [763.95, 1184, 764.5, 1186.25, 'block', 2.7],
      [764.5, 1184.4, 772.4, 1186.1, 'steps', 'z', T, 0.97], [772.4, 1184, 772.95, 1186.25, 'block', 2.4], [772.95, 1184.05, 775, 1185.5, 'flat', T], [775, 1184.05, 789.6, 1185.5, 'ramp', 'x', T, 1.15], [772.95, 1185.5, 787.2, 1186.35, 'bed', 1.64], [787.2, 1185.5, 789.6, 1186.35, 'bed', 2.12],
      // East side: steps, the loading dock and the two walks beside it.
      [790, 1181.2, 791.4, 1183.8, 'steps', 'x', T, 1.03], [784.4, 1130.4, 793, 1134.3, 'ramp', 'x', 0.98, 1.33], [783.7, 1129.56, 792, 1130.4, 'ramp', 'x', 1.75, 1.4], [783.7, 1134.3, 792, 1139.6, 'ramp', 'x', 1.75, 1.4],
      // The terrace itself.
      [746.34, 1121.75, 751.5, 1184.9, 'flat', T], [743.9, 1125.4, 746.34, 1144.6, 'flat', T], [743.65, 1146.95, 746.34, 1151.5, 'flat', T], [743.05, 1153.4, 746.34, 1181.5, 'flat', T], [744.4, 1181.5, 746.34, 1184.9, 'flat', T],
      [751.1, 1119.7, 784, 1184.4, 'flat', T], [784, 1139.6, 790, 1184.05, 'flat', T],
      // Natural ground up to the foot of the walls.
      [740, 1108, 746.34, 1186.05, 'beside', 'x', 740], [740, 1186, 794, 1188, 'beside', 'z', 1188], [789.2, 1114, 794, 1186, 'beside', 'x', 794], [746.34, 1108, 794, 1114.2, 'beside', 'z', 1108],
    ],
  },
  {
    // Discovery Hall: the terrace in front of the round entrance bay, between low walls (laser survey of 2020-21).
    name: 'Discovery Hall',
    rows: [
      [711, 1312.8, 715.2, 1314, 'steps', 'z', 0.6, 1.17], [709.8, 1312.8, 711, 1314.3, 'block', 1.62], [715.2, 1312.8, 716.4, 1314.3, 'block', 1.62],
      [705.3, 1313.95, 709.8, 1314.3, 'block', 1.62], [716.4, 1313.95, 720.6, 1314.3, 'block', 1.62], [705.3, 1314.3, 705.65, 1317.9, 'block', 1.62], [720.25, 1314.3, 720.6, 1317.9, 'block', 1.62],
      [705.65, 1314, 720.25, 1318.2, 'flat', 1.17],
    ],
  },
  {
    // School of Human Evolution and Social Change: the court half a storey down, planters, the stair up to the portico and the terraces along both wings.
    name: 'Human Evolution',
    rows: [
      [719.7, 1040, 722.9, 1041.6, 'steps', 'x', 3.6, 1.42], [724.8, 1039.4, 725.9, 1042.2, 'steps', 'x', 1.42, 0.6], [722.9, 1040, 724.8, 1041.6, 'flat', 1.42],
      [719.7, 1037.65, 724.8, 1040, 'bed', 1.55], [719.7, 1041.6, 724.8, 1044.1, 'bed', 1.55],
      [719.7, 1037.35, 725.1, 1037.65, 'block', 4.1], [724.8, 1036, 725.1, 1037.35, 'block', 4.1], [719.7, 1044.1, 725.1, 1044.4, 'block', 4.1], [724.8, 1044.4, 725.1, 1045.9, 'block', 4.1],
      [717.6, 1036, 719.7, 1045.9, 'flat', 3.6], [719.7, 1036, 724.8, 1037.35, 'flat', 3.6], [719.7, 1044.4, 724.8, 1045.9, 'flat', 3.6],
      [728.8, 1036, 731.2, 1038.1, 'bed', 1.25], [728.8, 1043.7, 731.2, 1045.9, 'bed', 1.25],
      [724.8, 1036, 732.6, 1045.9, 'ramp', 'x', 0.5, 1.04],
      [732.6, 1036, 734.6, 1045.9, 'beside', 'x', 734.6],
    ],
  },
  {
    // Education Lecture Hall: the terrace before the porch and the low arcade, a seat ledge along its bowed front and steps at the north-east corner.
    name: 'Lecture Hall',
    rows: [
      [581.9, 1209.4, 586.6, 1212, 'steps', 'z', 0.3, 1.07], ...lectureStrips(0.14, 1.07), ...lectureStrips(-0.76, 0.62),
      [569.3, 1212.9, 594, 1218.5, 'flat', 1.07], [581.9, 1212, 594, 1212.9, 'flat', 1.07],
    ],
  },
  {
    // Social Sciences: the brick terrace behind the pierced screens, 1.7 m up, with a path and two short stairs at each entrance.
    name: 'Social Sciences', floor: 4,
    rows: [
      [754.6, 1083.3, 757.41, 1088.2, 'ramp', 'x', 1.1, 1.35], [789.85, 1083, 792.1, 1088.1, 'ramp', 'x', 1.52, 1.42],
      [755.9, 1082.3, 757.41, 1083.3, 'steps', 'z', 1.7, 1.28], [755.9, 1088.2, 757.41, 1089.2, 'steps', 'z', 1.28, 1.7], [789.85, 1082.3, 791.3, 1083, 'steps', 'z', 1.7, 1.48], [789.85, 1088.1, 791.3, 1088.8, 'steps', 'z', 1.48, 1.7],
      // Low walls that carry the screens, with their short returns beside the entrances, and the planters between them and the paths.
      [755, 1066.5, 792.1, 1066.86, 'block', 1.87], [755, 1104.64, 792.1, 1105, 'block', 1.87], [755, 1066.86, 755.36, 1079.8, 'block', 1.87], [755, 1091.7, 755.36, 1104.64, 'block', 1.87], [791.74, 1066.86, 792.1, 1080.2, 'block', 1.87], [791.74, 1091.4, 792.1, 1104.64, 'block', 1.87],
      [755.36, 1079.44, 756.2, 1079.8, 'block', 1.87], [755.36, 1091.7, 756.2, 1092.06, 'block', 1.87], [790.9, 1079.84, 791.74, 1080.2, 'block', 1.87], [790.9, 1091.4, 791.74, 1091.76, 'block', 1.87],
      [755, 1079.8, 755.85, 1083.3, 'bed', 1.72], [755, 1088.2, 755.85, 1091.7, 'bed', 1.72], [791.35, 1080.2, 792.1, 1083, 'bed', 1.76], [791.35, 1088.1, 792.1, 1091.4, 'bed', 1.76],
      [755.36, 1066.86, 791.74, 1104.64, 'flat', 1.7],
      [753.2, 1065, 755, 1106.4, 'beside', 'x', 753.2], [792.1, 1065, 793.8, 1106.4, 'beside', 'x', 793.8], [753.2, 1064.6, 793.8, 1066.5, 'beside', 'z', 1064.6], [753.2, 1105, 793.8, 1106.6, 'beside', 'z', 1106.6],
    ],
  },
  museum,
  {
    name: 'Student Services',
    rows: [
      [686, 1296.5, 688.6, 1303.1, 'flat', 0.76],
      [688.6, 1296.5, 689.6, 1303.1, 'steps', 'x', 0.76, 0.38],
      [689.6, 1296.5, 692.4, 1303.1, 'flat', 0.38],
      [692.4, 1296.5, 693.35, 1303.1, 'steps', 'x', 0.38, 0],
    ],
  },
  {
    name: 'Life Sciences C',
    rows: [
      // Old Main lawn. Three risers between the tree beds.
      [812.4, 1066.5, 819.9, 1067.36, 'steps', 'z', 1.64, 2.1],
      [812.4, 1067.36, 819.9, 1071.4, 'flat', 2.1],
      [804.9, 1066.45, 812.4, 1069.1, 'bed', 2.46],
      [819.9, 1066.45, 827.55, 1069.1, 'bed', 2.46],
      // Tower courtyard. The longer stair is west of the raised planting.
      [804.85, 1091, 826.8, 1094.06, 'flat', 2.14],
      [804.85, 1094.06, 814.5, 1096.1, 'steps', 'z', 2.14, 1.64],
      [814.5, 1094.06, 818.75, 1096.08, 'bed', 2.48],
      [818.75, 1094.06, 825.8, 1095.7, 'flat', 2.1],
      [821, 1095.7, 825.8, 1096.95, 'bed', 2.89],
    ],
  },
  {
    // Basement parking at the Brickyard. The last visible returns at the portal are 3.1 m below datum.
    name: 'Brickyard garage ramp',
    rows: [
      [554.9, 824.4, 560.7, 846.5, 'ramp', 'z', -3.08, 0.63],
      [554.52, 824.4, 554.9, 846.5, 'block', 1.11],
      [560.7, 824.4, 561.08, 846.5, 'block', 1.19],
      [554.52, 824, 561.08, 824.4, 'block', 0.53],
    ],
  },
]
// Which row holds a point. Few points are near a site, so a box test comes first.
for (const s of sites) s.box = [0, 1, 2, 3].map((i) => (i < 2 ? Math.min : Math.max)(...s.rows.map((r) => r[i])))
export function rowAt(x, z) {
  for (const s of sites) if (x >= s.box[0] && z >= s.box[1] && x <= s.box[2] && z <= s.box[3]) for (const r of s.rows) if (x >= r[0] && z >= r[1] && x <= r[2] && z <= r[3]) return r
}
export const level = new Set(['flat', 'bed', 'block', 'pit']), closed = new Set(['bed', 'block', 'pit', 'rim'])
const part = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a))), mix = (a, b, t) => a + (b - a) * t
// Height of a row at a point, in units. lawn gives the natural ground, also in units.
export function heightOn(r, x, z, lawn) {
  const [x0, z0, x1, z1, kind, a, b, c] = r
  if (level.has(kind)) return a / geo.unit
  if (kind === 'corner') return mix(a, b, Math.min(part(x, x0, x1), c === 'north' ? part(z, z0, z1) : part(z, z1, z0))) / geo.unit
  if (kind === 'beside') { // read at even lines, where the ground sheet has its points
    const v = a === 'x' ? z : x, i = Math.floor(v / 2) * 2, at = (w) => (a === 'x' ? lawn(b, w) : lawn(w, b))
    return mix(at(i), at(i + 2), (v - i) / 2)
  }
  return mix(b, c, a === 'x' ? part(x, x0, x1) : part(z, z0, z1)) / geo.unit
}
// Cut the plan along the edges of the rows and list the drops where two pieces meet at different heights.
export function walls(site, lawn) {
  const uniq = (list) => [...new Set(list.map((v) => +v.toFixed(3)))].sort((p, q) => p - q), [X0, Z0, X1, Z1] = site.box
  const xs = uniq([X0 - 0.1, X1 + 0.1, ...site.rows.flatMap((r) => [r[0], r[2]])]), zs = uniq([Z0 - 0.1, Z1 + 0.1, ...site.rows.flatMap((r) => [r[1], r[3]])]), grid = []
  for (let j = 0; j + 1 < zs.length; j++) grid.push(xs.slice(1).map((b, i) => rowAt((xs[i] + b) / 2, (zs[j] + zs[j + 1]) / 2)))
  const h = (r, x, z) => (r ? heightOn(r, x, z, lawn) : lawn(x, z)), drops = []
  // One entry per wall: its two ends, the ground on its low side, and which way that side lies.
  const add = (p, q, xa, za, xb, zb, n) => {
    const A = [h(p, xa, za), h(p, xb, zb)], B = [h(q, xa, za), h(q, xb, zb)], d = [A[0] - B[0], A[1] - B[1]]
    if (Math.max(Math.abs(d[0]), Math.abs(d[1])) < 0.02) return
    const s = d[0] + d[1] > 0 ? 1 : -1, [hi, lo, top, foot] = s > 0 ? [A, B, p, q] : [B, A, q, p], last = drops.at(-1)
    // Carry on the wall before it when nothing changes.
    if (last && last.top === top && last.foot === foot && last.s === s && last.n === n && Math.hypot(last.b[0] - xa, last.b[1] - za) < 1e-6 && top?.[4] !== 'beside' && foot?.[4] !== 'beside') { last.b = [xb, zb]; last.hi[1] = hi[1]; last.lo[1] = lo[1]; return }
    drops.push({ a: [xa, za], b: [xb, zb], hi, lo, top, foot, s, n })
  }
  for (let i = 1; i < xs.length - 1; i++) for (let j = 0; j < grid.length; j++) add(grid[j][i - 1], grid[j][i], xs[i], zs[j], xs[i], zs[j + 1], 'x')
  for (let j = 1; j < zs.length - 1; j++) for (let i = 0; i < grid[0].length; i++) add(grid[j - 1][i], grid[j][i], xs[i], zs[j], xs[i + 1], zs[j], 'z')
  return drops
}
