import * as T from 'three'
import { group, mesh, ball, box, rod, bake, metal, white, gold, maroon } from './geometry.js'
import { light, pars, glow } from './people-light.js'

// Hats, glasses, bags and the characters' own things. Everything is modelled in the bind pose, in
// metres from the ground, fitted to this body's head and clothes, then baked into one piece that
// follows the head and the chest.
// Cloth and metal are one material, so all a person carries is one draw: each corner says how much
// it shines.
const worn = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
worn.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, light)
  s.vertexShader = 'attribute float shine;varying float polish;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n polish=shine;')
  // Hats and bags are lit as the person under them is, or they would sit darker than the face.
  s.fragmentShader = 'varying float polish;\n' + pars + s.fragmentShader
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.86,.42,polish);')
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=.2*polish;')
    .replace('#include <opaque_fragment>', glow() + '#include <opaque_fragment>')
}
worn.customProgramCacheKey = () => 'gear'
const v = (x, y, z) => new T.Vector3(x, y, z)
const shade = (hex, k) => new T.Color(hex).multiplyScalar(k).getHex()
const clamp = T.MathUtils.clamp
// Gear seen from further off is the same shapes in fewer segments, so nothing changes outline when
// it takes over. wear() sets this before it builds.
let grain = 1
const steps = (n, least = 1) => Math.max(least, Math.round(n * grain))
// What passers-by pull on their heads, whatever else they are wearing.
const knits = [0x2b2d33, 0x8d8d92, 0x27344f, 0x35503f, 0x93492b, 0xb58a34, 0xcfc6b4, 0x5d2433]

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
  cap: { front: 0.052, back: 0.012, off: 0.009, lift: 0.01 },
  beanie: { front: 0.044, back: -0.03, off: 0.007, lift: 0.014 },
  helmet: { front: 0.058, back: 0.016, off: 0.022, lift: 0.028 },
}
const edge = (d, S, a) => S.ey + T.MathUtils.lerp(d.back, d.front, (1 + Math.cos(a)) / 2)
function domePoint(d, S, a, q, fat = 1) { // q: 0 at the lower edge, 1 at the crown
  const low = edge(d, S, a), t = (q * Math.PI) / 2, out = Math.cos(t) ** 0.75
  return v(Math.sin(a) * out * (S.rx + d.off) * fat, low + (S.top + d.lift - low) * Math.sin(t) ** 0.9, S.mid + Math.cos(a) * out * (S.rz + d.off) * fat)
}
function surfaceOf(pts, around, up) {
  around = steps(around, 8)
  up = steps(up)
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
  // Where a surface goes all the way round, its two ends share a normal, or a seam shows.
  const n = g.attributes.normal, a = g.attributes.position, p = v(0, 0, 0), m = v(0, 0, 0)
  for (let r = 0; r <= up; r++) {
    const i = r * (around + 1), j = i + around
    if (p.fromBufferAttribute(a, i).distanceTo(m.fromBufferAttribute(a, j)) > 1e-5) continue
    p.fromBufferAttribute(n, i).add(m.fromBufferAttribute(n, j)).normalize()
    n.setXYZ(i, p.x, p.y, p.z)
    n.setXYZ(j, p.x, p.y, p.z)
  }
  return g
}
// These come with their head already covered: a hood up, a headscarf, a uniform cap.
const covered = new Set(['m18', 'f06', 'sec'])
// Which dome a person is wearing, if any.
export function headwear(p, model) {
  if (covered.has(model?.name)) return null
  const i = p.look, own = !p.kind && !p.npc
  const hat = p.hat ?? [1, 0, 0, 0, 0, 0][i] ?? 0
  if (hat === 1) return 'cap'
  if (hat === 3) return 'beanie'
  return own && i === 5 && !hat ? 'helmet' : null
}
// Another list of triangles over the same vertices, sharing their memory and leaving out the face morphs.
export function lighter(full, index, normal) {
  const g = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(full.attributes)) g.setAttribute(name, attribute)
  g.setAttribute('normal', normal)
  g.setIndex(index)
  g.boundingSphere = full.boundingSphere
  return g
}
// The same mesh with its hair pressed inside a hat, made once for each body, level and hat.
export function flattened(model, level, kind) {
  const key = level + kind, made = (model.flat ??= {})
  return (made[key] ??= (() => {
    const light = model.parts[level]
    if (level !== 'body') return lighter(flattened(model, 'body', kind), light.index, light.attributes.normal)
    const from = model.parts.body, g = from.clone(), a = g.attributes.position, S = skull(model), d = domes[kind]
    const head = model.bones.findIndex(([n]) => n === 'head'), ji = g.attributes.skinIndex, jw = g.attributes.skinWeight
    for (let i = 0; i < a.count; i++) {
      if (ji.getX(i) !== head || jw.getX(i) < 0.9) continue
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i) - S.mid, b = Math.atan2(x / (S.rx + d.off), z / (S.rz + d.off)), low = edge(d, S, b)
      // Hair just under the edge is drawn in part of the way, or it pokes out in spikes.
      if (y < low - 0.022) continue
      const q = Math.asin(clamp((Math.max(0, y - low) / (S.top + d.lift - low)) ** 1.111, 0, 1)), most = Math.cos(q) ** 0.75 * 0.94
      const r = Math.hypot(x / (S.rx + d.off), z / (S.rz + d.off)), in_ = T.MathUtils.smoothstep(y, low - 0.022, low), k = r > most ? 1 - (1 - most / r) * in_ : 1
      a.setXYZ(i, x * k, Math.min(y, S.top + d.lift - 0.005), S.mid + z * k)
    }
    return g
  })())
}

