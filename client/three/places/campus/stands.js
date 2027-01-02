// East athletics. Plan from June 2025 NAIP, heights above datum from the Maricopa 3DEP returns.
// At Farrington the high returns are the solar roof. The much lower second returns are the seating.
import { line } from './ground.js'
import { gable } from './arts.js'
import { fieldHouse } from '../../../geo/facility-plans.js'
import { M, faces } from './kit.js'
import { courts, softball } from '../../../geo/east-courts.js'
import { elevation } from '../../../geo/navigation.js'

const steel = 0x969695,
  rim = 0xddd8cc,
  maroon = 0x77233e,
  gold = 0xeeb43c,
  frame = 0x4c4c50
const east = (x, z) => ({ a: [x, z], t: [0, -1], n: [1, 0] })
const north = (x, z) => ({ a: [x, z], t: [-1, 0], n: [0, -1] })

// Treads, aisles, the exposed end stringers and the guard at the back of a bank of seats.
// The origin is the left end of the lowest row, looking at the seats from the field.
function bank(k, e, width, depth, count, bottom, top, bays, colour) {
  const step = depth / count,
    rise = (top - bottom) / count,
    bay = width / bays
  for (let i = 0; i < count; i++) {
    const y = bottom + (i + 1) * rise,
      w = -(i + 0.5) * step
    k.on(e, width / 2, y - rise / 2, w, width, rise, step, i % 2 ? 0xb9b4aa : 0xc8c3ba, 'frltu')
    for (let j = 0; j < bays; j++) {
      const u = (j + 0.5) * bay
      k.on(e, u, y + 0.09, w - 0.04, bay - 0.74, 0.15, step * 0.64, colour, 'fbrlt')
      k.on(e, u, y + 0.22, w - step * 0.39, bay - 0.74, 0.27, 0.046, colour, 'fbrlt')
    }
  }
  k.on(e, width / 2, bottom / 2 - 0.18, -0.12, width, bottom + 0.36, 0.24, 0xb7afa3)
  for (let j = 0; j <= bays; j++) {
    const u = j * bay
    k.on(e, u, top / 2 + 0.19, -depth + 0.12, 0.11, top + 0.98, 0.14, steel, 'fbrl')
    for (let i = 0; i <= count; i += 4) k.on(e, u, bottom + rise * i + 0.29, -step * i, 0.045, 0.64, 0.045, frame)
    for (const delta of [-0.15, 0.62]) {
      const a = k.P(e, u, bottom + delta, 0)
      k.bar({ a: [a[0], a[2]], t: [-e.n[0], -e.n[1]], n: e.t }, 0, a[1], depth, top + delta, 0, delta < 0 ? 0.22 : 0.045, 0.075, frame, 'fbtu')
    }
  }
  for (const h of [0.24, 0.62]) k.on(e, width / 2, top + h, -depth + 0.12, width, 0.05, 0.06, steel, 'fbtu')
}

