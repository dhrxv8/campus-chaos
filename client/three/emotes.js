import * as T from 'three'
import { emotes } from '../core/emotes.js'
// Gags are drawn as whole-body stances and the joints are solved from them, so planted feet
// stay planted and hands land where they are aimed.
//
// A stance lists only what differs from standing idle:
//   p  pelvis offset in metres     r  pelvis rotation     s, c, n  spine, chest, neck rotation
//   A, B    hands on side 1 and -1: [outward, height, forward] in the chest's own space
//   Ae, Be  direction the elbow points     Aw, Bw  wrist rotation
//   Ah, Bh  how closed that hand is, 0 flat to 1 fist
//   Af, Bf  feet: [outward, height, forward, pitch], turned with the pelvis yaw. Positive pitch
//           stands on the toes. Height is that of the lowest part of the sole.
// The pelvis is lowered by itself when a foot would be out of reach.
export const names = ['hips', 'spine', 'chest', 'neck', ...[1, -1].flatMap((k) => ['shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'].map((n) => n + k))]
export const joints = () => Object.fromEntries(names.map((n) => [n, n === 'hips' ? { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0 } : { x: 0, y: 0, z: 0 }]))
// Measurements in metres. Stances are drawn for this body and scaled to others, so a rig with
// different limbs passes its own to pose() and apply(). `knee` is how far the knee sits forward,
// `sole` the drop from ankle to ground, `fore` runs from the elbow to the middle of the hand.
export const first = { waist: 0.925, hip: 0.092, thigh: 0.416, shin: 0.42, knee: 0.008, sole: 0.087, toe: 0.174, heel: -0.088, half: 0.073, across: 0.215, shoulder: 1.411, upper: 0.307, fore: 0.333 }
let body = first
const rest = {
  p: [0, 0, 0], r: [0, 0, 0], s: [0, 0, 0], c: [0, 0, 0], n: [0, 0, 0],
  A: [0.281, 0.802, 0.16], Ae: [0.1, 0, -1], Aw: [0, 0, 0], Af: [0.135, 0, 0, 0], Ah: [0.22],
  B: [0.281, 0.802, 0.16], Be: [0.1, 0, -1], Bw: [0, 0, 0], Bf: [0.135, 0, 0, 0], Bh: [0.22],
}
const { sin, cos, abs, min, max, PI, floor } = Math
const wave = (t, hz) => sin(t * hz * PI * 2)
const smooth = (a, b, t) => { const f = min(1, max(0, (t - a) / (b - a))); return f * f * (3 - 2 * f) }
// Rises over [a, a+i], holds, and is gone by b.
const during = (t, a, b, i = 0.15) => smooth(a, a + i, t) * (1 - smooth(b - i, b, t))
const eases = {
  smooth: (f) => f * f * (3 - 2 * f),
  // Overshoots by about a tenth, then settles.
  snap: (f) => 1 + 2.7 * (f - 1) ** 3 + 1.7 * (f - 1) ** 2,
  fall: (f) => f * f,
  linear: (f) => f,
}
// Keys are [time, stance, ease]. A key without a stance holds the one before it.
function play(t, keys) {
  let n = keys.findIndex((k) => k[0] > t)
  if (n < 0) n = keys.length - 1
  const at = (i) => { while (i > 0 && !keys[i][1]) i--; return { ...rest, ...keys[i][1] } }
  const a = at(n - 1), b = at(n), [t0] = keys[n - 1], [t1, , ease = 'smooth'] = keys[n]
  const f = eases[ease](min(1, max(0, (t - t0) / (t1 - t0)))), out = {}
  for (const k in rest) out[k] = a[k].map((v, i) => v + (b[k][i] - v) * f)
  return out
}
const both = (hand, elbow = [1, 0, -0.4], wrist = [0, 0, 0]) => ({ A: hand, B: hand, Ae: elbow, Be: elbow, Aw: wrist, Bw: wrist })
const feet = (...f) => ({ Af: [...f, 0, 0, 0].slice(0, 4), Bf: [...f, 0, 0, 0].slice(0, 4) })
const onHip = [0.27, 1.0, 0.04], out = [1, 0, -0.3]
const hands = (a, b = a) => ({ Ah: [a], Bh: [b] })

