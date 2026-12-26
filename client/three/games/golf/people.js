// Golfers. Named poses on springs, and a putter that always joins both hands to the ball.
import * as T from 'three'
import { parts, soft, cyl, group, ease, own, mesh } from './look.js'
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const names = ['spine', 'neck', 'shoulder1', 'shoulder-1', 'elbow1', 'elbow-1', 'hip1', 'hip-1', 'knee1', 'knee-1']
// "1" is the left arm, "-1" the right.
const poses = {
  address: { spine: [0.42, 0, 0], neck: [0.12, 0, 0], shoulder1: [-0.66, 0, -0.24], elbow1: [-0.22, 0, 0], 'shoulder-1': [-0.66, 0, 0.24], 'elbow-1': [-0.26, 0, 0], hip1: [-0.18, 0, 0.12], 'hip-1': [-0.18, 0, -0.12], knee1: [0.32, 0, 0], 'knee-1': [0.32, 0, 0] },
  stand: { spine: [0.02, 0, 0.02], shoulder1: [0.12, 0, 0.32], elbow1: [-1.15, 0, -0.5], 'shoulder-1': [-0.3, 0, -0.12], 'elbow-1': [-0.35, 0, 0] },
  joy: { spine: [-0.16, 0, 0], neck: [-0.2, 0, 0], shoulder1: [-0.3, 0, 2.6], elbow1: [-0.4, 0, 0], 'shoulder-1': [-0.3, 0, -2.6], 'elbow-1': [-0.3, 0, 0], hip1: [-0.1, 0, 0.16], 'hip-1': [-0.1, 0, -0.16], knee1: [0.2, 0, 0], 'knee-1': [0.2, 0, 0] },
  pump: { spine: [0.18, -0.25, 0], neck: [-0.05, 0.2, 0], shoulder1: [-0.7, 0, 0.2], elbow1: [-2, 0, 0], 'shoulder-1': [-0.5, 0, -0.25], 'elbow-1': [-1.7, 0, 0], hip1: [-0.5, 0, 0.1], knee1: [0.8, 0, 0], 'hip-1': [-0.1, 0, -0.1], 'knee-1': [0.35, 0, 0] },
  hands: { spine: [-0.12, 0, 0], neck: [-0.25, 0, 0], shoulder1: [-2.35, 0, 0.62], elbow1: [-2.05, 0, -0.5], 'shoulder-1': [-2.35, 0, -0.62], 'elbow-1': [-2.05, 0, 0.5] },
  palm: { spine: [0.28, 0, 0], neck: [0.42, 0, 0], shoulder1: [-1.62, 0, -0.32], elbow1: [-2.1, 0, 0], 'shoulder-1': [-0.2, 0, -0.1], 'elbow-1': [-0.2, 0, 0] },
  crushed: { spine: [0.85, 0, 0], neck: [0.5, 0, 0], shoulder1: [-0.7, 0, 0.1], elbow1: [-0.15, 0, 0], 'shoulder-1': [-0.7, 0, -0.1], 'elbow-1': [-0.15, 0, 0], hip1: [-0.3, 0, 0.12], 'hip-1': [-0.3, 0, -0.12], knee1: [1.5, 0, 0], 'knee-1': [1.5, 0, 0] },
  clap: { spine: [0.06, 0, 0], shoulder1: [-1.15, 0, -0.28], elbow1: [-0.9, 0, 0], 'shoulder-1': [-1.15, 0, 0.28], 'elbow-1': [-0.9, 0, 0] },
  laugh: { spine: [0.5, 0, 0], neck: [-0.1, 0, 0.1], shoulder1: [-0.55, 0, -0.25], elbow1: [-1.5, 0, 0], 'shoulder-1': [-1.5, 0, -0.1], 'elbow-1': [-0.15, 0, 0], knee1: [0.2, 0, 0], 'knee-1': [0.2, 0, 0] },
}
const V = () => new T.Vector3()
const a = V(), b = V(), c = V(), up = new T.Vector3(0, 1, 0), P = V()

