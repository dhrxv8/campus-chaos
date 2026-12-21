import * as T from 'three'
import { box, ball, cyl, group, mesh, rod, bake, metal, white, gold, maroon } from './geometry.js'
export const colors = [0xa4143c, 0xf5ad2e, 0x1a887c, 0x7552b3, 0x305585, 0xea563e, 0x222031, 0xffeacc]
const skinTones = [0xc97646, 0x985433, 0xe5a77a, 0x653822, 0xb97241, 0xf5b088]
const hairTones = [0x271a19, 0x181517, 0x682f20, 0x18121a, 0x2a1c20, 0xbb6430, 0xf0b747, 0x482375]
// Profile rings [height, half-width, depth, forward offset] form the curved surfaces.
function tailor(root, rings, col, n = 16) {
  const v = [],
    ix = []
  rings.forEach(([y, x, z, d = 0], j) => {
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n,
        k = j * n + i,
        b = j * n + ((i + 1) % n)
      v.push(x * Math.sin(a), y, d + z * Math.cos(a))
      if (j) ix.push(k - n, b - n, b, b, k, k - n)
    }
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  mesh(root, geo, col, 0, 0, 0)
}
function head(root, p, skin, shirt) {
  const i = p.look,
    hair = hairTones[p.hair ?? i],
    hat = p.hat ?? [1, 0, 0, 2, 0, 3][i],
    glasses = p.extra ?? [1, 0, 1, 0, 0, 0][i]
  const a = group(root, 0, 1.57, 0)
  a.scale.x=[1,1.115,.91,1][p.features||0]
 if(p.features===3)for(const side of [-1,1])for(let j=0;j<4;j++)ball(a,side*(.04+j*.011),.116-.005*(j%2),.128-j*.005,.004,.004,.004,0x703a22)
  tailor(
    a,
    [
      [0, 0.05, 0.05, 0.05],
      [0.024, 0.085, 0.09, 0.045],
      [0.1, 0.114, 0.115, 0.019],
      [0.188, 0.12, 0.126, 0.008],
      [0.26, 0.104, 0.109],
      [0.31, 0.047, 0.05],
      [0.316, 0, 0],
    ],
    skin,
  )
  for (const k of [-1, 1]) {
    ball(a, k * 0.115, 0.123, 0, 0.023, 0.043, 0.021, skin)
    ball(a, k * 0.05, 0.15, 0.125, 0.024, 0.011, 0.008, white)
    ball(a, k * 0.05, 0.15, 0.132, 0.01, 0.012, 0.004, 0x261811)
    rod(a, [0.022 * k, 0.176, 0.128], [0.079 * k, 0.18, 0.106], 0.008, hair, 0.005)
    if (glasses === 2) ball(a, k * 0.12, 0.088, 0.009, 0.011, 0.011, 0.011, gold)
  }
  ball(a, 0, 0.119, 0.139, 0.018, 0.026, 0.013, skin)
  ball(a, 0, 0.065, 0.136, 0.035, 0.004, 0.004, 0x783d31)
  ball(a, 0, 0.24, -0.021, 0.13, 0.105, 0.145, hair)
  ball(a, 0, 0.162, -0.078, 0.125, 0.139, 0.08, hair)
  if (glasses === 1 || glasses === 3) {
    for (const k of [-1, 1]) {
      const lens = ball(
        a,
        k * 0.058,
        0.145,
        0.137,
        0.056,
        0.039,
        0.017,
        glasses === 3 ? 0x345470 : 0x101523,
      )
      lens.rotation.y = k * 0.32
      rod(a, [k * 0.103, 0.154, 0.113], [k * 0.124, 0.151, -0.03], 0.006, metal)
      rod(a, [k * 0.073, 0.164, 0.15], [k * 0.048, 0.16, 0.155], 0.0025, 0xb8c1de)
    }
    box(a, 0, 0.155, 0.146, 0.047, 0.009, 0.009, metal)
  }
  const style = p.hair ?? i
  if ([2, 5, 7].includes(style)) {
    ball(a, 0, 0.136, -0.134, 0.148, 0.255, 0.091, hair)
    for (const d of [-1, 1]) ball(a, d * 0.113, 0.09, -0.034, 0.04, 0.186, 0.096, hair)
  } else if (style === 1 || style === 3) {
    for (let j = 0; j < 10; j++)
      ball(
        a,
        Math.cos(j * 2.4) * 0.092,
        0.274 + Math.sin(j * 3) * 0.024,
        Math.sin(j * 2.4) * 0.1,
        0.065,
        0.074,
        0.069,
        hair,
      )
  } else ball(a, -0.01, 0.251, 0.062, 0.121, 0.063, 0.071, hair)
  if (hat === 1) {
    ball(a, 0, 0.257, 0, 0.146, 0.107, 0.158, shirt)
    cyl(a, 0, 0.232, 0, 0.146, 0.15, 0.034, shirt, 24)
    ball(a, 0, 0.222, 0.12, 0.146, 0.015, 0.143, shirt)
    ball(a, 0, 0.217, 0.154, 0.135, 0.008, 0.111, 0x341923)
    ball(a, 0, 0.363, 0, 0.017, 0.012, 0.017, gold)
    cyl(a, 0, 0.268, 0.148, 0.028, 0.028, 0.01, gold).rotation.x = Math.PI / 2
  } else if (hat === 2 || hat === 3) {
    ball(a, 0, 0.284, 0, 0.158, 0.131, 0.166, shirt)
    cyl(a, 0, 0.23, 0, 0.167, 0.166, 0.059, hat === 2 ? gold : shirt, 24)
  } else if (hat === 4 || p.kind === 'mascot') {
    ball(a, 0, 0.267, 0, 0.177, 0.169, 0.187, gold)
    for (const k of [-1, 1]) rod(a, [k * 0.1, 0.3, 0], [k * 0.23, 0.5, 0], 0.08, maroon, 0.003)
  }
}
export function student(p) {
  const root = group(),
    torso = group(root),
    i = p.look,
    skin = skinTones[p.skin??i],
 shoe=[white,maroon,gold,metal,0x4274a9][p.shoes||0],
 bag=[metal,maroon,0xc28c21,0x166656][p.pack||0],
    shirt = p.kind === 'security' ? 0x273a56 : colors[p.outfit ?? i],
    pants = i % 2 ? 0x384663 : 0x272737
  const accent = i === 1 ? maroon : gold
  tailor(
    torso,
    [
      [0.875, 0.155, 0.127],
      [0.92, 0.186, 0.131],
      [1.04, 0.183, 0.123],
      [1.19, 0.178, 0.113],
      [1.36, 0.214, 0.14],
      [1.46, 0.244, 0.119],
      [1.51, 0.181, 0.091],
      [1.55, 0.08, 0.08],
    ],
    shirt,
  )
  cyl(torso, 0, 1.556, 0, 0.07, 0.084, 0.137, skin)
  ball(torso, 0, 1.504, -0.088, 0.201, 0.085, 0.139, shirt)
  for (const k of [-1, 1]) {
    rod(torso, [k * 0.053, 1.492, 0.105], [k * 0.064, 1.307, 0.15], 0.005, white)
    if(p.pack===4)continue;rod(torso, [k * 0.185, 1.469, 0.054], [k * 0.145, 1.253, 0.094], 0.027, metal)
    rod(torso, [k * 0.145, 1.253, 0.094], [k * 0.174, 1.073, -0.085], 0.024, metal)
  }
  tailor(
    torso,
    [
      [0.825, 0.163, 0.113],
      [0.91, 0.189, 0.125],
      [0.94, 0.179, 0.12],
    ],
    pants,
  )
  tailor(
    torso,
    [
      [0.904, 0.191, 0.135],
      [0.934, 0.194, 0.134],
      [0.947, 0.192, 0.136],
    ],
    shirt,
  )
  box(torso, 0, 1.089, 0.12, 0.199, 0.101, 0.017, shirt)
  for (let j = 0; j < 12; j++) {
    const a = (Math.PI * 2 * j) / 12
    rod(
      torso,
      [0.051 * Math.sin(a), 1.246 + 0.051 * Math.cos(a), 0.144],
      [0.083 * Math.sin(a), 1.246 + 0.083 * Math.cos(a), 0.144],
      0.006,
      accent,
      0.003,
      5,
    )
  }
  cyl(torso, 0, 1.246, 0.143, 0.035, 0.035, 0.015, accent, 18).rotation.x = Math.PI / 2
  rod(torso, [-0.083, 1.145, 0.126], [0.083, 1.145, 0.126], 0.005, accent)
  if(p.pack!==4){ball(torso, 0, 1.221, -0.174, 0.199, 0.285, 0.112, bag)
  box(torso, 0, 1.174, -0.225, 0.294, 0.35, 0.125, bag)
  box(torso, 0, 1.124, -0.286, 0.273, 0.17, 0.066, pants)
  box(torso, 0, 1.185, -0.321, 0.27, 0.012, 0.012, accent)
  box(torso, 0, 1.313, -0.291, 0.079, 0.057, 0.014, 0xb98355)
  }head(torso, p, skin, shirt)
  bake(torso)
  const limbs = []
  for (const k of [-1, 1]) {
    const shoulder = group(root, k * 0.232, 1.4, 0),
      elbow = group(null, 0, -0.29, 0),
      hip = group(root, k * 0.092, 0.925, 0),
      knee = group(null, 0, -0.416, 0.008)
    ball(shoulder, 0, 0.004, 0, 0.087, 0.094, 0.096, shirt)
    cyl(shoulder, 0, -0.145, 0, 0.09, 0.067, 0.293, shirt)
    cyl(shoulder, 0, -0.215, 0, 0.079, 0.075, 0.026, accent)
    cyl(shoulder, 0, -0.251, 0, 0.075, 0.074, 0.012, white)
    ball(elbow, 0, 0, 0, 0.068, 0.068, 0.069, shirt)
    cyl(elbow, 0, -0.133, 0, 0.071, 0.047, 0.263, shirt)
    cyl(elbow, 0, -0.255, 0, 0.051, 0.047, 0.042, metal)
    ball(elbow, 0, -0.333, 0.009, 0.048, 0.085, 0.054, skin)
    ball(elbow, -k * 0.032, -0.322, 0.044, 0.022, 0.036, 0.02, skin)
    ball(hip, 0, -0.019, 0, 0.103, 0.104, 0.114, pants)
    cyl(hip, 0, -0.208, 0, 0.105, 0.078, 0.419, pants)
    ball(knee, 0, 0, 0, 0.077, 0.084, 0.078, pants)
    cyl(knee, 0, -0.202, 0, 0.081, 0.055, 0.414, pants)
    cyl(knee, 0, -0.381, 0, 0.062, 0.06, 0.034, shirt)
    ball(knee, 0, -0.441, 0.045, 0.081, 0.071, 0.151, shoe)
    box(knee, 0, -0.484, 0.043, 0.146, 0.046, 0.262, white)
    for (let j = 0; j < 3; j++)
      box(knee, 0, -0.373 - j * 0.008, 0.044 + j * 0.026, 0.086, 0.009, 0.009, metal)
    box(knee, 0, -0.438, -0.054, 0.14, 0.054, 0.064, accent)
    rod(knee, [k * 0.079, -0.451, -0.03], [k * 0.074, -0.425, 0.071], 0.01, shirt)
    for (const a of [shoulder, hip, elbow, knee]) bake(a)
    shoulder.add(elbow)
    hip.add(knee)
    limbs.push({ k, shoulder, elbow, hip, knee })
  }
  root.userData.animate = (t, speed, emote, mode, sitting=false,lift=0) => {
    const riding = mode > 0,
      run = Math.min(1, speed / 3.3),
      phase = t * (7 + run * 5),
      swing = Math.sin(phase),
      dance = emote === 2
    torso.position.y = riding ? 0 : Math.abs(swing) * 0.044 * run + 0.008 * Math.sin(t * 3)
    torso.rotation.z = dance ? Math.sin(t * 6) * 0.22 : swing * 0.025 * run
    torso.rotation.x = riding ? 0.11 : run * 0.115
    torso.rotation.y = riding ? 0 : swing * 0.12 * run
    for (const { k, shoulder, elbow, hip, knee } of limbs) {
      const step = swing * run * k
      shoulder.rotation.set(step * 0.76 - 0.1, 0, k * (0.105 + 0.019 * Math.sin(3 * t)))
      elbow.rotation.x = -0.3 - run * 0.83
      hip.rotation.z = k * 0.058 * (1 - run)
      hip.rotation.x = -step * 0.8
      knee.rotation.x = 0.045 + Math.max(0, k * Math.cos(phase)) * run * 1.15
      if (riding) {
        shoulder.rotation.x = -1.02
        elbow.rotation.x = -0.36
        hip.rotation.x =
          mode >= 4 ? -1.5 : mode === 3 ? -1.05 + 0.34 * k * swing : mode === 2 ? -0.48 : -0.14
        knee.rotation.x =
          mode >= 4 ? 1.49 : mode === 3 ? 1.23 - k * swing * 0.55 : mode === 2 ? 0.69 : 0.16
      }
      if(sitting){hip.rotation.x=-1.51;knee.rotation.x=1.53;shoulder.rotation.x=-.4;elbow.rotation.x=-.88}
      if(lift){hip.rotation.x=-lift*(k===1?1.35:.52);knee.rotation.x=lift*1.59;shoulder.rotation.z=k*(.24+lift)}
      if ((emote === 1 && k === 1) || dance || emote === 3 || emote === 4 || emote === 6) {
        shoulder.rotation.z = k * (emote === 4 ? 1.17 : 2.51 + Math.sin(t * 8) * 0.34)
        elbow.rotation.x = -0.85
      }
      if (emote === 5 && k === 1) {
        shoulder.rotation.x = -1
        shoulder.rotation.z = -0.46
        elbow.rotation.x = -1.56
      }
    }
  }
  return root
}
export function vehicle(mode, col = maroon) {
  const o = group(),
    tire = 0x161a23,
    glass = 0x314459
  if (mode >= 4) {
    const car = mode === 5
    const length = car ? 3.84 : 2.45,
      w = car ? 1.84 : 1.38
    box(o, 0, 0.527, 0, w, 0.4, length, col)
    box(o, 0, 0.331, 0, w + 0.022, 0.149, length + 0.03, tire)
    for (const k of [-1, 1]) {
      for (const d of [-1, 1]) {
        const x = k * w * 0.475,
          z = d * length * 0.319
        cyl(o, x, 0.338, z, 0.337, 0.337, 0.262, tire, 20).rotation.z = Math.PI / 2
        cyl(o, x + k * 0.134, 0.338, z, 0.216, 0.216, 0.02, 0xa8adb3, 16).rotation.z = Math.PI / 2
        cyl(o, x + k * 0.149, 0.338, z, 0.115, 0.115, 0.02, metal).rotation.z = Math.PI / 2
        box(o, k * w * 0.36, 0.57, d * length * 0.5, 0.36, 0.148, 0.051, d > 0 ? 0xffefc8 : 0xe32339)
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
    } else box(o, 0, 1.13, -0.33, w * 0.9, 0.524, 0.212, metal)
    box(o, 0, 0.488, -length * 0.506, 0.496, 0.164, 0.028, white)
  } else {
    const board = mode === 2,
      bike = mode === 3,
      r = bike ? 0.334 : board ? 0.059 : 0.145
    for (const k of [-1, 1]) {
      const z = (bike ? 0.586 : board ? 0.372 : 0.452) * k
      cyl(o, 0, r, z, r, r, board ? 0.26 : 0.088, tire, 18).rotation.z = Math.PI / 2
      cyl(
        o,
        0,
        r,
        z,
        r * 0.733,
        r * 0.733,
        board ? 0.28 : 0.092,
        bike ? 0x9aa4ae : gold,
        16,
      ).rotation.z = Math.PI / 2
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
        ball(o, 0, 0.932, -0.227, 0.1, 0.042, 0.156, tire)
      }
    }
  }
  bake(o)
  return o
}
