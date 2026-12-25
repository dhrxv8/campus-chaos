import {
  PAINT, Kit, at, block, curve, decal, facing, garage, lathe, lerp, mix3, push, normalOn, rbox, ringOf, rod, seam,
  sheet, skin, smoothstep, text, torus, tube, wheel,
} from './vehicles-kit.js'

// A two-seat campus golf cart, 2.45 m long, with a moulded body and an open footwell.
const L = 1.215,
  axle = 0.8,
  R = 0.262,
  arch = 0.305,
  sill = 0.27
const black = 0x17191d,
  cream = 0xf3ead3,
  hide = 0xcbb58c,
  chrome = 0xd5d9de
const body = skin({
  L,
  a: 0.672,
  front: 3.3,
  rear: 5,
  offset({ nx, nz, z }, y) {
    const side = Math.abs(nx),
      f = Math.max(0, nz) ** 1.4,
      b = Math.max(0, -nz) ** 1.4
    let d = side * (-0.035 * smoothstep(0.42 - y, 0, 0.16) - 0.05 * Math.max(0, (y - 0.58) / 0.26) ** 2)
    for (const w of [-axle, axle]) d += side * 0.02 * (1 - smoothstep(Math.hypot(z - w, y - R), arch, arch + 0.12))
    d += f * (-0.09 * smoothstep(0.4 - y, 0, 0.14) - 0.12 * Math.max(0, (y - 0.5) / 0.24) ** 1.8)
    d += b * (-0.05 * smoothstep(0.4 - y, 0, 0.14) - 0.05 * Math.max(0, (y - 0.55) / 0.27) ** 2)
    return d
  },
})
const top = curve([[-1.215, 0.79], [-0.3, 0.81], [0.05, 0.8], [0.16, 0.41], [0.36, 0.41], [0.475, 0.82], [0.62, 0.855], [0.95, 0.8], [1.215, 0.7]])
const topOf = (t) => top(body.plan(t).z)
const inner = (t) => {
  const { x, z } = body.plan(t)
  if (z > 0.43) return [x * 0.87, 0.945 - 0.06 * Math.abs(x) ** 3, 0.6]
  if (z > 0.1) return [Math.sign(x) * 0.52, 0.375, z]
  return [x * 0.9, 0.822, z * 0.94]
}
const deck = (t, u) => {
  const e = body.wall(t, topOf(t)),
    i = inner(t),
    p = mix3(e, i, u)
  p[1] = lerp(e[1], i[1], 1 - (1 - u) ** 1.5) + (e[1] > 0.5 ? 0.02 * (1 - Math.exp(-u * 9)) * (1 - u ** 4) : 0)
  return p
}
const out = (part, y) => {
  let v = 0
  for (const [a, b, c] of part.f) {
    const p = part.p[a],
      e = part.p[b].map((q, i) => q - p[i]),
      g = part.p[c].map((q, i) => q - p[i])
    v += (e[1] * g[2] - e[2] * g[1]) * p[0] + (e[2] * g[0] - e[0] * g[2]) * (p[1] - y) + (e[0] * g[1] - e[1] * g[0]) * p[2]
  }
  if (v < 0) for (const f of part.f) [f[1], f[2]] = [f[2], f[1]]
  return part
}
const many = (a, b, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(lerp(a, b, i / n)))

