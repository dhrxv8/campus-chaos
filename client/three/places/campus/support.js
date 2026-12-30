// Roof levels are metres above the 355 m survey datum. See docs/TEMPE-SUPPORT.md for exterior evidence.
import { elevation } from '../../../geo/navigation.js'
import { M, course, faces, sheet } from './kit.js'
import { hip } from './mill.js'
const bone = 0xe0d9c6,
  cream = 0xf1eee2,
  gray = 0x8f9998,
  bronze = 0x595450
const flush = { h: 0.05, w: 0.14, hex: bone }
const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
const pad = (k, x0, z0, x1, z1, hex) =>
  k.slope(rect(x0, z0, x1, z1).map(([x, z]) => [x, elevation(x, z) + 0.027, z]), 'paint', hex)
const vent = (k, x, z, top, width = 0.72, depth = width, height = 0.3) => {
  k.box(x, (top + height / 2) * M, z, width, height * M, depth, gray)
  k.box(x, (top + height) * M, z, width + 0.08, 0.04, depth + 0.08, 0xb1b3aa, 0, 'frltu')
}
const roller = (k, e, f, w = 2.5, h = 2.08, c = gray) => {
  const u = f * e.l,
    y = e.y0,
    top = Math.min(e.y1 - 0.1, y + h)
  k.on(e, u, (y + top) / 2, 0.04, w + 0.12, top - y + 0.09, 0.1, bronze)
  k.face(e, u - w / 2, u + w / 2, y, top, 'ribbed', c, 0.1)
  for (let i = 1; i <= 5; i++) k.on(e, u, y + ((top - y) * i) / 6, 0.11, w, 0.023, 0.026, 0x6e7373, 'f')
}
const entry = (k, e, f, c = bronze) => {
  const u = e.l * f
  k.on(e, u, e.y0 + 0.68, 0.035, 0.78, 1.4, 0.09, c)
  k.on(e, u + 0.27, e.y0 + 0.7, 0.094, 0.04, 0.16, 0.04, cream)
  k.on(e, u, e.y0 + 1.49, 0.14, 1.03, 0.056, 0.32, gray)
}
function labs(k, rows) {
  const id = 1078715156
  const body = k.tower(
    rows[id][0],
    (e) =>
      faces(e) === 'W'
        ? [
            { h: 3.66, mat: 'block', hex: bone },
            { type: 'open', rows: 1, mat: 'panel', hex: cream, bay: 5.9, win: { w: 2.85, h: 1, sill: 0.36, frame: bronze, in: 0.15 } },
          ]
        : { mat: 'panel', hex: bone },
    { main: 9.49 * M, tiers: [], roof: cream, parapet: { h: 0.37, hex: bone } },
  )
  const west = k.side(id, 270)
  for (const f of [0.23, 0.43, 0.63]) roller(k, west, f, 2.56, 2.14)
  entry(k, west, 0.86)
  k.sign(west, 0.86 * west.l, west.y0 + 1.81, 0.08, 3.46, 0.4, 'RESEARCH SUPPORT', '#fff7ec', '#71302c')
  const east = k.side(id, 90)
  k.on(east, east.l * 0.44, 7.39 * M, 1.23, 28.7, 0.14, 2.54, 0xb5ada2, 'fbrltu')
  for (let j = 0; j < 7; j++) k.on(east, east.l * 0.44 + (j - 3) * 4.6, (7.39 * M + body.high) / 2, 2.3, 0.1, 7.39 * M - body.high, 0.1, gray, 'fbrl')
  for (const [x, z, height] of [
    [1108.3, 961.5, 0.67], [1114, 961.5, 0.72], [1107.5, 964.1, 0.5],
    [1112.2, 968.1, 0.83], [1110.7, 976.1, 0.92], [1115.2, 976.9, 0.74],
    [1110.5, 982.9, 0.85], [1115.4, 983.3, 0.87],
  ]) vent(k, x, z, body.main / M, 0.79, 0.83, height)
  // A short, higher box caps the north end of the narrow east roof strip.
  k.box(1117.75, 7.36 * M, 959.2, 1.78, 3.42 * M, 4.7, 0xe0dfd4)
}
function istb(k, rows) {
  const id = 30407161
  const b = k.tower(rows[id][0], () => ({ mat: 'block', hex: 0xc6b297 }), { main: 7.04 * M, tiers: [], parapet: flush })
  const roofAt = (z) => 7.07 + (995.85 - z) * 0.073
  const q = rect(1060.36, 982.7, 1077.5, 995.85).reverse().map(([x, z]) => [x, roofAt(z) * M, z])
  k.plate(q, 0.075, cream)
  for (const [x, z, width, h] of [
    [1063.3, 991, 0.51, 0.35], [1068.9, 991.1, 0.72, 0.72], [1074.6, 991, 0.62, 0.5],
    [1069, 985.35, 0.63, 0.65], [1067.8, 989.05, 0.47, 0.27],
  ]) vent(k, x, z, roofAt(z), width, width, h)
  for (const e of b.edges) {
    const y = (z) => roofAt(z) * M
    k.poly(
      e,
      [
        [0, b.main - 0.05],
        [e.l, b.main - 0.05],
        [e.l, y(e.d[1])],
        [0, y(e.a[1])],
      ],
      'panel',
      bone,
    )
    if (faces(e) === 'S') {
      entry(k, e, 0.19)
      roller(k, e, 0.69, 3.2, 2.5)
    }
    if (faces(e) === 'W') for (const u of [0.26, 0.53, 0.8]) k.on(e, u * e.l, b.high + 2.09, 0.04, 1.96, 0.5, 0.11, bronze)
  }
}
function brixRoof(k, x0, z0, x1, z1, y, rise) {
  const across = x1 - x0 < z1 - z0
  const h = Math.min(x1 - x0, z1 - z0) / 2
  const [nw, ne, se, sw] = rect(x0, z0, x1, z1).map(([x, z]) => [x, y, z])
  const a = [x0 + h, y + rise, z0 + h], b = [across ? x0 + h : x1 - h, y + rise, across ? z1 - h : z0 + h]
  for (const face of [[nw, ne, ...(across ? [a] : [b, a])], [ne, se, ...(across ? [b, a] : [b])],
    [se, sw, ...(across ? [b] : [a, b])], [sw, nw, ...(across ? [a, b] : [a])]]) {
    k.slope(face, 'brixshingle', 0xa7806d)
  }
}

