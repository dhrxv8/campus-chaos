// Study Break, a little common room above campus. The table and all the
// furniture are rigid, so they share one baked mesh.
import * as T from 'three'
import { group, mesh, box, ball, rod, cyl, bake, texture } from '../../geometry.js'
import { X, Z, pockets, MOUTH } from '../../../core/games/pool/table.js'
import { rng } from '../../../core/config.js'
export const TOP = 0.86
export const own = (g) => { g.userData.own = true; return g }
const walnut = 0x592635, cherry = 0x99432d, gold = 0xffb853, ivory = 0xffe6a2, ink = 0x22182b
const tau = Math.PI * 2
function rounded(o, x, y, z, w, h, d, r, color, bevel = 0.012) {
  const a = w / 2 - bevel, b = d / 2 - bevel
  const s = new T.Shape()
  s.moveTo(-a + r, -b)
  s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r)
  s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b)
  s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r)
  s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b)
  const g = new T.ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 4 })
  g.rotateX(-Math.PI / 2)
  return mesh(o, g, color, x, y - h / 2 + bevel, z)
}
function picture(o, map, x, y, z, w, h, flat = false) {
  const plane = mesh(o, own(new T.PlaneGeometry(w, h)), new T.MeshBasicMaterial({ map }), x, y, z)
  plane.userData.picture = true
  plane.castShadow = plane.receiveShadow = false
  if (flat) plane.rotation.x = -Math.PI / 2
}
function cloth(c, w, h) {
  const rand = rng(7)
  c.scale(1, 0.78)
  const glow = c.createRadialGradient(w / 2, h * 0.58, 40, w / 2, h * 0.58, w * 0.61)
  glow.addColorStop(0, '#16816e'); glow.addColorStop(0.73, '#086155'); glow.addColorStop(1, '#063a39')
  c.fillStyle = glow; c.fillRect(0, 0, w, h * 2)
  c.resetTransform()
  for (let i = 0; i < 32000; i++) {
    c.fillStyle = i % 2 ? '#edfff010' : '#001d3014'
    c.fillRect(rand() * w, rand() * h, 1.3, 1.3)
  }
  for (const x of [w / 4, w * 3 / 4]) {
    c.fillStyle = '#0b403b'; c.beginPath(); c.arc(x, h / 2, 5, 0, tau); c.fill()
    c.fillStyle = '#fdf1ce'; c.beginPath(); c.arc(x, h / 2, 1.8, 0, tau); c.fill()
  }
  c.fillStyle = '#d1ffe22b'
  c.fillRect(w / 4, 0, 1.3, h)
  for (let k = 0; k < 4; k++) {
    c.save()
    if (k % 2) { c.translate(w, 0); c.scale(-1, 1) }
    if (k > 1) { c.translate(0, h); c.scale(1, -1) }
    const g = c.createLinearGradient(0, 0, 0, 32)
    g.addColorStop(0, '#041b23a8'); g.addColorStop(1, '#03181500')
    c.fillStyle = g
    if (!(k % 2)) c.fillRect(0, 0, w, 32)
    if (k < 2) { c.transform(0, 1, 1, 0, 0, 0); c.fillRect(0, 0, h, 32) }
    c.restore()
  }
}
function rug(c, w, h) {
  const rand = rng(91)
  c.fillStyle = '#632c31'; c.fillRect(0, 0, w, h)
  for (let k = 0; k < h; k += 32) {
    c.fillStyle = ['#9f563d', '#a16344', '#99533a', '#88503a'][Math.floor(rand() * 4)]
    c.fillRect(0, k, w, 30)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = '#5e222823'
      c.fillRect(rand() * w, k + rand() * 30, 10 + rand() * 150, 1)
    }
  }
  c.translate(w / 2, h / 2)
  c.rotate(-0.05)
  for (const [n, col] of [[-6, '#2a111f88'], [0, '#572635'], [4, '#f7b45c'], [10, '#932f36'], [19, '#552334'], [47, '#e89b55'], [52, '#762937'], [57, '#c35b3b']]) {
    c.fillStyle = col; c.fillRect(-304 + n, -200 + n, 608 - 2 * n, 400 - 2 * n)
  }
  for (let k = 0; k < 2; k++) {
    c.rotate(Math.PI)
    for (let i = -13; i <= 13; i++) {
      c.save(); c.translate(i * 20, -167); c.rotate(Math.PI / 4)
      c.fillStyle = i % 2 ? '#d3553c' : '#ffce76'; c.fillRect(-6, -6, 12, 12)
      c.restore()
    }
    for (let i = -7; i <= 7; i++) {
      c.save(); c.translate(-271, i * 20); c.rotate(Math.PI / 4)
      c.fillStyle = i % 2 ? '#e59c62' : '#e05b48'; c.fillRect(-6, -6, 12, 12)
      c.restore()
    }
  }
  const shade = c.createRadialGradient(0, 0, 84, 0, 0, 248)
  shade.addColorStop(0, '#270f1fe6'); shade.addColorStop(1, '#3a162200')
  c.scale(1, 0.65); c.fillStyle = shade; c.fillRect(-260, -260, 520, 520)
}
function sunset(c, w, h) {
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#46356c'); g.addColorStop(0.4, '#cd5a64'); g.addColorStop(0.76, '#ffb351')
  c.fillStyle = g; c.fillRect(0, 0, w, h)
  c.fillStyle = '#ffdf81'; c.beginPath(); c.arc(340, 157, 49, 0, tau); c.fill()
  const rand = rng(21)
  for (let i = 0; i < 16; i++) {
    c.fillStyle = '#ffc58277'
    c.fillRect(rand() * w, rand() * h * 0.6, rand() * 90, 1 + rand() * 4)
  }
  for (let k = 0; k < 2; k++) {
    c.fillStyle = ['#b35557', '#683650'][k]
    c.beginPath(); c.moveTo(0, h)
    for (let i = 0; i <= 18; i++) c.lineTo(i * 32, 130 + 33 * k + rand() * 57)
    c.lineTo(w, h); c.fill()
  }
  for (let i = 0; i < 32; i++) {
    const y = h - 8 - rand() * 58
    c.fillStyle = '#392445'; c.fillRect(i * 18, y, 21, 70)
    c.fillStyle = '#ffbc69'
    for (let k = 0; k < 7; k++) if (rand() < 0.63) c.fillRect(i * 18 + 4 + 7 * (k % 2), y + 6 + (k >> 1) * 8, 4, 3)
  }
}
// Brass caps follow the actual opening all the way around to the cushion ends.
function pocket(o, x, z) {
  const corner = x !== 0, s = new T.Shape(), radius = MOUTH + 0.008
  const a = corner ? -0.88 : 0.48, b = Math.PI - (corner ? 0.88 : 0.48)
  s.moveTo(-0.06, 0.16)
  if (corner) {
    s.lineTo(0.05, 0.16)
    s.quadraticCurveTo(0.16, 0.16, 0.16, 0.05)
    s.lineTo(0.16, -0.07)
  } else {
    s.lineTo(0.061, 0.16)
    s.quadraticCurveTo(0.08, 0.16, 0.08, 0.14)
  }
  for (let k = 0; k <= 32; k++) {
    const t = a + (b - a) * k / 32
    s.lineTo(radius * Math.cos(t), radius * Math.sin(t))
  }
  if (!corner) s.lineTo(-0.08, 0.14)
  s.closePath()
  const cap = new T.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.006, bevelThickness: 0.007, bevelSegments: 4 })
  cap.rotateX(-Math.PI / 2)
  mesh(o, cap, 0xe89b42, x, TOP + 0.008, z, Math.sign(x) || 1, 1, -Math.sign(z))
  cyl(o, x, TOP + 0.0015, z, MOUTH + 0.011, MOUTH + 0.009, 0.002, 0x44202b, 48)
  cyl(o, x, TOP + 0.003, z, MOUTH, MOUTH, 0.002, 0x0c0815, 48)
}
function table(o, root) {
  for (const x of [-1.19, 1.19]) for (const z of [-0.55, 0.55]) {
    cyl(o, x, 0.36, z, 0.14, 0.085, 0.67, walnut, 16)
    cyl(o, x, 0.065, z, 0.095, 0.115, 0.095, gold, 16)
    cyl(o, x, 0.49, z, 0.15, 0.15, 0.058, gold, 16)
  }
  rounded(o, 0, 0.675, 0, 2.85, 0.31, 1.54, 0.13, walnut)
  rounded(o, 0, 0.576, 0, 2.87, 0.036, 1.56, 0.13, cherry)
  rounded(o, 0, 0.799, 0, 2.97, 0.054, 1.65, 0.13, gold)
  rounded(o, 0, 0.839, 0, 2.99, 0.04, 1.67, 0.13, cherry)
  picture(root, texture(1024, 512, cloth), 0, TOP, 0, 2 * X, 2 * Z, true)
  const lip = 0x125044
  for (const s of [-1, 1]) {
    rounded(o, s * (X + 0.101), TOP + 0.026, 0, 0.129, 0.073, 1.196, 0.016, cherry)
    rounded(o, s * (X + 0.024), TOP + 0.022, 0, 0.061, 0.054, 1.14, 0.02, lip, 0.007)
    box(o, s * (X + 0.146), TOP + 0.063, 0, 0.004, 0.002, 1.15, gold)
    for (let j = -1; j <= 1; j++) {
      box(o, s * (X + 0.091), TOP + 0.063, j * Z / 2, 0.022, 0.002, 0.022, ivory).rotation.y = Math.PI / 4
      for (const end of [-1, 1]) {
        const x = end * X / 2, z = s * (Z + 0.091)
        if (!j) {
          rounded(o, x, TOP + 0.026, s * (Z + 0.102), X - 0.11, 0.073, 0.129, 0.016, cherry)
          rounded(o, x, TOP + 0.022, s * (Z + 0.024), X - 0.178, 0.054, 0.061, 0.021, lip, 0.007)
          box(o, x, TOP + 0.063, s * (Z + 0.146), X - 0.16, 0.002, 0.004, gold)
        }
        box(o, x + j * X / 4, TOP + 0.063, z, 0.022, 0.002, 0.022, ivory).rotation.y = Math.PI / 4
      }
    }
  }
  for (const [x, z] of pockets) pocket(o, x, z)
  for (const s of [-1, 1]) {
    box(o, 0, 0.686, 0.771 * s, 0.38, 0.108, 0.018, gold)
    box(o, 0, 0.686, 0.782 * s, 0.348, 0.08, 0.01, ink)
    for (let j = -1; j <= 1; j++) box(o, j * 0.055, 0.686, 0.79 * s, 0.026, 0.026, 0.01, gold).rotation.z = Math.PI / 4
  }
  for (const x of [-0.53, 0.65]) {
    const chalk = group(o, x, TOP + 0.084, -Z - 0.09)
    chalk.rotation.y = x
    box(chalk, 0, 0, 0, 0.04, 0.04, 0.04, 0x307ab7)
    box(chalk, 0, -0.003, 0, 0.042, 0.021, 0.042, ivory)
    cyl(chalk, 0, 0.02, 0, 0.009, 0.009, 0.002, 0x16446d)
  }
}

