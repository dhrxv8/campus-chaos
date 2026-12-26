// A maple court on a sunset roof. Local origin is on the deck under the rim.
import * as T from 'three'
import { group, mesh, box, rod, cyl, ball, bake, texture } from '../../geometry.js'
import { BALL, RIM, HEIGHT, BOARD, LINE } from '../../../core/games/hoops/shot.js'
import { rng } from '../../../core/config.js'

const ink = 0x242039, cream = 0xfff1cf, sun = 0xffbb3f, coral = 0xf4503b, jade = 0x15777b
const TAU = Math.PI * 2
const own = (g) => { g.userData.own = true; return g }
export function solid(o) {
  const part = bake(o)
  if (part) part.geometry.userData.own = true
}
export const ring = (o, x, y, z, radius, tube, color) => mesh(o, own(new T.TorusGeometry(radius, tube, 8, 40)), color, x, y, z)

function wood(c, W, H) {
  const rand = rng(149)
  c.fillStyle = '#9a5130'
  c.fillRect(0, 0, W, H)
  for (let y = 0; y < H; y += 19) for (let x = -Math.floor(rand() * 240); x < W; x += 265) {
    c.fillStyle = ['#df9a61', '#edab6c', '#e59d5e', '#eda465', '#ebac72', '#e69f63'][Math.floor(rand() * 6)]
    c.fillRect(x, y, 264, 18)
    for (let i = 0; i < 10; i++) {
      c.fillStyle = rand() < 0.5 ? '#fff2c129' : '#8c412016'
      c.fillRect(x + rand() * 110, y + 18 * rand(), rand() * 145, 0.7)
    }
  }
  c.translate(W / 2, H * 4 / 15)
  c.scale(W / 18, H / 15)
  c.fillStyle = '#106172ee'
  c.fillRect(-9, -4, 18, 2.85)
  c.fillRect(-9, -1.15, 1.45, 12.15)
  c.fillRect(7.55, -1.15, 1.45, 12.15)
  c.fillStyle = '#c44035de'
  c.fillRect(-2.44, -1.15, 4.88, LINE + 1.15)
  c.strokeStyle = '#fff0d1'
  c.lineWidth = 0.06
  c.strokeRect(-7.55, -1.15, 15.1, 11.9)
  c.strokeRect(-2.44, -1.15, 4.88, LINE + 1.15)
  const arc = (z, r, from, to, fill) => {
    c.beginPath()
    c.arc(0, z, r, from, to)
    if (fill) { c.fillStyle = fill; c.fill() }
    c.stroke()
  }
  arc(0, 1.25, 0, Math.PI)
  arc(0, 6.75, 0, Math.PI)
  arc(LINE, 1.8, 0, TAU, '#146575e8')
  c.setLineDash([0.24, 0.2])
  arc(LINE, 1.61, Math.PI, TAU)
  c.setLineDash([])
  c.fillStyle = '#fff1d6'
  c.fillRect(-1.8, LINE - 0.03, 3.6, 0.06)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 4; j++) c.fillRect(s * 2.57 - 0.13, 0.55 + j * 0.87, 0.26, j ? 0.07 : 0.27)
    c.save()
    c.translate(s * 4.23, 1.35)
    c.rotate(s * 0.32)
    c.fillStyle = '#bf4838'
    for (let i = 0; i < 3; i++) c.fillRect(0.19 * i - 0.28, 0.17 * i - 0.5, 0.1, 0.92)
    c.restore()
  }
}

function palms(o, x, z, h, seed) {
  const rand = rng(seed), lean = rand() - 0.5
  rod(o, [x, -0.2, z], [x + lean, h, z], 0.21, 0x9e523c, 0.11)
  for (let i = 0; i < 10; i++) {
    const palm = group(o, x + lean, h, z)
    palm.rotation.y = i * 2.4
    palm.rotation.x = -0.28 - rand() * 0.78
    const col = [0x327453, 0x489253, 0x216659][i % 3]
    for (let j = 0; j < 4; j++) {
      const f = ball(palm, 0, -0.12 * j * j, 0.36 + j * 0.48, 0.36 - j * 0.034, 0.072, 0.56, col)
      f.rotation.x = 0.45 * j
    }
  }
}

