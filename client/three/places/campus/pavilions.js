// Open air sites. Share entrance gaps and support positions with navigation.
import { M } from './kit.js'
import { line } from './ground.js'
import { stops, sky, skySide, skyCorners, skyWalls, arborPiers, vistaPiers, outdoorRooms, roomPosts } from '../../../geo/facility-plans.js'
import { elevation } from '../../../geo/navigation.js'

const metal = 0x9d9f9e,
  cream = 0xeae6df,
  dark = 0x383436
function skyspace(k) {
  const rim = skySide / 4,
    hole = rim / 3,
    y = 8.31 * M,
    beam = (3.17 + 30 * 0.3048) * M
  const top = (x, z) => {
    const [u, v] = sky(x, z)
    return [u, y, v]
  }
  // Four thin steel leaves leave a clear 15 foot square in the middle.
  for (const [l, t, r, b] of [
    [-rim, -rim, rim, -hole],
    [-rim, hole, rim, rim],
    [-rim, -hole, -hole, hole],
    [hole, -hole, rim, hole],
  ]) {
    k.plate([top(l, b), top(r, b), top(r, t), top(l, t)], 0.038, cream, { side: metal, under: 0xf3efe8 })
  }
  for (let i = 0; i < 4; i++) {
    const a = skyCorners[i],
      b = skyCorners[(i + 1) % 4],
      e = line(a, b)
    k.post(...a, elevation(...a) - 0.2, beam, 0.105, metal)
    k.on(e, e.l / 2, beam, 0, e.l + 0.18, 0.17, 0.16, metal, 'fbrltu')
    const X = i === 0 || i === 3 ? -rim : rim,
      Z = i < 2 ? -rim : rim
    for (const [x, z] of [
      [X, Z],
      [X * 0.6, Z],
      [X, Z * 0.6],
    ]) {
      const v = line(a, sky(x, z))
      k.bar(v, 0, beam, v.l, y, 0, 0.022, 0.022, 0x676966, 'fbtu')
    }
  }
  // Perforated screen wall, shadow gap, dark wraparound seat. The two side doors stay clear.
  for (const [l, t, r, b] of skyWalls) {
    const end = r - l > b - t
    const a = end ? sky(l, (t + b) / 2) : sky((l + r) / 2, t),
      d = end ? sky(r, (t + b) / 2) : sky((l + r) / 2, b)
    const e = line(a, d),
      reverse = line(d, a),
      side = end ? Math.sign(t) : -Math.sign(l),
      base = 2.02
    k.on(e, e.l / 2, base + 0.27, 0, e.l, 0.82, 0.26, 0x858481, 'fbrltu')
    for (const f of [e, reverse]) k.face(f, 0, e.l, base + 0.64, y - 0.55, 'perf', 0xb9b7ae, 0.085)
    k.on(e, e.l / 2, base + 0.31, -side * 0.19, e.l, 0.1, 0.58, dark, 'fbrltu')
    k.on(e, e.l / 2, y - 0.56, 0, e.l, 0.12, 0.23, 0xc7bfb2, 'fbrltu')
    for (const u of [0.04, e.l - 0.04]) k.on(e, u, (base + y - 0.55) / 2, 0, 0.075, y - 0.55 - base, 0.21, metal, 'fbrltu')
  }
}
function arboretum(k, rows) {
  const ring = rows[30420868][0][1][0],
    Y = (x, z) => (9.36 - 0.23 * (x - 1025) + 0.035 * (z - 704)) * M
  // Faceted fan roof falls away from the hillside to the east. No walls below the eaves.
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length],
      v = ([x, z]) => [x, Y(x, z), z],
      e = line(a, b)
    const q = [v([1024.5, 703.9]), v(a), v(b)]
    k.slope(q, 'ribbed', 0x839599)
    k.tri('paint', ...q.reverse().map(([x, y, z]) => [x, y - 0.12, z]), 0xbeb8ac, [
      [0, 0],
      [1, 0],
      [0, 1],
    ])
    k.bar(e, 0, Y(...a) - 0.06, e.l, Y(...b) - 0.06, 0, 0.18, 0.14, metal, 'fbtu')
  }
  for (const [x, z] of arborPiers) {
    const base = elevation(x, z) - 0.25,
      h = Y(x, z) - base
    k.box(x, base + h / 2, z, 0.52, h, 0.52, 0xd0b79b)
    k.box(x, base + h - 0.21, z, 0.73, 0.24, 0.73, 0x9b8d7d)
  }
}
function pool(k, rows) {
  // The south pump house is enclosed. The aerial resolves the roof and its cap.
  k.tower(rows[1489558615][0], () => ({ mat: 'stucco', hex: 0xc58059 }), {
    main: 5.74 * M,
    tiers: [],
    roof: 0xe5dfd4,
    parapet: { h: 0.15, w: 0.24, out: 0.05, hex: cream },
  })
  // The north pavilion overhangs its supports. Use the same outline and piers as the map and collision.
  const top = 5.78 * M, bottom = top - 0.32
  const roof = [...rows[900000054][0][1][0]].reverse().map(([x, z]) => [x, top, z])
  k.plate(roof, 0.13, cream, { side: 0xd0c9bc, under: 0xded8cc })
  for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0]]) {
    const e = line(vistaPiers[i], vistaPiers[j])
    k.on(e, e.l / 2, (top - 0.13 + bottom) / 2, 0, e.l + 0.27, 0.19, 0.31, 0xa67d64, 'fbrlu')
  }
  for (const [x, z] of vistaPiers) {
    k.post(x, z, elevation(x, z) - 0.12, bottom, 0.15, 0xac7960)
    k.box(x, bottom - 0.05, z, 0.35, 0.1, 0.35, 0xa67d64)
  }
}
// ASU's 2020 Landscape Forms Upfit bays. Module centres and roof elevations use the aerial
// and survey; furniture positions within the marked bays are illustrative.
function classrooms(k) {
  const frame = 0x777e80, chair = 0x793846
  const span = 3.2, clearSpan = 3.06, slats = 15
  for (const { h, centres } of outdoorRooms) {
    const beams = new Set()
    for (const [x, z] of centres) {
      const y = h * M, g = elevation(x, z)
      for (const side of [-1, 1]) {
        for (const [u, v, width, depth] of [
          [x, z + side * span / 2, span, 0.14],
          [x + side * span / 2, z, 0.14, span],
        ]) {
          const key = `${u.toFixed(2)},${v.toFixed(2)},${width}`
          if (beams.has(key)) continue
          beams.add(key)
          k.box(u, y - 0.098, v, width, 0.196, depth, frame)
        }
        k.box(x + side * 0.96, y - 0.22, z, 0.075, 0.043, 2.1, 0xfff1c8)
      }
      const pitch = clearSpan / slats
      for (let i = 0; i < slats; i++) {
        const offset = (i - (slats - 1) / 2) * pitch
        k.box(x + offset, y - 0.025, z, pitch - 0.014, 0.05, clearSpan, 0xedece7)
      }
      // Mount the lights and ceiling fan on the underside crossmembers.
      k.box(x, y - 0.16, z, clearSpan, 0.08, 0.08, frame)
      k.post(x, z, y - 0.37, y - 0.17, 0.035, frame)
      for (let i = 0; i < 3; i++) {
        const angle = (i * Math.PI * 2) / 3
        k.box(x + 0.27 * Math.cos(angle), y - 0.38, z - 0.27 * Math.sin(angle), 0.54, 0.022, 0.086, dark, angle)
      }
      k.post(x, z, y - 0.43, y - 0.35, 0.105, frame)
      k.box(x, g + 0.48, z + 0.51, 1.18, 0.053, 0.42, 0xd4cabc)
      for (const d of [-0.43, 0.43]) {
        k.box(x + d, g + 0.225, z + 0.51, 0.05, 0.45, 0.31, frame)
        k.box(x + d * 0.72, g + 0.28, z + 0.91, 0.32, 0.043, 0.32, chair)
        k.box(x + d * 0.72, g + 0.43, z + 1.06, 0.32, 0.29, 0.045, chair)
        for (const s of [-0.13, 0.13]) k.box(x + d * 0.72 + s, g + 0.125, z + 0.91, 0.027, 0.27, 0.29, frame)
      }
    }
  }
  for (const [x, z] of roomPosts) {
    const room = outdoorRooms.find((r) => r.centres.some(([u, v]) => Math.hypot(x - u, z - v) < 2.27))
    const top = room.h * M - 0.16,
      g = elevation(x, z) - 0.1
    k.box(x, (top + g) / 2, z, 0.124, top - g, 0.124, frame)
    k.box(x, g + 0.1, z, 0.18, 0.1, 0.18, 0x949b9a)
  }
}
function shelters(k) {
  const bronze = 0x604d42
  for (const e of stops) {
    const g = elevation(...e.a),
      rear = -e.d * 0.36,
      w = e.w
    k.on(e, 0, g + 1.89, 0, w, 0.096, e.d, 0xbf734e, 'fbrltu')
    for (const u of [-w / 2 + 0.16, w / 2 - 0.16]) {
      k.on(e, u, g + 0.83, rear, 0.095, 2, 0.095, bronze, 'fbrl')
      k.on(e, u, g + 1.76, 0, 0.076, 0.14, e.d - 0.1, bronze, 'fbrltu')
    }
    for (let i = 0; i < 9; i++) k.on(e, 0, g + 0.44 + i * 0.139, rear, w - 0.35, 0.083, 0.051, 0xbfb092, 'fbtu')
    k.on(e, 0, g + 0.296, rear + 0.23, w - 0.57, 0.062, 0.32, 0x947054, 'fbrltu')
    for (const u of [w * 0.24, -w * 0.24]) k.on(e, u, g + 0.07, rear + 0.23, 0.06, 0.39, 0.25, bronze, 'fbrl')
  }
}
export const buildings = [
  { ids: stops.map((s) => s.id), name: 'University, Rural and Apache shelters', match: 'approximate', refs: [], build: shelters },
  {
    ids: outdoorRooms.map((r) => r.id),
    name: 'Outdoor classrooms',
    match: 'approximate',
    refs: [
      'https://news.asu.edu/20201103-sun-devil-life-asu-herberger-institute-outdoor-trumpet-opera-classes-covid',
      'https://www.statepress.com/article/2021/01/spcommunity-professors-students-begin-to-take-advantage-of-new-outdoor-learning-structures',
      'https://www.landscapeforms.com/ideas/creating-the-outdoor-spaces-we-need-right-now',
    ],
    build: classrooms,
  },
  { ids: [900000053], name: 'Skyspace Ramada', match: 'matched', refs: ['https://cfo.asu.edu/skyspace'], build: skyspace },
  { ids: [30420868], name: 'Desert Arboretum Park', match: 'matched', refs: ['https://tours.asu.edu/tempe/desert-arboretum-park'], build: arboretum },
  { ids: [1489558615, 900000054], name: 'Vista del Sol pool pavilion and cabana', match: 'approximate', refs: ['https://eoss.asu.edu/student-services/facilities/vista-del-sol-tempe', 'https://barretthonors.asu.edu/tempe'], build: pool },
]