function sunDeck(k, x0, z0, x1, z1, cols, rows) {
  const dx = (x1 - x0) / cols,
    dz = (z1 - z0) / rows,
    y = 12.88 * M
  k.box((x0 + x1) / 2, y - 0.13, (z0 + z1) / 2, x1 - x0, 0.14, z1 - z0, steel)
  for (let j = 0; j < rows; j++) {
    const z = z0 + dz * j
    k.box((x0 + x1) / 2, y - 0.25, z + 0.16, x1 - x0, 0.22, 0.13, frame)
    for (let i = 0; i < cols; i++) {
      const x = x0 + dx * i + 0.04,
        r = x + dx - 0.08,
        b = z + dz - 0.09
      k.quad('paint', [x, y, b], [r, y, b], [r, y + 0.1, z], [x, y + 0.1, z], (i + j) % 3 ? 0x344b65 : 0x30465e)
    }
  }
}
function farrington(k, rows) {
  const hitting = k.tower(rows[900000043][0], () => ({ mat: 'ribbed', hex: 0xd5cdbf }), { main: 7.48 * M, tiers: [], parapet: { h: 0.18, hex: rim } })
  const west = hitting.edges.find((e) => faces(e) === 'W')
  k.entrance(west, west.l * 0.42, { wide: 3.5, high: 1.95, canopy: maroon })
  k.sign(west, west.l / 2, 3.32, 0.04, 8, 0.72, 'SUN DEVIL SOFTBALL', '#f6c258', '#77233e')
  for (const x of [1398.5, 1406.8]) for (const z of [670, 677.2]) k.post(x, z, hitting.main, 7.86, 0.11, steel)
  bank(k, east(1410, 710.4), 24.6, 10, 20, 0.55, 4.51, 5, maroon)
  bank(k, north(1432.5, 715), 17.6, 9.9, 20, 0.56, 4.51, 4, maroon)
  // The chamfered press box at the turn between the two stands.
  const press = [
    [1400, 710.4],
    [1410, 710.4],
    [1414.9, 715],
    [1414.9, 724.9],
    [1404.3, 724.9],
    [1400, 720.6],
  ]
  k.block(30421182, press, 7.3, () => ({ mat: 'block', hex: 0xbc9b84 }), { base: 0, parapet: { h: 0.18, hex: rim } })
  const cabin = [
    [1400, 713.8],
    [1406.5, 713.8],
    [1411.7, 718.9],
    [1411.7, 724.9],
    [1404.3, 724.9],
    [1400, 720.6],
  ]
  k.block(
    30421182,
    cabin,
    11.2,
    (e) =>
      e.i < 3
        ? [
            { h: 0.8, mat: 'panel', hex: rim },
            { h: 2.2, type: 'curtain', col: 1.2, frame },
            { mat: 'panel', hex: maroon },
          ]
        : { mat: 'ribbed', hex: rim },
    { base: 7.3 * M, parapet: { h: 0.2, hex: rim } },
  )
  const front = k.sides([press])[1]
  k.sign(front, front.l / 2, 3.8, 0.02, 5.7, 0.77, 'SUN DEVILS', '#ffc449', '#761b3c')
  for (const [e, l] of [
    [east(1412.55, 706.6), 19.7],
    [north(1433.1, 712.7), 16.5],
  ]) {
    k.on(e, l / 2, 0.24, -2.42, l, 1.55, 0.16, maroon, 'fbrlt')
    k.on(e, l / 2, 1.06, -1.24, l, 0.15, 2.65, maroon, 'fbrltu')
    k.on(e, l / 2, 0.22, -1.68, l, 0.23, 0.41, rim)
    for (let j = 0; j <= 4; j++) k.on(e, (l * j) / 4, 0.49, -0.08, 0.065, 1.11, 0.065, steel)
    k.sign(e, l / 2, 1.03, 0.11, 5, 0.36, 'ARIZONA STATE', '#ffcc51', '#761b3c')
  }
  sunDeck(k, 1397, 668.9, 1408.5, 684.3, 7, 8)
  sunDeck(k, 1397, 684.3, 1404.9, 721.5, 5, 18)
  sunDeck(k, 1397, 721.5, 1453.1, 729.4, 32, 4)
  for (const [x, z] of softball.posts) k.post(x, z, elevation(x, z) - 0.12, 7.87, 0.12, steel)
  for (const z of [686, 692, 698, 704, 710, 716]) {
    k.post(1401, z, -0.18, 7.86, 0.12, steel)
    k.box(1400.9, 7.61, z, 7.8, 0.27, 0.17, rim)
  }
  // Outfield padding follows the park boundary, opening at the sides of both dugouts.
  const { fence } = softball
  for (let i = 1; i < fence.length; i++) {
    const [x, z] = fence[i - 1],
      [u, v] = fence[i],
      l = Math.hypot(u - x, v - z),
      a = -Math.atan2(v - z, u - x)
    k.box((x + u) / 2, 0.34, (z + v) / 2, l + 0.05, 1.51, 0.1, maroon, a)
    k.box((x + u) / 2, 1.12, (z + v) / 2, l + 0.05, 0.055, 0.14, gold, a)
  }
  // Press-box and first-base light banks, and the board in left field.
  for (const [x, z, h] of [
    [1397.9, 703, 30],
    [1426.3, 727, 29.4],
    [1409, 681, 23.2],
    [1433.8, 670, 23],
    [1454, 689, 23.6],
    [1442.3, 718, 24.9],
  ]) {
    k.post(x, z, -0.5, h * M, 0.12, steel)
    for (let i = -2; i <= 2; i++) for (const j of [0, 1]) k.box(x + i * 0.39, h * M - 0.45 * j, z, 0.35, 0.34, 0.37, 0xe1dcd0)
  }
  k.box(1429, 3.05, 669.4, 9.1, 3.6, 0.41, frame)
  for (const x of [1426, 1432]) k.post(x, 669.4, -0.5, 2, 0.14, steel)
  const board = { a: [1429, 669.62], t: [1, 0], n: [0, 1] }
  k.sign(board, 0, 4.3, 0.02, 8.8, 0.87, 'FARRINGTON STADIUM', '#ffc449', '#741833')
  k.sign(board, 0, 2.65, 0.02, 8.8, 2.2, 'ASU    0     •     0    GUEST', '#f7e9ce', '#202529')
}

