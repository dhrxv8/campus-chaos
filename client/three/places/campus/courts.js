// Courts and monuments between the buildings.
import { elevation, lawn, court } from '../../../geo/navigation.js'
import { courtBeds } from '../../../geo/additions.js'
const terra = 0xd08e6c, cap = 0xe0a686, dusk = 0xb9775a, timber = 0x8f8378
// Hayden Library west court, one storey below the lawn. Position and size are from the aerial.
function libraryCourt(k) {
  const y = lawn(727.5, 1160), { x0, x1, z0, z1, deep, stair: [a, b] } = court, f = y - deep, X = 727.5
  // Paving around the edge, floor, and an arcade of piers with dark glass along each wall.
  for (const [p, q, r, s] of [[717.8, 1149.8, x0, 1172.2], [x1, 1149.8, 738.2, 1172.2], [x0, 1149.8, x1, z0], [x0, z1, x1, 1172.2]]) k.quad('paint', ...[[p, s], [r, s], [r, q], [p, q]].map(([x, z]) => [x, lawn(x, z) + 0.03, z]), 0xd9b498)
  k.quad('paint', [x0, f, z1], [x1, f, z1], [x1, f, z0], [x0, f, z0], 0xdab49a)
  for (let x = x0 + 2.05; x < x1; x += 2.05) k.box(x, f + 0.004, (z0 + z1) / 2, 0.035, 0.012, z1 - z0, 0xc39a80); for (let z = z0 + 2.1; z < z1; z += 2.1) k.box((x0 + x1) / 2, f + 0.004, z, x1 - x0, 0.012, 0.035, 0xc39a80)
  for (const e of [{ a: [x0, z0], t: [1, 0], n: [0, 1], l: x1 - x0 }, { a: [x1, z1], t: [-1, 0], n: [0, -1], l: x1 - x0 }, { a: [x0, z1], t: [0, -1], n: [1, 0], l: z1 - z0 }, { a: [x1, z0], t: [0, 1], n: [-1, 0], l: z1 - z0 }]) {
    k.face(e, 0, e.l, f, y + 0.05, 'paint', dusk); const n = Math.round(e.l / 2.7), w = e.l / n
    for (let i = 0; i < n; i++) if (e.n[1] !== -1) { k.on(e, (i + 0.5) * w, f + 0.98, 0.02, w - 0.5, 1.96, 0.04, 0x352e2b, 'f'); for (const v of [0.3, 0.7]) k.glazed(e, (i + v) * w - 0.45, (i + v) * w + 0.45, f + 0.15, f + 1.8, 0.05, 0x59666c, i, 1) }
    for (let i = 0; i <= n; i++) { const u = Math.min(e.l - 0.2, Math.max(0.2, i * w)); k.on(e, u, f + 1, 0.28, 0.42, 2, 0.5, terra, 'frl'); if (i && i < n) k.lathe(...((p) => [p[0], p[2]])(k.P(e, u, 0, 0.6)), [[0, f + 1.98], [0.1, f + 2.06], [0.1, f + 2.16], [0, f + 2.24]], 0x8d9196, 8) }
    k.on(e, e.l / 2, y - 0.35, 0.36, e.l, 0.5, 0.72, terra, 'fbt')
  }
  // Two flights of steps with a landing between solid sloping parapets.
  for (let i = 0; i < 22; i++) { const top = i < 11, z = top ? 1169.4 - (i + 0.5) * 3.8 / 11 : 1164.4 - (i - 10.5) * 3.6 / 11, d = (top ? 3.8 : 3.6) / 11, h = y - ((i + 0.55) * deep) / 22; k.box(X - 0.05, (f + h) / 2, z, b - a, h - f, d + 0.01, i % 2 ? 0xc98f76 : 0xcf967c) }
  k.box(X - 0.05, (f + y - deep / 2) / 2 + 0.02, 1165, b - a, deep / 2, 1.2, 0xd9ab90); k.box(X - 0.05, y - 0.02, 1169.75, b - a, 0.08, 0.7, 0xd9b498)
  const both = (A, B, C, D, hex) => { k.quad('paint', A, B, C, D, hex); k.quad('paint', D, C, B, A, hex) }
  const slope = [[1170.1, 0], [1169.4, 0], [1165.6, 0.5], [1164.4, 0.5], [1160.8, 1], [1160.4, 1]].map(([z, v]) => [z, y - v * deep + 0.62])
  for (const x of [a - 0.2, b + 0.2]) for (let i = 1; i < slope.length; i++) {
    const [p, g] = slope[i - 1], [q, h] = slope[i]
    for (const s of [-0.2, 0.2]) both([x + s, f, p], [x + s, f, q], [x + s, h, q], [x + s, g, p], terra)
    for (const [w, lo, hi, c, hex] of [[0.27, 0, 0.1, x, cap], [0.03, -0.17, -0.11, x + (x < X ? 0.26 : -0.26), 0x6d6a68]]) {
      both([c - w, g + hi, p], [c + w, g + hi, p], [c + w, h + hi, q], [c - w, h + hi, q], hex); both([c - w, g + lo, p], [c + w, g + lo, p], [c + w, h + lo, q], [c - w, h + lo, q], hex)
      for (const s of [-w, w]) both([c + s, g + lo, p], [c + s, h + lo, q], [c + s, h + hi, q], [c + s, g + hi, p], hex)
    }
    if (i === slope.length - 1) both([x - 0.2, f, q], [x + 0.2, f, q], [x + 0.2, h, q], [x - 0.2, h, q], terra)
  }
  const rail = (x0, z0, x1, z1) => {
    const l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0), n = Math.max(1, Math.round(l / 0.42)), piers = Math.max(1, Math.round(l / 3))
    const at = (t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [cx, cz] = at(0.5)
    k.box(cx, y + 0.08, cz, l, 0.3, 0.42, terra, a); k.box(cx, y + 0.72, cz, l, 0.12, 0.4, cap, a)
    for (let i = 0; i < n; i++) { const [x, z] = at((i + 0.5) / n); k.box(x, y + 0.44, z, 0.17, 0.46, 0.17, terra, a, 'frbl') }
    for (let i = 0; i <= piers; i++) { const [x, z] = at(i / piers); k.box(x, y + 0.42, z, 0.5, 0.96, 0.5, dusk, a); k.box(x, y + 0.94, z, 0.6, 0.1, 0.6, cap, a) }
  }
  rail(x0, z0, 724.4, z0); rail(730.6, z0, x1, z0); rail(x0, z0, x0, z1); rail(x1, z0, x1, z1); rail(x0, z1, a, z1); rail(b, z1, x1, z1)
  // North portal: paired tapering piers, two concave wing panels and a square opening over glass doors.
  const Z = 1151.3
  for (const s of [-1, 1]) {
    for (const [o, h, w] of [[2.75, 6.1, 0.66], [1.8, 4.9, 0.46]]) { k.box(X + s * o, (f + y + h) / 2, Z, w, h + deep, 0.95, terra); k.box(X + s * o, y + h + 0.12, Z, w * 0.7, 0.24, 0.7, cap); k.box(X + s * o, f + 0.3, Z, w + 0.2, 0.6, 1.15, dusk) }
    const N = 8, h = (t) => 5.8 - 1.35 * Math.sin((t * Math.PI) / 2)
    for (let i = 0; i < N; i++) for (const d of [-0.16, 0.16]) {
      const a = X + s * (2.6 - (2.3 * i) / N), b = X + s * (2.6 - (2.3 * (i + 1)) / N), z = Z + d
      const p = [[a, y + 3.5, z], [b, y + 3.5, z], [b, y + h((i + 1) / N), z], [a, y + h(i / N), z]]
      k.quad('wall stone', ...(s * d < 0 ? p : [p[1], p[0], p[3], p[2]]), 0xdca98d)
    }
  }
  k.box(X, y + 3.35, Z, 5.2, 0.34, 0.9, cap); k.box(X, y + 0.02, Z, 4.2, 0.3, 0.9, cap)
  for (const s of [-1, 1]) k.box(X + s * 1.25, y + 1.7, Z, 0.45, 3.2, 0.34, 0xdca98d) // legs of the open square
  // Glass doors into the library, under the lintel at court level.
  k.box(X, f + 1.05, Z + 0.2, 3.1, 2.1, 0.2, 0x352e2b); for (let i = -2; i <= 2; i++) k.box(X + i * 0.58, f + 0.98, Z + 0.32, 0.5, 1.85, 0.03, 0x7d8f98)
  for (const s of [-1, 1]) k.lathe(X + s * 1.15, Z + 0.75, [[0.2, f], [0.2, f + 2.1], [0.28, f + 2.2]], terra, 12)
  // South gate: four leaning piers and a timber pergola carrying the library sign.
  for (const s of [-1, 1]) for (const z of [1169.2, 1171.4]) { k.box(X + s * 2.5, y + 1.55, z, 0.85, 3.1, 0.85, terra); k.box(X + s * 2.5, y + 0.3, z, 1.05, 0.6, 1.05, dusk) }
  for (const z of [1169.2, 1171.4]) { k.box(X, y + 2.75, z, 5.6, 0.2, 0.16, timber); k.box(X, y + 3.3, z, 7, 0.2, 0.16, timber) }
  for (let i = -6; i <= 6; i++) k.box(X + i * 0.52, y + 3.48 + Math.abs(i) * 0.035, 1170.3, 0.09, 0.18, 3.6, timber)
  k.box(X, y + 2.2, 1171.52, 3.5, 0.62, 0.1, 0xefe6d6)
  const face = { a: [X - 2, 1171.58], t: [1, 0], n: [0, 1], l: 4 }
  k.sign(face, 2, y + 2.2, 0.01, 3.3, 0.5, 'HAYDEN LIBRARY', '#3b3431', '#efe6d6')
  // Side pergolas under bougainvillea.
  for (const s of [-1, 1]) {
    const c = X + s * 6.3
    for (const x of [-2.4, 0, 2.4]) k.box(c + x, y + 1.2, 1170, 0.5, 2.4, 0.5, terra)
    for (const z of [1169.3, 1170.7]) k.box(c, y + 2.45, z, 6, 0.14, 0.12, timber)
    for (let i = -7; i <= 7; i++) k.box(c + i * 0.4, y + 2.58, 1170, 0.08, 0.12, 2.2, timber)
  }
  // White cafe tables on the west side.
  for (const x of [720.9, 722.7, 724.4]) for (const z of [1153.3, 1155.3, 1157.4, 1159.4]) {
    k.lathe(x, z, [[0.05, f], [0.05, f + 0.44], [0.36, f + 0.44], [0.36, f + 0.48], [0, f + 0.48]], 0xf0ede6, 12)
    for (let i = 0; i < 3; i++) { const t = i * 2.1 + x, c = x + Math.sin(t) * 0.62, d = z + Math.cos(t) * 0.62; k.box(c, f + 0.28, d, 0.28, 0.04, 0.28, 0x4d4a48, t); k.box(c + Math.sin(t) * 0.14, f + 0.45, d + Math.cos(t) * 0.14, 0.28, 0.32, 0.03, 0x4d4a48, t); k.box(c, f + 0.13, d, 0.2, 0.26, 0.2, 0x6a6663, t, 'frbl') }
  }
  // Planting beds inside low walls in the south corners, as the 2023 aerial shows them.
  for (const [bx0, bz0, bx1, bz1] of courtBeds) {
    const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, w = bx1 - bx0, d = bz1 - bz0
    k.box(cx, f + 0.17, cz, w - 0.3, 0.34, d - 0.3, 0x5b4a3a, 0, 't')
    for (const [u, v, bw, bd] of [[cx, bz0 + 0.09, w, 0.18], [cx, bz1 - 0.09, w, 0.18], [bx0 + 0.09, cz, 0.18, d - 0.36], [bx1 - 0.09, cz, 0.18, d - 0.36]]) k.box(u, f + 0.21, v, bw, 0.42, bd, cap)
    for (let i = 0; i < 7; i++) {
      const x = bx0 + 0.85 + ((i * 0.37) % 1) * (w - 1.7), z = bz0 + 0.8 + (i / 6) * (d - 1.6), r = 0.4 + (i % 3) * 0.12
      k.lathe(x, z, [[0.05, f + 0.34], [r * 0.75, f + 0.34 + r * 0.22], [r, f + 0.34 + r * 0.65], [r * 0.82, f + 0.34 + r * 1.08], [r * 0.45, f + 0.34 + r * 1.34], [0, f + 0.34 + r * 1.42]], i % 2 ? 0x6f8c45 : 0x5f7d42, 11)
    }
  }
  // Sculpted metal date palms in square planters on the east side.
  for (const [x, z] of [[731, 1154], [731, 1156], [731, 1158], [733.6, 1155], [733.6, 1157], [733.6, 1159]]) {
    k.box(x, f + 0.2, z, 1, 0.4, 1, terra); k.lathe(x, z, [[0.13, f + 0.4], [0.17, f + 0.9], [0.13, f + 1.5]], 0x4a3a2e, 8)
    for (let i = 0; i < 11; i++) { const t = i * 0.571 * 2 + x, P = (r, h, w) => [x + Math.sin(t) * r + Math.cos(t) * w, f + h, z + Math.cos(t) * r - Math.sin(t) * w], q = [[0, 1.5], [0.42, 1.85], [0.85, 1.75], [1.2, 1.35]]
      for (let j = 0; j < 3; j++) { const w0 = [0.03, 0.17, 0.14, 0.02][j], w1 = [0.03, 0.17, 0.14, 0.02][j + 1], [r, h] = q[j], [u, v] = q[j + 1]; k.quad('paint', P(r, h, -w0), P(r, h, w0), P(u, v, w1), P(u, v, -w1), 0xcdb57c); k.quad('paint', P(u, v, -w1), P(u, v, w1), P(r, h, w0), P(r, h, -w0), 0xb59b63) } }
  }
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
  { ids: [], name: 'Hayden Library west court', match: 'matched', refs: ['https://commons.wikimedia.org/wiki/Category:Charles_Trumbull_Hayden_Library'], build: libraryCourt },
  { ids: [], name: 'Beacon of Knowledge', match: 'photo', refs: ['https://commons.wikimedia.org/wiki/Category:Charles_Trumbull_Hayden_Library'], build: beacon },
]