function shell(k) {
  const half = [0, 0.14, 0.28, 0.4, 0.49].map((x) => [body.x(x), sill])
  const well = (w) => {
    half.push([body.z(w + arch), sill])
    for (let i = 0; i <= 7; i++) {
      const c = Math.cos((i / 7) * Math.PI)
      half.push([body.z(w + arch * c), Math.max(sill, R + arch * Math.sqrt(Math.max(0, 1 - c * c)))])
    }
    half.push([body.z(w - arch), sill])
  }
  well(axle)
  for (const z of [0.46, 0.43, 0.4, 0.36, 0.26, 0.16, 0.13, 0.1, 0.06, 0, -0.2]) half.push([body.z(z), sill])
  well(-axle)
  for (const x of [0.58, 0.48, 0.32, 0.16]) half.push([body.x(x, -1), sill])
  half.push([Math.PI, sill])
  const ring = ringOf(half),
    rows = []
  for (const d of [0.26, 0.03])
    rows.push(ring.map(([t, y]) => {
      const p = body.wall(t, y),
        q = body.plan(t)
      return [p[0] - Math.sign(q.x) * d * Math.min(1, Math.abs(q.x) * 4) * Math.min(1, Math.abs(q.nx) * 3), p[1], p[2] - q.nz * d]
    }))
  for (const v of [0, 0.24, 0.5, 0.78, 1]) rows.push(ring.map(([t, y]) => body.wall(t, lerp(y, topOf(t), v))))
  for (const u of [0.05, 0.22, 0.58, 1]) rows.push(ring.map(([t]) => deck(t, u)))
  k.add('paint', out(sheet(rows, { ring: true, tag: (j, i) => (j < 1 && ring[i][1] === sill && ring[(i + 1) % ring.length][1] === sill ? null : j < 2 ? 'well' : 'skin') }), 0.55), PAINT, {
    crease: 50,
    tags: { skin: ['paint', [PAINT, (p) => 0.74 + 0.26 * smoothstep(p[1], 0.24, 0.5)]], well: ['trim', 0x08090b] },
  })
  // Chassis, rear load deck and the inner wells.
  k.add('trim', at(block(0.8, 0.12, 2.1), 0, 0.29, 0), 0x0b0c0e)
  k.add('trim', at(block(0.9, 0.4, 0.86), 0, 0.6, -0.56), 0x0b0c0e)
  const bed = many(0.08, 1, 14, (q) => inner(lerp(body.z(0.06), Math.PI, q))).map(([x, y, z]) => [x * 1.02, y - 0.006, z * 1.01])
  const tray = [...bed, ...bed.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])]
  k.add('trim', facing({ p: [...tray, [0, 0.816, -0.6]], f: tray.map((_, i) => [i, (i + 1) % tray.length, tray.length, 0]) }, [0, 1, 0]), 0x26282d)
  for (let i = -4; i <= 4; i++) k.add('trim', at(block(0.03, 0.008, 0.56), i * 0.108, 0.822, -0.77), 0x3a3d43)
  k.sym(() => {
    for (const w of [-axle, axle]) {
      const lip = [[], [], []]
      many(-0.02, Math.PI + 0.02, 10, (a) =>
        [[arch - 0.004, 0.009], [arch + 0.026, 0.01], [arch + 0.032, -0.004]].forEach(([q, h], j) => {
          const y = R + q * Math.sin(a),
            t = body.z(w + q * Math.cos(a))
          lip[j].push(push(body.wall(t, y), normalOn(body.wall, t, y), h))
        }),
      )
      k.add('trim', facing(sheet(lip), [1, 0, 0]), black, { crease: 35 })
    }
    k.add('trim', decal(body.wall, (u, v) => [body.z(lerp(0.47, -0.47, u)), lerp(0.262, 0.33, v)], 6, 2, 0.012, 0.014), black)
    // Bright step plate on the threshold, and a coach line down the pod.
    k.add('metal', at(block(0.05, 0.006, 0.2), 0.56, 0.421, 0.26), chrome)
    k.add('paint', decal(body.wall, (u, v) => [body.z(lerp(-0.02, -0.46, u)), lerp(0.665, 0.69, v)], 5, 1, 0.005), 0xffb629)
    k.add('trim', seam(deck, many(0.0, 0.5, 6, (x) => [body.x(x), 0.07]), 0.007, 0.005), 0x08090b)
    k.add('trim', seam(deck, many(0.07, 0.9, 5, (u) => [body.x(0.5), u]), 0.007, 0.005), 0x08090b)
  })
}