function whiteman(k, rows) {
  bank(k, east(1177.25, 727), 22.3, 6.98, 14, 0.2, 3.57, 4, 0xb3a899)
  const id = 30420690,
    tan = 0xcead91
  k.tower(rows[id][0], () => ({ mat: 'block', hex: tan }), { main: 3.9 * M, tiers: [], parapet: { h: 0.2, hex: maroon } })
  bank(k, east(1175.4, 753.6), 13.3, 6.3, 12, 2.6, 4.55, 3, maroon)
  // The white shade pitches up towards the courts. The lower end rooms have their own flat roofs.
  const a = 7.48 * M,
    b = 9.68 * M
  const q = [
    [1167.7, a, 753.9],
    [1176, b, 753.9],
    [1176, b, 740],
    [1167.7, a, 740],
  ]
  k.slope(q, 'panel', 0xf6f4ea)
  k.quad('paint', ...[...q].reverse().map(([x, y, z]) => [x, y - 0.065, z]), rim)
  for (const z of [740, 744.6, 749.2, 753.9]) {
    k.post(1167.95, z, 2.44, a, 0.065, frame)
    k.post(1175.35, z, 2.44, b - 0.1, 0.065, frame)
    k.bar({ a: [1167.7, z], t: [1, 0], n: [0, 1] }, 0, a - 0.12, 8.3, b - 0.12, 0, 0.17, 0.14, rim, 'fbtu')
  }
  const west = k.edges.find((e) => e.id === id && faces(e) === 'W' && e.l > 10)
  k.entrance(west, west.l / 2, { wide: 3.6, high: 1.78, canopy: maroon, deep: 0.96 })
  k.sign(west, west.l / 2, 2.06, 0.03, 6.6, 0.53, 'WHITEMAN TENNIS CENTER', '#ffd36b', '#782039')
  for (const [x, z] of courts) {
    const y = elevation(x, z)
    for (const u of [-3.94, 3.94]) k.post(x + u, z, y - 0.18, y + 0.68, 0.045, frame)
    k.box(x, y + 0.31, z, 7.9, 0.51, 0.025, 0x384144)
    k.box(x, y + 0.59, z, 7.92, 0.047, 0.04, rim)
  }
}
function soccer(k) {
  for (const [z, dir] of [
    [729, -1],
    [799, 1],
  ]) {
    const y = elevation(1504, z)
    for (const x of [1501.71, 1506.29]) {
      k.post(x, z, y - 0.24, y + 1.53, 0.046, rim)
      k.box(x, y + 1.53, z + 0.56 * dir, 0.068, 0.07, 1.17, rim)
      k.post(x, z + 1.1 * dir, y - 0.24, y + 1.53, 0.034, rim)
    }
    k.box(1504, y + 1.53, z, 4.66, 0.086, 0.086, rim)
  }
  bank(k, east(1478.55, 792.95), 56, 6.5, 13, 0.5, 3.74, 10, 0xafa99d)
  k.block(
    30421156,
    [
      [1471.6, 760.3],
      [1473.8, 760.3],
      [1473.8, 769],
      [1471.6, 769],
    ],
    6.23,
    (e) => (faces(e) === 'E' ? { type: 'curtain', frame, col: 1.2 } : { mat: 'panel', hex: rim }),
    { base: 3.34, parapet: { h: 0.12, hex: maroon } },
  )
  for (const z of [758.6, 770.8]) k.post(1472.4, z, -0.25, 3.7, 0.09, frame)
}

