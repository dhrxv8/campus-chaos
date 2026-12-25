import {
  PAINT, Kit, at, block, clamp, curve, decal, ellipsoid, facing, garage, lathe, lerp, mix3, push, normalOn, rbox, ringOf, rod,
  seam, sheet, skin, smoothstep, text, torus, tube, wheel,
} from './vehicles-kit.js'

// A compact five-door delivery hatchback. Unbranded, 3.84 m long.
const L = 1.92,
  axle = 1.235,
  R = 0.338,
  arch = 0.388,
  sill = 0.235
const black = 0x15171b,
  gloss = 0x0b0c0f,
  chrome = 0xd5d9de,
  gold = 0xffb629

const flat = curve([[0, 0], [0.62, 0], [0.9, 0.055], [1.05, 0.09]])
const body = skin({
  L,
  a: 0.892,
  front: 4.3,
  rear: 5.2,
  offset({ nx, nz, z }, y) {
    const side = Math.abs(nx),
      f = Math.max(0, nz) ** 1.5,
      b = Math.max(0, -nz) ** 1.5
    // Flanks: tucked sill, waisted doors, a shoulder line that catches light, flared arches.
    let d = side * (-0.05 * smoothstep(0.42 - y, 0, 0.2) - flat(y))
    const door = Math.exp(-((z / 0.72) ** 4))
    d -= side * door * 0.026 * Math.exp(-(((y - 0.47) / 0.13) ** 2))
    d += side * 0.012 * smoothstep(y, 0.68, 0.755) * (1 - smoothstep(y, 0.755, 0.84))
    for (const w of [-axle, axle]) {
      const q = Math.hypot(z - w, y - R)
      d += side * 0.024 * (1 - smoothstep(q, arch, arch + 0.13))
    }
    // Nose: chin, bumper, then a face leaning back into the bonnet.
    d += f * (-0.1 * smoothstep(0.36 - y, 0, 0.16) - 0.17 * Math.max(0, (y - 0.52) / 0.26) ** 1.7)
    // Tail: bumper shelf and an upright hatch.
    d += b * (-0.07 * smoothstep(0.38 - y, 0, 0.16) - 0.045 * smoothstep(y, 0.58, 0.78) - 0.05 * Math.max(0, (y - 0.64) / 0.36) ** 2)
    return d
  },
})
const shoulder = curve([[-1.92, 0.985], [-1.4, 0.975], [-0.6, 0.945], [0.5, 0.9], [1.1, 0.86], [1.6, 0.8], [1.92, 0.742]])
const topOf = (t) => shoulder(body.plan(t).z)

// Glasshouse. A station is a pair of angles, at the belt and at the cantrail.
const lower = skin({ L: 1.35, a: 0.785, front: 3.4, rear: 5, offset: () => 0 }),
  upper = skin({ L: 0.9, a: 0.645, front: 3.6, rear: 4.6, offset: () => 0 })
const lowZ = -0.4,
  highZ = -0.62,
  rail = 1.425
const belt = curve([[-1.75, 1.0], [-0.5, 0.965], [0.55, 0.925], [0.93, 0.948]])
function house([t, u], w) {
  const a = lower.plan(t),
    b = upper.plan(u),
    y0 = belt(a.z + lowZ),
    bow = 0.034 * Math.sin(Math.PI * clamp(w, 0, 1))
  return [
    lerp(a.x, b.x, w) + lerp(a.nx, b.nx, w) * bow,
    lerp(y0, rail, w),
    lerp(a.z + lowZ, b.z + highZ, w) + lerp(a.nz, b.nz, w) * bow,
  ]
}
const pairZ = (z, zt) => [lower.z(z - lowZ), upper.z(zt - highZ)]
const pairX = (x, xt, end = 1) => [lower.x(x, end), upper.x(xt, end)]
// Continuous version for trim that crosses stations.
const cabin = (half) => (s, w) => {
  const i = clamp(Math.floor(s), 0, half.length - 2),
    k = s - i
  return house([lerp(half[i][0], half[i + 1][0], k), lerp(half[i][1], half[i + 1][1], k)], w)
}

