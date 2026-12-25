// The table everyone agrees on. Rules, bots and scene all measure from here, in metres.
// Team 0 stands at +z and team 1 at -z. Heights are above the deck.
import { clamp } from '../../config.js'
export const TABLE = { length: 2.5, width: 0.88, top: 0.78, thick: 0.05 }
export const CUP = { rim: 0.062, base: 0.042, height: 0.138, wall: 0.0036, level: 0.09, gap: 0.133 }
export const BALL = 0.0215
export const G = 7.4 // a touch of moon, so a lob hangs long enough to enjoy
export const RELEASE = { y: 1.6, z: 1.34 }
export const WINDUP = 0.3 // seconds between letting go and the ball leaving the hand
export const YAW = 0.25 // radians of turn at full sideways aim
export const LOB = 0.5 // power above this clears the table, below it bounces
export const team = (seat) => seat % 2
export const side = (t) => (t ? -1 : 1)
// Where a seat lets go of the ball. Partners stand shoulder to shoulder.
export const spot = (seat, seats) => {
  const s = side(team(seat))
  return { x: seats > 2 ? s * (seat < 2 ? 0.27 : -0.27) : 0, y: RELEASE.y, z: s * RELEASE.z }
}
const shapes = { 10: [4, 3, 2, 1], 6: [3, 2, 1], 4: [1, 2, 1], 3: [2, 1], 2: [1, 1], 1: [1] }
// Cup centres for a rack of n, back row first, point toward the thrower.
export function rack(t, n) {
  const s = side(t), rows = shapes[n], depth = CUP.gap * 0.866, back = TABLE.length / 2 - (n > 4 ? 0.115 : 0.24)
  return rows.flatMap((k, j) => Array.from({ length: k }, (_, i) => [
    +(s * (i - (k - 1) / 2) * CUP.gap).toFixed(4), +(s * (back - j * (n === 4 || n === 2 ? CUP.gap * (n === 2 ? 1 : 0.866) : depth))).toFixed(4),
  ]))
}
export const rackMiddle = (t) => side(t) * (TABLE.length / 2 - 0.27)
// Power is split so both useful ranges get a wide, gentle stretch of the pull.
const curve = [[0, 1.75], [0.12, 2.0], [0.44, 2.55], [0.56, 3.3], [1, 4.25]]
export function speed(p) {
  const i = Math.max(1, curve.findIndex((c) => c[0] >= p)), [a, u] = curve[i - 1], [b, v] = curve[i]
  return u + ((v - u) * (p - a)) / (b - a)
}
const loft = (p) => 0.86 + 0.1 * clamp((LOB - p) * 8, 0, 1) // bounces go up steeper and hang longer
export function velocity(from, t, x, p) {
  const v = speed(p), up = loft(p), yaw = Math.atan2(-from.x, rackMiddle(1 - t) - from.z) - side(t) * x * YAW * -1
  return [Math.sin(yaw) * Math.cos(up) * v, Math.sin(up) * v, Math.cos(yaw) * Math.cos(up) * v]
}
export const TURF = { bounce: 0.8, drag: 0.86 }
// Time the ball needs to come down to rim height, and how long it drifts sideways in "drag-free" seconds.
export function reach(vy, p) {
  const rim = TABLE.top + CUP.height, floor = TABLE.top + BALL
  if (p >= LOB) { const t = (vy + Math.sqrt(vy * vy + 2 * G * (RELEASE.y - rim))) / G; return { t, drift: t } }
  const hit = Math.sqrt(vy * vy + 2 * G * (RELEASE.y - floor)), t1 = (vy + hit) / G, up = hit * TURF.bounce
  const t2 = (up + Math.sqrt(Math.max(0, up * up - 2 * G * (rim - floor)))) / G
  return { t: t1 + t2, drift: t1 + t2 * TURF.drag }
}
export function landing(from, v, p) {
  const { drift } = reach(v[1], p)
  return [from.x + v[0] * drift, from.z + v[2] * drift]
}
// A small, honest nudge: a throw already heading for a cup is turned a little toward its middle.
// It happens before the flight, so the preview shows it and the flight is never bent.
export function launch(from, t, x, p, cups) {
  const v = velocity(from, t, x, p), at = landing(from, v, p), { drift } = reach(v[1], p)
  let best = null, near = 0.11
  for (const c of cups) {
    const d = Math.hypot(c.x - at[0], c.z - at[1])
    if (c.team !== t && d < near) { near = d; best = c }
  }
  if (best) {
    v[0] += ((best.x - at[0]) * 0.36) / drift
    v[2] += ((best.z - at[1]) * 0.36) / drift
  }
  return v.map((n) => +n.toFixed(4))
}
// The aim drifts with breathing. Same formula on both sides, so what you saw is what you threw.
export function sway(age, id, jitter) {
  const a = id * 2.399
  let x = 0.062 * Math.sin(age * 1.75 + a) + 0.026 * Math.sin(age * 2.9 + a * 2), p = 0.017 * Math.sin(age * 1.3 + a * 1.7)
  if (jitter) {
    x += 0.1 * Math.sin(age * 11) + 0.06 * Math.sin(age * 17.3 + 1)
    p += 0.022 * Math.sin(age * 13.1)
  }
  return { x, p }
}
export function steady(x, p, age, id, jitter) {
  const w = sway(age, id, jitter)
  return { x: clamp(x + w.x, -1.2, 1.2), p: clamp(p + w.p, 0, 1) }
}
// Finds the raw aim that drops an undisturbed ball on a point. Bots and tests use it.
export function solve(from, t, to, bounce) {
  const base = Math.atan2(-from.x, rackMiddle(1 - t) - from.z), yaw = Math.atan2(to[0] - from.x, to[1] - from.z)
  const x = (Math.atan2(Math.sin(yaw - base), Math.cos(yaw - base)) * side(t)) / YAW, goal = Math.hypot(to[0] - from.x, to[1] - from.z)
  let lo = bounce ? 0 : LOB, hi = bounce ? LOB - 0.001 : 1
  for (let i = 0; i < 24; i++) {
    const p = (lo + hi) / 2, at = landing(from, velocity(from, t, x, p), p)
    if (Math.hypot(at[0] - from.x, at[1] - from.z) < goal) lo = p
    else hi = p
  }
  return { x, p: (lo + hi) / 2 }
}