function cabin(k) {
  // Ribbed floor mat, curved toe board and pedals.
  k.add('trim', at(block(1.08, 0.03, 0.62), 0, 0.36, 0.33), 0x2a2c31)
  for (let i = -5; i <= 5; i++) k.add('trim', at(block(0.02, 0.006, 0.36), i * 0.085, 0.378, 0.26), 0x3a3d43)
  k.add('trim', facing(sheet([[0.375, 0.5], [0.42, 0.6], [0.55, 0.655], [0.8, 0.64], [0.93, 0.56]].map(([y, z]) => [[-0.55, y, z], [0.55, y, z]])), [0, 0, -1]), 0x1b1d21)
  for (const x of [-0.42, -0.25]) k.add('trim', at(block(0.09, 0.13, 0.018), x, 0.47, 0.585, 0.7), 0x0b0c0e)
  // Padded dash roll with an instrument pod, cup wells and glove tray.
  k.add('trim', tube(many(-0.555, 0.555, 8, (x) => [x, 0.945 - 0.07 * Math.abs(x) ** 3, 0.575]), [0.062, 0.045], { n: 8 }), 0x24262b)
  k.add('trim', at(block(1.0, 0.13, 0.05), 0, 0.84, 0.575, -0.1), 0x2c2f35)
  k.add('lamp', at(block(0.16, 0.06, 0.006), -0.336, 0.95, 0.512, 0.3), [0x59a9d8, () => 0.4])
  for (const x of [0.08, 0.2]) k.add('metal', at(torus(0.037, 0.006, 10, 4), x, 0.99, 0.56, 0, 0, Math.PI / 2), chrome)
  k.add('trim', at(block(0.3, 0.07, 0.01), 0.34, 0.84, 0.546, -0.1), 0x08090b)
  // Steering wheel on its column.
  const wx = -0.336, wy = 1.152, wz = 0.427, tilt = 0.623
  const steer = (part, col) => k.add('trim', at(part, wx, wy, wz, tilt), col)
  steer(at(torus(0.159, 0.0155, 20, 6), 0, 0, 0, 0, Math.PI / 2), 0x0e0f12)
  steer(rbox(0.1, 0.075, 0.035, 0.015), 0x1b1d21)
  for (const a of [0, Math.PI, -Math.PI / 2])
    steer(tube([[0.03 * Math.cos(a), 0.03 * Math.sin(a), 0.004], [0.155 * Math.cos(a), 0.155 * Math.sin(a), 0]], [0.007, 0.014], { n: 5, caps: false, up: [0, 0, 1] }), 0x33363c)
  k.add('trim', rod([wx, wy - 0.01, wz + 0.015], [wx, 0.93, 0.6], 0.026, 8, 0.036), 0x1b1d21)

  // Bench: pedestal, two upholstered cushions, rolled backrests with a dark piping.
  k.add('paint', at(block(1.14, 0.38, 0.4), 0, 0.56, 0.02), [PAINT, () => 0.8])
  for (let i = 0; i < 4; i++) k.add('trim', at(block(0.42, 0.012, 0.006), 0, 0.5 + i * 0.03, 0.222), 0x08090b)
  k.add('trim', at(block(1.18, 0.035, 0.5), 0, 0.752, 0.0), 0x1b1d21)
  k.sym(() => {
    const x = 0.293
    k.add('trim', at(rbox(0.572, 0.108, 0.34, 0.045), x, 0.815, -0.08, -0.03), hide)
    k.add('trim', at(rbox(0.572, 0.112, 0.17, 0.05), x, 0.812, 0.17), hide)
    for (let i = 0; i < 3; i++) k.add('trim', at(rbox(0.566, 0.148, 0.1, 0.045), x, 0.945 + i * 0.137, -0.325 - i * 0.022, -0.15), hide)
    k.add('trim', at(rbox(0.6, 0.44, 0.05, 0.02), x, 1.085, -0.4, -0.15), 0x1b1d21)
    // Hip rail and grab loop.
    k.add('metal', tube([[0.6, 0.8, 0.16], [0.625, 0.93, 0.13], [0.627, 0.985, 0.03], [0.625, 0.99, -0.2], [0.61, 0.97, -0.37]], 0.012, { n: 5, seg: 9 }), chrome)
  })
}

