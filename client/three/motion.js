import { bones as order, clips as index, data } from './people/motion-data.js'
import { seatHeight } from './geometry.js'
import { pose as gag } from './emotes.js'
import { emotes } from '../core/emotes.js'
import { npcPose } from '../core/npc-motion.js'
import { poses } from './npc-gestures.js'
import { tumble } from './tumble.js'
// Movement for one skinned person. Recorded clips drive walking, idling, sitting and dancing.
// Riding, jumping and most emotes are drawn from targets: feet and hands go where they are put.
//
// Poses live in flat arrays of local rotations, four numbers a bone, and are only written to the
// rig at the end. Nothing is read back, so other code may bend the bones after update().
const { sin, cos, abs, min, max, sqrt, atan2, acos, exp, floor, PI, hypot } = Math
const N = order.length, at = Object.fromEntries(order.map((n, i) => [n, i]))
const side = (n) => ({ 1: at[n + '1'], '-1': at[n + '-1'] })
const HIPS = at.hips, SPINE = at.spine, CHEST = at.chest, NECK = at.neck, HEAD = at.head
const CLAVICLE = side('clavicle'), SHOULDER = side('shoulder'), ELBOW = side('elbow'), WRIST = side('wrist')
const FINGERS = side('fingers'), TIPS = side('tips'), THUMB = side('thumb')
const HIP = side('hip'), KNEE = side('knee'), ANKLE = side('ankle'), TOE = side('toe')
const upper = new Uint8Array(N).fill(1)
for (const k of [1, -1]) for (const b of [HIP, KNEE, ANKLE, TOE]) upper[b[k]] = 0
upper[HIPS] = 0
const belowNeck = upper.map((u, i) => (i === NECK || i === HEAD ? 0 : u))
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const smooth = (v, a, b) => { const f = clamp((v - a) / (b - a), 0, 1); return f * f * (3 - 2 * f) }

// ---- Clips
export const clips = (() => {
  const raw = new Int16Array(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer), out = {}, stride = N * 3 + 3
  for (const [name, c] of Object.entries(index)) {
    const q = new Float32Array(c.n * N * 4), hips = new Float32Array(c.n * 3)
    for (let f = 0; f < c.n; f++) {
      const from = c.at / 2 + f * stride
      for (let b = 0; b < N; b++) {
        const r = from + b * 3, o = (f * N + b) * 4, big = (raw[r] & 1) | ((raw[r + 1] & 1) << 1)
        let sum = 0
        for (let i = 0, j = 0; i < 4; i++) if (i !== big) { const v = (raw[r + j++] >> 1) / 16383 / Math.SQRT2; q[o + i] = v; sum += v * v }
        q[o + big] = sqrt(max(0, 1 - sum))
        if (f && q[o] * q[o - N * 4] + q[o + 1] * q[o + 1 - N * 4] + q[o + 2] * q[o + 2 - N * 4] + q[o + 3] * q[o + 3 - N * 4] < 0) for (let i = 0; i < 4; i++) q[o + i] *= -1
      }
      for (let i = 0; i < 3; i++) hips[f * 3 + i] = raw[from + N * 3 + i] / 16000
    }
    out[name] = { ...c, name, q, hips }
  }
  return out
})()

// ---- Scratch, shared by everyone: Q local rotations, H hips offset in metres, W and P world.
const Q = new Float32Array(N * 4), H = new Float32Array(3), B = new Float32Array(N * 4), BH = new Float32Array(3)
const W = new Float32Array(N * 4), P = new Float32Array(N * 3), feet = new Float32Array(16)
const cur0 = new Float32Array(N * 4), a4 = new Float32Array(4), b4 = new Float32Array(4), c4 = new Float32Array(4), v3 = new Float32Array(3)
function mul(o, oi, a, ai, b, bi) {
  const x = a[ai], y = a[ai + 1], z = a[ai + 2], w = a[ai + 3], X = b[bi], Y = b[bi + 1], Z = b[bi + 2], S = b[bi + 3]
  o[oi] = w * X + x * S + y * Z - z * Y
  o[oi + 1] = w * Y - x * Z + y * S + z * X
  o[oi + 2] = w * Z + x * Y - y * X + z * S
  o[oi + 3] = w * S - x * X - y * Y - z * Z
}
function invmul(o, oi, a, ai, b, bi) {
  const x = -a[ai], y = -a[ai + 1], z = -a[ai + 2], w = a[ai + 3], X = b[bi], Y = b[bi + 1], Z = b[bi + 2], S = b[bi + 3]
  o[oi] = w * X + x * S + y * Z - z * Y
  o[oi + 1] = w * Y - x * Z + y * S + z * X
  o[oi + 2] = w * Z + x * Y - y * X + z * S
  o[oi + 3] = w * S - x * X - y * Y - z * Z
}
function turn(o, q, i, x, y, z) {
  const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], X = 2 * (b * z - c * y), Y = 2 * (c * x - a * z), Z = 2 * (a * y - b * x)
  o[0] = x + w * X + b * Z - c * Y
  o[1] = y + w * Y + c * X - a * Z
  o[2] = z + w * Z + a * Y - b * X
}
// Same order as T.Euler 'XYZ'.
function euler(o, x, y, z) {
  const a = cos(x / 2), b = cos(y / 2), c = cos(z / 2), d = sin(x / 2), e = sin(y / 2), f = sin(z / 2)
  o[0] = d * b * c + a * e * f; o[1] = a * e * c - d * b * f; o[2] = a * b * f + d * e * c; o[3] = a * b * c - d * e * f
}
// Rotation from its Y and Z columns, square to each other.
function basis(o, yx, yy, yz, zx, zy, zz) {
  const xx = yy * zz - yz * zy, xy = yz * zx - yx * zz, xz = yx * zy - yy * zx, t = xx + yy + zz
  if (t > 0) { const s = sqrt(t + 1) * 2; o[3] = s / 4; o[0] = (yz - zy) / s; o[1] = (zx - xz) / s; o[2] = (xy - yx) / s }
  else if (xx > yy && xx > zz) { const s = sqrt(1 + xx - yy - zz) * 2; o[3] = (yz - zy) / s; o[0] = s / 4; o[1] = (yx + xy) / s; o[2] = (zx + xz) / s }
  else if (yy > zz) { const s = sqrt(1 + yy - xx - zz) * 2; o[3] = (zx - xz) / s; o[0] = (yx + xy) / s; o[1] = s / 4; o[2] = (zy + yz) / s }
  else { const s = sqrt(1 + zz - xx - yy) * 2; o[3] = (xy - yx) / s; o[0] = (zx + xz) / s; o[1] = (zy + yz) / s; o[2] = s / 4 }
}
const swing = (q, b, x, y, z) => { euler(a4, x, y, z); mul(q, b * 4, a4, 0, q, b * 4) } // in the parent's axes
const twist = (q, b, x, y, z) => { euler(a4, x, y, z); mul(q, b * 4, q, b * 4, a4, 0) } // in its own axes
const set = (q, b, x, y, z) => { euler(a4, x, y, z); q.set(a4, b * 4) }
function aim(q, b, x, y, z, tx, ty, tz) { // shortest turn from one direction to another, in the parent's axes
  const s = 1 / hypot(x, y, z), t = 1 / hypot(tx, ty, tz)
  x *= s; y *= s; z *= s; tx *= t; ty *= t; tz *= t
  const o = b * 4, w = 1 + x * tx + y * ty + z * tz, cx = y * tz - z * ty, cy = z * tx - x * tz, cz = x * ty - y * tx, n = 1 / hypot(cx, cy, cz, w)
  q[o] = cx * n; q[o + 1] = cy * n; q[o + 2] = cz * n; q[o + 3] = w * n
}

function read(c, phase, q, h) {
  const last = c.loop ? c.n : c.n - 1, f = clamp(phase, 0, 1) * last, i = min(floor(f), c.n - 1), j = c.loop ? (i + 1) % c.n : min(i + 1, c.n - 1), u = f - i
  mixInto(q, c.q, i * N * 4, c.q, j * N * 4, u)
  for (let n = 0; n < 3; n++) h[n] = c.hips[i * 3 + n] * (1 - u) + c.hips[j * 3 + n] * u
}
function mixInto(o, a, ai, b, bi, u, mask) {
  for (let n = 0; n < N * 4; n += 4) {
    if (mask && !mask[n >> 2]) continue
    const A = ai + n, C = bi + n
    let s = 1 - u, e = a[A] * b[C] + a[A + 1] * b[C + 1] + a[A + 2] * b[C + 2] + a[A + 3] * b[C + 3] < 0 ? -u : u
    const x = a[A] * s + b[C] * e, y = a[A + 1] * s + b[C + 1] * e, z = a[A + 2] * s + b[C + 2] * e, w = a[A + 3] * s + b[C + 3] * e
    s = 1 / sqrt(x * x + y * y + z * z + w * w)
    o[n] = x * s; o[n + 1] = y * s; o[n + 2] = z * s; o[n + 3] = w * s
  }
}
function over(c, phase, u, mask) { // lay a clip over the pose so far
  if (u <= 0) return
  read(c, phase, B, BH)
  mixInto(Q, Q, 0, B, 0, u, mask)
  if (!mask) for (let n = 0; n < 3; n++) H[n] += (BH[n] - H[n]) * u
}

// ---- Where the body is wide, so that hanging hands rest beside it and never in it. Measured once
// per mesh in the rest pose, every 2 cm of height: the trunk's half width, and how far the leg
// reaches outward from its hip joint.
const SLICE = 0.02, SLICES = 90
const widths = new WeakMap()
function girth(mesh, names, world, hipX) {
  let found = widths.get(mesh.geometry)
  if (found) return found
  const { position, skinIndex } = mesh.geometry.attributes, inverse = mesh.skeleton.boneInverses
  const trunk = new Float32Array(SLICES), thigh = new Float32Array(SLICES), v = mesh.position.clone()
  for (let i = 0; i < position.count; i++) {
    const b = skinIndex.getX(i), name = names[b], leg = /^(hip|knee)-?1$/.test(name)
    if (!leg && name !== 'hips' && name !== 'spine' && name !== 'chest') continue
    v.fromBufferAttribute(position, i).applyMatrix4(inverse[b])
    const x = v.x + world[b * 3], n = floor((v.y + world[b * 3 + 1]) / SLICE)
    if (n < 0 || n >= SLICES) continue
    if (leg) thigh[n] = max(thigh[n], x * (name.endsWith('-1') ? -1 : 1) - hipX)
    else trunk[n] = max(trunk[n], abs(x))
  }
  widths.set(mesh.geometry, (found = { trunk, thigh }))
  return found
}
const slice = (a, y) => { // the widest of the slices a hand's breadth covers
  const n = floor(y / SLICE)
  return max(a[n - 1] || 0, a[n] || 0, a[n + 1] || 0)
}

