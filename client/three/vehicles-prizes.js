import * as T from 'three'
import { Kit, PAINT, garage, sheet, outward, facing, tube, rbox, block, at, rod, torus, lathe, ellipsoid, text, plate, wheel, curve } from './vehicles-kit.js'
import { maroon, gold } from './geometry.js'

// The rides worth working for: a leaf blower with ambitions, a helicopter and an open sports car
// with room for four. All original shapes with made-up badges.
const black = 0x15161a, dark = 0x24272d, chrome = 0xcfd5dc, leather = 0x7c2a22, cream = 0xf3e8cf
const many = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => f(a + ((b - a) * i) / n))
const N = 36
// One slice of a body: a rounded box, `n` higher for squarer.
const slice = (z, a, low, top, n = 3.2, crown = 0, tuck = 0) =>
  Array.from({ length: N }, (_, i) => {
    const t = ((i + 0.5) / N) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n)
    const u = r * s, v = r * c
    return [u * a * (1 - tuck * Math.max(0, -v)), (low + top) / 2 + ((top - low) / 2) * v + crown * (1 - u * u) * Math.max(0, v), z]
  })

// ---- Sports car. Steering on the left, seats at 0.36 across.
const axle = 1.3, R = 0.335
const half = curve([[-2.1, 0.6], [-1.95, 0.8], [-1.5, 0.91], [-1.2, 0.925], [0, 0.875], [1.1, 0.915], [1.5, 0.9], [1.95, 0.76], [2.12, 0.52]])
const top = curve([[-2.1, 0.72], [-1.9, 0.86], [-1.3, 0.94], [-0.6, 0.86], [0.4, 0.86], [0.75, 0.88], [1.3, 0.84], [1.8, 0.7], [2.12, 0.52]])
const low = curve([[-2.1, 0.42], [-1.9, 0.27], [-1.5, 0.2], [1.6, 0.18], [1.95, 0.24], [2.12, 0.34]])
const hole = { front: 0.62, back: -1.42, x: 0.66 }
const open = (x, z, pad = 0) => {
  const mid = (hole.front + hole.back) / 2, l = (hole.front - hole.back) / 2
  return Math.abs(x / (hole.x + pad)) ** 5 + Math.abs((z - mid) / (l + pad)) ** 5 < 1
}
export const sport = garage(() => {
  const k = new Kit(), rows = many(-2.12, 2.12, 84, (z) => slice(z, half(z), low(z), top(z), 3.4, 0.035, 0.1))
  const mid = (j, i) => [0, 1, 2].map((n) => (rows[j][i][n] + rows[j + 1][(i + 1) % N][n]) / 2)
  const body = outward(sheet(rows, { ring: true, tag: (j, i) => {
    const [x, y, z] = mid(j, i)
    if (y > 0.7 && open(x, z)) return null
    for (const a of [-axle, axle]) if (Math.abs(x) > 0.6 && Math.hypot(y - R, z - a) < 0.385) return null
    return y < 0.27 ? 'sill' : 0
  } }))
  k.add('paint', body, PAINT, { crease: 50, tags: { sill: ['trim', black] } })
  for (const [j, dir] of [[0, -1], [rows.length - 1, 1]]) {
    const c = [0, (low(2.12 * dir) + top(2.12 * dir)) / 2, 2.12 * dir]
    k.add('paint', facing({ p: [...rows[j], c], f: rows[j].map((_, i) => [i, (i + 1) % N, N, 0]) }, [0, 0, dir]), PAINT)
  }
  // Rolled edge and leather-lined tub.
  const edge = (h, pad, y) => Array.from({ length: 48 }, (_, i) => {
    const t = (i / 48) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -0.2
    const z = (hole.front + hole.back) / 2 + ((hole.front - hole.back) / 2 + pad) * r * c
    return [(hole.x + pad) * r * s, y ?? top(z) + h, z]
  })
  k.add('trim', tube(edge(0.004, 0.025), [0.045, 0.03], { closed: true, n: 8 }), leather)
  const tub = sheet([edge(0, 0.03), edge(0, 0, 0.6), edge(0, -0.03, 0.34)], { ring: true })
  k.add('trim', { p: tub.p, f: [...tub.f, ...tub.f.map(([a, b, c, t]) => [a, c, b, t])] }, 0x4a1c18)
  k.add('trim', at(block(1.34, 0.03, 2.05), 0, 0.33, -0.4), 0x1c1a1c)
  // Four bucket seats, stitched in cream.
  k.sym(() => {
    for (const [x, z, w, h] of [[0.36, -0.16, 0.46, 0.62], [0.34, -1.02, 0.44, 0.52]]) {
      k.add('trim', at(rbox(w, 0.15, 0.48, 0.06, 3), x, 0.46, z + 0.12, -0.08), leather)
      k.add('trim', at(rbox(w, h, 0.14, 0.06, 3), x, 0.5 + h / 2, z - 0.17, -0.2), leather)
      k.add('trim', at(rbox(w * 0.56, 0.17, 0.1, 0.045, 3), x, 0.58 + h, z - 0.25, -0.16), leather)
      for (const s of [-1, 1]) k.add('trim', at(rbox(0.08, h * 0.8, 0.12, 0.035, 2), x + s * w * 0.45, 0.48 + h / 2, z - 0.1, -0.2), 0x642019)
      k.add('trim', at(block(w * 0.5, 0.012, 0.008), x, 0.5 + h * 0.72, z - 0.12, -0.2), cream)
    }
    // Swept headlamps, vents and door line.
    const spot = (z, y) => { const a = half(z); return [a * 0.985, y, z] }
    k.add('metal', at(ellipsoid(0.17, 0.075, 0.2), 0.55, 0.62, 1.83, 0.25, 0.5), 0x0b0c0f)
    k.add('lamp', at(ellipsoid(0.13, 0.05, 0.17), 0.56, 0.625, 1.88, 0.25, 0.5), [0xfff3da, () => 1.3])
    k.add('lamp', tube([[0.2, 0.7, -2.1], [0.5, 0.71, -2.02], [0.72, 0.7, -1.88]], 0.028, { n: 7, seg: 8 }), [0xff1a2a, () => 1.2])
    k.add('trim', tube([spot(0.6, 0.86), spot(0.66, 0.6), spot(0.5, 0.3)], 0.006, { n: 5, seg: 8 }), 0x2a0a12)
    k.add('trim', tube([spot(-0.5, 0.86), spot(-0.6, 0.6), spot(-0.5, 0.3)], 0.006, { n: 5, seg: 8 }), 0x2a0a12)
    k.add('metal', at(rbox(0.03, 0.03, 0.17, 0.012), 0.885, 0.72, -0.32), chrome)
    k.add('trim', at(ellipsoid(0.02, 0.07, 0.15), 0.915, 0.56, 0.86), black)
    // Fender lips over the wheels.
    for (const z of [-axle, axle]) {
      k.add('paint', tube(many(-0.25, Math.PI + 0.25, 18, (t) => [half(z + 0.385 * Math.cos(t)) - 0.012, R + 0.385 * Math.sin(t), z + 0.385 * Math.cos(t)]), [0.035, 0.028], { n: 8 }), PAINT)
      k.add('trim', at(lathe([[-0.16, 0.05], [-0.16, 0.39], [0.13, 0.39]], 20), 0.68, R, z), 0x08090b)
      wheel(k, 0.795, R, z, { r: R, w: 0.23, rim: 0.235, seg: 26, spokes: 5 })
    }
    k.add('metal', rod([0.3, 0.29, -2.0], [0.3, 0.29, -2.16], 0.045, 14), chrome)
    k.add('trim', rod([0.3, 0.29, -2.15], [0.3, 0.29, -2.163], 0.034, 12), 0x050506)
    // Mirrors.
    k.add('metal', rod([0.86, 0.88, 0.5], [0.97, 0.99, 0.48], 0.012, 6), dark)
    k.add('paint', at(ellipsoid(0.1, 0.06, 0.05), 1.0, 1.01, 0.48), PAINT)
  })
  // Twin gold stripes over the bonnet and tail.
  for (const x of [-0.13, 0.13]) for (const [a, b] of [[0.74, 2.02], [-2.0, -1.54]]) {
    const strip = many(a, b, 16, (z) => [-0.055, 0.055].map((w) => [x + w, top(z) + 0.042, z]))
    k.add('trim', facing(sheet(strip), [0, 1, 0]), gold)
  }
  // Dash, dials and wheel.
  k.add('trim', at(rbox(1.3, 0.2, 0.26, 0.07, 3), 0, 0.82, 0.52), leather)
  for (const x of [0.28, 0.44]) k.add('lamp', at(lathe([[0, 0.05], [0.004, 0.0005]], 14), x, 0.86, 0.385, 0, Math.PI / 2), [0xffe2a6, () => 0.7])
  // A torus lies along the axle, so turn it to face the driver before tilting it (as the cart does).
  k.add('trim', at(at(torus(0.17, 0.016, 26, 8), 0, 0, 0, 0, Math.PI / 2), 0.36, 0.86, 0.24, 0.42), black)
  for (const a of [0, 2.1, 4.2]) k.add('metal', rod([0.36, 0.86, 0.24], [0.36 + 0.16 * Math.cos(a - 0.52), 0.86 + 0.146 * Math.sin(a - 0.52), 0.24 + 0.065 * Math.sin(a - 0.52)], 0.012, 5), chrome)
  k.add('trim', rod([0.36, 0.86, 0.24], [0.36, 0.78, 0.46], 0.03, 7), black)
  // Raked windscreen in a slim bright frame.
  const pane = many(0, 1, 5, (v) => many(-0.66 + 0.06 * v, 0.66 - 0.06 * v, 12, (x) => [x, 0.9 + 0.34 * v, 0.66 - 0.3 * v + 0.1 * (1 - (x / 0.66) ** 2)]))
  k.add('screen', facing(sheet(pane), [0, 0.4, 1]), 0xc4d8e0)
  k.add('metal', tube([...many(0, 5, 5, (j) => pane[j][0]), ...pane[5].slice(1, -1), ...many(5, 0, 5, (j) => pane[j][12])], 0.016, { n: 7 }), chrome)
  // Smiling grille, plate and badge.
  const grin = many(-0.42, 0.42, 14, (x) => [x, 0.36 + 0.1 * (x / 0.42) ** 2, 2.1 - 0.16 * (x / 0.42) ** 2])
  k.add('trim', tube(grin, [0.05, 0.075], { n: 9 }), 0x07080a)
  k.add('metal', tube(grin.map(([x, y, z]) => [x, y, z + 0.03]), 0.012, { n: 6 }), chrome)
  k.add('trim', at(block(0.46, 0.12, 0.016), 0, 0.5, -2.125), cream)
  k.add('trim', at(text('NO CAP', 0.062), 0, 0.497, -2.136, 0, Math.PI), 0x7a1230)
  return k
})

