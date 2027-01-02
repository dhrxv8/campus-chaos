import { elevation } from '../../../geo/navigation.js'
// Small buildings missed by the large campus complexes. Plan and absolute levels from 3DEP/NAIP.
// Shutter counts and the backs of the shops are inferred. Keep the counters facing the walk.
import { M, faces } from './kit.js'
import { hip } from './mill.js'
import { gable } from './arts.js'
import { builtGround, line } from './ground.js'
const iron = 0x403f3d,
  brick = 0xac6449,
  cream = 0xe4d9c2,
  tan = 0xc7a58c
const wall = { mat: 'brick', hex: brick }
const display = { type: 'curtain', rows: 1, col: 1.42, lines: [0.73], frame: iron, tint: 0xadc3bd }
const lights = {
  type: 'open',
  rows: 1,
  mat: 'brick',
  hex: brick,
  bay: 4.2,
  win: { w: 2.36, h: 2.23, sill: 0.84, in: 0.21, cols: 2, frame: iron, tint: 0xa1b0b5 },
}
const parapet = { h: 0.28, w: 0.26, hex: cream }
const shop = (k, e, u, w, roof, top) => {
  k.on(e, u, e.y0 + top, 0.66, w, 0.14, 1.38, roof, 'fbrltu')
  for (const s of [-1, 1]) k.on(e, u + s * (w / 2 - 0.15), e.y0 + top + 0.07, 0.57, 0.07, 0.11, 1.34, iron)
}
function kiosk(k, rows) {
  const id = 574632563
  const b = k.tower(rows[id][0], () => wall, { main: 4.86 * M, tiers: [], parapet: { h: 0.22, hex: 0x675c51 }, roof: cream })
  const west = k.side(id, 270),
    south = k.side(id, 180)
  for (const e of [west, south]) {
    const u = e.l / 2,
      w = e.l - 0.53,
      y = b.high
    k.on(e, u, y + 1, 0.03, w, 1.19, 0.08, iron)
    k.glazed(e, u - w / 2 + 0.06, u + w / 2 - 0.06, y + 0.48, y + 1.55, 0.084, 0x99abad)
    k.on(e, u, y + 1.24, 0.11, 0.05, 0.64, 0.05, iron)
    k.on(e, u, y + 0.54, 0.21, w + 0.11, 0.11, 0.5, 0xe9e4d8, 'frltu')
    shop(k, e, u, e.l + 0.36, 0xeee4d2, 1.64)
    k.sign(e, u, y + 1.89, 0.048, Math.min(2.88, e.l - 0.1), 0.37, 'TYLER CANTINA', '#a47a36', '#fff9f2')
  }
  const s = b.edges.find((e) => faces(e) === 'S' && e !== south && e.l > 2)
  if (s) {
    k.on(s, s.l / 2, b.high + 1.03, 0.05, 1.47, 1.22, 0.1, 0x373333)
    for (let i = 0; i < 6; i++) k.on(s, s.l / 2, b.high + 1.39 - 0.13 * i, 0.11, i % 3 ? 1.09 : 0.66, 0.025, 0.02, i % 3 ? cream : 0xe9af59, 'f')
  }
  const east = k.side(id, 90)
  k.on(east, east.l * 0.3, b.high + 0.73, 0.04, 0.82, 1.46, 0.08, iron)
}
function bodhi(k, rows) {
  const id = 30420488,
    leaf = 0x405e46
  const b = k.tower(rows[id][0], (e) => (e.i === 6 || e.l < 1.9 ? wall : [{ h: 0.55, mat: 'block', hex: tan }, display, { h: 0.64, ...wall }]), {
    main: 6.16 * M,
    tiers: [],
    parapet: { h: 0.35, w: 0.36, hex: 0x984f3a },
  })
  for (const e of b.edges.filter((e) => e.l > 4.5 && e.i !== 6)) {
    shop(k, e, e.l / 2, e.l + 0.27, leaf, 1.88)
    for (const u of [0.12, e.l - 0.12]) k.on(e, u, b.high + 1.03, 0.09, 0.2, 2.18, 0.24, 0xb67750)
    k.sign(e, e.l / 2, b.high + 2.14, 1.32, 3, 0.45, 'Manzy Café', '#fffbec', '#355d41')
  }
  const west = k.side(id, 270)
  k.entrance(west, west.l / 2, { high: 1.81, wide: 2.45, canopy: 0 })
  k.box(998.6, 6.58 * M, 884, 2.86, 0.85 * M, 2.41, 0xb0afa9, -0.45)
  for (const [x, z] of [
    [994.5, 888.8],
    [998.7, 891.5],
  ])
    k.cafe(x, z, 0xe4dccc, 0.45)
}
function market(k, rows) {
  const id = 30407363
  const b = k.tower(
    rows[id][0],
    (e) =>
      e.l < 5 || faces(e) === 'E'
        ? wall
        : [
            { h: 4.85, ...display },
            { ...lights, hex: 0x995844, bay: 4.6, win: { ...lights.win, w: 3.2, cols: 3 } },
          ],
    { main: 10.64 * M, tiers: [], parapet: { h: 0.51, hex: tan }, roof: 0xd1cebe },
  )
  const e = k.side(id, 270),
    n = 10,
    d = e.l / n
  for (let j = 0; j <= n; j++) {
    k.on(e, j * d, (b.high + b.main) / 2, 0.1, 0.45, b.main - b.high, 0.36, 0x9d593e)
    if (j === n) continue
    const u = (j + 0.5) * d
    shop(k, e, u, d - 0.3, 0x4b4b43, 2.37)
    if (j % 3 === 1) k.entrance(e, u, { high: 2.21, wide: 2.65, canopy: 0 })
  }
  k.sign(e, e.l * 0.55, b.high + 2.72, 0.15, 5.3, 0.64, 'COLLEGE AVE MARKET', '#fff4dc', '#63362c')
  k.beam(e, b.high + 3.09, 0.19, cream, 'concrete', 0.27)
  // Survey shows a tall coping at the College Avenue edge, and small
  // rectangular items down the middle. The taller east roof is the garage.
  k.on(e, e.l / 2, 11.47 * M, -.46, e.l - 1.1, 1.66 * M, 1, tan, 'fbrltu')
  for (const z of [864, 867.72, 871.4, 875.37, 879.82, 884, 890.5, 895.5]) {
    const x = 757.16 + (z - 864) * .041
    k.box(x, 11.19 * M, z, 1.51, 1.1 * M, 1.52, 0xb8b9af)
    k.box(x, 11.75 * M, z, 1.09, .05, 1.16, 0x797c7c)
  }
}
function annex(k, rows) {
  const id = 30420645,
    red = 0x963f35
  const b = k.tower(
    rows[id][0],
    (e) =>
      faces(e) === 'W'
        ? { ...lights, count: 10, win: { w: 5.2, h: 3.6, sill: 0.18, in: 0.3, frame: iron, rows: [0.23, 0.49, 0.75], cols: 4 } }
        : wall,
    { main: 6.26 * M, tiers: [], roof: 0x927061, parapet: { h: 0.41, hex: 0x9e523b } },
  )
  const e = k.side(id, 270)
  for (let i = 0; i < 10; i++) {
    const u = (e.l * (i + 0.5)) / 10
    if (i === 1 || i === 7) k.entrance(e, u, { high: 2.26, wide: 3.1, deep: 1.3, canopy: red })
    if (i < 4) {
      const [x, , z] = k.P(e, u, 0, 2.2)
      k.cafe(x, z, 0xf0b72f, 0.12)
    }
    if (i >= 5) shop(k, e, u, e.l / 10 - 0.13, red, 2.4)
  }
  k.sign(e, e.l * 0.19, b.main + 0.6, 0.08, 6.1, 0.89, 'THE ANNEX', '#ecb334', '#4c3f38')
  k.on(e, e.l / 2, b.main - 0.16, 0.08, e.l, 0.22, 0.24, 0xb8846c)
}
function brickyardRamp(k) {
  builtGround(k, 'Brickyard garage ramp', { wall: 0xb7aca0, rails: false })
  const portal = { a: [554.9, 824.42], t: [1, 0], n: [0, 1], l: 5.8 }
  k.on(portal, 2.9, -0.92, 0.02, 5.56, 1.96, 0.06, 0x28282b)
  for (let i = 0; i < 18; i++) k.on(portal, 2.9, -1.82 + i * 0.105, 0.06, 5.54, 0.044, 0.06, 0x494a4c, 'f')
  k.on(portal, 2.9, 0.18, 0.09, 5.7, 0.32, 0.2, 0x514c4b)
  k.sign(portal, 2.9, 0.19, 0.22, 4.55, 0.29, 'BRICKYARD   •   PARKING', '#faf3de', '#683043')
  const y = (z) => (-3.08 + ((z - 824.4) * 3.71) / 22.1) * M + 0.035
  for (let z = 825; z < 846; z += 2.22) {
    k.quad('paint', [557.76, y(z + 1.25), z + 1.25], [557.85, y(z + 1.25), z + 1.25], [557.85, y(z), z], [557.76, y(z), z], 0xf2d284)
  }
  for (const x of [554.7, 560.9]) {
    for (const z of [825, 830, 835, 840, 845]) k.post(x, z, 0.53, 1.32, 0.035, iron)
    k.box(x, 1.32, 835, 0.08, 0.063, 20.12, iron)
    k.box(x, 1, 835, 0.043, 0.043, 20.12, iron)
    k.box(x, 1.26, 846.3, 0.12, 1.25, 0.14, iron)
  }
  k.box(557.8, 1.93, 846.3, 6.32, 0.33, 0.21, iron)
  k.sign({ a: [554.7, 846.42], t: [1, 0], n: [0, 1] }, 3.1, 1.93, 0.01, 5.95, 0.3, 'P   BRICKYARD GARAGE', '#ffffff', '#34516a')
}
function artisan(k, rows) {
  brickyardRamp(k)
  const id = 230588068
  const b = k.tower(
    rows[id][0],
    (e) => [
      { ...lights, h: 4.9, bay: 4.5, win: { ...lights.win, w: 3.6, h: 3.5, sill: 0.38, cols: 3 } },
      { ...lights, hex: 0xa56552, win: { ...lights.win, w: 3.4, h: 2.6, cols: 3 } },
    ],
    { main: 10.28 * M, tiers: [], roof: 0xb7ac98, parapet: { h: 0.44, hex: 0xad795e } },
  )
  const e = k.side(id, 0)
  k.entrance(e, e.l / 2, { high: 2.7, wide: 5.4, canopy: 0 })
  // Projecting balcony facing the courtyard.
  const arc = Array.from({ length: 15 }, (_, i) => {
    const t = (i / 14 - 0.5) * Math.PI,
      [x, , z] = k.P(e, e.l / 2 + 3.9 * Math.sin(t), 0, 0.05 + 1.48 * Math.cos(t))
    return [x, z]
  })
  k.cap([arc], b.high + 3.35, cream)
  for (let j = 0; j < 14; j++) {
    const v = line(arc[j], arc[j + 1])
    k.on(v, v.l / 2, b.high + 3.14, 0, v.l + 0.03, 0.49, 0.2, cream, 'fbrltu')
    k.on(v, v.l / 2, b.high + 3.86, 0, v.l + 0.03, 0.04, 0.06, iron, 'fbtu')
    k.on(v, 0, b.high + 3.58, 0, 0.035, 0.5, 0.035, iron)
  }
  k.sign(e, e.l / 2, b.high + 3.13, 1.66, 5.8, 0.54, 'ASU ENGINEERING', '#fef5e1', '#751b3b')
  for (const edge of b.edges) k.beam(edge, b.main - 0.23, 0.23, tan, 'stone', 0.19)
}
function cottage(k, rows) {
  const id = 544817170,
    plaster = 0xe4d0af,
    win = { w: 1.12, h: 1.5, sill: 0.95, frame: 0x574a3b, in: 0.16, rows: [0.53], cols: 2 }
  const b = k.tower(
    rows[id][0],
    (e) => (e.l < 3 ? { mat: 'stucco', hex: plaster } : { type: 'open', rows: 1, mat: 'stucco', hex: plaster, bay: 3.6, win }),
    { main: 4.04 * M, tiers: [], roof: 0x886655, parapet: { h: 0.08, hex: cream } },
  )
  hip(k, 655.74, 832.53, 663.95, 841.34, b.main, 3.8 * M, 0x846556)
  gable(k, 655.95, 838.1, 660.05, 842.38, 'z', b.main, 1.74 * M, { tile: 0x876352, wall: plaster, mat: 'stucco' })
  k.box(660.55, 4.64 * M, 835, 0.57, 3.48 * M, 0.74, 0xad6549)
  const e = k.side(id, 270),
    u = e.l * 0.44
  // Harrington-Birchett House. The arched opening sits two risers up.
  const threshold = elevation(e.a[0] + u * e.t[0], e.a[1] + u * e.t[1])
  for (let step=0; step<2; step++) {
    k.on(e, u, threshold+.039+step*.076, .48-step*.125, 1.67-step*.06, .079, .97-step*.25, 0xc4b7a6, 'frlt')
  }
  k.on(e, u, b.high + 0.73, 0.09, 1.17, 1.53, 0.24, 0x5a392d)
  for (let i = 0; i <= 16; i++) {
    const t = (i * Math.PI) / 16
    k.on(e, u + 0.7 * Math.cos(t), b.high + 1.48 + 0.41 * Math.sin(t), 0.13, 0.15, 0.16, 0.22, 0xb1694e)
  }
  const garage = k.tower(rows[945102489][0], () => ({ mat: 'stucco', hex: plaster }), { main: 4.23 * M, tiers: [], parapet: { h: 0.05 } })
  hip(k, 653.83, 820.8, 659.87, 825.2, garage.main, 1.21 * M, 0x866758)
  const s = k.side(945102489, 180)
  k.face(s, 0.45, s.l - 0.45, garage.high, garage.main - 0.15, 'ribbed', 0xb39d84, 0.06)
}
function wedge(k, rows) {
  const id = 294050896
  const b = k.tower(
    rows[id][0],
    (e) =>
      faces(e) === 'W' || faces(e) === 'S'
        ? [
            { ...display, h: 3.52 },
            { mat: 'ribbed', hex: 0x975637 },
          ]
        : { mat: 'stucco', hex: 0xc2a68b },
    { main: 7.34 * M, tiers: [], parapet: { h: 0.41, hex: 0x87513c } },
  )
  const e = k.side(id, 270)
  for (let i = 0; i < 6; i++) {
    const u = (e.l * (i + 0.5)) / 6
    k.on(e, u, b.main + 0.43, 0.06, e.l / 6 - 0.16, 1.46, 0.16, i % 2 ? 0x925337 : 0xa45b39)
    k.on(e, (i * e.l) / 6, b.high + 1.19, 0.09, 0.24, 2.42, 0.27, iron)
    shop(k, e, u, e.l / 6 - 0.27, iron, 2.08)
    if (i % 2) k.entrance(e, u, { high: 1.88, wide: 2.7, canopy: 0 })
  }
}
// Flat-roofed shops and the much steeper timber building on the corner of Forest and University.
// Measured 4.4 m eaves and a narrow ridge near 9.6 m, with light from the upper triangular ends.
function forest(k, rows) {
  for (const [id, h] of [
    [256984976, 4.08],
    [256984977, 4.98],
    [560245603, 4.94],
  ]) {
    const b = k.tower(rows[id][0], (e) => (faces(e) === 'S' || (faces(e) === 'W' && id === 560245603) ? display : { mat: 'stucco', hex: 0xc8b296 }), {
      main: h * M,
      tiers: [],
      parapet: { h: 0.24, hex: 0xe2d3b7 },
      roof: 0xe7e4dc,
    })
    const front = k.side(id, 180)
    k.entrance(front, front.l * 0.42, { wide: 1.72, high: 1.48, deep: 0.81, canopy: 0x795044 })
    k.on(front, front.l / 2, b.main - 0.06, 0.065, front.l, 0.19, 0.15, iron)
    if (id === 560245603)
      for (const [x, z] of [
        [692.4, 918.1],
        [692.3, 920.3],
        [690.9, 921.7],
      ])
        k.box(x, b.main + 0.26, z, 1.25, 0.54, 1.24, 0xa5a4a1)
  }
  const id = 560245604
  const b = k.tower(rows[id][0], () => ({ mat: 'panel', hex: 0x82563d }), { main: 4.38 * M, tiers: [], roof: 0x684530, parapet: { h: 0.05 } })
  const e = k.side(id, 180),
    top = 9.57 * M,
    width = e.l / 2,
    depth = k.side(id, 90).l
  const P = (u, z, h) => k.P(e, u, h, z)
  for (const u of [0, e.l]) {
    const a = u ? u + 0.37 : -0.37,
      high = u ? width + 0.65 : width - 0.65
    k.slope([P(a, 0.47, b.main), P(high, 0.47, top), P(high, -depth - 0.35, top), P(a, -depth - 0.35, b.main)], 'ribbed', 0x785541)
    for (const z of [0.47, -depth - 0.35]) k.bar(e, a, b.main, high, top, z, 0.17, 0.12, 0x472e24, 'fbtu')
  }
  k.on(e, width, top, -depth / 2, 1.38, 0.18, depth + 1, 0x573e32, 'fbrltu')
  for (const f of b.edges) {
    for (let u = 0.16; u < f.l; u += 0.26) k.on(f, u, (b.main + b.high) / 2, 0.03, 0.03, b.main - b.high, 0.06, 0x503828)
    if (faces(f) === 'S' || faces(f) === 'N') {
      k.poly(
        f,
        [
          [0, b.main],
          [f.l, b.main],
          [width + 0.65, top],
          [width - 0.65, top],
        ],
        'panel',
        0x926444,
      )
      for (let i = -3; i <= 3; i++) k.on(f, width + i * 0.32, b.main + 0.64, 0.07, 0.17, 1.1, 0.12, 0x40302c)
    }
    if (faces(f) === 'S' || faces(f) === 'E') {
      for (const t of [0.21, 0.79])
        k.hole(f, f.l * t - 1.16, f.l * t + 1.16, b.high + 0.64, b.high + 1.64, 0.16, { in: 0.02, cols: 3, frame: iron, tint: 0x74685b })
    }
  }
  k.entrance(e, width, { wide: 1.8, high: 1.62, canopy: 0x75412f, deep: 0.86 })
  k.sign(e, width, b.main + 0.4, 0.18, 4.7, 0.64, 'MESQUITE GRILL', '#f7e5be', '#563325')
}
function bioshade(k, rows) {
  const id = 1366694169,
    b = k.tower(rows[id][0], () => ({ mat: 'ribbed', hex: 0x825340 }), {
      main: 5.94 * M,
      tiers: [],
      roof: 0x944e3f,
      parapet: { h: 0.05, hex: 0x60382c },
    })
  for (const e of b.edges) {
    k.on(e, e.l / 2, b.main - 0.05, 0.06, e.l + 0.22, 0.11, 0.2, 0x653b31)
    if (e.l > 5) for (let i = 0; i < 8; i++) k.on(e, (e.l * (i + 0.5)) / 8, b.main - 0.41, 0.05, 1, 0.39, 0.09, 0x453c35)
  }
}
export const buildings = [
  {
    ids: [560245604, 560245603, 256984976, 256984977],
    name: 'Forest Avenue shops',
    match: 'approximate',
    refs: ['https://emuseum.tempe.gov/objects/87971/the-chuckbox-northeast-corner-of-university'],
    build: forest,
  },
  { ids: [1366694169], name: 'Biodesign south service roof', match: 'approximate', refs: [], build: bioshade },
  {
    ids: [574632563],
    name: 'Tyler Mall Cantina',
    match: 'matched',
    refs: ['https://www.statepress.com/article/2017/02/spartcult-spring-2017-the-crepe-club-offers-free-crepe-day'],
    build: kiosk,
  },
  {
    ids: [30420488],
    name: 'Manzy Cafe',
    match: 'matched',
    refs: ['https://www.statepress.com/article/2024/07/community-tips-for-dorms-66a81ce2389f2'],
    build: bodhi,
  },
  {
    ids: [30407363],
    name: 'College Avenue Market Place',
    match: 'approximate',
    refs: ['https://www.mccarthy.com/projects/asu-fulton-center'],
    build: market,
  },
  { ids: [30420645], name: 'The Annex', match: 'matched', refs: ['https://arizona.crewnetwork.org/events/2026/june-dine-around'], build: annex },
  {
    ids: [230588068],
    name: 'Artisan Court at the Brickyard',
    match: 'approximate',
    refs: ['https://tours.asu.edu/tempe/artisan-court-brickyard', 'https://venus.sod.asu.edu/roboticscamp/directions.html'],
    build: artisan,
  },
  {
    ids: [544817170, 945102489],
    name: 'Harrington-Birchett House and West Garage',
    match: 'approximate',
    refs: ['https://www.theclio.com/entry/25518'],
    build: cottage,
  },
  { ids: [294050896], name: 'The Wedge', match: 'approximate', refs: ['https://de-az.com/'], build: wedge },
]
