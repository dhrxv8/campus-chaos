// Shoves and falls for any body. The whole-body part moves a wrapper around the person, so it
// works on every model. The limbs are bent by joint name after the body has animated, and a
// body without those joints simply falls stiffly.
import * as T from 'three'
import { FALL } from '../core/falls.js'
const LAND = 0.36, RISE = FALL - 0.8
const axis = new T.Vector3(), bend = new T.Quaternion(), angle = new T.Euler()
const ease = (x) => x * x * (3 - 2 * x)
const part = (age, a, b) => Math.min(1, Math.max(0, (age - a) / (b - a)))

// How far over (0 to 1), how high off the ground, and how squashed, at one moment of a fall.
export function flop(age) {
  if (age < 0 || age >= FALL) return null
  if (age < LAND) {
    const k = age / LAND
    return { over: k * k, lift: Math.sin(k * Math.PI) * 0.3, squash: 1 + 0.1 * Math.sin(k * Math.PI), limp: Math.min(1, k * 2.5) }
  }
  const bounce = part(age, LAND, LAND + 0.5), rise = part(age, RISE, FALL)
  // Rocks forward past upright before standing still.
  const back = rise < 0.72 ? ease(rise / 0.72) * 1.1 : 1.1 - 0.1 * ease((rise - 0.72) / 0.28)
  return {
    over: (1 - 0.16 * Math.sin(bounce * Math.PI) * (1 - bounce * 0.5)) * (1 - back),
    lift: 0.1 * Math.sin(bounce * Math.PI) * (1 - bounce),
    squash: 1 - 0.14 * Math.sin(part(age, LAND, LAND + 0.22) * Math.PI) + 0.07 * Math.sin(part(rise, 0.72, 1) * Math.PI),
    limp: 1 - ease(part(rise, 0.25, 1)),
  }
}
const reach = (age) => (age < 0 || age > 0.5 ? 0 : age < 0.12 ? ease(age / 0.12) : 1 - ease((age - 0.12) / 0.38))
function joints(person) {
  if (person.userData.joints) return person.userData.joints
  const found = {}
  person.traverse((o) => { if (/^(shoulder|elbow|hip|knee)-?1$/.test(o.name)) found[o.name] = o })
  return (person.userData.joints = found)
}
// Call before animate(), which expects only its own rotations on the joints.
export function straighten(person) {
  if (!person.userData.bent) return
  person.userData.bent = false
  for (const o of Object.values(joints(person))) o.quaternion.identity()
}
// Call after animate(). `wrap` sits between the moving root and the person.
export function sprawl(wrap, person, q, time, yaw, pack) {
  const fall = flop(time - (q.fellAt ?? -99)), push = reach(time - (q.shoveAt ?? -99))
  wrap.quaternion.identity()
  wrap.position.set(0, 0, 0)
  wrap.scale.set(1, 1, 1)
  if (!fall && !push) return null
  // A body with joints draws its own falls and shoves (motion.js). The plank is for the rest.
  if (person.userData.bones) return fall
  const way = (fall ? q.fellDir : q.shoveDir) - yaw, x = Math.sin(way), z = Math.cos(way)
  axis.set(z, 0, -x)
  wrap.quaternion.setFromAxisAngle(axis, fall ? fall.over * 1.53 : push * 0.2)
  if (fall) {
    // Falling backwards lands on the backpack.
    wrap.position.y = fall.lift + fall.over * (z < 0 && pack ? 0.3 : 0.16)
    wrap.scale.set(1 + (1 - fall.squash) * 0.6, fall.squash, 1 + (1 - fall.squash) * 0.6)
  }
  const age = time - (q.fellAt ?? 0), kick = Math.sin(age * 23) * (age < LAND + 0.5 ? 1 : 0.12), w = fall ? fall.limp : push
  const set = (name, x, z) => {
    const o = joints(person)[name]
    if (o) o.quaternion.slerp(bend.setFromEuler(angle.set(x, 0, z)), w)
  }
  for (const k of [-1, 1]) {
    if (fall) {
      set('shoulder' + k, -0.35 + 0.4 * k * kick, k * (1.75 + 0.5 * kick))
      set('elbow' + k, -0.45 - 0.3 * kick, 0)
      set('hip' + k, -0.25 - 0.55 * k * kick, k * 0.3)
      set('knee' + k, 0.4 + 0.45 * k * kick, 0)
    } else {
      set('shoulder' + k, -1.5, k * 0.06)
      set('elbow' + k, -0.08, 0)
    }
  }
  person.userData.bent = true
  return fall
}
