// Supplementary ASU footprints. Survey frame: x east, z south, metre heights above the 355 m datum.
// Use the occupied footprint for collision. Open pavilions have only their benches, walls and piers.
const rect = (l, t, r, b) => [
  [l, t],
  [r, t],
  [r, b],
  [l, b],
]
export const fieldHouse = (x, z) => [885.46 + 0.97038 * x - 0.24159 * z, 635.74 + 0.24159 * x + 0.97038 * z]
export const sky = (x, z) => [1196.18 + 0.9823 * x - 0.1874 * z, 1125.55 + 0.1874 * x + 0.9823 * z]
// ASU design dimensions, 90 ft frame and 45 ft plate with a 15 ft square aperture.
export const skySide = (90 * 0.3048) / 1.6
export const skyCorners = rect(-skySide / 2, -skySide / 2, skySide / 2, skySide / 2).map((p) => sky(...p))
export const skyWalls = [
  [-4, -4, 4, -3.75],
  [-4, 3.75, 4, 4],
  [-4, -3.75, -3.75, -0.95],
  [-4, 0.95, -3.75, 3.75],
  [3.75, -3.75, 4, -0.95],
  [3.75, 0.95, 4, 3.75],
]
export const arborPiers = [
  [1019, 700.6],
  [1018.9, 704.5],
  [1026.3, 711.6],
  [1029, 706.9],
  [1029.7, 702.2],
  [1028.8, 697.2],
]
export const vistaPiers = [
  [1050.1, 1544.5],
  [1056.8, 1544.5],
  [1050.1, 1550.2],
  [1056.8, 1550.2],
]
// ASU's four outdoor classrooms. Each 16 ft bay is open on all sides.
// The small gaps between the groups along Palm Walk are real. Heights are from 3DEP.
export const outdoorRooms = [
  [
    56,
    'Interdisciplinary A Outdoor Room',
    4.33,
    [
      [728.7, 1252.75],
      [728.7, 1255.95],
      [731.9, 1255.95],
    ],
  ],
  [
    57,
    'Mesquite Outdoor Room',
    5.24,
    [
      [1075.4, 1350.75],
      [1078.6, 1353.95],
      [1081.8, 1353.95],
      [1085, 1350.75],
    ],
  ],
  [
    58,
    'Schwada Outdoor Room',
    5.72,
    [
      [1021.95, 1176.85],
      [1021.95, 1180.05],
      [1018.75, 1180.05],
    ],
  ],
  [
    59,
    'Physical Sciences C Outdoor Room',
    5.27,
    [
      [885.95, 988.93],
      [885.95, 992.13],
      [885.95, 997.05],
      [885.95, 1002.1],
    ],
  ],
].map(([id, name, h, centres]) => ({ id: 900000000 + id, name, h, centres }))
export const studyBays = outdoorRooms.flatMap(({ centres }) => centres.map(([x, z]) => [x - 1.6, z - 1.6, x + 1.6, z + 1.6]))
export const roomPosts = [
  ...new Map(studyBays.flatMap(([l, t, r, b]) => rect(l, t, r, b)).map(([x, z]) => [[x.toFixed(2), z.toFixed(2)].join(), [x, z]])).values(),
]
// Synthetic IDs follow additions.js and never reuse an OSM index. Last number is relative height in metres.
const plans = [
  [
    40,
    'Packard Stadium',
    [
      [1142.4, 534],
      [1154, 534],
      [1154, 551.6],
      [1161, 558.4],
      [1179.2, 558.4],
      [1179.2, 570.5],
      [1154.1, 570.5],
      [1142.4, 559.3],
    ],
    10.6,
  ],
  [
    41,
    'Sun Angel Stadium',
    [
      [1141, 644.7],
      [1160.4, 644.7],
      [1160.4, 680.6],
      [1140.5, 680.6],
    ],
    17.1,
  ],
  [42, 'Student Athlete Facility', rect(-20, -102.8, 26.7, -67.6).map((p) => fieldHouse(...p)), 15.2],
  [43, 'Bro Softball Hitting Facility', rect(1397.6, 669.2, 1407.8, 680.2), 7.6],
  [44, 'Recreation Storage Building', rect(1613.3, 690.2, 1622.2, 695.2), 4.6],
  [45, 'Recreation and Sports Fields Restroom', rect(1703.7, 705.7, 1712, 712.8), 4.5],
  [46, 'Packard Stadium Shed', rect(1188.9, 570.9, 1197.9, 574.4), 2.8],
  [47, 'Locker Annex', rect(1142.4, 578.55, 1159.1, 593.55), 3.2],
  [48, 'South Storage', rect(1273.4, 605.16, 1279.25, 607.76), 2.9],
  [
    49,
    'Stadium Ice Production',
    [
      [847.5, 513.4],
      [863.1, 516.1],
      [862, 519.9],
      [846.6, 517.1],
    ],
    4,
  ],
  [50, 'Agricultural Chemical Storage', [[1138.02, 1681.28], [1141.83, 1684.87], [1140.75, 1686.02], [1136.94, 1682.43]], 2.8],
  [51, 'Vista del Sol Trash Compaction', rect(1082.6, 1684.2, 1087.3, 1687.1), 2.6],
  [52, 'Thermal Energy Storage', rect(908.7, 1255, 910.3, 1261.4), 3.3],
  [53, 'Skyspace Ramada', rect(-4.35, -4.35, 4.35, 4.35).map((p) => sky(...p)), 5.1],
  [54, 'Vista del Sol Pavilion', rect(1049.6, 1544.1, 1057.1, 1550.6), 3.8],
  [55, 'Packard clubhouse', rect(1140.6, 519, 1149.6, 532.9), 7.3],
  // Completed after the laser survey. South of Mill Avenue student housing in the June 2025 photo.
  [60, 'Tempe District Utility Plant', rect(531.65, 1126.45, 555.75, 1139.2), 13.35],
]
export const facilityRows = plans.map(([id, name, ring, h]) => [900000000 + id, [ring], h / 1.6, name, '', false])
for (const { id, name, centres } of outdoorRooms)
  for (const [x, z] of centres) facilityRows.push([id, [rect(x - 1.6, z - 1.6, x + 1.6, z + 1.6)], 3.65 / 1.6, name, '', false])
