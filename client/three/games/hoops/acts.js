// The tiny theatre under the basket. Build a prop only when someone calls for it.
import { group, box, rod, ball, cyl } from '../../geometry.js'
import { active, SHOW } from '../../../core/games/hoops/timing.js'
import { solid, ring } from './court.js'

const ink = 0x251636, gold = 0xffc329, red = 0xf04246, white = 0xfff5de, pink = 0xff6eab, teal = 0x2bd5bb
const sides = [-1, 1], turn = Math.PI * 2
const { sin, cos } = Math
function eyes(o, y, z, gap, r) {
  for (const s of sides) {
    ball(o, gap * s, y, z, r, r * 1.16, r * 0.5, white)
    ball(o, gap * s, y, z + r * 0.39, r * 0.55, r * 0.75, r * 0.26, ink)
    ball(o, gap * s - r * 0.19, y + r * 0.32, z + r * 0.61, r * 0.16, r * 0.16, 0.016, white)
  }
}
function cactus(o) {
  const plant = group(o), green = 0x59c952
  cyl(plant, 0, -0.05, 0, 0.32, 0.26, 1.09, green)
  ball(plant, 0, 0.49, 0, 0.32, 0.31, 0.32, green)
  for (let i = 0; i < 7; i++) {
    const a = i * turn / 7
    ball(plant, 0.18 + sin(a) * 0.15, 0.76 + cos(a) * 0.15, 0.09, 0.094, 0.094, 0.055, pink)
  }
  ball(plant, 0.18, 0.76, 0.17, 0.11, 0.11, 0.04, gold)
  eyes(plant, 0.4, 0.29, 0.126, 0.105)
  ball(plant, 0, 0.16, 0.31, 0.115, 0.07, 0.02, ink)
  for (let j = 0; j < 5; j++) for (const s of sides) ball(plant, 0.21 * s, -0.45 + j * 0.12, 0.2, 0.023, 0.039, 0.02, 0xc9f77a)
  solid(plant)
  const limbs = sides.map((s) => {
    const arm = group(plant, 0.23 * s, -0.1, 0), foot = group(o, s * 0.19, -0.68)
    rod(arm, [0, 0, 0], [s * 0.34, 0.04, 0], 0.11, green)
    ball(arm, s * 0.34, 0.04, 0, 0.12, 0.12, 0.12, green)
    rod(arm, [s * 0.34, 0.04, 0], [s * 0.34, 0.45, 0], 0.11, green)
    ball(arm, s * 0.34, 0.47, 0, 0.11, 0.12, 0.11, green)
    ball(arm, s * 0.34, 0.61, 0, 0.149, 0.19, 0.149, gold)
    cyl(arm, s * 0.34, 0.61, 0, 0.153, 0.153, 0.075, red)
    ball(foot, 0, 0, 0.03, 0.165, 0.119, 0.25, red)
    ball(foot, 0, -0.066, 0.03, 0.169, 0.065, 0.26, white)
    solid(arm)
    solid(foot)
    return { arm, foot, s }
  })
  return (t) => {
    const step = sin(t * 9)
    plant.rotation.z = step * 0.24
    plant.position.y = Math.abs(step) * 0.14
    for (const { arm, foot, s } of limbs) {
      arm.rotation.z = step * 0.66 + s * 0.12
      foot.position.y = -0.68 + Math.max(0, s * step) * 0.38
      foot.rotation.x = -Math.max(0, s * step) * 0.8
    }
  }
}

function book(o) {
  const cover = group(o)
  box(cover, 0, 0, 0, 1.21, 1.51, 0.32, white)
  for (const s of sides) box(cover, 0, 0, s * 0.194, 1.31, 1.62, 0.085, 0x3958dc)
  cyl(cover, -0.58, 0, 0, 0.24, 0.24, 1.63, 0x6e41c2)
  for (const y of [-0.64, -0.54, 0.56, 0.66]) box(cover, 0.09, y, 0.24, 0.97, 0.035, 0.02, gold)
  for (let j = 0; j < 4; j++) box(cover, 0.628, 0.59 - j * 0.25, 0.065, 0.22, 0.126, 0.03, j % 2 ? teal : red)
  eyes(cover, 0.16, 0.25, 0.205, 0.157)
  ball(cover, 0, -0.21, 0.24, 0.099, 0.146, 0.032, ink)
  solid(cover)
  return (t) => {
    const puff = Math.min(1, t * 2.3)
    cover.scale.set(0.63 + 0.45 * puff + 0.1 * sin(t * 13), 0.23 + 0.82 * puff, 1.2)
    cover.rotation.set(0.11 * sin(t * 4), 0.52 * sin(t * 6), 0.14 * sin(t * 8))
  }
}