let brixShingles
function brix(k, rows) {
  brixShingles ??= sheet('brixshingle', 2, course(5, 13, 2, 36), { roughness: 0.97 })
  const railing = 0x6e5141, deck = 0xb0a498
  for (const [id, x, z, u, v, eave, bearing] of [
    [958942920, 1411.3, 1652, 1420, 1679.69, 7.82, 270],
    [958942921, 1371.31, 1677.75, 1398.86, 1686.21, 7.65, 180],
  ]) {
    const gallery = bearing === 270 ? 'W' : 'S'
    const b = k.tower(
      rows[id][0],
      (e) => ({
        type: 'open', mat: 'stucco', hex: faces(e) === gallery ? 0xb2ae9f : 0xa8a6a0,
        rows: 2, count: e.l > 20 ? 9 : 2, margin: 1,
        win: { w: faces(e) === gallery ? 1.48 : 1.86, h: 1.37, sill: 0.67, in: 0.15, cols: 2, frame: 0xe2e0d7 },
      }),
      { main: eave * M, tiers: [], parapet: flush },
    )
    brixRoof(k, x - 0.26, z - 0.26, u + 0.26, v + 0.26, b.main, 1.64 * M)
    for (const edge of b.edges) k.on(edge, edge.l / 2, b.main, 0.15, edge.l + 0.51, 0.12, 0.25, 0x6c5649, 'frltu')
    const e = k.side(id, bearing), landing = b.high + 1.69
    const bay = e.l / 9
    k.on(e, e.l / 2, landing - 0.08, 0.67, e.l, 0.16, 1.34, deck, 'fbrltu')
    for (const y of [landing + 0.07, landing + 0.69])
      k.on(e, e.l / 2, y, 1.29, e.l, 0.055, 0.073, railing, 'fbrltu')
    for (let i = 0; i < 9; i++) {
      const f = (i + 0.22) / 9
      entry(k, e, f, 0x575554)
      k.on(e, f * e.l, landing + 0.7, 0.041, 0.68, 1.37, 0.09, 0x4f4d4b)
      k.on(e, (i + 0.5) * bay, b.high + 0.12, 0.61, bay - 0.05, 0.13, 1.21, deck, 'fbrltu')
      for (let j = 1; j < 10; j++)
        k.on(e, (i + j / 10) * bay, landing + 0.37, 1.29, 0.041, 0.56, 0.043, railing, 'fb')
    }
    for (let i = 0; i <= 9; i++)
      k.on(e, i * bay, b.high + 1.57, 1.29, 0.105, 3.14, 0.12, railing, 'fbrl')
  }
}

