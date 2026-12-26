import { blocked } from '../geo/navigation.js'
// Shared carrying. One object, several people, each pushing with their own keys.
// A mission makes an object with `load`, hands out corners with `grab`, and calls
// `haul` once per tick. Angles match three.js rotation.y; the long side is local x.
export const loads = {
  couch: {
    half: [0.95, 0.36],
    grips: [[-1.16, -0.24], [1.16, 0.24], [-1.16, 0.24], [1.16, -0.24]],
    speed: 2.4,
  },
}
export const load = (id, kind, x, y, angle = 0) => ({
  id, kind, x, y, angle, vx: 0, vy: 0, spin: 0, tilt: 0,
  hands: loads[kind].grips.map(() => null), grip: 100, condition: 100, bumpAt: 0,
})
export const spot = (o, [x, y], angle = o.angle) => ({
  x: o.x + x * Math.cos(angle) + y * Math.sin(angle),
  y: o.y - x * Math.sin(angle) + y * Math.cos(angle),
})
const seats = (o) => loads[o.kind].grips
// It takes someone at each end. Two people on the same end only lift one end.
export const lifted = (o) =>
  o.hands.some((id, i) => id && seats(o)[i][0] < 0) && o.hands.some((id, i) => id && seats(o)[i][0] > 0)
export function fits(o) {
  const { half: [w, d], grips } = loads[o.kind]
  return [[0, 0], [w, d], [-w, d], [w, -d], [-w, -d], [w, 0], [-w, 0], [0, d], [0, -d], ...grips]
    .every((q) => !blocked(spot(o, q)))
}
export function grab(o, p, reach = 1.5) {
  if (p.carrying) return false
  let best = -1, near = reach
  seats(o).forEach((q, i) => {
    const s = spot(o, q), d = Math.hypot(s.x - p.x, s.y - p.y)
    if (!o.hands[i] && d < near) { near = d; best = i }
  })
  if (best < 0) return false
  o.hands[best] = p.id
  p.carrying = o.id
  p.following = p.seated = null
  pin(o, best, p)
  return true
}
export function letGo(o, p) {
  o.hands = o.hands.map((id) => (id === p.id ? null : id))
  p.carrying = null
  p.vx = p.vy = 0
}
function pin(o, i, p) {
  Object.assign(p, spot(o, seats(o)[i]), { vx: o.vx, vy: o.vy })
}
export function dropAll(o, find) {
  for (const id of o.hands) if (id) letGo(o, find(id))
  o.vx = o.vy = o.spin = 0
}
// Everyone's push adds up. Pulling against each other costs grip, pushing the two
// ends opposite ways turns the object, and it slowly lines up with where it is going.
// Returns 'bump' or 'drop' when something funny happened.
export function haul(o, find, dt, locked = false) {
  const crew = o.hands.flatMap((id, i) => (id ? [[i, find(id)]] : []))
  let event = null
  if (!lifted(o) || locked) {
    o.vx = o.vy = o.spin = 0
  } else {
    const ux = Math.cos(o.angle), uy = -Math.sin(o.angle)
    let fx = 0, fy = 0, effort = 0, turn = 0, running = 0
    for (const [i, p] of crew) {
      const { x, y, run } = p.input, m = Math.max(1, Math.hypot(x, y))
      fx += x / m; fy += y / m
      effort += Math.hypot(x, y) / m
      turn += Math.sign(seats(o)[i][0]) * ((x / m) * uy - (y / m) * ux)
      running += run ? 1 : 0
    }
    const n = crew.length, fast = running > n / 2
    fx /= n; fy /= n; turn /= n; effort /= n
    const speed = (loads[o.kind].speed + 0.15 * (n - 2)) * (fast ? 1.4 : 1)
    const ease = 1 - Math.exp(-dt * 4.5)
    o.vx += (fx * speed - o.vx) * ease
    o.vy += (fy * speed - o.vy) * ease
    const v = Math.hypot(o.vx, o.vy)
    const along = o.vx * ux + o.vy * uy, across = o.vx * uy - o.vy * ux
    o.spin += (turn * 2.3 + (v > 0.3 ? (across * (along < 0 ? -1 : 1) * 1.3) / v : 0) - o.spin) * ease
    const strain = Math.max(0, effort - Math.hypot(fx, fy) - Math.abs(turn) * 0.9)
    o.grip = Math.min(100, o.grip + dt * (strain > 0.1 ? -42 * strain : fast && v > 2 ? -7 : 8))
    for (const [key, step] of [['x', o.vx * dt], ['y', o.vy * dt], ['angle', o.spin * dt]]) {
      const old = o[key]
      o[key] += step
      if (step && !fits(o)) {
        o[key] = old
        const hit = key === 'angle' ? 0 : Math.abs(step / dt)
        o[key === 'angle' ? 'spin' : 'v' + key] = 0
        if (hit > 1.1) event = 'bump'
      }
    }
  }
  for (const [i, p] of crew) pin(o, i, p)
  if (o.grip <= 0) {
    dropAll(o, find)
    event = 'drop'
  }
  return event
}
// Portable steps: how high the ground is, in metres, at a point near this prop.
export const stair = { length: 2.4, width: 1.75, height: 0.84, steps: 4 }
export function rise(props, x, y) {
  for (const s of props || []) {
    if (s.kind !== 'steps' || Math.abs(x - s.x) > stair.width) continue
    const k = 1 - Math.abs(y - s.y) / stair.length
    if (k > 0) return (stair.height * Math.min(stair.steps, Math.ceil(k * (stair.steps + 1)))) / stair.steps
  }
  return 0
}
