import {
  PAINT, Kit, at, block, ellipsoid, facing, garage, lathe, lerp, loft, plate, push, rbox, rod, sheet, text, torus, tube,
} from './vehicles-kit.js'

// The light fleet: e-scooter, longboard and bicycle.
const TAU = Math.PI * 2
const black = 0x15171b,
  rubber = 0x1b1c20,
  alloy = 0xc3c8d0,
  steel = 0x8d939c,
  gold = 0xffb629
const many = (a, b, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(lerp(a, b, i / n)))
// Points round an axle at (y, z), angle 0 straight up and positive towards +Z.
const arc = (y, z, r, a, b, n, x = 0) => many(a, b, n, (t) => [x, y + r * Math.cos(t), z + r * Math.sin(t)])

// Curved bar with ribbed grips, end plugs and brake levers, shared by scooter and bike.
function handlebar(k, centre, rise) {
  const [, y, z] = centre
  k.add('metal', tube([[-0.292, 1.152, z - 0.03], [-0.2, 1.152, z - 0.008], [-0.1, y + rise, z + 0.004], [0, y, z + 0.004], [0.1, y + rise, z + 0.004], [0.2, 1.152, z - 0.008], [0.292, 1.152, z - 0.03]], 0.0125, { n: 7, seg: 14 }), black)
  k.sym(() => {
    const grip = (x) => [x, 1.152, z - 0.008 - ((x - 0.2) / 0.092) * 0.022]
    k.add('trim', tube(many(0.175, 0.2945, 6, grip), (q) => (Math.round(q * 6) % 2 ? 0.0175 : 0.0195), { n: 8 }), 0x24262b)
    k.add('metal', at(torus(0.018, 0.004, 9, 4), ...grip(0.172)), alloy)
    k.add('metal', tube([[0.15, 1.146, z + 0.012], [0.165, 1.14, z + 0.045], [0.21, 1.136, z + 0.052], [0.275, 1.134, z + 0.035]], [0.0055, 0.004], { n: 5, seg: 7 }), alloy)
    k.add('trim', at(block(0.026, 0.03, 0.034), 0.15, 1.15, z + 0.012), black)
  })
}