function packard(k, rows) {
  // The field was already cleared in the June 2025 photo. Its two banks of seats still join at 45 degrees.
  bank(k, east(1154, 551.6), 17.6, 11.6, 22, 0.78, 6.1, 4, 0xaba69c)
  bank(k, north(1179.2, 558.4), 18.2, 12.1, 22, 0.78, 6.1, 4, 0xbdb5a6)
  // Interpolate each aisle independently. The rear corners flare out to meet the straight bleachers.
  const aisles = [
    [
      [1161, 558.4],
      [1161, 570.5],
    ],
    [
      [1159.5, 556.94],
      [1154.1, 570.5],
    ],
    [
      [1155.5, 553.05],
      [1142.4, 559.3],
    ],
    [
      [1154, 551.6],
      [1142.4, 551.6],
    ],
  ]
  const at = (j, i) => aisles[j][0].map((s, axis) => s + ((aisles[j][1][axis] - s) * i) / 22)
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 3; j++) {
      const a = at(j, i),
        b = at(j + 1, i),
        c = at(j + 1, i + 1),
        d = at(j, i + 1),
        e = line(a, b)
      const y = 0.78 + ((i + 1) * 5.32) / 22,
        point = ([x, z]) => [x, y, z]
      k.face(e, 0, e.l, i ? y - 5.32 / 22 : -0.5, y, 'paint', 0xad9d88)
      k.slope([a, b, c, d].map(point), 'paint', 0xc3bdb3)
      const seat = line(at(j, i + 0.5), at(j + 1, i + 0.5))
      k.on(seat, seat.l / 2, y + 0.09, 0, seat.l - 0.68, 0.15, 0.31, 0xad9d86, 'fbrlt')
      k.on(seat, seat.l / 2, y + 0.22, -0.17, seat.l - 0.68, 0.27, 0.046, 0xad9d86, 'fbrlt')
    }
  const canopy = [
    [1142.3, 559.35],
    [1146.3, 555.7],
    [1157.9, 566.9],
    [1154.05, 570.54],
  ]
  // Only the narrow middle of the diagonal bank reaches the press booth.
  // The canopy drops across all three aisles toward the playing surface.
  const plane = (u, v, h) => [1142.3 + .725*u + .689*v, h*M, 559.35 + .689*u - .725*v]
  k.plate([plane(0, 0, 11.8), plane(0, 5.25, 7.75), plane(16.45, 5.25, 7.75), plane(16.45, 0, 11.8)], .14, 0xd4c6b8)
  const booth = [[2.55, .55], [2.55, 2.68], [14.08, 2.68], [14.08, .55]].map(([u,v]) => {
    const [x, , z] = plane(u,v,0)
    return [x,z]
  })
  k.block(
    900000040,
    booth,
    14.77,
    (e) =>
      e.i === 1
        ? [
            { h: 1.2, mat: 'panel', hex: maroon },
            { type: 'curtain', col: 1.4, frame, lines: [0.76] },
          ]
        : { mat: 'block', hex: 0xceb89c },
    { base: 6, parapet: { h: 0.3, hex: maroon } },
  )
  const entry = k.sides([canopy])[3]
  k.on(entry, entry.l / 2, 2.3, -1, entry.l, 4.9, 2, 0xb9ac99)
  k.on(entry, entry.l / 2, 4.8, 0.55, entry.l + 0.6, 0.35, 2.4, rim, 'fbrltu')
  k.sign(entry, entry.l / 2, 5.35, 1.28, 12, 0.92, 'PACKARD STADIUM', '#ffce52', '#77253a')
  const id = 900000055,
    room = k.tower(rows[id][0], () => ({ mat: 'ribbed', hex: 0xb7b7ad }), { main: 5.6 * M, tiers: [], parapet: { h: 0.05 } })
  gable(k, 1140.6, 519, 1149.6, 532.9, 'z', room.main, 1.28 * M, { tile: 0x879694, wall: rim, mat: 'panel' })
  const e = k.side(id, 270)
  k.entrance(e, e.l * 0.72, { wide: 2.5, high: 1.8, canopy: maroon })
  const tunnel = k.tower(rows[30420784][0], () => ({ mat: 'ribbed', hex: 0xb5beb6 }), { main: 4.31 * M, tiers: [], parapet: { h: 0.08 } })
  // The training tunnel has an asymmetric curved shell. Median section
  // heights from west to east, sampled across its full length in 3DEP.
  const section = [4.31, 4.49, 5.0, 5.39, 5.72, 5.98, 6.19, 6.31, 6.37, 6.32, 6.2, 6.01, 5.8, 5.57]
  const point = (i,z) => [1134.3+i, section[i]*M,z]
  for (let i=0; i<13; i++) {
    k.plate([point(i,481.4), point(i,504.8), point(i+1,504.8), point(i+1,481.4)], .055, 0x8f9e9d)
  }
  for (const edge of tunnel.edges) {
    if (Math.abs(edge.n[0]) > .8) {
      if (edge.n[0]>0) k.face(edge,0,edge.l,tunnel.main,5.57*M,'ribbed',0xb5beb6)
      continue
    }
    const profile = section.map((h,i) => [edge.t[0]>0 ? i : edge.l-i, h*M]).sort((a,b)=>b[0]-a[0])
    k.poly(edge, [[0,tunnel.main],[edge.l,tunnel.main],...profile], 'ribbed', 0xb5beb6)
  }
  const s = k.side(30420784, 180)
  for (const u of [3.5, 9.5]) k.face(s, u - 1.7, u + 1.7, tunnel.high, tunnel.main - 0.18, 'ribbed', 0x6b706c, 0.04)
  for (const [id, h, c] of [
    [900000046, 2.01, 0xb55f46],
    [900000047, 2.72, 0xe3dfcf],
  ]) {
    k.tower(rows[id][0], () => ({ mat: 'block', hex: 0xcbb7a4 }), { main: h * M, tiers: [], roof: c, parapet: { h: 0.2, hex: c } })
    const wall = k.side(id, 0)
    if (id === 900000047) {
      // The white building first appears after the laser survey. Its west
      // service strip and the concrete crosswalk on the south are open.
      for (const [x,z,w,d] of [[1150.5,580.2,1,.6],[1155.2,583.1,.55,2.1],[1155.4,587.4,.66,1.5]]) {
        k.box(x, h*M+.14, z, w, .28, d, 0xa5a8a5)
        k.box(x, h*M+.285, z, w*.79, .025, d*.78, 0x727774)
      }
    } else {
      k.box(1193.4, h*M+.018,573.51,8.91,.041,1.57,0xe7dcbd)
    }
    for (const f of [0.2, 0.8]) k.on(wall, wall.l * f, wall.y0 + 0.7, 0.03, 1.18, 1.4, 0.08, 0x5c5853)
  }
}