// ---- Helicopter: a round, friendly cabin with open sides.
const wide = curve([[-1.5, 0.2], [-1.1, 0.55], [-0.6, 0.83], [0.2, 0.92], [1, 0.84], [1.45, 0.56], [1.68, 0.12]])
const roof = curve([[-1.5, 1.75], [-1, 2.02], [-0.2, 2.2], [0.5, 2.16], [1.1, 1.86], [1.5, 1.42], [1.68, 1.1]])
const belly = curve([[-1.5, 1.35], [-1, 0.72], [-0.4, 0.48], [0.8, 0.46], [1.3, 0.62], [1.6, 0.86], [1.68, 1.0]])
const cabin = garage(() => {
  const k = new Kit(), rows = many(-1.5, 1.68, 62, (z) => slice(z, wide(z), belly(z), roof(z), 2.5))
  const skin = outward(sheet(rows, { ring: true, tag: (j, i) => {
    const [x, y, z] = [0, 1, 2].map((n) => (rows[j][i][n] + rows[j + 1][(i + 1) % N][n]) / 2)
    const door = (a, b) => Math.abs(x) > 0.35 && Math.abs((z - a) / b) ** 4 + Math.abs((y - 1.36) / 0.56) ** 4 < 1
    if (door(0.42, 0.42) || door(-0.52, 0.42)) return null
    if (z > 0.98 && y > 0.78) return 'glass'
    return (y - belly(z)) / (roof(z) - belly(z)) < 0.17 ? 'keel' : 0
  } }))
  k.add('paint', skin, PAINT, { crease: 60, tags: { glass: ['screen', 0xb9dbe8], keel: ['trim', gold] } })
  // The lining, so the cabin has an inside.
  const lining = sheet(rows.slice(4, 48).map((r) => r.map(([x, y, z]) => [x * 0.955, 1.35 + (y - 1.35) * 0.955, z])), { ring: true, tag: (j, i) => {
    const [x, y, z] = rows[j + 4][i]
    const door = (a, b) => Math.abs(x) > 0.35 && Math.abs((z - a) / b) ** 4 + Math.abs((y - 1.36) / 0.56) ** 4 < 1
    return door(0.42, 0.46) || door(-0.52, 0.46) ? null : 0
  } })
  k.add('trim', { p: lining.p, f: [...lining.f, ...lining.f.map(([a, b, c, t]) => [a, c, b, t])] }, 0x8f7f6b)
  k.add('trim', at(block(1.3, 0.04, 1.7), 0, 0.68, 0.0), 0x33302f)
  k.sym(() => {
    for (const [cz, d] of [[0.42, 0.42], [-0.52, 0.42]]) {
      const frame = Array.from({ length: 28 }, (_, i) => {
        const t = (i / 28) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), r = (c ** 4 + s ** 4) ** -0.25, z = cz + d * r * c, y = 1.36 + 0.56 * r * s
        const v = (y - (belly(z) + roof(z)) / 2) / ((roof(z) - belly(z)) / 2)
        return [wide(z) * Math.max(0.05, 1 - Math.abs(v) ** 2.5) ** 0.4 + 0.005, y, z]
      })
      k.add('trim', tube(frame, 0.032, { closed: true, n: 7 }), dark)
    }
    for (const [x, z] of [[0.36, 0.2], [0.36, -0.72]]) {
      k.add('trim', at(rbox(0.46, 0.13, 0.44, 0.05, 3), x, 0.86, z + 0.1), leather)
      k.add('trim', at(rbox(0.46, 0.58, 0.12, 0.05, 3), x, 1.15, z - 0.17, -0.12), leather)
      k.add('trim', at(block(0.3, 0.2, 0.3), x, 0.74, z + 0.05), dark)
    }
    k.add('metal', tube([[0.36, 0.7, 0.74], [0.36, 0.95, 0.7], [0.36, 1.16, 0.62]], 0.018, { n: 7, seg: 6 }), dark)
    k.add('trim', at(ellipsoid(0.03, 0.05, 0.03), 0.36, 1.18, 0.615), black)
    // Skids.
    k.add('metal', tube([[0.86, 0.05, -1.2], [0.86, 0.04, -1], [0.86, 0.04, 1.1], [0.86, 0.1, 1.4], [0.86, 0.24, 1.55]], 0.045, { n: 9, seg: 20 }), dark)
    for (const z of [-0.6, 0.72]) k.add('metal', tube([[0.45, 0.56, z], [0.72, 0.38, z], [0.86, 0.06, z]], 0.034, { n: 7, seg: 8 }), chrome)
  })
  for (const s of [-1, 1]) k.add('trim', at(text('CHAOS AIR', 0.15, 0.2), s * 0.262, 1.6, -2.5, 0, (s * Math.PI) / 2), cream)
  k.add('trim', at(rbox(1.2, 0.3, 0.2, 0.07, 3), 0, 0.98, 0.95, -0.25), dark)
  for (const x of [-0.36, -0.12, 0.12, 0.36]) k.add('lamp', at(lathe([[0, 0.075], [0.006, 0.0005]], 14), x, 1.02, 0.846, -0.25, Math.PI / 2, 0, 'XYZ'), [0xbfe9ff, () => 0.6])
  // Tail boom, fins and engine hump.
  k.add('paint', outward(sheet(many(0, 1, 18, (t) => slice(-1.2 - 3.1 * t, 0.3 - 0.17 * t ** 0.7, 1.28 + 0.2 * t, 1.86 - 0.06 * t, 2.2)), { ring: true })), PAINT, { crease: 70 })
  k.add('trim', at(rbox(0.7, 0.34, 1.3, 0.15, 4), 0, 2.2, -0.35), gold)
  k.add('metal', rod([0, 2.3, -0.1], [0, 2.72, -0.1], 0.05, 12), chrome)
  k.add('paint', at(plate([[-0.3, -0.15], [0.12, -0.15], [0.42, 0.85], [0.12, 0.85]], 0.07, 0.02), 0, 1.72, -4.18, 0, Math.PI / 2), PAINT)
  k.add('trim', at(rbox(1.2, 0.05, 0.3, 0.02, 2), 0, 1.66, -3.7), gold)
  k.add('lamp', at(ellipsoid(0.05, 0.05, 0.05), 0, 2.6, -4.56), [0xff2030, () => 1.4])
  k.add('lamp', at(ellipsoid(0.1, 0.07, 0.1), 0, 0.5, 1.1), [0xfff3da, () => 1.3])
  return k
})
const blades = garage(() => {
  const k = new Kit()
  k.add('metal', at(ellipsoid(0.15, 0.09, 0.15), 0, 0, 0), dark)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    k.add('trim', at(rbox(0.19, 0.03, 2.7, 0.012, 2), Math.sin(a) * 1.45, 0.02, Math.cos(a) * 1.45, 0, a), dark)
    k.add('trim', at(rbox(0.195, 0.034, 0.3, 0.012, 2), Math.sin(a) * 2.65, 0.02, Math.cos(a) * 2.65, 0, a), gold)
  }
  return k
})
const fan = garage(() => {
  const k = new Kit()
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI * 2) / 3; k.add('trim', at(rbox(0.02, 0.44, 0.09, 0.008, 1), 0, Math.cos(a) * 0.24, Math.sin(a) * 0.24, a), dark) }
  k.add('metal', at(ellipsoid(0.05, 0.05, 0.05), 0, 0, 0), chrome)
  return k
})
// Blades keep their own time, so they wind up and down smoothly when someone boards.
function spinning(o, parts, idle) {
  let last, speed = 0
  o.userData.flash = (t, on = idle) => {
    const dt = last === undefined ? 0 : Math.min(0.1, Math.max(0, t - last))
    last = t
    speed += ((on ? 1 : 0) - speed) * (1 - Math.exp(-dt * 0.9))
    for (const [part, axis, rate] of parts) part.rotation[axis] = (part.rotation[axis] + dt * rate * speed) % (Math.PI * 2)
  }
  return o
}
export function helicopter(col) {
  const o = cabin(col), main = blades(col), tail = fan(col)
  main.position.set(0, 2.72, -0.1)
  tail.position.set(0.12, 1.75, -4.2)
  o.add(main, tail)
  return spinning(o, [[main, 'y', 21], [tail, 'x', 30]], false)
}

