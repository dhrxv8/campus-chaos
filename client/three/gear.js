import * as T from 'three'
import { group, mesh, ball, box, rod, bake, metal, white, gold, maroon } from './geometry.js'
import { light, pars, glow } from './people-light.js'

// Hats, glasses, bags and the characters' own things. Everything is modelled in the bind pose, in
// metres from the ground, fitted to this body's head and clothes, then baked into one matte and
// one shiny piece that follow the head and the chest.
const matte = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide })
const shiny = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.2, envMapIntensity: 0.9, side: T.DoubleSide })
// Hats and bags are lit as the person under them is, or they would sit darker than the face.
for (const mat of [matte, shiny]) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light)
    s.fragmentShader = pars + s.fragmentShader.replace('#include <opaque_fragment>', glow() + '#include <opaque_fragment>')
  }
  mat.customProgramCacheKey = () => 'gear'
}
const v = (x, y, z) => new T.Vector3(x, y, z)
const shade = (hex, k) => new T.Color(hex).multiplyScalar(k).getHex()
const clamp = T.MathUtils.clamp

// How far the head's outline (hair and all) reaches at a height and bearing; 0 is straight ahead.
export function reach({ shell: s }, y, a) {
  const H = 8, A = 16, h = clamp(((y - s.y0) / (s.y1 - s.y0)) * (H - 1), 0, H - 1), k = (((a / (Math.PI * 2)) * A) % A + A) % A
  const at = (i, j) => s.r[i * A + (j % A)] / 1000
  const i = Math.min(H - 2, Math.floor(h)), j = Math.floor(k), u = h - i, w = k - j
  return T.MathUtils.lerp(T.MathUtils.lerp(at(i, j), at(i, j + 1), w), T.MathUtils.lerp(at(i + 1, j), at(i + 1, j + 1), w), u)
}
// The skull under the hair, from where the eyes sit. Hats are fitted to this, and press the hair down.
function skull(model) {
  const [, ey, ez] = model.eye
  const front = ez + 0.017, back = clamp(ez - 0.186 - (model.sex === 'f' ? 0 : 0.006), ez - 0.2, ez - 0.17)
  const side = clamp(reach(model, ey + 0.07, Math.PI / 2), 0.079, 0.089)
  return { ey, ez, front, back, mid: (front + back) / 2, rx: side + 0.002, rz: (front - back) / 2, top: ey + (model.sex === 'f' ? 0.118 : 0.126) }
}
// Each hat is a dome: its lower edge at the front and back, how far it stands off the skull, its height.
const domes = {
  cap: { front: 0.052, back: 0.02, off: 0.007, lift: 0.008 },
  beanie: { front: 0.047, back: -0.004, off: 0.009, lift: 0.018 },
  helmet: { front: 0.058, back: 0.016, off: 0.022, lift: 0.028 },
}
const edge = (d, S, a) => S.ey + T.MathUtils.lerp(d.back, d.front, (1 + Math.cos(a)) / 2)
function domePoint(d, S, a, q, fat = 1) { // q: 0 at the lower edge, 1 at the crown
  const low = edge(d, S, a), t = (q * Math.PI) / 2, out = Math.cos(t) ** 0.75
  return v(Math.sin(a) * out * (S.rx + d.off) * fat, low + (S.top + d.lift - low) * Math.sin(t) ** 0.9, S.mid + Math.cos(a) * out * (S.rz + d.off) * fat)
}
function surfaceOf(pts, around, up, closed = true) {
  const pos = [], ix = []
  for (let r = 0; r <= up; r++) for (let k = 0; k <= around; k++) {
    const p = pts(k / around, r / up)
    pos.push(p.x, p.y, p.z)
    if (r && k) { const n = r * (around + 1) + k; ix.push(n - around - 2, n - around - 1, n - 1, n - 1, n - around - 1, n) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(ix)
  g.computeVertexNormals()
  return g
}
// Which dome a person is wearing, if any.
export function headwear(p) {
  const i = p.look, own = !p.kind && !p.npc
  const hat = p.hat ?? [1, 0, 0, 0, 0, 0][i] ?? 0
  if (hat === 1) return 'cap'
  if (hat === 3) return 'beanie'
  return own && i === 5 && !hat ? 'helmet' : null
}
// The same mesh with its hair pressed inside a hat, made once for each body, level and hat.
export function flattened(model, level, kind) {
  const key = level + kind, made = (model.flat ??= {})
  return (made[key] ??= (() => {
    const from = model.parts[level], g = from.clone(), a = g.attributes.position, S = skull(model), d = domes[kind]
    const head = model.bones.findIndex(([n]) => n === 'head'), ji = g.attributes.skinIndex, jw = g.attributes.skinWeight
    for (let i = 0; i < a.count; i++) {
      if (ji.getX(i) !== head || jw.getX(i) < 0.9) continue
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i) - S.mid, b = Math.atan2(x / (S.rx + d.off), z / (S.rz + d.off)), low = edge(d, S, b)
      if (y < low - 0.004) continue
      const q = Math.asin(clamp(((y - low) / (S.top + d.lift - low)) ** 1.111, 0, 1)), most = Math.cos(q) ** 0.75 * 0.955
      const r = Math.hypot(x / (S.rx + d.off), z / (S.rz + d.off)), k = r > most ? most / r : 1
      a.setXYZ(i, x * k, Math.min(y, S.top + d.lift - 0.005), S.mid + z * k)
    }
    return g
  })())
}

// The clothes' front (side 1) or back (side -1) near a point, and the top of a shoulder.
function cloth(model) {
  return (model.cloth ??= (() => {
    const a = model.parts.body.attributes.position, tint = model.parts.body.attributes.tint, pts = []
    const neck = model.bones.find(([n]) => n === 'neck')[6]
    for (let i = 0; i < a.count; i++) if (tint.getX(i) === 1 && a.getY(i) < neck + 0.06 && a.getY(i) > 0.7 && Math.abs(a.getX(i)) < 0.24) pts.push([a.getX(i), a.getY(i), a.getZ(i)])
    const face = (x, y, side) => {
      let best = -9
      for (let r = 0.028; best === -9 && r < 0.25; r *= 1.4) for (const q of pts) if (Math.abs(q[0] - x) < r && Math.abs(q[1] - y) < r && q[2] * side > best) best = q[2] * side
      return best === -9 ? 0.1 * side : best * side
    }
    const top = (x) => {
      let best = [neck - 0.1, 0]
      for (const q of pts) if (Math.abs(q[0] - x) < 0.022 && q[1] > best[0] && q[1] < neck + 0.03) best = [q[1], q[2]]
      return best
    }
    return { face, top, neck }
  })())
}
// A flat strap along a curve. `out` gives the outward direction at each point.
function strap(o, pts, wide, thick, col, out) {
  const curve = new T.CatmullRomCurve3(pts), n = pts.length * 6, pos = [], ix = []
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
// A stuffed cushion: a box whose faces swell and whose corners are round.
function pillow(o, x, y, z, w, h, d, col, square = 0.45) {
  const p = (c) => Math.sign(c) * Math.abs(c) ** square
  return mesh(o, surfaceOf((u, t) => {
    const a = u * Math.PI * 2, b = (t - 0.5) * Math.PI
    return v((p(Math.cos(b)) * p(Math.sin(a)) * w) / 2, (Math.sign(Math.sin(b)) * Math.abs(Math.sin(b)) ** square * h) / 2, (p(Math.cos(b)) * p(Math.cos(a)) * d) / 2)
  }, 28, 16), col, x, y, z)
}
const line = (o, pts, r, col, seg = 24) => mesh(o, new T.TubeGeometry(new T.CatmullRomCurve3(pts), seg, r, 5), col, 0, 0, 0)
const ring = (o, x, y, z, r, tube, col, seg = 24) => mesh(o, new T.TorusGeometry(r, tube, 6, seg), col, x, y, z)

export function wear(model, p) {
  const i = p.look, own = !p.kind && !p.npc, [ex, ey, ez] = model.eye, S = skull(model)
  // Passers-by keep to the things that fit anyone.
  const hat = p.hat ?? 0, extra = p.extra ?? 0, kind = headwear(p), col = p.shirt
  // Stand-ins for the real bones, in the same order, all at the origin.
  const stand = () => {
    const root = group(), list = model.bones.map(([n]) => { const b = new T.Bone(); b.name = n; root.add(b); return b })
    return { root, list, head: group(list[model.bones.findIndex(([n]) => n === 'head')]), chest: group(list[model.bones.findIndex(([n]) => n === 'chest')]) }
  }
  const dull = stand(), gloss = stand(), body = cloth(model)
  // Where the ears are: beside the skull, level with the nose.
  const earY = ey - 0.022, earZ = ez - 0.092, earX = clamp(ex + 0.044, 0.072, 0.08)
  // ---- Hats
  if (kind) {
    const d = domes[kind]
    const colour = kind === 'helmet' ? 0x24405c : shade(col, 0.9)
    mesh(dull.head, surfaceOf((u, q) => {
      const a = u * Math.PI * 2
      const knit = kind === 'beanie' ? 1 + 0.014 * Math.cos(a * 36) * (1 - q) : 1
      return domePoint(d, S, a, q, knit)
    }, 72, 14), colour, 0, 0, 0)
    const band = (low, high, fat, c, o = dull.head) => mesh(o, surfaceOf((u, q) => {
      const a = u * Math.PI * 2, at = domePoint(d, S, a, 0, fat)
      return v(at.x, at.y + T.MathUtils.lerp(low, high, q), at.z)
    }, 72, 2), c, 0, 0, 0)
    if (kind === 'cap') {
      for (let k = 0; k < 6; k++) line(dull.head, [0.02, 0.3, 0.6, 0.85, 1].map((q) => domePoint(d, S, (k + 0.5) * (Math.PI / 3), q, 1.006)), 0.0009, shade(colour, 0.7), 16)
      // The peak: a curved board out over the eyes.
      for (const lift of [0, -0.0045]) mesh(dull.head, surfaceOf((u, q) => {
        const a = (u - 0.5) * 2.0, root = domePoint(d, S, a, 0.04), far = q * 0.078 * Math.cos(a * 0.75) ** 0.6
        return v(root.x * (1 + q * 0.04), root.y + lift - 0.018 * q * q - 0.016 * q * Math.sin(a) ** 2, root.z + far)
      }, 20, 5), shade(colour, lift ? 0.6 : 0.85), 0, 0, 0)
      ball(dull.head, 0, S.top + d.lift + 0.001, S.mid, 0.008, 0.004, 0.008, shade(colour, 0.7))
    } else if (kind === 'beanie') {
      band(-0.006, 0.03, 1.035, shade(colour, 0.8))
      band(0.028, 0.032, 1.02, shade(colour, 0.65))
    } else {
      band(-0.004, 0.012, 1.012, 0x14171d, gloss.head)
      for (const a of [-0.55, 0, 0.55, Math.PI - 0.45, Math.PI + 0.45]) line(gloss.head, [0.35, 0.55, 0.72].map((q) => domePoint(d, S, a, q, 1.008)), 0.0065, 0x10131a, 10)
      // Straps in front of the ears and behind them, meeting under the chin.
      const chin = v(0, ey - 0.128, ez - 0.026)
      for (const k of [-1, 1]) {
        const under = v(k * 0.038, ey - 0.114, ez - 0.05), lobe = v(k * (earX + 0.002), ey - 0.062, earZ + 0.016)
        for (const a of [1.15, 2.1]) strap(dull.head, [domePoint(d, S, k * a, 0.02), lobe, under], 0.012, 0.0022, 0x14171d, () => v(k, -0.1, 0.25))
        strap(dull.head, [under, chin], 0.012, 0.0022, 0x14171d, () => v(k * 0.3, -1, 0.3))
      }
      box(gloss.head, 0, chin.y, chin.z, 0.022, 0.009, 0.016, 0x2c3038)
    }
  } else if (hat === 2 || hat === 4 || p.kind === 'mascot') {
    // A sweatband, or a felt headband with a jackrabbit's ears.
    const ears = hat !== 2, y = ey + (ears ? 0.085 : 0.056), tilt = ears ? 0 : 0.02
    mesh(dull.head, surfaceOf((u, q) => {
      const a = u * Math.PI * 2, h = y + (q - 0.5) * (ears ? 0.016 : 0.03) - (1 - Math.cos(a)) * tilt
      // Pulled snug: over the skull and a little of the hair, whatever the hair does.
      const r = reach(model, h, a)
      return v(Math.sin(a) * clamp(r, S.rx + 0.003, S.rx + 0.009), h, S.mid + Math.cos(a) * clamp(r, S.rz + 0.002, S.rz + 0.009))
    }, 72, 3), ears ? 0x8a6a4a : gold, 0, 0, 0)
    if (ears) for (const k of [-1, 1]) {
      const o = group(dull.head, k * 0.042, y + 0.04, S.mid + 0.02); o.rotation.set(-0.12, 0, -k * 0.24)
      pillow(o, 0, 0.075, 0, 0.044, 0.17, 0.016, 0xb79a76, 0.9)
      pillow(o, 0, 0.075, 0.007, 0.024, 0.13, 0.006, 0xd9a29a, 0.9)
    }
  }
  // ---- Glasses. Frames rest on the nose, their arms run back over the ears.
  const round = own && i === 3 && !extra
  const dark = extra === 1 || extra === 3
  if (round || dark) {
    const up = dark && own && i === 1 && !kind && !hat // pushed up into the hair, so the face can act
    const o = up ? group(gloss.head) : gloss.head
    const z = ez + 0.016, y = ey - 0.001, frame = round ? 0x2a1d16 : extra === 3 ? 0x12242f : 0x0d0e11
    if (up) { // tipped back about the ears until they sit above the hairline
      const pivot = v(0, earY, earZ), turn = new T.Euler(-0.62, 0, 0)
      o.rotation.copy(turn)
      o.position.copy(pivot).sub(pivot.clone().applyEuler(turn)).add(v(0, 0.022, 0.016))
    }
    for (const k of [-1, 1]) {
      const cx = k * (ex + 0.001)
      if (round) ring(o, cx, y, z, 0.021, 0.0016, frame, 30).rotation.y = k * 0.12
      else {
        const s = new T.Shape(); s.moveTo(-0.025, 0.012); s.quadraticCurveTo(0, 0.017, 0.026, 0.013); s.quadraticCurveTo(0.028, -0.01, 0.01, -0.017); s.quadraticCurveTo(-0.018, -0.019, -0.023, -0.003); s.closePath()
        const lens = mesh(o, new T.ExtrudeGeometry(s, { depth: 0.0012, bevelThickness: 0.001, bevelSize: 0.0016, bevelSegments: 2, curveSegments: 10 }), extra === 3 ? 0x1c5a7e : 0x17191f, cx, y, z)
        lens.scale.x = k
        lens.rotation.y = k * 0.14
      }
      const far = round ? 0.021 : 0.027
      line(o, [v(cx + k * far, y + 0.008, z - 0.005), v(k * (earX - 0.006), y + 0.008, z - 0.035), v(k * earX, ey - 0.002, earZ + 0.012), v(k * (earX - 0.003), ey - 0.018, earZ - 0.014)], 0.0017, frame)
    }
    line(o, [v(-(ex - 0.018), y + 0.007, z + 0.001), v(0, y + 0.012, z + 0.006), v(ex - 0.018, y + 0.007, z + 0.001)], 0.0015, frame, 10)
  } else if (extra === 2) for (const k of [-1, 1]) ring(gloss.head, k * (earX + 0.001), earY - 0.032, earZ + 0.004, 0.008, 0.0012, 0xd8b064, 20).rotation.y = Math.PI / 2 - k * 0.25
  // ---- What each character carries
  const neck = body.neck
  if (own && i === 0) { // headphones and a fine chain
    const y = earY - 0.002, top = kind ? S.top + domes[kind].lift + 0.008 : Math.max(S.top + 0.01, model.shell.y1 - 0.016)
    const arc = []
    for (let k = 0; k <= 12; k++) {
      const a = (k / 12) * Math.PI
      arc.push(v(Math.cos(a) * (earX + 0.028), y + Math.sin(a) ** 0.8 * (top - y), earZ + 0.006 + Math.sin(a) * 0.012))
    }
    strap(dull.head, arc, 0.024, 0.009, 0x1b1d23, (c) => v(c.x, c.y - y, 0))
    for (const k of [-1, 1]) {
      pillow(dull.head, k * (earX + 0.012), y, earZ, 0.02, 0.074, 0.058, 0x15171b, 0.7)
      pillow(gloss.head, k * (earX + 0.027), y, earZ, 0.022, 0.066, 0.05, shade(col, 0.8), 0.6)
      box(gloss.head, k * (earX + 0.027), y + 0.036, earZ + 0.004, 0.007, 0.022, 0.01, 0x8d929c)
    }
  }
  // Round the neck and down the front, resting on whatever is worn there.
  const loop = (o, drop, r, colour, lift, flat) => {
    const pts = []
    for (let k = 0; k <= 20; k++) {
      const a = (k / 20) * Math.PI * 2, front = Math.cos(a)
      const low = neck - 0.012 - drop * Math.max(0, front) ** 1.6, x = Math.sin(a) * 0.066
      const y = front > -0.2 ? low : neck + 0.016
      pts.push(v(x, y, front > -0.2 ? body.face(x, y, 1) + lift : body.face(x, neck - 0.02, -1) - lift * 0.5))
    }
    return flat ? strap(o, pts, r, 0.0018, colour, (c) => v(c.x * 2, 0.15, c.z > 0 ? 1 : -1)) : line(o, pts, r, colour, 60)
  }
  if (own && i === 0) loop(gloss.chest, 0.11, 0.0019, 0xcaa65c, 0.004)
  if (own && i === 4) { // lanyard and committee badge
    loop(dull.chest, 0.17, 0.011, 0x8c1d40, 0.005, true)
    const y = neck - 0.225, z = body.face(0, y, 1) + 0.008
    box(dull.chest, 0, y, z, 0.056, 0.078, 0.003, white)
    box(dull.chest, 0, y + 0.028, z + 0.002, 0.052, 0.015, 0.001, maroon)
    box(dull.chest, -0.012, y - 0.004, z + 0.002, 0.02, 0.028, 0.001, 0x5a86a8)
    for (let k = 0; k < 3; k++) box(dull.chest, 0.013, y + 0.006 - k * 0.009, z + 0.002, 0.018, 0.0025, 0.001, metal)
    box(gloss.chest, 0, y + 0.046, z, 0.012, 0.014, 0.004, 0xb8bcc4)
  }
  // ---- Backpack
  const pack = p.pack ?? 4
  if (pack !== 4) {
    const colour = [0x2b3444, 0x6a2a38, 0x8a7040, 0x35544a][pack], o = dull.chest, y = neck - 0.255
    let z = 0
    for (const n of [-0.08, 0, 0.08]) z = Math.min(z, body.face(0, y + n, -1))
    const back = z - 0.058
    pillow(o, 0, y, back, 0.29, 0.39, 0.13, colour)
    pillow(o, 0, y - 0.07, back - 0.058, 0.235, 0.19, 0.06, shade(colour, 0.85))
    line(o, [v(-0.095, y + 0.005, back - 0.082), v(0, y + 0.022, back - 0.092), v(0.095, y + 0.005, back - 0.082)], 0.0028, 0x16181d)
    line(o, [v(-0.125, y - 0.02, back - 0.02), v(-0.108, y + 0.14, back - 0.052), v(0, y + 0.17, back - 0.06), v(0.108, y + 0.14, back - 0.052), v(0.125, y - 0.02, back - 0.02)], 0.0028, 0x16181d, 40)
    box(gloss.chest, 0.07, y + 0.17, back - 0.062, 0.006, 0.022, 0.004, 0x9aa0aa)
    line(o, [v(-0.032, y + 0.185, back + 0.01), v(0, y + 0.23, back), v(0.032, y + 0.185, back + 0.01)], 0.006, shade(colour, 0.6), 16)
    for (const k of [-1, 1]) {
      const x = 0.1, [ty, tz] = body.top(k * x)
      const down = (q, w) => v(k * w, ty - q, body.face(k * w, ty - q, 1) + 0.008)
      const pts = [v(k * 0.07, y + 0.15, back + 0.045), v(k * x, Math.min(ty, neck) + 0.004, body.face(k * x, ty - 0.03, -1) - 0.006), v(k * x, ty + 0.01, tz),
        down(0.045, 0.102), down(0.11, 0.105), down(0.18, 0.11), down(0.25, 0.122)]
      pts.push(v(k * 0.158, y - 0.12, (body.face(k * 0.14, y - 0.12, 1) + z) / 2 + 0.02), v(k * 0.115, y - 0.16, back + 0.04))
      strap(o, pts, 0.042, 0.009, shade(colour, 0.7), (c, u) => (u < 0.12 ? v(0, 0.4, -1) : u < 0.3 ? v(0, 1, 0) : u < 0.75 ? v(k * 0.15, 0.1, 1) : v(k, 0, 0.1)))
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
  return { parts }
}