export const scooter = garage(() => {
  const k = new Kit(),
    r = 0.145,
    z = 0.452
  // Tyres on dished hubs, with a motor in the front one.
  const roll = (d, motor) => {
    k.add('trim', at(lathe([[-0.022, r - 0.04], [-0.028, r - 0.02], [-0.019, r - 0.004], [-0.004, r], [0.004, r], [0.019, r - 0.004], [0.028, r - 0.02], [0.022, r - 0.04]], 26), 0, r, d), rubber)
    k.sym(() => k.add('metal', at(lathe([[0.02, r - 0.036], [0.026, r - 0.042], [0.016, r - 0.05], [0.016, motor ? 0.075 : 0.05], [0.03, motor ? 0.066 : 0.034], [0.033, 0.018], [0.041, 0.014], [0.041, 0.0005]], 20), 0, r, d), motor ? 0x4a4e56 : alloy, { crease: 34 }))
    if (!motor) k.add('metal', at(lathe([[-0.034, 0.055], [-0.034, 0.03], [-0.037, 0.03], [-0.037, 0.055], [-0.034, 0.055]], 18), 0, r, d), steel)
  }
  roll(z, true)
  roll(-z, false)
  // Extruded deck lofted along its length; the grip is a separate inset skin.
  const half = (q) => 0.098 * (1 - 0.32 * Math.max(0, (q - 0.2) / 0.12) ** 2 - 0.3 * Math.max(0, (-q - 0.24) / 0.1) ** 2)
  const section = (q) => {
    const w = half(q),
      b = 0.172 + 0.02 * Math.max(0, (Math.abs(q) - 0.2) / 0.12) ** 2
    return [[-w + 0.012, 0.236], [w - 0.012, 0.236], [w, 0.226], [w, 0.205], [w - 0.022, b], [-w + 0.022, b], [-w, 0.205], [-w, 0.226]].map(([x, y]) => [x, y, q])
  }
  k.add('paint', loft([-0.335, -0.3, -0.24, 0, 0.2, 0.26, 0.31].map(section)), PAINT, { crease: 38 })
  k.add('trim', facing(sheet([-0.325, -0.29, -0.24, -0.08, 0.08, 0.2, 0.26, 0.306].map((q) => [-1, -0.94, 0, 0.94, 1].map((x) => [x * (half(q) - 0.009), Math.abs(x) === 1 ? 0.236 : 0.2415, q]))), [0, 1, 0]), 0x1e2025)
  for (let i = -3; i <= 3; i++) k.add('trim', at(block(0.13, 0.002, 0.012), 0, 0.2425, i * 0.066), 0x33363d)
  k.sym(() => {
    k.add('lamp', at(block(0.004, 0.007, 0.4), 0.0985, 0.216, -0.02), [gold, () => 0.7])
    // Rear dropouts and front neck gusset.
    k.add('metal', loft([[-0.27, 0.205, 0.022], [-0.36, 0.2, 0.02], [-0.452, r, 0.018]].map(([q, y, h]) => [[0.043, y - h, q], [0.055, y - h, q], [0.055, y + h, q], [0.043, y + h, q]])), 0x34373e)
    // Fork blades sweep down from the crown.
    k.add('metal', tube([[0.022, 0.335, 0.47], [0.043, 0.31, 0.472], [0.048, 0.24, 0.466], [0.048, r - 0.012, 0.452]], [0.013, 0.009], { n: 7, seg: 8 }), 0x34373e)
  })
  k.add('paint', tube([[0, 0.206, 0.27], [0, 0.216, 0.33], [0, 0.262, 0.378], [0, 0.335, 0.415], [0, 0.39, 0.44]], (q) => [lerp(0.05, 0.026, q), lerp(0.024, 0.022, q)], { n: 10, seg: 9 }), PAINT)
  // Head tube, folding hinge with its lever, then the stem.
  const axis = (y) => [0, y, 0.468 - (y - 0.335) * 0.105]
  k.add('metal', rod(axis(0.32), axis(0.44), 0.031, 14), 0x34373e)
  k.add('metal', rod(axis(0.442), axis(0.462), 0.035, 14), alloy)
  k.add('trim', tube([push(axis(0.45), [1, 0, 0], 0.034), push(axis(0.47), [1, 0, -0.4], 0.047), push(axis(0.56), [1, 0, -0.6], 0.036)], [0.007, 0.011], { n: 6 }), 0xb3262b)
  k.add('paint', rod(axis(0.462), axis(1.06), 0.0235, 14), PAINT)
  k.add('metal', rod(axis(1.06), axis(1.135), 0.0195, 12), black)
  k.add('metal', rod(axis(1.052), axis(1.07), 0.0275, 14), alloy)
  handlebar(k, [0, 1.152, 0.386], 0)
  k.add('trim', at(rbox(0.072, 0.05, 0.062, 0.014), 0, 1.158, 0.382, 0.5), black)
  k.add('lamp', at(block(0.046, 0.002, 0.034), 0, 1.181, 0.369, -0.42), [0x7fe0ff, () => 0.7])
  // Headlamp in a small cowl.
  k.add('trim', at(rbox(0.05, 0.05, 0.06, 0.014), 0, 1.02, 0.424), black)
  k.add('lamp', at(at(lathe([[0, 0.019], [0.006, 0.014], [0.009, 0.0005]], 12), 0, 0, 0, 0, -Math.PI / 2), 0, 1.02, 0.454), [0xfff4de, () => 1.4])
  // Fenders wrap the wheels, with rolled edges.
  const fender = (d, a, b) => {
    const rows = [[-0.039, -0.014], [-0.034, 0], [0, 0.006], [0.034, 0], [0.039, -0.014]].map(([x, h]) => arc(r, d, 0.165 + h, a, b, 10, x))
    const part = facing(sheet(rows), [0, 1, 0])
    k.add('trim', part, black)
    k.add('trim', { p: part.p.map(([x, y, q]) => [x * 0.96, y - 0.003, q]), f: part.f.map(([i, j, l]) => [i, l, j]) }, 0x0b0c0e)
  }
  fender(z, -0.95, 0.75)
  fender(-z, -1.35, 0.75)
  k.add('lamp', at(rbox(0.045, 0.022, 0.012, 0.004), 0, 0.182, -0.6165, 0.25), [0xff1426, () => 1.2])
  // Brake cable loops from the lever into the stem, and a kickstand.
  k.add('trim', tube([[0.14, 1.142, 0.41], [0.1, 1.1, 0.46], [0.045, 0.96, 0.462], [0.03, 0.75, 0.448], [0.032, 0.52, 0.472], [0.012, 0.41, 0.49]], 0.0036, { n: 4, seg: 14, caps: false }), 0x0b0c0e)
  k.add('metal', tube([[0.075, 0.185, -0.1], [0.1, 0.17, -0.14], [0.112, 0.155, -0.26]], 0.006, { n: 5 }), steel)
  return k
})