// ---- Leaf-blower jetpack: two garden blowers, one lawn chair harness, no warranty.
const pack = garage(() => {
  const k = new Kit()
  k.add('trim', at(rbox(0.3, 0.42, 0.06, 0.03, 3), 0, 1.24, -0.17), black)
  k.add('metal', rod([-0.2, 1.38, -0.24], [0.2, 1.38, -0.24], 0.018, 7), chrome)
  k.sym(() => {
    const x = 0.17
    // Motor housing, pull cord and fuel tank.
    k.add('paint', at(ellipsoid(0.135, 0.17, 0.14, 20, 12), x, 1.38, -0.32), PAINT)
    k.add('trim', at(rbox(0.17, 0.1, 0.17, 0.035, 3), x, 1.2, -0.32), gold)
    k.add('metal', at(torus(0.075, 0.012, 18, 6), x, 1.38, -0.462), chrome)
    for (const a of many(0, 5, 5, (i) => i * 1.047)) k.add('trim', at(block(0.012, 0.06, 0.008), x + 0.04 * Math.sin(a), 1.38 + 0.04 * Math.cos(a), -0.462, 0, 0, -a), black)
    // Blower tube out over the shoulder line and down past the hips.
    k.add('trim', tube([[x, 1.12, -0.32], [0.24, 0.98, -0.33], [0.29, 0.82, -0.31], [0.31, 0.62, -0.28]], (t) => 0.052 + 0.016 * t, { n: 12, seg: 14 }), dark)
    k.add('trim', at(lathe([[0, 0.068], [0.1, 0.095], [0.1, 0.08], [0.02, 0.055]], 18), 0.31, 0.63, -0.28, 0, 0, -Math.PI / 2 - 0.1), gold)
    // Straps and control grips.
    k.add('trim', tube([[0.12, 1.42, -0.18], [0.135, 1.5, -0.03], [0.13, 1.42, 0.13], [0.15, 1.2, 0.16], [0.17, 1.04, 0.02], [0.14, 1.06, -0.16]], [0.03, 0.008], { n: 6, seg: 22 }), maroon)
    k.add('metal', tube([[0.2, 1.1, -0.26], [0.33, 1.04, -0.1], [0.32, 1.03, 0.16], [0.28, 1.05, 0.33]], 0.014, { n: 7, seg: 12 }), chrome)
    k.add('trim', rod([0.18, 1.06, 0.34], [0.32, 1.06, 0.34], 0.022, 9), black)
  })
  k.add('trim', at(block(0.24, 0.07, 0.01), 0, 1.24, -0.205), cream)
  k.add('trim', at(text('LEAF IT', 0.045), 0, 1.238, -0.213, 0, Math.PI), 0x7a1230)
  return k
})
const leafShape = new T.CircleGeometry(0.055, 5).scale(0.6, 1, 1)
const leafMats = [0xd98a2b, 0x9a3b1f, 0x7f9a3a].map((color) => new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
export function jetpack(col) {
  const o = pack(col), leaves = []
  for (let i = 0; i < 14; i++) {
    const m = new T.Mesh(leafShape, leafMats[i % 3])
    m.visible = false
    leaves.push(m)
    o.add(m)
  }
  o.userData.flash = (t, on = false) => leaves.forEach((m, i) => {
    const k = (t * 1.7 + i * 0.37) % 1, a = i * 2.4 + Math.floor(t * 1.7 + i * 0.37)
    m.visible = on
    m.position.set((i % 2 ? 1 : -1) * 0.31 + Math.sin(a) * k * 0.55, 0.52 - k * 1.5, -0.28 + Math.cos(a) * k * 0.55)
    m.rotation.set(t * 7 + i, t * 5 + i * 2, 0)
  })
  return o
}