// Bonnet and ledge between the shoulder and the glass.
const inner = (t) => {
  const z = body.plan(t).z,
    s = Math.sign(t) || 1,
    A = Math.abs(t)
  const zf = 0.55,
    zr = -1.45,
    tf = body.z(zf),
    tr = body.z(zr)
  let u
  if (A < tf) u = (A / tf) * lower.z(zf - lowZ)
  else if (A > tr) u = Math.PI - ((Math.PI - A) / (Math.PI - tr)) * (Math.PI - lower.z(zr - lowZ))
  else u = lower.z(z - lowZ)
  const p = house([u * s, upper.z(0)], 0)
  return [p[0] * 0.985, p[1] - 0.004, p[2] - 0.012 * Math.sign(p[2] - lowZ)]
}
const deck = (t, u) => {
  const e = body.wall(t, topOf(t)),
    i = inner(t),
    p = mix3(e, i, u)
  p[1] = lerp(e[1], i[1], 1 - (1 - u) ** 1.55) + 0.022 * (1 - Math.exp(-u * Math.hypot(e[0] - i[0], e[2] - i[2]) * 60))
  return p
}

function shell(k) {
  const half = [0, 0.13, 0.26, 0.39, 0.5, 0.59, 0.67].map((x) => [body.x(x), sill])
  const bottom = (z) => Math.min(sill + 0.012, 1) // sill line
  half.push([body.z(axle + arch + 0.045), bottom()])
  const well = (w) => {
    half.push([body.z(w + arch), bottom()])
    for (let i = 0; i <= 8; i++) {
      const c = Math.cos((i / 8) * Math.PI)
      half.push([body.z(w + arch * c), R + arch * Math.sqrt(Math.max(0, 1 - c * c))])
    }
    half.push([body.z(w - arch), bottom()])
  }
  well(axle)
  for (const z of [0.62, 0.34, 0.05, -0.24, -0.54]) half.push([body.z(z), bottom()])
  well(-axle)
  for (const x of [0.8, 0.72, 0.6, 0.45, 0.3, 0.15, 0]) half.push([Math.abs(body.x(x, -1)) || Math.PI, sill])
  half[half.length - 1][0] = Math.PI
  const ring = ringOf(half)
  const rows = []
  for (const [d, dy] of [[0.36, 0.05], [0.035, 0.012]])
    rows.push(
      ring.map(([t, y]) => {
        const p = body.wall(t, y),
          q = body.plan(t)
        return [p[0] - Math.sign(q.x) * d * Math.min(1, Math.abs(q.x) * 4) * Math.min(1, Math.abs(q.nx) * 3), p[1] + (y < 0.3 ? dy : 0), p[2] - q.nz * d]
      }),
    )
  const levels = [0, 0.14, 0.32, 0.52, 0.7, 0.86, 1]
  for (const v of levels) rows.push(ring.map(([t, y]) => body.wall(t, lerp(y, topOf(t), v))))
  for (const u of [0.03, 0.12, 0.34, 0.66, 1]) rows.push(ring.map(([t]) => deck(t, u)))
  const part = sheet(rows, { ring: true, tag: (j, i) => (j < 1 && ring[i][1] < 0.3 && ring[(i + 1) % ring.length][1] < 0.3 ? null : j < 2 ? 'well' : 'skin') })
  k.add('paint', facingOut(part, 0.6), PAINT, {
    crease: 52,
    tags: { skin: ['paint', [PAINT, (p) => 0.72 + 0.28 * smoothstep(p[1], 0.2, 0.5)]], well: ['trim', 0x08090b] },
  })
  k.add('trim', at(block(1.1, 0.16, 3.3), 0, 0.3, 0), 0x08090b)
  k.add('trim', at(block(1.56, 0.1, 1.62), 0, 0.29, 0), 0x08090b)
  for (const s of [-1, 1]) for (const w of [-axle, axle]) k.add('trim', at(block(0.06, 0.46, 0.76), s * 0.5, 0.47, w), 0x060709)

  // Cladding follows the arches and sills in one run.
  const lip = half.slice(8, half.length - 7)
  k.sym(() => {
    for (const w of [-axle, axle]) {
      const rows2 = [[], [], [], []]
      for (let i = 0; i <= 14; i++) {
        const a = -0.27 + (i / 14) * (Math.PI + 0.54)
        ;[[arch - 0.006, -0.02], [arch - 0.004, 0.011], [arch + 0.036, 0.012], [arch + 0.043, -0.004]].forEach(([q, h], j) => {
          const z = w + q * Math.cos(a),
            y = Math.max(0.215, R + q * Math.sin(a)),
            t = body.z(z)
          rows2[j].push(push(body.wall(t, y), normalOn(body.wall, t, y), h))
        })
      }
      k.add('trim', facing(sheet(rows2), [1, 0, 0]), black, { crease: 35 })
    }
    k.add('trim', decal(body.wall, (u, v) => [body.z(lerp(0.86, -0.86, u)), lerp(0.225, 0.315, v)], 8, 2, 0.012, 0.014), black)
  })
  return lip
}
// Wind a body sheet away from its own axis.
function facingOut(part, y) {
  let v = 0
  for (const [a, b, c] of part.f) {
    const [p, q, r] = [part.p[a], part.p[b], part.p[c]],
      e = q.map((x, i) => x - p[i]),
      g = r.map((x, i) => x - p[i])
    v += (e[1] * g[2] - e[2] * g[1]) * p[0] + (e[2] * g[0] - e[0] * g[2]) * (p[1] - y) + (e[0] * g[1] - e[1] * g[0]) * p[2]
  }
  if (v < 0) for (const f of part.f) [f[1], f[2]] = [f[2], f[1]]
  return part
}

