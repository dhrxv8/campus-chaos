import * as T from 'three'
import { box, ball, cyl, group, mesh, rod, bake, metal, white, gold, maroon } from './geometry.js'
const enamel = new T.MeshStandardMaterial({
  vertexColors: true,
  metalness: 0.32,
  roughness: 0.32,
  side: T.DoubleSide,
})
export function vehicle(mode, col = maroon) {
  const o = group(),
    tire = 0x161a23,
    glass = 0x314459
  if (mode >= 4) {
    const car = mode === 5
    const length = car ? 3.84 : 2.45,
      w = car ? 1.84 : 1.38
    // Three overlapping rounded volumes taper the sill and cowl.
    box(o, 0, 0.51, 0, w - 0.18, 0.41, length, col)
    box(o, 0, 0.507, 0, w, 0.365, length - 0.206, col)
    for (const k of [-1, 1])
      for (const j of [-1, 1]) {
        cyl(o, k * (w / 2 - 0.104), 0.511, j * (length / 2 - 0.104), 0.093, 0.107, 0.377, col, 16)
      }
    box(o, 0, 0.323, 0, w - 0.084, 0.133, length + 0.027, tire)
    box(o, 0, 0.264, -length * 0.502, w * 0.79, 0.039, 0.114, 0x8d949d)
    for (const k of [-1, 1]) {
      for (const d of [-1, 1]) {
        const x = k * w * 0.475,
          z = d * length * 0.319
        cyl(o, x, 0.338, z, 0.337, 0.337, 0.262, tire, 20).rotation.z = Math.PI / 2
        cyl(o, x + k * 0.134, 0.338, z, 0.216, 0.216, 0.02, 0xa8adb3, 16).rotation.z = Math.PI / 2
        cyl(o, x + k * 0.149, 0.338, z, 0.115, 0.115, 0.02, metal).rotation.z = Math.PI / 2
        for (let i = 0; i < 7; i++) {
          const a = (i * Math.PI * 2) / 7
          box(
            o,
            x + k * 0.152,
            0.338 + 0.109 * Math.cos(a),
            z + 0.109 * Math.sin(a),
            0.024,
            0.155,
            0.033,
            0x535565,
          ).rotation.x = a
        }
        cyl(o, x + k * 0.168, 0.338, z, 0.058, 0.058, 0.023, 0xd5d4d3, 12).rotation.z = Math.PI / 2
        const lensX = k * w * 0.333,
          lensZ = d * length * 0.5
        box(o, lensX, 0.562, lensZ, 0.36, 0.164, 0.051, tire)
        box(o, lensX, 0.583, lensZ + 0.028 * d, 0.32, 0.083, 0.019, d > 0 ? 0xffefc8 : 0xdd133d)
        box(o, lensX, 0.513, lensZ + 0.028 * d, 0.32, 0.024, 0.019, d > 0 ? 0xfbb526 : 0xfbceb7)
        box(o, lensX + k * 0.132, 0.573, lensZ + 0.044 * d, 0.021, 0.105, 0.012, 0xef8a31)
        rod(
          o,
          [k * w * 0.468, 0.7, d * length * 0.299],
          [k * w * 0.417, car ? 1.45 : 1.96, d * length * 0.215],
          0.043,
          metal,
        )
      }
      box(o, k * w * 0.51, 0.959, 0.608, 0.17, 0.095, 0.161, col)
      if (car) {
        box(o, k * w * 0.49, 0.8, 0, 0.051, 0.23, 2.55, col)
        box(o, k * w * 0.45, 1.17, 0, 0.049, 0.49, 1.794, glass)
        box(o, k * w * 0.455, 1.17, 0, 0.074, 0.51, 0.106, metal)
      }
    }
    box(o, 0, 0.733, 0.06, w, 0.22, length * 0.958, col)
    box(o, 0, car ? 1.48 : 1.99, 0, w * 0.903, 0.116, length * 0.493, car ? col : white)
    if (car) {
      for (const k of [-1, 1])
        box(o, 0, 1.136, k * 0.942, 1.518, 0.69, 0.049, glass).rotation.x = -0.39 * k
      box(o, 0, 1.689, 0, 0.85, 0.282, 0.39, gold)
      box(o, 0, 1.69, 0.199, 0.627, 0.074, 0.015, maroon)
      for (const k of [-1, 1]) {
        box(o, k * 0.93, 0.7, 0, 0.016, 0.088, length * 0.93, gold)
        box(o, k * 0.93, 0.77, 0.26, 0.029, 0.031, 0.226, white)
        box(o, k * 0.73, 0.875, 0.77, 0.218, 0.064, 0.109, metal)
      }
      box(o, 0, 0.473, length * 0.502, 0.78, 0.188, 0.07, metal)
      for (const side of [-1, 1]) {
        box(o, side * 0.475, 0.847, -1.772, 0.065, 0.025, 0.46, 0x2b2328)
        box(o, side * 0.412, 0.624, -1.93, 0.109, 0.024, 0.026, 0xc5b8a5)
        cyl(o, side * 0.632, 0.255, -1.918, 0.058, 0.058, 0.122, 0x4b4b4a).rotation.x = Math.PI / 2
      }
      box(o, 0, 0.882, -1.813, 1.43, 0.04, 0.26, col)
      box(o, 0, 0.861, -1.947, 0.841, 0.02, 0.03, 0xeb3447)
    } else {
      box(o, 0, 1.13, -0.33, w * 0.88, 0.484, 0.16, tire)
      box(o, 0, 0.875, -0.075, w * 0.89, 0.158, 0.507, metal)
      box(o, 0, 0.92, 0.626, w * 0.844, 0.215, 0.231, metal)
      for (const side of [-1, 1]) {
        box(o, side * 0.29, 1.121, -0.429, 0.55, 0.364, 0.037, 0x322c31)
        rod(o, [side * 0.58, 0.803, -0.498], [side * 0.58, 1.427, -0.454], 0.022, 0x484747)
        box(o, side * 0.6, 1.472, 0.64, 0.153, 0.128, 0.056, tire)
        box(o, side * 0.6, 1.472, 0.605, 0.133, 0.108, 0.016, 0x95a5b0)
      }
      box(o, 0, 1.427, -0.454, 1.235, 0.038, 0.041, metal)
      for (const z of [-0.48, 0.48]) box(o, 0, 1.94, z, 1.258, 0.056, 0.075, 0x463e37)
      mesh(o, new T.TorusGeometry(0.159, 0.016, 6, 16), tire, -0.336, 1.152, 0.427).rotation.x = -0.623
      box(o, 0, 0.95, -0.532, 1.19, 0.035, 0.182, 0x484747)
      box(o, 0, 0.764, -0.823, 1.196, 0.14, 0.285, col)
      box(o, 0, 0.694, -1.206, 1.21, 0.078, 0.062, metal)
    }
    for (let i = -2; i <= 2; i++)
      box(o, 0, 0.47 + i * 0.031, length * 0.513, 0.59, 0.013, 0.034, 0x484444)
    box(o, 0, 0.49, -length * 0.503, 0.478, 0.187, 0.026, metal)
    box(o, 0, 0.488, -length * 0.513, 0.439, 0.148, 0.028, white)
    for (let i = -3; i <= 3; i++)
      box(o, 0.048 * i, 0.487, -length * 0.513 - 0.015, 0.022, 0.055, 0.003, 0x4c5052)
  } else {
    const board = mode === 2,
      bike = mode === 3,
      r = bike ? 0.334 : board ? 0.059 : 0.145
    for (const k of [-1, 1]) {
      const z = (bike ? 0.586 : board ? 0.372 : 0.452) * k
      if (bike) {
        for (const [radius, width, color] of [
          [r - 0.022, 0.022, tire],
          [r - 0.049, 0.009, 0xc6bdb7],
        ]) {
          mesh(o, new T.TorusGeometry(radius, width, 6, 28), color, 0, r, z).rotation.y = Math.PI / 2
        }
        cyl(o, 0, r, z, 0.037, 0.037, 0.124, metal).rotation.z = Math.PI / 2
        for (let i = 0; i < 18; i++) {
          const a = (i * 2 * Math.PI) / 18
          rod(
            o,
            [i % 2 ? 0.032 : -0.032, r, z],
            [0, r + (r - 0.05) * Math.cos(a), z + (r - 0.05) * Math.sin(a)],
            0.003,
            0xb8b4ae,
            0.002,
            4,
          )
        }
        continue
      }
      cyl(o, 0, r, z, r, r, board ? 0.26 : 0.088, tire, 18).rotation.z = Math.PI / 2
      cyl(o, 0, r, z, r * 0.733, r * 0.733, board ? 0.28 : 0.092, gold, 16).rotation.z = Math.PI / 2
    }
    if (!bike) box(o, 0, r + 0.064, 0, 0.223, 0.068, 1.037, col)
    if (!board) {
      rod(o, [0, r, 0.52], [0, 1.152, 0.382], 0.034, metal)
      box(o, 0, 1.152, 0.382, 0.589, 0.051, 0.061, tire)
      if (bike) {
        rod(o, [0, r, -0.586], [0, 0.79, -0.182], 0.049, col)
        rod(o, [0, 0.79, -0.182], [0, 0.85, 0.426], 0.044, col)
        rod(o, [0, 0.85, 0.426], [0, 0.33, 0], 0.041, col)
        rod(o, [0, 0.33, 0], [0, r, -0.586], 0.037, col)
        rod(o, [0, 0.33, 0], [0, 0.91, -0.224], 0.039, metal)
        for (const j of [-1, 1]) {
          rod(o, [j * 0.048, 0.33, 0], [j * 0.048, 0.33 + j * 0.17, 0], 0.016, metal)
          box(o, j * 0.112, 0.33 + j * 0.17, 0, 0.154, 0.019, 0.069, metal)
        }
        ball(o, 0, 0.932, -0.227, 0.1, 0.042, 0.156, tire)
      }
    }
  }
  bake(o, mode >= 4 ? enamel : undefined)
  return o
}
