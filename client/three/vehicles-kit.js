import * as T from 'three'

// A small modelling kit. Parts are plain {p: points, f: faces}; normals are derived
// when a part is added, area weighted and split at creases, so large faces stay flat
// and their bevels catch the light. Everything lands in at most five draw calls.
export const PAINT = 'paint'
const TAU = Math.PI * 2
export const { lerp, clamp, smoothstep } = T.MathUtils

// Monotone cubic through [x, y] keys, constant beyond the ends.
export function curve(keys) {
  const k = [...keys].sort((a, b) => a[0] - b[0]),
    n = k.length
  const d = k.slice(1).map((q, i) => (q[1] - k[i][1]) / (q[0] - k[i][0]))
  const m = k.map((_, i) =>
    i === 0 || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]),
  )
  return (x) => {
    if (x <= k[0][0]) return k[0][1]
    if (x >= k[n - 1][0]) return k[n - 1][1]
    let i = 0
    while (x > k[i + 1][0]) i++
    const h = k[i + 1][0] - k[i][0],
      t = (x - k[i][0]) / h,
      s = 1 - t
    return (
      k[i][1] * (1 + 2 * t) * s * s +
      m[i] * h * t * s * s +
      k[i + 1][1] * t * t * (3 - 2 * t) -
      m[i + 1] * h * t * t * s
    )
  }
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const unitv = (a) => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
export const push = (p, n, d) => [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d]
export const mix3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

function flip(part) {
  for (const f of part.f) [f[1], f[2]] = [f[2], f[1]]
  return part
}
// Closed parts wind outwards by signed volume.
export function outward(part) {
  const c = [0, 0, 0]
  for (const p of part.p) for (let i = 0; i < 3; i++) c[i] += p[i] / part.p.length
  let v = 0
  for (const [a, b, d] of part.f)
    v += dot(sub(part.p[a], c), cross(sub(part.p[b], c), sub(part.p[d], c)))
  return v < 0 ? flip(part) : part
}
// Open sheets wind towards a direction.
export function facing(part, dir) {
  let v = 0
  for (const [a, b, d] of part.f)
    v += dot(dir, cross(sub(part.p[b], part.p[a]), sub(part.p[d], part.p[a])))
  return v < 0 ? flip(part) : part
}

