import { npcPose } from '../core/npc-motion.js'
// What passers-by do with their heads and hands, drawn over standing, walking or sitting. Every
// pose gets motion.js's kit, the same targets its emotes are drawn with, so hands land where they
// are aimed and planted feet stay planted. e is seconds since the pose began, s the busier side
// (-1 is the right hand).
//
// own:   the pose places the hands itself, so they are not drawn in to the sides.
// away:  the eyes have somewhere else to be than on whoever is nearby.
// ease:  seconds to get into it and out again.
const { sin, max, min, PI } = Math
const smooth = (v, a, b) => { const f = min(1, max(0, (v - a) / (b - a))); return f * f * (3 - 2 * f) }

function listen(k, e, s) {
  const { bone, swing } = k
  // Head on one side, a couple of small nods and then a pause.
  const nod = max(0, sin(e * 8)) * max(0, sin(e * 2.2 + 0.4))
  swing(bone.NECK, 0.04 + 0.09 * nod, 0.04 * s, 0.11 * s); swing(bone.HEAD, 0.1 * nod, 0.05 * s, 0.15 * s)
  swing(bone.CHEST, 0.055, 0, 0.02 * s)
}

function explain(k, e, s) {
  const { bone, swing, arm, hand, curl, X, waist, tall } = k
  // One forearm up at waist height, palm half up, marking the words.
  const beat = max(0, sin(e * 6.2)) * (0.6 + 0.4 * sin(e * 1.9)), wide = sin(e * 2.3)
  swing(bone.CHEST, 0.02, -0.06 * s, 0); swing(bone.NECK, 0.04 * beat, -0.05 * s * wide, 0)
  k.forward()
  arm(s, s * (X * 0.65 + 0.06 + 0.035 * wide), waist + (0.17 + 0.065 * beat) * tall, 0.22 + 0.025 * beat, 1, -0.7, -0.6)
  hand(s, -s * 0.22, 0.1 + 0.24 * beat, 1, s, 0.45, 0)
  curl(s, 0.12 + 0.08 * (1 - beat), 0)
}

function check(k, e, s, sitting) {
  const { bone, swing, thumb } = k
  // Standing, the recorded texting carries the arms; on a bench they are placed here.
  if (sitting) {
    const { arm, hand, curl, forward, S } = k
    swing(bone.SPINE, 0.06, 0, 0); swing(bone.CHEST, 0.06, 0, 0); swing(bone.NECK, 0.2, -0.04, 0); swing(bone.HEAD, 0.2, -0.04, 0)
    forward()
    const c = k.at(bone.CHEST), y = c[1] - 0.085, z = c[2] + 0.31
    arm(-1, -0.085, y, z, 1, -0.9, -0.15); hand(-1, 0.45, 0.25, 0.86, -0.5, 0.7, -0.5); curl(-1, 0.42, 0.35)
    arm(1, 0.075, y - 0.045, z - 0.02, 1, -0.9, -0.15); hand(1, -0.7, 0.2, 0.68, 0.35, 0.8, -0.45); curl(1, 0.5, 0.1)
  }
  thumb(-1, max(0, sin(e * 9)) * (sin(e * 1.3) > -0.3 ? 1 : 0))
}

function stretch(k, e, s) {
  const { bone, swing, arm, hand, curl, plant, keep, forward, H } = k
  const up = smooth(e, 0, 0.7), sway = sin(e * 2.1) * up
  plant()
  swing(bone.HIPS, 0, 0, 0.025 * sway); swing(bone.SPINE, -0.06 * up, 0, -0.07 * sway)
  swing(bone.CHEST, -0.1 * up, 0, -0.06 * sway); swing(bone.NECK, -0.04 * up, 0, 0); swing(bone.HEAD, -0.04 * up, 0, 0.05 * sway)
  swing(bone.CLAVICLE[1], 0, 0, 0.24 * up); swing(bone.CLAVICLE[-1], 0, 0, -0.24 * up)
  H[0] += 0.015 * sway
  keep(); forward()
  const h = k.at(bone.HEAD)
  for (const side of [1, -1]) {
    // Both arms over the head, wrists nearly together, one reaching a little further.
    arm(side, h[0] + side * 0.085, h[1] + 0.31 + 0.02 * side * s, h[2] - 0.02, 1, 0.15, 0.15)
    hand(side, -side * 0.5, 1, -0.05, 0, 0.1, -1); curl(side, 0.35, 0.3)
  }
}