function hobbs(k, rows) {
  const b = k.tower(
    rows[1249661962][0],
    (e) =>
      e.l > 3
        ? { type: 'open', mat: 'stucco', hex: cream, rows: 1, bay: 3.14, win: { sill: 0.8, h: 1.4, w: 1.3, frame: gray } }
        : { mat: 'stucco', hex: cream },
    { main: 3.07 * M, tiers: [], parapet: flush, roof: cream },
  )
  hip(k, 1270, 594.82, 1284, 601.3, b.main, 1.86 * M, 0x696e6c)
  hip(k, 1269.24, 597.19, 1273.94, 601.37, b.main, 0.65 * M, 0xe8e7df)
  hip(k, 1273.6, 592.51, 1279.54, 597.1, b.main, 0.54 * M, 0xedece5)
  hip(k, 1274.37, 600, 1280.5, 604.5, b.main, 0.35 * M, 0xe3e4dc)
  vent(k, 1276.6, 594.8, 3.39, 0.56, 0.61, 0.26)
  vent(k, 1277.7, 602.3, 3.38, 0.58, 0.62, 0.29)
  entry(k, k.side(b.id, 180), 0.45)
  // Older returns continue east into the yard. The 2025 roof ends west of that area.
  const storage = k.tower(rows[900000048][0], () => ({ mat: 'ribbed', hex: 0xb9c3bd }),
    { main: 2.63 * M, tiers: [], roof: 0xb9c9c8, parapet: flush })
  roller(k, k.side(storage.id, 180), 0.46, 2.29, 1.34, 0x7b8989)
}

function recreation(k, rows) {
  const rest = 900000045, store = 900000044, roof = 0x72797c
  const walls = () => ({ mat: 'block', hex: 0xbda68e })
  const wash = k.tower(rows[rest][0], walls, { main: 4.10 * M, tiers: [], parapet: flush, roof })
  hip(k, 1703.36, 705.44, 1712.29, 713.03, wash.main, 1.07 * M, roof)
  const s = k.side(rest, 180)
  for (const [f, name] of [[0.27, 'RESTROOMS'], [0.73, 'RESTROOMS']]) {
    entry(k, s, f, 0x565858)
    k.sign(s, s.l * f, s.y0 + 1.72, 0.063, 1.23, 0.18, name, '#f2eee2', '#555552')
  }
  pad(k, 1702.68, 704.62, 1703.7, 714.27, 0xd0c4a6)
  pad(k, 1703.7, 704.62, 1712.18, 705.7, 0xd0c4a6)
  pad(k, 1703.7, 712.8, 1712.18, 714.27, 0xd0c4a6)

  const shed = k.tower(rows[store][0], walls, { main: 4.03 * M, tiers: [], parapet: flush, roof })
  hip(k, 1612.93, 689.9, 1622.54, 695.58, shed.main, 1.16 * M, roof)
  const loading = k.side(store, 180)
  roller(k, loading, 0.42, 3.43, 1.69)
  entry(k, loading, 0.84)
  pad(k, 1614.97, 695.24, 1622.18, 702.04, 0xb6ab95)
  k.block(-900000044, rect(1619.2, 697.8, 1621.5, 701), 3.47,
    () => ({ mat: 'ribbed', hex: 0xc2bdb0 }), { roof: cream, parapet: flush })
}

