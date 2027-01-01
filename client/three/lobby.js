import * as T from 'three'
import { unit } from './geometry.js'
import { student } from './actors.js'
import { cast } from '../core/story.js'
import { elevation } from '../geo/navigation.js'

// The start screen: the Old Main walk early in the morning. The camera floats down from above the
// palms to eye level, where your character waits. Points are in tiles, height in metres.
export const lobbyHour = 7.2
const ground = 0.9375, glide = 7.5
const path = new T.CatmullRomCurve3([
  new T.Vector3(796, 27, 975), new T.Vector3(799.5, 17, 985), new T.Vector3(802, 6.2, 994), new T.Vector3(802.2, 1.5, 1000.2),
])
const smooth = (x) => x * x * x * (x * (x * 6 - 15) + 10)
export function lobby(scene) {
  const root = new T.Group(), eye = new T.Vector3(), aim = new T.Vector3(), to = new T.Vector3(), at = new T.Vector3()
  scene.add(root)
  let hero, shown, began, near = 0, last = 0, walkers
  const floor = (x, z) => elevation(x, z) * unit
  function crowd() {
    return [[801.1, 1013, 1, 0, 1.05], [803.9, 1021, -1, 3, .95], [804.7, 1022, -1, 1, .95], [800.6, 1027, 1, 5, 1.15], [803.4, 1009.5, 1, 2, 1]].map(([x, z, way, look, pace], i) => {
      const who = student({ npc: true, id: 'npc' + i, look, ...cast[look].style, skin: (i * 2 + 1) % 6, outfit: [4, 2, 3, 5, 0][i], features: i % 4 })
      who.rotation.y = way > 0 ? 0 : Math.PI
      root.add(who)
      return { who, x, z, way, pace }
    })
  }
  return {
    root,
    // stage: 'poster' shows the whole walk, 'cast' moves in on the character.
    frame(t, camera, focus, { look, chosen, playing, release }) {
      const dt = Math.min(.1, Math.max(0, t - last))
      last = t
      began ??= t
      if (shown !== look) {
        if (hero) { root.remove(hero); release(hero) }
        hero = student({ look, ...cast[look].style })
        hero.userData.glad = 1
        root.add(hero)
        shown = look
      }
      const tall = camera.aspect < 1, s = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)').matches ? 1 : Math.min(1, (t - began) / glide)
      const x = tall ? 802.25 : 801.35, z = tall ? 1003.9 : 1003
      hero.position.set(x * unit, floor(x, z), z * unit)
      hero.rotation.y = Math.PI + (tall ? 0 : .2) + Math.sin(t * .5) * .06
      hero.userData.animate(t, 0, playing ? 7 : !chosen && t - began > glide - 1.4 && t - began < glide + 1.4 ? 1 : 0, 0)
      if (!walkers && t - began > .4) walkers = crowd()
      for (const w of walkers || []) {
        w.z += w.way * w.pace * dt
        if (w.z > 1029) w.z = 1007
        if (w.z < 1007) w.z = 1029
        w.who.position.set(w.x * unit, floor(w.x, w.z), w.z * unit)
        w.who.userData.animate(t + w.x, w.pace, 0, 0)
      }
      near += ((chosen ? 1 : 0) - near) * (1 - Math.exp(-dt * 3.4))
      path.getPoint(smooth(s), eye)
      eye.set(eye.x * unit, eye.y + ground * unit, eye.z * unit)
      eye.x += Math.sin(t * .23) * .09
      eye.y += Math.sin(t * .31) * .035
      aim.set(802.35 * unit, ground * unit + (tall ? 3 : 3.6), 1040 * unit)
      // Up close: waist-up on a phone above the panel, full height beside it on a wide screen.
      at.copy(hero.position)
      const back = tall ? 5.4 : 3.5, side = tall ? 0 : .3 * camera.aspect * back * .62
      to.set(at.x - side, at.y + (tall ? 1.35 : 1.35), at.z - back)
      eye.lerp(to, near)
      to.set(at.x - side, at.y + (tall ? .1 : 1.02), at.z)
      // Aim along the same distance in both views so the turn between them stays even.
      aim.sub(eye).setLength(back).add(eye).lerp(to, near)
      camera.position.copy(eye)
      focus.copy(aim)
      camera.lookAt(focus)
    },
    clear(release) {
      for (const who of [hero, ...(walkers || []).map((w) => w.who)]) if (who) { root.remove(who); release(who) }
      hero = shown = walkers = undefined
    },
  }
}