function brace(k, e, s) {
  const { bone, swing, arm, hand, curl, plant, keep, forward, H, S } = k
  // Something is about to hit: weight back, arms up in front, face turned out of the way.
  const jolt = smooth(e, 0, 0.14), settle = 1 - 0.25 * smooth(e, 0.35, 0.8)
  plant()
  H[1] -= 0.075 * jolt * settle; H[2] -= 0.075 * jolt
  swing(bone.HIPS, 0.05, 0.09 * s, 0); swing(bone.SPINE, -0.14 * jolt, 0.08 * s, 0.03 * s); swing(bone.CHEST, -0.04, 0.12 * s, 0)
  swing(bone.NECK, 0.1, 0.35 * s * jolt, 0.08 * s); swing(bone.HEAD, 0.1, 0.4 * s * jolt, 0.08 * s)
  swing(bone.CLAVICLE[1], 0, 0, 0.16 * jolt); swing(bone.CLAVICLE[-1], 0, 0, -0.16 * jolt)
  keep(); forward()
  const c = k.at(bone.CHEST)
  for (const side of [1, -1]) {
    const high = side === -s ? 0.06 : 0
    arm(side, c[0] + side * (0.15 + high), S - 0.13 + high + H[1], c[2] + 0.31 - high * 0.5, 1, -1, -0.1)
    hand(side, -side * 0.15, 1, 0.25, -side, 0, 0.25); curl(side, 0.16, 0.05)
  }
}

function nod(k, e) {
  const { bone, swing } = k
  const n = sin(min(1, e / 0.75) * PI)
  swing(bone.CHEST, 0.025 * n, 0, 0); swing(bone.NECK, 0.13 * n, 0, 0); swing(bone.HEAD, 0.14 * n, 0, 0)
}

function wave(k, e, s) {
  const { bone, swing, arm, hand, curl, forward, X, S } = k
  // Elbow low and out, hand at shoulder height, swinging from side to side.
  const u = sin(e * PI * 2 * 2.1) * smooth(e, 0.12, 0.35)
  swing(bone.CHEST, 0, 0.05 * s, -0.035 * s); swing(bone.NECK, 0, 0, 0.06 * s); swing(bone.CLAVICLE[s], 0, 0, s * 0.08)
  forward()
  arm(s, s * (X + 0.14 + 0.055 * u), S - 0.04, 0.2, 1, -1, -0.15)
  hand(s, s * (0.1 + 0.42 * u), 1, 0.12, -s, 0.1 * u, 0); curl(s, 0.06, 0)
}

function recover(k, e) {
  const { bone, swing, arm, hand, curl, plant, keep, forward, H, tall } = k
  // Doubled over with hands on the thighs, getting the breath back.
  const air = sin(e * 4.6)
  plant()
  H[1] -= (0.16 + 0.006 * air) * tall; H[2] -= 0.15 * tall
  swing(bone.HIPS, 0.27, 0, 0); swing(bone.SPINE, 0.34, 0, 0); swing(bone.CHEST, 0.21 - 0.045 * air, 0, 0)
  swing(bone.NECK, -0.25, 0, 0); swing(bone.HEAD, -0.23 + 0.05 * air, 0, 0)
  swing(bone.CLAVICLE[1], 0, 0, 0.1 + 0.05 * air); swing(bone.CLAVICLE[-1], 0, 0, -0.1 - 0.05 * air)
  keep(); forward()
  for (const side of [1, -1]) {
    const h = k.at(bone.HIP[side]), n = k.at(bone.KNEE[side])
    const x = h[0] * 0.08 + n[0] * 0.92, y = h[1] * 0.08 + n[1] * 0.92, z = h[2] * 0.08 + n[2] * 0.92
    arm(side, x + side * 0.035, y + 0.115, z + 0.02, 1, 0.05, -0.35)
    hand(side, -side * 0.35, -1, 0.15, -side, 0.1, 0.25); curl(side, 0.12, 0.1)
  }
}

function lounge(k, e) {
  const { bone, swing, arm, hand, curl, forward, step, H, X, leg } = k
  // Back on both hands, one leg long and the other knee up.
  swing(bone.SPINE, -0.2, 0, 0); swing(bone.CHEST, -0.13, 0, 0); swing(bone.NECK, 0.2, 0.18 * sin(e * 0.5), 0); swing(bone.HEAD, 0.1, 0.12 * sin(e * 0.5), 0)
  swing(bone.CLAVICLE[1], 0, 0, 0.18); swing(bone.CLAVICLE[-1], 0, 0, -0.18)
  forward()
  const hips = k.at(bone.HIPS)
  step(1, 0.13, 0.009, hips[2] + leg * 0.93, 0.14, -0.8, 0.1, 3)
  step(-1, -0.14, 0.009, hips[2] + leg * 0.46, -0.06, 0, 0.12, 4)
  for (const side of [1, -1]) {
    arm(side, side * (X + 0.075), 0.085, hips[2] - 0.34, 0.5, -0.1, -1)
    hand(side, side * 0.75, -0.18, -0.65, side * 0.4, 0, 1); curl(side, 0.04, 0.05)
  }
}

export const poses = {
  [npcPose.listen]: { draw: listen, ease: 0.35 },
  [npcPose.explain]: { draw: explain, ease: 0.4 },
  [npcPose.check]: { draw: check, ease: 0.45, away: true },
  [npcPose.stretch]: { draw: stretch, ease: 0.5, own: true, away: true },
  [npcPose.brace]: { draw: brace, ease: 0.13, own: true, away: true },
  [npcPose.nod]: { draw: nod, ease: 0.2 },
  [npcPose.wave]: { draw: wave, ease: 0.34 },
  [npcPose.recover]: { draw: recover, ease: 0.4, own: true, away: true },
  [npcPose.lounge]: { draw: lounge, ease: 0.6, own: true },
}