const gags = {
  'aura-farm'(t) {
    const low = { ...both([0.3, 0.86, 0.1]), n: [0.42, 0, 0], s: [0.06, 0, 0], p: [0, -0.07, 0], ...feet(0.07) }
    const risen = { ...hands(0.1), ...both([0.62, 1.16, 0.12], [0.3, -0.2, -1], [0, 0, 0.5]), n: [-0.34, 0, 0], s: [-0.09, 0, 0], p: [0, 0.075, 0], Af: [0.05, 0, 0.02, 0.62], Bf: [0.05, 0.03, -0.12, 0.95] }
    const peak = { ...risen, ...both([0.69, 1.38, 0.1], [0.3, -0.4, -1], [0, 0, 0.7]) }
    const q = play(t, [[0, {}], [0.55, low], [0.8], [2.7, risen], [3.6, peak], [4.35], [4.62, { ...both([0.27, 0.8, 0.12]), n: [0.12, 0, 0], p: [0, -0.06, 0], ...feet(0.1) }, 'fall'], [5, {}]])
    // Barely moving. That is the whole joke.
    q.p[1] += 0.012 * during(t, 2.3, 4.4, 0.5) * wave(t, 0.7)
    return q
  },
  'frame-check'(t) {
    const side = { r: [0, 1.32, 0], ...feet(0.17) }
    const wide = (g) => ({ ...side, ...hands(0.9), c: [-0.05 - g * 0.05, -0.55, 0], n: [-0.06, -0.72, 0], ...both([0.3 + g * 0.17, 0.94 + g * 0.14, 0.04], [1, 0.1 + g * 0.35, -0.15]) })
    const jaw = { ...wide(1.9), ...hands(0.45, 0.9), n: [-0.2, -0.82, 0.1], A: [-0.02, 1.57, 0.21], Ae: [1, -0.15, 0.1] }
    const q = play(t, [[0, {}], [0.2, { r: [0, -0.2, 0], p: [0, -0.06, 0], c: [0.08, 0, 0] }], [0.6, { ...side, n: [0, -0.2, 0] }],
      [0.85], [1.0, wide(0.4), 'snap'], [1.3], [1.45, wide(1.2), 'snap'], [1.75], [1.9, wide(2), 'snap'], [2.25],
      [2.6, jaw], [3.3, { ...jaw, n: [-0.27, -1.0, 0.16] }], [3.5], [4, {}]])
    q.Af[1] += 0.07 * during(t, 0.2, 0.5) + 0.06 * during(t, 3.55, 3.85)
    q.Bf[1] += 0.07 * during(t, 0.35, 0.65) + 0.06 * during(t, 3.7, 4)
    return q
  },
  'locked-in'(t) {
    const crack = { ...both([0.03, 1.43, 0.58], [1, 0, 0]), n: [0.12, 0, 0], s: [-0.06, 0, 0] }
    const desk = { ...both([0.17, 1.36, 0.4], [1, 0.1, -0.1]), s: [0.5, 0, 0], c: [0.12, 0, 0], n: [-0.42, 0, 0], p: [0, -0.2, -0.14], ...feet(0.27) }
    const wind = { ...desk, A: [0.3, 1.98, 0.05], Ae: [1, 0, 0.2], s: [0.22, 0.25, 0], n: [-0.22, -0.25, 0] }
    const enter = { ...desk, A: [0.17, 1.24, 0.42], s: [0.64, -0.12, 0], n: [-0.5, 0.12, 0], p: [0, -0.27, -0.16] }
    const q = play(t, [[0, {}], [0.3, crack], [0.5, { ...crack, A: [0.03, 1.43, 0.63], B: [0.03, 1.43, 0.63] }], [0.72, desk, 'snap'], [2.6], [2.82, wind], [3.02], [3.12, enter, 'fall'], [3.45], [4, {}]])
    const type = during(t, 0.72, 2.7, 0.1), key = wave(t, 5)
    q.A[1] += type * 0.13 * max(0, key); q.B[1] += type * 0.13 * max(0, -key)
    q.A[0] += type * 0.07 * wave(t, 1.7); q.B[0] += type * 0.07 * wave(t, 2.3)
    q.c[2] += type * 0.09 * key
    q.n[2] -= type * 0.09 * key // the head never leaves the screen
    q.p[1] += 0.03 * during(t, 3.12, 3.3, 0.06)
    return q
  },
  cooked(t) {
    const floorSit = { p: [0, -0.85, -0.3], ...hands(0.35), ...feet(0.2, 0, 0.36, -0.35) }
    const up = [0.3, 2.0, -0.12]
    const slump = { ...floorSit, s: [0.24, 0, 0.2], c: [0.1, 0, 0.08], n: [0.42, 0, 0.42], B: [0.4, 0.98, 0.16], Be: [1, 0, -0.5], A: [0.3, 2.02, -0.12], Ae: [1, 0, 0] }
    const q = play(t, [[0, {}], [0.4, { s: [-0.12, 0, 0], n: [-0.3, 0, 0], p: [0, 0, 0.02] }],
      [0.62, { p: [0, -0.2, 0], s: [0.3, 0, 0.08], n: [0.35, 0, 0.1], ...both([0.3, 0.84, 0.25]), ...feet(0.16) }, 'fall'],
      [0.95, { p: [0, -0.1, 0], s: [0.16, 0, -0.05], n: [-0.05, 0, 0], ...both([0.34, 0.95, 0.2]), ...feet(0.16) }],
      [1.15, { p: [0.04, -0.4, -0.12], s: [0.4, 0, -0.12], n: [0.3, 0, -0.1], A: [0.4, 1.5, 0.25], Ae: out, B: [0.5, 0.95, 0.1], Be: out, ...feet(0.2) }, 'fall'],
      [1.5],
      [1.75, { ...floorSit, s: [0.12, 0, 0], n: [-0.1, 0, 0], A: up, Ae: [1, 0, 0], B: [0.55, 1.1, 0.1], Be: out }, 'fall'],
      [1.88, { ...floorSit, p: [0, -0.8, -0.3], s: [0.05, 0, 0], n: [-0.25, 0, 0], A: up, Ae: [1, 0, 0], B: [0.55, 1.25, 0.1], Be: out }],
      [2.02, { ...floorSit, s: [0.14, 0, 0], n: [0.1, 0, 0], A: up, Ae: [1, 0, 0], B: [0.45, 1.0, 0.15], Be: out }, 'fall'],
      [2.9, slump], [4.0], [4.2, { ...slump, A: [0.55, 1.5, 0.2], Ae: [1, 0.6, 0] }, 'fall'], [4.45],
      [4.8, { p: [0, -0.4, -0.18], s: [0.4, 0, 0], ...feet(0.18), ...both([0.3, 0.9, 0.3]) }], [5.2, {}]])
    q.A[0] += 0.09 * during(t, 2.9, 4, 0.3) * wave(t, 1.4)
    q.r[2] += 0.05 * during(t, 0.62, 1.7) * wave(t, 2.6)
    return q
  },
  nonchalant(t) {
    const lean = { ...hands(0.06, 0.4), p: [0.25, 0, 0], r: [0, 0, -0.22], s: [0, 0, -0.08], n: [-0.14, -0.55, 0.16], A: [0.68, 1.78, 0.02], Ae: [0.3, -1, -0.2], Aw: [0, 0, 1.1], B: onHip, Be: out, Af: [0.05, 0, 0, 0], Bf: [-0.2, 0, 0.14, 0.95] }
    const slip = { p: [0.36, -0.2, 0], r: [0, 0, -0.5], s: [0, 0, -0.22], n: [-0.1, 0.3, 0.5], A: [0.7, 1.25, 0.15], Ae: [0, -1, -0.3], B: [0.55, 1.75, 0.1], Be: [0.2, -1, 0], Af: [0.52, 0, 0.04, 0], Bf: [0.05, 0.1, 0.1, 0.3] }
    const save = { p: [0.16, -0.17, 0], r: [0, 0, 0.05], s: [0.1, 0, 0.12], n: [-0.05, 0, 0], ...both([0.62, 1.4, 0.12], [0.2, -1, -0.2]), Af: [0.46, 0, 0.04, 0], Bf: [0.2, 0, 0, 0] }
    const cool = { p: [-0.04, 0, 0], r: [0, 0, 0.04], n: [-0.2, 0.75, -0.1], A: [0.14, 1.82, -0.02], Ae: [1, 0.2, 0], B: onHip, Be: out, Af: [0.17, 0, 0.1, 0] }
    const q = play(t, [[0, {}], [0.25, { p: [-0.05, -0.02, 0], n: [0, 0.35, 0] }], [0.7, lean], [1.85],
      [2.0, { ...lean, A: [0.76, 1.5, 0.08], p: [0.3, -0.03, 0], r: [0, 0, -0.32], n: [0.1, 0.5, 0.1] }, 'fall'],
      [2.2, slip, 'fall'], [2.45], [2.7, save, 'snap'], [3.0], [3.35, cool], [4.05, { ...cool, A: [0.2, 1.74, -0.14] }], [4.6, {}]])
    q.n[0] += 0.12 * during(t, 1.2, 1.6, 0.2) // one slow nod at nobody
    q.r[2] += 0.05 * during(t, 2.2, 2.7) * wave(t, 6)
    return q
  },
  'grindset-jog'(t) {
    const go = smooth(0, 0.3, t) * (1 - smooth(3.65, 4, t)), beat = wave(t, 1.75)
    const watch = during(t, 1.1, 2.5, 0.22), tap = during(t, 1.6, 2.4, 0.15)
    const q = play(t, [[0, {}], [4, {}]])
    const pump = (s, from) => { const f = 0.5 + 0.5 * s; return [0.27 - f * 0.09, 1.02 + f * 0.36, -0.2 + f * 0.52].map((v, i) => from[i] + (v - from[i]) * go) }
    const to = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f)
    q.A = to(pump(-beat, rest.A), [-0.05, 1.27 + 0.03 * wave(t, 5), 0.37], tap)
    q.B = to(pump(beat, rest.B), [0.04, 1.23, 0.33], watch)
    q.Ah = [0.22 + 0.45 * go]; q.Bh = [0.22 + 0.45 * go]
    q.Ae = to(rest.Ae, [1, 0.1, 0], tap); q.Be = to(to(rest.Be, [0.5, 0, -1], go), [1, 0.5, 0], watch)
    q.Af = [0.135 - 0.015 * go, max(0, beat) * 0.45 * go, 0.05 * go * max(0, beat), 0.25 * go * max(0, beat)]
    q.Bf = [0.135 - 0.015 * go, max(0, -beat) * 0.45 * go, 0.05 * go * max(0, -beat), 0.25 * go * max(0, -beat)]
    q.p = [0, go * (-0.045 + 0.05 * abs(beat)), 0]
    q.s = [0.09 * go, 0.1 * beat * go * (1 - watch), 0]
    q.n = [go * -0.12 + watch * 0.52, 0.06 * watch, 0]
    q.n[0] += 0.22 * during(t, 2.6, 2.95, 0.12) // a nod: ahead of schedule
    return q
  },
  'main-character'(t) {
    const turn = (y) => [0, y, 0], hair = [0.15, 1.78, 0.06], up = [1, 0.3, 0.1]
    const last = { ...hands(0.12), r: [0, PI * 2, 0], p: [-0.13, 0, 0], s: [-0.08, 0, 0.14], c: [0, 0, 0.06], n: [-0.34, 0.45, -0.24], A: [0.13, 1.82, -0.1], Ae: [1, 0.5, 0.1], B: onHip, Be: out, Af: [0.24, 0, 0.12, 0.5], Bf: [0.1, 0, 0, 0] }
    const q = play(t, [[0, {}], [0.55, { r: turn(-0.45), p: [0, -0.06, 0], n: [0.34, -0.45, 0.12], A: hair, Ae: up, B: [0.3, 0.85, 0.1] }], [0.7],
      [1.5, { r: turn(PI * 0.8), n: [-0.35, 0.5, -0.3], s: [-0.1, 0, 0], A: [0.24, 1.86, -0.12], Ae: up, B: [0.5, 0.95, 0], Be: out }],
      [2.5, last], [2.9], [3.15, { ...last, A: [0.76, 1.6, 0.02], Ae: [0, -1, -0.3], Aw: [0, 0, 0.8], n: [-0.3, -0.6, 0.2] }, 'snap'], [3.8], [4.4, { r: turn(PI * 2) }]])
    // Four small steps carry the turn.
    for (const [k, a] of [['Af', 0.7], ['Bf', 1.1], ['Af', 1.5], ['Bf', 1.95]]) q[k][1] += 0.06 * during(t, a, a + 0.42, 0.2)
    return q
  },
  buffering(t) {
    // The wave runs on its own clock, and the connection is bad.
    let u = t
    if (t > 1.2) u = 1.2
    if (t > 1.95) u = 1.2 - [0, 0.17, 0.02, 0.17, 0, 0.1][floor((t - 1.95) / 0.085)] || 1.2
    if (t > 2.46) u = 1.2
    if (t > 3.0) u = 1.2 + (t - 3.0) * 3.6
    const back = smooth(3.65, 4.2, t), hi = smooth(0, 0.35, min(u, 1.2)) * (1 - back), s = sin(u * 13.5)
    const hop = smooth(0.4, 0.95, min(u, 1.2)) * (1 - smooth(3, 3.2, t))
    const q = play(hi, [[0, {}], [1, { ...hands(0.05, 0.3), A: [0.4, 1.86, 0.1], Ae: [1, -0.6, 0], Aw: [0, 0, 0], B: [0.42, 0.95, 0.05], Be: out, n: [-0.08, 0, -0.12], s: [0, 0, -0.06] }, 'linear']])
    q.A[0] += 0.2 * s * hi; q.A[1] -= 0.06 * s * hi
    q.Aw[2] = 0.3 * s * hi
    q.s[2] += 0.05 * s * hi
    // Freezing on one leg is what sells it.
    q.Bf = [0.135 + 0.1 * hop, 0.24 * hop, -0.12 * hop, 0.5 * hop]
    q.p[0] += 0.06 * hop; q.r[2] -= 0.1 * hop
    return q
  },
  'group-project'(t) {
    const arm = [0.84, 1.46, 0.08], down = [0, -1, -0.4], idle = { ...hands(0.12), B: [0.27, 0.95, 0.12], Be: out }
    const left = { A: arm, Ae: down, ...idle, n: [0, 0.95, 0], c: [0, 0.2, 0], p: [0.05, -0.03, 0], r: [0, 0, -0.05] }
    const right = { B: arm, Be: down, A: idle.B, Ae: out, n: [0, -0.95, 0], c: [0, -0.2, 0], p: [-0.05, -0.03, 0], r: [0, 0, 0.05] }
    const you = { A: [0.06, 1.5, 0.63], Ae: down, ...idle, B: onHip, s: [0.12, -0.15, 0], n: [-0.05, 0.1, 0], p: [0, -0.04, 0.04] }
    const shrug = { ...both([0.5, 1.42, 0.2], [0.1, -1, -0.3], [-0.9, 0, 0.5]), p: [0, -0.05, 0], s: [-0.08, 0, 0], n: [-0.05, 0, 0.32], ...feet(0.18) }
    const q = play(t, [[0, {}], [0.18, { A: [0.1, 1.2, 0.3], Ae: out, c: [0, -0.2, 0], n: [0, -0.2, 0] }], [0.36, left, 'snap'], [0.72],
      [0.92, right, 'snap'], [1.28], [1.5, you, 'snap'], [1.86], [2.1, { ...both([0.22, 1.15, 0.3], out), p: [0, -0.1, 0], s: [0.12, 0, 0], n: [0.2, 0, 0] }],
      [2.35, shrug, 'snap'], [3.5, { ...shrug, n: [-0.05, 0, -0.3] }], [3.7], [4.2, {}]])
    q.A[1] += 0.05 * during(t, 0.45, 0.75, 0.05) * wave(t, 7)
    q.B[1] += 0.05 * during(t, 1.0, 1.3, 0.05) * wave(t, 7)
    q.n[1] += 0.3 * during(t, 2.5, 3.6) * wave(t, 1.6)
    return q
  },
  'parking-rage'(t) {
    const seat = { p: [0, -0.42, -0.3], ...feet(0.19, 0, 0.12), s: [0.1, 0, 0] }
    const wheel = (a) => ({ ...hands(0.85), A: [0.27 * cos(a), 1.3 + 0.27 * sin(a), 0.38], B: [0.27 * cos(a), 1.3 - 0.27 * sin(a), 0.38], Ae: [1, 0.1, -0.2], Be: [1, 0.1, -0.2] })
    const turn = (a) => ({ ...seat, ...wheel(a), s: [0.1, 0, a * 0.2], n: [0, a * 0.45, -a * 0.1] })
    const reverse = { ...seat, ...wheel(0), A: [0.72, 1.5, -0.05], Ae: [0.2, -1, -0.2], c: [0, 0.45, 0], n: [0, 1.0, 0] }
    const bump = { ...seat, ...wheel(0), p: [0, -0.38, -0.2], s: [0.42, 0, 0], n: [0.25, 0, 0] }
    const honk = { ...seat, ...wheel(0), ...hands(0.1, 0.85), A: [0.02, 1.62, 0.22], Ae: [1, 0.3, 0], s: [-0.06, 0, 0] }
    const hit = { ...honk, A: [0.02, 1.26, 0.42], s: [0.3, 0, 0], n: [-0.2, 0, 0] }
    const why = { ...seat, ...hands(0.05), p: [0, -0.34, -0.26], ...both([0.5, 1.93, 0.1], [1, -0.3, 0]), s: [-0.12, 0, 0], n: [-0.4, 0, 0] }
    const despair = { ...seat, ...both([0.085, 1.68, 0.19], [1, -0.6, 0.2]), s: [0.4, 0, 0], c: [0.12, 0, 0], n: [0.42, 0, 0] }
    const q = play(t, [[0, {}], [0.4, turn(0)], [0.75, turn(1.15)], [0.9], [1.25, turn(-1.15)], [1.35], [1.65, reverse], [2.1],
      [2.2, bump, 'fall'], [2.45], [2.58, honk], [2.68, hit, 'fall'], [2.8, honk], [2.9, hit, 'fall'], [3.02, honk], [3.12, hit, 'fall'], [3.3],
      [3.5, why, 'snap'], [3.85], [4.15, despair], [4.75], [5.2, {}]])
    q.n[1] += 0.22 * during(t, 4.15, 4.8) * wave(t, 2.2)
    q.p[1] += 0.03 * during(t, 1.65, 2.15) * wave(t, 6)
    return q
  },
  'npc-mode'(t) {
    const idle = { ...hands(0.08), ...both([0.42, 0.88, 0.08], [0.6, 0.2, -1]), ...feet(0.17), s: [-0.03, 0, 0] }
    const look = (y, r = 0, more) => ({ ...idle, n: [0, y, 0], r: [0, r, 0], ...more })
    // The arm comes up in four notches, straight from the elbow.
    const notch = (f) => ({ A: [0.36 + 0.1 * sin(f * PI), 1.05 + 0.75 * f, 0.3 * sin(f * PI) + 0.03], Ae: [1, 0.1 - f, -0.2] })
    const step = (a, s) => [[a, null], [a + 0.05, s, 'linear']]
    const q = play(t, [[0, {}], [0.25, idle], ...step(0.8, look(1.25)), ...step(1.15, look(-1.25)), ...step(1.45, look(0)),
      ...step(1.8, look(0, PI / 2)), ...step(2.1, look(-PI / 2, PI / 2)), ...step(2.4, look(0, 0)),
      ...step(2.6, look(0, 0, notch(0.25))), ...step(2.74, look(0, 0, notch(0.5))), ...step(2.88, look(0, 0, notch(0.75))), ...step(3.02, look(0, 0, notch(1))),
      ...[3.2, 3.36, 3.52, 3.68].flatMap((a, i) => step(a, look(0, 0, { ...notch(1), A: [i % 2 ? 0.3 : 0.56, 1.78, 0.03] }))),
      ...step(3.95, look(0)), ...step(4.05, look(0, 0, { ...both([0.853, 1.42, 0], [0, 0, -1]), ...feet(0.1) })), [4.5], [4.8, {}]])
    // Everyone's idle breathes at exactly the same rate.
    const b = during(t, 0.2, 4.6) * (floor((0.5 + 0.5 * wave(t, 1)) * 5) / 5)
    q.p[1] -= 0.035 * b; q.A[0] += 0.03 * b; q.B[0] += 0.03 * b
    return q
  },
  'key-shake'(t) {
    const go = smooth(0, 0.35, t) * (1 - smooth(3.2, 3.6, t)), swap = smooth(1.65, 1.95, t)
    const high = [0.2, 2.0, 0.08], low = onHip
    const to = (a, b, f) => a.map((v, i) => v + (b[i] - v) * f)
    const q = play(t, [[0, {}], [3.6, {}]]), jig = wave(t, 5.5), hop = abs(wave(t, 1.25)), sway = wave(t, 1.25)
    q.A = to(rest.A, to(high, low, swap), go); q.B = to(rest.B, to(low, high, swap), go)
    q.Ah = [0.22 + go * (0.68 - 0.4 * swap)]; q.Bh = [0.22 + go * (0.28 + 0.4 * swap)]
    q.Ae = to(rest.Ae, [1, 0, 0], go); q.Be = to(rest.Be, [1, 0, 0], go)
    const a = go * (1 - swap), b = go * swap
    q.A[0] += 0.1 * jig * a; q.B[0] += 0.1 * jig * b
    q.A[1] += 0.08 * sway * b; q.B[1] += 0.08 * sway * a
    q.Aw = [0, 0, 0.7 * jig * a]; q.Bw = [0, 0, 0.7 * jig * b]
    q.p = [0.07 * sway * go, go * (-0.13 + 0.13 * hop), 0]
    q.r = [0, 0.12 * jig * go, 0.07 * sway * go]
    q.s = [0, 0, -0.16 * sway * go]
    q.n = [-0.3 * go, 0, 0.1 * sway * go]
    // Knees kick up in turn, and both feet leave the ground for the swap.
    const jump = 0.17 * max(0, 1 - ((t - 1.8) / 0.2) ** 2)
    q.Af = [0.135 + 0.025 * go, jump + go * 0.16 * max(0, -sway) ** 1.5, 0, 0.5 * go * max(0, -sway)]
    q.Bf = [0.135 + 0.025 * go, jump + go * 0.16 * max(0, sway) ** 1.5, 0, 0.5 * go * max(0, sway)]
    q.p[1] += jump
    return q
  },
}