function glasshouse(k) {
  // Station names mark pillar edges: windscreen, A, front door, B, rear door, C, backlight.
  const half = [
    [0, 0], pairX(0.22, 0.18), pairX(0.42, 0.35), pairX(0.57, 0.475), pairX(0.655, 0.545),
    pairZ(0.53, 0.0), pairZ(0.3, -0.12), pairZ(0.04, -0.26), pairZ(-0.25, -0.4),
    pairZ(-0.33, -0.47), pairZ(-0.62, -0.68), pairZ(-0.92, -0.9), pairZ(-1.24, -1.12),
    pairZ(-1.5, -1.36), pairX(0.6, 0.5, -1), pairX(0.44, 0.36, -1), pairX(0.22, 0.18, -1), [Math.PI, Math.PI],
  ]
  const ring = ringOf(half, true),
    n = half.length - 1
  const col = (i) => (i < n ? i : 2 * n - 1 - i)
  const levels = [-0.04, 0.05, 0.18, 0.5, 0.74, 0.9, 1]
  const kind = (j, i) => {
    const c = col(i)
    if (c === 8) return 'post'
    const front = c < 4,
      side = c > 4 && c < 12,
      back = c > 13
    if (j > 0 && j < 5 && (front || side || (back && j > 1))) return 'glass'
    return 'paint'
  }
  const rows = levels.map((w) => ring.map((s) => house(s, w)))
  const edge = ring.map((s) => house(s, 1))
  const roof = (s, h) =>
    edge.map(([x, y, z]) => [x * s, y + h, highZ + (z - highZ) * (0.3 + 0.7 * s)])
  rows.push(roof(0.975, 0.017), roof(0.92, 0.031), roof(0.74, 0.047), roof(0.4, 0.06), roof(0, 0.066))
  k.add('paint', facingOut(sheet(rows, { ring: true, tag: kind }), 1.1), PAINT, {
    crease: 60,
    tags: { paint: ['paint', PAINT], glass: ['glass', 0x10161d], post: ['metal', gloss] },
  })
  // Headlining and pillar trims seen through the glass.
  const lining = [0, 0.05, 0.9].map((w) => ring.map((s) => house(s, w).map((v, i) => (i === 1 ? v - 0.012 : i === 0 ? v * 0.955 : highZ + (v - highZ) * 0.965))))
  lining.push(edge.map(([x, y, z]) => [0, y + 0.02, highZ + (z - highZ) * 0.3]))
  const inside = facingOut(sheet(lining, { ring: true, tag: (j, i) => (j === 1 && kind(3, i) === 'glass' ? null : 'l') }), 1.1)
  for (const f of inside.f) [f[1], f[2]] = [f[2], f[1]]
  k.add('trim', inside, 0x34363b)

  // Black surrounds make each pane read as set into the body.
  const s = cabin(half)
  const frame = (a, b, lo, hi, width = 0.018) => {
    const path = [],
      m = Math.max(2, Math.round((b - a) * 1.5))
    for (let i = 0; i <= m; i++) path.push([lerp(a, b, i / m), lo])
    for (let i = 1; i <= 3; i++) path.push([b, lerp(lo, hi, i / 3)])
    for (let i = 1; i <= m; i++) path.push([lerp(b, a, i / m), hi])
    for (let i = 1; i <= 3; i++) path.push([a, lerp(hi, lo, i / 3)])
    k.add('metal', seam(s, path, width, 0.004), gloss)
  }
  k.sym(() => {
    frame(5, 8, 0.05, 0.9)
    frame(9, 12, 0.05, 0.9)
    // Quarter-light divider.
    k.add('metal', seam(s, [0.05, 0.3, 0.6, 0.9].map((w) => [11.15, w]), 0.022, 0.005), gloss)
    // Bright waist moulding.
    k.add('metal', seam(s, Array.from({ length: 9 }, (_, i) => [lerp(4.95, 12.1, i / 8), 0.022]), 0.014, 0.007), chrome)
    // Windscreen and backlight halves.
    const scr = (from, to, lo, hi, w) => k.add('metal', seam(s, [...[0, 0.33, 0.66, 1].map((q) => [lerp(from, to, q), lo]), ...[0.33, 0.66, 1].map((q) => [to, lerp(lo, hi, q)]), ...[0.33, 0.66, 1].map((q) => [lerp(to, from, q), hi])], w, 0.009), gloss)
    scr(0, 4, 0.05, 0.9, 0.034)
    scr(17, 14, 0.18, 0.9, 0.034)
  })
  return s
}