function canopy(k) {
  // Moulded roof: turned-under drip edge, gutter and a crowned, ribbed top.
  const ring = (a, l, y, n = 5) =>
    many(0, 1, 24, (q) => q * Math.PI * 2).map((t) => {
      const c = Math.cos(t),
        s = Math.sin(t),
        r = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n)
      return [a * r * s, y, -0.05 + l * r * c]
    })
  const rows = [
    ring(0.56, 0.62, 1.94), ring(0.622, 0.685, 1.913), ring(0.642, 0.705, 1.916), ring(0.645, 0.708, 1.945),
    ring(0.628, 0.69, 1.968), ring(0.6, 0.662, 1.966), ring(0.575, 0.637, 1.984), ring(0.46, 0.52, 2.008), ring(0.24, 0.3, 2.022), ring(0.001, 0.06, 2.026),
  ].map((r) => r.slice(0, 24))
  k.add('paint', out(sheet(rows, { ring: true }), 1.95), cream, { crease: 38 })
  k.add('trim', at(block(0.86, 0.01, 0.94), 0, 1.94, -0.05), 0xb9b09b)
  // Continuous roll posts and cross tubes.
  k.sym(() => {
    k.add('metal', tube([[0.565, 0.8, 0.72], [0.562, 0.92, 0.695], [0.553, 1.4, 0.575], [0.545, 1.86, 0.46], [0.525, 1.935, 0.41]], [0.021, 0.021], { n: 7, seg: 7 }), 0x2b2e34)
    k.add('metal', tube([[0.575, 0.78, -0.5], [0.57, 1.0, -0.505], [0.555, 1.5, -0.52], [0.545, 1.86, -0.53], [0.525, 1.935, -0.5]], [0.021, 0.021], { n: 7, seg: 7 }), 0x2b2e34)
    k.add('trim', at(rbox(0.075, 0.03, 0.11, 0.012), 0.565, 0.855, 0.71, 0.1), black)
    // Mirror on a short stalk.
    k.add('metal', tube([[0.555, 1.32, 0.6], [0.62, 1.36, 0.6], [0.67, 1.38, 0.59]], 0.007, { n: 5 }), 0x2b2e34)
    k.add('trim', at(rbox(0.13, 0.1, 0.035, 0.016), 0.7, 1.4, 0.59, 0, 0.15), black)
    k.add('metal', at(block(0.11, 0.08, 0.004), 0.697, 1.4, 0.571, 0, 0.15), 0x9fb2c2)
  })
  k.add('metal', rod([-0.55, 1.18, -0.51], [0.55, 1.18, -0.51], 0.016, 7), 0x2b2e34)
  // Folding windscreen: two panes in a slim frame.
  const pane = (y0, y1) => {
    const z = (y) => 0.7 - (y - 0.9) * 0.252
    const rows2 = [y0, y1].map((y) => many(-0.53, 0.53, 8, (x) => [x, y, z(y) + 0.05 * (1 - (x / 0.53) ** 2)]))
    k.add('screen', facing(sheet(rows2), [0, 0, 1]), 0xbcd0d8)
    for (const r of rows2) k.add('trim', tube(r, [0.007, 0.011], { n: 5 }), black)
  }
  pane(0.95, 1.4)
  pane(1.42, 1.87)
  for (const x of [-0.35, 0.35]) k.add('metal', at(block(0.07, 0.05, 0.02), x, 1.41, 0.605, -0.25), chrome)
  // Wiper on the driver's side.
  k.add('trim', tube([[-0.25, 0.955, 0.745], [-0.31, 1.12, 0.7], [-0.33, 1.32, 0.645]], [0.005, 0.008], { n: 5 }), black)
}

