// The three low buildings around the Novus Place lawn post-date the laser survey.
// Roof outlines and patio widths from the June 2025 aerial. Heights and bay counts inferred.
import { elevation } from '../../../geo/navigation.js'
import { M, faces } from './kit.js'
import { arches } from './arches.js'
import { line } from './ground.js'
import { novusPosts } from '../../../geo/facility-plans.js'

const white = 0xf0ebdd,
  iron = 0x394047,
  green = 0x386b55,
  clay = 0xbe6046
function novus(k, rows) {
  for (const [id, height, street, finish, frame] of [
    [1464064931, 7.7, 'S', 0xb57553, iron],
    [1464064932, 7.2, 'NW', white, 0x624234],
    [1464064934, 6.65, 'NE', white, green],
  ]) {
    const tower = k.tower(
      rows[id][0],
      (e) => {
        const wall = { mat: 'brick', hex: finish }
        return street.includes(faces(e)) ? [{ h: 4.3, type: 'curtain', col: 1.32, rows: 1, lines: [0.69], frame, tint: 0x98afb0 }, wall] : [wall]
      },
      { main: height * M, tiers: [], deck: { h: 1.12 }, roof: 0xddd9cf, parapet: { h: 0.13, w: 0.28, hex: frame } },
    )
    const { high: g, main: y } = tower
    for (const e of tower.edges) {
      if (!street.includes(faces(e))) continue
      const w = e.l,
        over = id === 1464064931 ? 4.26 : id === 1464064932 ? 3.9 : 1.6
      const colour = id === 1464064931 ? 0x5c6064 : id === 1464064932 ? clay : green
      k.on(e, w / 2, g + 2.67, over / 2, w, 0.105, over, colour, 'fbrltu')
      const n = Math.max(2, Math.round(w / 3.7))
      for (let i = 0; i <= n; i++) {
        const u = 0.12 + ((w - 0.24) * i) / n
        k.on(e, u, g + 1.28, over - 0.1, 0.083, 2.87, 0.085, frame, 'fbrl')
        k.on(e, u, g + 2.57, over / 2, 0.071, 0.124, over, frame, 'fbrltu')
        if (i < n && i !== Math.floor(n / 2) && over > 2) {
          const [x, , z] = k.P(e, ((i + 0.5) * w) / n, 0, over * 0.57)
          k.cafe(x, z, null, 0.32)
        }
      }
      if (frame === green) for (let j = 0.12; j < w; j += 0.48) k.on(e, j, g + 2.68, over / 2, 0.18, 0.108, over + 0.04, white, 'ft')
      k.on(e, w / 2, g + 2.83, 0.11, w, 0.12, 0.25, frame)
      k.on(e, w / 2, g + 1.2, 0.052, 1.87, 2.36, 0.12, frame)
      for (const t of [-0.45, 0.45]) k.glazed(e, w / 2 + t - 0.4, w / 2 + t + 0.4, g + 0.12, g + 2.21, 0.13, 0x769394, 0, 0)
    }
    const [x, z] = tower.rings[0].reduce(([a, b], [u, v]) => [a + u / 4, b + v / 4], [0, 0])
    for (const dx of [-1.55, 1.55])
      for (const dz of [-2.1, 1.5]) {
        k.box(x + dx, y - 0.43, z + dz, 2.1, 0.56, 2.62, 0xa7aaab)
        k.post(x + dx, z + dz, y - 0.165, y - 0.13, 0.66, 0x737c7e, 12)
      }
    // Original painted flowers on the white brick end. Pinwheel petals, varying in scale and colour.
    if (frame === green) {
      const e = k.side(id, 180)
      for (const [u, v, r, c] of [
        [1.62, 2.58, 1.26, 0xe58270],
        [4.53, 1.58, 1.47, 0xeeb536],
        [7.84, 2.49, 1.33, 0x6985ac],
      ]) {
        for (let j = 0; j < 9; j++) {
          const at = (t, d) => [u + Math.cos(t) * r * d, g + v + Math.sin(t) * r * d],
            a = (j * 2 * Math.PI) / 9
          k.poly(e, [at(a, 0), at(a - 0.37, 0.66), at(a, 1), at(a + 0.34, 0.67)], 'paint', c, 0.022)
        }
        k.poly(
          e,
          Array.from({ length: 12 }, (_, i) => [u + 0.28 * Math.cos((i * Math.PI) / 6), g + v + 0.28 * Math.sin((i * Math.PI) / 6)]),
          'paint',
          green,
          0.032,
        )
      }
    }
  }
  // Tensile shade along the west edge of the lawn. Narrow on the two high mast ends.
  for (const [x, z] of novusPosts) k.post(x, z, elevation(x, z) - 0.2, 4.8, 0.109, iron)
  const section = (i, s) => {
    const t = i / 14,
      q = Math.sin(Math.PI * t)
    return [1191.4 + s * (0.14 + 3.98 * q), 4.7 - 1.67 * q + s * 0.21 * q, 796.4 + 23.2 * t]
  }
  for (let i = 0; i < 14; i++) {
    const q = [section(i + 1, -1), section(i + 1, 1), section(i, 1), section(i, -1)]
    k.plate(q, 0.046, 0xf9f5ea, { under: 0xe3dfd6 })
    for (const s of [-1, 1]) {
      const [x, y, z] = section(i, s),
        [u, v, w] = section(i + 1, s),
        edge = line([x, z], [u, w])
      k.bar(edge, 0, y, edge.l, v, 0, 0.072, 0.072, iron, 'fbtu')
    }
  }
  for (const z of [802, 806, 810, 814]) k.bench(1192, z, Math.PI / 2, 0xad754f, 2.6)
}
function forestCafe(k, rows) {
  const id = 1484826914
  const b = k.tower(
    rows[id][0],
    (e) => (['S', 'E'].includes(faces(e)) ? { type: 'curtain', rows: 1, col: 1.4, tint: 0x74847c, frame: iron } : { mat: 'stucco', hex: 0xb7c58a }),
    { main: 5.08 * M, tiers: [], parapet: { h: 0.42, w: 0.22, hex: 0xc3ce96 }, roof: 0xe4e2db },
  )
  for (const e of b.edges.filter((e) => ['S', 'E'].includes(faces(e)))) {
    const end = (u) => {
      const [x, , z] = k.P(e, u, 0, 0.24)
      return [x, z]
    }
    arches(k, end(0), end(e.l), Math.round(e.l / 3.35), b.high, b.main, {
      pier: 0.4,
      r: 1.18,
      head: 0.44,
      deep: 0.3,
      drop: 0.06,
      side: 0.05,
      hex: white,
    })
    k.on(e, e.l / 2, b.main, 0.12, e.l + 0.17, 0.35, 0.32, 0xb3bf76)
    if (faces(e) === 'S') {
      k.on(e, e.l / 2, b.high + 1.85, 1.2, e.l, 0.09, 2.3, 0x4687af, 'fbrltu')
      k.sign(e, e.l / 2, b.main + 0.035, 0.31, 3.76, 0.42, 'FOREST CAFÉ', '#385649', '#d4dc9f')
    }
  }
}
export const buildings = [
  {
    ids: [1464064931, 1464064932, 1464064934],
    name: 'Novus Place lawn and restaurants',
    match: 'approximate',
    refs: [
      'https://www.novusasu.com/visit/novus-place/',
      'https://digstudio.com/work/asu-novus-place/',
      'https://www.armays.com/portfolio/flower-child-tempe/',
    ],
    build: novus,
  },
  {
    ids: [1484826914],
    name: 'Forest Avenue café',
    match: 'approximate',
    refs: ['https://www.mapquest.com/us/arizona/laymoon-cafe-799131535'],
    build: forestCafe,
  },
]