function lights(k) {
  const W = body.wall
  // A tapered lamp blade that wraps from the face round to the wing.
  const lampShape = (x0, z1, end, lo, hi) => {
    const a = Math.abs(body.x(x0, end)),
      b = Math.abs(body.z(z1))
    return (u, v) => {
      const pinch = 1 - 0.55 * Math.abs(2 * u - 1) ** 7
      const l = lo(u),
        h = hi(u),
        m = (l + h) / 2
      return [lerp(a, b, u), m + (v - 0.5) * (h - l) * pinch]
    }
  }
  const zone = (f, u0, u1, v0, v1) => (u, v) => f(lerp(u0, u1, u), lerp(v0, v1, v))
  const head = lampShape(0.4, 1.47, 1, (u) => lerp(0.588, 0.688, u), (u) => lerp(0.668, 0.782, u ** 0.8))
  const tail = lampShape(0.43, -1.6, -1, (u) => lerp(0.735, 0.755, u), (u) => lerp(0.835, 0.905, u))
  k.sym(() => {
    k.add('metal', decal(W, head, 12, 2, 0.008, 0.005), gloss)
    // Running light along the brow with a hook at its inner end.
    k.add('lamp', decal(W, zone(head, 0.04, 0.95, 0.78, 0.93), 14, 1, 0.009), [0xfff4de, () => 1.5])
    k.add('lamp', decal(W, zone(head, 0.035, 0.075, 0.16, 0.8), 1, 3, 0.009), [0xfff4de, () => 1.5])
    k.add('lamp', decal(W, zone(head, 0.72, 0.95, 0.12, 0.3), 5, 1, 0.009), [0xff8a1c, () => 0.75])
    // Two projector modules sit proud in bright bezels.
    for (const u of [0.24, 0.47]) {
      const [t, y] = head(u, 0.42),
        p = W(t, y),
        n = normalOn(W, t, y)
      const yaw = Math.atan2(n[0], n[2]) * 0.8
      const eye = (part) => at(at(part, 0, 0, 0, 0, -Math.PI / 2, 0), p[0], p[1], p[2] - 0.001, 0, yaw, 0)
      k.add('metal', eye(lathe([[0.0, 0.031], [0.018, 0.03], [0.017, 0.025], [0.004, 0.022]], 16)), 0xb9c0c8, { crease: 35 })
      k.add('lamp', eye(lathe([[0.005, 0.0235], [0.013, 0.017], [0.0165, 0.0005]], 14)), [0xeaf3ff, () => 1.15])
    }
    k.add('metal', decal(W, tail, 12, 2, 0.009, 0.005), 0x2a0508)
    k.add('lamp', decal(W, zone(tail, 0.05, 0.94, 0.7, 0.87), 14, 1, 0.013), [0xff1426, () => 1.3])
    k.add('lamp', decal(W, zone(tail, 0.05, 0.94, 0.16, 0.3), 12, 1, 0.013), [0xff1426, () => 0.95])
    k.add('lamp', decal(W, zone(tail, 0.86, 0.93, 0.2, 0.8), 1, 3, 0.013), [0xff1426, () => 1.3])
    k.add('lamp', decal(W, zone(tail, 0.1, 0.32, 0.38, 0.6), 4, 1, 0.013), [0xfff2e2, () => 0.5])
    k.add('lamp', decal(W, zone(tail, 0.4, 0.76, 0.38, 0.6), 6, 1, 0.013), [0xff8a1c, () => 0.6])
  })
  // Full-width garnish ties the lamps together at both ends.
  const F = (x, end) => body.x(x, end)
  k.add('metal', decal(W, (u, v) => [F(lerp(-0.41, 0.41, u)), lerp(0.612, 0.652, v)], 12, 2, 0.007, 0.01), gloss)
  k.add('metal', decal(W, (u, v) => [F(lerp(-0.4, 0.4, u)), lerp(0.654, 0.661, v)], 12, 1, 0.009), chrome)
  const rearX = (x) => (x >= 0 ? 1 : -1) * Math.abs(body.x(Math.abs(x) || 1e-6, -1))
  for (const s of [-1, 1])
    k.add('metal', decal(W, (u, v) => [s * Math.abs(body.x(lerp(0.0005, 0.44, u), -1)), lerp(0.775, 0.8, v)], 6, 1, 0.006), chrome)

  // Lower intake: deep black mouth, blades, side vents with fog lamps, splitter.
  const mouth = (u, v) => {
    const y = lerp(0.3, 0.475, v)
    return [F(lerp(-1, 1, u) * lerp(0.5, 0.42, v)), y]
  }
  k.add('trim', decal(W, mouth, 12, 3, 0.004, 0.012), 0x050607)
  for (let i = 0; i < 3; i++) {
    const v = 0.18 + i * 0.32
    k.add('metal', tube(Array.from({ length: 9 }, (_, j) => {
      const [t, y] = mouth(lerp(0.03, 0.97, j / 8), v)
      return push(W(t, y), normalOn(W, t, y), 0.006)
    }), [0.009, 0.006], { n: 5, caps: false }), 0x30343a)
  }
  k.sym(() => {
    k.add('trim', decal(W, (u, v) => [F(lerp(0.585, 0.73, u)), lerp(0.355 + 0.03 * u, 0.455 + 0.035 * u, v)], 4, 3, 0.007, 0.004), 0x050607)
    k.add('lamp', decal(W, (u, v) => [F(lerp(0.61, 0.7, u)), lerp(0.4 + 0.02 * u, 0.42 + 0.02 * u, v)], 3, 1, 0.01), [0xfff4de, () => 0.85])
    k.add('trim', decal(W, (u, v) => [Math.abs(body.x(lerp(0.62, 0.78, u), -1)), lerp(0.42, 0.455, v)], 4, 1, 0.006), 0x050607)
    k.add('lamp', decal(W, (u, v) => [Math.abs(body.x(lerp(0.635, 0.765, u), -1)), lerp(0.428, 0.447, v)], 4, 1, 0.009), [0xd31022, () => 0.7])
  })
  k.add('trim', tube(Array.from({ length: 15 }, (_, j) => {
    const p = W(F(lerp(-0.72, 0.72, j / 14)), 0.235)
    return [p[0], 0.222, p[2] + 0.02]
  }), [0.05, 0.014], { n: 6 }), black)
  k.add('trim', tube(Array.from({ length: 15 }, (_, j) => {
    const x = lerp(-0.76, 0.76, j / 14),
      p = W(rearX(x), 0.28)
    return [x, 0.29, p[2] + 0.005]
  }), [0.05, 0.075], { n: 7 }), black)
}