function owl(o) {
  const prof = group(o), wing = group(o, 0.45, -0.21, 0.1)
  ball(prof, 0, -0.28, 0, 0.53, 0.6, 0.36, 0x994824)
  ball(prof, 0, -0.39, 0.13, 0.43, 0.46, 0.26, 0xffc77b)
  ball(prof, 0, 0.18, 0, 0.61, 0.51, 0.36, 0xbb622c)
  eyes(prof, 0.22, 0.25, 0.23, 0.21)
  for (const s of sides) {
    ring(prof, s * 0.24, 0.22, 0.373, 0.225, 0.026, ink)
    ball(prof, s * 0.1, -0.16, 0.38, 0.115, 0.084, 0.047, teal)
    ball(prof, s * 0.25, -0.78, 0.14, 0.17, 0.1, 0.19, gold)
  }
  cyl(prof, 0, 0, 0.37, 0.116, 0.008, 0.18, gold, 6)
  cyl(prof, 0, 0.65, 0, 0.39, 0.37, 0.24, ink)
  box(prof, 0, 0.77, 0, 1.18, 0.082, 0.64, ink).rotation.y = 0.18
  rod(prof, [-0.48, 0.81, 0.32], [-0.5, 0.46, 0.33], 0.025, gold, 0.06)
  rod(wing, [0.1, 0.21, 0], [0.4, 1.14, 0], 0.031, white)
  ball(wing, 0.41, 1.14, 0, 0.071, 0.071, 0.071, red)
  ball(wing, 0.11, 0, 0, 0.17, 0.28, 0.14, 0x883912)
  solid(prof)
  solid(wing)
  return (t) => {
    prof.rotation.z = sin(t * 6) * 0.133
    prof.rotation.x = Math.abs(sin(7 * t)) * 0.23
    wing.rotation.z = -0.23 + 0.31 * sin(t * 9)
  }
}

function parade(o) {
  const ducks = [-1, 0, 1].map((i) => {
    const duck = group(o)
    ball(duck, 0, -0.17, 0, 0.34, 0.26, 0.26, gold)
    ball(duck, 0.11, 0.11, 0, 0.23, 0.23, 0.22, gold)
    ball(duck, 0.35, 0.075, 0.02, 0.16, 0.06, 0.132, 0xff6315)
    ball(duck, 0.17, 0.16, 0.193, 0.046, 0.06, 0.037, ink)
    ball(duck, -0.09, -0.18, 0.205, 0.196, 0.109, 0.07, white)
    cyl(duck, 0.108, 0.41, 0, 0.145, 0.126, 0.25, i ? red : teal)
    cyl(duck, 0.108, 0.315, 0, 0.18, 0.18, 0.045, ink)
    ball(duck, 0.108, 0.6, 0, 0.063, 0.133, 0.063, white)
    for (const s of sides) ball(duck, s * 0.12, -0.43, 0, 0.11, 0.043, 0.11, 0xff6315)
    solid(duck)
    return duck
  })
  return (t) => ducks.forEach((d, i) => {
    const stride = t * 12 + i * 2.3
    d.position.set((i - 1) * 0.79 + (t - 1.2) * 0.61, -0.29 + Math.abs(sin(stride)) * 0.41, 0)
    d.rotation.z = cos(stride) * 0.24
  })
}