// ---- Characters. walk names a man's and a woman's clip, short trims the stride so steps come quicker.
const styles = [
  { walk: ['walkm1', 'walkf2'], dance: 'dance0', arms: 0.02, elbow: 0, spine: 0, chest: 0, neck: 0, short: 1 },
  { walk: ['walkm1', 'walkf1'], dance: 'clap', arms: 0.04, elbow: -0.03, spine: -0.02, chest: -0.04, neck: 0.02, short: 1 },
  { walk: ['walkm0', 'walkf0'], dance: 'flex', arms: 0.14, elbow: -0.1, spine: -0.02, chest: -0.05, neck: 0.03, short: 0.97 },
  { walk: ['walkm3', 'walkf0'], dance: 'dance2', arms: 0.01, elbow: -0.1, spine: 0.08, chest: 0.08, neck: -0.1, short: 0.9 },
  { walk: ['walkm2', 'walkf1'], dance: 'dance3', arms: 0.02, elbow: -0.04, spine: -0.02, chest: -0.02, neck: 0.02, short: 0.95 },
  { walk: ['walkm0', 'walkf2'], dance: 'dance2', arms: 0.04, elbow: 0, spine: 0, chest: 0, neck: 0, short: 1 },
]
// Seconds to sit down and to get up, and how far back the seat is from where someone stands.
export const SIT = 1.3, STAND = 1.2, BACK = 0.5
// Where a rider sits, stands and holds on, in metres from the person's own origin, which view.js
// offsets from the vehicle. grip: [out, height, forward] of the bar. Edit these if a vehicle changes.
export const rides = {
  1: { ground: 0.0125, grip: [0.235, 0.922, 0.372] },
  2: { ground: 0.006, heading: -1.17 },
  3: { grip: [0.235, 1.082, 0.606], saddle: [0.91, -0.075], crank: [0.26, 0.216, 0.17], pedal: 0.116 },
  4: { seat: [0.885, -0.13], wheel: [0, 1.168, 0.427, 0.159, 0.623], floor: 0.4, feet: 0.33, recline: -0.12 },
  6: { grip: [0.25, 1.06, 0.34] },
  7: { seat: [0.92, 0.02], wheel: [0, 1.17, 0.41, 0.05, 0.4], floor: 0.68, feet: 0.4, recline: -0.08 },
  8: { seat: [0.53, 0], wheel: [0, 0.86, 0.34, 0.17, 0.42], floor: 0.34, feet: 0.5, recline: -0.2 },
  5: { seat: [0.56, -0.34], wheel: [0, 1.03, 0.2, 0.17, 0.42], floor: 0.24, feet: 0.4, recline: -0.26 },
}