function details(k, s) {
  const W = body.wall
  const gap = 0x07080a
  const line = (surf, path, w) => k.add('trim', seam(surf, path, w), gap)
  const many = (a, b, n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(lerp(a, b, i / n)))
  k.sym(() => {
    const zAt = (z, y) => [body.z(z), y]
    // Door shut lines: front edge, B post, and the rear door cut round the arch.
    line(W, [...many(0.9, 0.36, 5, (y) => zAt(0.66 + 0.03 * Math.sin(y * 3), y)), ...many(0.62, -0.7, 5, (z) => zAt(z, 0.335))])
    line(W, many(0.935, 0.335, 6, (y) => zAt(-0.29, y)))
    line(W, [...many(0.335, 0.52, 2, (y) => zAt(-0.72, y)), zAt(-0.735, 0.66), zAt(-0.79, 0.76), zAt(-0.9, 0.84), zAt(-1.04, 0.9), zAt(-1.16, 0.958)])
    // Bonnet shut line and wing seam.
    line(deck, [...many(0, 0.95, 6, (x) => [body.x(x * 0.68), 0.05]), ...many(1.5, 0.98, 5, (z) => [body.z(z), lerp(0.09, 0.16, (1.5 - z) / 0.5)]), ...many(0.3, 0.86, 3, (u) => [body.z(0.92), u])], 0.008)
    // Tailgate cut and bumper seams.
    const rx = (x) => Math.abs(body.x(Math.max(x, 1e-4), -1))
    k.add('trim', seam(W, [...many(0, 0.66, 8, (x) => [rx(x), 0.685]), [rx(0.7), 0.705], [rx(0.71), 0.74]], 0.008, 0.012), gap)
    // Handles: scooped cup and a bright pull.
    for (const z of [-0.13, -0.98]) {
      const y = 0.795 + (z < -0.5 ? 0.02 : 0),
        t = body.z(z)
      k.add('trim', decal(W, (u, v) => [body.z(z + lerp(0.075, -0.075, u)), y + lerp(-0.026, 0.02, v)], 4, 2, 0.002, 0.001), 0x120f12)
      const p = W(t, y)
      k.add('paint', tube([[p[0] - 0.008, y, z + 0.105], [p[0] + 0.022, y + 0.003, z + 0.075], [p[0] + 0.027, y + 0.004, z], [p[0] + 0.022, y + 0.003, z - 0.075], [p[0] - 0.008, y, z - 0.105]], [0.009, 0.014], { n: 6, seg: 8 }), PAINT)
    }
    // Fuel-door seam is only on one side in life; a delivery stripe runs along both.
    k.add('paint', decal(W, (u, v) => {
      const z = lerp(0.82, -0.8, u)
      return [body.z(z), lerp(0.375, 0.405, v) + 0.0]
    }, 8, 1, 0.0035), gold)
    // Door mirrors with a folding foot, glass and repeater.
    const mx = 0.915, my = 0.985, mz = 0.5
    k.add('trim', tube([[0.79, 0.93, 0.5], [0.85, 0.945, 0.51], [0.9, 0.965, 0.515]], [0.035, 0.013], { n: 6 }), black)
    const pod = ellipsoid(0.112, 0.071, 0.075, 12, 6)
    for (const q of pod.p) {
      q[0] = Math.sign(q[0]) * 0.112 * Math.abs(q[0] / 0.112) ** 0.8
      q[2] = q[2] < 0 ? Math.max(q[2], -0.03) : q[2]
    }
    k.add('paint', at(pod, mx, my, mz, 0, 0.1, 0.05), PAINT)
    k.add('metal', at(block(0.178, 0.098, 0.006), mx, my, mz - 0.031, 0, 0.1, 0.05), 0x9fb2c2)
    k.add('lamp', tube([[mx + 0.02, my + 0.004, mz + 0.073], [mx + 0.075, my + 0.008, mz + 0.05], [mx + 0.106, my + 0.011, mz + 0.012]], [0.004, 0.006], { n: 5 }), [0xff8a1c, () => 0.6])
    // Roof rails.
    const r = many(0.0, 1, 8, (q) => {
      const p = house(pairZ(0, lerp(-0.12, -1.2, q)), 1)
      return [p[0] - 0.045, p[1] + (q === 0 || q === 1 ? 0.024 : 0.055), p[2]]
    })
    k.add('metal', tube(r, [0.011, 0.009], { n: 6 }), 0x2a2d33)
    // Wipers park against the cowl.
    const foot = [0.5, 0.965, 0.8]
    const g = (x, w) => push(house([lower.x(x), upper.x(x * 0.8)], w), [0, 0.55, 0.83], 0.012)
    k.add('trim', tube([foot, g(0.3, 0.1), g(0.12, 0.12)], [0.008, 0.006], { n: 5 }), 0x0a0b0d)
    k.add('trim', tube([g(0.46, 0.06), g(0.28, 0.115), g(0.08, 0.12), g(0.001, 0.11)], [0.005, 0.009], { n: 5 }), 0x0a0b0d)
    // Washer jets and bonnet power crease.
    k.add('paint', tube(many(0.12, 0.9, 6, (u) => push(deck(body.x(0.44), u), [0, 1, 0], -0.0035)), [0.018, 0.0085], { n: 6, caps: false }), PAINT)
  })
  // Cowl panel.
  k.add('trim', tube(many(-0.6, 0.6, 10, (x) => { const p = house([lower.x(x), upper.x(x * 0.8)], 0); return [p[0], p[1] - 0.004, p[2] + 0.025] }), [0.05, 0.012], { n: 6 }), 0x0d0e11)
  // Roof spoiler with high-level brake lamp, rear wiper, aerial.
  const lipRow = (dz, dy, q) => many(-0.53, 0.53, 10, (x) => { const p = house([lower.x(x, -1), upper.x(x, -1)], 1); return [p[0] * q, p[1] + dy, p[2] - dz] })
  const wing = [lipRow(-0.13, 0.045, 0.97), lipRow(0, 0.034, 1), lipRow(0.1, 0.016, 0.99), lipRow(0.135, 0.002, 0.98), lipRow(0.128, -0.014, 0.97), lipRow(0.02, -0.03, 0.97), lipRow(-0.13, 0.0, 0.97)]
  k.add('paint', facingOut(sheet(wing), 1.44), PAINT, { crease: 40 })
  const brake = house([Math.PI, Math.PI], 1)
  k.add('lamp', at(block(0.34, 0.013, 0.012), 0, brake[1] - 0.007, brake[2] - 0.133), [0xff1426, () => 1.2])
  const bw = (x, w) => push(house([(x < 0 ? -1 : 1) * Math.abs(lower.x(Math.abs(x) + 1e-5, -1)), (x < 0 ? -1 : 1) * Math.abs(upper.x(Math.abs(x) * 0.8 + 1e-5, -1))], w), [0, 0.3, -0.95], 0.014)
  k.add('trim', at(lathe([[0, 0.028], [0.02, 0.026], [0.03, 0.001]], 12), ...bw(0, 0.2), 0, Math.PI / 2), 0x0a0b0d)
  k.add('trim', tube([bw(0, 0.2), bw(0.18, 0.3), bw(0.32, 0.34)], [0.006, 0.008], { n: 5 }), 0x0a0b0d)
  k.add('trim', rod([0, 1.485, -1.24], [0, 1.56, -1.36], 0.014, 6, 0.004), black)

  // Plates. The back one sits in the hatch recess.
  const rear = W(Math.PI, 0.55)
  k.add('trim', at(block(0.6, 0.15, 0.03), 0, 0.545, rear[2] - 0.002), 0x0a0b0d)
  k.add('trim', at(block(0.5, 0.115, 0.012), 0, 0.545, rear[2] - 0.02), 0xf2ead2)
  k.add('trim', at(text('CHAOS', 0.066), 0, 0.541, rear[2] - 0.0275, 0, Math.PI), 0x7a1230)
  const nose = W(0, 0.4)
  k.add('trim', at(block(0.5, 0.115, 0.014), 0, 0.392, nose[2] + 0.018), 0xf2ead2)
  k.add('trim', at(text('CHAOS', 0.066), 0, 0.388, nose[2] + 0.0265), 0x7a1230)
  // Exhaust.
  k.add('metal', at(at(lathe([[-0.06, 0.03], [0.05, 0.034], [0.054, 0.03], [0.045, 0.026], [-0.05, 0.024]], 14), 0, 0, 0, 0, Math.PI / 2), -0.5, 0.235, -1.86), chrome)
}