function stands(o) {
  const rand = rng(987), set = group(o)
  box(set, 0, -0.23, 3.5, 18, 0.44, 15, ink)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (5.4 + j * 0.73), y = j * 0.37 + 0.4
      box(set, x, y / 2, 0, 0.71, y, 6.4, 0x5f3546)
      box(set, x, y, 0, 0.72, 0.09, 6.46, 0xffb764)
      for (let k = 0; k < 8; k++) {
        const z = (k - 3.5) * 0.8
        box(set, x, y + 0.08, z, 0.48, 0.08, 0.63, [jade, 0x327d88, 0x295872][j])
        box(set, x + s * 0.22, y + 0.29, z, 0.085, 0.4, 0.64, [jade, 0x327d88, 0x295872][j]).rotation.z = -0.17 * s
      }
    }
    for (let j = 0; j < 3; j++) palms(set, s * (4.4 + j * 2.3), -4.1 - j * 0.78, 3.8 + rand() * 2.7, 42 + j)
    for (let j = 0; j < 4; j++) {
      const x = s * (3.87 + j * 0.19), z = -0.85 + j * 0.38
      cyl(set, x, 0.2, z, 0.26, 0.19, 0.4, 0xf69058)
      cyl(set, x, 0.38, z, 0.28, 0.28, 0.07, cream)
      for (let k = -1; k <= 1; k++)
        ball(set, x + k * 0.13, 0.58, z, 0.085, 0.42 + rand() * 0.21, 0.12, k ? jade : 0x6bb954).rotation.z = -k * 0.47
    }
    // Ball carts beside the paint.
    const cart = group(set, 3.78 * s, 0, 1.35)
    cart.rotation.y = -s * 0.65
    for (const k of [-1, 1]) {
      for (const d of [-1, 1]) {
        cyl(cart, 0.6 * k, 0.45, 0.16 * d, 0.025, 0.025, 0.8, ink)
        ball(cart, 0.6 * k, 0.075, 0.16 * d, 0.07, 0.07, 0.07, ink)
        rod(cart, [-0.62, 0.45 + k * 0.18, d * 0.11], [0.62, 0.45 + k * 0.18, d * 0.11], 0.025, cream)
      }
      for (let i = -1; i < 3; i++) ball(cart, (i - 0.5) * 0.27, 0.54 + k * 0.18, 0, BALL, BALL, BALL, 0xf87526)
    }
  }
  // Two strings of festoon lights and pennants over the bleachers.
  for (const side of [-1, 1]) {
    const xyz = (i) => [side * (1.25 + i * 0.55), 4.7 - 1.15 * Math.sin(i / 13 * Math.PI), -4.1 + i * 0.26]
    for (let j = 0; j < 14; j++) {
      const [x, y, z] = xyz(j)
      if (j) rod(set, xyz(j - 1), xyz(j), 0.019, ink)
      if (j % 2) {
        const flag = cyl(set, x, y - 0.26, z, 0.31, 0.01, 0.52, [sun, 0x23bda4, coral, cream][j % 8 >> 1], 4)
        flag.scale.z *= 0.12
        flag.rotation.z = Math.sin(j) * 0.17
      } else ball(set, x, y - 0.09, z, 0.09, 0.111, 0.09, cream)
    }
    for (const j of [0, 13]) {
      const [x, y, z] = xyz(j)
      cyl(set, x, y / 2, z, 0.045, 0.059, y + 0.25, ink)
      ball(set, x, y + 0.12, z, 0.09, 0.09, 0.09, sun)
    }
  }
  box(set, 0, 0.29, -3.92, 18, 0.58, 0.19, 0x863650)
  for (let i = -8; i <= 8; i++) cyl(set, i, 0.93, -3.92, 0.025, 0.025, 0.9, ink)
  rod(set, [-9, 1.4, -3.92], [9, 1.4, -3.92], 0.055, ink)
  solid(set)
}

// Pleated velvet panels, gathered toward the wings. A separate gold hem follows each fold.
function velvet(parent, side) {
  const wing = group(parent, side * 3.32, 0, -1.27)
  wing.rotation.y = side < 0 ? 0 : Math.PI
  function cloth(bottom, top, color) {
    const geo = own(new T.PlaneGeometry(3.35, top - bottom, 108, 10)), pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 1.675, u = x * TAU * 9 / 3.35, y = pos.getY(i) + (top + bottom) / 2
      pos.setXYZ(i, x, y + 0.022 * Math.cos(u), 0.096 * Math.cos(u + y * 0.16) + 0.017 * Math.cos(2 * u))
    }
    geo.computeVertexNormals()
    const m = mesh(wing, geo, color, 0, 0, 0)
    m.material = m.material.clone()
    m.material.side = T.DoubleSide
    m.userData.cloth = true
  }
  cloth(0.045, 0.14, sun)
  cloth(0.14, 0.17, 0xffeda0)
  cloth(0.17, 2.34, 0xb71e47)
  cloth(2.34, 2.4, sun)
  return wing
}