function band(k, rows) {
  const id = 30421132
  const b = k.tower(rows[id][0], () => ({ mat: 'block', hex: 0xb19882 }),
    { main: 3.03 * M, tiers: [], parapet: { h: 0.15, hex: bone }, roof: 0xc6bea5 })
  const e = k.side(id, 90), s = k.side(id, 180)
  for (const f of [0.25, 0.73]) entry(k, e, f, 0x783c37)
  for (let i = 0; i < 4; i++) k.on(s, (s.l * (i + 0.5)) / 4, b.high + 1.34, 0.04, 1.33, 0.35, 0.064, bronze)
  roller(k, k.side(id, 0), 0.4, 3.2, 1.57)
  vent(k, 1374.75, 698.95, 3.03, 0.57, 0.48, 0.45)
  pad(k, 1383.2, 691.31, 1388.23, 701.16, 0xb6a087)
  // Low walls enclose three sides of the open yard. Keep the east-side gate opening clear.
  for (const [i, bounds] of [
    [1383.2, 690.61, 1388.21, 690.89], [1383.2, 701.12, 1388.21, 701.42],
    [1387.94, 690.89, 1388.23, 698.03], [1387.94, 699.55, 1388.23, 701.12],
  ].entries()) k.block(-30421132 - i, rect(...bounds), 2.57, () => ({ mat: 'block', hex: 0xb4a18a }),
    { roof: 0xc5b69e, parapet: { h: 0.06, w: 0.16, hex: 0xc5b69e } })
}

function yard(k, rows) {
  const id = 30421300
  const b = k.tower(rows[id][0], () => ({ mat: 'ribbed', hex: 0xb9b5aa }), { main: 4.85 * M, tiers: [], roof: 0xb5b7aa, parapet: flush })
  const e = k.side(id, 180)
  for (let i = 0; i < 9; i++) roller(k, e, (i + 0.5) / 9, 3.27, 2.33, i % 3 ? 0xc0c1b7 : 0xa7aaa1)
  for (const [x, z, w, d, h] of [
    [1436.8, 606.8, 0.88, 0.96, 0.7], [1441.6, 607.9, 0.5, 0.52, 0.47],
    [1446.1, 605.45, 0.29, 0.39, 0.28], [1469.3, 608.05, 0.75, 0.63, 0.71],
  ]) vent(k, x, z, b.main / M, w, d, h)
  pad(k, 1434.62, 610.32, 1472.05, 612.27, 0xbdb1a0)
}

function waste(k, rows) {
  const b = k.tower(
    rows[942159627][0],
    (e) =>
      faces(e) === 'W'
        ? { type: 'open', mat: 'block', hex: bone, rows: 1, count: 4, win: { w: 1.8, h: 1.46, sill: 1.1, in: 0.14 } }
        : { mat: 'block', hex: bone },
    { main: 6.49 * M, tiers: [], parapet: { h: 0.12, w: 0.25, hex: gray }, roof: 0xc2c7be },
  )
  const e = k.side(b.id, 0)
  k.entrance(e, e.l / 2, { high: 1.87, wide: 2.65, deep: 0.9, canopy: 0x5c7264 })
  k.sign(e, e.l / 2, e.y0 + 2.28, 0.03, 3.38, 0.42, 'ZERO WASTE', '#e7efe5', '#3b6151')
  pad(k, 1389.15, 1649.04, 1396.06, 1650.7, 0xbfb3a1)
  const east = k.side(b.id, 90)
  roller(k, east, 0.29)
  k.on(east, east.l * 0.41, east.y0 + 0.88, 0.052, 0.5, 0.38, 0.12, 0x777c73)
}
function ice(k, rows) {
  const id = 900000049
  k.tower(rows[id][0], () => ({ mat: 'panel', hex: bone }), { base: 1.83 * M, main: 5.65 * M, tiers: [], parapet: flush, roof: cream })
  const n = k.side(id, 0)
  for (const f of [0.23, 0.56, 0.79]) {
    const [x, , z] = k.P(n, f * n.l, 0, 0.34)
    roller(k, { ...n, y0: Math.max(n.y0, elevation(x, z) - 0.04) }, f, 2.66, 2.06, 0x8c9999)
  }
  k.on(n, n.l / 2, n.y1 - 0.06, 0.029, n.l, 0.11, 0.08, 0xa5aaa2, 'f')
}