function roofSign(k) {
  const y = 1.66
  // Lozenge light box on two feet.
  const ring = (z, a, h) =>
    Array.from({ length: 28 }, (_, i) => {
      const t = ((i + 0.5) / 28) * Math.PI * 2,
        c = Math.cos(t),
        s = Math.sin(t),
        r = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** (-1 / 5)
      return [a * r * c, y + h * r * s - 0.0, z - 0.42]
    })
  const rows = [ring(-0.105, 0.38, 0.098), ring(-0.092, 0.402, 0.113), ring(0.092, 0.402, 0.113), ring(0.105, 0.38, 0.098)]
  const p = sheet(rows, { ring: true })
  k.add('trim', facingOut2(p, y), 0x641029, { crease: 40 })
  for (const s of [-1, 1]) {
    const face = Array.from({ length: 28 }, (_, i) => rows[s < 0 ? 0 : 3][i])
    const mid = [0, y, -0.42 + s * 0.112]
    const f = { p: [...face, mid], f: face.map((_, i) => [i, (i + 1) % 28, 28, 0]) }
    k.add('lamp', facing(f, [0, 0, s]), [gold, () => 0.95])
    k.add('trim', at(text('DELIVERY', 0.095, 0.2), 0, y, -0.42 + s * 0.1135, 0, s < 0 ? Math.PI : 0), 0x5a0c22)
    k.add('trim', at(block(0.07, 0.07, 0.2), s * 0.27, 1.525, -0.42), black)
  }
  k.add('trim', at(block(0.72, 0.022, 0.17), 0, 1.545, -0.42), black)
}
const facingOut2 = (part, y) => {
  const [a, b, c] = part.f[0].map((i) => part.p[i])
  const n = [0, 1, 2].map((i) => (b[(i + 1) % 3] - a[(i + 1) % 3]) * (c[(i + 2) % 3] - a[(i + 2) % 3]) - (b[(i + 2) % 3] - a[(i + 2) % 3]) * (c[(i + 1) % 3] - a[(i + 1) % 3]))
  return n[0] * a[0] + n[1] * (a[1] - y) < 0 ? { p: part.p, f: part.f.map(([i, j, l, t]) => [i, l, j, t]) } : part
}