// Stitch rows of points. tag(row, column) can name or drop (null) a cell.
export function sheet(rows, { ring = false, tag } = {}) {
  const p = rows.flat(),
    f = [],
    n = rows[0].length
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < (ring ? n : n - 1); i++) {
      const t = tag ? tag(j, i) : 0
      if (t === null) continue
      const a = j * n + i,
        b = j * n + ((i + 1) % n)
      f.push([a, b, b + n, t], [a, b + n, a + n, t])
    }
  return { p, f }
}
function cap(part, start, n) {
  const c = [0, 0, 0]
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[k] += part.p[start + i][k] / n
  part.p.push(c)
  const mid = part.p.length - 1
  for (let i = 0; i < n; i++)
    part.f.push(start ? [start + i, start + ((i + 1) % n), mid, 0] : [((i + 1) % n), i, mid, 0])
}
export function loft(rows, caps = true) {
  const part = sheet(rows, { ring: true })
  if (caps) {
    cap(part, 0, rows[0].length)
    cap(part, (rows.length - 1) * rows[0].length, rows[0].length)
  }
  return outward(part)
}
// Rounded box. More steps make a cushion.
export function rbox(w, h, d, r = 0.01, steps = 1) {
  const half = [w / 2, h / 2, d / 2]
  r = Math.min(r, ...half.map((v) => v * 0.999))
  const p = [],
    f = []
  const line = (H) => {
    const a = []
    for (let i = 0; i <= steps; i++) a.push([-(H - r), -Math.tan(((1 - i / steps) * Math.PI) / 4)])
    for (let i = 0; i <= steps; i++) a.push([H - r, Math.tan(((i / steps) * Math.PI) / 4)])
    return a
  }
  for (let ax = 0; ax < 3; ax++)
    for (const s of [-1, 1]) {
      const u = (ax + 1) % 3,
        v = (ax + 2) % 3,
        U = line(half[u]),
        V = line(half[v]),
        start = p.length
      for (const [cv, dv] of V)
        for (const [cu, du] of U) {
          const q = [0, 0, 0],
            l = r / Math.hypot(1, du, dv)
          q[ax] = s * (half[ax] - r + l)
          q[u] = cu + du * l
          q[v] = cv + dv * l
          p.push(q)
        }
      const n = U.length
      for (let j = 0; j < V.length - 1; j++)
        for (let i = 0; i < n - 1; i++) {
          const a = start + j * n + i
          f.push(
            ...(s > 0
              ? [[a, a + 1, a + n + 1, 0], [a, a + n + 1, a + n, 0]]
              : [[a, a + n + 1, a + 1, 0], [a, a + n, a + n + 1, 0]]),
          )
        }
    }
  return { p, f }
}
// Twelve triangles, for hidden cores and tiny trim only.
export const block = (w, h, d) => plate([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], d)
// Swept tube. r is a radius, [across, along up], or a function of 0..1 returning either.
export function tube(points, r, { n = 8, seg = 0, closed = false, caps = true, up = [0, 1, 0] } = {}) {
  let pts = points
  if (seg) {
    const c = new T.CatmullRomCurve3(points.map((v) => new T.Vector3(...v)), closed, 'centripetal')
    pts = Array.from({ length: closed ? seg : seg + 1 }, (_, i) => c.getPoint(i / seg).toArray())
  }
  const N = pts.length,
    rows = []
  let side = null
  for (let i = 0; i < N; i++) {
    const a = pts[closed ? (i + N - 1) % N : Math.max(0, i - 1)],
      b = pts[closed ? (i + 1) % N : Math.min(N - 1, i + 1)]
    const dir = unitv(sub(b, a))
    if (!side) {
      side = cross(dir, up)
      if (Math.hypot(...side) < 0.05) side = cross(dir, [1, 0, 0.02])
    }
    side = unitv(push(side, dir, -dot(side, dir)))
    const top = cross(side, dir),
      rad = typeof r === 'function' ? r(i / (N - 1)) : r,
      [ra, rb] = Array.isArray(rad) ? rad : [rad, rad]
    // Hold the thickness through mitred corners.
    let miter = 1
    if (!seg && i && i < N - 1) miter = 1 / Math.max(0.6, dot(dir, unitv(sub(pts[i + 1], pts[i]))))
    rows.push(
      Array.from({ length: n }, (_, k) => {
        const t = ((k + 0.5) / n) * TAU
        return push(push(pts[i], side, Math.cos(t) * ra * miter), top, Math.sin(t) * rb)
      }),
    )
  }
  if (closed) {
    const part = sheet([...rows, rows[0]], { ring: true })
    return outward(part)
  }
  return loft(rows, caps)
}
// Revolve [axial, radius] points about the X axis. The surface faces outwards where the
// profile runs towards +X, and towards +X where it runs in to the axle.
export function lathe(profile, n = 24) {
  return sheet(
    profile.map(([x, r]) =>
      Array.from({ length: n }, (_, i) => [x, r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]),
    ),
    { ring: true },
  )
}
export function ellipsoid(a, b, c, n = 14, m = 8) {
  const rows = []
  for (let j = 0; j <= m; j++) {
    const t = -Math.PI / 2 + (j / m) * Math.PI,
      k = Math.max(1e-4, Math.cos(t))
    rows.push(
      Array.from({ length: n }, (_, i) => {
        const s = (i / n) * TAU
        return [a * k * Math.cos(s), b * Math.sin(t), c * k * Math.sin(s)]
      }),
    )
  }
  return outward(sheet(rows, { ring: true }))
}
// Flat outline in XY extruded along Z with an optional bevel.
export function plate(outline, depth, bevel = 0) {
  if (T.ShapeUtils.area(outline.map(([x, y]) => new T.Vector2(x, y))) < 0) outline = [...outline].reverse()
  const n = outline.length
  const inner = outline.map((q, i) => {
    const a = outline[(i + n - 1) % n],
      b = outline[(i + 1) % n]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [q[0] - ((b[1] - a[1]) / l) * bevel, q[1] + ((b[0] - a[0]) / l) * bevel]
  })
  const h = depth / 2,
    at = (o, z) => o.map(([x, y]) => [x, y, z])
  const rows = bevel
    ? [at(inner, -h), at(outline, -h + bevel), at(outline, h - bevel), at(inner, h)]
    : [at(outline, -h), at(outline, h)]
  const part = sheet(rows, { ring: true }),
    last = (rows.length - 1) * n
  const tris = T.ShapeUtils.triangulateShape(inner.map(([x, y]) => new T.Vector2(x, y)), [])
  for (const [a, b, c] of tris) part.f.push([a, c, b, 0], [last + a, last + b, last + c, 0])
  return outward(part)
}
const euler = new T.Euler(),
  matrix = new T.Matrix4(),
  vec = new T.Vector3()