function chemicalStore(k, rows) {
  const b = k.tower(rows[900000050][0], () => ({ mat: 'ribbed', hex: 0xbfc2b9 }),
    { main: 4.74 * M, tiers: [], parapet: flush, roof: 0xe4e7dc })
  const shortEnd = b.edges.find((e) => e.l < 2 && e.n[1] < 0)
  roller(k, shortEnd, 0.5, 1.03, 1.45, 0x8c9690)
  k.on(shortEnd, shortEnd.l / 2, b.main - 0.065, 0.036, shortEnd.l, 0.095, 0.094, 0x99a39e, 'frlt')
}

function compactor(k, rows) {
  const id = 900000051
  k.tower(rows[id][0], () => ({ mat: 'ribbed', hex: 0xa29f8d }), { main: 4.04 * M, tiers: [], roof: 0xc0bdab, parapet: flush })
  const west = k.side(id, 270)
  roller(k, west, 0.51, 1.94, 1.3, 0x818a86)
  pad(k, 1081.86, 1684.25, 1082.61, 1687.13, 0xb6a893)
}

function thermal(k, rows) {
  const id = 900000052
  const b = k.tower(rows[id][0], () => ({ mat: 'panel', hex: 0xc3beb0 }), {
    main: 4.55 * M, tiers: [], roof: 0xbfb8a4, parapet: { h: 0.05, w: 0.12, hex: 0x878e83 },
  })
  const west = k.side(id, 270)
  for (const f of [0.24, 0.5, 0.77]) {
    const u = west.l * f
    k.on(west, u, b.main - 0.44, 0.038, 1.25, 0.61, 0.09, 0x787f78, 'frlt')
    k.face(west, u - 0.56, u + 0.56, b.main - 0.69, b.main - 0.2, 'ribbed', 0x626c66, 0.09)
  }
  const south = k.side(id, 180)
  entry(k, south, 0.5, 0x8d9085)
}
// Three levels, two glazed floors, roof cooling towers and coils per ASU Facilities.
// Completed after 3DEP. Roof outline and equipment positions from NAIP, heights estimated.
function districtPlant(k, rows) {
  const row = rows[900000060][0],
    metal = 0x665956,
    copper = 0x945c46
  const tower = k.tower(
    row,
    (e) =>
      faces(e) === 'N'
        ? { mat: 'panel', hex: bronze }
        : [
            { h: 8.35, type: 'curtain', col: 1.9, rows: 2, lines: [0.76], frame: metal, tint: 0x8fa2aa },
            { mat: 'ribbed', hex: copper, louvres: { every: 0.37, h: 0.16, out: 0.2, gap: 0.1, hex: 0xb77c61 } },
          ],
    { main: 13.44 * M, tiers: [], deck: { h: 4.42, w: 0.43, hex: 0x817977 }, roof: 0xcac7be, parapet: { h: 0.17, hex: metal } },
  )
  for (const e of tower.edges)
    if (faces(e) !== 'N') {
      const n = Math.round(e.l / 3.7),
        g = tower.high
      for (let j = 0; j <= n; j++) k.on(e, (e.l * j) / n, g + 4.18 * M, 0.14, 0.17, 8.38 * M, 0.32, 0xb5aca0)
      for (const h of [4.38, 8.35]) k.on(e, e.l / 2, g + h * M, 0.16, e.l, 0.16, 0.4, 0x605a58)
    }
  for (const e of tower.edges)
    k.on(e, e.l / 2, tower.main, 0.14, e.l + 0.45, 0.155, 0.35, 0xc6c0b2, 'fbrltu')
  const side = k.side(row[0], 180)
  k.entrance(side, side.l * 0.51, { high: 2.15, wide: 3.4, canopy: metal, deep: 0.95 })
  k.sign(side, side.l * 0.51, tower.high + 2.45, 0.36, 6.7, 0.37, 'TEMPE DISTRICT UTILITY PLANT', '#f8f3e8', '#673a38')
  k.box(539, 11.64 * M, 1132.47, 8.72, 5.24 * M, 5.05, 0x9b9f9e)
  // Three fan openings appear across the western cooling bank in the June 2025 construction view.
  for (const x of [536.25, 539, 541.75]) {
    k.lathe(x, 1132.63, [
      [1.18, 14.26 * M], [1.11, 14.49 * M], [0.97, 14.49 * M], [0.96, 14.27 * M], [0, 14.27 * M],
    ], 0x555e61, 20)
  }
  for (const z of [1131, 1135.15]) {
    k.box(551.4, 11.16 * M, z, 6.6, 4.26 * M, 3.58, 0xd9d7ce)
    for (let i = 0; i < 8; i++) k.box(548.72 + i * 0.77, 13.31 * M, z, 0.41, 0.075, 3.24, 0x969b99)
  }
  k.box(543.93, 11.61 * M, 1129.04, 18.76, 0.49, 1.42, 0x868f8d)
  for (let i = 0; i < 3; i++) k.box(544.6, 10.8 * M, 1136.36 + 0.41 * i, 15.2, 0.16, 0.19, i % 2 ? 0xb7af9d : 0x606c70)
}
export const buildings = [
  {
    ids: [900000060],
    name: 'Tempe District Utility Plant',
    match: 'approximate',
    refs: ['https://cfo.asu.edu/tempe-district-utility-plant', 'https://willmeng.com/pf/tempe-district-utility-plant-tdup/'],
    build: districtPlant,
  },
  { ids: [30407161], name: 'ISTB II Support', build: istb },
  { ids: [1078715156], name: 'Research Support Services 1', build: labs },
  { ids: [958942920, 958942921], name: 'Brix Apartments', build: brix,
    refs: ['https://www.brixapthomes.com/photogallery', 'https://www.apartments.com/brix-tempe-az/cecs01d/'] },
  { ids: [1249661962, 900000048], name: 'Hobbs House and South Storage', build: hobbs,
    refs: ['https://thesundevils.com/news/2024/06/27/history-of-the-hobbs-supporting-sun-devils-since-62'] },
  { ids: [900000044, 900000045], name: 'Recreation field facilities', build: recreation,
    refs: ['https://www.tempetourism.com/wp-content/uploads/Tempe-Sports-Facilities-Guide-web.pdf#page=10'] },
  { ids: [30421132], name: 'Band storage and restrooms', build: band },
  { ids: [30421300], name: 'FM Materials and Equipment Yard', build: yard },
  { ids: [942159627], name: 'Zero Waste Office', build: waste, refs: ['https://asuevents.asu.edu/event/blue-bag-sorting-1'] },
  { ids: [900000049], name: 'Stadium Ice Production', build: ice },
  { ids: [900000050], name: 'Agricultural Chemical Storage', build: chemicalStore },
  { ids: [900000051], name: 'Vista del Sol Trash Compaction', build: compactor },
  { ids: [900000052], name: 'Thermal Energy Storage', build: thermal },
].map((b) => ({ match: 'approximate', refs: [], ...b }))
