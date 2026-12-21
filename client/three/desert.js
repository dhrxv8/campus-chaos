import * as T from 'three'
import { mesh, box, rod, cyl, group, bake } from './geometry.js'
import { clamp, rng } from '../core/config.js'

// Use the same continuous surface for footsteps, rocks and the rendered butte.
export function mountain(x, z) {
  const dx = x - 47,
    dz = z - 15.8
  if (Math.abs(dx) > 11 || Math.abs(dz) > 4.2) return 0
  const q = dx / (dx < 0 ? 10.65 : 10.95)
  const t = dz / (dz < 0 ? 3.47 : 4.13)
  const r = Math.hypot(q, t)
  if (r >= 1) return 0
  const bench = 5.88 - dz * 1.47
  const wash =
    0.61 * Math.cos(dx * 1.65 + dz) +
    0.31 * Math.sin(dx * 3.1 + dz * 1.76) +
    0.14 * Math.cos(dx * 7.4 + dz * 5.7) +
    0.09 * Math.sin(x * 17 + z * 8)
  const ridge =
    5.52 * (1 - Math.pow(r, 1.11)) +
    wash * Math.min(0.81, 3.33 * (1 - r)) +
    Math.sin(dx * 0.83) * 0.36 * (1 - r)
  const inset =
    clamp(2.28 - Math.abs(dx), 0, 1) * clamp((dz - 0.48) * 2, 0, 1) * clamp((4.05 - dz) * 2, 0, 1)
  return Math.max(0, ridge * (1 - inset) + bench * inset)
}

export function butte(parent) {
  const o = group(parent)
  // A raised concrete letter on the grade, with a cut-out counter and square feet.
  const path = new T.Shape()
  path.moveTo(-1.07, 0)
  for (const [x, y] of [
    [-0.29, 2.44],
    [0.29, 2.44],
    [1.07, 0],
    [0.527, 0],
    [0.357, 0.552],
    [-0.357, 0.552],
    [-0.527, 0],
  ])
    path.lineTo(x, y)
  path.closePath()
  const hole = new T.Path()
  hole.moveTo(-0.248, 0.972)
  hole.lineTo(0.248, 0.972)
  hole.lineTo(0, 1.84)
  hole.closePath()
  path.holes.push(hole)
  const letter = new T.ExtrudeGeometry(path, {
    depth: 0.121,
    bevelSegments: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  })
  mesh(o, letter, 0xffbf09, 47, 5.88 - 1.47 * 3.018, 18.818).rotation.x = -Math.atan(1 / 1.47)
  const random = rng(1672)
  const stone = new T.DodecahedronGeometry(1, 0)
  for (let i = 0; i < 1380; i++) {
    const x = 36 + random() * 22,
      z = 12.24 + random() * 7.74,
      y = mountain(x, z)
    if (y < 0.105 || (z > 16.94 && z < 19.1 && Math.abs(x - 47) < 0.6 + (z - 17.04) * 0.41)) continue
    const size = 0.046 + random() ** 2 * 0.325
    const color = [0x734531, 0x8b573d, 0x855c4c, 0x573d35, 0x7f5040, 0x704137][i % 6]
    mesh(o, stone, color, x, y - 0.022, z, size * (1 + random()), size * 0.68, size * 0.75).rotation.set(
      -0.4 + random() * 0.8,
      random(),
      random() * 0.4,
    )
    if (i % 13 === 0) {
      mesh(
        o,
        stone,
        i % 3 ? 0x676035 : 0x74673d,
        x,
        y + 0.088,
        z,
        size + 0.082,
        size * 0.74 + 0.089,
        size * 0.69 + 0.09,
      )
      if (i % 26 === 0) {
        cyl(o, x, y + 0.27, z, 0.037, 0.055, 0.68, 0x505936, 6)
        rod(o, [x, y + 0.23, z], [x + 0.124, y + 0.29, z], 0.039, 0x485631)
        cyl(o, x + 0.124, y + 0.395, z, 0.031, 0.041, 0.241, 0x505936, 6)
      }
    }
  }
  bake(o)
}

// Layered Sonoran foothills. Reuse continuous angular functions for every
// row so that the dry channels run down the slope and the seam closes.
export function horizon(parent) {
  const N = 768,
    rows = 9
  const color = new T.Color()
  for (let layer = 0; layer < 2; layer++) {
    const g = new T.BufferGeometry(),
      v = [],
      col = [],
      ix = []
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      for (let i = 0; i <= N; i++) {
        const a = ((i % N) / N) * Math.PI * 2,
          b = a + 0.378 * layer
        const crest =
          7.6 +
          layer * 6.9 +
          3.25 * Math.sin(8 * b) +
          1.67 * Math.sin(b * 21) +
          1.09 * Math.cos(b * 42) +
          0.647 * Math.sin(b * 65) +
          0.39 * Math.sin(b * 116) +
          0.182 * Math.sin(b * 251)
        const ravine =
          Math.sin(b * 39 + 1.4 * t) +
          0.69 * Math.cos(87 * b - 1.2 * t) +
          0.52 * Math.sin(142 * b + 2 * t) +
          0.29 * Math.sin(239 * b - 0.65 * t)
        const radius = 89 + layer * 18 + t * 20 + ravine * 1.22 + 4.6 * Math.sin(b * 17)
        const h =
          -2.35 +
          Math.pow(t, 1.31) * (crest + 2.35) +
          Math.sin(t * Math.PI) * (ravine * 1.1 + Math.cos(t * 15 + b * 40) * 0.383)
        v.push(52 + Math.cos(a) * radius, h, 46 + Math.sin(a) * radius)
        color
          .set(layer ? 0x64546a : 0x804f42)
          .multiplyScalar(
            0.73 +
              0.11 * ravine +
              0.053 * Math.sin(b * 67 + t * 42) +
              0.036 * Math.sin(i * 51.2 + j * 4.07),
          )
        col.push(color.r, color.g, color.b)
        if (j < rows && i < N) {
          const a0 = j * (N + 1) + i,
            b0 = a0 + N + 1
          ix.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1)
        }
      }
    }
    g.setIndex(ix)
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    const range = mesh(
      parent,
      g,
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 }),
      0,
      0,
      0,
    )
    range.name = 'Desert ridge ' + layer
    range.castShadow = false
  }
  // A band of low, irregular vegetation and offices on the distant shore.
  const bank = group(parent),
    random = rng(47),
    crown = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 155; i++) {
    const x = -8 + random() * 132,
      z = -25.62 - random() * 4.91
    if (Math.abs(x - 17) < 3) continue
    const s = 0.34 + random() ** 2 * 1.24
    cyl(bank, x, s * 0.45, z, 0.036, 0.093, s, 0x504530, 6)
    for (let j = 0; j < 4; j++)
      mesh(
        bank,
        crown,
        [0x505332, 0x565b37, 0x354939, 0x625f31][i % 4],
        x + (random() - 0.5) * s,
        s * (0.912 + random() * 0.4),
        z + (random() - 0.5) * s,
        s * 0.85,
        s * 0.54,
        s * 0.81,
      )
  }
  for (let i = 0; i < 16; i++) {
    const x = -5 + i * 8.25,
      z = -33.7 - random() * 3,
      width = 4 + random() * 4,
      h = 0.72 + random() * 2.04
    box(bank, x, h / 2, z, width, h, 4, i % 2 ? 0xad8264 : 0xb9a38c)
    box(bank, x, h * 0.75, z + 2, width - 0.131, h * 0.27, 0.032, 0x474e56)
    box(bank, x, h, z, width + 0.105, 0.15, 4.3, 0xccc1a6)
  }
  bake(bank)
}
