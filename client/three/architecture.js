import * as T from 'three'
import { group, box, cyl, rod, mesh, metal, maroon, gold, white } from './geometry.js'
import { rng } from '../core/config.js'
import { finish, lettering } from './materials.js'
import { oldMain } from './old-main.js'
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
  box(o, 0, 7.767, -d / 2, w + 1.754, 0.144, d + 1.754, cream)
  box(o, 0, 7.938, -d / 2, w + 1.877, 0.175, d + 1.877, stone)
  box(o, 0, 8.049, -d / 2, w + 1.896, 0.059, d + 1.896, 0x938975)
  box(o, 0, 8.25, -d / 2, w * 0.62, 0.49, d * 0.64, m.concrete)
  faces(o, w, d, (f, width, i) => {
    const bays = width > 9 ? 7 : 4,
      dx = width / bays
    for (let j = 0; j < bays; j++) {
      const x = (j + 0.5) * dx - width / 2
      box(f, x, 5.421, 0.005, dx - 0.055, 4.112, 0.124, rand() < 0.16 ? m.lit : m.glass)
      box(f, x, 5.406, 0.253, dx - 0.196, 4.16, 0.162, m.screen)
      for (const h of [3.353, 7.47]) box(f, x, h, 0.236, dx - 0.17, 0.084, 0.292, stone)
      box(f, x, 7.592, 0.041, dx - 0.08, 0.182, 0.096, m.lit)
      box(f, x, 1.756, -0.193, dx - 0.044, 3.02, 0.06, j % 5 === 3 ? m.lit : m.glass)
      for (const k of [-1, 0, 1]) box(f, x + (k * dx) / 3, 1.763, -0.141, 0.028, 3.021, 0.053, dark)
    }
    for (let j = 0; j <= bays; j++) {
      const x = j * dx - width / 2
      box(f, x, 3.866, 0.012, 0.229, 7.71, 0.496, stone)
      box(f, x, 0.323, 0.015, 0.266, 0.646, 0.523, 0x695e53)
    }
    for (let i = 0; i < Math.ceil((width + 1.8) / 0.322); i++) {
      const x = i * 0.322 - width / 2 - 0.76
      box(f, x, 7.641, 0.538, 0.052, 0.169, 0.707, stone)
      box(f, x, 7.931, 0.944, 0.195, 0.109, 0.011, 0x73645c)
    }
    box(f, 0, 7.602, 0.824, width + 1.7, 0.079, 0.142, cream)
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
function stadium(o, s, m) {
  const bowl = group(o, 0, 0, -4.615)
  bowl.scale.z = 0.545
  for (let i = 0; i < 21; i++) {
    const r = 5.544 + 0.14 * i,
      h = 0.459 + i * 0.216
    const ring = mesh(
      bowl,
      new T.RingGeometry(r, r + 0.151, 88, 1, 0.136, Math.PI * 2 - 0.272),
      i % 7 === 0 ? cream : i % 3 ? 0x88213a : 0xb7464e,
      0,
      h,
      0,
    )
    ring.rotation.x = -Math.PI / 2
    const riser = new T.CylinderGeometry(
      r,
      r,
      0.218,
      88,
      1,
      true,
      Math.PI * 0.5 + 0.136,
      Math.PI * 2 - 0.272,
    )
    mesh(bowl, riser, i % 7 ? 0xa69d92 : cream, 0, h - 0.109, 0)
  }
  for (let i = 0; i < 40; i++) {
    const a = group(bowl)
    a.rotation.y = (i * Math.PI) / 20
    if (Math.abs(Math.cos(a.rotation.y)) < 0.16 && Math.sin(a.rotation.y) > 0) continue
    box(a, 0, 2.197, 7.727, 0.194, 4.41, 0.434, m.concrete)
    box(a, 0, 2.563, 6.986, 0.164, 5.348, 0.131, cream).rotation.x = 0.572
    box(a, 0, 4.856, 8.4, 1.314, 0.515, 0.101, 0xc29c86)
    box(a, 0, 4.733, 8.408, 1.312, 0.124, 0.126, maroon)
    rod(a, [0, 0.381, 5.493], [0, 4.71, 8.379], 0.066, cream)
    for (const y of [1.207, 2.7, 4.29]) box(a, 0, y, 7.873, 1.306, 0.173, 1.269, cream)
  }
  box(o, 0, 0.033, -4.615, 10.388, 0.066, 4.595, 0x447444)
  for (let i = -5; i <= 5; i++) box(o, i * 0.815, 0.077, -4.615, 0.03, 0.017, 4.177, chalk)
  for (const k of sides) {
    box(o, 0, 0.081, -4.615 + k * 2.078, 9.684, 0.014, 0.047, chalk)
    box(o, k * 4.513, 0.081, -4.615, 0.826, 0.017, 4.107, maroon)
    cyl(o, k * 4.701, 0.541, -4.615, 0.035, 0.036, 1.05, gold)
    box(o, k * 4.701, 1.038, -4.615, 0.047, 0.056, 0.811, gold)
    for (const b of sides) {
      cyl(o, k * 4.701, 1.891, -4.615 + b * 0.39, 0.024, 0.025, 1.71, gold)
      const x = k * 6.32,
        z = -4.615 + b * 3.074
      cyl(o, x, 3.976, z, 0.062, 0.124, 7.968, steel)
      const lights = group(o, x, 7.925, z)
      lights.rotation.y = k * b * 0.8
      box(lights, 0, 0, 0, 2.427, 0.829, 0.093, steel)
      for (let j = -4; j <= 4; j++)
        for (let h = -1; h <= 1; h++) box(lights, j * 0.261, h * 0.254, 0, 0.221, 0.196, 0.155, white)
    }
  }
  box(o, 0, 5.228, -8.338, 9.67, 1.126, 1.34, m.glass)
  box(o, 0, 5.823, -8.338, 10.194, 0.196, 1.901, cream)
  box(o, -7.988, 5.929, -4.615, 0.316, 2.925, 3.156, dark)
  const score = group(o, -7.803, 5.924, -4.615)
  score.rotation.y = Math.PI / 2
  lettering(score, 'HOME   42   •   7', 0, 0, 0, 2.923, 1.122, '#ffce54', '#321521')
  box(o, 0, 1.132, -0.58, 3.351, 2.26, 0.983, m.brick)
  doors(o, m, 0, 0.042)
  box(o, 0, 2.28, 0.078, 6.155, 0.546, 0.526, maroon)
  lettering(o, 'MOUNTAIN AMERICA STADIUM', 0, 2.282, 0.36, 5.96, 0.505)
}
function gammage(root, m) {
  const o = group(root)
  o.rotation.y = (3 * Math.PI) / 4
  o.name = 'ASU Gammage'
  const coral = 0xc68060
  cyl(o, 0, 3.482, 0, 5.544, 5.544, 6.968, coral, 96)
  cyl(o, 0, 2.006, 0, 6.085, 6.085, 3.991, 0x614637, 96)
  for (const [h, r, d, c] of [
    [0.197, 6.279, 0.39, coral],
    [2.323, 6.673, 0.163, cream],
    [3.955, 6.529, 0.336, coral],
    [4.182, 6.597, 0.14, cream],
    [5.914, 5.773, 0.184, cream],
    [6.85, 5.697, 0.151, cream],
    [7.159, 5.245, 0.409, coral],
    [7.444, 4.959, 0.16, cream],
    [7.628, 4.14, 0.225, coral],
  ]) {
    cyl(o, 0, h, 0, r, r, d, c, 96)
  }
  for (let i = 0; i < 48; i++) {
    const a = group(o)
    a.rotation.y = (i * Math.PI) / 24
    box(a, 0, 1.295, 6.117, 0.701, 1.752, 0.058, m.glass)
    box(a, 0, 3.113, 6.117, 0.706, 1.466, 0.06, i % 4 ? m.glass : m.lit)
    box(a, 0, 5.043, 5.563, 0.501, 1.477, 0.072, m.glass)
    box(a, 0, 6.359, 5.562, 0.451, 0.674, 0.063, 0x6a4933)
    box(a, 0.361, 5.486, 5.669, 0.157, 2.884, 0.267, coral)
    if (i % 2 === 1) {
      box(a, 0, 2.112, 6.436, 0.222, 4.206, 0.325, coral)
      box(a, 0, 4.489, 6.436, 0.16, 0.581, 0.266, cream)
      cyl(a, 0, 4.772, 6.436, 0.179, 0.179, 0.203, cream, 20).rotation.x = Math.PI / 2
      for (const h of [2.182, 3.614, 3.851]) box(a, 0, h, 6.436, 0.339, 0.123, 0.421, cream)
    }
  }
  for (const k of sides) {
    const point = (t) => [
      k * (2.7 + 8.223 * Math.sin(t * 1.526)),
      2.501 - 2.39 * t,
      5.711 - 2.551 * t * t,
    ]
    for (let i = 0; i < 25; i++) {
      const a = point(i / 25),
        b = point((i + 1) / 25)
      const x = (a[0] + b[0]) / 2,
        z = (a[2] + b[2]) / 2,
        y = (a[1] + b[1]) / 2
      const q = group(o, x, y, z)
      q.rotation.y = -Math.atan2(b[2] - a[2], (b[0] - a[0]) * k)
      const len = Math.hypot(a[0] - b[0], a[2] - b[2]) + 0.042
      const deck = group(q)
      deck.rotation.z = k * Math.atan2(b[1] - a[1], len - 0.042)
      box(deck, 0, 0, 0, len, 0.137, 1.043, coral)
      for (const j of sides) box(deck, 0, 0.189, j * 0.475, len, 0.376, 0.105, cream)
      if (i % 4 === 0) box(q, 0, -y / 2, 0, 0.186, y, 0.422, coral)
    }
  }
  doors(o, m, 0, 6.189)
  lettering(o, 'ASU GAMMAGE', 0, 4.023, 6.689, 3.221, 0.31, '#fff3e2', '#9e5337')
  finish(o)
}

// Anchor each custom model in the local frame of its measured OSM envelope.
export function architecture(root, geo, elevation, m) {
  const definitions = [
    [30406665, 'Old Main', 13, 7, Math.PI],
    [28822655, 'Hayden Library', 13, 7, 0],
    [28822637, 'Memorial Union', 12, 7, -Math.PI / 2],
    [15635252, 'Mountain America Stadium', 18, 10, Math.PI / 2],
    [30407398, 'ASU Gammage', 13, 13, 0],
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
    if (id === 30407398) {
      model.scale.set((R - L) / 12.9, 2.1, (S - N) / 12.9)
      gammage(model, m)
    } else if (id === 30406665) {
      model.position.set(x, elevation(x, N) - 0.08, N)
      model.scale.set((R - L) / 13, 1.49, 1.42)
      oldMain(group(model), { ...s, y: 2.11, h: ((S - N) * 0.7) / 1.42 + 2.26 }, m)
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
    } else {
      model.scale.set((S - N) / 16.9, 4.15, (R - L) / 9.2)
      const o = group(model, 0, 0, 4.615)
      stadium(o, s, m)
      finish(o)
    }
  }
}