function blower(o) {
  const motor = group(o, -0.62, -0.17, 0)
  ball(motor, 0, 0, 0, 0.45, 0.41, 0.31, 0xff681a)
  rod(motor, [0.16, 0, 0], [0.89, 0, 0], 0.22, ink, 0.117)
  rod(motor, [0.84, 0, 0], [0.95, 0, 0], 0.12, gold, 0.19)
  ring(motor, 0, 0.35, 0, 0.2, 0.055, ink)
  eyes(motor, 0, 0.28, 0.115, 0.109)
  solid(motor)
  const leaves = Array.from({ length: 15 }, (_, i) => ball(o, 0, 0, 0, 0.067, 0.156, 0.035, [gold, red, teal][i % 3]))
  return (t) => {
    motor.rotation.z = 0.29 + sin(t * 5) * 0.16
    leaves.forEach((l, i) => {
      const f = (t * 0.65 + i * 0.134) % 1
      l.position.set(0.33 + f * 1.12, 0.1 + f * sin(i * 3.2 + t * 2), 0.15 * cos(i))
      l.rotation.set(t + i, sin(i), i + t * 3.7)
    })
  }
}

function donut(o) {
  const bun = group(o)
  ring(bun, 0, 0, 0, 0.575, 0.256, 0xdd782d)
  ring(bun, 0, 0, 0.093, 0.572, 0.231, pink)
  for (let i = 0; i < 42; i++) {
    const a = turn * i / 42, r = 0.57 + 0.115 * sin(i * 2.18)
    box(bun, r * sin(a), r * cos(a), 0.32 - Math.abs(r - 0.57) * 0.17, 0.039, 0.122, 0.036, [white, gold, teal, ink][i % 4]).rotation.z = i * 1.8
  }
  solid(bun)
  const crumb = group(o)
  ball(crumb, 0, 0, 0, 0.215, 0.215, 0.215, 0xf29c4c)
  eyes(crumb, 0.03, 0.17, 0.074, 0.068)
  solid(crumb)
  return (t) => {
    bun.rotation.set(0.4 * sin(6 * t), 0.36 * cos(t * 6), t * 4)
    crumb.position.set(0.076 * sin(t * 5), 0.079 * cos(t * 7), sin(t * 6) * 0.33)
  }
}

function saucer(o) {
  const ship = group(o), slice = group(o)
  ball(ship, 0, 0.16, 0, 0.39, 0.31, 0.31, teal)
  eyes(ship, 0.22, 0.245, 0.118, 0.095)
  ball(ship, 0, -0.049, 0, 0.84, 0.197, 0.39, 0x7751d5)
  for (let j = -2; j <= 2; j++) ball(ship, j * 0.282, -0.05, 0.37 - j * j * 0.024, 0.07, 0.068, 0.053, gold)
  for (const s of sides) {
    rod(ship, [0.14 * s, -0.21, 0], [0.5 * s, -1.01, 0], 0.011, teal, 0.033)
    rod(slice, [0.29 * s, 0.27, 0.067], [0, -0.33, 0.067], 0.032, gold)
  }
  cyl(slice, 0, -0.03, 0, 0.333, 0.01, 0.59, gold, 4).scale.z *= 0.23
  rod(slice, [-0.32, 0.27, 0], [0.32, 0.27, 0], 0.083, 0xb65225)
  for (const [x, y] of [[-0.125, 0.12], [0.105, 0.08], [0, -0.11]]) ball(slice, x, y, 0.074, 0.066, 0.066, 0.029, red)
  solid(ship)
  solid(slice)
  return (t) => {
    ship.position.set(sin(t * 4) * 0.17, 0.55 + 0.061 * sin(t * 7), 0)
    ship.rotation.z = 0.116 * sin(t * 4)
    slice.position.y = -0.58 + Math.min(t * 0.49, 0.73)
    slice.rotation.z = sin(t * 8) * 0.42
    slice.scale.setScalar(1.05 - Math.min(0.76, t * 0.45))
  }
}

