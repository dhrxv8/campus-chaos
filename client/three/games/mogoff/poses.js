// Poses, the spring that snaps between them, and the four ways to fall over.
// "r" bones are on the viewer's right when the character faces the camera, "l" on the left.
import * as T from 'three'
const { clamp, lerp, smoothstep } = T.MathUtils
const slots = { spine: 0, neck: 3, sr: 6, er: 9, hr: 12, kr: 15, sl: 18, el: 21, hl: 24, kl: 27, turn: 30, move: 33 }
const bones = { spine: 0, neck: 3, shoulder1: 6, elbow1: 9, hip1: 12, knee1: 15, 'shoulder-1': 18, 'elbow-1': 21, 'hip-1': 24, 'knee-1': 27 }
export const SIZE = 36
const rest = { spine: [0.06, 0, 0], sr: [-0.2, 0, 0.34], er: [-0.8, 0, 0], sl: [-0.2, 0, -0.34], el: [-0.8, 0, 0], hr: [-0.24, 0, 0.17], kr: [0.42, 0, 0], hl: [-0.24, 0, -0.17], kl: [0.42, 0, 0] }
function pose(spec, base = rest) {
  const v = new Float32Array(SIZE)
  for (const [k, r] of Object.entries({ ...base, ...spec })) v.set(r, slots[k])
  return v
}
export const idle = pose({})
// Left, down, up, right: the four calls.
export const calls = [
  // The Fencer: everything travels left
  pose({ turn: [0, -1.12, 0], spine: [0.16, 0.34, 0.06], neck: [-0.1, 0.5, 0], sl: [-1.62, 0, -0.1], el: [-0.04, 0, 0], sr: [2.15, 0, 0.35], er: [-0.1, 0, 0], hl: [-1.32, 0, -0.06], kl: [1.32, 0, 0], hr: [0.86, 0, 0.12], kr: [0.14, 0, 0], move: [-0.34, 0, 0] }),
  // The Gargoyle: low and wide
  pose({ spine: [0.52, 0, 0], neck: [-0.62, 0, 0], sr: [-0.3, 0, 1.25], er: [-0.5, 0, -1.35], sl: [-0.3, 0, -1.25], el: [-0.5, 0, 1.35], hr: [-1.24, 0, 0.92], kr: [1.5, 0, 0], hl: [-1.24, 0, -0.92], kl: [1.5, 0, 0] }),
  // The Skyline: as tall as a person gets
  pose({ spine: [-0.16, 0, 0], neck: [-0.42, 0, 0], sr: [0, 0, 2.78], er: [-0.06, 0, 0], sl: [0, 0, -2.78], el: [-0.06, 0, 0], hr: [-1.62, 0, 0.12], kr: [1.9, 0, 0], hl: [0.04, 0, -0.02], kl: [0.02, 0, 0], move: [0, 0.05, 0] }),
  // The Swoon: the drama is over here
  pose({ turn: [0, -1.02, 0], spine: [-0.72, 0.3, 0], neck: [-0.35, 0.75, 0], sr: [-2.05, 0, 0.75], er: [-2.2, 0, 0.35], sl: [0.95, 0, -0.55], el: [-0.15, 0, 0], hl: [-0.98, 0, -0.05], kl: [0.12, 0, 0], hr: [-0.42, 0, 0.1], kr: [1.12, 0, 0], move: [0.4, 0, 0] }),
]
export const finishers = [
  // The Proposal
  pose({ turn: [0, 0.62, 0], spine: [-0.26, -0.3, 0], neck: [-0.4, -0.2, 0], sr: [0, 0, 2.95], er: [-0.04, 0, 0], sl: [0.5, 0, -1.25], el: [-0.1, 0, 0], hl: [-1.5, 0, -0.1], kl: [1.5, 0, 0], hr: [0.2, 0, 0.08], kr: [1.52, 0, 0] }),
  // The Weather Vane
  pose({ turn: [1.12, 0.95, 0], spine: [-0.1, 0, 0], neck: [-0.85, 0, 0], sr: [-0.2, 0, 1.52], er: [-0.05, 0, 0], sl: [-0.2, 0, -1.52], el: [-0.05, 0, 0], hr: [-1.12, 0, 0], kr: [0.03, 0, 0], hl: [0.32, 0, -0.04], kl: [0.08, 0, 0] }),
  // The Crescent
  pose({ spine: [-0.1, 0, -0.62], neck: [-0.15, 0, -0.35], sr: [0, 0, 2.35], er: [-0.1, 0, 0.35], sl: [0, 0, -3.35], el: [-0.1, 0, 0.25], hr: [0, 0, 0.72], kr: [0.04, 0, 0], hl: [-0.5, 0, -0.42], kl: [0.95, 0, 0], move: [-0.12, 0, 0] }),
]
// Reading a hand that has nothing on it
export const chill = pose({ spine: [-0.08, 0.12, -0.14], neck: [0.34, -0.5, 0.12], sl: [-0.72, 0, -0.12], el: [-1.95, 0, 0.15], sr: [0.24, 0, 0.42], er: [-0.72, 0, -0.5], hr: [0, 0, 0.05], kr: [0.02, 0, 0], hl: [-0.34, 0, -0.26], kl: [0.42, 0, 0] })
export const folded = pose({ spine: [-0.1, 0, 0], neck: [-0.18, 0, 0], sr: [-0.66, 0, 0.3], er: [-1.5, 0, -1.25], sl: [-0.56, 0, -0.3], el: [-1.42, 0, 1.25], hr: [0, 0, 0.26], kr: [0.02, 0, 0], hl: [0, 0, -0.26], kl: [0.02, 0, 0] })
export const stumble = pose({ spine: [0.3, 0.3, 0.36], neck: [0.1, -0.4, 0.3], sr: [-0.4, 0, 2.1], er: [-0.7, 0, 0], sl: [0.5, 0, -1.25], el: [-0.9, 0, 0], hr: [-0.95, 0, 0.3], kr: [1.3, 0, 0], hl: [0.1, 0, -0.16], kl: [0.4, 0, 0] })
export const flinch = pose({ spine: [-0.24, 0.35, 0.12], neck: [0.25, 0.4, -0.2], sr: [-1.3, 0, 0.75], er: [-1.7, 0, 0.4], sl: [-1.1, 0, -0.95], el: [-1.9, 0, -0.4], hr: [-0.35, 0, -0.06], kr: [0.75, 0, 0], hl: [-0.55, 0, 0.06], kl: [0.95, 0, 0] })
const slump = pose({ spine: [0.24, 0, 0.04], neck: [0.42, 0, 0.1], sr: [-0.12, 0, 0.1], er: [-0.12, 0, 0], sl: [-0.12, 0, -0.1], el: [-0.12, 0, 0], hr: [-0.12, 0, 0.09], kr: [0.24, 0, 0], hl: [-0.12, 0, -0.09], kl: [0.24, 0, 0] })
const stiff = pose({ spine: [0, 0, 0], neck: [0, 0, 0], sr: [0, 0, 0.1], er: [-0.03, 0, 0], sl: [0, 0, -0.1], el: [-0.03, 0, 0], hr: [0, 0, 0.03], kr: [0.01, 0, 0], hl: [0, 0, -0.03], kl: [0.01, 0, 0] })
const kneel = pose({ spine: [0.1, 0, 0], neck: [0.5, 0, 0.15], sr: [0, 0, 0.12], er: [-0.1, 0, 0], sl: [0, 0, -0.12], el: [-0.1, 0, 0], hr: [0.08, 0, 0.12], kr: [1.62, 0, 0], hl: [0.08, 0, -0.12], kl: [1.62, 0, 0] })
const starfish = pose({ spine: [0, 0, 0], neck: [-0.1, 0.9, 0], sr: [0.1, 0, 1.9], er: [-0.05, 0, 0.5], sl: [0.1, 0, -1.2], el: [-0.05, 0, -0.4], hr: [0.05, 0, 0.42], kr: [0.04, 0, 0], hl: [0.05, 0, -0.32], kl: [0.03, 0, 0] })
const backflat = pose({ spine: [0, 0, 0], neck: [-0.06, 0.25, 0.1], sr: [0.06, 0, 1.45], er: [-0.05, 0, 0.3], sl: [0.06, 0, -1.65], el: [-0.05, 0, -0.3], hr: [0, 0, 0.3], kr: [0.03, 0, 0], hl: [0, 0, -0.36], kl: [0.03, 0, 0] })
const sit = pose({ spine: [0.3, 0, 0], neck: [0.5, 0, 0], sr: [-0.35, 0, 0.3], er: [-0.2, 0, 0], sl: [-0.35, 0, -0.3], el: [-0.2, 0, 0], hr: [-1.5, 0, 0.55], kr: [0.5, 0, 0], hl: [-1.5, 0, -0.55], kl: [0.5, 0, 0] })
export const ghostly = {
  stand: pose({ spine: [0, 0, -0.05], sr: [0, 0, 0.62], er: [-0.6, 0, -1.55], sl: [0, 0, -0.62], el: [-0.6, 0, 1.55], hr: [0, 0, 0.14], kr: [0.02, 0, 0], hl: [-0.12, 0, -0.2], kl: [0.2, 0, 0] }),
  palm: pose({ spine: [0.16, 0, 0], neck: [0.42, 0, 0], sr: [-1.45, 0, -0.32], er: [-2.05, 0, -0.1], sl: [-0.35, 0, -0.1], el: [-1.45, 0, 0.8] }),
  fly: pose({ spine: [-0.16, 0, 0], neck: [-0.35, 0, 0], sr: [0, 0, 2.9], er: [0, 0, 0], sl: [0.25, 0, -0.35], el: [-0.2, 0, 0], hr: [0.24, 0, 0.03], kr: [0.4, 0, 0], hl: [0.1, 0, -0.03], kl: [0.75, 0, 0] }),
}
// The loser's half of the goodbye. Hands to the chest, then one arm out: come back.
export const clutch = pose({ spine: [0.22, 0, 0], neck: [0.5, 0, 0], sr: [-0.75, 0, -0.1], er: [-1.95, 0, -0.55], sl: [-0.75, 0, 0.1], el: [-1.95, 0, 0.55], hr: [-0.3, 0, -0.04], kr: [0.6, 0, 0], hl: [-0.3, 0, 0.04], kl: [0.6, 0, 0] })
export const plead = [
  pose({ spine: [0.06, 0, 0.24], neck: [-0.12, -0.8, 0], sl: [-0.35, 0, -1.5], el: [-0.12, 0, 0], sr: [-0.7, 0, -0.05], er: [-1.95, 0, -0.55], hl: [-0.3, 0, -0.3], kl: [0.55, 0, 0], hr: [-0.05, 0, 0.2], kr: [0.08, 0, 0] }),
  pose({ spine: [0.06, 0, -0.24], neck: [-0.12, 0.8, 0], sr: [-0.35, 0, 1.5], er: [-0.12, 0, 0], sl: [-0.7, 0, 0.05], el: [-1.95, 0, 0.55], hr: [-0.3, 0, 0.3], kr: [0.55, 0, 0], hl: [-0.05, 0, -0.2], kl: [0.08, 0, 0] }),
]
const blend = (out, a, b, f) => { for (let i = 0; i < SIZE; i++) out[i] = a[i] + (b[i] - a[i]) * f; return out }
export { blend, slump }

