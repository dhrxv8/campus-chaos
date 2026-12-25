// Courts and monuments between the buildings.
import { elevation } from '../../../geo/navigation.js'
const terra = 0xd08e6c, cap = 0xe0a686, dusk = 0xb9775a, timber = 0x8f8378
// Hayden Library west court. In life the court is one storey below the lawn; here it stays level
// with it, because the ground is shared with the server. Position and size are from the aerial.
function libraryCourt(k) {
  const g = (x, z) => elevation(x, z), y = g(728.8, 1160)
  const rail = (x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(l / 0.42)), piers = Math.max(1, Math.round(l / 3))
    const at = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [cx, cz] = at(0.5)
    k.box(cx, y + 0.08, cz, l, 0.3, 0.42, terra, a); k.box(cx, y + 0.72, cz, l, 0.12, 0.4, cap, a)
    for (let i = 0; i < n; i++) { const [x, z] = at((i + 0.5) / n); k.box(x, y + 0.44, z, 0.17, 0.46, 0.17, terra, a, 'frbl') }
    for (let i = 0; i <= piers; i++) { const [x, z] = at(i / piers); k.box(x, y + 0.42, z, 0.5, 0.96, 0.5, dusk, a); k.box(x, y + 0.94, z, 0.6, 0.1, 0.6, cap, a) }
  }
  rail(719.6, 1151.1, 724.6, 1151.1); rail(730.8, 1151.1, 735.6, 1151.1); rail(719.6, 1151.1, 719.6, 1170); rail(735.6, 1151.1, 735.6, 1170)
  rail(719.6, 1170, 725.8, 1170); rail(731.8, 1170, 735.6, 1170)
  // North portal: paired tapering piers, two concave wing panels and a square opening over glass doors.
  const X = 727.7, Z = 1151.2
  for (const s of [-1, 1]) {
    for (const [o, h, w] of [[2.75, 4.9, 0.62], [1.75, 3.9, 0.42]]) { k.box(X + s * o, y + h / 2, Z, w, h, 0.95, terra); k.box(X + s * o, y + h + 0.12, Z, w * 0.7, 0.24, 0.7, cap); k.box(X + s * o, y + 0.3, Z, w + 0.2, 0.6, 1.15, dusk) }
    const N = 8, h = (t) => 4.6 - 1.05 * Math.sin((t * Math.PI) / 2)
    for (let i = 0; i < N; i++) for (const d of [-0.16, 0.16]) {
      const a = X + s * (2.6 - (2.3 * i) / N), b = X + s * (2.6 - (2.3 * (i + 1)) / N), z = Z + d
      const p = [[a, y + 2.9, z], [b, y + 2.9, z], [b, y + h((i + 1) / N), z], [a, y + h(i / N), z]]
      k.quad('stone', ...(s * d < 0 ? p : [p[1], p[0], p[3], p[2]]), 0xdca98d)
    }
  }
  k.box(X, y + 2.75, Z, 5.2, 0.34, 0.9, cap); k.box(X, y + 1.2, Z, 3.2, 2.4, 0.2, 0x3a3230)
  for (let i = -2; i <= 2; i++) k.box(X + i * 0.6, y + 1.1, Z + 0.13, 0.5, 2.1, 0.03, 0x7d98a6)
  // South gate: four leaning piers and a timber pergola carrying the library sign.
  for (const s of [-1, 1]) for (const z of [1169.2, 1171.4]) { k.box(X + 1.1 + s * 2.5, y + 1.55, z, 0.85, 3.1, 0.85, terra); k.box(X + 1.1 + s * 2.5, y + 0.3, z, 1.05, 0.6, 1.05, dusk) }
  for (const z of [1169.2, 1171.4]) { k.box(X + 1.1, y + 2.75, z, 5.6, 0.2, 0.16, timber); k.box(X + 1.1, y + 3.3, z, 7, 0.2, 0.16, timber) }
  for (let i = -6; i <= 6; i++) k.box(X + 1.1 + i * 0.52, y + 3.48 + Math.abs(i) * 0.035, 1170.3, 0.09, 0.18, 3.6, timber)
  k.box(X + 1.1, y + 2.2, 1171.52, 3.5, 0.62, 0.1, 0xefe6d6)
  const face = { a: [X - 0.9, 1171.58], t: [1, 0], n: [0, 1], l: 4 }
  k.sign(face, 2, y + 2.2, 0.01, 3.3, 0.5, 'HAYDEN LIBRARY', '#3b3431', '#efe6d6')
  // Side pergolas under bougainvillea.
  for (const s of [-1, 1]) {
    const c = X + 1.1 + s * 6.3
    for (const x of [-2.4, 0, 2.4]) k.box(c + x, y + 1.2, 1170, 0.5, 2.4, 0.5, terra)
    for (const z of [1169.3, 1170.7]) k.box(c, y + 2.45, z, 6, 0.14, 0.12, timber)
    for (let i = -7; i <= 7; i++) k.box(c + i * 0.4, y + 2.58, 1170, 0.08, 0.12, 2.2, timber)
  }
  k.patio(720.8, 1153.4, 726, 1168, 0xc7643e, { step: 3.4, max: 8 }); k.patio(731.8, 1153.4, 735, 1168, 0xc7643e, { step: 3.4, max: 8 })
}
// Beacon of Knowledge: five round steps, a sloping collar, eight piers around tall glass, a flat dome.
function beacon(k) {
  const X = 727.8, Z = 1136.9, y = elevation(X, Z) - 0.05
  k.box(X, y + 0.03, Z, 7.6, 0.14, 7.6, 0xcf8f72)
  k.lathe(X, Z, [[3.5, y], [3.5, y + 0.2], [3.1, y + 0.2], [3.1, y + 0.42], [2.7, y + 0.42], [2.7, y + 0.64], [2.35, y + 0.64], [2.35, y + 0.86], [2, y + 0.86], [2, y + 1.06], [1.8, y + 1.06], [1.3, y + 1.75]], 0xc98a6e, 40)
  k.lathe(X, Z, [[1.02, y + 1.75], [1.02, y + 3.5]], 0x9fc0c4, 24, 0, 'glass')
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 + 0.2, r = 1.08; k.box(X + Math.sin(a) * r, y + 2.62, Z + Math.cos(a) * r, 0.42, 1.78, 0.3, terra, a) }
  for (const h of [2.2, 2.65, 3.1]) k.lathe(X, Z, [[1.04, y + h - 0.025], [1.04, y + h + 0.025]], 0x4a4038, 24)
  k.lathe(X, Z, [[1.26, y + 3.42], [1.26, y + 3.95], [1.4, y + 4], [1.4, y + 4.16], [1.2, y + 4.2], [0.6, y + 4.5], [0, y + 4.62]], 0xd59a7c, 32)
}
// Student-athlete centre at the south end of the stadium. Photos: a pale curved front on round
// columns, two dark ribbon windows between deep white bands, a blank white top, darker set-back floors.
function athletes(k, rows) {
  const white = 0xe9e4d8, grey = 0xc9c3b6, ribbon = { type: 'curtain', h: 2.3, col: 2.4, frame: 0x2e3338, tint: 0x6f8290 }
  for (const row of rows[1156816190]) k.tower(row, (e, level) => {
    if (level) return [{ mat: 'stucco', hex: white, h: 1.1 }, ribbon, { mat: 'stucco', hex: white, h: 1.6 }, ribbon, { mat: 'stucco', hex: white }]
    const front = e.n[1] > 0.3
    return [front ? { h: 5, type: 'arcade', in: 3.5, mat: 'stucco', hex: white, col: { every: 7, w: 0.9, round: true, hex: grey }, back: { col: 2, lines: [0.7], frame: 0x2e3338, tint: 0x8797a0 } } : { h: 5, mat: 'splitblock', hex: grey },
      { mat: 'stucco', hex: white, h: 1.8 }, ribbon, { mat: 'stucco', hex: white, h: 1.8, bands: { at: 'top', h: 0.3, out: 0.5, hex: 0xf4f0e6 } }, ribbon, { mat: 'stucco', hex: white }]
  }, { roof: 0x9c8b7c, storey: 4.2, parapet: { h: 0.8, w: 0.4, out: 0.05, hex: 0xf1ece0 }, plant: { mat: 'stucco', hex: 0xddd6c8 } })
}
export const buildings = [
  { ids: [1156816190], name: 'Stadium south building', match: 'photo', refs: ['https://commons.wikimedia.org/wiki/Category:Sun_Devil_Stadium'], build: athletes },
  { ids: [], name: 'Hayden Library west court', match: 'approximate', refs: ['https://commons.wikimedia.org/wiki/Category:Charles_Trumbull_Hayden_Library'], build: libraryCourt },
  { ids: [], name: 'Beacon of Knowledge', match: 'photo', refs: ['https://commons.wikimedia.org/wiki/Category:Charles_Trumbull_Hayden_Library'], build: beacon },
]