function alarm(o) {
  const clock = group(o), hand = group(o)
  ball(clock, 0, 0, 0, 0.674, 0.674, 0.28, red)
  cyl(clock, 0, 0, 0.242, 0.57, 0.57, 0.13, white, 32).rotation.x = Math.PI / 2
  for (let j = 0; j < 12; j++) {
    const a = j * turn / 12
    box(clock, 0.472 * sin(a), 0.472 * cos(a), 0.317, 0.042, 0.093, 0.023, ink).rotation.z = -a
  }
  for (const s of sides) {
    ball(clock, s * 0.423, 0.571, 0, 0.3, 0.182, 0.219, gold).rotation.z = -s * 0.69
    rod(clock, [0.3 * s, -0.47, 0], [s * 0.452, -0.8, 0], 0.06, ink)
  }
  box(hand, 0, 0.174, 0.35, 0.068, 0.38, 0.04, ink)
  box(hand, -0.116, -0.042, 0.35, 0.246, 0.064, 0.04, ink).rotation.z = 0.34
  ball(hand, 0, 0, 0.38, 0.078, 0.078, 0.052, red)
  solid(clock)
  solid(hand)
  return (t) => {
    clock.rotation.z = sin(t * 17) * 0.2
    hand.rotation.z = -t * 9
    clock.position.y = hand.position.y = Math.abs(sin(t * 7)) * 0.225 - 0.05
  }
}

// Eight short sound effects made out of friction, rattles, glides and knocks.
function sound({ tone, hiss }, i) {
  hiss({ hz: 1850, to: 440, d: 0.24, v: 0.064 })
  const pop = (hz, to, d, at, type = 'triangle') => tone(hz, { to, d, at, type, v: 0.057 })
  switch (i) {
    case 0:
      for (let k = 0; k < 5; k++) {
        hiss({ hz: 6200, to: 2600, d: 0.15, at: k * 0.29, v: 0.07 })
        pop(330, 80, 0.08, k * 0.29 + 0.08)
      }
      break
    case 1:
      hiss({ hz: 680, to: 3780, d: 0.8, attack: 0.28 })
      pop(140, 1050, 0.7, 0, 'sine')
      pop(780, 69, 0.25, 0.71)
      break
    case 2:
      for (const at of [0.12, 0.48]) {
        pop(320, 520, 0.29, at, 'sine')
        pop(655, 1050, 0.25, at, 'sine')
      }
      pop(230, 61, 0.14, 0.91)
      break
    case 3:
      for (const at of [0, 0.32, 0.71]) {
        pop(584, 218, 0.22, at, 'sawtooth')
        pop(677, 384, 0.16, at + 0.044)
      }
      break
    case 4:
      hiss({ hz: 2500, to: 140, d: 1.64, q: 1.88, v: 0.15, attack: 0.2 })
      pop(120, 38, 1.47, 0, 'sawtooth')
      break
    case 5:
      for (let j = 0; j < 6; j++) pop(135 + j * 19, 633, 0.135, j * 0.18, 'sine')
      break
    case 6:
      pop(330, 1390, 1.2, 0, 'sine')
      pop(321, 1430, 1.2, 0, 'sine')
      pop(1590, 144, 0.3, 1.21)
      break
    case 7:
      for (let j = 0; j < 8; j++) pop(1650 + j % 2 * 227, 1210, 0.118, j * 0.107)
  }
}

const builders = [cactus, book, owl, parade, blower, donut, saucer, alarm]
export function theatre({ root, sfx }, draw) {
  const props = [], heard = new Set()
  let id
  return (p, now, gentle) => {
    if (p.id !== id) { heard.clear(); id = p.id }
    const visible = new Map()
    let open = 0
    for (const a of p.shows || []) {
      if (!active(a, now)) continue
      visible.set(a.i, a)
      const t = now - a.at
      open = Math.max(open, gentle ? 1 : Math.min(1, t * 4, (SHOW - t) * 4))
      if (!heard.has(a.by)) {
        if (t < 0.5 && visible.size <= 3 && !document.hidden) sound(sfx, a.i)
        heard.add(a.by)
      }
    }
    draw(open * open * (3 - 2 * open))
    for (const prop of props) if (prop) prop.node.visible = false
    let index = 0
    const cols = Math.min(visible.size, 4), rows = Math.ceil(visible.size / 4)
    for (const [i, a] of visible) {
      if (!props[i]) {
        const node = group(root)
        props[i] = { node, animate: builders[i](node) }
      }
      const { node, animate } = props[i], scale = Math.min(1.16, 2.05 / cols, 1 / rows)
      node.visible = true
      node.position.set((index % cols - (cols - 1) / 2) * scale * 2.22, 1.21 + ((rows - 1) / 2 - Math.floor(index / cols)) * 0.96, -1.87)
      node.scale.setScalar(scale)
      animate(gentle ? 0.73 : now - a.at)
      index++
    }
    return open
  }
}