// Where a body can touch the floor, by bone. The lowest one always rests on it.
const touch = {
  'knee1': [[0, -0.507, -0.09], [0, -0.507, 0.17], [0, 0.02, 0.075]], 'knee-1': [[0, -0.507, -0.09], [0, -0.507, 0.17], [0, 0.02, 0.075]],
  spine: [[0.16, 0.88, -0.13], [-0.16, 0.88, -0.13], [0.16, 0.88, 0.12], [-0.16, 0.88, 0.12], [0, 1.36, 0.15], [0, 1.4, -0.2], [0.3, 1.42, 0], [-0.3, 1.42, 0]],
  neck: [[0, 0.33, 0], [0, 0.1, 0.15], [0, 0.18, -0.16], [0.13, 0.15, 0], [-0.13, 0.15, 0]],
  'elbow1': [[0, 0, -0.06], [0, -0.41, 0]], 'elbow-1': [[0, 0, -0.06], [0, -0.41, 0]],
}
const waist = new T.Vector3(0, 0.915, 0), tmp = new T.Vector3(), inv = new T.Matrix4()

// One character: eleven joints on springs, always standing (or lying) on the floor.
export function puppet(body) {
  const x = Float32Array.from(idle), v = new Float32Array(SIZE), rig = {}, size = body.root.scale.clone()
  let give = 0, spring = 0
  let target = idle, stiffness = 25, damping = 0.48
  for (const name of Object.keys(bones)) rig[name] = [0, 0, 0]
  return {
    body, x,
    aim(p, { snap = 25, settle = 0.48 } = {}) { target = p; stiffness = snap; damping = settle },
    // Squash, on a loose spring: a positive push flattens first and stretches after.
    squash(power) { spring += power },
    kick(slot, axis, amount) { v[slots[slot] + axis] += amount },
    step(dt) {
      for (let left = dt; left > 0; left -= 1 / 120) {
        const h = Math.min(left, 1 / 120)
        spring += (-give * 520 - 13 * spring) * h
        give += spring * h
        for (let i = 0; i < SIZE; i++) {
          v[i] += ((target[i] - x[i]) * stiffness * stiffness - 2 * damping * stiffness * v[i]) * h
          x[i] += v[i] * h
        }
      }
    },
    // Replays and the finale write joints directly, as a function of time.
    put(values) { x.set(values); v.fill(0) },
    show(t, { bob = 0, lift = 0, ground = true, flat = give } = {}) {
      const { person, root } = body, f = clamp(flat, -0.22, 0.3)
      root.scale.set(size.x * (1 + f * 0.6), size.y * (1 - f), size.z * (1 + f * 0.6))
      for (const [name, at] of Object.entries(bones)) { const r = rig[name]; r[0] = x[at]; r[1] = x[at + 1]; r[2] = x[at + 2] }
      rig.hip1[0] -= bob; rig['hip-1'][0] -= bob
      rig.knee1[0] += bob * 1.9; rig['knee-1'][0] += bob * 1.9
      rig.spine[0] += bob * 0.5
      body.animate(t, { pose: rig })
      // The spine pivots at the floor in the shared rig. Bend at the waist instead.
      const spine = body.bones.spine
      spine.position.copy(waist).sub(tmp.copy(waist).applyQuaternion(spine.quaternion))
      person.rotation.set(x[30], x[31], x[32], 'YXZ')
      person.position.set(x[33], 0, x[35])
      if (ground) {
        root.updateMatrixWorld(true)
        inv.copy(root.matrixWorld).invert()
        let low = Infinity
        for (const [name, points] of Object.entries(touch)) for (const p of points)
          low = Math.min(low, tmp.fromArray(p).applyMatrix4(body.bones[name].matrixWorld).applyMatrix4(inv).y)
        person.position.y = -low
      }
      person.position.y += Math.max(ground ? 0 : -9, x[34]) + lift
    },
  }
}