function plant(o, x, z, size) {
  const pot = group(o, x, 0, z)
  pot.scale.setScalar(size)
  cyl(pot, 0, 0.24, 0, 0.24, 0.17, 0.47, 0xff9153, 18)
  cyl(pot, 0, 0.45, 0, 0.26, 0.25, 0.085, ivory, 18)
  cyl(pot, 0, 0.49, 0, 0.21, 0.21, 0.01, ink)
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4, y = 0.66 + i * 0.043, r = 0.32 - i * 0.013, dx = Math.cos(a), dz = Math.sin(a)
    const leaf = ball(pot, r * dx, y, r * dz, 0.13, 0.34, 0.067, [0x13846a, 0x69af58, 0x2c985b][i % 3])
    leaf.rotation.set(0, -a, -1.15 + i * 0.069, 'YXZ')
    rod(pot, [0, 0.46, 0], [r * dx, y, r * dz], 0.015, 0x2b7451)
  }
}
function sofa(o, x, z, a) {
  const sofa = group(o, x, 0, z), rust = 0xce5532
  sofa.rotation.y = a
  rounded(sofa, 0, 0.24, 0, 2.36, 0.32, 0.97, 0.13, 0x7c3040)
  rounded(sofa, 0, 0.64, -0.36, 2.28, 0.85, 0.32, 0.095, rust, 0.055)
  for (const s of [-1, 1]) {
    rounded(sofa, s * 1.06, 0.46, 0, 0.28, 0.53, 1, 0.065, rust, 0.056)
    rounded(sofa, s * 0.46, 0.435, 0.086, 0.9, 0.21, 0.83, 0.053, 0xf07843, 0.066)
    const pillow = group(sofa, s * 0.66, 0.77, -0.06)
    pillow.rotation.set(-0.2, -s * 0.27, s * 0.23)
    rounded(pillow, 0, 0, 0, 0.48, 0.51, 0.23, 0.04, s < 0 ? 0xffbc35 : 0x359a96, 0.072)
    box(pillow, 0, 0, 0.117, 0.136, 0.136, 0.017, ivory).rotation.z = Math.PI / 4
  }
}
function room(o, root) {
  picture(root, texture(1024, 768, rug), 0, 0, 0, 8, 6, true)
  box(o, 0, -0.065, 0, 22, 0.1, 17, walnut)
  box(o, 0, 2.29, -2.97, 9, 4.6, 0.18, 0x803449)
  box(o, 0, 0.37, -2.86, 9, 0.74, 0.12, walnut)
  box(o, 0, 0.8, -2.81, 9, 0.1, 0.19, cherry)
  for (const s of [-1, 1]) {
    box(o, s * 3.93, 2.29, 0, 0.18, 4.6, 6, 0x9c4941)
    const x = 1.94 * s
    picture(root, texture(512, 256, sunset), x, 1.99, -2.81, 2.23, 1.82)
    for (const j of [-1, 0, 1]) {
      box(o, x + j * 1.1, 1.99, -2.76, 0.075, 1.88, 0.14, walnut)
      box(o, x, 1.99 + j * 0.91, -2.76, 2.28, 0.066, 0.15, walnut)
    }
    box(o, x, 1.03, -2.74, 2.41, 0.089, 0.32, gold)
    sofa(o, s * 3.03, 0.32, -s * Math.PI / 2)
    plant(o, s * 2.19, 1.73, s > 0 ? 1.18 : 0.81)
    plant(o, s * 3.35, -2.21, 1.24)
    const lx = s * 2.53
    cyl(o, lx, 0.05, -1.74, 0.21, 0.25, 0.09, walnut)
    cyl(o, lx, 0.91, -1.74, 0.025, 0.025, 1.78, gold)
    cyl(o, lx, 1.83, -1.74, 0.19, 0.32, 0.4, 0xffc368, 24)
    ball(o, lx, 1.66, -1.74, 0.19, 0.09, 0.19, ivory)
  }
  sofa(o, 0, -2.15, 0)
  for (const s of [-1, 1]) {
    const desk = group(o, s * 1.91, 0, 0.74)
    cyl(desk, 0, 0.29, 0, 0.065, 0.15, 0.58, walnut)
    cyl(desk, 0, 0.57, 0, 0.33, 0.32, 0.077, cherry, 30)
    for (let j = 0; j < 3; j++) {
      const book = group(desk, 0, 0.625 + 0.046 * j, 0)
      book.rotation.y = s * (0.35 - 0.21 * j * j)
      box(book, 0, 0, 0, 0.23, 0.044, 0.31, [0x3d416c, 0xf09731, 0x197d79][j])
      box(book, 0.01, 0, 0, 0.216, 0.03, 0.295, ivory)
    }
  }
  box(o, 0, 2.04, -2.81, 1.33, 1.24, 0.11, gold)
  picture(root, texture(384, 384, (c, w, h) => {
    c.fillStyle = '#222041'; c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.fillStyle = '#ffe192'; c.font = '900 62px sans-serif'
    c.fillText('STUDY', 192, 88); c.fillText('BREAK', 192, 151)
    c.fillStyle = '#f57d49'; c.beginPath(); c.arc(192, 259, 78, 0, tau); c.fill()
    c.fillStyle = '#ffe7ad'; c.beginPath(); c.arc(192, 259, 45, 0, tau); c.fill()
    c.fillStyle = '#241e3d'; c.font = '900 74px sans-serif'; c.fillText('8', 192, 284)
  }), 0, 2.04, -2.74, 1.26, 1.17)
  const socket = (j) => [j * 0.31, 3.21 - 0.35 * Math.abs(Math.sin(j * 0.38)), -2.47]
  for (let j = -11; j <= 11; j++) {
    const [x, y, z] = socket(j)
    rod(o, socket(j - 1), socket(j), 0.009, ink)
    ball(o, x, y - 0.04, z, 0.045, 0.062, 0.045, ivory)
  }
}

export function lounge(root) {
  const o = group(root)
  table(o, root)
  room(o, root)
  const stage = bake(o)
  stage.geometry.userData.own = true
  stage.castShadow = stage.receiveShadow = false
  const lamp = new T.PointLight(0xffdfa5, 5.8, 6.4, 2)
  lamp.position.set(0, 2.65, -0.21)
  root.add(lamp)
}