export function at(part, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, order = 'XYZ') {
  matrix.makeRotationFromEuler(euler.set(rx, ry, rz, order)).setPosition(x, y, z)
  return { p: part.p.map((q) => vec.set(...q).applyMatrix4(matrix).toArray()), f: part.f.map((q) => [...q]) }
}
export const rod = (a, b, r, n = 8, end = r) => tube([a, b], (t) => lerp(r, end, t), { n })
export function torus(R, r, n = 24, m = 8, squash = 1) {
  return lathe(
    Array.from({ length: m + 1 }, (_, i) => {
      const t = (i / m) * TAU
      return [Math.sin(t) * r * squash, R + Math.cos(t) * r]
    }),
    n,
  )
}

// Stroke letters on a 4 x 6 grid.
const strokes = {
  ' ': [],
  F: [[[0, 0], [0, 6], [4, 6]], [[0, 3.1], [3.2, 3.1]]],
  N: [[[0, 0], [0, 6], [4, 0], [4, 6]]],
  P: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 3.8], [3, 2.8], [0, 2.8]]],
  T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]],
  A: [[[0, 0], [0, 4.6], [1.2, 6], [2.8, 6], [4, 4.6], [4, 0]], [[0, 2.5], [4, 2.5]]],
  C: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0], [3, 0], [4, 1]]],
  D: [[[0, 0], [0, 6], [2.8, 6], [4, 4.7], [4, 1.3], [2.8, 0], [0, 0]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3.1], [3.2, 3.1]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [[[2, 0], [2, 6]]],
  L: [[[0, 6], [0, 0], [4, 0]]],
  O: [[[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]]],
  R: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 3.8], [3, 2.8], [0, 2.8]], [[2.2, 2.8], [4, 0]]],
  S: [[[4, 5], [3, 6], [1, 6], [0, 5], [0, 4], [1, 3.1], [3, 3.1], [4, 2.2], [4, 1], [3, 0], [1, 0], [0, 1]]],
  V: [[[0, 6], [2, 0], [4, 6]]],
  Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3], [2, 0]]],
}
// Centred text in XY, reading towards +X, facing +Z.
export function text(str, height, weight = 0.17) {
  const s = height / 6,
    w = (weight * height) / 2,
    p = [],
    f = []
  const width = [...str].reduce((a, c) => a + (c === 'I' ? 2.2 : 5.9), -1.9)
  let pen = -width / 2
  for (const c of str) {
    const shift = c === 'I' ? -1.85 : 0
    for (const line of strokes[c]) {
      const q = line.map(([x, y]) => [(pen + shift + x) * s, (y - 3) * s]),
        start = p.length,
        n = q.length
      const loop = n > 2 && line[0].join() === line[n - 1].join()
      q.forEach((v, i) => {
        const a = i ? q[i - 1] : loop ? q[n - 2] : null,
          b = i < n - 1 ? q[i + 1] : loop ? q[1] : null
        const dirs = [a && [v[0] - a[0], v[1] - a[1]], b && [b[0] - v[0], b[1] - v[1]]]
          .filter(Boolean)
          .map(([x, y]) => [x / Math.hypot(x, y), y / Math.hypot(x, y)])
        const d = dirs.length > 1 ? [dirs[0][0] + dirs[1][0], dirs[0][1] + dirs[1][1]] : dirs[0]
        const l = Math.hypot(...d),
          nx = -d[1] / l,
          ny = d[0] / l
        const m = w / Math.max(0.5, nx * -dirs[0][1] + ny * dirs[0][0])
        p.push([v[0] + nx * m, v[1] + ny * m, 0], [v[0] - nx * m, v[1] - ny * m, 0])
      })
      for (let i = 0; i < n - 1; i++) {
        const k = start + i * 2
        f.push([k, k + 1, k + 3, 0], [k, k + 3, k + 2, 0])
      }
    }
    pen += c === 'I' ? 2.2 : 5.9
  }
  return { p, f }
}

