import * as T from 'three'
import { LINE, WINDUP } from '../../../core/games/hoops/shot.js'
import { group } from '../../geometry.js'
const { smoothstep } = T.MathUtils

// Bend both knees for the set, then extend through the elbows and hold the follow-through.
function form(t, power, aim) {
  const lift = smoothstep(t, -WINDUP, 0.012), reach = smoothstep(t, -0.16, 0.03), relax = smoothstep(t, 0.25, 0.84)
  const load = (power ? 1 : 0.5) * (1 - lift)
  const set = 0.92 + (power ? 0.44 : 0) + (power ? 0.94 : 1.38) * lift
  const pose = {
    spine: [0.06 * load - lift * 0.024, -aim * 0.13, 0],
    neck: [-0.18 - 0.06 * load, 0, 0],
  }
  for (const s of [-1, 1]) {
    pose['shoulder' + s] = [-set + relax * (s < 0 ? 1.27 : 1.75), 0, -s * 0.148 - 0.108]
    pose['elbow' + s] = [-1.43 + 1.06 * reach - 0.42 * relax, 0, -s * 0.161 - 0.175]
    pose['hip' + s] = [-0.32 * load, 0, s * 0.076]
    pose['knee' + s] = [0.64 * load, 0, 0]
  }
  return pose
}

export function players({ root, body }) {
  const cast = group(root), people = new Map(), left = new T.Vector3(), right = new T.Vector3()
  function student(key, style) {
    let actor = people.get(key)
    if (!actor) {
      actor = body({ ...style, pack: 4 })
      cast.add(actor.root)
      people.set(key, actor)
    }
    actor.root.visible = true
    return actor
  }
  function hand(actor, side, out) {
    const elbow = actor.bones['elbow' + side]
    return root.worldToLocal(elbow.localToWorld(out.set(0, -0.347, 0.023)))
  }
  return ({ match, play: p, now }, time, open, gentle, origin) => {
    for (const a of people.values()) a.root.visible = false
    const t = gentle ? 0 : now, seat = p.seat ?? 0
    const s = match.seats[seat], ready = p.shot == null, scored = p.points > 0
    if (s) {
      const hero = student('player' + seat + JSON.stringify(s.style), s.style)
      hero.root.position.set(-0.1, 0, LINE + 0.18)
      hero.root.scale.setScalar(1)
      hero.root.rotation.y = Math.PI
      const cheer = scored && !gentle && time >= p.shot.verdict
      const lift = smoothstep(time, -WINDUP, -0.01)
      hero.root.position.y = cheer ? Math.abs(Math.sin((time - p.shot.verdict) * 7)) * 0.16 : (gentle ? 0 : 0.056 * Math.sin(lift * Math.PI))
      if (cheer) hero.animate(t, { emote: 3 })
      else hero.animate(t, { pose: form(time, p.phase === 'power' || !ready, p.aim ?? 0) })
      hand(hero, -1, right)
      hand(hero, 1, left)
      origin.lerpVectors(left, right, 0.56)
      origin.z -= 0.08
      origin.y += 0.035 + 0.062 * lift
    }
    const other = match.seats[1 - seat]
    const backstage = (actor, i) => {
      const side = i % 2 ? 1 : -1, row = i >= 6 ? 1 : 0
      actor.root.position.set(side * ((row ? 0.61 : 1.16) + Math.floor((i % 6) / 2) * 0.67), 0.16 + row * 0.21, row ? -3.13 : -2.41)
      if (i === 12) actor.root.position.x = -2.6
      actor.root.rotation.y = -side * 0.17
      actor.root.scale.setScalar(row ? 0.85 : 0.94)
      if (!gentle && open > 0) actor.root.position.y += 0.119 * open * Math.abs(Math.sin(t * 6 + i))
      actor.animate(t + i, { pose: {
        shoulder1: [-1.38 * open, 0, open * (1.8 + 0.3 * Math.sin(t * 4 + i))],
        'shoulder-1': [-1.38 * open, 0, -open * (1.8 - 0.3 * Math.sin(t * 4 + i))],
        spine: [0, 0, 0.12 * open * Math.sin(5 * t + i)],
      } })
    }
    if (other) {
      const foe = student('player' + (1 - seat) + JSON.stringify(other.style), other.style)
      backstage(foe, 0)
    }
    match.watchers.forEach(({ id }, i) => {
      const n = id.charCodeAt(0) + id.charCodeAt(id.length - 1)
      backstage(student('fan' + id, { look: n % 6, outfit: n % 8, hat: n % 4, skin: (n + 3) % 6 }), i + 1)
    })
    for (const [key, a] of people) if (!a.root.visible) { a.remove(); people.delete(key) }
  }
}
