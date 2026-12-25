import * as T from 'three'
import { group, box, cyl, rod, mesh, maroon, gold } from './geometry.js'
import { rng } from '../core/config.js'
import { finish, lettering } from './materials.js'
import { oldMain } from './old-main.js'
import { landmarks } from './landmarks.js'
const bronze = 0x623f2c,
  cream = 0xeadfc8,
  chalk = 0xf3ebdb,
  steel = 0x495258,
  dark = 0x28272b
const sides = [-1, 1]
// Walk the visible treads without modifying authoritative plan coordinates.
export function approach(x, z, height) {
  const base = height(x, z)
  if (z > 1027.95 && z < 1033.1 && Math.abs(x - 805) < 2.28) {
    const up = T.MathUtils.clamp((z - 1027.98) / 3.196, 0, 1)
    return Math.max(base, height(805, 1033.1) - 0.08 + 1.28 * 1.49 * up)
  }
  if (z > 1180 && z < 1184 && Math.abs(x - 768.535) < 18.18) {
    const up = T.MathUtils.clamp((1183.89 - z) / 1.61, 0, 1)
    return Math.max(base, height(768.535, 1180.17) - 0.12 + (up * 0.42 * 9.38) / 8.25)
  }
  return base
}
function faces(o, w, d, fn) {
  for (let i = 0; i < 4; i++) {
    const side = group(o, 0, 0, -d / 2)
    side.rotation.y = (i * Math.PI) / 2
    fn(group(side, 0, 0, (i % 2 ? w : d) / 2), i % 2 ? d : w, i)
  }
}
function doors(o, m, x = 0, z = 0.04, col = dark) {
  for (const k of sides) {
    box(o, x + k * 0.433, 0.901, z, 0.853, 1.8, 0.09, col)
    box(o, x + k * 0.433, 0.932, z + 0.056, 0.765, 1.626, 0.043, m.glass)
    box(o, x + k * 0.108, 0.89, z + 0.137, 0.035, 0.511, 0.055, cream)
    for (const y of [0.64, 1.13]) box(o, x + k * 0.108, y, z + 0.11, 0.03, 0.03, 0.105, steel)
    box(o, x + k * 0.434, 0.089, z + 0.082, 0.769, 0.105, 0.019, steel)
  }
  box(o, x, 1.873, z, 1.781, 0.15, 0.115, col)
}
function plinth(o, name, x, z) {
  const p = group(o, x, 0, z)
  box(p, 0, 0.519, 0, 1.724, 1.038, 0.162, 0x373538)
  box(p, 0, 1.038, 0, 1.728, 0.039, 0.171, gold)
  box(p, 0, 0.771, 0.082, 1.724, 0.433, 0.016, maroon)
  lettering(p, name, 0, 0.773, 0.099, 1.63, 0.296)
  lettering(p, 'TEMPE CAMPUS', 0, 0.339, 0.091, 1.414, 0.167, '#efd9b5')
}
function hayden(o, s, m) {
  const w = s.w,
    d = s.h - 0.7,
    rand = rng(391)
  const stone = 0xd4c5af
  box(o, 0, 1.694, -d / 2, w - 0.583, 3.321, d - 0.522, m.glass)
  box(o, 0, 5.434, -d / 2, w - 0.267, 4.511, d - 0.243, m.concrete)
  box(o, 0, 3.285, -d / 2, w + 0.288, 0.156, d + 0.294, stone)
  // Roof slab: a broad flat eave carried on closely spaced ribs, about three metres past the walls.
  const outX = 0.71, outZ = 1.3
  box(o, 0, 7.767, -d / 2, w + outX * 2, 0.12, d + outZ * 2, 0xe9dcc0)
  box(o, 0, 7.938, -d / 2, w + outX * 2 + 0.06, 0.3, d + outZ * 2 + 0.12, 0xe6d8bb)
  box(o, 0, 8.105, -d / 2, w + outX * 2 + 0.08, 0.05, d + outZ * 2 + 0.16, 0xf4ecda)
  box(o, 0, 8.25, -d / 2, w * 0.62, 0.49, d * 0.64, m.concrete)
  // Photos: precast piers run from pavement to eave every seven metres. Between them hangs one
  // pierced concrete screen per bay with a dark slot on either side, over a recessed glass storey.
  faces(o, w, d, (f, width, i) => {
    const long = i % 2 === 1, bays = long ? 14 : 8, dx = width / bays, deep = long ? 0.55 : 1, out = long ? outX : outZ
    const px = long ? 0.42 : 0.22
    box(f, 0, 5.42, 0.01, width - 0.1, 4.3, 0.06, dark)
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * dx - width / 2
      box(f, x, 5.4, 0.16 * deep, dx * 0.74, 4.26, 0.2 * deep, m.screen)
      for (const h of [3.29, 4.7, 6.1, 7.52]) box(f, x, h, 0.2 * deep, dx * 0.75, 0.06, 0.2 * deep, stone)
      box(f, x, 1.756, -0.193, dx - 0.044, 3.02, 0.06, j % 5 === 3 ? m.lit : m.glass)
      for (const k of [-1, 0, 1]) box(f, x + (k * dx) / 3, 1.763, -0.141, 0.028, 3.021, 0.053, dark)
    }
    for (let j = 0; j <= bays; j++) {
      const x = j * dx - width / 2
      box(f, x, 3.86, 0.24 * deep, px, 7.72, 0.72 * deep, 0xdccbaa)
    }
    // Ribs under the eave, three to a bay, tapering outwards.
    for (let j = 0; j <= bays * 3; j++) box(f, (j * dx) / 3 - width / 2, 7.62, out / 2, long ? 0.16 : 0.085, 0.2, out * 0.96, 0xe0d0ae)
    box(f, 0, 2.773, -0.073, width, 0.22, 0.153, steel)
    box(f, 0, 2.936, -0.072, width, 0.043, 0.149, dark)
  })
  const entry = group(o, 0, 0.418, 0)
  doors(entry, m)
  for (const k of [-2, -1, 0, 1, 2]) {
    box(entry, k * 1.072, 2.131, 0.78, 1.147, 0.092, 2.082, cream).rotation.z =
      k % 2 === 0 ? 0.278 : -0.278
  }
  box(entry, 0, 2.596, 0.315, 3.04, 0.389, 0.153, dark)
  lettering(entry, 'HAYDEN LIBRARY', 0, 2.603, 0.405, 2.38, 0.336)
  for (const k of sides) {
    // Narrow posts, brass kick plates and a second rail on the broad south stair.
    box(entry, k * 0.935, 0.95, 0.097, 0.066, 1.9, 0.104, steel)
    box(entry, k * 0.43, 0.102, 0.127, 0.775, 0.146, 0.015, bronze)
    for (const z of [0.31, 1.53]) cyl(entry, 2.09 * k, 1.028, z, 0.02, 0.027, 2.05, steel)
    for (const x of [2.31 * k, 4.538 * k]) {
      rod(o, [x, 0.802, 1.313], [x, 0.418, 2.532], 0.013, steel)
      for (let j = 0; j < 4; j++)
        cyl(o, x, 0.585 - j * 0.068, 1.57 + j * 0.234, 0.009, 0.009, 0.54, steel)
    }
  }
  box(o, 0, 0.192, 0.485, 13.61, 0.412, 2.158, m.concrete)
  for (let j = 0; j < 6; j++) {
    const h = 0.42 - j * 0.07
    box(o, 0, h * 0.5, 1.49 + j * 0.185, 13.69 + j * 0.096, h, 0.207, m.concrete)
    box(o, 0, h - 0.015, 1.581 + j * 0.185, 13.7 + j * 0.096, 0.032, 0.036, 0x786d61)
  }
  for (const k of sides) {
    box(o, 5.647 * k, 0.637, 0.743, 1.671, 0.71, 1.288, 0x544136)
    for (const x of [2.31 * k, 4.538 * k]) {
      rod(o, [x, 1.026, 1.313], [x, 0.642, 2.532], 0.021, steel)
      for (const z of [1.387, 2.487]) cyl(o, x, z < 2 ? 0.692 : 0.343, z, 0.017, 0.017, 0.629, steel)
    }
  }
  plinth(o, 'Hayden Library', -4.73, 2.838)
  const lamp = group(o, 3.16, 0, 4.665)
  cyl(lamp, 0, 0.098, 0, 1.585, 1.676, 0.192, m.rock, 60)
  cyl(lamp, 0, 0.281, 0, 1.415, 1.475, 0.208, cream, 60)
  const dome = new T.SphereGeometry(1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2)
  mesh(lamp, dome, 0xc4d7d4, 0, 0.376, 0, 1.368, 0.921, 1.368)
  for (let i = 0; i < 28; i++) {
    const a = group(lamp)
    a.rotation.y = (i * Math.PI) / 14
    for (let j = 0; j < 7; j++) {
      const p = (t) => [Math.cos(t * 0.222) * 1.385, 0.369 + Math.sin(t * 0.222) * 0.935, 0]
      rod(a, p(j), p(j + 1), 0.024, chalk, 0.025, 5)
    }
  }
  cyl(lamp, 0, 1.299, 0, 0.173, 0.18, 0.061, cream)
  for (const y of [0.52, 0.86, 1.12]) {
    const r = 1.374 * Math.sqrt(1 - ((y - 0.376) / 0.918) ** 2)
    mesh(lamp, new T.TorusGeometry(r, 0.018, 5, 48), chalk, 0, y, 0).rotation.x = Math.PI / 2
  }
}
function cafeTable(o, x, z, umbrella) {
  const q = group(o, x, 0, z)
  cyl(q, 0, 0.236, 0, 0.033, 0.057, 0.47, steel)
  cyl(q, 0, 0.47, 0, 0.376, 0.38, 0.044, 0x604534, 24)
  for (let j = 0; j < 4; j++) {
    const a = group(q)
    a.rotation.y = (j * Math.PI) / 2 + 0.273
    box(a, 0, 0.274, 0.571, 0.316, 0.04, 0.293, 0x8f5534)
    for (const k of sides) {
      box(a, k * 0.132, 0.322, 0.702, 0.022, 0.633, 0.022, steel)
      box(a, k * 0.132, 0.137, 0.45, 0.022, 0.274, 0.022, steel)
    }
    for (const h of [0.458, 0.529, 0.601]) box(a, 0, h, 0.717, 0.331, 0.052, 0.024, 0x9b5d37)
  }
  if (umbrella) {
    cyl(q, 0, 1.203, 0, 0.018, 0.021, 1.674, steel)
    cyl(q, 0, 1.888, 0, 0.091, 1.072, 0.341, umbrella, 10)
    cyl(q, 0, 1.695, 0, 1.072, 1.072, 0.066, umbrella, 10)
    for (let i = 0; i < 10; i++)
      rod(
        q,
        [0, 2.058, 0],
        [1.076 * Math.sin(i * 0.6283), 1.718, 1.076 * Math.cos(i * 0.6283)],
        0.01,
        0xffcd98,
      )
  }
}
function union(o, s, m) {
  const w = s.w,
    d = s.h - 0.7
  box(o, 0, 2.437, -d / 2, w, 4.874, d, m.brick)
  box(o, 0, 5.388, -d * 0.61, w - 0.754, 1.061, d * 0.61, m.concrete)
  faces(o, w, d, (f, width, i) => {
    for (let level = 0; level < 2; level++) {
      const y = level * 2.32 + 1.214
      const n = Math.ceil(width / 0.72)
      for (let j = 0; j < n; j++) {
        const x = width * ((j + 0.5) / n - 0.5)
        if (!level && !i && Math.abs(x) < 1) continue
        box(
          f,
          x,
          y,
          0.041,
          width / n - 0.036,
          level ? 1.38 : 2.207,
          0.089,
          j % 9 === 2 ? m.lit : m.glass,
        )
        box(f, x, y + 0.486, 0.095, width / n, 0.039, 0.039, steel)
      }
      box(f, 0, y + 1.04, 0.147, width + 0.306, 0.229, 0.511, cream)
      for (let j = 0; j < width; j += 2.62)
        box(f, j - width / 2 + 0.19, y, 0.151, 0.311, 2.279, 0.341, m.brick)
    }
  })
  // Recessed vestibule, folded metal brow, shade fins and parapet.
  for (const side of sides) {
    for (let i = 0; i < 6; i++) {
      const x = side * (2.8 + i * 1.13)
      box(o, x, 3.59, 0.44, 0.044, 1.73, 0.67, bronze).rotation.y = side * 0.24
      box(o, x, 3.59, 0.79, 0.049, 1.737, 0.045, 0xbf8960)
    }
    for (const y of [2.18, 4.67, 4.87]) {
      box(o, side * 5.58, y, 0.42, 6.41, 0.096, 0.847, 0x8b6d56)
      box(o, side * 5.58, y + 0.06, 0.84, 6.41, 0.046, 0.044, 0xd6c3ad)
    }
    box(o, side * 1.84, 1.08, 0.159, 1.93, 2.16, 0.113, dark)
    doors(o, m, side * 1.84, 0.22)
  }
  box(o, 0, 5.024, 0, w + 0.47, 0.176, 0.564, cream)
  box(o, 0, 2.144, 0.58, 5.72, 0.092, 1.38, steel)
  box(o, 0, 2.138, 1.262, 5.72, 0.048, 0.042, 0xeec084)
  doors(o, m, 0, 0.079)
  box(o, 0, 2.516, 0.426, w, 0.572, 0.381, 0x613624)
  lettering(o, 'Memorial Union', 0, 2.517, 0.63, 4.853, 0.56, '#fff2d9')
  // Steel trusses and photovoltaic parasol.
  for (const x of [-5.41, -2.54, 2.54, 5.41])
    for (const z of [1.013, 5.19]) {
      cyl(o, x, 2.004, z, 0.065, 0.082, 4.008, steel)
      for (const k of sides) rod(o, [x, 3.177, z], [x + k * 0.666, 3.935, z], 0.032, steel)
      cyl(o, x, 0.219, z, 0.159, 0.167, 0.438, m.concrete)
    }
  for (const z of [1.013, 3.107, 5.19]) {
    for (const y of [3.69, 4.028]) box(o, 0, y, z, 12.461, 0.071, 0.09, steel)
    for (let i = 0; i < 32; i++)
      box(o, (i - 15.5) * 0.384, 3.863, z, 0.045, 0.516, 0.043, steel).rotation.z =
        i % 2 ? 0.846 : -0.846
  }
  for (let j = -10; j <= 10; j++) {
    box(o, j * 0.594, 4.077, 3.139, 0.074, 0.128, 5.736, 0x626a6a)
    for (let i = 0; i < 5; i++) {
      const z = 0.913 + i * 1.118
      if (i !== 2) box(o, j * 0.594, 4.157, z, 0.567, 0.043, 1.058, 0x374859)
      else
        for (let k = -2; k <= 2; k++) box(o, j * 0.594, 4.122, z + k * 0.212, 0.576, 0.061, 0.076, steel)
    }
  }
  for (const k of sides)
    for (const x of [2.071, 4.148]) {
      cafeTable(o, x * k, 2.354, 0)
      cafeTable(o, x * k, 4.342, 0)
      cafeTable(o, (x + 0.236) * k, 6.95, x < 3 ? 0xc95328 : maroon)
    }
  plinth(o, s.name, 5.361, 5.958)
}
// Anchor each custom model in the local frame of its measured OSM envelope.
export function architecture(root, geo, elevation, m) {
  const definitions = [
    [30406665, 'Old Main', 13, 7, Math.PI],
    [28822655, 'Hayden Library', 13, 7, 0],
  ]
  for (const [id, name, w, h, rotation] of definitions) {
    const row = geo.buildings.find((r) => r[0] === id)
    if (!row) continue
    const pts = row[1][0],
      xs = pts.map((a) => a[0]),
      zs = pts.map((a) => a[1])
    const L = Math.min(...xs),
      R = Math.max(...xs),
      N = Math.min(...zs),
      S = Math.max(...zs)
    const x = (L + R) / 2,
      z = (N + S) / 2
    const model = group(root, x, elevation(x, z) - 0.2, z)
    model.rotation.y = rotation
    model.name = name
    const s = { w, h, name }
    if (id === 30406665) {
      model.position.set(x, elevation(x, N) - 0.08, N)
      // The survey puts the eave 9.7 units up and the gable tips at 13.4.
      model.scale.set((R - L) / 13, 1.8, 1.42)
      // Even orange-red brick, brighter than the campus standard.
      const face = m.clay.clone()
      face.color.setRGB(1.75, 1.5, 1.35)
      face.normalScale?.multiplyScalar(0.5)
      oldMain(group(model), { ...s, y: 2.11, h: ((S - N) * 0.7) / 1.42 + 2.26 }, { ...m, clay: face })
    } else if (id === 28822655) {
      model.position.set(x, elevation(x, S) - 0.12, S)
      model.scale.set((R - L) / 13, row[2] / 8.25, 1.45)
      const o = group(model)
      hayden(o, { ...s, h: (S - N) / 1.45 + 0.7 }, m)
      finish(o)
    } else if (id === 28822637) {
      // Keep MU's stepped footprint. The shaded terrace faces the west access path.
      model.position.set(L - 0.15, elevation(L, z) - 0.04, z)
      const o = group(model)
      union(o, s, m)
      finish(o)
    }
  }
  landmarks(root, elevation, m)
}