export const longboard = garage(() => {
  const k = new Kit(),
    r = 0.059,
    axle = 0.372
  const edge = 0.519
  const width = (q) => {
    const u = Math.abs(q) / edge
    return 0.112 * (1 - 0.1 * (1 - Math.min(1, (u / 0.6) ** 2))) * Math.sqrt(Math.max(0, 1 - Math.max(0, (u - 0.62) / 0.38) ** 2.6)) + 0.0005
  }
  const lift = (q) => 0.134 + 0.042 * Math.max(0, (Math.abs(q) - 0.4) / 0.119) ** 1.6 - 0.004 * Math.cos((q / 0.4) * 1.5)
  const zs = [-0.519, -0.514, -0.5, -0.47, -0.43, -0.38, -0.3, -0.15, 0, 0.15, 0.3, 0.38, 0.43, 0.47, 0.5, 0.514, 0.519]
  const xs = [-1, -0.8, -0.45, 0, 0.45, 0.8, 1]
  const skinAt = (h, inset = 1) => zs.map((q) => xs.map((x) => [x * width(q) * inset, lift(q) + 0.013 * Math.abs(x) ** 2.2 + h, q]))
  // Griptape, seven-ply edge, painted underside.
  k.add('trim', facing(sheet(skinAt(0.0005, 0.985)), [0, 1, 0]), [0x202227, ([x, , q]) => 0.85 + 0.3 * Math.abs(Math.sin(x * 991 + q * 577))])
  k.add('paint', facing(sheet(skinAt(-0.0125, 0.975)), [0, -1, 0]), PAINT)
  const rim = (h, s) => {
    const rows = skinAt(h, s)
    return [...rows.map((row) => row[6]), ...rows.map((row) => row[0]).reverse()]
  }
  const ply = [[0, 0.98], [-0.001, 1], [-0.004, 1.004], [-0.0085, 1.004], [-0.0115, 1], [-0.0125, 0.975]].map(([h, s]) => rim(h, s))
  const band = sheet(ply, { ring: true, tag: (j) => (j === 2 ? 'dye' : 'wood') })
  let v = 0
  for (const [a, b, c] of band.f) {
    const [p, q, s] = [band.p[a], band.p[b], band.p[c]]
    v += ((q[1] - p[1]) * (s[2] - p[2]) - (q[2] - p[2]) * (s[1] - p[1])) * p[0]
  }
  if (v < 0) for (const f of band.f) [f[1], f[2]] = [f[2], f[1]]
  k.add('paint', band, 0xd9ac6c, { crease: 40, tags: { wood: ['paint', 0xd9ac6c], dye: ['paint', PAINT] } })
  // Paint stripes cut into the grip.
  const stripe = (x0, x1, col) => {
    for (const s of [-1, 1]) k.add('trim', facing(sheet([0.19, 0.3, 0.38, 0.43, 0.47].map((q) => q * s).map((q) => [x0, x1].map((x) => [x, lift(q) + 0.013 * Math.abs(x / width(q)) ** 2.2 + 0.0025, q]))), [0, 1, 0]), col)
  }
  stripe(-0.018, 0.018, PAINT)
  stripe(0.026, 0.033, gold)
  stripe(-0.033, -0.026, gold)
  k.add('trim', at(text('CHAOS', 0.082), 0, 0.1395, 0, -Math.PI / 2, 0, Math.PI / 2, 'XYZ'), 0xf3ead3)
  for (const s of [-1, 1]) {
    const q = s * axle,
      d = lift(q) - 0.0125
    k.add('trim', at(rbox(0.062, 0.008, 0.105, 0.003), 0, d - 0.004, q), black)
    k.add('metal', at(rbox(0.054, 0.012, 0.088, 0.005), 0, d - 0.013, q), alloy)
    // Hanger tapers out to the axle; bushings glow through on the kingpin.
    k.add('metal', tube([[-0.078, r, q], [-0.045, r, q], [0, r + 0.008, q], [0.045, r, q], [0.078, r, q]], (t) => lerp(0.02, 0.0095, Math.abs(2 * t - 1) ** 0.7), { n: 8 }), alloy)
    k.add('metal', rod([-0.12, r, q], [0.12, r, q], 0.0045, 6), steel)
    k.add('metal', rod([0, d - 0.006, q - s * 0.018], [0, 0.043, q - s * 0.034], 0.0045, 6), steel)
    for (const h of [0.052, 0.082]) k.add('trim', at(lathe([[-0.008, 0.0005], [-0.008, 0.015], [0, 0.0175], [0.008, 0.015], [0.008, 0.0005]], 10), 0, h, q - s * (0.034 - (h - 0.043) * 0.3), 0, 0, Math.PI / 2 ), gold)
    k.add('metal', rod([0, d - 0.018, q + s * 0.036], [0, r + 0.004, q], 0.011, 7), alloy)
    for (const x of [-0.021, 0.021]) for (const e of [-0.034, -0.02, 0.02, 0.034]) k.add('metal', at(block(0.007, 0.0016, 0.007), x, lift(q + e) + 0.0024, q + e), alloy)
    k.sym(() => {
      k.add('paint', at(lathe([[-0.024, 0.026], [-0.0265, r - 0.012], [-0.019, r - 0.002], [-0.01, r], [0.012, r], [0.021, r - 0.003], [0.0265, r - 0.013], [0.0235, 0.03], [0.014, 0.024]], 20), 0.0975, r, q), 0xf3a81f)
      k.add('metal', at(lathe([[0.0145, 0.0245], [0.0145, 0.011], [0.017, 0.009], [0.021, 0.008], [0.021, 0.0005]], 12), 0.0975, r, q), alloy, { crease: 30 })
    })
  }
  return k
})

