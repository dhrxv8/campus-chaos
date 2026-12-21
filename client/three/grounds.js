import * as T from 'three'
import { group, mesh, cyl, box, rod, bake, metal, maroon, white, gold } from './geometry.js'
import { railZ, lanesY, path } from '../core/world.js'
import { W, H, rng } from '../core/config.js'
import { oldMainHeight } from './old-main.js'
import { finish, lettering } from './materials.js'
import { mountain, butte, horizon } from './desert.js'
const steel = 0x4d4b48,
  cream = 0xded0ba
export function elevation(x, z) {
  if (x > 49 && x < 58 && z > 26 && z < 39) return oldMainHeight(x, z)
  if (Math.abs(x - 39) < 6.9 && z > 37.3 && z < 40.08) return Math.min(0.421, (40.08 - z) * 0.401)
  if (Math.hypot(x - 42.16, z - 42.215) < 1.382)
    return 0.37 + 0.92 * Math.sqrt(Math.max(0, 1 - ((x - 42.16) ** 2 + (z - 42.215) ** 2) / 1.382 ** 2))
  return mountain(x, z)
}
export const lights = [44.4, 49, 58.4, 67.4, 76.7, 85.7].flatMap((z) =>
  [48.36, 55.64].map((x) => [x, z]),
)
function surfaceType(x, z) {
  if (z > 84 && x >= 22 && x <= 32) return 1
  if (x >= 14 && x < 20) return 2
  if (mountain(x, z) > 0.02) return 4
  if (x > 46 && x < 60 && z >= 29 && z < 41) {
    if (Math.abs(x - 53.35) < 1.3 || (Math.abs(z - 36.75) < 1.02 && Math.abs(x - 53.35) < 5.777))
      return 3
    if (z > 39 && Math.abs(x - 52) < 2) return 3
    return 0
  }
  if (x > 48.75 && x < 55.25 && z >= 41 && z <= 86) {
    const d = Math.abs(x - 52)
    if (d > 2.49 && !lanesY.some((l) => Math.abs(z - l) < 0.96)) return 0
    if (z < 60 && ((d >= 2 && d <= 2.49) || z % 9.25 < 0.44)) return 3
    return 1
  }
  if (x >= 35 && x <= 47 && z > 52 && z < 60.8) return 1
  if (x > 36 && x < 41 && z > 37 && z < 45.5) return 1
  if (x > 30 && x < 47 && z > 41 && z < 43.5) return x > 40 && x < 44 ? 0 : 1
  return path(x, z) ? 1 : 0
}
export function grounds(root, m) {
  const mats = [m.grass, m.tile, m.asphalt, m.pavers, m.desert]
  const data = mats.map(() => ({ p: [], uv: [], col: [], idx: [] }))
  function quad(x, z, k) {
    const type = surfaceType(x + k / 2, z + k / 2)
    const { p, uv, col, idx } = data[type]
    const offset = p.length / 3,
      span = mats[type].userData.span
    for (const [dx, dz] of [
      [0, 0],
      [0, k],
      [k, k],
      [k, 0],
    ]) {
      const u = x + dx,
        v = z + dz,
        y = mountain(u, v)
      p.push(u, y, v)
      uv.push(u / span, v / span)
      const shade = Math.min(
        1,
        0.927 + 0.052 * Math.sin(u * 0.431 + v * 0.31) + 0.069 * Math.cos(v * 0.74 - u * 0.32),
      )
      col.push(shade, shade, shade)
    }
    idx.push(offset, offset + 1, offset + 2, offset, offset + 2, offset + 3)
  }
  for (let x = -3; x < W + 3; x++)
    for (let z = 8; z < H + 8; z++) {
      const n =
        x >= 35 && x < 60 && z >= 12 && z < 21 ? 5 : x >= 31 && x < 61 && z >= 12 && z < 87 ? 2 : 1
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) quad(x + i / n, z + j / n, 1 / n)
    }
  data.forEach(({ p, uv, col, idx }, i) => {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const mat = mats[i].clone()
    mat.vertexColors = true
    mesh(root, g, mat, 0, 0, 0).castShadow = false
  })
  const o = group(root)
  box(o, 53, -1.55, 51, 345, 1.862, 270, 0xb27a55)
  for (const s of [-1, 1])
    for (const a of [1.98, 2.46]) box(o, 52 + s * a, 0.007, 63.41, 0.071, 0.01, 45.14, 0xcaa581)
  for (let z = 9; z <= 95; z += 2) box(o, 17, 0.016, z, 0.066, 0.011, 0.917, gold)
  for (const x of [14, 20]) {
    box(o, x, 0.03, 52, 0.177, 0.084, 88, 0xd9cdc0)
    box(o, x + (x === 14 ? 0.852 : -0.852), 0.01, 52, 0.049, 0.014, 88, white)
  }
  for (const z of lanesY)
    for (let x = 0; x < 10; x++) box(o, 14.36 + x * 0.58, 0.019, z, 0.34, 0.012, 1.48, white)
  for (let i = 0; i < 197; i++) box(o, i * 0.563, 0.037, railZ, 0.147, 0.075, 1.28, 0x503a2e)
  for (const z of [railZ - 0.4, railZ + 0.4]) box(o, 53, 0.115, z, 111, 0.122, 0.078, metal)
  for (let j = 0; j <= 110; j += 8.5) {
    cyl(o, j, 2.075, railZ - 0.9, 0.041, 0.058, 4.15, steel)
    box(o, j, 4.086, railZ - 0.3, 0.058, 0.065, 1.55, steel)
    rod(o, [j, 3.64, railZ - 0.9], [j, 4.074, railZ - 0.09], 0.021, steel)
  }
  box(o, 53, 4, railZ + 0.074, 111, 0.02, 0.017, steel)
  butte(root)
  bake(o)
}
export function waterfront(root, m) {
  const o = group(root)
  const water = mesh(
    root,
    new T.PlaneGeometry(171, 50, 96, 30),
    new T.MeshStandardMaterial({ color: 0x3c8c9e, roughness: 0.24, metalness: 0.14 }),
    51,
    -0.155,
    -16.972,
  )
  water.name = 'Lake surface'
  water.rotation.x = -Math.PI / 2
  water.castShadow = false
  const p = water.geometry.attributes.position
  const rand = rng(5765)
  for (let i = 0; i < p.count; i++) p.setZ(i, (rand() - 0.5) * 0.084)
  water.geometry.computeVertexNormals()
  box(o, 52, -0.123, 8.032, 110, 0.29, 0.176, m.rock)
  box(o, 52, -0.21, -33.516, 160, 0.58, 18.97, m.rock)
  for (const x of [16.182, 19.064]) {
    const ramp = box(o, x, 0.42, 7.448, 2.781, 0.233, 1.764, m.concrete)
    ramp.rotation.x = 0.666
    box(o, x, 0.92, -8.902, 2.781, 0.249, 31.482, m.concrete)
    for (const side of [-1, 1]) {
      const xx = x + side * 1.303
      box(o, xx, 1.458, -8.902, 0.097, 0.069, 31.482, cream)
      for (let j = 0; j <= 116; j++) box(o, xx, 1.253, 6.72 - j * 0.269, 0.065, 0.415, 0.071, cream)
      for (let j = 0; j < 8; j++) {
        const z = 6.822 - j * 4.417
        box(o, xx, 0.181, z, 0.375, 1.36, 0.388, m.rock)
        cyl(o, xx, 2.019, z, 0.019, 0.037, 1.992, steel)
        cyl(o, xx, 3.035, z, 0.084, 0.056, 0.231, white)
        if (j === 7) continue
        for (let k = 0; k < 18; k++) {
          const t = (k + 0.5) / 18
          const h = 0.904 - 0.801 * Math.sin(t * Math.PI)
          box(o, xx, 0.883 - h / 2, z - t * 4.417, 0.25, h, 0.253, m.concrete)
          const point = (v) => [xx, 0.786 - 0.93 * (1 - Math.sin(v * Math.PI)), z - v * 4.417]
          rod(o, point(k / 18), point((k + 1) / 18), 0.107, cream, 0.109, 6)
        }
      }
    }
  }
  horizon(root)
  for (let i = 0; i < 88; i++) {
    const a = i * 2.4,
      r = 73 + rand() * 13,
      x = 53 + Math.sin(a) * r,
      z = 44 + Math.cos(a) * r
    if ((z < -4 && z > -28) || (z > 91 && x < 44) || (z < 0 && x > 22) || (z > 103 && x < 83)) continue
    const w = 4 + rand() * 5,
      h = 3.4 + rand() * (x < 38 ? 13 : 7)
    box(o, x, h / 2 - 1, z, w, h, w, i % 2 ? 0xbda89b : 0x998b80)
    box(o, x, h - 0.281, z, w * 0.58, 1.424, w * 0.546, 0xae9e91)
    for (let j = 0.5; j < h - 1.46; j += 1.126) box(o, x, j, z, w + 0.054, 0.836, w + 0.054, 0x517381)
    for (let u = 0; u < w; u += 0.73) {
      box(o, x - w / 2 + u, h / 2 - 1, z, 0.064, h, w + 0.08, steel)
      box(o, x, h / 2 - 1, z - w / 2 + u, w + 0.08, h, 0.064, steel)
    }
  }
  finish(o)
  return (t) => {
    for (let i = 0; i < p.count; i++)
      p.setZ(i, 0.038 * Math.sin(i * 4.93 + t * 1.74) + 0.021 * Math.cos(i * 0.472 - t))
    p.needsUpdate = true
    water.geometry.computeVertexNormals()
  }
}
export function walkway(root, m) {
  const o = group(root)
  for (const [x, z] of lights) {
    cyl(o, x, 1.523, z, 0.032, 0.069, 3.041, steel)
    cyl(o, x, 0.183, z, 0.111, 0.155, 0.366, steel)
    cyl(o, x, 3.053, z, 0.173, 0.064, 0.146, steel)
    cyl(o, x, 3.229, z, 0.206, 0.154, 0.262, 0xfff0c8)
    cyl(o, x, 3.47, z, 0.075, 0.261, 0.227, steel)
    cyl(o, x, 3.596, z, 0.043, 0.053, 0.113, steel)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.257
      cyl(o, x + 0.177 * Math.cos(a), 3.219, z + 0.177 * Math.sin(a), 0.011, 0.012, 0.298, steel)
    }
    if (z < 50 || z > 82) continue
    const seat = group(o, x + (x < 52 ? 0.58 : -0.58), 0, z + 0.982)
    if (x > 52) seat.rotation.y = Math.PI
    for (let j = 0; j < 5; j++) box(seat, -0.205 + j * 0.103, 0.328, 0, 0.091, 0.052, 1.935, 0x925238)
    for (let j = 0; j < 4; j++)
      box(seat, -0.243 - j * 0.016, 0.447 + j * 0.094, 0, 0.046, 0.081, 1.935, 0x905238)
    for (const k of [-1, 1]) {
      box(seat, 0, 0.151, k * 0.712, 0.415, 0.302, 0.077, steel)
      box(seat, -0.263, 0.526, k * 0.712, 0.043, 0.486, 0.062, steel)
    }
  }
  for (const [x, z, title] of [
    [47.656, 50.143, 'JOIN THE CLUB'],
    [56.72, 55.827, 'TOUR CREW'],
    [21.21, 43.574, 'OPEN MIC'],
    [82, 42, 'FREE PIZZA'],
  ]) {
    for (const k of [-1, 1])
      for (const j of [-1, 1]) cyl(o, x + k, 1, z + j * 0.63, 0.019, 0.023, 2, metal)
    box(o, x, 0.364, z, 2.085, 0.692, 0.68, maroon)
    box(o, x, 0.741, z, 2.16, 0.078, 0.738, cream)
    for (let i = 0; i < 5; i++)
      box(o, x + (0.275 * i - 0.76), 0.81, z, 0.217, 0.035, 0.167, i % 2 ? white : gold)
    cyl(o, x, 2.161, z, 0.217, 1.669, 0.591, maroon, 4).rotation.y = 0.7854
    box(o, x, 1.824, z, 2.35, 0.211, 2.35, maroon)
    lettering(o, title, x, 1.829, z + 1.181, 1.662, 0.226)
  }
  for (const [x, z] of [
    [54.45, 50.717],
    [16, 34.65],
  ]) {
    box(o, x, 0.887, z, 1.595, 1.188, 0.095, metal)
    box(o, x, 0.813, z + 0.051, 1.481, 0.809, 0.026, 0xad8052)
    lettering(o, 'TEMPE   /   TODAY', x, 1.347, z + 0.076, 1.458, 0.206, '#fff4d7', '#671636')
    for (const k of [-1, 1]) box(o, x + k * 0.739, 0.294, z, 0.056, 0.589, 0.068, steel)
    for (let i = 0; i < 10; i++) {
      const px = x + ((i % 5) - 2) * 0.274,
        py = 0.641 + Math.floor(i / 5) * 0.362
      box(o, px, py, z + 0.087, 0.228, 0.303, 0.012, [white, gold, 0xb4d2d7][i % 3]).rotation.z =
        0.105 * Math.sin(i * 4)
      for (let j = 0; j < 4; j++)
        box(o, px, py + 0.049 - j * 0.038, z + 0.098, 0.154, 0.013, 0.005, 0x715555)
    }
  }
  finish(o)
}
