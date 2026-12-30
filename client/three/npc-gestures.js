import { Euler, Quaternion } from 'three'
import { npcPose } from '../core/npc-motion.js'

const states = new WeakMap()
const euler = new Euler(), rotation = new Quaternion()
const hash = (id) => {
  let n = 0
  for (let i = 0; i < id.length; i++) n = (Math.imul(n, 31) + id.charCodeAt(i)) >>> 0
  return n
}

// The ordinary walk rig supplies feet and balance. These layers move only the upper body.
export function restoreNpcGesture(person) {
  const s = states.get(person)
  if (s) for (const [bone, base] of s.applied) bone.quaternion.copy(base)
}

function state(person, id) {
  let s = states.get(person)
  if (!s || s.rig !== person.userData.bones) {
    const seed = hash(id), arm = seed % 2 ? 1 : -1, rig = person.userData.bones
    const names = ['spine', 'neck', 'shoulder' + arm, 'elbow' + arm, 'shoulder' + -arm, 'elbow' + -arm]
    const bones = names.map((name) => {
      const bone = rig?.[name] || person.getObjectByName(name)
      return bone && [bone, new Quaternion()]
    })
    s = { rig, arm, bones, applied: [], pose: 0, began: 0, last: 0, value: 0, seed }
    states.set(person, s)
  }
  return s
}

const gestures = {
  [npcPose.listen]: (t) => [[0.02, 0, 0], [0.065 + 0.09 * Math.sin(4.6 * t), 0, 0.065]],
  [npcPose.explain]: (t) => [[0.04, 0.06 * Math.sin(t * 3.1), 0], [-0.08, 0, 0.04], [-0.26 - 0.15 * Math.sin(t * 5.7), 0, 0.12], [-0.64 - 0.13 * Math.sin(t * 5.2), -0.17, 0]],
  [npcPose.check]: (t) => [[0.095, 0, 0], [0.24 + 0.04 * Math.sin(t * 2.7), -0.12, 0], [-0.48, 0.14, 0.06], [-1.02, -0.16, 0]],
  [npcPose.stretch]: (t) => [[-0.075, 0, 0.045], [-0.12, 0.08, -0.08], [-0.28, 0, 0.34], [-0.65, 0, 0], [-0.12, 0, -0.24], [-0.45, 0, 0]],
  [npcPose.brace]: (t) => [[-0.09, 0, 0.08], [0.07, 0.26, 0], [-0.27, 0, 0.22], [-0.55, 0, 0], [-0.13, 0, -0.26], [-0.29, 0, 0]],
  [npcPose.nod]: (t) => [[0, 0, 0], [0.19 * Math.sin(Math.min(1, t) * Math.PI), 0, 0.055]],
  [npcPose.wave]: (t) => [[-0.035, 0.05, 0], [-0.05, 0, 0.12], [-0.52, -0.13, 0.68], [-1.47, 0, 0.18 * Math.sin(t * 12)]],
  [npcPose.recover]: (t) => [[0.15, 0, -0.085], [0.025, 0.22 * Math.cos(t * 1.9), 0.12], [-0.22, 0, 0.24], [-0.53, 0, 0]],
}

export function applyNpcGesture(person, id, pose, t, speed) {
  if (!states.has(person) && !gestures[pose]) return
  const s = state(person, id), dt = s.last ? Math.max(0, Math.min(0.1, t - s.last)) : 1 / 60
  s.last = t
  s.applied.length = 0
  if (gestures[pose] && pose !== s.pose) {
    s.pose = pose
    s.began = t
  }
  s.value += ((gestures[pose] ? 1 : 0) - s.value) * (1 - Math.exp(-dt * 12))
  if (s.value < 0.012) { s.pose = 0; return }
  const elapsed = (t - s.began) * (0.89 + s.seed % 23 / 100)
  const offsets = gestures[s.pose](elapsed)
  const weight = s.value * (s.pose === npcPose.brace || s.pose === npcPose.recover ? 1 : Math.max(0.25, 1 - speed * 0.38))
  for (let i = 0; i < offsets.length; i++) {
    const joint = s.bones[i]
    if (!joint) continue
    const [bone, base] = joint, [x, y, z] = offsets[i]
    base.copy(bone.quaternion)
    bone.quaternion.multiply(rotation.setFromEuler(euler.set(x * weight, y * weight * s.arm, z * weight * s.arm)))
    s.applied.push(joint)
  }
}
