// Going down and getting up again, for a body with joints. A shove from the front puts someone on
// their backside and then their back; one from behind, on their knees, hands and chest. They get
// up the way people do: sit, rock onto the feet and stand, or push up, kneel and stand.
//
// A fall is a run of keys: seconds, the hips (height, how far forward, tip), the trunk, where each
// ankle and wrist is, and which way each knee points. Lengths are for a body with hips 0.92 m up.
import { FALL } from '../core/falls.js'

// An ankle is [out, lift, forward (all from where it stands), tip of the toes, knee's pole up,
// pole forward]. A wrist is [out, height, forward, laid flat on the ground (0 or 1), fingers
// forward (1) or back (-1)].
const STAND = [0, 0, 0, 0, 0, 1]
const HANG = [0.26, 0.88, 0.04, 0, 1]
const key = (t, hips, trunk, left, right, hand1, hand2 = hand1) => [t, ...hips, ...trunk, ...left, ...right, ...hand1, ...hand2]
// hips: [height, forward, tip]; trunk: [spine, chest, neck, head turn]
const UP = [0.92, 0, 0], STILL = [0, 0, 0, 0]
export const falls = {
  back: [
    key(0, UP, STILL, STAND, STAND, HANG),
    key(0.16, [0.84, -0.14, -0.12], [-0.14, -0.08, 0.2, 0], [0, 0, 0.02, 0, 0, 1], [0.03, 0.08, -0.34, 0.25, 0, 1], [0.44, 1.28, 0.22, 0, 1], [0.36, 1.18, 0.34, 0, 1]),
    key(0.36, [0.5, -0.36, -0.3], [0.08, 0.05, 0.28, 0], [0.01, 0, 0.04, 0, 0.5, 1], [0.04, 0, -0.3, 0.2, 0.3, 1], [0.4, 0.6, -0.5, 0, -1]),
    key(0.54, [0.13, -0.52, -0.62], [0.12, 0.08, 0.4, 0], [0.02, 0.07, 0.14, -0.35, 1, 0.3], [0.05, 0, 0.02, -0.15, 1, 0.3], [0.33, 0.06, -0.84, 1, -1]),
    key(0.86, [0.12, -0.52, -1.42], [0.04, 0.02, 0.42, 0.1], [0.06, 0.01, 0.18, -0.2, 1, 0.1], [0.09, 0.01, 0.04, -0.1, 1, 0.1], [0.56, 0.07, -0.86, 1, -1], [0.5, 0.07, -0.74, 1, -1]),
    key(1.3, [0.12, -0.52, -1.3], [0.14, 0.08, 0.46, -0.12], [0.03, 0, 0.02, 0, 1, 0.2], [0.04, 0, 0, 0, 1, 0.2], [0.38, 0.06, -0.86, 1, -1]),
    key(1.7, [0.14, -0.46, -0.45], [0.24, 0.14, 0.12, 0], [0.02, 0, 0, 0, 1, 0.3], [0.02, 0, 0, 0, 1, 0.3], [0.3, 0.06, -0.76, 1, -1]),
    key(2.04, [0.47, -0.24, 0.5], [0.28, 0.16, -0.34, 0], STAND, STAND, [0.24, 0.62, 0.22, 0, 1]),
    key(2.32, [0.76, -0.08, 0.3], [0.14, 0.08, -0.2, 0], STAND, STAND, [0.23, 0.72, 0.16, 0, 1]),
    key(FALL, UP, STILL, STAND, STAND, HANG),
  ],
  front: [
    key(0, UP, STILL, STAND, STAND, HANG),
    key(0.16, [0.85, 0.16, 0.26], [0.1, 0.06, -0.2, 0], [0.02, 0.05, 0.34, -0.2, 0, 1], [0, 0, 0, 0.2, 0, 1], [0.34, 1.14, 0.44, 0, 1], [0.28, 1.08, 0.38, 0, 1]),
    key(0.36, [0.49, 0.22, 0.5], [0.12, 0.08, -0.36, 0], [0.03, 0.04, -0.16, 2.1, -0.2, 1], [0.03, 0.04, -0.22, 2.1, -0.2, 1], [0.26, 0.42, 0.82, 0.5, 1]),
    key(0.56, [0.2, 0.26, 1.28], [-0.04, -0.06, -0.45, 0.1], [0.05, 0.04, -0.56, 2.2, -1, 0.3], [0.05, 0.04, -0.5, 2.2, -1, 0.3], [0.32, 0.06, 0.86, 1, 1]),
    key(0.86, [0.13, 0.24, 1.5], [-0.05, -0.05, -0.28, 0.7], [0.1, 0.02, -0.6, 2.4, -1, 0.2], [0.08, 0.02, -0.56, 2.4, -1, 0.2], [0.46, 0.05, 0.82, 1, 1]),
    key(1.28, [0.13, 0.22, 1.48], [-0.06, -0.06, -0.34, 0.5], [0.08, 0.02, -0.58, 2.4, -1, 0.2], [0.08, 0.02, -0.55, 2.4, -1, 0.2], [0.3, 0.05, 0.74, 1, 1]),
    key(1.72, [0.49, -0.08, 1.3], [0.04, 0, -0.55, 0], [0.05, 0.03, -0.52, 2.2, -0.4, 1], [0.05, 0.03, -0.5, 2.2, -0.4, 1], [0.22, 0.06, 0.5, 1, 1]),
    key(2.06, [0.54, -0.04, 0.34], [0.16, 0.08, -0.2, 0], [0.03, 0, 0.24, 0, 0, 1], [0.04, 0.03, -0.42, 2.0, -0.3, 1], [0.15, 0.62, 0.3, 0, 1], [0.26, 0.5, 0.14, 0, 1]),
    key(2.34, [0.79, 0.06, 0.24], [0.1, 0.05, -0.14, 0], [0.01, 0, 0.1, 0, 0, 1], [0.01, 0.03, -0.1, 0.5, 0, 1], [0.24, 0.74, 0.14, 0, 1]),
    key(FALL, UP, STILL, STAND, STAND, HANG),
  ],
}