// The trunk of a body as it was photographed, arms and legs left out, for hanging things on.
function torso(model) {
  return (model.torso ??= (() => {
    const g = model.parts.body, a = g.attributes.position, tint = g.attributes.tint, ji = g.attributes.skinIndex, jw = g.attributes.skinWeight
    const limb = model.bones.map(([n]) => /^(shoulder|elbow|wrist|fingers|tips|thumb|knee|ankle|toe)|^hip-?1$/.test(n))
    const neck = model.bones.find(([n]) => n === 'neck')[6]
    const trunk = (i) => {
      if (tint.getX(i) !== 1 || a.getY(i) > neck + 0.07 || a.getY(i) < 0.9 || Math.abs(a.getX(i)) > 0.3) return false
      let best = 0
      for (let k = 1; k < 4; k++) if (jw.getComponent(i, k) > jw.getComponent(i, best)) best = k
      return !limb[ji.getComponent(i, best)]
    }
    const tris = [], used = new Set(), ix = g.index.array
    for (let i = 0; i < ix.length; i += 3) {
      const t = [ix[i], ix[i + 1], ix[i + 2]]
      if (!t.every(trunk)) continue
      for (const n of t) used.add(n)
      tris.push(t.map((n) => new T.Vector3().fromBufferAttribute(a, n)))
    }
    const ray = new T.Ray(), hit = v(0, 0, 0)
    // How far from `from`, going along `dir`, the outermost cloth is; 0 if there is none.
    const out = (from, dir) => {
      ray.set(from, dir)
      let far = 0
      for (const [p, q, r] of tris) if (ray.intersectTriangle(p, q, r, false, hit)) far = Math.max(far, hit.distanceTo(from))
      return far
    }
    // The front (side 1) or back (side -1) at a point across and up.
    const face = (x, y, side) => {
      for (const dx of [0, 0.012, -0.012, 0.03, -0.03, 0.06, -0.06]) {
        const d = out(v(x + dx, y, -side * 0.6), v(0, 0, side))
        if (d) return side * (d - 0.6)
      }
      return side * 0.1
    }
    // The bone weights of the cloth nearest a point, so what lies there moves with it. A hood or a
    // scarf turns with the head; what lies over it stays with the chest.
    const ids = [...used], at = ids.map((n) => new T.Vector3().fromBufferAttribute(a, n))
    const chest = model.bones.findIndex(([n]) => n === 'chest'), turns = model.bones.map(([n]) => n === 'head' || n === 'neck')
    const weights = (p) => {
      let best = 0, d = Infinity
      for (let i = 0; i < at.length; i++) {
        const e = at[i].distanceToSquared(p)
        if (e < d) { d = e; best = i }
      }
      const n = ids[best]
      return [0, 1, 2, 3].map((k) => [turns[ji.getComponent(n, k)] ? chest : ji.getComponent(n, k), jw.getComponent(n, k)])
    }
    return { out, face, weights, neck }
  })())
}
// Pulls a run of points taut: none of them sits inside the line between its neighbours, seen from
// the middle it wraps around. A strap under weight bridges a hollow, it does not fill it.
function taut(radii, angles) {
  for (let round = 0; round < 30; round++) for (let i = 1; i < radii.length - 1; i++) {
    const a = radii[i - 1], b = radii[i + 1], da = angles[i] - angles[i - 1], db = angles[i + 1] - angles[i]
    const chord = (a * b * Math.sin(da + db)) / (a * Math.sin(da) + b * Math.sin(db))
    if (Math.sign(da) === Math.sign(db) && Math.abs(da + db) < Math.PI && chord > radii[i]) radii[i] = chord
  }
  return radii
}
// The path of one shoulder strap (k = 1 or -1) from the top of the bag, over the shoulder, down the
// chest and round under the arm to the bottom of the bag. Each point comes with its outward normal.
function strapPath(model, k) {
  const paths = (model.straps ??= {})
  return (paths[k] ??= (() => {
    const body = torso(model), neck = body.neck, cy = neck - 0.17, chest = 0.092
    const cz = (body.face(k * chest, cy, 1) + body.face(k * chest, cy, -1)) / 2
    const path = []
    // Over the shoulder: angles run from behind (150 degrees) over the top to low in front (-36).
    const angles = Array.from({ length: 19 }, (_, i) => T.MathUtils.degToRad(150 - i * (186 / 18)))
    const across = angles.map((a) => k * (0.086 + 0.022 * T.MathUtils.smoothstep(Math.cos(a), 0.2, 1)))
    const radii = angles.map((a, i) => body.out(v(across[i], cy, cz), v(0, Math.sin(a), Math.cos(a))))
    radii.forEach((r, i) => { if (!r) radii[i] = radii[i - 1] || 0.12 })
    // Taut, but not strung straight from the shoulder to a bust: seen from the side that floats.
    const near = radii.map((r) => r + 0.012)
    taut(radii, angles).forEach((r, i) => {
      const n = v(0, Math.sin(angles[i]), Math.cos(angles[i]))
      path.push([v(across[i], cy, cz).addScaledVector(n, Math.min(r, near[i]) + 0.007), n])
    })
    // Under the arm: round the ribs from the front to the back, coming down to the bag.
    const [end] = path[path.length - 1], from = Math.atan2(Math.abs(end.x), end.z - cz), to = T.MathUtils.degToRad(148)
    const turns = [], ys = [], far = []
    for (let i = 1; i <= 7; i++) {
      // Still coming down as it turns, so the corner under the chest is a curve.
      const u = i / 7, a = from + (to - from) * u ** 1.25, y = T.MathUtils.lerp(end.y, neck - 0.41, Math.sin((u * Math.PI) / 2))
      turns.push(a)
      ys.push(y)
      far.push(body.out(v(0, y, cz), v(k * Math.sin(a), 0, Math.cos(a))) || 0.14)
    }
    // Here it hugs the ribs: it bridges a fold, not the whole hollow under a chest.
    const close = far.map((r) => r + 0.02)
    taut(far, turns).forEach((wide, i) => {
      const r = Math.min(wide, close[i] ?? wide), n = v(k * Math.sin(turns[i]), 0, Math.cos(turns[i]))
      path.push([v(0, ys[i], cz).addScaledVector(n, r + 0.007), n])
    })
    return path
  })())
}
// A flat strap along a curve. `out` gives the outward direction at each point.
function ribbon(pts, wide, thick, out, fine = 6) {
  const curve = new T.CatmullRomCurve3(pts), n = (pts.length - 1) * steps(fine), pos = [], ix = []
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
  return g
}
const strap = (o, pts, wide, thick, col, out) => mesh(o, ribbon(pts, wide, thick, out), col, 0, 0, 0)
// Colour and bone weights for something that lies on the cloth.
function cling(model, g, col) {
  const a = g.attributes.position, body = torso(model), colour = new T.Color(col), p = v(0, 0, 0)
  const colours = new Float32Array(a.count * 3), joints = new Uint16Array(a.count * 4), weights = new Float32Array(a.count * 4)
  let near
  for (let i = 0; i < a.count; i++) {
    colour.toArray(colours, i * 3)
    // One lookup a ring of the strap is plenty.
    if (i % 6 === 0) near = body.weights(p.fromBufferAttribute(a, i))
    near.forEach(([j, w], k) => { joints[i * 4 + k] = j; weights[i * 4 + k] = w })
  }
  g.setAttribute('color', new T.BufferAttribute(colours, 3))
  g.setAttribute('skinIndex', new T.BufferAttribute(joints, 4))
  g.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
  return g
}
// One geometry out of several with the same attributes, so that soft and rigid pieces share a draw.
function join(list) {
  if (list.length < 2) return list[0]
  const g = new T.BufferGeometry(), ix = []
  for (const name of ['position', 'normal', 'color', 'shine', 'skinIndex', 'skinWeight']) {
    const from = list.map((p) => p.attributes[name]), first = from[0]
    const array = new first.array.constructor(from.reduce((n, a) => n + a.array.length, 0))
    from.reduce((at, a) => (array.set(a.array, at), at + a.array.length), 0)
    g.setAttribute(name, new T.BufferAttribute(array, first.itemSize, first.normalized))
  }
  let base = 0
  for (const p of list) {
    for (const i of p.index.array) ix.push(base + i)
    base += p.attributes.position.count
    p.dispose()
  }
  g.setIndex(ix)
  return g
}
// A stuffed cushion: a box whose faces swell and whose corners are round.
function pillow(o, x, y, z, w, h, d, col, square = 0.45) {
  const p = (c) => Math.sign(c) * Math.abs(c) ** square
  return mesh(o, surfaceOf((u, t) => {
    const a = u * Math.PI * 2, b = (t - 0.5) * Math.PI
    return v((p(Math.cos(b)) * p(Math.sin(a)) * w) / 2, (Math.sign(Math.sin(b)) * Math.abs(Math.sin(b)) ** square * h) / 2, (p(Math.cos(b)) * p(Math.cos(a)) * d) / 2)
  }, 28, 16), col, x, y, z)
}
const tube = (pts, r, seg) => new T.TubeGeometry(new T.CatmullRomCurve3(pts), steps(seg, 4), r, grain < 1 ? 3 : 5)
const line = (o, pts, r, col, seg = 24) => mesh(o, tube(pts, r, seg), col, 0, 0, 0)
const ring = (o, x, y, z, r, thick, col, seg = 24) => mesh(o, new T.TorusGeometry(r, thick, grain < 1 ? 3 : 6, steps(seg, 8)), col, x, y, z)