export const bicycle = garage(() => {
  const k = new Kit(),
    r = 0.334,
    a = 0.586,
    crank = [0, 0.33, 0]
  const front = [0, r, a],
    back = [0, r, -a]
  for (const [, y, z] of [front, back]) {
    // Tyre, box-section rim, crossed spokes and flanged hub.
    k.add('trim', at(lathe([[-0.012, r - 0.034], [-0.0195, r - 0.018], [-0.012, r - 0.004], [0, r], [0.012, r - 0.004], [0.0195, r - 0.018], [0.012, r - 0.034]], 30), 0, y, z), rubber)
    k.add('metal', at(lathe([[0.012, r - 0.033], [0.0125, r - 0.049], [0, r - 0.056], [-0.0125, r - 0.049], [-0.012, r - 0.033]], 30), 0, y, z), alloy, { crease: 34 })
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * TAU,
        s = i % 2 ? 1 : -1,
        h = t + (i % 4 < 2 ? 0.75 : -0.75)
      k.add('metal', tube([[s * 0.028, y + 0.019 * Math.cos(h), z + 0.019 * Math.sin(h)], [0, y + (r - 0.052) * Math.cos(t), z + (r - 0.052) * Math.sin(t)]], 0.0016, { n: 3, caps: false }), alloy)
    }
    k.add('metal', at(lathe([[-0.052, 0.0005], [-0.052, 0.009], [-0.03, 0.022], [-0.026, 0.012], [0.026, 0.012], [0.03, 0.022], [0.052, 0.009], [0.052, 0.0005]], 9), 0, y, z), steel, { crease: 40 })
  }
  // Diamond frame with a slight taper and lugs.
  const seat = [0, 0.795, -0.187],
    headLow = [0, 0.715, 0.4505],
    headTop = [0, 0.875, 0.424]
  const frame = (p, q, w, e = w) => k.add('paint', rod(p, q, w, 10, e), PAINT)
  frame(crank, seat, 0.0175)
  frame([0, 0.765, -0.178], [0, 0.835, 0.428], 0.0165)
  frame([0, 0.745, 0.44], crank, 0.0215, 0.019)
  frame(headLow, headTop, 0.0215)
  k.sym(() => {
    k.add('paint', tube([[0.022, 0.33, -0.03], [0.035, 0.331, -0.15], [0.048, r, -a]], (q) => lerp(0.0115, 0.0085, q), { n: 6, seg: 3 }), PAINT)
    k.add('paint', tube([[0.017, 0.762, -0.186], [0.033, 0.65, -0.29], [0.048, r, -a]], (q) => lerp(0.0095, 0.0075, q), { n: 6, seg: 3 }), PAINT)
    // Fork legs with a forward rake.
    k.add('paint', tube([[0.012, 0.697, 0.4535], [0.036, 0.675, 0.459], [0.044, 0.55, 0.482], [0.048, 0.42, 0.523], [0.048, r, a]], (q) => lerp(0.0135, 0.0085, q), { n: 6, seg: 7 }), PAINT)
    k.add('metal', at(plate(many(0, 1, 7, (q) => [0.018 * Math.cos(q * TAU), 0.018 * Math.sin(q * TAU)]).slice(0, 7), 0.006), 0.048, r, -a, 0, Math.PI / 2), steel)
    // Rim brakes front and rear.
    for (const [y, z] of [[r + 0.292, 0.497], [r + 0.27, -0.452]]) {
      k.add('metal', tube([[0.0, y + 0.075, z], [0.03, y + 0.055, z], [0.034, y + 0.012, z], [0.022, y - 0.012, z]], [0.007, 0.005], { n: 5, seg: 6 }), 0x34373e)
      k.add('trim', at(block(0.009, 0.013, 0.045), 0.019, y - 0.008, z), 0x0b0c0e)
    }
  })
  for (const s of [-1, 1]) {
    k.add('metal', tube([[s * 0.052, 0.33, 0], [s * 0.058, 0.33 + s * 0.08, 0], [s * 0.064, 0.33 + s * 0.17, 0]], (q) => [lerp(0.007, 0.006, q), lerp(0.015, 0.01, q)], { n: 6 }), 0x3a3e45)
    k.add('trim', at(rbox(0.088, 0.018, 0.074, 0.006), s * 0.116, 0.33 + s * 0.17, 0), 0x1b1d21)
    k.add('metal', at(block(0.006, 0.022, 0.078), s * 0.162, 0.33 + s * 0.17, 0), alloy)
    k.add('trim', at(block(0.05, 0.01, 0.004), s * 0.116, 0.33 + s * 0.17, -0.0385), gold)
  }
  k.add('metal', rod([-0.06, 0.33, 0], [0.06, 0.33, 0], 0.017, 10), steel)
  // Drivetrain on the rider's right (-X): toothed ring, cog and chain loop.
  const teeth = Array.from({ length: 36 }, (_, i) => {
    const t = (i / 36) * TAU,
      q = i % 2 ? 0.081 : 0.087
    return [q * Math.cos(t), q * Math.sin(t)]
  })
  const ring = sheet([teeth.map(([y, z]) => [-0.045, y, z]), teeth.map(([y, z]) => [-0.045, y * 0.76, z * 0.76])], { ring: true })
  k.add('metal', at(facing(ring, [-1, 0, 0]), 0, 0.33, 0), alloy)
  k.add('metal', at({ p: ring.p.map(([x, y, z]) => [x + 0.003, y, z]), f: ring.f.map(([p, q, l]) => [p, l, q]) }, 0, 0.33, 0), alloy)
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * TAU + 0.3
    k.add('metal', tube([[-0.044, 0.33, 0], [-0.044, 0.33 + 0.068 * Math.cos(t), 0.068 * Math.sin(t)]], [0.0055, 0.0025], { n: 4, caps: false, up: [1, 0, 0] }), 0x3a3e45)
  }
  k.add('metal', at(lathe([[-0.049, 0.0005], [-0.049, 0.034], [-0.043, 0.037], [-0.037, 0.034]], 14), 0, r, -a), steel)
  const loop = [...many(-0.1, Math.PI + 0.1, 9, (t) => [-0.045, 0.33 + 0.085 * Math.cos(t), 0.085 * Math.sin(t)]), ...many(Math.PI + 0.06, TAU - 0.06, 5, (t) => [-0.045, r + 0.038 * Math.cos(t), -a + 0.038 * Math.sin(t)])]
  k.add('metal', tube(loop, [0.0035, 0.005], { n: 4, closed: true }), 0x54585f)
  // Seat post, clamp and a shaped saddle on rails.
  k.add('metal', rod([0, 0.76, -0.176], [0, 0.93, -0.2275], 0.0125, 9), alloy)
  k.add('metal', rod([0, 0.79, -0.185], [0, 0.808, -0.1905], 0.021, 10), 0x34373e)
  k.sym(() => k.add('metal', tube([[0.02, 0.942, -0.32], [0.022, 0.93, -0.25], [0.02, 0.93, -0.19], [0.008, 0.945, -0.1]], 0.0035, { n: 4, caps: false }), steel))
  const saddle = [[-0.362, 0.05, 0.012, 0.956], [-0.352, 0.068, 0.02, 0.96], [-0.31, 0.077, 0.023, 0.961], [-0.255, 0.06, 0.021, 0.956], [-0.2, 0.034, 0.019, 0.953], [-0.13, 0.022, 0.017, 0.953], [-0.085, 0.017, 0.013, 0.95], [-0.076, 0.008, 0.006, 0.948]]
  k.add('trim', loft(saddle.map(([z, w, h, y]) => Array.from({ length: 12 }, (_, i) => {
    const t = (i / 12) * TAU,
      s = Math.sin(t)
    return [w * Math.cos(t), y + (s > 0 ? h * s * (1 - 0.22 * Math.exp(-((Math.cos(t) / 0.25) ** 2))) : h * 1.2 * s), z]
  }))), 0x2a2320)
  // Threadless stem, bars, bell, cables, bottle and reflectors.
  k.add('metal', rod(headTop, [0, 1.135, 0.381], 0.0135, 10), black)
  k.add('metal', rod([0, 0.872, 0.4245], [0, 0.89, 0.4215], 0.024, 12), black)
  k.add('metal', tube([[0, 1.118, 0.383], [0, 1.128, 0.41]], [0.018, 0.017], { n: 8 }), black)
  handlebar(k, [0, 1.13, 0.406], 0.006)
  k.add('metal', at(ellipsoid(0.017, 0.015, 0.017, 10, 5), 0.075, 1.162, 0.41), alloy)
  k.add('trim', tube([[0.14, 1.142, 0.43], [0.09, 1.08, 0.475], [0.03, 0.93, 0.475], [0.012, 0.79, 0.488], [0.004, 0.7, 0.497]], 0.0028, { n: 4, seg: 11, caps: false }), 0x0b0c0e)
  k.add('trim', tube([[-0.14, 1.142, 0.43], [-0.08, 1.05, 0.472], [-0.028, 0.9, 0.44], [-0.018, 0.852, 0.36], [-0.017, 0.8, -0.1], [-0.006, 0.72, -0.4], [0, 0.68, -0.452]], 0.0028, { n: 4, seg: 15, caps: false }), 0x0b0c0e)
  const along = (q) => [0, lerp(0.33, 0.745, q) + 0.036, lerp(0, 0.44, q) - 0.034]
  k.add('trim', tube([along(0.36), along(0.38), along(0.62), along(0.66), along(0.68), along(0.73)], (q) => [0.031, 0.034, 0.034, 0.022, 0.017, 0.015][Math.round(q * 5)], { n: 12 }), 0xe9e2d0)
  k.add('trim', tube([along(0.685), along(0.735)], 0.018, { n: 10 }), 0x7a1230)
  k.add('trim', at(block(0.05, 0.03, 0.012), 0, 0.86, -0.226), 0xd31022)
  k.add('trim', at(block(0.05, 0.03, 0.012), 0, 0.985, 0.428), 0xfff2e2)
  return k
})