export function golfer(kit, parent, style, color) {
  const body = kit.body(style), { root, bones } = body, have = {}, eye = V()
  parent.add(root)
  // The rig's spine turns about the feet. Move it as it turns, so people bend at the waist.
  const rest = bones.spine.position.clone(), waist = new T.Vector3(0, bones.hip1.position.y + 0.02, 0)
  const fore = (bones['elbow-1']?.position.length() || 0.3) * 1.15
  // The putter: head at the bottom, shaft stretched to wherever the hands are.
  const club = group(parent), shaft = group(club), s = parts(shaft), h = parts(club)
  cyl(s.metal, 0, 0.5, 0, 0.011, 0.009, 1, 0xe9e4da, 12)
  cyl(s.matte, 0, 0.93, 0, 0.021, 0.017, 0.22, 0x2a2430, 14)
  s.done()
  soft(h.gloss, 0, 0.012, 0.03, 0.06, 0.05, 0.22, color, 0.022); soft(h.metal, 0.028, 0.012, 0.03, 0.016, 0.044, 0.2, 0xf1ece2, 0.007)
  h.done()
  const blob = mesh(parent, own(new T.CircleGeometry(0.34, 24)), new T.MeshBasicMaterial({ color: 0x1a1024, transparent: true, opacity: 0.22, depthWrite: false }), 0, 0, 0)
  blob.rotation.x = -Math.PI / 2; blob.castShadow = blob.receiveShadow = false; blob.renderOrder = 2; blob.userData.temporary = true
  const head = V(), grip = V(), hand = (side, out) => { const e = bones['elbow' + side]; return e ? out.set(0, -fore, 0).applyMatrix4(e.matrixWorld) : out.copy(root.position).setY(root.position.y + 1) }
  let dip = 0, dipV = 0, first = true
  return {
    body, root, club,
    place(x, y, z, yaw) { root.position.set(x, y, z); root.rotation.y = yaw; first = true },
    // mode: address | any pose. swing: radians, negative is the backswing. watch: local point.
    frame(t, dt, { mode = 'stand', swing = 0, hop = 0, low = 0, wobble = 0, watch = null, shown = true } = {}) {
      root.visible = club.visible = blob.visible = shown
      if (!shown) return
      const pose = Object.fromEntries(Object.entries(poses[mode] || poses.stand).map(([k, v]) => [k, [...v]]))
      if (mode === 'address') {
        pose.spine[1] += swing * 0.42; pose.shoulder1[2] += swing; pose['shoulder-1'][2] += swing
        pose.spine[2] = swing * -0.05; pose.neck[1] = -swing * 0.36
        if (swing > 0) pose['knee-1'][0] += swing * 0.35
      }
      if (mode === 'clap') { const k = Math.abs(Math.sin(t * 9)) * 0.3; pose.shoulder1[2] += k; pose['shoulder-1'][2] -= k }
      if (mode === 'laugh') pose.spine[0] += Math.sin(t * 17) * 0.07
      if (wobble) { pose.spine[2] = (pose.spine[2] || 0) + Math.sin(t * 8) * 0.16 * wobble; pose.neck ||= [0, 0, 0]; pose.neck[2] += Math.sin(t * 8 + 1) * 0.12 * wobble }
      if (watch && mode !== 'address' && mode !== 'palm' && mode !== 'crushed') {
        const off = Math.atan2(watch.x - root.position.x, watch.z - root.position.z) - root.rotation.y, d = Math.hypot(watch.x - root.position.x, watch.z - root.position.z)
        const yaw = clamp(Math.atan2(Math.sin(off), Math.cos(off)), -1.1, 1.1)
        eye.set(clamp((root.position.y + 1.5 - watch.y) / Math.max(1, d), -0.6, 0.55) * 0.8, yaw * 0.7, 0)
        pose.neck = [eye.x - (pose.spine?.[0] || 0) * 0.6, eye.y, pose.neck?.[2] || 0]
        pose.spine = [pose.spine?.[0] || 0, (pose.spine?.[1] || 0) + yaw * 0.3, pose.spine?.[2] || 0]
      }
      // Springs give every pose a little overshoot. The club arm is stiffer, so contact stays crisp.
      const stiff = mode === 'address' ? 900 : 170, damp = 2 * (mode === 'address' ? 0.85 : 0.55) * Math.sqrt(stiff), n = Math.max(1, Math.ceil(dt / 0.008)), q = dt / n
      for (const k of names) {
        const to = pose[k] || [k.startsWith('elbow') ? -0.25 : 0, 0, 0], j = (have[k] ??= { r: [...to], v: [0, 0, 0] })
        for (let i = 0; i < 3; i++) {
          if (first) { j.r[i] = to[i] || 0; j.v[i] = 0 }
          for (let m = 0; m < n; m++) { j.v[i] += (((to[i] || 0) - j.r[i]) * stiff - j.v[i] * damp) * q; j.r[i] += j.v[i] * q }
        }
      }
      for (let m = 0; m < n; m++) { dipV += ((low - dip) * 190 - dipV * 17) * q; dip += dipV * q }
      const beat = Math.abs(Math.sin(t * 6.2)), breath = Math.sin(t * 2.1) * 0.006
      body.animate(t, { pose: Object.fromEntries(names.map((k) => [k, have[k].r])) })
      bones.spine.position.copy(waist).applyEuler(bones.spine.rotation).negate().add(waist).add(rest)
      body.person.position.y = beat * 0.26 * hop - dip
      const sq = hop ? (beat - 0.4) * 0.09 * hop : breath
      body.person.scale.y = 1 + sq
      root.updateWorldMatrix(true, true)
      blob.position.set(root.position.x, root.position.y + 0.012, root.position.z); blob.scale.setScalar(1 - beat * 0.3 * hop)
      hand(1, a); hand(-1, b)
      if (mode === 'address') {
        grip.copy(a).lerp(b, 0.5)
        // The head swings on an arc about the shoulders and meets the ball at the bottom.
        P.set(-0.1, 1.25, 0.16); head.set(-0.1, 0.035, 0.6).sub(P).applyAxisAngle(c.set(0, 0, 1), swing).add(P)
        head.y = Math.max(0.035, head.y)
        root.localToWorld(head)
      } else {
        grip.copy(b)
        const e = bones['elbow-1']
        c.setFromMatrixPosition(e.matrixWorld)
        c.subVectors(b, c).normalize()
        // Carried low it hangs, raised high it points at the sky.
        c.y -= 0.35; c.normalize()
        head.copy(b).addScaledVector(c, 0.86)
      }
      parent.worldToLocal(head); parent.worldToLocal(grip)
      if (mode !== 'address') head.y = Math.max(root.position.y + 0.03, head.y)
      club.position.copy(head)
      c.subVectors(grip, head)
      const len = c.length() + 0.12
      club.quaternion.setFromUnitVectors(up, c.normalize())
      club.quaternion.multiply(turn.setFromAxisAngle(up, root.rotation.y))
      shaft.scale.y = len
      first = false
    },
    remove() { body.remove() },
  }
}
const turn = new T.Quaternion()
// Backswing eases out with the power held, then whips through and settles past the ball.
export function stroke(k, power) {
  const back = -(0.18 + power * 0.72), on = 0.2 + power * 0.95
  if (k < 0) return back
  if (k < 0.1) return back * (1 - (k / 0.1) ** 1.7)
  return k < 0.34 ? on * ease((k - 0.1) / 0.24) : on
}
