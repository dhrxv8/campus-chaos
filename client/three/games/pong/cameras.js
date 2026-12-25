// The director. Positions are in "viewer space": you are always at the near end, +z.
import * as T from 'three'
import { TABLE, side, team, spot } from './shared.js'
import { clamp } from '../../../core/config.js'
const top = TABLE.top
export function director(kit) {
  const eye = new T.Vector3(0, 2.4, 5), look = new T.Vector3(0, 1, 0), a = new T.Vector3(), b = new T.Vector3(), out = new T.Vector3()
  let key = '', fov = 44
  // Each shot is [name, eye, look, fov, ease per second]. A new name with ease 0 is a hard cut.
  function choose(s) {
    const { t, narrow, me, play, phase, f, ball, cup, seats, act, tau, shot, after, focusSeat } = s
    const wide = narrow ? 1.28 : 1, mine = (seat) => team(seat) === (me < 0 ? 0 : team(me))
    const face = (seat, dist) => {
      const p = seats[seat]
      if (!p) return null
      const x = p.x * f, z = p.z * f, s1 = Math.sign(z) || 1
      return [[x + 0.55 * s1, 1.7, z - s1 * dist], [x, (s.heads[seat] || 2) * 0.86, z]]
    }
    if (phase === 'lobby' || !play.cups?.length) {
      const g = 0.42 + 0.4 * Math.sin(t * 0.11), r = narrow ? 5 : 4.3, p = [Math.sin(g) * r, 1.95 + 0.2 * Math.sin(t * 0.17), Math.cos(g) * r]
      return ['lobby', p, narrow ? [0, -0.55, 0] : [-1.15 * Math.cos(g), 0.98, 1.15 * Math.sin(g)], narrow ? 58 : 42, 0.9]
    }
    if (play.stage === 'over' || phase === 'done') {
      const w = play.winner < 0 ? 0 : play.winner, who = face(w, 2.5 + 0.25 * Math.sin(t * 0.3)), swing = Math.sin(t * 0.35) * 0.5
      if (who) return ['over', [who[0][0] + swing, 1.55, who[0][2]], [who[1][0], narrow ? 0.72 : 0.92, who[1][2]], narrow ? 62 : 48, 0]
    }
    if (shot && cup && (s.slow || (after >= 0 && after < s.linger))) {
      const [x, , z] = cup, k = s.slow ? 1 : 1.45, sx = x > 0.1 ? -1 : 1, toward = z < 0 ? 1 : -1
      return [s.slow ? 'cup' : key === 'cup' ? 'cup' : 'splash', [x + (s.tall ? 0.42 : 0.5) * sx * k, top + (narrow ? 0.46 : 0.4) * k, z + (s.tall ? 0.6 : 0.3) * k * toward], [x, top + (s.tall ? 0.42 : 0.1), z], (narrow ? 46 : 34) * (s.tall ? 1.55 : 1), key === 'cup' || key === 'splash' ? 5 : 0]
    }
    if (shot && after >= s.linger && focusSeat >= 0) {
      const w = face(focusSeat, 1.85)
      if (w) return ['react' + focusSeat, [w[0][0], w[0][1], w[0][2]], w[1], narrow ? 50 : 38, key === 'react' + focusSeat ? 1.5 : 0]
    }
    if (me < 0) {
      const hot = shot && ball && tau > 0 ? ball : null
      return ['watch', [narrow ? 2.5 : 2.75, narrow ? 3.1 : 2.55, (narrow ? 3.7 : 2.95)], hot ? [hot[0] * 0.4, 0.95, hot[2] * 0.35 - 0.1] : [0, 0.92, -0.15], 42 * wide, 2.2]
    }
    const n = Math.max(2, s.count), u = act && mine(act.seat) ? spot(act.seat, n).x * f : 0
    if (shot && tau > 0.06 && mine(shot.seat) && ball) {
      const k = clamp(tau * 2.2, 0, 1)
      return ['chase', [u * 0.5 + ball[0] * 0.35 + 0.16, Math.max(1.35, ball[1] + 0.34), Math.max(0.55, ball[2] + 1.5 - k * 0.25)], [ball[0] * 0.5, 1.02 + (ball[1] - 0.86) * 0.25, Math.min(-0.9, ball[2] - 0.4)], 43 * wide, 4.6]
    }
    if (act && !mine(act.seat)) {
      const lean = shot && tau > 0 ? 1 : 0
      return ['guard', [0.7, 1.98 - lean * 0.1, narrow ? 3.7 : 3.25], [0.1, narrow ? 0.98 : 1.14, -0.9 + lean * 0.4], 39 * wide, 2.6]
    }
    // Over the right shoulder, low enough to feel the table's length.
    return ['aim', [u + 0.6, narrow ? 2.05 : 1.96, narrow ? 3.6 : 3.02], [u * 0.25 + 0.1, narrow ? 0.98 : 1.13, -0.95], (narrow ? 50 : 38) - (s.pull || 0) * 3, key === 'chase' ? 3.4 : 3]
  }
  return {
    get name() { return key },
    cut() { key = '' },
    frame(s, dt) {
      const plan = choose(s), [name, p, l, angle, rate] = plan
      a.set(...p)
      b.set(...l)
      const cut = name !== key && (!rate || !key || /^(cup|react|over|splash)/.test(key)), k = cut ? 1 : 1 - Math.exp(-dt * (rate || 4))
      key = name
      eye.lerp(a, k)
      look.lerp(b, k)
      fov += (angle - fov) * k
      const cam = kit.camera
      cam.position.copy(kit.root.localToWorld(out.copy(eye)))
      cam.fov = fov
      cam.updateProjectionMatrix()
      cam.lookAt(kit.root.localToWorld(out.copy(look)))
      cam.updateMatrixWorld()
    },
    side,
  }
}