// A smooth run through the keys that never swings past one: a hand laid on the ground stays on it.
const tangents = new Map()
function slopes(keys) {
  let found = tangents.get(keys)
  if (found) return found
  found = keys.map((k, i) => k.map((v, c) => {
    if (!c || !i || i === keys.length - 1) return 0
    const a = (v - keys[i - 1][c]) / (k[0] - keys[i - 1][0]), b = (keys[i + 1][c] - v) / (keys[i + 1][0] - k[0])
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }))
  tangents.set(keys, found)
  return found
}
const now = []
export function at(keys, t) {
  let i = 0
  while (i < keys.length - 2 && t >= keys[i + 1][0]) i++
  const a = keys[i], b = keys[i + 1], m = slopes(keys), h = b[0] - a[0], u = Math.max(0, Math.min(1, (t - a[0]) / h)), u2 = u * u, u3 = u2 * u
  for (let c = 1; c < a.length; c++)
    now[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * h * m[i][c] + (-2 * u3 + 3 * u2) * b[c] + (u3 - u2) * h * m[i + 1][c]
  return now
}

// fall: { age, back, pack }. kit: what motion.js draws with.
export function tumble(kit, fall) {
  const { bone, H, tall, waist, swing, forward, lay, arm, hand, curl, rest, wrist, thumbWay } = kit
  // Heights near the ground are the same for everyone; standing heights are this body's own.
  const own = waist / 0.92, rise = (v, most) => v * (1 + (most - 1) * Math.max(0, Math.min(1, v / 0.9)))
  const q = at(falls[fall.back ? 'back' : 'front'], fall.age)
  const [, height, forwards, tip, spine, chest, neck, turn] = q
  // A backpack keeps a fallen back off the ground.
  H[0] = 0
  H[1] = rise(height, own) - waist + (fall.back && fall.pack ? 0.11 * Math.max(0, 1 - height / 0.5) : 0)
  H[2] = forwards * tall
  swing(bone.HIPS, tip, 0, 0); swing(bone.SPINE, spine, 0, 0); swing(bone.CHEST, chest, 0, 0); swing(bone.NECK, neck * 0.6, turn * 0.6, 0); swing(bone.HEAD, neck * 0.4, turn * 0.4, 0)
  forward()
  for (const k of [1, -1]) {
    const o = k > 0 ? 8 : 14, [out, lift, ahead, pitch, high, fore] = q.slice(o, o + 6), stood = rest(k)
    lay(k, stood[0] + k * out * tall, stood[1] + Math.max(0, lift), stood[2] + ahead * tall, pitch, k * 0.14, high, fore)
  }
  for (const k of [1, -1]) {
    const o = k > 0 ? 20 : 25, [out, up, ahead, flat, way] = q.slice(o, o + 5)
    arm(k, k * out * tall, rise(up, tall), ahead * tall, 1, -0.5 + 0.7 * flat, -0.6)
    // From hanging (palm in) to laid on the ground (palm down), fingers ahead or behind. Where that
    // would wring the forearm right round, the palm stays the way the arm has it.
    const [nx, ny, nz] = thumbWay(k), tx = -k * way * flat, ty = 0.1 * (1 - flat), tz = 1 - flat
    const agree = Math.max(0, Math.min(1, (nx * tx + ny * ty + nz * tz) / (Math.hypot(tx, ty, tz) || 1) / 0.6))
    hand(k, k * 0.25 * flat, -1 + 0.94 * flat, 0.12 * (1 - flat) + way * flat, nx + (tx - nx) * agree, ny + (ty - ny) * agree, nz + (tz - nz) * agree)
    wrist(k, 1.55) // a hand behind the back would otherwise fold further than a wrist goes
    curl(k, 0.22 - 0.14 * flat, 0.2 - 0.15 * flat)
  }
}