function stage(root) {
  const set = group(root), wings = [-1, 1].map((d) => velvet(root, d))
  box(set, 0, 1.18, -3.58, 6.9, 2.36, 0.16, 0x39204d)
  box(set, 0, 0.08, -2.45, 6.8, 0.16, 2.2, 0x72466f)
  box(set, 0, 0.22, -3.06, 6.8, 0.3, 0.9, 0x602f62)
  for (let j = -8; j <= 8; j++) {
    const x = j * 0.39
    ball(set, x, 1.25 + Math.sin(j * 2.7) * 0.88, -3.46, 0.055, 0.055, 0.03, sun)
  }
  for (const d of [-1, 1]) {
    const x = d * 3.42
    cyl(set, x, 1.33, -1.27, 0.095, 0.095, 2.69, ink)
    cyl(set, x, 0.16, -1.27, 0.16, 0.21, 0.32, jade)
    ball(set, x, 2.71, -1.27, 0.155, 0.155, 0.155, sun)
    for (let j = 0; j < 6; j++) {
      const xx = d * (j + 0.5) * 0.556
      ball(set, xx, 2.4, -1.21, 0.34, 0.154, 0.2, 0x831932)
      ball(set, xx, 2.29, -1.07, 0.045, 0.055, 0.045, sun)
    }
    rod(set, [d * 1.26, 0, -3.68], [d * 1.26, 3.66, -3.68], 0.095, ink)
    rod(set, [d * 1.26, 3.66, -3.68], [d * 0.79, 3.66, BOARD - 0.1], 0.072, ink)
  }
  rod(set, [-3.45, 2.47, -1.27], [3.45, 2.47, -1.27], 0.06, sun)
  solid(set)
  return (open) => { for (const w of wings) w.scale.x = 1 - open * 0.86 }
}

function hoop(root) {
  const board = group(root, 0, HEIGHT, BOARD), frame = group(board)
  const glass = new T.MeshStandardMaterial({ color: 0xa0ebeb, transparent: true, opacity: 0.39, roughness: 0.24, depthWrite: false })
  box(board, 0, 0.49, -0.037, 2.04, 1.27, 0.054, glass).castShadow = false
  for (const d of [-1, 1]) {
    box(frame, d, 0.49, 0, 0.075, 1.28, 0.1, ink)
    box(frame, 0, 0.49 + d * 0.62, 0, 2.05, 0.08, 0.11, ink)
    box(frame, d * 0.927, 0.49, 0.015, 0.045, 1.12, 0.02, cream)
    box(frame, 0, 0.49 + d * 0.54, 0.015, 1.83, 0.045, 0.025, cream)
    box(frame, d * 0.324, 0.237, 0.015, 0.045, 0.46, 0.02, cream)
    box(frame, 0, 0.237 + d * 0.207, 0.015, 0.608, 0.045, 0.025, cream)
    box(frame, d * 0.71, -0.159, 0.016, 0.64, 0.09, 0.16, jade)
    rod(frame, [d * 0.061, -0.115, 0.02], [d * 0.064, -0.014, 0.2], 0.019, coral)
  }
  box(frame, 0, -0.054, 0.033, 0.19, 0.19, 0.062, coral)
  box(frame, 0, 0, 0.12, 0.16, 0.035, 0.13, coral)
  solid(frame)
  ring(root, 0, HEIGHT, 0, RIM, 0.021, 0xff470e).rotation.x = Math.PI / 2
  const net = group(root, 0, HEIGHT - 0.01, 0)
  function knot(j, i) {
    const r = [RIM, 0.192, 0.164, 0.136, 0.141, 0.15][j], a = (i + j / 2) * TAU / 13
    return [r * Math.sin(a), -0.088 * j, r * Math.cos(a)]
  }
  for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++)
    for (const k of [0, -1]) rod(net, knot(j, i), knot(j + 1, i + k), 0.0055, 0xffffff, 0.0055, 5)
  solid(net)
  return { net, glass }
}

export function basketball(root) {
  const o = group(root)
  mesh(o, own(new T.SphereGeometry(BALL, 32, 20)), 0xff651c, 0, 0, 0)
  const seam = 0x391e22
  ring(o, 0, 0, 0, BALL, 0.0029, seam).rotation.x = Math.PI / 2
  ring(o, 0, 0, 0, BALL, 0.0029, seam).rotation.y = Math.PI / 2
  for (const s of [-1, 1]) ring(o, 0, 0, s * BALL * 0.56, BALL * 0.83, 0.0029, seam)
  solid(o)
  return o
}

export function court(root) {
  const surface = new T.MeshStandardMaterial({ map: texture(1536, 1280, wood), roughness: 0.48 })
  const floor = mesh(root, own(new T.PlaneGeometry(18, 15)), surface, 0, 0, 3.5)
  floor.rotation.x = -Math.PI / 2
  floor.castShadow = false
  stands(root)
  const draw = stage(root), { net, glass } = hoop(root)
  return {
    draw, net,
    dispose() {
      surface.map.dispose()
      surface.dispose()
      glass.dispose()
      root.traverse((o) => { if (o.userData.cloth) o.material.dispose() })
    },
  }
}