const X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1)
const v = () => new T.Vector3(), quat = () => new T.Quaternion()
const e = new T.Euler(), m = new T.Matrix4()
const read = (q, r) => q.setFromEuler(e.set(r.x, r.y, r.z))
const write = (r, q) => { e.setFromQuaternion(q); r.x = e.x; r.y = e.y; r.z = e.z }
const d = v(), w = v(), a1 = v(), a2 = v(), a3 = v(), hq = quat(), q1 = quat(), q2 = quat(), fq = quat(), yq = quat()
// Two-bone leg from the hip to the ankle at d, in the pelvis frame.
function bend(hip, knee) {
  const reach = T.MathUtils.clamp(d.length(), 0.2, body.thigh + body.shin - 1e-4)
  d.setLength(reach)
  const bent = Math.acos(T.MathUtils.clamp((reach * reach - body.thigh * body.thigh - body.shin * body.shin) / (2 * body.thigh * body.shin), -1, 1))
  const down = body.thigh + body.shin * cos(bent), back = body.knee - body.shin * sin(bent)
  knee.x = bent; knee.y = knee.z = 0
  hip.z = Math.asin(T.MathUtils.clamp(d.x / down, -1, 1)); hip.y = 0
  hip.x = Math.atan2(d.z, d.y) - Math.atan2(back, -down * cos(hip.z))
  if (hip.x > PI) hip.x -= 2 * PI
  if (hip.x < -PI) hip.x += 2 * PI
}
function arm(shoulder, elbow, k, hand, pole) {
  d.set(k * (hand[0] - first.across), hand[1] - first.shoulder, hand[2]).multiplyScalar((body.upper + body.fore) / (first.upper + first.fore))
  const L = T.MathUtils.clamp(d.length(), 0.09, body.upper + body.fore - 1e-3)
  d.normalize()
  w.set(k * pole[0], pole[1], pole[2]).addScaledVector(d, -w.dot(d)).normalize()
  const along = (L * L + body.upper * body.upper - body.fore * body.fore) / (2 * L)
  a2.copy(d).multiplyScalar(-along).addScaledVector(w, -Math.sqrt(max(0, body.upper * body.upper - along * along))).normalize()
  a3.copy(w).negate().addScaledVector(a2, w.dot(a2)).normalize()
  a1.crossVectors(a2, a3)
  write(shoulder, q1.setFromRotationMatrix(m.makeBasis(a1, a2, a3)))
  elbow.x = -Math.acos(T.MathUtils.clamp((L * L - body.upper * body.upper - body.fore * body.fore) / (2 * body.upper * body.fore), -1, 1))
  elbow.y = elbow.z = 0
}
// Writes every joint of emote i at t seconds. Emotes 1 to 7 still live in the rig itself.
// Times past the end stand idle. Angles may pass a full turn, so blend them as quaternions.
export function pose(i, t, j, size = first) {
  body = size
  const scale = (body.thigh + body.shin) / (first.thigh + first.shin)
  const { id, seconds } = emotes[i - 1] || {}, gag = gags[id]
  const q = gag ? gag(min(seconds, max(0, t))) : rest
  const set = (n, r) => { j[n].x = r[0]; j[n].y = r[1]; j[n].z = r[2] }
  set('hips', q.r); set('spine', q.s); set('chest', q.c); set('neck', q.n)
  j.curl = [q.Ah[0], q.Bh[0]] // sides 1 and -1, for rigs that have fingers
  read(hq, j.hips); yq.setFromAxisAngle(Y, q.r[1])
  const px = q.p[0] * scale, pz = q.p[2] * scale
  let y = body.waist + q.p[1] * scale
  const plan = [[1, q.A, q.Ae, q.Aw, q.Af], [-1, q.B, q.Be, q.Bw, q.Bf]].map(([k, hand, pole, wrist, foot]) => {
    arm(j['shoulder' + k], j['elbow' + k], k, hand, pole)
    j['wrist' + k].x = wrist[0]; j['wrist' + k].y = k * wrist[1]; j['wrist' + k].z = k * wrist[2]
    // Pitching pivots on the toes or the heel, which keeps its place on the ground.
    const [o, lift, f, pitch] = foot.map((n, at) => (at < 3 ? n * scale : n)), pivot = pitch < 0 ? body.heel : body.toe
    const ankle = v().set(k * o, lift + body.sole * cos(pitch) + pivot * sin(pitch), f + pivot - pivot * cos(pitch) + body.sole * sin(pitch)).applyQuaternion(yq)
    const root = v().set(k * body.hip, 0, 0).applyQuaternion(hq)
    const reach = body.thigh + body.shin - 0.0015, dx = ankle.x - root.x - px, dz = ankle.z - root.z - pz
    if (lift < 0.05) y = min(y, ankle.y + Math.sqrt(max(0, reach * reach - dx * dx - dz * dz)) - root.y)
    return [k, ankle, root, pitch]
  })
  j.hips.px = px; j.hips.py = y - body.waist; j.hips.pz = pz
  for (const [k, ankle, root, pitch] of plan) {
    const hip = j['hip' + k], knee = j['knee' + k]
    d.copy(ankle).sub(root).sub(w.set(px, y, pz)).applyQuaternion(q1.copy(hq).invert())
    bend(hip, knee)
    q1.copy(hq).multiply(read(q2, hip)).multiply(read(fq, knee)).invert()
    write(j['ankle' + k], q1.multiply(yq).multiply(fq.setFromAxisAngle(X, pitch)))
  }
  return j
}
const corner = (n, y) => w.set(n & 1 ? body.half : -body.half, -y, n & 2 ? body.toe : body.heel)
const low = (at, q) => min(...[0, 1, 2, 3].map((n) => at.y + corner(n, body.sole).applyQuaternion(q).y))
const foot = v(), hold = { hip: { x: 0, y: 0, z: 0 }, knee: { x: 0, y: 0, z: 0 } }
// The foot is part of the shin when there is no ankle joint, so a leaning shin digs the toes in.
// For each lean there is one thigh angle that leaves the sole at the height the pose wanted. Of
// those, take the one closest to the pose.
function stiff(j, k) {
  const { hip, knee } = hold, { thigh, shin, sole, toe, heel, half } = body
  Object.assign(hip, j['hip' + k]); Object.assign(knee, j['knee' + k])
  q1.copy(hq).multiply(read(q2, hip)); foot.set(0, -thigh, body.knee).applyQuaternion(q1)
  q1.multiply(read(q2, knee)); foot.add(w.set(0, -shin, 0).applyQuaternion(q1))
  const roll = abs(w.set(1, 0, 0).applyQuaternion(q1).y), upright = Math.sqrt(1 - roll * roll)
  q1.multiply(read(fq, j['ankle' + k]))
  const pitch = Math.asin(T.MathUtils.clamp(-w.set(0, 0, 1).applyQuaternion(q1).y, -1, 1))
  // Height from the sole to the hip joint, and how far forward the ankle is, both along the leg.
  const want = low(foot, q1), ahead = foot.applyQuaternion(q2.copy(hq).invert()).z
  let height = (-want - half * roll) / upright, best = Infinity, lean = 0, raise = 0
  const attempt = (a) => {
    const up = (height - (shin + sole) * cos(a) - max(toe * sin(a), heel * sin(a))) / thigh, short = max(0, abs(up) - 1)
    const bent = Math.acos(T.MathUtils.clamp(up, -1, 1))
    for (const b of [bent, -bent]) {
      if (a + b < 0) continue
      const z = thigh * sin(b) - shin * sin(a) + body.knee
      const cost = ((z - ahead) / 0.15) ** 2 + ((a + b - knee.x) / 0.6) ** 2 + ((a - pitch) / 0.5) ** 2 + (short * 60) ** 2
      if (cost < best) { best = cost; lean = a; raise = b }
    }
  }
  for (let a = -1.5; a <= 1.6; a += 0.1) attempt(a)
  // The second round takes up the small error that a leg leaning sideways leaves.
  for (const step of [0.02, 0.004]) {
    const mid = lean
    best = Infinity
    for (let n = -5; n <= 5; n++) attempt(mid + n * step)
    hip.x = -raise; knee.x = lean + raise
    q1.copy(hq).multiply(read(q2, hip)); foot.set(0, -thigh, body.knee).applyQuaternion(q1)
    q1.multiply(read(q2, knee)); foot.add(w.set(0, -shin, 0).applyQuaternion(q1))
    if (step > 0.01) height += low(foot, q1) - want
  }
  return hold
}
// Applies joints to a rig: a map of bones by name whose rest rotations are zero. Works with the
// first body, which has no hips, chest, wrists or ankles, and with one that has them all.
// `home` holds the rest position of the hips bone. Joints the rig lacks are folded in or left out.
export function apply(j, bones, home, size = first) {
  body = size
  read(hq, j.hips)
  const trunk = read(quat(), j.spine), at = v().set(j.hips.px, body.waist + j.hips.py, j.hips.pz)
  if (bones.chest) read(bones.chest.quaternion, j.chest)
  else trunk.multiply(read(q2, j.chest))
  if (bones.hips) {
    bones.hips.quaternion.copy(hq)
    bones.hips.position.copy(home || bones.hips.position).add(w.set(j.hips.px, j.hips.py, j.hips.pz))
    bones.spine.quaternion.copy(trunk)
  } else {
    // The spine's origin is on the ground. Turn it about the waist instead.
    bones.spine.quaternion.copy(hq).multiply(trunk)
    bones.spine.position.copy(at).sub(w.set(0, body.waist, 0).applyQuaternion(bones.spine.quaternion))
  }
  read(bones.neck.quaternion, j.neck)
  for (const k of [1, -1]) {
    for (const n of ['shoulder', 'elbow', 'wrist', 'ankle']) if (bones[n + k]) read(bones[n + k].quaternion, j[n + k])
    const { hip, knee } = bones['ankle' + k] ? { hip: j['hip' + k], knee: j['knee' + k] } : stiff(j, k)
    read(bones['hip' + k].quaternion, hip); read(bones['knee' + k].quaternion, knee)
    if (!bones.hips) {
      bones['hip' + k].position.set(k * body.hip, 0, 0).applyQuaternion(hq).add(at)
      bones['hip' + k].quaternion.premultiply(hq)
    }
  }
}
// Wraps a rig's animate() so that emotes 8 and up play on top of whatever it does. It puts the
// bones back before each call, so animate() never sees what the emote did to them.
export function perform(animate, list, size = first) {
  const bones = Object.fromEntries(list.map((b) => [b.name, b])), j = joints()
  const copy = () => list.map((b) => ({ p: b.position.clone(), q: b.quaternion.clone() }))
  const save = (to) => list.forEach((b, n) => { to[n].p.copy(b.position); to[n].q.copy(b.quaternion) })
  const load = (from) => list.forEach((b, n) => { b.position.copy(from[n].p); b.quaternion.copy(from[n].q) })
  const base = copy(), from = copy(), home = bones.hips?.position.clone()
  const arms = /^(neck|shoulder|elbow|wrist)/
  // How far the lowest sole is under the ground, past the hair's breadth that standing idle has.
  const sunk = () => {
    body = size
    return max(0, ...[1, -1].flatMap((k) => {
      const end = bones['ankle' + k] || bones['knee' + k], root = list[0].parent
      end.updateWorldMatrix(true, false)
      return [0, 1, 2, 3].map((n) => -0.009 - root.worldToLocal(end.localToWorld(corner(n, bones['ankle' + k] ? body.sole : body.sole + body.shin))).y)
    }))
  }
  let mode = '', began = 0, was = 0, last, fade = 1, dirty = false
  return (t, speed, emote, ride, sitting = false, lift = 0) => {
    const dt = last === undefined ? 1 / 60 : T.MathUtils.clamp(t - last, 0, 0.08)
    last = t
    if (emote !== was) { began = t; was = emote }
    const on = emote >= 8 && !(ride > 0) && !sitting && !lift && speed < 1.6
    // Walking keeps its own legs and carries the arms along.
    const next = on ? emote + (speed > 0.2 ? 'walk' : '') : ''
    if (next !== mode) { save(from); fade = 0; mode = next }
    if (dirty) load(base)
    dirty = false
    animate(t, speed, emote >= 8 ? 0 : emote, ride, sitting, lift)
    fade = min(1, fade + dt / 0.16)
    if (!on && fade === 1) return
    save(base)
    dirty = true
    if (on) {
      const { seconds } = emotes[emote - 1] || { seconds: 1 }
      apply(pose(emote, (t - began) % seconds, j, size), bones, home, size)
      if (speed > 0.2) list.forEach((b, n) => { if (!arms.test(b.name)) { b.position.copy(base[n].p); b.quaternion.copy(base[n].q) } })
    }
    if (fade === 1) return
    const f = eases.smooth(fade)
    list.forEach((b, n) => { b.position.lerp(from[n].p, 1 - f); b.quaternion.slerp(from[n].q, 1 - f) })
    const up = sunk()
    if (up) for (const b of bones.hips ? [bones.hips] : [bones.spine, bones.hip1, bones['hip-1']]) b.position.y += up
  }
}
// A little stick figure of the emote for menus, drawn from the same pose. `box` is 0 0 48 48.
export function sketch(i, t) {
  const j = pose(i, t, joints()), top = {}
  const add = (n, parent, x, y, z = 0) => { const o = new T.Object3D(); o.name = n; o.position.set(x, y, z); parent?.add(o); return (top[n] = o) }
  const root = add('root', null, 0, 0), hips = add('hips', root, 0, body.waist), neck = add('neck', add('chest', add('spine', hips, 0, 0), 0, 0), 0, 0.6)
  add('head', neck, 0, 0.17, 0.02)
  for (const k of [1, -1]) {
    add('hand' + k, add('elbow' + k, add('shoulder' + k, top.chest, k * body.across, body.shoulder - body.waist), 0, -body.upper), 0, -body.fore)
    add('toe' + k, add('ankle' + k, add('knee' + k, add('hip' + k, hips, k * body.hip, 0), 0, -body.thigh, body.knee), 0, -body.shin), 0, -0.05, 0.13)
  }
  apply(j, top)
  root.rotation.set(0.1, -0.5, 0)
  root.updateMatrixWorld(true)
  const at = (n) => { const p = top[n].getWorldPosition(v()); return [(24 + p.x * 20).toFixed(1), (45 - p.y * 20.5).toFixed(1)] }
  const line = (...n) => 'M' + n.map((x) => at(x).join(' ')).join('L')
  const [x, y] = at('head')
  return { x, y, path: [1, -1].map((k) => line('neck', 'shoulder' + k, 'elbow' + k, 'hand' + k) + line('hips', 'hip' + k, 'knee' + k, 'ankle' + k, 'toe' + k)).join('') + line('neck', 'hips') }
}
