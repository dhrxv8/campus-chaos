import * as T from 'three'
import { box, ball, cyl, group, rod, bake, release, sign, unit, metal, white, gold, maroon } from './geometry.js'
import { stair } from '../core/carry.js'
// Things friends handle together. Sizes are in metres and match the collision in carry.js.
const wood = 0x9a6a3f, pale = 0xcfa878, fabric = 0xc4532f, seam = 0x8d3319
function couch() {
  const o = group(), body = group(o)
  box(body, 0, 0.27, 0, 2.86, 0.24, 1.02, fabric)
  box(body, 0, 0.62, -0.42, 2.86, 0.72, 0.24, fabric)
  for (const k of [-1, 1]) {
    box(body, k * 1.35, 0.5, 0.04, 0.24, 0.46, 1.0, fabric)
    cyl(body, k * 1.35, 0.73, 0.04, 0.135, 0.135, 1.0, fabric, 18).rotation.x = Math.PI / 2
    for (const z of [-0.4, 0.42]) cyl(body, k * 1.27, 0.08, z, 0.035, 0.026, 0.16, wood)
  }
  box(body, 0, 0.155, 0.505, 2.6, 0.025, 0.02, seam)
  // A life already lived: a patch, a stain, and somebody's remote.
  box(body, 0.62, 0.72, -0.294, 0.2, 0.17, 0.008, gold)
  box(body, 1.33, 0.875, 0.2, 0.055, 0.022, 0.17, metal)
  bake(body)
  const cushions = [-1, 0, 1].map((k) => {
    const c = group(o, k * 0.8, 0, 0)
    box(c, 0, 0.45, 0.1, 0.78, 0.15, 0.78, 0xd9683f)
    ball(c, 0, 0.51, 0.1, 0.35, 0.05, 0.35, 0xd9683f)
    box(c, 0, 0.74, -0.25, 0.76, 0.46, 0.15, 0xd9683f).rotation.x = -0.14
    bake(c)
    return c
  })
  return { o, cushions }
}
function steps() {
  const o = group(), n = stair.steps, deep = (stair.length * unit * 2) / (2 * n + 1), wide = stair.width * unit * 2
  for (let k = -n; k <= n; k++) {
    const h = (stair.height * Math.min(n, n + 1 - Math.abs(k))) / n
    box(o, 0, h / 2, k * deep, wide, h, deep, k % 2 ? pale : 0xc39a68)
    box(o, 0, h - 0.01, k * deep + (k < 0 ? -1 : 1) * (deep / 2 - 0.03), wide + 0.01, 0.03, 0.06, 0xffc337)
  }
  for (const k of [-1, 1]) for (const z of [-1, 0, 1]) {
    const h = z ? 0.25 : stair.height
    rod(o, [k * (wide / 2 - 0.06), 0, z * 3.1], [k * (wide / 2 - 0.06), h + 0.95, z * 3.1], 0.035, 0xf2762e)
    if (z) rod(o, [k * (wide / 2 - 0.06), h + 0.92, z * 3.1], [k * (wide / 2 - 0.06), stair.height + 0.92, 0], 0.03, 0xf2762e)
  }
  bake(o)
  sign(o, 'STAIRS (TEMPORARY SINCE 2009)', 0, 1.25, 3.72, 2.9, 0.42, '#e8701c', '#1b1512')
  return { o }
}
function doorway() {
  const o = group()
  // The wall is wide enough that going around would be admitting defeat.
  for (const k of [-1, 1]) {
    box(o, k * 1.62, 1.35, 0, 2.05, 2.7, 0.24, 0xa4553c)
    for (let j = 0; j < 8; j++) box(o, k * 1.62, 0.17 + j * 0.336, 0.122, 2.05, 0.018, 0.01, 0xd9b59d)
    box(o, k * 0.6, 1.18, 0, 0.11, 2.36, 0.34, white)
  }
  box(o, 0, 2.53, 0, 1.31, 0.35, 0.24, 0xa4553c)
  box(o, 0, 2.31, 0, 1.31, 0.11, 0.34, white)
  box(o, 0, 2.76, 0, 5.4, 0.12, 0.42, white)
  const leaf = group(o, 0.55, 0, -0.1)
  box(leaf, 0, 1.12, -0.52, 0.06, 2.2, 1.04, maroon)
  ball(leaf, -0.06, 1.05, -0.92, 0.045, 0.045, 0.045, gold)
  bake(o)
  sign(o, 'MOVE-IN DOOR', 0, 3.08, 0.05, 2.5, 0.5)
  return { o }
}
function desk(n) {
  const o = group()
  box(o, 0, 0.74, 0, 1.45, 0.05, 0.68, pale)
  for (const x of [-0.66, 0.66]) for (const z of [-0.28, 0.28]) rod(o, [x, 0, z], [x, 0.74, z], 0.022, metal)
  if (n === 0) for (let k = 0; k < 6; k++) box(o, -0.36 + (k % 2) * 0.05, 0.79 + k * 0.045, 0.02, 0.32, 0.042, 0.23, [maroon, 0x2c4653, gold, 0x4c503b, 0x945b43, white][k])
  if (n === 4) {
    cyl(o, 0.44, 0.99, 0, 0.012, 0.012, 0.44, metal)
    ball(o, 0.44, 1.23, 0, 0.045, 0.06, 0.045, metal)
  }
  if (n === 3) for (let k = 0; k < 9; k++) box(o, 0.42, 0.775 + k * 0.012, -0.02, 0.3, 0.01, 0.22, white).rotation.y = k * 0.21
  if (n === 1) box(o, 0.45, 0.86, -0.04, 0.3, 0.2, 0.26, metal)
  if (n === 2) {
    box(o, 0, 1.52, -0.55, 1.5, 0.95, 0.04, white)
    ;[0.2, 0.36, 0.3, 0.62].forEach((h, k) => box(o, -0.45 + k * 0.3, 1.12 + h / 2, -0.52, 0.18, h, 0.02, [maroon, gold, 0x1a887c, maroon][k]))
    for (const x of [-0.7, 0.7]) rod(o, [x, 0, -0.56], [x, 1.98, -0.56], 0.02, metal)
  }
  box(o, 0, 0.775, 0.08, 0.36, 0.018, 0.25, metal)
  box(o, 0, 0.9, -0.05, 0.36, 0.24, 0.014, metal).rotation.x = -0.24
  bake(o)
  const screen = new T.Mesh(new T.PlaneGeometry(0.33, 0.2), new T.MeshBasicMaterial({ color: 0x9fd4ff }))
  screen.position.set(0, 0.903, -0.038)
  screen.rotation.x = -0.24
  screen.userData.temporary = true
  o.add(screen)
  return { o, screen }
}
function ring() {
  const o = group()
  const m = new T.Mesh(new T.RingGeometry(1.36, 1.5, 56), new T.MeshBasicMaterial({ color: 0xffc239, transparent: true, opacity: 0.9, side: T.DoubleSide }))
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.07
  m.userData.temporary = true
  o.add(m)
  return { o }
}
const make = { couch, steps, door: doorway, desk: (p) => desk(p.n), ring }
export function propStage(scene) {
  const live = new Map()
  function clear(keep) {
    for (const [id, m] of live) if (!keep?.has(id)) { release(m.o); live.delete(id) }
  }
  return {
    clear,
    draw(state, zone, height, t, dt, label) {
      const seen = new Set()
      for (const p of state.props || []) {
        let m = live.get(p.id)
        if (!m) {
          live.set(p.id, (m = make[p.kind](p)))
          scene.add(m.o)
          m.lift = 0
        }
        seen.add(p.id)
        // Steps raise whoever stands on them, so the steps themselves sit on plain ground.
        const ground = height(p.x, p.y) - (p.kind === 'steps' ? stair.height : 0)
        m.o.position.set(p.x * unit, ground, p.y * unit)
        m.o.rotation.set(0, p.angle, 0)
        if (p.kind === 'couch') {
          // Up is hip height, where arms hanging nearly straight take it from underneath.
          m.lift += ((p.up ? 0.66 : 0) - m.lift) * (1 - Math.exp(-dt * 9))
          m.o.position.y += m.lift + (p.up ? 0.018 * Math.sin(t * 11) : 0)
          m.o.rotation.order = 'YXZ'
          m.o.rotation.x = p.tilt || 0
          // It loses cushions on the way.
          m.cushions.forEach((c, i) => (c.visible = p.condition > [30, 60, 5][i]))
        }
        if (m.screen) m.screen.material.color.setHex(p.hands?.length ? (Math.sin(t * 13) > 0 ? 0xffffff : 0xbfe4ff) : 0x4d7ea8)
        if (p.name) label(p, ground + (p.n === 2 ? 2.3 : 1.5), p.name)
      }
      clear(seen)
    },
  }
}