function fittings(k) {
  const W = body.wall
  k.sym(() => {
    // Teardrop headlamps with a projector and a running light.
    const lamp = (u, v) => [lerp(body.x(0.27), body.x(0.555), u), lerp(0.545 + 0.03 * u, 0.655 + 0.045 * u, 0.5 + (v - 0.5) * (1 - 0.5 * Math.abs(2 * u - 1) ** 5))]
    k.add('metal', decal(W, lamp, 9, 4, 0.008, 0.006), 0x0b0c0f)
    k.add('lamp', decal(W, (u, v) => lamp(lerp(0.06, 0.94, u), lerp(0.8, 0.94, v)), 9, 1, 0.011), [0xfff4de, () => 1.4])
    k.add('lamp', decal(W, (u, v) => lamp(lerp(0.74, 0.92, u), lerp(0.2, 0.62, v)), 3, 1, 0.011), [0xff8a1c, () => 0.7])
    for (const u of [0.25, 0.53]) {
      const [t, y] = lamp(u, 0.42),
        p = W(t, y),
        n = normalOn(W, t, y),
        yaw = Math.atan2(n[0], n[2]) * 0.8
      const eye = (part) => at(at(part, 0, 0, 0, 0, -Math.PI / 2), ...p, 0, yaw)
      k.add('metal', eye(lathe([[0, 0.034], [0.022, 0.033], [0.02, 0.027], [0.006, 0.024]], 14)), 0xb9c0c8, { crease: 35 })
      k.add('lamp', eye(lathe([[0.007, 0.0255], [0.016, 0.018], [0.02, 0.0005]], 12)), [0xeaf3ff, () => 1.1])
    }
    // Rear lamps stand upright on the corners of the pod.
    const rear = (u, v) => [lerp(body.x(0.43, -1), body.x(0.585, -1), u), lerp(0.53, 0.72, v)]
    k.add('metal', decal(W, rear, 5, 3, 0.008, 0.005), 0x2a0508)
    k.add('lamp', decal(W, (u, v) => rear(lerp(0.1, 0.9, u), lerp(0.62, 0.92, v)), 4, 1, 0.011), [0xff1426, () => 1.2])
    k.add('lamp', decal(W, (u, v) => rear(lerp(0.1, 0.9, u), lerp(0.36, 0.54, v)), 4, 1, 0.011), [0xff8a1c, () => 0.6])
    k.add('lamp', decal(W, (u, v) => rear(lerp(0.1, 0.9, u), lerp(0.1, 0.28, v)), 4, 1, 0.011), [0xfff2e2, () => 0.5])
    for (const z of [-axle, axle]) wheel(k, 0.553, R, z, { r: R, w: 0.18, rim: 0.155, seg: 20, twin: false, spokes: 6, disc: false })
  })
  // Grille mouth with blades, wrapped bumpers and plates.
  const mouth = (u, v) => [body.x(lerp(-0.4, 0.4, u) * lerp(1, 0.86, v)), lerp(0.375, 0.47, v)]
  k.add('trim', decal(W, mouth, 10, 2, 0.007, 0.004), 0x050607)
  for (const v of [0.28, 0.72])
    k.add('metal', tube(many(0.04, 0.96, 8, (u) => push(W(...mouth(u, v)), [0, 0, 1], 0.01)), [0.008, 0.006], { n: 5, caps: false }), 0x3a3e45)
  k.add('trim', tube(many(-0.57, 0.57, 8, (x) => push(W(body.x(x), 0.31), [0, 0, 1], 0.018)), [0.03, 0.05], { n: 7 }), black)
  k.add('trim', tube(many(-0.6, 0.6, 8, (x) => [x, 0.33, W(-Math.abs(body.x(Math.abs(x) + 1e-5, -1)), 0.33)[2] - 0.012]), [0.03, 0.055], { n: 7 }), black)
  const z = W(Math.PI, 0.5)[2]
  k.add('trim', at(block(0.46, 0.13, 0.02), 0, 0.49, z - 0.006), 0x0b0c0e)
  k.add('trim', at(block(0.42, 0.1, 0.01), 0, 0.49, z - 0.018), 0xf2ead2)
  k.add('trim', at(text('CHAOS', 0.058), 0, 0.487, z - 0.0245, 0, Math.PI), 0x7a1230)
  k.sym(() => k.add('trim', seam(W, many(1e-4, 0.37, 6, (x) => [body.x(x, -1), 0.62]), 0.007, 0.007), 0x08090b))
  // Tubular rail round the load deck.
  k.add('metal', tube([[-0.53, 0.82, -0.62], [-0.54, 0.96, -0.66], [-0.54, 0.98, -0.8], [-0.53, 0.98, -1.04], [-0.45, 0.98, -1.11], [0, 0.98, -1.13], [0.45, 0.98, -1.11], [0.53, 0.98, -1.04], [0.54, 0.98, -0.8], [0.54, 0.96, -0.66], [0.53, 0.82, -0.62]], 0.013, { n: 5, seg: 24 }), chrome)
  for (const x of [-0.42, 0, 0.42]) k.add('metal', rod([x, 0.8, -1.09], [x, 0.98, -1.115], 0.01, 6), chrome)
}

export const cart = garage(() => {
  const k = new Kit()
  shell(k)
  cabin(k)
  canopy(k)
  fittings(k)
  return k
})