function track(k) {
  bank(k, east(1160.4, 680.5), 35.8, 19.6, 38, 0.24, 10.15, 6, 0xb6b6b3)
  // A steep sloping deck, with the press booth standing over the middle aisle.
  k.block(
    900000041,
    [
      [1140.5, 655],
      [1144, 655],
      [1144, 668.2],
      [1140.5, 668.2],
    ],
    19.55,
    (e) => (faces(e) === 'E' ? { type: 'curtain', col: 1.6, frame } : { mat: 'panel', hex: 0xe3dfd8 }),
    { base: 10.14, parapet: { h: 0.26, hex: maroon } },
  )
  k.on(east(1160.4, 680.5), 18, 0.51, 0.08, 35.8, 0.86, 0.26, maroon)
  k.sign(east(1160.4, 680.5), 18, 0.53, 0.22, 11, 0.78, 'SUN ANGEL STADIUM', '#ffcf51', '#761c3d')
  for (const z of [646.3, 659, 677]) {
    k.post(1141, z, -0.5, 13, 0.12, steel)
    for (let i = -2; i <= 2; i++) k.box(1141, 13, z + i * 0.4, 0.34, 0.46, 0.38, rim)
  }
}
function athletes(k, rows) {
  // The north end of the football stadium rises out of the hillside under the video board.
  const id = 900000042,
    brick = 0xa86752
  const b = k.tower(
    rows[id][0],
    (e) =>
      faces(e) === 'N'
        ? [
            { h: 4.9, mat: 'brick', hex: brick },
            { type: 'curtain', rows: 2, lines: [0.7], frame: 0x464241, col: 1.64, spandrel: { h: 1.02, mat: 'panel', hex: 0x746c63 } },
          ]
        : { mat: 'block', hex: 0xb4a290 },
    { base: 1.85 * M, main: 16.79 * M, tiers: [], parapet: { h: 0.34, hex: rim }, roof: 0xd9d6cd },
  )
  const e = b.edges[0]
  for (let i = 0; i <= 14; i++) k.on(e, (e.l * i) / 14, 5.75, 0.17, 0.36, 9.55, 0.42, rim)
  k.entrance(e, e.l * 0.47, { high: 2.85, wide: 6.2, canopy: 0x756655, deep: 1.6 })
  k.sign(e, e.l * 0.47, 3.51, 1.63, 9.15, 0.76, 'SUN DEVIL FOOTBALL', '#ffc644', '#762038')
  for (const x of [-17.55, 9.05]) {
    const rimPlan = [
      [x, -90.75],
      [x + 8.25, -90.75],
      [x + 8.25, -70.8],
      [x, -70.8],
    ].map((p) => fieldHouse(...p))
    k.block(id, rimPlan, 20.91, () => ({ mat: 'ribbed', hex: 0x8e7b73 }), { base: b.main, roof: 0x917f76, parapet: { h: 0.22, hex: frame } })
    for (const z of [-90, -87, -84]) {
      const [u, v] = fieldHouse(x + 3, z)
      k.box(u, 13.3, v, 3, 0.5, 1.6, 0xbdbab3, -0.244)
    }
  }
}