// Strips and patches that lie on a surface s(a, b) -> point, with outward normal.
export function normalOn(s, a, b, inside = [0, 0.6, 0]) {
  const e = 1e-3,
    n = unitv(cross(sub(s(a + e, b), s(a - e, b)), sub(s(a, b + e), s(a, b - e))))
  const p = s(a, b)
  return dot(n, sub(p, [inside[0], inside[1], p[2] * 0.75])) < 0 ? n.map((v) => -v) : n
}
export function decal(s, fn, nu, nv, lift = 0.003, round = 0) {
  const rows = []
  let out = [0, 0, 0]
  for (let j = 0; j <= nv; j++) {
    const row = []
    for (let i = 0; i <= nu; i++) {
      const [a, b] = fn(i / nu, j / nv),
        n = normalOn(s, a, b)
      out = push(out, n, 1)
      // Rounded edges sink into the body.
      const edge = round && (j === 0 || j === nv || i === 0 || i === nu) ? -round : 0
      row.push(push(s(a, b), n, lift + edge))
    }
    rows.push(row)
  }
  return facing(sheet(rows), out)
}
export function seam(s, path, width = 0.007, lift = 0.0045) {
  const pts = path.map(([a, b]) => s(a, b)),
    rows = [[], []]
  let out = [0, 0, 0]
  pts.forEach((p, i) => {
    const n = normalOn(s, ...path[i]),
      d = sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]),
      w = unitv(cross(d, n))
    out = push(out, n, 1)
    rows[0].push(push(push(p, n, lift), w, width / 2))
    rows[1].push(push(push(p, n, lift), w, -width / 2))
  })
  return facing(sheet(rows), out)
}

const tint = new T.Color()
export class Kit {
  buckets = {}
  flipped = false
  // Repeat a build mirrored in X, with correct winding.
  sym(fn) {
    fn(1)
    this.flipped = true
    fn(-1)
    this.flipped = false
  }
  // color: hex, PAINT, or [hex | PAINT, shade(point) -> multiplier]. tags: {tag: [bucket, color]}
  add(bucket, part, color, { crease = 48, tags } = {}) {
    const cos = Math.cos((crease * Math.PI) / 180),
      groups = new Map(),
      ids = []
    const p = this.flipped ? part.p.map(([x, y, z]) => [-x, y, z]) : part.p
    for (const q of p) {
      const key = q.map((v) => Math.round(v * 2e4)).join()
      if (!groups.has(key)) groups.set(key, [])
      ids.push(groups.get(key))
    }
    const faces = []
    for (let [a, b, c, tag] of part.f) {
      if (this.flipped) [b, c] = [c, b]
      const n = cross(sub(p[b], p[a]), sub(p[c], p[a])),
        l = Math.hypot(...n)
      if (l < 1e-9) continue
      const face = { v: [a, b, c], n, u: n.map((v) => v / l), tag }
      faces.push(face)
      for (const v of face.v) ids[v].push(face)
    }
    for (const face of faces) {
      const [name, paint] = (tags && tags[face.tag]) || [bucket, color],
        out = (this.buckets[name] ??= { p: [], n: [], c: [], mask: [], i: [], seen: new Map() })
      const [base, shade] = Array.isArray(paint) ? paint : [paint]
      for (const v of face.v) {
        let n = [0, 0, 0]
        for (const g of ids[v]) if (dot(g.u, face.u) > cos) n = push(n, g.n, 1)
        n = unitv(n)
        const q = p[v],
          k = shade ? shade(q, n) : 1
        const key = [...q.map((x) => Math.round(x * 2e4)), ...n.map((x) => Math.round(x * 60)), base, Math.round(k * 99)].join()
        let id = out.seen.get(key)
        if (id === undefined) {
          id = out.p.length / 3
          out.seen.set(key, id)
          out.p.push(...q)
          out.n.push(...n)
          out.mask.push(base === PAINT ? 1 : 0)
          if (base === PAINT) out.c.push(k, k, k)
          else {
            tint.set(base)
            out.c.push(tint.r * k, tint.g * k, tint.b * k)
          }
        }
        out.i.push(id)
      }
    }
    return this
  }
  // Freeze into attributes; colours are applied per paint later.
  finish() {
    return Object.entries(this.buckets).map(([name, b]) => ({
      name,
      position: new T.BufferAttribute(new Float32Array(b.p), 3),
      normal: new T.BufferAttribute(new Float32Array(b.n), 3),
      index: new T.BufferAttribute(new (b.p.length > 196605 ? Uint32Array : Uint16Array)(b.i), 1),
      color: new Float32Array(b.c),
      mask: b.mask,
    }))
  }
}