// Falls. s runs from 0 when the legs give up. "from" is the pose they were holding.
// Returns the joints, a small hop for the bounce, and whether the body has landed.
export const LAND = [2.35, 2.75, 2.2, 2.9]
const out = new Float32Array(SIZE), mid = new Float32Array(SIZE)
const ease = (a, b, s) => smoothstep(s, a, b)
const drop = (a, b, s) => clamp((s - a) / (b - a), 0, 1) ** 2.6 // gravity, in slow motion
function bounce(s, land, height) {
  const a = s - land
  if (a < 0) return 0
  if (a < 0.44) return height * 4 * (a / 0.44) * (1 - a / 0.44)
  if (a < 0.7) return height * 0.28 * 4 * ((a - 0.44) / 0.26) * (1 - (a - 0.44) / 0.26)
  return 0
}
export function fall(kind, s, from, side) {
  const land = LAND[kind]
  let hop = 0
  if (kind === 0) {
    // Timber: goes stiff, thinks about it, then tips over like a tree.
    blend(out, from, stiff, ease(0, 0.4, s))
    const sway = Math.sin(s * 5.2) * 0.075 * (1 - ease(0.95, 1.25, s))
    const tip = drop(0.85, land, s)
    out[32] = sway - side * tip * Math.PI / 2
    out[5] += side * 0.35 * ease(land, land + 0.3, s)
    out[8] += 1.1 * ease(land, land + 0.25, s) * (side < 0 ? 1 : 0)
    out[20] -= 1.1 * ease(land, land + 0.25, s) * (side > 0 ? 1 : 0)
    hop = bounce(s, land, 0.17)
    out[32] += side * hop * 0.7
  } else if (kind === 1) {
    // Melt: knees first, a long sway, then face down with the hips last.
    blend(mid, from, slump, ease(0, 0.4, s))
    blend(out, mid, kneel, drop(0.35, 1.0, s))
    const sway = ease(1, 1.3, s) * (1 - ease(1.65, 2, s))
    out[2] += Math.sin((s - 1) * 7) * 0.16 * sway
    out[3] += 0.22 * sway
    const tip = drop(1.55, land, s), arms = ease(land - 0.35, land + 0.1, s), feet = drop(land + 0.35, land + 0.8, s)
    // Arms arrive with the floor. The shoes stay up a moment longer, then remember.
    for (let i = 0; i < 12; i++) out[i] = lerp(out[i], starfish[i], arms)
    for (let i = 18; i < 24; i++) out[i] = lerp(out[i], starfish[i], arms)
    for (const i of [12, 13, 14, 15, 24, 25, 26, 27]) out[i] = lerp(out[i], starfish[i], feet)
    out[30] = tip * Math.PI / 2
    out[35] = 0.03 - (0.51 * Math.sin(out[30]) + 0.03 * Math.cos(out[30]))
    const kick = bounce(s, land, 1)
    out[15] -= kick * 0.5; out[27] -= kick * 0.3; out[0] -= kick * 0.12
    hop = kick * 0.09
  } else if (kind === 2) {
    // Board: the pose never breaks. The floor comes to it.
    blend(out, from, stiff, 0.25 * ease(0.2, 0.6, s))
    out[31] = lerp(from[31], side * -0.5, ease(0, 0.6, s))
    out[30] *= 1 - ease(0, 0.5, s)
    const tip = drop(0.55, land, s)
    out[30] += -tip * Math.PI / 2 + Math.sin(s * 9) * 0.03 * (1 - ease(0.4, 0.7, s))
    const kick = bounce(s, land, 1)
    out[12] -= kick * 0.85; out[24] -= kick * 0.6
    blend(out, out, backflat, ease(land + 0.55, land + 1.5, s) * 0.85)
    out[30] = s > land + 0.55 ? -Math.PI / 2 : out[30]
    hop = kick * 0.12
  } else {
    // Curtain call: a turn and a half on the way down, sits, considers it, lies back.
    blend(mid, from, slump, ease(0, 0.35, s))
    const down = ease(0.25, 1.35, s)
    blend(out, mid, sit, down ** 1.6)
    out[31] = lerp(from[31], side * (Math.PI * 2 + 0.4), 1 - (1 - ease(0.1, 1.5, s)) ** 1.6)
    out[8] += Math.sin(down * Math.PI) * 1.1; out[20] -= Math.sin(down * Math.PI) * 1.1
    const wobble = ease(1.4, 1.6, s) * (1 - ease(1.95, 2.2, s))
    out[2] += Math.sin(s * 10) * 0.1 * wobble
    const tip = drop(1.95, land, s)
    out[30] = -tip * Math.PI / 2
    blend(out, out, backflat, ease(2.25, land + 0.1, s))
    out[30] = -tip * Math.PI / 2
    out[31] = lerp(from[31], side * (Math.PI * 2 + 0.4), 1 - (1 - ease(0.1, 1.5, s)) ** 1.6)
    out[35] = -0.1 + 0.9 * Math.sin(-out[30]) * -1 + 0.1 * Math.cos(out[30])
    const kick = bounce(s, land, 1)
    out[12] -= kick * 0.7; out[24] -= kick * 0.95
    hop = kick * 0.07
  }
  // Everything gives a little when it meets the floor, then forgets about it.
  const give = (at, power) => { const a = s - at; return a < 0 ? 0 : power * Math.exp(-a * 6.5) * Math.cos(a * 17) * Math.min(1, a * 22) }
  const flat = give(land, 0.24) + (kind === 1 ? give(1, 0.13) : kind === 3 ? give(1.3, 0.13) : 0) - 0.07 * ease(land - 0.45, land - 0.05, s) * (s < land ? 1 : 0)
  return { joints: out, hop, flat, landed: s > land }
}