export const buildings = [
  {
    ids: [900000040, 900000046, 900000047, 900000055, 30420784],
    name: 'Packard Stadium and batting tunnels',
    match: 'approximate',
    refs: ['https://cronkitenews.azpbs.org/2026/12/03/iconic-asu-sports-venues-could-soon-be-bulldozed-into-history/'],
    build: packard,
  },
  {
    ids: [900000041],
    name: 'Sun Angel Stadium',
    match: 'approximate',
    refs: ['https://news.asu.edu/20201228-arizona-state-tracks-sun-angel-stadium-set-receive-new-halos'],
    build: track,
  },
  { ids: [900000042], name: 'Student Athlete Facility', match: 'approximate', refs: [], build: athletes },
  {
    ids: [30421182, 900000043],
    name: 'Farrington Softball Stadium',
    match: 'matched',
    refs: ['https://thesundevils.com/facilities-venues/alberta-b-farrington-softball-stadium'],
    build: farrington,
  },
  {
    ids: [30420690, 30420695],
    name: 'Whiteman Tennis Center',
    match: 'matched',
    refs: ['https://thesundevils.com/facilities-venues/whiteman-tennis-center'],
    build: whiteman,
  },
  { ids: [30421156], name: 'Soccer grandstand', match: 'approximate', refs: [], build: soccer },
]