// Reflections of the sky are dim outdoors, so each finish sets its own gain. Reflections
// just above the horizon darken as they would with a street around the vehicle.
function finish(mat, name, gain, extra = '', base = gain) {
  mat.name = 'vehicle ' + name
  mat.vertexColors = true
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <lights_fragment_maps>',
        `#include <lights_fragment_maps>
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          vec3 bounce = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix );
          float street = mix( .3, 1., smoothstep( .06, .24, bounce.y ) );
          radiance = mix( radiance, vec3( dot( radiance, vec3( .3, .59, .11 ) ) ), .55 ) * street * ${base.toFixed(2)};
          #ifdef USE_CLEARCOAT
            clearcoatRadiance = mix( clearcoatRadiance, vec3( dot( clearcoatRadiance, vec3( .3, .59, .11 ) ) ), .45 ) * street * ${gain.toFixed(2)};
          #endif
        #endif`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + extra)
  }
  mat.customProgramCacheKey = () => 'vehicle ' + name
  return mat
}
const finishes = {
  paint: () =>
    finish(
      new T.MeshPhysicalMaterial({ metalness: 0.12, roughness: 0.46, clearcoat: 1, clearcoatRoughness: 0.06 }),
      'paint',
      1.9,
      '',
      0.7,
    ),
  trim: () => finish(new T.MeshStandardMaterial({ roughness: 0.74 }), 'trim', 1.2),
  metal: () => finish(new T.MeshStandardMaterial({ metalness: 0.72, roughness: 0.27 }), 'metal', 2.6),
  glass: () =>
    finish(
      new T.MeshStandardMaterial({ metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.88 }),
      'glass',
      3,
    ),
  screen: () =>
    finish(
      new T.MeshStandardMaterial({
        metalness: 0.1,
        roughness: 0.06,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        side: T.DoubleSide,
      }),
      'screen',
      2.6,
    ),
  lamp: () =>
    finish(
      new T.MeshStandardMaterial({ roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 1 }),
      'lamp',
      1.6,
      'totalEmissiveRadiance *= vColor; diffuseColor.rgb = min( diffuseColor.rgb, vec3( .8 ) ) * .45;',
    ),
}
const materials = {}
const material = (name) => (materials[name] ??= finishes[name]())
const order = ['paint', 'trim', 'metal', 'lamp', 'glass', 'screen']

// Shared geometry and materials: a new vehicle is only a handful of Mesh objects.
export function garage(build) {
  let parts
  const painted = new Map()
  return (color) => {
    tint.set(color)
    const key = tint.getHex()
    if (!painted.has(key)) {
      parts ??= build().finish().sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name))
      painted.set(
        key,
        parts.map((b) => {
          const g = new T.BufferGeometry(),
            rgb = b.color.slice()
          tint.set(key)
          b.mask.forEach((m, i) => {
            if (!m) return
            // A deep base coat: the clearcoat adds the brightness back.
            rgb[i * 3] *= tint.r * 0.62
            rgb[i * 3 + 1] *= tint.g * 0.62
            rgb[i * 3 + 2] *= tint.b * 0.62
          })
          g.setAttribute('position', b.position)
          g.setAttribute('normal', b.normal)
          g.setAttribute('color', new T.BufferAttribute(rgb, 3))
          g.setIndex(b.index)
          g.computeBoundingSphere()
          return [b.name, g]
        }),
      )
    }
    const o = new T.Group()
    for (const [name, g] of painted.get(key)) {
      const m = new T.Mesh(g, material(name))
      m.name = name
      m.castShadow = name !== 'screen'
      m.receiveShadow = true
      o.add(m)
    }
    return o
  }
}