function interior(k) {
  const cloth = 0x3b3d44
  k.add('trim', at(block(1.42, 0.05, 2.5), 0, 0.79, -0.4), 0x17181b)
  k.add('trim', at(block(1.36, 0.17, 0.34), 0, 0.89, 0.5), 0x202227)
  const seat = (x, z, w, h, tilt) => k.add('trim', at(rbox(w, h, 0.13, 0.05), x, 0.8 + h / 2, z, tilt), cloth)
  for (const s of [-1, 1]) {
    seat(s * 0.36, -0.36, 0.46, 0.46, -0.2)
    k.add('trim', at(rbox(0.27, 0.15, 0.09, 0.04), s * 0.36, 1.32, -0.45, -0.12), cloth)
    k.add('trim', at(rbox(0.24, 0.13, 0.08, 0.035), s * 0.4, 1.21, -1.26, -0.12), cloth)
  }
  seat(0, -1.14, 1.2, 0.36, -0.24)
  k.add('trim', at(torus(0.17, 0.015, 16, 5), 0.36, 1.03, 0.2, 0, Math.PI / 2 - 0.0, 0.42, 'YXZ'), 0x0d0e10)
  k.add('trim', at(block(0.3, 0.035, 0.03), 0.36, 1.03, 0.2, 0.42), 0x0d0e10)
  k.add('trim', rod([0.36, 1.03, 0.2], [0.36, 0.93, 0.42], 0.03, 6), 0x0d0e10)
  k.add('lamp', at(block(0.24, 0.1, 0.012), 0.02, 1.0, 0.33, 0.2), [0x4d86b8, () => 0.35])
  k.add('trim', at(block(0.2, 0.05, 0.03), 0, 1.34, 0.1), 0x0d0e10)
}

export const car = garage(() => {
  const k = new Kit()
  shell(k)
  const s = glasshouse(k)
  lights(k)
  details(k, s)
  roofSign(k)
  interior(k)
  k.sym(() => {
    for (const z of [-axle, axle]) wheel(k, 0.745, R, z, { r: R, w: 0.205, rim: 0.225, seg: 24 })
  })
  return k
})
