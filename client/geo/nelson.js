// Nelson Fine Arts Center, USGS 3DEP 2020–21. Plan coordinates are map units,
// elevations are metres above map zero. The plaza faces east, the museum drive west.
export const museum = {
  name: 'Nelson Fine Arts Center',
  rows: [
    // Section through the stair pyramid, with a short landing at the top.
    [521, 1169.4, 522.65, 1175, 'flat', 0.35],
    [522.65, 1169.4, 527.45, 1175, 'steps', 'x', 0.35, 4.91],
    [527.45, 1169.4, 529.08, 1175, 'flat', 4.91],
    [529.08, 1169.4, 534.1, 1175, 'steps', 'x', 4.91, 0.35],
    ...[1169.08, 1175].flatMap(z => [
      [522.65, z, 527.45, z + 0.32, 'rim', 'x', 1.32, 5.88],
      [527.45, z, 529.08, z + 0.32, 'block', 5.88],
      [529.08, z, 534.1, z + 0.32, 'rim', 'x', 5.88, 1.32],
    ]),
    // Short flight above the south entrance.
    [524.15, 1177.56, 526.25, 1178.83, 'flat', 3.1],
    [526.25, 1177.56, 529.5, 1178.83, 'steps', 'x', 3.1, 0.35],
    ...[1177.3, 1178.83].flatMap(z => [
      [524.15, z, 526.25, z + 0.26, 'block', 3.81],
      [526.25, z, 529.5, z + 0.26, 'rim', 'x', 3.81, 1.06],
    ]),
    [521, 1167.5, 535, 1189.2, 'flat', 0.35],
    // The open-air stage and the steps at the west end of the theatre arcade.
    [538.6, 1177, 542.6, 1179, 'steps', 'x', 1.12, 3.94],
    [542.6, 1177, 545.45, 1179, 'flat', 3.94],
    ...[1176.72, 1179].map(z => [538.6, z, 542.6, z + 0.28, 'rim', 'x', 1.84, 4.66]),
    [542.6, 1179, 545.45, 1179.28, 'block', 4.66],
    [535, 1174.6, 536.65, 1176.2, 'corner', 0.35, 1.12, 'north'],
    [536.65, 1174.6, 541.96, 1176.2, 'steps', 'z', 0.35, 1.12],
    [535, 1176.2, 536.65, 1189.2, 'steps', 'x', 0.35, 1.12],
    [536.65, 1176.2, 545.45, 1189.2, 'flat', 1.12],
    [536.65, 1189.2, 539.42, 1190.8, 'steps', 'z', 1.12, 0.46],
    [535, 1189.2, 536.65, 1190.8, 'corner', 0.35, 1.12],
  ],
}

// The roof outline crosses several open walks. Keep the wall behind the arcade and its
// freestanding piers separate so the space under each arch is accessible from the plaza.
export const arcade = [
  [539.55, 1167.1], [540.5, 1171.6], [541.96, 1176.65], [545.7, 1181.95],
  [549.15, 1186.3], [554.4, 1189.8], [559.8, 1192.5], [565.7, 1193.88],
  [571.15, 1194.38], [575.62, 1194.38], [578.58, 1193.66],
]
export const playhouse = [
  [545.4, 1166.7], [565.65, 1156.35], [579.5, 1156.25], [579.72, 1167.22],
  [582.28, 1167.18], [582.42, 1178.63], [579.35, 1178.61], [579.35, 1191.5],
  [571.1, 1191.6], [565.9, 1191.1], [560.7, 1189.8], [556, 1187.6],
  [554.5, 1186.65], [554.5, 1181.9], [549.45, 1181.9], [545.4, 1176.55],
]
export const studio = [[522.2, 1156.3], [565.82, 1155.25], [565.82, 1166.9], [539.55, 1167.1], [522.2, 1167.5]]
export const pillars = [489.85, 491.6, 493.35, 495.1].flatMap(x => [[x, 1170.8], [x, 1173.55]])
export const shades = [[543.6, 1191.4, 0], [549, 1189.4, 0.35], [549, 1193, -0.25], [553, 1193, -0.8], [552.4, 1196.4, 0.6], [557.6, 1195.4, 0.35]]
export const pots = [[506.8, 1170.6, 0.65], [506.8, 1173.75, 0.65], [525.3, 1179.75, 0.4], [527, 1179.75, 0.4], [528.7, 1179.75, 0.4], [537.25, 1180.65, 0.84]]
export function museumSolids(solids) {
  const at = solids.findIndex(([r]) => r.some(([x, z]) => Math.abs(x - 509.07) < 0.05 && Math.abs(z - 1172.41) < 0.05))
  if (at < 0) throw new Error('No mapped outline for the Nelson Fine Arts Center')
  const box = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]]
  const post = ([x, z], r) => box(x - r, z - r, x + r, z + r)
  const walls = [
    studio, playhouse, box(545.4, 1176.45, 547.8, 1179.28),
    box(514.65, 1152.4, 526.27, 1158.4), box(497.6, 1158, 522.6, 1167.5), box(497.6, 1177, 522.9, 1187),
    box(508.9, 1167, 521.1, 1177.5), box(520.8, 1165, 524.45, 1169.23), box(520.8, 1175.17, 524.3, 1177.45),
    box(520.8, 1177.4, 524.3, 1179.1), box(522.55, 1179, 523.2, 1186.4),
    box(497.6, 1167.4, 509.3, 1169.8), box(497.6, 1174.65, 509.3, 1177.1),
    ...arcade.map(p => post(p, 0.49)), ...pillars.map(p => post(p, 0.32)),
    ...shades.map(p => post(p, 0.22)), ...pots.map(p => post(p, p[2] + 0.1)),
  ]
  solids.splice(at, 1, ...walls.map(ring => [ring]))
}
