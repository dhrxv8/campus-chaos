import * as T from 'three'
import { group, mesh, ball, box, rod, bake, metal, white, gold, maroon } from './geometry.js'

// Hats, glasses, bags and each character's own props. Everything is modelled in the rest pose,
// in metres from the ground, sized from the wearer's skull and laid on the clothes, then baked
// into one matte and one shiny piece that follow the head and chest.
const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide })
const shiny = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, metalness: 0.25, envMapIntensity: 1.2, side: T.DoubleSide })
const v = (x, y, z) => new T.Vector3(x, y, z)
const none = new T.Vector4(0, 0, 0, 0)

// The clothes' surface at a height: furthest front (side 1) or back (side -1) near x.
function surface(model) {
  return (model.surface ??= (() => {
    const { position: a, tint } = model.parts.body.attributes, pts = []
    for (let i = 0; i < a.count; i++) if (tint.getX(i) === 1 || tint.getX(i) === 6) pts.push([a.getX(i), a.getY(i), a.getZ(i)])
    const memo = new Map()
    return (x, y, side) => {
      const key = [Math.round(x * 100), Math.round(y * 100), side].join()
      if (!memo.has(key)) {
        let best = -9
        for (let r = 0.03; best === -9 && r < 0.2; r *= 1.5) for (const q of pts) if (Math.abs(q[0] - x) < r && Math.abs(q[1] - y) < r && q[2] * side > best) best = q[2] * side
        memo.set(key, best === -9 ? 0.1 * side : best * side)
      }
      return memo.get(key)
    }
  })())
}
// How high the cloth reaches at a spot on the shoulder.
function ridge(model, x) {
  const { position: a, tint } = model.parts.body.attributes
  const top = model.toon ? model.bones.find(([n]) => n === 'neck')[6] - 0.012 : 9
  let best = [0, 0]
  for (let i = 0; i < a.count; i++) if (tint.getX(i) === 1 && Math.abs(a.getX(i) - x) < 0.018 && a.getY(i) > best[0] && a.getY(i) < top) best = [a.getY(i), a.getZ(i)]
  return best
}
// A flat strap along a curve. `out` gives the outward direction at each point.
function strap(o, pts, wide, thick, col, out) {
  const curve = new T.CatmullRomCurve3(pts), n = pts.length * 5, pos = [], ix = []
  for (let i = 0; i <= n; i++) {
    const c = curve.getPoint(i / n), d = curve.getTangent(i / n), up = out(c, i / n).normalize(), across = v(0, 0, 0).crossVectors(d, up).normalize()
    up.crossVectors(across, d).normalize()
    for (const [a, b] of [[-1, 0], [-0.86, 1], [0.86, 1], [1, 0], [0.9, -0.6], [-0.9, -0.6]]) pos.push(...c.clone().addScaledVector(across, a * wide / 2).addScaledVector(up, b * thick / 2))
    if (i) for (let k = 0; k < 6; k++) { const p = (i - 1) * 6 + k, q = (i - 1) * 6 + ((k + 1) % 6); ix.push(p, p + 6, q, q, p + 6, q + 6) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  return mesh(o, g, col, 0, 0, 0)
}
// Box with rounded edges, w × h × d, centred.
function soft(o, x, y, z, w, h, d, r, col) {
  const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r
  s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2)
  const e = Math.min(r, d / 2.2), g = new T.ExtrudeGeometry(s, { depth: d - e * 2, bevelThickness: e, bevelSize: e * 0.8, bevelOffset: -e * 0.8, bevelSegments: 3, curveSegments: 5 })
  g.translate(0, 0, -(d - e * 2) / 2)
  return mesh(o, g, col, x, y, z)
}
const ring = (o, x, y, z, r, tube, col, seg = 28) => mesh(o, new T.TorusGeometry(r, tube, 8, seg), col, x, y, z)
const shade = (hex, k) => new T.Color(hex).multiplyScalar(k).getHex()

export function wear(model, p) {
  const i = p.look, h = model.head, [ex, ey, ez] = h.eye, own = !p.kind && !p.npc
  const hat = p.kind === 'mascot' ? 4 : p.hat ?? [1, 0, 0, 2, 0, 3][i], extra = p.extra ?? [1, 0, 1, 0, 0, 0][i]
  const at = Object.fromEntries(model.bones.map(([n, , , , , x, y, z]) => [n, v(x, y, z)]))
  // Stand-ins for the real bones, in the same order, all at the origin.
  const stand = () => {
    const root = group(), list = model.bones.map(([n]) => { const b = new T.Bone(); b.name = n; root.add(b); return b })
    return { root, list, head: group(list[model.bones.findIndex(([n]) => n === 'head')]), chest: group(list[model.bones.findIndex(([n]) => n === 'chest')]) }
  }
  const dull = stand(), gloss = stand(), skin = surface(model)
  const mid = (h.front + h.back) / 2, rx = h.wide + 0.017, rz = (h.front - h.back) / 2 + 0.017, rise = h.top - ey
  let brim = none
  const hair = p.hair ?? i, full = hair === 3 ? 1.1 : 1
  // ---- Hats
  if (hat === 1) {
    const o = group(dull.head, 0, ey + 0.05, mid), up = rise - 0.05 + 0.03, f = full
    o.rotation.x = -0.09
    mesh(o, new T.SphereGeometry(1, 30, 12, 0, Math.PI * 2, 0, Math.PI / 2), p.shirt, 0, 0, 0, rx * f, up, rz * f)
    for (let k = 0; k < 6; k++) { // panel seams
      const a = (k * Math.PI) / 3, g = new T.TorusGeometry(1.004, 0.012, 4, 14, Math.PI / 2)
      mesh(o, g, shade(p.shirt, 0.72), 0, 0, 0, rx * f, up, rz * f).rotation.y = a
    }
    const pos = [], ix = []
    for (let r = 0; r < 5; r++) for (let k = 0; k <= 16; k++) {
      const a = (k / 16 - 0.5) * 2.1, q = r / 4, reach = 1 + q * (0.62 * Math.cos(a * 0.8) ** 0.7)
      pos.push(Math.sin(a) * rx * f * (1 + q * 0.05), 0.004 - 0.024 * q * q - 0.055 * Math.sin(a) ** 2 * (0.3 + q * 0.7), Math.cos(a) * rz * f * reach + q * 0.012)
      if (r && k) { const n = r * 17 + k; ix.push(n - 18, n - 1, n - 17, n - 17, n - 1, n) }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals()
    mesh(o, g, shade(p.shirt, 0.85), 0, 0, 0)
    ball(o, 0, up, 0, 0.009, 0.006, 0.009, shade(p.shirt, 0.7))
    // A plain crescent badge.
    const c = ring(o, 0, up * 0.5, rz * f * 0.88, 0.014, 0.0045, gold, 20); c.rotation.x = -0.5
    brim = new T.Vector4(ey + 0.052, 0.09, mid, 1)
  } else if (hat === 2 || hat === 3) {
    const o = group(dull.head, 0, ey + 0.042, mid - 0.004), up = rise - 0.042 + 0.05, f = full * 1.03, pos = [], ix = [], N = 96, R = 14
    o.rotation.x = -0.16
    for (let r = 0; r <= R; r++) for (let k = 0; k <= N; k++) { // knitted ribs
      const a = (k / N) * Math.PI * 2, q = (r / R) * Math.PI / 2, rib = 1 + 0.014 * Math.cos(a * 32) * Math.cos(q), slack = 1 + 0.06 * Math.sin(q * 2)
      pos.push(Math.sin(a) * Math.cos(q) * rx * f * rib * slack, Math.sin(q) ** 0.9 * up, Math.cos(a) * Math.cos(q) * rz * f * rib * slack - 0.018 * Math.sin(q) ** 3)
      if (r && k) { const n = r * (N + 1) + k; ix.push(n - N - 2, n - N - 1, n - 1, n - 1, n - N - 1, n) }
    }
    let g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals()
    mesh(o, g, p.shirt, 0, 0, 0)
    const cuff = [], cx = []
    for (let r = 0; r <= 6; r++) for (let k = 0; k <= N; k++) {
      const a = (k / N) * Math.PI * 2, q = r / 6, fat = 1.03 + 0.055 * Math.sin(q * Math.PI) ** 0.6 + 0.012 * Math.cos(a * 32)
      cuff.push(Math.sin(a) * rx * f * fat, -0.012 + q * 0.052, Math.cos(a) * rz * f * fat)
      if (r && k) { const n = r * (N + 1) + k; cx.push(n - N - 2, n - N - 1, n - 1, n - 1, n - N - 1, n) }
    }
    g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(cuff, 3)); g.setIndex(cx); g.computeVertexNormals()
    mesh(o, g, hat === 2 ? gold : shade(p.shirt, 0.82), 0, 0, 0)
    brim = new T.Vector4(ey + 0.05, 0.16, mid, 1)
  } else if (hat === 4) { // A jackrabbit hood, ears and all
    const o = group(dull.head, 0, ey + 0.03, mid - 0.006), up = rise - 0.03 + 0.05
    mesh(o, new T.SphereGeometry(1, 30, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), 0xc9a878, 0, 0, 0, rx * 1.16, up, rz * 1.14)
    for (const k of [-1, 1]) {
      const ear = group(o, k * 0.045, up * 0.9, -0.01); ear.rotation.set(-0.12, 0, -k * 0.24)
      ball(ear, 0, 0.15, 0, 0.036, 0.17, 0.018, 0xc9a878); ball(ear, 0, 0.145, 0.008, 0.023, 0.14, 0.014, 0xe9a8a0); ball(ear, 0, 0.3, -0.002, 0.018, 0.035, 0.016, 0x3a2c22)
    }
    brim = new T.Vector4(ey + 0.03, 0, mid, 1)
  }
  // ---- Glasses and earrings. Film-style eyes are larger, and so are the frames.
  const big = model.toon ? 1.55 : 1
  const arm = (o, col) => { for (const k of [-1, 1]) rod(o, [k * (ex + 0.036 * big), ey + 0.004, ez + 0.012 * big], [k * (h.ear - 0.012), ey + 0.002, mid - 0.012], 0.0022, col, 0.0026, 6) }
  if (extra === 1 || extra === 3) {
    // The Frat Legend wears them pushed up into the hair, so the face can act.
    const up = own && i === 1 && !hat, o = up ? group(gloss.head, 0, 0.088, -0.018) : gloss.head;
    const tone = extra === 3 ? 0x1d5a80 : 0x0b0d12
    for (const k of [-1, 1]) {
      const s = new T.Shape(); s.moveTo(-0.027, 0.013); s.quadraticCurveTo(0, 0.018, 0.028, 0.015); s.quadraticCurveTo(0.03, -0.012, 0.012, -0.02); s.quadraticCurveTo(-0.018, -0.022, -0.025, -0.004); s.closePath()
      const g = new T.ExtrudeGeometry(s, { depth: 0.002, bevelThickness: 0.0014, bevelSize: 0.002, bevelSegments: 2, curveSegments: 8 })
      const lens = mesh(o, g, tone, k * (ex + 0.002), ey, ez + (big > 1 ? 0.03 : 0.02)); lens.scale.set(k * big, big, 1); lens.rotation.y = k * 0.2
    }
    rod(o, [-0.012, ey + 0.01, ez + 0.026], [0.012, ey + 0.01, ez + 0.026], 0.0024, 0x14161c, 0.0024, 6)
    arm(o, 0x14161c)
  } else if (extra === 2) for (const k of [-1, 1]) ring(gloss.head, k * (h.ear - 0.008), ey - 0.052, mid - 0.006, 0.0095, 0.0018, 0xffc24a, 16).rotation.y = Math.PI / 2 - k * 0.3
  if (own && i === 3 && !p.extra) {
    for (const k of [-1, 1]) ring(gloss.head, k * (ex + 0.002), ey - 0.002, ez + (big > 1 ? 0.03 : 0.02), 0.0225 * big, 0.0019 * big, 0x3a2a20, 26).rotation.y = k * 0.16
    rod(gloss.head, [-0.01, ey + 0.003, ez + 0.024], [0.01, ey + 0.003, ez + 0.024], 0.0018, 0x3a2a20, 0.0018, 6)
    arm(gloss.head, 0x3a2a20)
  }
  // ---- What each character carries
  const chest = at.chest.y, line = at.neck.y
  if (own && i === 0) { // studio headphones and a chain
    const r = rx + 0.012, y = ey - 0.012, o = group(dull.head, 0, y, mid - 0.004)
    const band = mesh(o, new T.TorusGeometry(1, 0.1, 6, 28, Math.PI), 0x22252d, 0, 0, 0, r + 0.012, rise + 0.012 + (hat ? 0.034 : 0.016), 0.13)
    band.position.y = 0
    for (const k of [-1, 1]) {
      const pad = mesh(o, new T.CylinderGeometry(0.036, 0.04, 0.024, 22), 0x15171c, k * (h.ear + 0.004), 0, 0); pad.rotation.z = Math.PI / 2; pad.scale.z = 0.86
      const cup = mesh(gloss.head, new T.CylinderGeometry(0.031, 0.037, 0.018, 22), p.shirt, k * (h.ear + 0.024), y, mid - 0.004); cup.rotation.z = -k * Math.PI / 2
      ring(gloss.head, k * (h.ear + 0.034), y, mid - 0.004, 0.022, 0.003, 0xffc24a, 20).rotation.y = Math.PI / 2
    }
  }
  const drape = (o, x0, x1, low, wide, thick, col, lift = 0.006) => { // from behind the neck, over the shoulder, down the front
    for (const k of [-1, 1]) {
      const [top, tz] = ridge(model, k * x0), pts = [v(k * x0 * 0.55, top + 0.004, skin(k * 0.03, line - 0.02, -1) - 0.006), v(k * x0, top + lift, tz)]
      for (const q of [0.12, 0.3, 0.55, 0.8, 1]) { const y = top + (low - top) * q, x = k * (x0 + (x1 - x0) * q); pts.push(v(x, y, skin(x, y, 1) + lift)) }
      strap(o, pts, wide, thick, col, (c, u) => (u < 0.18 ? v(0, 1, -0.5) : u < 0.32 ? v(0, 1, 0.6) : v(0, 0.15, 1)))
    }
  }
  const tuck = (y, x = 0) => skin(x, y, 1)
  if (own && i === 0) {
    const pts = []
    for (let k = 0; k <= 14; k++) { const a = (k / 14 - 0.5) * 2, x = Math.sin(a * 1.5) * 0.072, y = line - 0.055 - 0.075 * Math.cos(a * 1.45); pts.push(v(x, y, tuck(y, x) + 0.007)) }
    mesh(gloss.chest, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.0042, 6), 0xffc24a, 0, 0, 0)
    ring(gloss.chest, 0, line - 0.147, tuck(line - 0.147) + 0.011, 0.015, 0.004, 0xffc24a, 22)
  }
  if (own && i === 1) { // a medal, for showing up
    drape(dull.chest, 0.07, 0.008, chest - 0.02, 0.02, 0.003, maroon)
    const y = chest - 0.05, z = tuck(y) + 0.012
    mesh(gloss.chest, new T.CylinderGeometry(0.031, 0.031, 0.006, 28), 0xffc24a, 0, y, z).rotation.x = Math.PI / 2
    ring(gloss.chest, 0, y, z + 0.003, 0.026, 0.0025, 0xe39a1c)
    mesh(gloss.chest, new T.CylinderGeometry(0.012, 0.012, 0.004, 5), 0xe39a1c, 0, y, z + 0.004).rotation.x = Math.PI / 2
  }
  if (own && i === 2) drape(dull.chest, 0.095, 0.1, chest - 0.14, 0.095, 0.016, white, 0.011)
  if (own && i === 4) { // lanyard and committee badge
    drape(dull.chest, 0.066, 0.006, chest - 0.05, 0.012, 0.0025, model.toon ? 0x8c1d40 : 0xf29a1c)
    const y = chest - 0.115, z = tuck(y) + 0.012
    soft(dull.chest, 0, y, z, 0.066, 0.092, 0.005, 0.005, white)
    box(dull.chest, 0, y + 0.032, z + 0.003, 0.06, 0.018, 0.002, maroon)
    box(dull.chest, -0.014, y - 0.002, z + 0.003, 0.024, 0.032, 0.002, 0x5a86a8)
    ball(dull.chest, -0.014, y + 0.003, z + 0.0035, 0.007, 0.008, 0.002, 0xd6a37e)
    for (let k = 0; k < 3; k++) box(dull.chest, 0.016, y + 0.01 - k * 0.011, z + 0.003, 0.02, 0.003, 0.002, metal)
    box(gloss.chest, 0, y + 0.05, z, 0.01, 0.012, 0.005, 0xb8bcc4)
  }
  if (own && i === 5 && !hat) { // a helmet that has seen things
    const o = group(gloss.head, 0, ey + 0.052, mid - 0.008), up = rise - 0.052 + 0.045
    o.rotation.x = -0.06
    mesh(o, new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), 0xf25a22, 0, 0, 0, rx * 1.2, up, rz * 1.17)
    mesh(o, new T.SphereGeometry(1.006, 8, 16, Math.PI / 2 - 0.16, 0.32, 0, Math.PI * 0.5), 0xf7f0e2, 0, 0, 0, rx * 1.2, up, rz * 1.17)
    mesh(o, new T.SphereGeometry(1.006, 8, 16, -Math.PI / 2 - 0.16, 0.32, 0, Math.PI * 0.5), 0xf7f0e2, 0, 0, 0, rx * 1.2, up, rz * 1.17)
    const rim = ring(dull.head, 0, ey + 0.047, mid - 0.008, 1, 0.05, 0x1b1d23, 36); rim.rotation.x = Math.PI / 2 - 0.06; rim.scale.set(rx * 1.18, rz * 1.15, 0.12)
    for (const k of [-1, 1]) for (const n of [0, 1, 2]) { const e = ball(dull.head, k * rx * 0.62, ey + 0.052 + up * 0.74, mid - 0.055 + n * 0.045, 0.009, 0.012, 0.017, 0x17191e); e.rotation.z = -k * 0.7 }
    for (const k of [-1, 1]) strap(dull.head, [v(k * rx * 1.12, ey + 0.04, mid + 0.01), v(k * (h.ear - 0.006), ey - 0.03, mid + 0.022), v(k * 0.05, ey - 0.098, mid + 0.045), v(0, ey - 0.119, mid + 0.058)], 0.014, 0.003, 0x1b1d23, (c) => v(c.x, -0.02, 0.02))
    brim = new T.Vector4(ey + 0.06, 0.06, mid, 1)
  }
  // ---- Backpack
  const pack = p.pack || 0
  if (pack !== 4) {
    const col = [0x2b3a5c, 0x9c1f35, 0xc28c21, 0x1f6b57][pack], o = dull.chest, y = chest - 0.03
    let z = 0
    for (const n of [-0.1, 0, 0.1]) z = Math.min(z, skin(0, y + n, -1))
    z -= 0.075
    soft(o, 0, y, z, 0.29, 0.42, 0.15, 0.06, col)
    soft(o, 0, y - 0.075, z - 0.085, 0.235, 0.2, 0.06, 0.028, shade(col, 0.82))
    soft(o, 0, y + 0.115, z - 0.07, 0.2, 0.1, 0.03, 0.014, shade(col, 0.9))
    soft(o, 0, y + 0.012, z - 0.1, 0.05, 0.035, 0.008, 0.004, 0xb98355)
    for (const [zy, w] of [[y - 0.002, 0.2], [y + 0.15, 0.17]]) box(gloss.chest, 0, zy, z - (zy < y ? 0.115 : 0.082), w, 0.004, 0.004, 0x8d929c)
    for (const k of [-1, 1]) soft(o, k * 0.152, y - 0.1, z + 0.01, 0.03, 0.15, 0.1, 0.013, shade(col, 0.7))
    const loop = ring(o, 0, y + 0.205, z + 0.03, 0.026, 0.006, shade(col, 0.6), 16); loop.scale.y = 1.2
    for (const k of [-1, 1]) {
      const x = model.toon ? 0.118 : 0.1, [top, tz] = ridge(model, k * x), pts = [v(k * 0.075, y + 0.15, z + 0.06), v(k * x, top + 0.006, tz - 0.035), v(k * x, top + 0.007, tz + 0.02)]
      for (const [q, w] of [[0.06, 0.108], [0.14, 0.118], [0.23, 0.13], [0.31, 0.148]]) pts.push(v(k * w, top - q, skin(k * w, top - q, 1) + 0.007))
      pts.push(v(k * 0.17, top - 0.36, 0.02), v(k * 0.13, y - 0.15, z + 0.05))
      strap(o, pts, 0.046, 0.013, shade(col, 0.72), (c, u) => (u < 0.3 ? v(0, 1, u < 0.18 ? -0.6 : 0.3) : u < 0.72 ? v(k * 0.25, 0.15, 1) : v(k, 0, 0.3)))
    }
  }
  const parts = []
  for (const [s, mat] of [[dull, matte], [gloss, shiny]]) {
    const b = bake(s.root, mat, s.list)
    if (!b) continue
    b.skeleton.dispose()
    b.geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.7)
    parts.push([b.geometry, mat])
  }
  return { parts, brim }
}