export function motion(root, options = {}) {
  const list = order.map((n) => root.userData.bones[n]), rest = new Float32Array(N * 3), up = new Int8Array(N).fill(-1)
  list.forEach((b, i) => {
    const r = b.userData.rest || b.position
    rest.set([r.x, r.y, r.z], i * 3)
    up[i] = list.indexOf(b.parent)
  })
  const long = (b) => hypot(rest[b * 3], rest[b * 3 + 1], rest[b * 3 + 2])
  const thigh = long(KNEE[1]), shin = long(ANKLE[1]), leg = thigh + shin, humerus = long(ELBOW[1]), fore = long(WRIST[1]), palm = long(FINGERS[1])
  const waist = rest[1], sole = waist + rest[HIP[1] * 3 + 1] - leg, ball = rest[TOE[1] * 3 + 1], reachArm = humerus + fore
  // How tall the arms' root is against the first body, so targets drawn for it fit the others.
  const tall = leg / 0.931
  let shoulderY = 0, across = 0
  for (let b = SHOULDER[1]; b >= 0; b = up[b]) { shoulderY += rest[b * 3 + 1]; across += rest[b * 3] }
  const pad = options.pad ?? 0.11 // from the hip joint down to what it sits on
  const size = { waist, hip: rest[HIP[1] * 3], thigh, shin, knee: 0, sole, toe: rest[TOE[1] * 3 + 2] + 0.07, heel: -0.06, half: 0.05, across, shoulder: shoulderY, upper: humerus, fore: fore + palm * 0.7 }
  const joint = Object.fromEntries(['hips', 'spine', 'chest', 'neck', 'shoulder1', 'elbow1', 'wrist1', 'hip1', 'knee1', 'ankle1', 'shoulder-1', 'elbow-1', 'wrist-1', 'hip-1', 'knee-1', 'ankle-1'].map((n) => [n, { x: 0, y: 0, z: 0 }]))
  Object.assign(joint.hips, { px: 0, py: 0, pz: 0 })
  const joints = Object.keys(joint).map((n) => [at[n], joint[n]])
  // The skin in the rest pose, for the width of the trunk and legs at any height.
  const world = new Float32Array(N * 3)
  for (let b = 0; b < N; b++) for (let n = 0; n < 3; n++) world[b * 3 + n] = rest[b * 3 + n] + (up[b] < 0 ? 0 : world[up[b] * 3 + n])
  const skin = root.children?.find((o) => o.userData.person)
  const wide = skin && girth(skin, order.map((_, i) => list[i].name), world, abs(world[HIP[1] * 3]))
  const seed = options.seed ?? Math.random() * 100, cast = options.cast ?? 0 // 0 or 1: which performer's idles
  const random = (n) => { const s = sin(n * 91.7 + seed * 47.3) * 43758.5453; return s - floor(s) }
  const idleClip = clips['idle' + cast], sitClip = clips['sit' + cast], downClip = clips['down' + cast], upClip = clips['up' + cast], talkClip = clips['talk' + cast], waveClip = clips['wave' + cast]

  // Memory of this person. cur is the last pose shown, off the fading difference to it.
  const cur = new Float32Array(N * 4), curH = new Float32Array(3), off = new Float32Array(N * 4), offH = new Float32Array(3), danced = new Float32Array(N * 4), drawn = new Float32Array(N * 4), shown = new Float32Array(3)
  const both = [1, -1]
  // Nobody hangs their arms evenly: each side keeps its own air beside the leg and its own bend.
  const slack = { 1: random(11), '-1': random(12) }
  const busier = random(13) < 0.8 ? -1 : 1 // most people wave and point with the right
  let hanging = 0, poseWas = 0, poseAt = 0, handsWas = '', movingWas = false
  let last, v = 0, phase = random(1), key = 0, began = 0, emoteWas = 0, fade = 0, span = 0.28, yawWas, lean = 0, push = 0, frame = floor(random(2) * 8), wait = 0
  let glance = 4 + random(3) * 9, glances = 0, fidget = 'look', texting = 0, chat = 0, gazeYaw = 0, gazePitch = 0, satAt = -9, rose = -9, seated = false, landed = -9, air = 0, liftWas = 0, rolling = random(4) * 6, crank = 0, steer = 0

  function forward() {
    for (let b = 0; b < N; b++) {
      const p = up[b], i = b * 3
      if (p < 0) { for (let n = 0; n < 4; n++) W[b * 4 + n] = Q[b * 4 + n]; for (let n = 0; n < 3; n++) P[i + n] = rest[i + n] + H[n]; continue }
      mul(W, b * 4, W, p * 4, Q, b * 4)
      turn(v3, W, p * 4, rest[i], rest[i + 1], rest[i + 2])
      for (let n = 0; n < 3; n++) P[i + n] = P[p * 3 + n] + v3[n]
    }
  }
  // Two bones to a target, with the middle joint towards the pole. bend: -1 elbow, 1 knee.
  function solve(A, C, bend, l1, l2, x, y, z, px, py, pz) {
    const p = up[A] * 4, i = A * 3
    let dx = x - P[i], dy = y - P[i + 1], dz = z - P[i + 2], d = hypot(dx, dy, dz) || 1e-5
    const far = clamp(d, abs(l1 - l2) + 0.02, l1 + l2 - 5e-4)
    dx /= d; dy /= d; dz /= d; d = far
    let s = px * dx + py * dy + pz * dz
    px -= s * dx; py -= s * dy; pz -= s * dz; s = 1 / (hypot(px, py, pz) || 1); px *= s; py *= s; pz *= s
    const along = (d * d + l1 * l1 - l2 * l2) / (2 * d), out = sqrt(max(0, l1 * l1 - along * along)), a = along / l1, o = out / l1
    // The first bone points along (a, o); its Z column is square to that, in the same plane.
    basis(b4, -(dx * a + px * o), -(dy * a + py * o), -(dz * a + pz * o), bend * (px * a - dx * o), bend * (py * a - dy * o), bend * (pz * a - dz * o))
    invmul(Q, A * 4, W, p, b4, 0)
    set(Q, C, bend * (PI - acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1))), 0, 0)
    mul(W, A * 4, W, p, Q, A * 4); mul(W, C * 4, W, A * 4, Q, C * 4)
  }
  // Foot at x, z with its sole at height y, pitched about the ball (up on the toes) or the heel.
  // knee turns it outward; up lifts it, for legs that lie along the ground.
  function step(k, x, y, z, yaw = 0, pitch = 0, knee = 0.12, up = 0) {
    const pivot = pitch > 0 ? rest[TOE[1] * 3 + 2] : -0.06, f = pivot - pivot * cos(pitch) + sole * sin(pitch), h = sole * cos(pitch) + pivot * sin(pitch)
    solve(HIP[k], KNEE[k], 1, thigh, shin, x + sin(yaw) * f, y + h, z + cos(yaw) * f, k * knee + sin(yaw), up, 1)
    euler(a4, 0, yaw, 0); euler(b4, pitch, 0, 0); mul(c4, 0, a4, 0, b4, 0); invmul(Q, ANKLE[k] * 4, W, KNEE[k] * 4, c4, 0)
    set(Q, TOE[k], pitch > 0 ? -pitch * 0.8 : 0, 0, 0)
  }
  // Ankle at a point with the toes tipped by pitch, knee towards a pole: for a body on the ground.
  // A knee stops at the floor, so where it would go through, the foot comes up instead.
  function lay(k, x, y, z, pitch, px, py, pz) {
    for (let tries = 0; ; tries++) {
      solve(HIP[k], KNEE[k], 1, thigh, shin, x, y, z, px, py, pz)
      turn(v3, W, HIP[k] * 4, rest[KNEE[k] * 3], rest[KNEE[k] * 3 + 1], rest[KNEE[k] * 3 + 2])
      const under = 0.07 - P[HIP[k] * 3 + 1] - v3[1]
      if (under <= 0.002 || tries === 3) break
      y += under * 1.7
    }
    euler(a4, pitch, 0, 0); invmul(Q, ANKLE[k] * 4, W, KNEE[k] * 4, a4, 0)
  }
  // Turn a joint no further than this from straight.
  function within(b, most) {
    const o = b * 4, w = Q[o + 3], a = 2 * acos(min(1, abs(w)))
    if (a <= most) return
    const r = (sin(most / 2) / sin(a / 2)) * (w < 0 ? -1 : 1)
    Q[o] *= r; Q[o + 1] *= r; Q[o + 2] *= r; Q[o + 3] = cos(most / 2)
  }
  // Wrist at a point, elbow towards a pole.
  function arm(k, x, y, z, px, py, pz) { solve(SHOULDER[k], ELBOW[k], -1, humerus, fore, x, y, z, k * px, py, pz) }
  // Which way the hand points, and where its thumb side faces. The forearm takes half the roll.
  function hand(k, x, y, z, tx, ty, tz) {
    let s = 1 / hypot(x, y, z); x *= s; y *= s; z *= s
    s = x * tx + y * ty + z * tz; tx -= s * x; ty -= s * y; tz -= s * z; s = 1 / (hypot(tx, ty, tz) || 1)
    basis(b4, -x, -y, -z, tx * s, ty * s, tz * s)
    const e = ELBOW[k] * 4
    invmul(c4, 0, W, e, b4, 0)
    let roll = 2 * atan2(c4[1], c4[3])
    if (roll > PI) roll -= 2 * PI
    if (roll < -PI) roll += 2 * PI
    twist(Q, ELBOW[k], 0, roll * 0.55, 0); twist(W, ELBOW[k], 0, roll * 0.55, 0)
    invmul(Q, WRIST[k] * 4, W, e, b4, 0)
  }
  // Curl from 0 flat to 1 fist. thumb goes from beside the first finger (0) to across the palm (1).
  // The scans carry the thumb spread out in front, so it is aimed rather than turned from there.
  function curl(k, a, thumb = a) {
    set(Q, FINGERS[k], 0, 0, -k * (0.12 + 1.35 * a)); set(Q, TIPS[k], 0, 0, -k * (0.18 + 1.5 * a))
    const f = clamp(thumb, 0, 1.3)
    aim(Q, THUMB[k], k * 0.06, -0.84, 0.54, -k * (0.1 + 0.5 * f), -0.97 + 0.25 * f, 0.22 - 0.16 * f)
  }
  // How far in or out a hanging arm has to swing for the hand to rest just beside the body.
  function beside(k, clear) {
    const s = SHOULDER[k] * 3, sy = P[s + 1], w = WRIST[k] * 3, drop = sy - P[w + 1]
    const low = smooth(drop, reachArm * 0.62, reachArm * 0.78) * (1 - smooth(abs(P[w + 2] - P[s + 2]), 0.2, 0.36))
    if (low <= 0) return 0
    const h = HIP[k] * 3, n = KNEE[k] * 3, dx = P[HIPS * 3], dy = P[HIPS * 3 + 1] - rest[HIPS * 3 + 1]
    const edge = (y) => {
      let e = dx * k + slice(wide.trunk, y - dy)
      if (y < P[h + 1] + 0.05) {
        const f = clamp((P[h + 1] - y) / (P[h + 1] - P[n + 1] || 1), 0, 1)
        e = max(e, (P[h] + (P[n] - P[h]) * f) * k + slice(wide.thigh, y - (P[h + 1] - world[HIP[k] * 3 + 1])))
      }
      return e
    }
    let turnOut = -9
    const touch = (b, along, thick) => { // a point of the hand, this far along the skin of bone b
      if (b === THUMB[k]) turn(v3, W, b * 4, k * 0.06 * along, -0.84 * along, 0.54 * along)
      else turn(v3, W, b * 4, 0, -along, 0)
      const x = P[b * 3] + v3[0], y = P[b * 3 + 1] + v3[1]
      turnOut = max(turnOut, (edge(y) + thick + clear - x * k) / max(0.2, sy - y))
    }
    touch(WRIST[k], 0, 0.027); touch(FINGERS[k], 0, 0.018); touch(TIPS[k], 0, 0.012); touch(TIPS[k], 0.055, 0.008); touch(THUMB[k], 0.06, 0.01)
    // The elbow must not sink into the ribs either.
    const e = ELBOW[k] * 3
    turnOut = max(turnOut, (dx * k + slice(wide.trunk, P[e + 1] - dy) + 0.022 - P[e] * k) / max(0.2, sy - P[e + 1]))
    return clamp(turnOut, -0.4, 0.3) * low
  }
  function hang(dt, on, style, moving) { // standing and walking arms hang close; gestures are left alone
    hanging += ((on ? 1 : 0) - hanging) * (1 - exp(-dt * 8))
    if (!wide || hanging < 0.01) return
    forward()
    for (const k of both) {
      // Big shoulders and a swagger keep a little more room.
      const out = beside(k, 0.008 + style.arms * 0.16 + 0.012 * slack[k] + (moving ? 0.006 : 0))
      swing(Q, SHOULDER[k], 0, 0, k * out * hanging)
      twist(Q, ELBOW[k], -0.09 * slack[k] * hanging, 0, 0)
    }
  }
  function upright() { // a plain stance to draw on
    for (let b = 0; b < N * 4; b++) Q[b] = (b & 3) === 3 ? 1 : 0
    H[0] = H[1] = H[2] = 0
    for (const k of [1, -1]) curl(k, 0.22)
    set(Q, CLAVICLE[1], 0, 0, -0.06); set(Q, CLAVICLE[-1], 0, 0, 0.06)
  }
  // Remember where the feet stand, so the body can move over them.
  function plant() {
    forward()
    for (const k of [1, -1]) { const o = k > 0 ? 0 : 8, a = ANKLE[k]; for (let n = 0; n < 3; n++) feet[o + n] = P[a * 3 + n]; for (let n = 0; n < 4; n++) feet[o + 3 + n] = W[a * 4 + n] }
  }
  function reset(k) { // put one foot back where feet says, the knee staying in its plane
    const o = k > 0 ? 0 : 8
    turn(v3, W, HIP[k] * 4, k * 0.03, 0, 1)
    solve(HIP[k], KNEE[k], 1, thigh, shin, feet[o], feet[o + 1], feet[o + 2], v3[0], v3[1], v3[2])
    invmul(Q, ANKLE[k] * 4, W, KNEE[k] * 4, feet, o + 3)
  }
  function keep() {
    forward()
    for (const k of [1, -1]) reset(k)
  }
  // Blending, and feet of other proportions than the performer's, let a swinging toe scrape the
  // floor. Between push-off and heel strike each shoe keeps a finger's width of air under it.
  function clearance(jog) {
    const until = 0.6 - 0.27 * jog
    for (const k of both) {
      const u = (((phase + (k > 0 ? 0 : 0.5)) % 1) - until) / (1 - until)
      if (u <= 0) continue
      const need = 0.025 * smooth(u, 0, 0.08) * (1 - smooth(u, 0.82, 0.97)), a = ANKLE[k], t = TOE[k]
      turn(v3, W, a * 4, 0, -sole, -0.06); let y = P[a * 3 + 1] + v3[1]
      turn(v3, W, t * 4, 0, -sole - ball, 0); y = min(y, P[t * 3 + 1] + v3[1])
      turn(v3, W, t * 4, 0, -sole - ball, 0.07); y = min(y, P[t * 3 + 1] + v3[1])
      if (y >= need) continue
      const o = k > 0 ? 0 : 8
      for (let j = 0; j < 3; j++) feet[o + j] = P[a * 3 + j]
      for (let j = 0; j < 4; j++) feet[o + 3 + j] = W[a * 4 + j]
      feet[o + 1] += need - y
      reset(k)
    }
  }
  // Shoes stay where they are put. Starting, stopping and turning mix poses whose feet are in
  // different places, so a sole on the ground holds its spot in the world and the hips give a
  // little to reach it. When that gets too far, a standing person steps across, one foot at a time.
  const holds = [0, 1].map(() => ({ on: false, i: 0, x: 0, z: 0, yaw: 0, dx: 0, dz: 0, turn: 0, step: 0 }))
  const sole3 = new Float32Array(9), want = new Float32Array(6)
  let heldX = 0, heldZ = 0, holding = false
  function release() { for (const h of holds) { h.on = false; h.dx = h.dz = h.turn = h.step = 0 } holding = false }
  function footing(dt, speed, still) {
    const m = root.matrixWorld.elements, yaw = atan2(m[8], m[10]), c = cos(yaw), d = sin(yaw), px = m[12], pz = m[14]
    const moved = hypot(px - heldX, pz - heldZ)
    // A teleport, a door or getting off a ride, or legs going while the body does not (against a
    // wall, or on a studio's spot): the ground is not there to hold on to.
    if (!holding || moved > 0.6 || (speed > 0.3 && moved < 0.3 * speed * dt)) release()
    heldX = px; heldZ = pz; holding = true
    forward()
    let drop = 0
    for (const k of both) {
      const n = k > 0 ? 0 : 1, h = holds[n], a = ANKLE[k] * 3, t = TOE[k] * 3
      for (let j = 0; j < 3; j++) {
        const b = j ? TOE[k] : ANKLE[k]
        turn(v3, W, b * 4, 0, -sole - (j ? ball : 0), j === 0 ? -0.06 : j === 2 ? 0.07 : 0)
        for (let e = 0; e < 3; e++) sole3[j * 3 + e] = P[(j ? t : a) + e] + v3[e]
      }
      // The lowest point of the sole carries the weight; a flat foot keeps the one it has.
      let i = sole3[1] <= sole3[4] && sole3[1] <= sole3[7] ? 0 : sole3[4] <= sole3[7] ? 1 : 2
      if (h.on && sole3[h.i * 3 + 1] < sole3[i * 3 + 1] + 0.004) i = h.i
      const low = sole3[i * 3 + 1], down = low < (h.on ? 0.022 : 0.012)
      // A point of the sole measured from the ankle, with the foot turned by u.
      const x = (j, u) => (sole3[j * 3] - P[a]) * cos(u) + (sole3[j * 3 + 2] - P[a + 2]) * sin(u)
      const z = (j, u) => (sole3[j * 3 + 2] - P[a + 2]) * cos(u) - (sole3[j * 3] - P[a]) * sin(u)
      let up = 0
      if (h.step > 0) { // picked up, carried to where the pose has it, and put down
        const move = (step) => 1 - smooth(1 - step, 0.15, 0.85), before = move(h.step)
        h.step = max(0, h.step - dt / (still ? 0.26 : 0.18))
        const left = before > 1e-4 ? move(h.step) / before : 0, gone = 1 - h.step
        h.dx *= left; h.dz *= left; h.turn *= left
        up = 0.065 * smooth(gone, 0, 0.2) * (1 - smooth(gone, 0.8, 1))
        h.on = false
      } else if (!down) {
        const fade = exp(-dt * 14)
        h.on = false; h.dx *= fade; h.dz *= fade; h.turn *= fade
      } else {
        if (!h.on) { // it has just landed: hold it here
          const X = P[a] + x(i, h.turn) + h.dx, Z = P[a + 2] + z(i, h.turn) + h.dz
          h.i = i; h.x = px + X * c + Z * d; h.z = pz - X * d + Z * c; h.yaw = yaw + h.turn; h.on = true
        } else if (h.i !== i) { // rolling from heel to toe: the same held foot, another point of it
          const X = sole3[i * 3] - sole3[h.i * 3], Z = sole3[i * 3 + 2] - sole3[h.i * 3 + 2]
          h.x += X * cos(h.yaw) + Z * sin(h.yaw); h.z += Z * cos(h.yaw) - X * sin(h.yaw); h.i = i
        }
        let u = atan2(sin(h.yaw - yaw), cos(h.yaw - yaw))
        // A leg only twists so far: past that the foot swivels on the point it is standing on.
        const twist = still ? 1.1 : 0.7
        if (abs(u) > twist) { u = clamp(u, -twist, twist); h.yaw = yaw + u }
        const X = h.x - px, Z = h.z - pz
        h.turn = u; h.dx = X * c - Z * d - P[a] - x(i, u); h.dz = X * d + Z * c - P[a + 2] - z(i, u)
        const far = hypot(h.dx, h.dz)
        // The other foot is picked up as this one lands, or sooner if this one cannot wait. One
        // left further behind than a leg reaches goes at once.
        if (far > (still ? 0.28 : 0.22) || (still && (far > 0.1 || abs(u) > 0.6) && holds[1 - n].step < (far > 0.2 || abs(u) >= twist ? 0.5 : 0.001))) h.step = 1
      }
      want[n * 3] = h.dx; want[n * 3 + 1] = up; want[n * 3 + 2] = h.dz
      if (abs(h.dx) + abs(h.dz) + up + abs(h.turn) < 2e-3) continue
      const o = n * 8
      feet[o] = P[a] + h.dx; feet[o + 1] = P[a + 1] + up; feet[o + 2] = P[a + 2] + h.dz
      euler(a4, 0, h.turn, 0); mul(feet, o + 3, a4, 0, W, ANKLE[k] * 4)
      const j = HIP[k] * 3, across = hypot(feet[o] - P[j], feet[o + 2] - P[j + 2]), most = leg * 0.997
      drop = max(drop, P[j + 1] - feet[o + 1] - sqrt(max(0, most * most - across * across)))
    }
    const off = (n) => abs(holds[n].dx) + abs(holds[n].dz) + want[n * 3 + 1] + abs(holds[n].turn) >= 2e-3
    if (!off(0) && !off(1)) return
    // Both feet are put back, since the hips may have to come down for one of them.
    for (const k of both) {
      const n = k > 0 ? 0 : 1, o = n * 8, a = ANKLE[k] * 3
      if (off(n)) continue
      for (let j = 0; j < 3; j++) feet[o + j] = P[a + j]
      for (let j = 0; j < 4; j++) feet[o + 3 + j] = W[ANKLE[k] * 4 + j]
    }
    H[1] -= clamp(drop, 0, 0.09)
    forward()
    for (const k of both) reset(k)
  }
  // Height of the lowest part of either sole.
  function lowest() {
    let y = 9
    for (const k of [1, -1]) {
      const a = ANKLE[k], t = TOE[k]
      turn(v3, W, a * 4, 0, -sole, -0.06); y = min(y, P[a * 3 + 1] + v3[1])
      turn(v3, W, t * 4, 0, -sole - ball, 0); y = min(y, P[t * 3 + 1] + v3[1])
      turn(v3, W, t * 4, 0, -sole - ball, 0.07); y = min(y, P[t * 3 + 1] + v3[1])
    }
    return y
  }

  let standing = false // whether this frame drew the standing idle, with its glances at the phone
  function idle(t) {
    standing = true
    read(idleClip, ((t + seed * 3.1) / idleClip.dur) % 1, Q, H)
    // Now and then: look about, shift the weight, or check the phone.
    const c = clips[fidget + cast], long = c.loop ? c.dur * 2 : c.dur, g = t - glance
    if (g > long) {
      glance = t + 5 + random(10 + ++glances) * 9
      const r = random(40 + glances)
      fidget = r < 0.4 ? 'shift' : r < 0.75 || !options.phone ? 'look' : 'phone'
    } else if (g > 0) over(c, c.loop ? (g / c.dur) % 1 : g / c.dur, smooth(g, 0, 0.7) * (1 - smooth(g, long - 0.8, long)))
    if (texting > 0.01) over(clips['phone' + cast], ((t + seed) / clips['phone' + cast].dur) % 1, texting)
    // The recorded breath is faint at this distance.
    const b = sin((t + seed) * 1.75) * 0.5 + 0.5
    swing(Q, CHEST, -0.022 * b, 0, 0); swing(Q, NECK, 0.016 * b, 0, 0)
    swing(Q, CLAVICLE[1], 0, 0, 0.025 * b); swing(Q, CLAVICLE[-1], 0, 0, -0.025 * b)
  }
  function flavour(s, u, moving) {
    swing(Q, SPINE, s.spine * u, 0, 0); swing(Q, CHEST, s.chest * u, 0, 0); swing(Q, NECK, s.neck * u, 0, 0)
    for (const k of [1, -1]) { swing(Q, SHOULDER[k], 0, 0, k * s.arms * u); twist(Q, ELBOW[k], s.elbow * u * (moving ? 0.6 : 1), 0, 0) }
  }

  let gait // walking to running takes a moment, however hard someone pushes off
  function walk(t, dt, speed, s, way = 1) {
    const w = clips[s.walk[cast]], r = clips['jog' + cast], fast = clips['run' + cast]
    const want = smooth(v, 1.85 * tall, 2.75 * tall), jog = gait = gait === undefined ? want : gait + clamp(want - gait, -dt * 7, dt * 7), flat = smooth(v, 3.6 * tall, 6.2 * tall), step = min(1, v / (0.75 * tall)) * (jog < 1 ? s.short + (1 - s.short) * jog : 1)
    const length = (w.stride + (r.stride + (fast.stride - r.stride) * flat - w.stride) * jog) * leg * max(step, 0.12)
    phase = (phase + (air ? 0.25 : 1) * way * dt * speed / length + 1) % 1
    if (step < 1) idle(t)
    if (jog < 1) { if (step < 1) over(w, phase, step); else read(w, phase, Q, H) }
    if (jog > 0) over(r, phase, jog)
    if (flat > 0) over(fast, phase, jog * flat)
    // Lean into turns about the ground, and into a start or out of a stop at the waist.
    swing(Q, HIPS, 0, 0, -lean)
    H[0] += sin(lean) * waist / leg
    swing(Q, SPINE, push, 0, 0); swing(Q, NECK, -push * 0.7, clamp(lean * 1.2, -0.25, 0.25), lean * 0.6)
    return jog
  }

  // Seated, the hips are BACK metres behind the spot where the person stood. The whole way there
  // and up again belongs to the clips, so the rig itself never jumps.
  function sit(t, grass) {
    read(sitClip, ((t + seed) / sitClip.dur) % 1, Q, H)
    H[0] *= leg
    H[1] = (grass ? -0.042 : seatHeight) + pad - waist
    H[2] = grass ? 0 : -BACK
    if (grass) {
      swing(Q, SPINE, -0.14, 0, 0)
      swing(Q, NECK, 0.13, 0.08, 0)
    }
    sitFeet(grass)
    lap(0.14)
    // The way down, quickened. The feet stay put while the hips go back and down.
    const e = grass ? 1 : (t - satAt) / SIT
    if (e < 1) {
      B.set(Q); BH.set(H); cur0.set(Q)
      const down = BH[1], end = (downClip.n - 1) * 3
      read(downClip, e, Q, H)
      H[0] *= leg; H[1] *= down / downClip.hips[end + 1]; H[2] *= BACK / -downClip.hips[end + 2]
      const u = smooth(e, 0.7, 1)
      mixInto(Q, Q, 0, cur0, 0, u)
      H[0] += (BH[0] - H[0]) * u; H[1] += (down - H[1]) * u; H[2] += (-BACK - H[2]) * u
      sitFeet(false)
    }
    swing(Q, NECK, 0.03 * sin(t * 0.9 + seed), 0.22 * sin(t * 0.37 + seed) * sin(t * 0.23), 0)
  }
  // Foot targets use the individual shin and thigh lengths, including short rigs.
  function sitFeet(grass) {
    forward()
    for (const k of both) {
      const spread = rest[HIP[1] * 3] + (grass ? 0.105 : 0.034)
      const ahead = grass ? (k > 0 ? 0.91 : 0.62) * leg : thigh + 0.06 + k * 0.045 - BACK
      step(k, k * spread, 0.009, ahead, k * 0.1, grass && k > 0 ? -0.82 : 0, grass ? 0.38 : 0.12)
    }
  }
  // The couch and the keyboard. A carrier stands at a fixed spot beyond the end of the couch
  // (carry.js and props.js), so its arm roll is a known reach ahead. far is how far off the desk is.
  function handle(kind, t, far, moving) {
    if (!moving) plant()
    const type = kind === 'type', lift = kind === 'carry', lean = type ? smooth(far, 0.5, 0.95) : lift ? 0 : 1
    swing(Q, SPINE, type ? 0.36 + 0.06 * lean : lift ? 0.08 : 0.3, 0, 0); swing(Q, CHEST, type ? 0.18 + 0.04 * lean : lift ? 0.03 : 0.12, 0, 0)
    swing(Q, NECK, type ? -0.12 : lift ? -0.08 : -0.1, 0, 0); swing(Q, HEAD, type ? -0.06 : lift ? -0.06 : -0.1, 0, 0)
    for (const k of both) swing(Q, CLAVICLE[k], 0, 0, k * (lift ? 0.05 : 0))
    // Where side 1's wrist goes: out, up, forward.
    const x = type ? 0.115 : 0.17, y = type ? 0.825 : lift ? 0.895 : 0.88
    const z = type ? clamp(far - 0.17, 0.22, 0.64) - palm * 0.75 : lift ? 0.31 : 0.36
    if (!moving) {
      // A low desk is typed at from the hips: seat back, trunk forward, knees only just soft.
      H[1] -= (type ? 0.02 : lift ? 0.035 : 0.12) * tall
      H[2] += (type ? -0.035 : lift ? 0.03 : -0.11) * tall
      // Short arms get their reach from the hips and knees, not from hands left in the air.
      forward()
      const most = (humerus + fore) * 0.985
      let short = 0, drop = 0
      for (const k of both) short = max(short, z - P[SHOULDER[k] * 3 + 2] - most * 0.82)
      if (short > 0) {
        H[2] += min(0.14, short * 0.6)
        swing(Q, SPINE, min(0.3, short), 0, 0); swing(Q, HEAD, -min(0.2, short * 0.7), 0, 0)
        forward()
      }
      for (const k of both) {
        const j = SHOULDER[k] * 3, room = sqrt(max(0, most * most - (z - P[j + 2]) ** 2 - (k * x - P[j]) ** 2))
        drop = max(drop, P[j + 1] - y - room)
      }
      H[1] -= clamp(drop, 0, type ? 0.15 : 0.16)
      keep()
    }
    forward()
    for (const k of both) {
      if (type) {
        // Palms down over the keys, elbows by the ribs, fingers going.
        const tap = max(0, sin(t * 17 + k * 1.9 + seed))
        arm(k, k * (x + 0.008 * sin(t * 2.3 + k)), y + 0.008 * tap, z, 1, -1, -0.45)
        hand(k, -k * 0.18, -0.2, 1, -k, 0.14, 0); curl(k, 0.22 + 0.14 * max(0, sin(t * 19 + k * 2.3)), 0.1)
      } else if (lift) {
        // Palms up under the couch arm, fingers hooked round its lip; props.js holds it that high.
        arm(k, k * x, y + 0.018 * sin(t * 11), z, 1, -1, -0.35)
        hand(k, -k * 0.08, 0.05, 1, k, 0.06, 0); curl(k, 0.52, 0.2)
      } else {
        // Waiting for the other end: hands already on the arm roll.
        arm(k, k * x, y, z, 1, -0.4, -0.6)
        hand(k, -k * 0.12, -0.25, 1, -k, 0.2, 0); curl(k, 0.38, 0.3)
      }
    }
  }
  // Where each wrist has to be to hold a bar that runs left to right, or the rim of a wheel.
  const wristAt = new Float32Array(3)
  function barSpot(k, g, down, y = 0) {
    wristAt[0] = k * g[0]; wristAt[1] = g[1] + y + 0.03 + sin(down) * palm * 0.8; wristAt[2] = g[2] - cos(down) * palm * 0.8
    return wristAt
  }
  function gripBar(k, g, down, y = 0) { // knuckles over the bar
    const [x, h, z] = barSpot(k, g, down, y)
    arm(k, x, h, z, 1, -0.75, -0.35)
    hand(k, -k * 0.1, -sin(down), cos(down), -k, 0, 0); curl(k, 0.78, 0.9)
  }
  const round = (k, a) => (k > 0 ? a + 0.35 : PI - 0.35 + a) // a hand's place on the rim, turned by a
  function wheelSpot(k, w, a) {
    // The rim runs through the palm, so the back of the hand is outside it. A stick is just clasped.
    const h = round(k, a), out = w[3] > 0.1 ? 0.03 : 0, x = cos(h) * (w[3] * 1.12 + out), u = sin(h) * (w[3] + out), c = cos(w[4]), s = sin(w[4])
    wristAt[0] = w[0] + x; wristAt[1] = w[1] + u * c - cos(h) * k * 0.02 + 0.005; wristAt[2] = w[2] + u * s - palm * 0.8
    return wristAt
  }
  function wheelGrip(k, w, a) { // hands at the sides of a tilted steering wheel
    const [x, y, z] = wheelSpot(k, w, a), h = round(k, a), ay = cos(h) * k
    arm(k, x, y, z, 0.8, -1, -0.2)
    hand(k, -k * 0.35, 0.05, 1, -sin(h) * k * 0.6, ay * cos(w[4]), ay * sin(w[4])); curl(k, 0.72, 0.8)
  }
  // Short arms lean in until they get there, rather than holding the air just short of it.
  function leanTo(to) {
    for (let pass = 0; pass < 2; pass++) {
      let short = 0
      for (const k of both) {
        const [x, y, z] = to(k), j = SHOULDER[k] * 3
        short = max(short, hypot(x - P[j], y - P[j + 1], z - P[j + 2]) - (humerus + fore) * 0.965)
      }
      if (short <= 0) return
      swing(Q, SPINE, min(0.35, short * 2.8), 0, 0); swing(Q, HEAD, -min(0.25, short * 2), 0, 0)
      forward()
    }
  }
  function ride(t, dt, mode, speed, state) {
    const r = rides[mode], bump = sin(t * 13 + seed) * 0.003 * min(1, speed / 4) + sin(t * 1.9) * 0.004, tilt = clamp(lean, -0.18, 0.18)
    upright()
    rolling += dt * (0.8 + min(speed, 9) * 0.09)
    if (mode === 1) {
      H[1] = -0.055 + bump + r.ground; H[2] = -0.06
      set(Q, SPINE, 0.13, 0, tilt * 0.4); set(Q, CHEST, 0.1, 0, 0); set(Q, NECK, -0.14, 0.12 * sin(t * 0.5 + seed), 0); set(Q, HIPS, 0.03, 0.12, -tilt * 0.3)
      forward()
      step(1, 0.045, r.ground, 0.1, 0.18, 0, 0.35); step(-1, -0.05, r.ground, -0.26, -0.42, 0, 0.5)
      leanTo((k) => barSpot(k, r.grip, 0.32))
      for (const k of both) gripBar(k, r.grip, 0.32)
    } else if (mode === 2) {
      // Sideways on the deck, knees soft, arms out for balance, eyes down the road.
      const c = sin(rolling * 1.6), h = r.heading, x = sin(h), z = cos(h)
      H[1] = -0.13 + 0.02 * c + r.ground + bump; H[2] = -0.045 + 0.02 * c
      set(Q, HIPS, 0.06, h * 0.12, 0.05 * c); set(Q, SPINE, 0.16, h * 0.17, -0.05 * c); set(Q, CHEST, 0.07, h * 0.2, -0.03 * c); set(Q, NECK, -0.12, h * 0.24, 0); set(Q, HEAD, -0.06, h * 0.22, 0)
      forward()
      step(-1, x * 0.27, r.ground, z * 0.27, h * 0.45, 0, 0.45); step(1, -x * 0.25, r.ground, -z * 0.25, 0.12, 0, 0.45)
      for (const k of both) { swing(Q, SHOULDER[k], -0.28 - k * 0.1, 0, k * (0.62 + 0.09 * c * k)); set(Q, ELBOW[k], -0.55, 0, 0); set(Q, WRIST[k], 0, 0, k * 0.15) }
    } else if (mode === 3) {
      // Turning legs while moving, level pedals ready while coasting to a stop.
      crank += dt * min(1.5, speed / 5.2) * 2 * PI
      const stop = 1 - smooth(speed, 0.1, 0.8), c = r.crank
      crank += (PI / 2 - ((crank % (2 * PI)) + 2 * PI) % (2 * PI)) * stop * (1 - exp(-dt * 4))
      const rock = sin(crank) * 0.035 * (1 - stop)
      H[1] = r.saddle[0] + 0.085 - waist + bump; H[2] = r.saddle[1] - rest[2]; H[0] = rock * 0.25
      set(Q, HIPS, 0.24, 0, rock); set(Q, SPINE, 0.2, 0, -rock); set(Q, CHEST, 0.14, 0, -rock * 0.5); set(Q, NECK, -0.3, 0.1 * sin(t * 0.6 + seed), 0); set(Q, HEAD, -0.2, 0, 0)
      forward()
      leanTo((k) => barSpot(k, r.grip, 0.5))
      for (const k of both) {
        // The left pedal starts at the top, as the bike is built, and goes forward and down.
        const a = crank + (k > 0 ? 0 : PI) - PI / 2, tip = 0.16 + 0.2 * -sin(a)
        // The ball of the foot, not the heel, is over the pedal.
        step(k, k * r.pedal, c[0] + cos(a) * c[2] + 0.012 - 0.0, c[1] + sin(a) * c[2] - rest[TOE[1] * 3 + 2], 0, max(0.02, tip), 0.05)
        gripBar(k, r.grip, 0.5)
      }
    } else if (mode === 6) {
      // Hanging from two leaf blowers: legs trail and kick, back arched, trying to look in control.
      const up = min(1, (state.lift || 0) / 0.5), go = min(1, speed / 7), w = sin(rolling * 2.3)
      set(Q, HIPS, 0.1 * up + 0.34 * go * up, 0, 0.05 * w * up + tilt); set(Q, SPINE, 0.04, 0, -0.04 * w * up); set(Q, CHEST, 0.04, 0, 0); set(Q, NECK, -0.16 * go * up, 0.1 * sin(t * 0.7 + seed), 0); set(Q, HEAD, -0.12 * go * up, 0, 0)
      for (const k of both) {
        const kick = sin(t * 5.3 + k * 1.5)
        set(Q, HIP[k], up * (-0.32 + 0.16 * kick + 0.2 * go), 0, k * 0.07 * up); set(Q, KNEE[k], up * (0.7 - 0.22 * kick), 0, 0); set(Q, ANKLE[k], up * 0.45, 0, 0)
      }
      forward()
      leanTo((k) => barSpot(k, r.grip, 0.2))
      for (const k of both) gripBar(k, r.grip, 0.2)
    } else {
      const drive = !state.passenger
      steer += ((state.steer ?? clamp(lean * 4, -0.7, 0.7)) + 0.05 * sin(t * 1.3) * min(1, speed) - steer) * (1 - exp(-dt * 8))
      H[1] = r.seat[0] + 0.09 - waist + bump; H[2] = r.seat[1] - rest[2]
      set(Q, HIPS, r.recline, 0, 0); set(Q, SPINE, 0.04, 0, -tilt * 0.5); set(Q, CHEST, 0.06, 0, 0); set(Q, NECK, -r.recline * 0.5, 0.16 * sin(t * 0.45 + seed) + steer * 0.25, 0); set(Q, HEAD, -r.recline * 0.3, 0, 0)
      forward()
      step(1, 0.14, r.floor, r.feet, 0.12, 0, 0.3); step(-1, -0.12, r.floor, r.feet + 0.04 * min(1, speed), -0.08, 0, 0.25)
      if (!drive) lap()
      else {
        leanTo((k) => wheelSpot(k, r.wheel, -steer))
        for (const k of both) wheelGrip(k, r.wheel, -steer)
      }
    }
  }
  // Both palms into somebody's chest and back again, over whatever the legs are doing.
  function thrust(age) {
    const u = age < 0.12 ? smooth(age, 0, 0.12) : 1 - smooth(age, 0.12, 0.5)
    if (u <= 0) return
    if (v < 0.3) { plant(); H[1] -= 0.035 * u * tall; H[2] += 0.09 * u * tall; keep() } // their weight goes into it
    B.set(Q)
    swing(Q, SPINE, 0.24, 0, 0); swing(Q, NECK, -0.14, 0, 0)
    forward()
    for (const k of both) { arm(k, k * 0.15, shoulderY - 0.14, 0.66 * tall, 1, -0.7, -0.3); hand(k, k * 0.1, 0.9, 0.4, -k, 0, 0); curl(k, 0.12, 0.1) }
    mixInto(Q, B, 0, Q, 0, u, upper)
  }
  function lap(height = 0.115) { // hands resting on the thighs
    forward()
    for (const k of both) {
      const h = HIP[k] * 3, n = KNEE[k] * 3, x = P[h] * 0.35 + P[n] * 0.65, y = P[h + 1] * 0.35 + P[n + 1] * 0.65, z = P[h + 2] * 0.35 + P[n + 2] * 0.65
      arm(k, x, y + height, z - 0.06, 1, -0.3, -0.6); hand(k, -k * 0.2, -0.12, 1, -k, 0.15, 0); curl(k, 0.2)
    }
  }

  const X = across, S = shoulderY
  // What the passers-by's poses (npc-gestures.js) are drawn with.
  const kit = {
    bone: { HIPS, SPINE, CHEST, NECK, HEAD, CLAVICLE, HIP, KNEE }, H, X, S, waist, tall, leg,
    swing: (b, x, y, z) => swing(Q, b, x, y, z), forward, plant, keep, step, lay, arm, hand, curl,
    rest: (k) => world.subarray(ANKLE[k] * 3, ANKLE[k] * 3 + 3), wrist: (k, most) => within(WRIST[k], most),
    thumbWay: (k) => { turn(v3, W, ELBOW[k] * 4, 0, 0, 1); return v3 }, // before any roll of the forearm
    at: (b) => [P[b * 3], P[b * 3 + 1], P[b * 3 + 2]],
    thumb: (k, press) => swing(Q, THUMB[k], -0.16 * press, 0, -k * 0.1 * press),
  }
  function draw(pose, e, moving, sitting) {
    if (moving) { B.set(Q); BH.set(H) }
    pose.draw(kit, e, busier, sitting)
    if (!moving) return
    for (let b = 0; b < N * 4; b++) if (!upper[b >> 2]) Q[b] = B[b]
    H.set(BH)
  }
  // Emotes 3, 5, 6 and 7, drawn over the idle with the feet left where they stand.
  function gesture(emote, look, t) {
    plant()
    const bob = sin(t * 7), u = sin(t * PI * 2 * 1.15)
    if (emote === 3) { // fork held high, pumping; other fist on the hip
      const p = 0.035 * max(0, u)
      H[1] -= 0.015 + 0.02 * (0.5 - 0.5 * u); swing(Q, HIPS, 0, -0.08, -0.03); swing(Q, CHEST, -0.07, 0.14, 0.06); swing(Q, NECK, -0.12, 0.1, -0.05)
      keep(); forward()
      arm(1, X + 0.13, S + 0.33 + p * 2.2, 0.13, 1, -0.6, -0.1); hand(1, 0.04, 1, 0.06, -0.92, 0.05, 0.35); curl(1, 0, 1.25)
      arm(-1, -0.235, waist + 0.07, 0.035, 1, 0, -0.5); hand(-1, 0.75, -0.3, 0.6, 0.3, 0.2, -1); curl(-1, 0.75)
    } else if (emote === 4) { // the big I-don't-know: shoulders to the ears, palms to the sky, head over
      const a = t % 2.6, u = smooth(a, 0.08, 0.45) * (1 - smooth(a, 2.1, 2.55)), hop = max(0, sin((a - 0.9) * 9)) * (a > 0.9 && a < 1.6 ? 1 : 0)
      H[1] -= 0.02 * u; swing(Q, SPINE, -0.04 * u, 0, 0); swing(Q, CHEST, -0.07 * u, 0, 0); swing(Q, NECK, 0.04 * u, 0, 0.17 * u); swing(Q, HEAD, -0.05 * u, 0.1 * u * sin(a * 2.4), 0.12 * u)
      for (const k of both) swing(Q, CLAVICLE[k], 0, 0, k * (0.3 + 0.16 * hop) * u)
      keep(); forward()
      for (const k of both) {
        arm(k, k * (X - 0.01 + 0.035 * u), waist - 0.04 + (0.24 + 0.05 * hop) * u, 0.05 + 0.22 * u, 0.12, -0.5, -1) // elbows in, forearms out
        hand(k, k * 0.65, -1 + u * 1.05, 0.7 * u + 0.05, k * 0.7 * u, 0, 1 - 1.7 * u); curl(k, 0.14, 0)
      }
    } else if (emote === 5) { // hand over the eyes, slow shake
      const d = smooth(t, 0.05, 0.45), n = 0.13 * sin(t * 4.2) * smooth(t, 0.5, 0.9)
      H[1] -= 0.02 * d; swing(Q, SPINE, 0.1 * d, 0, 0); swing(Q, CHEST, 0.12 * d, 0, 0); swing(Q, NECK, 0.2 * d, n * 0.5, 0); swing(Q, HEAD, 0.24 * d, n, 0.05)
      keep(); forward()
      // The palm meets the brow, wherever the head has got to.
      turn(v3, W, HEAD * 4, 0.062, 0.028, 0.142)
      const h = HEAD * 3, x = P[h] + v3[0], y = P[h + 1] + v3[1], z = P[h + 2] + v3[2]
      arm(1, x, y, z, 0.7, -1, 0.35)
      turn(v3, W, HEAD * 4, -0.78, 0.62, 0); const ax = v3[0], ay = v3[1], az = v3[2]
      turn(v3, W, HEAD * 4, 0.6, 0.78, 0.05); hand(1, ax, ay, az, v3[0], v3[1], v3[2]); curl(1, 0.08, 0.1)
      arm(-1, 0.03, S - 0.33, 0.2, 1, -0.7, -0.2); hand(-1, 1, 0.12, 0.05, 0, 1, 0.15); curl(-1, 0.25)
    } else if (emote === 6) { // both arms make one big heart overhead
      const beat = max(0, sin(t * 8)) * 0.02
      H[1] -= 0.012; H[0] += 0.02 * u; swing(Q, HIPS, 0, 0, 0.03 * u); swing(Q, SPINE, 0, 0, -0.05 * u); swing(Q, CHEST, -0.05, 0, -0.03 * u); swing(Q, NECK, 0.02, 0, 0.12 * u)
      for (const k of both) swing(Q, CLAVICLE[k], 0, 0, k * 0.3)
      keep(); forward()
      for (const k of both) {
        const c = P[HEAD * 3]
        arm(k, c + k * (0.125 + beat), P[HEAD * 3 + 1] + 0.335 + beat, P[HEAD * 3 + 2] + 0.03, 1, 0.25, 0.1)
        hand(k, -k * 0.86, -0.36, 0.06, 0.0, 0.1, 1); curl(k, 0.3, 0)
      }
    } else signature(look, t, bob, u)
  }
  function signature(look, t, bob, u) {
    if (look === 0) { // Lunar slide: one flat foot glides back while the other is up on its toes
      const c = t * 1.05, a = c - floor(c), n = floor(c) % 2 ? -1 : 1, g = a * a * (3 - 2 * a)
      upright()
      H[1] = -0.05 - 0.012 * sin(a * PI); H[2] = -0.05
      set(Q, HIPS, 0.05, n * 0.14 * (1 - 2 * g), 0); set(Q, SPINE, 0.1, 0, 0); set(Q, CHEST, 0.05, n * -0.16 * (1 - 2 * g), 0); set(Q, NECK, 0.14 + 0.06 * sin(a * PI), 0, 0)
      forward()
      step(n, n * 0.09, 0, 0.17 - 0.36 * g, n * 0.08, 0.02 + 0.5 * smooth(a, 0.86, 1)); step(-n, -n * 0.09, 0, -0.19 + 0.36 * g, -n * 0.08, 0.52 * (1 - smooth(a, 0.86, 1)))
      const h = HEAD * 3
      turn(v3, W, HEAD * 4, 0.1, 0.085, 0.13); arm(1, P[h] + v3[0] + 0.05, P[h + 1] + v3[1] - 0.02, P[h + 2] + v3[2], 1, -0.5, 0.2); hand(1, -0.75, 0.5, 0.25, -0.3, -0.2, -1); curl(1, 0.45, 0.4)
      arm(-1, -X - 0.12, waist + 0.05, 0.05 + n * 0.16 * (1 - 2 * g), 1, 0, -1); hand(-1, -0.45, -0.7, 0.45, 0.2, 0.2, 1); curl(-1, 0.05, 0)
    } else if (look === 1) { // Hype conductor: raise the roof, knees on the beat, one side then the other
      const push = 0.5 + 0.5 * sin(t * 8.4)
      H[1] -= 0.075 * (1 - push) + 0.01; swing(Q, HIPS, 0, 0.16 * u, 0.04 * u); swing(Q, SPINE, -0.04, 0, 0.09 * u); swing(Q, CHEST, -0.08, 0, 0.06 * u); swing(Q, NECK, 0.14 * (1 - push) - 0.08, 0.22 * u, 0)
      for (const k of both) swing(Q, CLAVICLE[k], 0, 0, k * (0.16 + 0.16 * push))
      keep(); forward()
      for (const k of both) {
        arm(k, k * (X + 0.16 - 0.05 * push), S - 0.01 + 0.28 * push + 0.09 * k * u, 0.13, 1, -0.8, -0.1)
        hand(k, k * 0.85, 0.08, -0.45, -k * 0.47, 0, -0.88); curl(k, 0.08, 0) // palms to the sky
      }
    } else if (look === 2) { // Double flex, squeezed on the beat
      const f = smooth(0.5 + 0.5 * sin(t * 6.3), 0.15, 0.85)
      H[1] -= 0.02 + 0.035 * f; swing(Q, SPINE, -0.05 - 0.04 * f, 0.07 * u, 0); swing(Q, CHEST, -0.1 - 0.09 * f, 0.09 * u, 0); swing(Q, NECK, 0.08 * f, 0.42 * u, 0)
      for (const k of both) swing(Q, CLAVICLE[k], 0, 0, k * (0.1 + 0.12 * f))
      keep(); forward()
      for (const k of both) {
        arm(k, k * (X + 0.15 - 0.1 * f), S + 0.18 + 0.07 * f, 0.02 + 0.04 * f, 1, 0.12, 0.02)
        hand(k, -k * (0.35 + 0.6 * f), 0.85 - 0.3 * f, 0.02, 0, 0.0, 1); curl(k, 0.85 + 0.15 * f, 1)
      }
    } else if (look === 3) { // Brain reboot: both hands clamp the head while it glitches
      const j = 0.05 * sin(t * 23) * (sin(t * 5) > 0.2 ? 1 : 0.2)
      H[1] -= 0.05; swing(Q, SPINE, 0.12, 0, 0); swing(Q, CHEST, 0.1, 0, 0.02 * bob); swing(Q, NECK, 0.1 + 0.08 * bob, j, j); swing(Q, HEAD, 0.08, 0, j * 1.5)
      for (const k of both) swing(Q, CLAVICLE[k], 0, 0, k * 0.16)
      keep(); forward()
      for (const k of both) {
        turn(v3, W, HEAD * 4, k * 0.108, 0.045, 0.05)
        arm(k, P[HEAD * 3] + v3[0], P[HEAD * 3 + 1] + v3[1], P[HEAD * 3 + 2] + v3[2], 1, -0.25, 0.35)
        turn(v3, W, HEAD * 4, -k * 0.12, 0.93, -0.36); hand(k, v3[0], v3[1], v3[2], 0, -0.36, -0.93); curl(k, 0.18, 0)
      }
    } else if (look === 4) { // Motion carried: a gavel comes down hard, the other hand on the hip
      const c = (t * 1.15) % 1, y = c < 0.52 ? smooth(c, 0, 0.45) : 1 - smooth(c, 0.52, 0.72)
      const hit = smooth(c, 0.64, 0.74) * (1 - smooth(c, 0.78, 0.98))
      H[1] -= 0.012 + 0.045 * hit; swing(Q, HIPS, 0, -0.1, 0); swing(Q, SPINE, 0.1 * hit - 0.05 * y, 0.08, 0); swing(Q, CHEST, 0.08 * hit - 0.06 * y, 0.14 * y, 0); swing(Q, NECK, 0.14 * hit - 0.07 * y, -0.05, 0)
      keep(); forward()
      arm(1, 0.1 + (X - 0.04) * y, waist + 0.1 + (S + 0.12 - waist) * y, 0.4 - 0.26 * y, 0.9, -0.8, -0.1)
      hand(1, -0.15, 0.95 * y - 0.05, 1 - 0.8 * y, -0.2, 1 - 0.9 * y, -0.9 * y); curl(1, 0.92, 0.9)
      arm(-1, -0.235, waist + 0.07, 0.035, 1, 0, -0.5); hand(-1, 0.75, -0.3, 0.6, 0.3, 0.2, -1); curl(-1, 0.7)
    } else { // Handlebar lean: an invisible scooter, thrown from side to side
      const s = sin(t * 3.4)
      upright()
      H[1] = -0.15 - 0.02 * abs(s); H[2] = -0.09; H[0] = 0.07 * s
      set(Q, HIPS, 0.1, 0.1 * s, -0.12 * s); set(Q, SPINE, 0.2, 0, -0.12 * s); set(Q, CHEST, 0.12, 0.1 * s, -0.06 * s); set(Q, NECK, -0.26, 0.1 * s, 0.2 * s)
      forward()
      step(1, 0.13, 0, 0.13, 0.15, 0, 0.3); step(-1, -0.12, 0, -0.2, -0.3, 0.28, 0.3)
      for (const k of both) { const y = -k * s * 0.06; arm(k, H[0] * 1.4 + k * 0.23 + 0.03 * s, S - 0.34 + y, 0.33 + k * s * 0.05, 1, -0.6, -0.3); hand(k, -k * 0.1, -0.3, 1, -k, -s * 0.3, 0); curl(k, 0.8, 0.8) }
    }
  }
  // Two dances drawn with a hard beat, two to the second, so they read at a glance from the front.
  const dances = {
    // Step and clap overhead: the weight crosses over and the other heel taps in.
    clap(t) {
      const b = t * 2, n = floor(b), a = b - n, now = n % 2 ? -1 : 1
      const x = now * (1 - 2 * smooth(a, 0.35, 1)), shut = (0.5 + 0.5 * cos(a * PI * 2)) ** 3
      upright()
      H[0] = 0.085 * x * tall; H[1] = -(0.04 + 0.075 * shut) * tall
      set(Q, HIPS, 0, 0.1 * x, 0.06 * x); set(Q, SPINE, -0.03, 0.05 * x, -0.1 * x); set(Q, CHEST, -0.07 * shut, 0.08 * x, -0.06 * x); set(Q, NECK, 0.16 * shut - 0.06, -0.1 * x, 0.08 * x)
      for (const k of both) set(Q, CLAVICLE[k], 0, 0, k * (0.08 + 0.22 * shut))
      forward()
      for (const k of both) {
        const free = (1 - k * x) / 2 // 0 under the weight, 1 for the foot that taps
        step(k, k * (0.23 - 0.11 * free) * tall, 0, 0.02, k * 0.14, 0.6 * free, 0.22)
        arm(k, H[0] + k * (0.035 + (X + 0.28) * (1 - shut)), S + 0.08 + 0.36 * shut, 0.1 + 0.03 * shut, 1, -0.55 - 0.3 * shut, -0.1)
        hand(k, k * (0.75 - 1.05 * shut), 0.66 + 0.3 * shut, 0.05, -k, 0, 0.15); curl(k, 0.06, 0.1)
      }
    },
    // One arm flexes and the other punches across, changing on every beat.
    flex(t) {
      const b = t * 2, n = floor(b), a = b - n, side = n % 2 ? -1 : 1, m = smooth(a, 0, 0.3)
      const hit = smooth(a, 0.06, 0.3) * (1 - smooth(a, 0.55, 0.98))
      // Both ends are posed and the joints turned from one to the other: an arm aimed along the
      // way between them would flip at the elbow.
      flexed(-side, hit); B.set(Q); BH.set(H)
      flexed(side, hit); mixInto(Q, B, 0, Q, 0, m)
      for (let i = 0; i < 3; i++) H[i] = BH[i] + (H[i] - BH[i]) * m
    },
  }
  function flexed(side, hit) {
    upright()
    H[0] = 0.07 * side * tall; H[1] = -(0.06 + 0.07 * hit) * tall
    set(Q, HIPS, 0, 0.12 * side, 0.04 * side); set(Q, SPINE, 0.05 * hit, 0.08 * side, -0.12 * side); set(Q, CHEST, -0.06, 0.16 * side, -0.07 * side); set(Q, NECK, 0.14 * hit - 0.05, 0.3 * side, 0.05 * side)
    for (const k of both) set(Q, CLAVICLE[k], 0, 0, k * (k === side ? 0.2 : 0.06))
    forward()
    for (const k of both) {
      const up = k === side ? 1 : 0
      step(k, k * 0.24 * tall, 0, 0.02, k * 0.2, 0.35 * (1 - up), 0.3)
      if (up) { arm(k, H[0] + k * (X + 0.2), S + 0.25 + H[1], 0.04, 1, -0.2, 0); hand(k, -k * 0.5, 0.85, 0, 0, 0, 1) }
      else { arm(k, H[0] + k * 0.06, waist + 0.12 + H[1], 0.34, 1, -0.2, -0.35); hand(k, -k * 0.85, -0.1, 0.5, 0, 1, 0) }
      curl(k, 0.95, 1)
    }
  }
  // The wave uses the arms and trunk only, so the feet stay put. The head stays with the person:
  // the recording threw it back.
  function recorded(e) { over(waveClip, (e / waveClip.dur) % 1, 1, belowNeck) }
  function artist(emote, e, walking) {
    const { seconds } = emotes[emote - 1]
    gag(emote, e % seconds, joint, size)
    for (let n = 0; n < joints.length; n++) {
      const b = joints[n][0], r = joints[n][1]
      if (walking && !upper[b]) continue
      if (walking && (b === SPINE || b === CHEST)) continue
      set(Q, b, r.x, r.y, r.z)
    }
    for (let n = 0; n < 4; n++) Q[CLAVICLE[1] * 4 + n] = Q[CLAVICLE[-1] * 4 + n] = n === 3 ? 1 : 0
    for (const k of both) curl(k, joint.curl[k > 0 ? 0 : 1])
    if (walking) return
    H[0] = joint.hips.px; H[1] = joint.hips.py; H[2] = joint.hips.pz
    set(Q, HEAD, 0, 0, 0); set(Q, TOE[1], 0, 0, 0); set(Q, TOE[-1], 0, 0, 0)
  }
  function tuck(lift) {
    // Legs reach for the ground well before they meet it.
    const rising = lift > liftWas, u = clamp(lift / 0.6, 0, 1), f = smooth(lift, 0, rising ? 0.3 : 0.45), dir = rising ? 1 : 0.7
    upright()
    // Blended over the stride, so a running jump keeps its legs.
    B.set(Q)
    set(B, SPINE, 0.1 + 0.12 * u, 0, 0); set(B, NECK, -0.12, 0, 0)
    for (const k of both) {
      const lead = k > 0 ? 1 : 0.62
      set(B, HIP[k], -(0.25 + 1.0 * u) * lead * dir, 0, k * 0.07); set(B, KNEE[k], 0.35 + 1.25 * u * (k > 0 ? 1 : 0.9), 0, 0); set(B, ANKLE[k], 0.5 - 0.25 * u, 0, 0)
      set(B, SHOULDER[k], (k > 0 ? 0.18 : -0.42) * (0.4 + 0.6 * u), 0, k * (0.16 + 0.3 * u)); set(B, ELBOW[k], -0.45 - 0.35 * u, 0, 0)
    }
    return f
  }

  // Film timing on top of the recorded movement: hips drop into each step and the chest turns against
  // them, the head arrives late, a standing person settles from one leg to the other, and every
  // gesture starts with a small dip.
  let turned = 0, settle = 0
  function film(t, dt, jog, moving, emote, e, spin) {
    turned += (clamp(spin * 0.09, -0.3, 0.3) - turned) * (1 - exp(-dt * 6))
    // The recorded hands are spread for tracking. Let the fingers relax at
    // the bottom of each swing and close a little on the way into a run.
    if (!emote) for (const k of both) {
      const swingPhase = moving ? k * sin(phase * PI * 2 - 0.5) : 0.25 * sin(t * 1.75 + seed + k)
      curl(k, 0.17 + 0.05 * slack[k] + 0.32 * jog + 0.04 * swingPhase, 0.1 + 0.42 * jog)
      swing(Q, WRIST[k], 0.055 * swingPhase, 0, 0)
    }
    plant()
    if (moving) {
      const a = phase * PI * 2, u = min(1, v / (0.9 * tall)) * (1 - 0.45 * jog), side = cos(a), drop = 0.5 + 0.5 * cos(a * 2), late = cos(a * 2 - 1.1)
      H[1] -= (0.016 * drop + 0.004) * u * tall
      H[0] += 0.014 * sin(a) * u
      swing(Q, HIPS, 0, 0.07 * side * u, 0.05 * sin(a) * u)
      keep()
      swing(Q, SPINE, 0.015 * u, -0.06 * side * u, -0.055 * sin(a) * u)
      swing(Q, CHEST, 0.02 * late * u, -0.11 * side * u, -0.02 * sin(a) * u)
      swing(Q, NECK, -0.035 * late * u, 0.08 * side * u + turned, 0.045 * sin(a - 0.7) * u)
      if (!emote) for (const k of both) { swing(Q, SHOULDER[k], 0.068 * side * k * u * (1 - jog), 0, k * 0.03 * u); swing(Q, ELBOW[k], -0.1 * u * (1 - jog), 0, 0) }
      settle = 0
    } else {
      const s = clamp(sin(t * 0.52 + seed) * 2.4, -1, 1), w = s * (1.5 - 0.5 * s * s), late = clamp(sin(t * 0.52 + seed - 0.22) * 2.4, -1, 1)
      settle += ((emote ? 0.35 : 1) - settle) * (1 - exp(-dt * 3))
      const dip = emote && e < 0.42 ? sin(e / 0.42 * PI) : 0
      H[0] += 0.022 * w * settle * tall; H[1] -= (0.008 + 0.055 * dip) * tall
      swing(Q, HIPS, 0, 0.05 * w * settle, 0.05 * w * settle)
      keep()
      swing(Q, SPINE, 0.09 * dip, 0, -0.06 * w * settle)
      swing(Q, CHEST, 0.05 * dip, -0.05 * w * settle, -0.03 * w * settle)
      swing(Q, NECK, -0.07 * dip, turned, 0.038 * late * settle)
    }
  }

  function write() {
    for (let b = 0; b < N; b++) list[b].quaternion.set(cur[b * 4], cur[b * 4 + 1], cur[b * 4 + 2], cur[b * 4 + 3])
    list[HIPS].position.set(rest[0] + shown[0], rest[1] + shown[1], rest[2] + shown[2])
  }

  function update(t, state) {
    const detail = state.detail ?? options.detail ?? 0, every = detail === 0 ? 1 : detail === 1 ? 2 : 5
    if (last !== undefined && t >= last && frame++ % every && t - last < 0.3) return write()
    const dt = last === undefined ? 1 / 60 : clamp(t - last, 0, 0.3), first = last === undefined
    last = t
    // Knocked over, and how long ago; or doing the knocking. Both set by the view, like a pose.
    const fallen = root.userData.fall ?? root.parent?.userData.fall ?? null
    const way = state.speed < 0 ? -1 : 1, speed = abs(state.speed || 0), mode = fallen ? 0 : state.mode || 0
    const shoving = mode || fallen ? null : root.userData.shove ?? root.parent?.userData.shove ?? null
    const sitting = !!state.sitting && !mode && !fallen, lift = mode || sitting || fallen ? 0 : state.lift || 0
    const look = clamp(state.look ?? options.look ?? 0, 0, 5), s = styles[clamp(state.style ?? options.style ?? look, 0, 5)]
    let emote = state.cheer ? 99 : state.emote || 0
    if (mode || sitting || lift || fallen || !((emote >= 1 && emote <= emotes.length) || emote === 99) || (emote >= 8 && emote < 99 && speed > 2.56)) emote = 0
    // A passer-by's pose, set by the view on the person or on the wrapper around a stand-in.
    const posing = mode || emote || fallen ? 0 : (root.userData.pose ?? root.parent?.userData.pose ?? 0), pose = poses[posing]
    const grip = mode || sitting || fallen ? '' : state.hands || ''
    let switched = (posing !== poseWas || grip !== handsWas) && last !== undefined
    let easing = grip !== handsWas ? 0.28 : (poses[posing] || poses[poseWas])?.ease
    handsWas = grip
    if (posing !== poseWas) { poseAt = t; poseWas = posing }

    // Turning speed comes from where the person was facing in the frames already drawn.
    const m = root.matrixWorld.elements, yaw = atan2(m[8], m[10])
    let spin = state.turn ?? (yawWas === undefined || dt < 1e-4 ? 0 : atan2(sin(yaw - yawWas), cos(yaw - yawWas)) / dt)
    yawWas = yaw
    if (abs(spin) > 12) spin = 0
    lean += (clamp(spin * max(speed, mode ? 2 : 0) * 0.045, -0.24, 0.24) - lean) * (1 - exp(-dt * 7))
    const gap = speed - v
    v += gap * (1 - exp(-dt * (gap > 0 ? 9 : 11)))
    if (v < 0.02 && !speed) v = 0
    push += (clamp(gap * 0.09, -0.16, 0.2) - push) * (1 - exp(-dt * 14))

    const moving = v > 0.06 || speed > 0.06
    if (v < 0.25 && speed > 0.25 && !movingWas) phase = 0.12 // set off on the left foot
    if (grip && !switched && moving !== movingWas) { switched = true; easing = 0.28 }
    movingWas = moving
    texting += ((state.phone || posing === npcPose.check ? 1 : 0) - texting) * (1 - exp(-dt * 4))
    const bench = sitting && state.sitting !== 'grass'
    if (bench !== seated) { if (!first) { if (bench) satAt = t; else rose = t } seated = bench }
    if (emote !== emoteWas) { began = t; emoteWas = emote }
    if (liftWas > 0 && !lift) landed = t
    // What the person is busy with, as a number: 1 on foot, 2 in the air, 3 seated, then rides and emotes.
    const now = fallen ? 5 : mode ? 10 + mode : sitting ? (state.sitting === 'grass' ? 4 : 3) : emote ? 20 + emote * 2 + (moving ? 1 : 0) : lift ? 2 : 1
    const change = now !== key && !(first || dt > 0.25 || (!key))
    const hop = (now === 2 && key === 1) || (now === 1 && key === 2)
    const was = key
    key = now
    air = lift

    let jog = 0, floorY = 0, ground = true, rising = false
    standing = false
    const e = t - began
    if (fallen) { upright(); tumble(kit, fallen); ground = false }
    else if (mode) { ride(t, dt, mode, speed, state); ground = false }
    else if (sitting) { sit(t, state.sitting === 'grass'); ground = false }
    else if (emote === 2 || emote === 99) {
      const c = emote === 2 ? clips[s.dance] : clips.cheer
      if (c) {
        read(c, (e / c.dur) % 1, Q, H)
        for (const k of both) curl(k, 0.2, 0.15) // the recorded hands are spread for tracking
        for (let n = 0; n < 3; n++) H[n] *= leg
      } else dances[s.dance](e)
      if (moving) { danced.set(Q); walk(t, dt, speed, s); for (let n = 0; n < 3; n++) H[n] *= leg; mixInto(Q, Q, 0, danced, 0, 1, upper) } // walk uses B itself
    } else {
      if (moving) jog = walk(t, dt, speed, s, way)
      else idle(t)
      chat += ((state.talk && !emote ? 1 : 0) - chat) * (1 - exp(-dt * 4))
      if (chat > 0.01) over(talkClip, ((t + seed) / talkClip.dur) % 1, chat * (moving ? 0.35 : 0.85), upper)
      // Getting up: forward off the seat, then straight, over feet that stay where they are.
      const up = (t - rose) / STAND
      if (up < 1 && !moving && !emote) {
        const u = 1 - smooth(up, 0.6, 1), end = (upClip.n - 1) * 3, low = (seatHeight + pad - waist) / leg
        plant()
        read(upClip, up, B, BH)
        mixInto(Q, Q, 0, B, 0, u)
        H[0] += (BH[0] - H[0]) * u
        H[1] += (BH[1] * low / upClip.hips[1] - H[1]) * u
        H[2] += ((BH[2] / upClip.hips[end + 2] - 1) * BACK / leg - H[2]) * u
        rising = true
      }
      for (let n = 0; n < 3; n++) H[n] *= leg
      if (rising) keep()
      flavour(s, 1 - 0.6 * jog, moving)
      if (emote === 1) recorded(e)
      else if (emote > 7) { artist(emote, e, moving); ground = false }
      else if (emote) {
        if (moving) { // the legs keep walking and the arms do the talking
          B.set(Q); BH.set(H); gesture(emote, look, e)
          for (let b = 0; b < N * 4; b++) if (!upper[b >> 2]) Q[b] = B[b]
          H.set(BH)
        } else gesture(emote, look, e)
      }
      if (!lift && emote < 8) film(t, dt, jog, moving, emote, e, spin)
      if (lift) {
        const keepH0 = H[0], keepH1 = H[1], keepH2 = H[2]
        cur0.set(Q); const f = tuck(lift)
        mixInto(Q, cur0, 0, B, 0, f * (1 - 0.35 * jog))
        H[0] = keepH0; H[1] = keepH1 * (1 - f); H[2] = keepH2; floorY = -lift
      }
      const l = t - landed
      if (l < 0.34 && !lift) { // land with soft knees
        const q = sin(smooth(l, 0, 0.34) * PI) * (1 - 0.55 * smooth(v, 0.5, 3))
        if (!moving) plant()
        H[1] -= 0.13 * q * tall; swing(Q, SPINE, 0.24 * q, 0, 0); swing(Q, NECK, -0.16 * q, 0, 0)
        for (const k of both) swing(Q, SHOULDER[k], 0.1 * q, 0, k * 0.28 * q)
        if (!moving) keep()
      }
    }
    liftWas = lift
    if (pose) draw(pose, t - poseAt, moving && !sitting, sitting)
    if (grip) {
      if (moving) { B.set(Q); BH.set(H) }
      handle(grip, t, root.userData.far ?? root.parent?.userData.far ?? 0.7, moving)
      if (moving) { for (let b = 0; b < N * 4; b++) if (!upper[b >> 2]) Q[b] = B[b]; H.set(BH) }
    }
    if (shoving != null) thrust(shoving)
    if (texting > 0.5 && posing !== npcPose.check) kit.thumb(-1, max(0, sin((t + seed) * 9)) * (sin((t + seed) * 1.3) > -0.3 ? 1 : 0))

    // The eyes lead and the head follows: towards whoever is talking, or where the camera looks.
    const gaze = !mode && !emote && !grip && !fallen && !pose?.away && state.gaze
    gazeYaw += ((gaze ? clamp(gaze.yaw, -1.1, 1.1) : 0) - gazeYaw) * (1 - exp(-dt * 5))
    gazePitch += ((gaze ? clamp(gaze.pitch, -0.35, 0.35) : 0) - gazePitch) * (1 - exp(-dt * 5))
    if (abs(gazeYaw) + abs(gazePitch) > 0.005) {
      swing(Q, CHEST, 0, gazeYaw * 0.12, 0); swing(Q, NECK, gazePitch * 0.4, gazeYaw * 0.36, 0); swing(Q, HEAD, gazePitch * 0.6, gazeYaw * 0.44, 0)
    }

    // A new activity starts from the pose on screen: carry the difference and let it die away.
    let snap = false
    if (now === was && emote > 7 && emote < 99 && dt < 0.05) // a drawn arm can flip over in one frame when it passes its elbow's pole
      for (let b = 0; b < N * 4; b += 4) if (upper[b >> 2] && abs(Q[b] * drawn[b] + Q[b + 1] * drawn[b + 1] + Q[b + 2] * drawn[b + 2] + Q[b + 3] * drawn[b + 3]) < 0.88) snap = true
    drawn.set(Q)
    if (change || snap || switched) {
      span = now === 5 ? 0.14 : snap ? 0.13 : hop ? 0.12 : switched && !change ? easing : now === 4 || was === 4 ? 0.63 : mode || sitting ? 0.4 : was > 20 ? 0.42 : 0.3; fade = 1
      for (let b = 0; b < N * 4; b += 4) {
        invmul(off, b, Q, b, cur, b)
        if (off[b + 3] < 0) for (let n = 0; n < 4; n++) off[b + n] *= -1
      }
      for (let n = 0; n < 3; n++) offH[n] = curH[n] - H[n]
    }
    if (fade > 0) {
      const f = fade * fade * (3 - 2 * fade)
      for (let b = 0; b < N * 4; b += 4) {
        // By angle, not by mixing: half turns must unwind evenly.
        const w = min(1, off[b + 3]), l = sqrt(1 - w * w), h = acos(w) * f, r = l > 1e-4 ? sin(h) / l : f
        a4[0] = off[b] * r; a4[1] = off[b + 1] * r; a4[2] = off[b + 2] * r; a4[3] = cos(h)
        mul(Q, b, Q, b, a4, 0)
      }
      for (let n = 0; n < 3; n++) H[n] += offH[n] * f
      fade = max(0, fade - dt / span)
    }
    hang(first ? 1 : dt, now === 1 && !pose?.own && !grip, s, moving)
    // Soles meet the ground: never below it, and not above it either unless running or airborne.
    if (ground || fade > 0) {
      forward()
      const low = lowest() - floorY
      if (low < 0) H[1] -= low
      else if (ground && !lift) H[1] -= low * (1 - jog)
    }
    if (now === 1 && moving && way > 0) { forward(); clearance(jog) }
    // On foot, walking or not: emotes only move the arms then.
    if ((now === 1 || (emote && moving)) && every === 1) footing(dt, speed, v < 0.35)
    else holding = false
    // Slopes and steps: each foot finds its own height and the hips come down to the lower one.
    const under = !mode && !sitting && !lift && state.ground
    const fall = under && state.slope
    if (under && (abs(under[0]) > 0.004 || abs(under[1]) > 0.004 || (fall && abs(fall[0]) + abs(fall[1]) > 0.01))) {
      forward()
      const drop = min(0, under[0], under[1])
      for (const k of both) {
        const a = ANKLE[k], o = k > 0 ? 0 : 8
        for (let n = 0; n < 3; n++) feet[o + n] = P[a * 3 + n]
        for (let n = 0; n < 4; n++) feet[o + 3 + n] = W[a * 4 + n]
        feet[o + 1] += under[k > 0 ? 0 : 1]
        if (fall) { euler(a4, -atan2(fall[0], 1), 0, atan2(fall[1], 1)); mul(feet, o + 3, a4, 0, feet, o + 3) }
      }
      H[1] += drop
      forward()
      for (const k of both) reset(k)
    }
    cur.set(Q); curH.set(H); shown.set(H)
    write()
  }
  return { update, size, get phase() { return phase }, get pace() { return v }, get onPhone() { return texting > 0.6 || standing && fidget === 'phone' && last > glance + 0.4 && last < glance + clips['phone' + cast].dur * 2 - 0.5 } }
}
