import * as T from 'three'
import { box, group, rod, cyl, mesh, ball } from './geometry.js'
import { finish, lettering } from './materials.js'
import { sites, fountain } from '../core/world.js'
import { clamp, rng } from '../core/config.js'

const trim = 0xf1ddbb,
  ashlar = 0xafa491,
  iron = 0x27262a,
  wood = 0x4b241b,
  copper = 0x675344
const rise = 1.28,
  run = 2.25,
  foot = sites.main.y + 1.49
export function oldMainHeight(x, z) {
  if (Math.abs(x - sites.main.x) < 1.36 && z > sites.main.y - 1.2 && z < foot)
    return clamp((foot - z) / run, 0, 1) * rise + 0.045
  if (Math.hypot(x - fountain.x, z - fountain.z) < fountain.r) return 0.215
  return 0
}
function peak(o, x, base, z, w, h, d, col) {
  const g = new T.BufferGeometry()
  const points = [-w / 2, 0, 0, w / 2, 0, 0, 0, h, 0, -w / 2, 0, -d, w / 2, 0, -d, 0, h, -d]
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex([0, 1, 2, 3, 5, 4, 0, 2, 3, 3, 2, 5, 1, 4, 2, 4, 5, 2])
  const flat = g.toNonIndexed()
  flat.computeVertexNormals()
  mesh(o, flat, col, x, base, z)
}
function arch(o, x, y, z, r, stone, depth, col, n = 15) {
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * (i + 0.5)) / n
    const t = r + stone * 0.5
    const block = box(
      o,
      x + t * Math.cos(a),
      y + t * Math.sin(a),
      z,
      (Math.PI * (t + 0.015)) / n,
      stone * (i === (n - 1) / 2 ? 1.32 : 1),
      depth,
      col,
    )
    block.rotation.z = a - Math.PI / 2
  }
}
function sash(o, x, y, z, w, h, glass, isArched = false, base = false) {
  const c = base ? 0x946655 : 0x884223
  box(o, x, y + h * 0.5, z + 0.013, w + 0.092, h + 0.05, 0.042, wood)
  if (isArched) {
    for (const [r, zz, col] of [
      [w / 2 + 0.038, 0.018, wood],
      [w / 2, 0.049, glass],
    ]) {
      cyl(o, x, y + h, z + zz, r, r, 0.02, col, 24).rotation.x = Math.PI / 2
    }
    arch(o, x, y + h, z + 0.055, w / 2 + 0.04, 0.082, 0.11, c, 11)
  } else {
    box(o, x, y + h + 0.074, z + 0.047, w + 0.218, 0.116, 0.15, c)
    box(o, x, y + h + 0.142, z + 0.055, w + 0.24, 0.025, 0.18, c)
  }
  box(o, x, y + h * 0.5, z + 0.056, w, h, 0.023, glass)
  box(o, x, y + h * 0.51, z + 0.082, w + 0.042, 0.042, 0.04, wood)
  box(o, x, y + h * 0.5, z + 0.079, 0.02, h, 0.022, wood)
  box(o, x, y - 0.037, z + 0.078, w + 0.192, 0.082, 0.185, c)
  for (const side of [-1, 1])
    box(o, x + side * (w / 2 + 0.03), y + h * 0.5, z + 0.074, 0.053, h + 0.05, 0.053, wood)
}
export function oldMain(o, s, m) {
  const { clay, terracotta, rock, glass, lit } = m
  o.position.z = s.y - 2.11
  const d = s.h - 2.26,
    sides = [-1, 1],
    rand = rng(234)
  const wnd = () => (rand() > 0.946 ? lit : glass)
  const eave = 5.38,
    red = 0x80351e,
    ledge = 0x965336,
    sandstone = 0xb77356
  box(o, 0, 0.68, -d / 2, s.w, 1.36, d, rock)
  box(o, 0, 3.35, -d / 2, s.w, 4.01, d, clay)
  for (const [h, height, col] of [
    [0.15, 0.24, ashlar],
    [1.37, 0.12, ledge],
    [3.36, 0.075, ledge],
    [5.28, 0.16, red],
  ]) {
    box(o, 0, h, -d / 2, s.w + 0.084, height, d + 0.05, col)
  }
  const ridge = 6.77
  for (const side of sides) {
    const half = d * 0.5 + 0.144
    box(
      o,
      0,
      (ridge + eave) / 2,
      -d / 2 + (side * half) / 2,
      13.32,
      0.138,
      Math.hypot(half, ridge - eave),
      terracotta,
    ).rotation.x = side * Math.atan((ridge - eave) / half)
    const end = group(o, side * s.w * 0.5, 0, -d / 2)
    end.rotation.y = (side * Math.PI) / 2
    peak(end, 0, eave, 0, d, ridge - eave, 0.1, clay)
    for (let i = -2; i <= 2; i++) {
      sash(end, i * 0.84, 0.27, 0, 0.41, 0.68, wnd(), false, true)
      sash(end, i * 0.84, 1.705, 0, 0.407, 1.266, wnd())
      sash(end, i * 0.84, 3.714, 0, 0.41, 1.12, wnd(), true)
    }
  }
  box(o, 0, ridge + 0.044, -d / 2, 13.416, 0.085, 0.128, red)
  const back = group(o, 0, 0, -d)
  back.rotation.y = Math.PI
  for (let i = -7; i <= 7; i++) {
    sash(back, i * 0.817, 0.26, 0, 0.4, 0.66, wnd(), false, true)
    sash(back, i * 0.817, 1.704, 0, 0.42, 1.24, wnd())
    sash(back, i * 0.817, 3.74, 0, 0.413, 1.116, wnd(), true)
  }
  // Projecting masonry wings, deep brick voussoirs and recessed panels.
  for (const sign of sides) {
    const wing = group(o, sign * 4.298, 0, 1.382),
      w = 4.4
    box(wing, 0, 0.675, -0.698, w, 1.35, 1.415, rock)
    box(wing, 0, 3.366, -0.713, w, 4.04, 1.424, clay)
    peak(wing, 0, eave, 0, w, 2.021, 3.62, clay)
    for (const side of sides) {
      const x = side * 1.146
      box(wing, x, 6.361, -1.721, 3.158, 0.11, 3.776, terracotta).rotation.z = -side * 0.746
      box(wing, x, 6.324, 0.172, 3.192, 0.072, 0.092, red).rotation.z = -side * 0.746
      box(wing, side * 2.138, 3.431, 0.038, 0.157, 4.192, 0.131, clay)
      box(wing, side * 2.146, 5.443, 0.045, 0.221, 0.115, 0.191, red)
    }
    for (const y of [1.337, 1.51, 3.14, 3.528, 5.279]) {
      box(wing, 0, y, 0.036, w + 0.02, 0.058, 0.137, ledge)
    }
    for (const x of [-1.53, -0.765, 0, 0.765, 1.53]) {
      sash(wing, x, 0.227, 0.015, 0.42, 0.721, wnd(), false, true)
      sash(wing, x, 1.657, 0, 0.418, 1.284, wnd())
      sash(wing, x, 3.645, 0, 0.416, 1.178, wnd(), Math.abs(x) < 1.48)
      box(wing, x, 3.329, 0.032, 0.465, 0.209, 0.038, 0x6b3220)
      for (let j = -2; j <= 2; j++) box(wing, x + j * 0.097, 3.329, 0.061, 0.034, 0.209, 0.021, ledge)
      box(wing, x, 3.329, 0.069, 0.45, 0.025, 0.02, ledge)
    }
    for (const x of [-0.562, 0, 0.562])
      sash(wing, x, 5.584, 0, x === 0 ? 0.369 : 0.28, 0.687, glass, true)
    box(wing, 0, 5.48, 0.051, 1.867, 0.075, 0.162, ledge)
    // Narrow pilasters between the window groups, on the front of each wing.
    for (const x of [-1.13, 1.13]) box(wing, x, 3.425, 0.045, 0.175, 3.947, 0.118, clay)
  }
  // Recessed, two-storey porch, with a shallow bowed balustrade.
  for (const side of sides) {
    sash(o, side * 1.539, 1.347, 0.033, 0.762, 1.006, glass, true)
    box(o, side * 1.539, 1.948, 0.123, 0.035, 1.271, 0.042, iron)
    sash(o, side * 1.657, 3.471, 0.028, 0.44, 1.387, glass)
    sash(o, side * 0.225, 3.38, 0.015, 0.369, 1.453, glass)
  }
  box(o, 0, 2.029, 0.069, 0.69, 1.234, 0.069, wood)
  box(o, 0, 2.011, 0.115, 0.561, 1.05, 0.081, 0x794328)
  arch(o, 0, 2.544, 0.166, 0.299, 0.064, 0.089, ledge)
  // Paired glazed doors with sidelights, timber stiles and brass pulls.
  for(const side of sides){
    const X=.136*side
    box(o,X,2.227,.161,.218,.451,.016,glass)
    box(o,X,1.737,.164,.204,.324,.019,wood)
    for(const row of [2.094,2.25,2.389])box(o,X,row,.177,.234,.018,.023,wood)
    rod(o,[.047*side,1.802,.198],[.047*side,2.002,.198],.011,0xc59963)
    box(o,side*.318,2.006,.175,.042,1.142,.056,wood)
    for(const h of [1.864,2.15]) box(o,side*.508,h,.151,.086,.046,.117,iron)
    box(o,side*.508,2.007,.151,.073,.247,.094,lit)
    rod(o,[side*.92,1.737,1.38],[side*.92,.504,3.599],.015,iron)
    for(let i=0;i<=4;i++){
      const h=1.74-i*.306
      cyl(o,side*.92,h-.235,1.38+i*.553,.012,.012,.475,iron)
    }
  }
  box(o,0,2.568,.179,.673,.18,.053,wood)
  lettering(o,'OLD MAIN',0,2.572,.211,.631,.155,'#ffe4a1','',true)
  for (const [y, height, mat] of [
    [0.646, 1.286, clay],
    [1.3, 0.065, rock],
    [3.315, 0.152, wood],
    [5.282, 0.211, red],
  ]) {
    box(o, 0, y, 0.45, 4.379, height, 0.888, mat)
    for (const k of [-1, 1]) {
      const slab = box(o, k * 1.052, y, 0.967, 2.179, height, 0.485, mat)
      slab.rotation.y = k * 0.168
    }
  }
  for (let i = -22; i <= 22; i++) {
    const x = i * 0.096,
      z = 1.39 - Math.abs(x) * 0.17
    box(o, x, 3.611, z, 0.018, 0.482, 0.018, iron)
  }
  for (const side of sides) {
    for (const h of [3.424, 3.816, 3.865])
      box(o, side * 1.077, h, 1.224, 2.194, 0.032, 0.041, iron).rotation.y = side * 0.168
    for (const x of [0.842, 2.02]) {
      for (const y of [2.293, 4.33]) {
        const z = 1.406 - x * 0.17
        cyl(o, x * side, y, z, 0.038, 0.047, 1.913, wood)
        for (const t of [-0.846, 0.826]) cyl(o, x * side, y + t, z, 0.071, 0.077, 0.117, ledge)
      }
    }
    box(o, side * 1.054, 5.453, 0.779, 2.166, 0.11, 1.194, terracotta).rotation.set(
      0.103,
      side * 0.166,
      0,
    )
  }
  const tower = group(o, 0, 5.372, 0.52)
  box(tower, 0, 0.567, -0.783, 1.842, 1.133, 1.633, clay)
  for (const x of [-0.469, 0, 0.469]) sash(tower, x, 0.133, 0.032, 0.262, 0.654, glass, true)
  box(tower, 0, 1.158, -0.731, 2.043, 0.147, 1.85, red)
  cyl(tower, 0, 1.607, -0.736, 0.043, 1.451, 0.861, 0x447b71, 4).rotation.y = Math.PI / 4
  for (const side of sides)
    for (const z of [-1, 1])
      rod(tower, [0, 2.055, -0.736], [side * 1.026, 1.197, -0.736 + z * 1.026], 0.026, 0x467068)
  cyl(tower, 0, 2.164, -0.736, 0.015, 0.036, 0.36, copper)
  // The stair width flares at the foot, under the paired stone finials.
  const steps = 14
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps,
      z = 1.35 + t * run,
      h = rise * (1 - i / steps),
      half = 1.07 + 0.429 * t * t * t
    box(o, 0, h / 2, z, half * 2, h, run / steps + 0.001, rock)
    box(o, 0, h - 0.021, z, half * 2, 0.046, run / steps + 0.023, 0xcebdac)
    for (const side of sides) {
      const x = side * half
      const wall = h + 0.479 + 0.118 * Math.cos(t * 2 * Math.PI)
      box(o, x, wall / 2, z, 0.214, wall, run / steps + 0.03, sandstone)
      box(o, x, wall, z, 0.268, 0.098, run / steps + 0.091, 0xc7866a).rotation.x = Math.atan(rise / run)
    }
  }
  for (const side of sides) {
    const x = side * 1.56
    box(o, x, 0.401, 3.634, 0.32, 0.802, 0.334, sandstone)
    box(o, x, 0.784, 3.634, 0.362, 0.08, 0.379, 0xce8b6b)
    ball(o, x, 0.945, 3.634, 0.146, 0.149, 0.146, sandstone)
  }
  finish(o)
}
export function court(root, m) {
  const { x, z, r } = fountain
  const o = group(root, x, 0, z)
  o.name = 'Old Main fountain court'
  const disk = (radius, h, y, col) => cyl(o, 0, y, 0, radius, radius, h, col, 72)
  disk(r + 1.03, 0.018, 0.009, m.pavers)
  for (const rad of [r + 0.92, r + 0.993]) {
    const ring = mesh(o, new T.RingGeometry(rad - 0.035, rad, 96), trim, 0, 0.023, 0)
    ring.rotation.x = -Math.PI / 2
  }
  disk(r, 0.194, 0.112, m.clay)
  disk(r - 0.12, 0.041, 0.196, 0x508a88)
  const rim = mesh(o, new T.TorusGeometry(r - 0.075, 0.09, 8, 80), 0xdfd5bc, 0, 0.222, 0)
  rim.rotation.x = Math.PI / 2
  const brass = 0x967744,
    patina = 0x41605b
  cyl(o, 0, 0.456, 0, 0.266, 0.339, 0.5, patina, 8)
  cyl(o, 0, 0.714, 0, 0.779, 0.287, 0.178, brass, 8)
  cyl(o, 0, 0.81, 0, 0.756, 0.779, 0.067, 0x6e654c, 8)
  disk(0.682, 0.033, 0.844, 0x689599)
  for (let j = 0; j < 8; j++) {
    const spout = group(o)
    spout.rotation.y = (j * Math.PI) / 4
    box(spout, 0, 0.811, 0.756, 0.134, 0.066, 0.227, brass)
    box(spout, 0.171, 0.839, 0.657, 0.152, 0.102, 0.093, brass)
  }
  cyl(o, 0, 1.002, 0, 0.113, 0.207, 0.427, patina, 16)
  for (const [h, radius] of [
    [1.205, 0.351],
    [1.477, 0.232],
  ]) {
    cyl(o, 0, h, 0, radius, 0.113, 0.112, brass, 32)
    disk(radius + 0.019, 0.036, h + 0.064, 0xb19560)
    disk(0.102, 0.214, h + 0.177, patina)
  }
  disk(0.061, 0.128, 1.643, brass)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + Math.PI / 4
      const p = group(o)
      p.rotation.y = a
      box(p, k * 0.6, 0.019, 3.162, 0.085, 0.009, 2.05, trim)
      if (k === 1) box(p, 0, 0.011, 3.162, 1.184, 0.012, 2.1, m.pavers)
    }
  }
  finish(o)
  const pool = mesh(
    o,
    new T.CircleGeometry(r - 0.127, 80),
    new T.MeshStandardMaterial({
      color: 0x3788ad,
      roughness: 0.21,
      metalness: 0.07,
    }),
    0,
    0.219,
    0,
  )
  pool.rotation.x = -Math.PI / 2
  const rand = rng(364)
  const count = 1160,
    coords = new Float32Array(count * 3),
    spray = new T.BufferGeometry()
  spray.setAttribute('position', new T.BufferAttribute(coords, 3))
  const streams = Array.from({ length: count }, (_, i) => ({
    a: i < 628 ? (i * Math.PI) / 4 + (rand() - 0.5) * 0.089 : rand() * Math.PI * 2,
    h: i < 628 ? 0.834 : i < 875 ? 1.271 : i < 1090 ? 1.55 : 1.69,
    landing: i < 628 ? 0.221 : i < 875 ? 0.866 : i < 1090 ? 1.271 : 1.546,
    start: i < 628 ? 0.862 : i < 875 ? 0.365 : i < 1090 ? 0.244 : 0,
    rad: i < 628 ? 0.296 + rand() * 0.159 : i < 1090 ? 0.09 + rand() * 0.085 : 0.16 + rand() * 0.166,
    t: rand(),
  }))
  const drops = new T.Points(
    spray,
    new T.PointsMaterial({
      color: 0xdbffff,
      transparent: true,
      opacity: 0.62,
      size: 0.029,
      depthWrite: false,
    }),
  )
  drops.frustumCulled = false
  o.add(drops)
  const wave = []
  for (let i = 0; i < 6; i++) {
    const ring = new T.Mesh(
      new T.RingGeometry(0.991, 1, 80),
      new T.MeshBasicMaterial({ transparent: true, color: 0xcaffff, depthWrite: false }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = 0.224
    o.add(ring)
    wave.push(ring)
  }
  return (time) => {
    for (let i = 0; i < count; i++) {
      const s = streams[i],
        v = (s.t + time / Math.sqrt(s.h * 0.75)) % 1,
        d = s.start + s.rad * v
      coords[i * 3] = Math.cos(s.a) * d
      coords[i * 3 + 1] = s.h + (s.landing - s.h) * v * v + (i < 1090 ? 0.19 : 0.732) * v * (1 - v)
      coords[i * 3 + 2] = Math.sin(s.a) * d
    }
    spray.attributes.position.needsUpdate = true
    wave.forEach((w, i) => {
      const t = (i / 6 + time * 0.51) % 1
      w.scale.setScalar(1.077 + t * 0.354)
      w.material.opacity = (1 - t) * 0.47
    })
  }
}