export function wear(model, p, far = false) {
  grain = far ? 0.5 : 1
  const i = p.look, own = !p.kind && !p.npc, [ex, ey, ez] = model.eye, S = skull(model)
  // Passers-by keep to the things that fit anyone.
  const hat = p.hat ?? 0, extra = p.extra ?? 0, kind = headwear(p, model), col = p.shirt, bare = !covered.has(model.name)
  // Stand-ins for the real bones, in the same order, all at the origin.
  const stand = () => {
    const root = group(), list = model.bones.map(([n]) => { const b = new T.Bone(); b.name = n; root.add(b); return b })
    return { root, list, head: group(list[model.bones.findIndex(([n]) => n === 'head')]), chest: group(list[model.bones.findIndex(([n]) => n === 'chest')]) }
  }
  const dull = stand(), gloss = stand(), body = torso(model)
  // Pieces that lie on the clothes are skinned like them, and join the rigid ones at the end.
  const soft = { dull: [], gloss: [] }
  const lay = (list, g, colour) => soft[list].push(cling(model, g, colour))
  // Where the ears are: beside the skull, level with the nose.
  const earY = ey - 0.022, earZ = ez - 0.092, earX = clamp(ex + 0.044, 0.072, 0.08)
  // ---- Hats
  if (kind) {
    const d = domes[kind]
    const colour = kind === 'helmet' ? 0x24405c : p.npc && !p.kind ? knits[(parseInt(String(p.id).replace(/\D/g, '')) || 0) % knits.length] : shade(col, 0.9)
    // A beanie is soft: ribbed, close to the head, with a little spare cloth falling back.
    const rib = (a) => (grain < 1 ? 1 : 1 + 0.012 * Math.cos(a * 28))
    const knit = (a, q, more = 0) => {
      // The creases knitting takes on when it is pulled on.
      const crease = 0.014 * Math.sin(3 * a + q * 9) * Math.sin(Math.PI * q)
      const at = domePoint(d, S, a, q, rib(a) * (1 + 0.012 * Math.sin(Math.PI * q) + crease + more))
      // Spare cloth hangs at the back of the crown.
      const back = Math.max(0, -Math.cos(a))
      at.z -= 0.045 * Math.max(0, q - 0.4) ** 2 + 0.014 * back * Math.sin(Math.PI * Math.min(1, q * 1.1))
      at.y -= 0.008 * back * q
      return at
    }
    const crown = kind === 'beanie' ? knit : (a, q) => domePoint(d, S, a, q)
    mesh(dull.head, surfaceOf((u, q) => crown(u * Math.PI * 2, q), kind === 'beanie' ? 112 : 72, 12), colour, 0, 0, 0)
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
      // The turned-up cuff: a second layer that follows the crown, rounded at both edges.
      mesh(dull.head, surfaceOf((u, q) => {
        const at = knit(u * Math.PI * 2, q * 0.24, 0.012 + 0.032 * Math.sin(Math.PI * q) ** 0.4)
        return v(at.x, at.y - 0.003 * (1 - q), at.z)
      }, 112, 6), shade(colour, 0.8), 0, 0, 0)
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
  } else if (bare && (hat === 2 || hat === 4 || p.kind === 'mascot')) {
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
        const lens = mesh(o, new T.ExtrudeGeometry(s, { depth: 0.0012, bevelThickness: 0.001, bevelSize: 0.0016, bevelSegments: steps(2), curveSegments: steps(10) }), extra === 3 ? 0x1c5a7e : 0x17191f, cx, y, z)
        lens.scale.x = k
        lens.rotation.y = k * 0.14
      }
      const far = round ? 0.021 : 0.027
      line(o, [v(cx + k * far, y + 0.008, z - 0.005), v(k * (earX - 0.006), y + 0.008, z - 0.035), v(k * earX, ey - 0.002, earZ + 0.012), v(k * (earX - 0.003), ey - 0.018, earZ - 0.014)], 0.0017, frame)
    }
    line(o, [v(-(ex - 0.018), y + 0.007, z + 0.001), v(0, y + 0.012, z + 0.006), v(ex - 0.018, y + 0.007, z + 0.001)], 0.0015, frame, 10)
  } else if (extra === 2 && bare && !far) for (const k of [-1, 1]) ring(gloss.head, k * (earX + 0.001), earY - 0.032, earZ + 0.004, 0.008, 0.0012, 0xd8b064, 20).rotation.y = Math.PI / 2 - k * 0.25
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
  const loop = (list, drop, r, colour, lift, flat) => {
    const n = 24, front = [], pts = []
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, f = Math.cos(a), x = Math.sin(a) * 0.066
      front[k] = f > -0.2
      const y = front[k] ? neck - 0.012 - drop * Math.max(0, f) ** 1.6 : neck + 0.016
      pts.push(v(x, y, front[k] ? body.face(x, y, 1) + lift : body.face(x, y, -1) - lift * 0.4))
    }
    // It hangs from the neck: it bridges the hollows of a collar or a lapel.
    for (let round = 0; round < 12; round++) for (let k = 0; k < n; k++) {
      const a = (k + n - 1) % n, b = (k + 1) % n
      if (front[k] && front[a] && front[b]) pts[k].z = Math.max(pts[k].z, (pts[a].z + pts[b].z) / 2)
    }
    pts.push(pts[0].clone())
    lay(list, flat ? ribbon(pts, r, 0.0018, (c) => v(c.x * 2, 0.15, c.z > 0 ? 1 : -1), 2) : tube(pts, r, 60), colour)
  }
  if (own && i === 0) loop('gloss', 0.11, 0.0019, 0xcaa65c, 0.004)
  if (own && i === 4) { // lanyard and committee badge
    loop('dull', 0.17, 0.011, 0x8c1d40, 0.005, true)
    const y = neck - 0.225
    const z = Math.max(...[-0.03, 0, 0.03].flatMap((x) => [-0.035, 0, 0.04].map((up) => body.face(x, y + up, 1)))) + 0.007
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
    for (const x of [-0.07, 0, 0.07]) for (const n of [-0.08, 0, 0.08]) z = Math.min(z, body.face(x, y + n, -1))
    // A bag's weight beds it into the shoulders, which closes most of the gap over the small of the back.
    const back = z - 0.044
    pillow(o, 0, y, back, 0.29, 0.39, 0.13, colour)
    pillow(o, 0, y - 0.07, back - 0.058, 0.235, 0.19, 0.06, shade(colour, 0.85))
    line(o, [v(-0.095, y + 0.005, back - 0.082), v(0, y + 0.022, back - 0.092), v(0.095, y + 0.005, back - 0.082)], 0.0028, 0x16181d)
    line(o, [v(-0.125, y - 0.02, back - 0.02), v(-0.108, y + 0.14, back - 0.052), v(0, y + 0.17, back - 0.06), v(0.108, y + 0.14, back - 0.052), v(0.125, y - 0.02, back - 0.02)], 0.0028, 0x16181d, 40)
    box(gloss.chest, 0.07, y + 0.17, back - 0.062, 0.006, 0.022, 0.004, 0x9aa0aa)
    line(o, [v(-0.032, y + 0.185, back + 0.01), v(0, y + 0.23, back), v(0.032, y + 0.185, back + 0.01)], 0.006, shade(colour, 0.6), 16)
    for (const k of [-1, 1]) {
      const path = strapPath(model, k)
      const pts = [v(k * 0.07, y + 0.15, back + 0.05), ...path.map(([at]) => at), v(k * 0.115, y - 0.16, back + 0.04)]
      const ways = [v(0, 0.4, -1), ...path.map(([, way]) => way), v(k, 0, 0.1)]
      lay('dull', ribbon(pts, 0.042, 0.009, (c, u) => {
        const at = u * (ways.length - 1), n = Math.min(ways.length - 2, Math.floor(at))
        return ways[n].clone().lerp(ways[n + 1], at - n)
      }, 2), shade(colour, 0.7))
    }
  }
  // Cloth first and what shines last, so that spectacle frames and buckles can be left off the end.
  const pieces = []
  let plain = 0
  for (const [s, shine, more] of [[dull, 0, soft.dull], [gloss, 1, soft.gloss]]) {
    const b = bake(s.root, worn, s.list)
    b?.skeleton.dispose()
    for (const g of b ? [b.geometry, ...more] : more) {
      g.setAttribute('shine', new T.BufferAttribute(new Uint8Array(g.attributes.position.count).fill(shine * 255), 1, true))
      if (!shine) plain += g.index.count
      pieces.push(g)
    }
  }
  if (!pieces.length) return null
  const geometry = join(pieces)
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 1.7)
  return { geometry, material: worn, plain }
}