export const openRoofs = new Set([900000053, 900000054, ...outdoorRooms.map((r) => r.id)])
// Narrow, open-sided transit shelters along University, Rural and Apache.
// Width, depth and facing come from the curb and mapped roof. The street prop list has no duplicate canopies here.
export const stops = [
  [1019539906, 1209.87, 929.37, 3.5, 1.6, 'S'],
  [1019578754, 1239.35, 1417.82, 3.45, 1.66, 'E'],
  [1096226859, 732.25, 1439.42, 3.5, 1.77, 'S'],
  [1096226861, 968.25, 1436.7, 3.42, 1.81, 'S'],
  [1125305137, 778.73, 955.64, 1.96, 0.95, 'N'],
  [1125305138, 775.31, 955.68, 1.96, 0.95, 'N'],
].map(([id, x, z, w, d, side]) => {
  const n = side === 'E' ? [1, 0] : [0, side === 'S' ? 1 : -1]
  return { id, a: [x, z], w, d, n, t: [n[1], -n[0]] }
})
export const novusPosts = [
  [1191.4, 796.4],
  [1191.4, 819.6],
]
// Mill Avenue frontage in map coordinates. The arcade kit uses metres for column sizes.
export const gatewayArcade = {
  west: 469.3, north: 1059.6, south: 1131, inset: 1.3,
  column: { every: 12.7, w: 0.8, d: 1.25 }, post: [468.8, 1094.6],
}
// In map units along the campus-facing edge of Mill Avenue Student Housing.
export const millPortal = { north: 1100.7, south: 1109.3, depth: 3 }
export const stauffer = {
  lobby: rect(631.2, 1079.6, 641, 1099.6),
  piers: [
    ...[629.4, 634.1, 638.8, 642.8].flatMap((x) => [1077.9, 1101.4].map((z) => [x, z, 0.5, 0.9])),
    ...[1084, 1090, 1096].flatMap((z) => [629.4, 642.8].map((x) => [x, z, 0.9, 0.5])),
  ],
}
export function adjustOutlines(geo) {
  // The east end of band storage is an open yard in both the laser survey and June 2025 aerial.
  const band = geo.solids.findIndex(([r]) => r.some(([x, z]) => Math.hypot(x - 1388.22, z - 691.26) < 0.3))
  if (band < 0) throw Error('Band storage yard missing')
  geo.buildings.find(([id]) => id === 30421132)[1] = [rect(1369.27, 691.26, 1383.2, 701.19)]
  geo.solids.splice(band, 1, [rect(1369.08, 691.07, 1383.39, 701.38)])
  // The narrow east wall has a pedestrian gap across from the apron.
  for (const [l,t,r,b] of [[1383.2,690.61,1388.21,690.89], [1383.2,701.12,1388.21,701.42],
    [1387.94,690.89,1388.23,698.03], [1387.94,699.55,1388.23,701.12]]) {
    geo.solids.push([rect(l - .15, t - .15, r + .15, b + .15)])
  }
  // A detached utility block sits across the paved apron from the storage building at field 184.
  geo.solids.push([rect(1619.03, 697.63, 1621.67, 701.17)])
  // Stauffer A stands on columns. The borrowed footprint is the upper floor.
  const sta = geo.solids.findIndex(([r]) => r.some(([x, z]) => Math.hypot(x - 643.65, z - 1101.94) < 0.35))
  if (sta < 0) throw Error('Missing Stauffer outline')
  geo.solids.splice(
    sta,
    1,
    [rect(597.9, 1079.2, 625.58, 1106.8)],
    [rect(625.25, 1079.8, 628.95, 1101.6)],
    [stauffer.lobby],
    [Array.from({ length: 24 }, (_, i) => [632.6 + 1.85 * Math.cos((i * Math.PI) / 12), 1099 + 1.85 * Math.sin((i * Math.PI) / 12)])],
  )
  for (const [x, z, w, d] of stauffer.piers) geo.solids.push([rect(x - w / 2 - 0.13, z - d / 2 - 0.13, x + w / 2 + 0.13, z + d / 2 + 0.13)])
  for (const {
    a: [x, z],
    w,
    d,
    n: [u, v],
  } of stops) {
    const index = geo.solids.findIndex(
      ([ring]) => ring.length === 8 && ring.every(([a, b]) => Math.abs(a - x) < (u ? d : w) / 2 + 0.3 && Math.abs(b - z) < (u ? w : d) / 2 + 0.3),
    )
    if (index < 0) throw Error('Missing transit shelter at ' + [x, z])
    const cx = x - u * d * 0.23,
      cz = z - v * d * 0.23,
      dx = u ? 0.34 : w / 2 - 0.08,
      dz = u ? w / 2 - 0.08 : 0.34
    geo.solids[index] = [rect(cx - dx, cz - dz, cx + dx, cz + dz)]
  }
  // Gateway and the adjoining parking structure share one exterior solid.
  // Set back only the western storefront and keep the columns solid.
  const gateway = geo.solids.find(([r]) => r.some(([x, z]) => Math.hypot(x - 468.98, z - 1131.13) < 0.3))
  const gate = gatewayArcade, glass = gate.west + gate.inset / geo.unit
  const edge = gateway[0].findIndex(([x, z]) => Math.abs(x - 468.59) < 0.1 && Math.abs(z - 1057.88) < 0.1)
  if (edge < 0) throw Error('Missing University Gateway outline')
  gateway[0].splice(edge + 1, 0,
    [gate.west - 0.19, gate.north - 0.19], [glass - 0.19, gate.north - 0.19],
    [glass - 0.19, gate.south - 0.19], [gate.west - 0.19, gate.south - 0.19],
  )
  const count = Math.round(((gate.south - gate.north) * geo.unit) / gate.column.every)
  const radius = gate.column.w / geo.unit / 2
  for (let i = 0; i <= count; i++) {
    const z = Math.min(gate.south - radius, Math.max(gate.north + radius, gate.north + (i * (gate.south - gate.north)) / count))
    geo.solids.push([rect(gate.west - 0.19, z - radius - 0.19, gate.west + gate.column.d / geo.unit + 0.19, z + radius + 0.19)])
  }
  geo.solids.push([rect(gate.post[0] - 0.5, gate.post[1] - 0.5, gate.post[0] + 0.5, gate.post[1] + 0.5)])
  // Separate the two buildings that were grouped into the new Mill Avenue housing block.
  const residence = geo.buildings.find(([id]) => id === 1327767001)
  const solid = geo.solids.find(([r]) => r.some(([x, z]) => Math.hypot(x - 554.37, z - 1133.42) < 0.3))
  for (const ring of [residence[1][0], solid[0]]) {
    for (const point of ring) if (point[1] > 1126.45) point[1] -= 6.97
  }
  // The upper wing extends over the portal. Walk up to the recessed glass
  // while keeping the same clearance from its jambs as from the outer wall.
  const [se, ne] = residence[1][0]
  const east = (z) => se[0] + ((z - se[1]) * (ne[0] - se[0])) / (ne[1] - se[1]) + 0.19
  const { north, south, depth } = millPortal
  const opening = solid[0].findIndex(([x, z]) => x > se[0] && Math.abs(z - se[1]) < 0.01)
  if (opening < 0) throw Error('Missing Mill Avenue hall east wall')
  solid[0].splice(opening + 1, 0,
    [east(south), south - 0.19], [east(south) - depth, south - 0.19],
    [east(north) - depth, north + 0.19], [east(north), north + 0.19],
  )
  // The old polygon at Desert Arboretum Park is the outline of a roof, not a closed building.
  const at = geo.solids.findIndex(([r]) => r.some(([x, z]) => Math.hypot(x - 1027.92, z - 711.86) < 0.4))
  if (at < 0) throw Error('Desert Arboretum outline missing')
  geo.solids.splice(at, 1)
  const post = (x, z, r) => geo.solids.push([rect(x - r, z - r, x + r, z + r)])
  for (const [x, z] of novusPosts) post(x, z, 0.22)
  for (const z of [802, 806, 810, 814]) geo.solids.push([rect(1191.72, z - 1.35, 1192.28, z + 1.35)])
  for (const [x, z] of roomPosts) post(x, z, 0.16)
  for (const { centres } of outdoorRooms)
    for (const [x, z] of centres) {
      // Desk and chair group on one side of the centre aisle.
      geo.solids.push([rect(x - 0.65, z + 0.25, x + 0.65, z + 1.14)])
    }
  for (const [x, z] of skyCorners) post(x, z, 0.2)
  for (const [x, z] of arborPiers) post(x, z, 0.35)
  for (const [x, z] of vistaPiers) post(x, z, 0.18)
  for (const [l, t, r, b] of skyWalls) {
    const dx = l === -4 && r === 4 ? 0 : 0.32,
      dz = dx ? 0 : 0.32
    geo.solids.push([rect(l - dx, t - dz, r + dx, b + dz).map((p) => sky(...p))])
  }
}