// Bodies are one skin: a superellipse in plan whose wall follows the wheel arches.
export function skin({ L, a, front, rear, offset }) {
  const exp = (c) => (c >= 0 ? front : rear)
  const plan = (t) => {
    const c = Math.cos(t),
      s = Math.sin(t),
      n = exp(c),
      r = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n)
    const u = r * s,
      w = r * c
    let nx = (Math.sign(u) * Math.abs(u) ** (n - 1)) / a,
      nz = (Math.sign(w) * Math.abs(w) ** (n - 1)) / L
    const l = Math.hypot(nx, nz)
    return { x: a * u, z: L * w, nx: nx / l, nz: nz / l }
  }
  return {
    plan,
    wall: (t, y) => {
      const q = plan(t),
        d = offset(q, y)
      return [q.x + q.nx * d, y, q.z + q.nz * d]
    },
    // Angles for a position along the side (z) or across an end (x).
    z: (z) => {
      const w = clamp(z / L, -1, 1),
        n = exp(w)
      return Math.atan2((1 - Math.abs(w) ** n) ** (1 / n), w)
    },
    x: (x, end = 1) => {
      const u = x / a,
        n = exp(end)
      return Math.atan2(u, end * (1 - Math.abs(u) ** n) ** (1 / n))
    },
  }
}
// Mirror half a ring of stations [angle, ...rest] into a full loop.
export const ringOf = (half, mirrorRest = false) => [
  ...half,
  ...half.slice(1, -1).reverse().map(([t, ...rest]) => [-t, ...rest.map((v) => (mirrorRest ? -v : v))]),
]

// Alloy or steel road wheel, outer face towards +X, centred on the axle.
export function wheel(kit, x, y, z, { r, w, rim, spokes = 5, seg = 28, dark = 0x24272d, alloy = 0xc9ced6, twin = true, disc = true }) {
  const put = (bucket, part, col, o) => kit.add(bucket, at(part, x, y, z), col, o)
  const h = w / 2,
    s = r - rim
  // Tread grooves, shoulders and a bulging sidewall in one profile.
  put(
    'trim',
    lathe(
      [
        [-h * 0.95, r - s * 0.2],
        [-h * 0.7, r - 0.002],
        [-h * 0.06, r],
        [h * 0.02, r - 0.012],
        [h * 0.1, r],
        [h * 0.7, r - 0.002],
        [h * 0.9, r - s * 0.13],
        [h, rim + s * 0.45],
        [h * 0.93, rim + s * 0.16],
        [h * 0.72, rim * 0.985],
      ],
      seg,
    ),
    [0x1b1c20, ([, py, pz]) => (Math.hypot(py - y, pz - z) < r - 0.006 && Math.hypot(py - y, pz - z) > r - 0.02 ? 0.5 : 1)],
    { crease: 42 },
  )
  // Lip, barrel and dark back.
  put('metal', lathe([[h * 0.74, rim * 1.0], [h * 0.84, rim * 0.96], [h * 0.3, rim * 0.9]], seg), alloy, { crease: 40 })
  put('trim', lathe([[h * 0.3, rim * 0.9], [-h * 0.3, rim * 0.86], [-h * 0.32, 0.012]], seg >> 1), 0x0c0d10)
  if (disc) {
    put('metal', lathe([[h * 0.02, rim * 0.68], [h * 0.12, rim * 0.68], [h * 0.12, rim * 0.3]], 14), 0x55585e)
    put('trim', at(block(h * 0.5, rim * 0.62, rim * 0.3), h * 0.12, 0, -rim * 0.6), 0xb3262b)
  }
  const face = h * 0.66
  for (let i = 0; i < spokes; i++)
    for (const k of twin ? [-1, 1] : [0]) {
      const t = (i / spokes) * TAU + 0.31,
        spread = 0.2 * k,
        a = t + spread * 0.75,
        b = t + spread
      const p = (rad, ang, ax) => [ax, rad * Math.cos(ang), rad * Math.sin(ang)]
      put(
        'metal',
        tube([p(rim * 0.16, a, face * 0.8), p(rim * 0.96, b, face * 1.1)], (q) => [lerp(rim * 0.12, rim * (twin ? 0.085 : 0.13), q), rim * 0.05], {
          n: 6,
          up: [1, 0, 0],
          caps: false,
        }),
        alloy,
        { crease: 30 },
      )
    }
  put('metal', lathe([[face * 0.98, rim * 0.23], [face * 1.02, rim * 0.13], [face * 1.12, rim * 0.115], [face * 1.14, 0.001]], 10), dark, { crease: 35 })
}
