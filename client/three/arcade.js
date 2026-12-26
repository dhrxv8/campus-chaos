// The stage every mini game plays on. It owns the clock, the players' bodies, tags and
// camera kicks, and hands each game one small kit. A game module never touches view.js.
import * as T from 'three'
import { unit, release } from './geometry.js'
import { student } from './actors.js'
import { sites } from '../core/world.js'
import { sfx } from '../arcade-audio.js'
import * as golf from './games/golf.js'
import * as pong from './games/pong.js'
import * as mogoff from './games/mogoff.js'
import * as pool from './games/pool.js'
import * as hoops from './games/hoops.js'
const stages = { golf, pong, mogoff, pool, hoops }

export function arcadeStage(scene, height, camera, kick) {
  let game, id, seen, wired = {}, offset = null, shake = 0
  const bodies = new Set(), kicked = new T.Vector3()
  // Server time on a steady local clock. Snapshots arrive unevenly; rhythm and replays must not.
  function clock(time) {
    const now = performance.now() / 1000, next = time - now
    if (offset === null || Math.abs(next - offset) > 0.35) offset = next
    else offset += (next - offset) * 0.03
    return now + offset
  }
  function body(style) {
    const root = new T.Group(), person = student(style)
    root.add(person)
    const bones = {}
    person.traverse((o) => { if (o.isBone) bones[o.name] = o })
    bodies.add(root)
    return {
      root, person, bones,
      // Emotes come from actors.js. "pose" then overrides named bones, eased by "mix".
      animate(t, { speed = 0, emote = 0, sitting = false, pose = null, mix = 1 } = {}) {
        person.userData.animate(t, speed, emote, 0, sitting, 0)
        if (pose) for (const [name, r] of Object.entries(pose)) {
          const b = bones[name]
          if (!b) continue
          b.rotation.set(
            b.rotation.x + (r[0] - b.rotation.x) * mix,
            b.rotation.y + (r[1] - b.rotation.y) * mix,
            b.rotation.z + (r[2] - b.rotation.z) * mix,
          )
        }
      },
      remove() { bodies.delete(root); release(root) },
    }
  }
  function close() {
    if (!game) return
    game.dispose?.()
    for (const root of bodies) release(root)
    bodies.clear()
    scene.remove(game.root)
    game.root.traverse((o) => {
      if (!o.isMesh || o.userData.shared) return
      if (o.geometry.userData.own) o.geometry.dispose()
    })
    wired.hud?.replaceChildren()
    game = id = null
    offset = null
  }
  return {
    wire(next) { wired = next },
    get current() { return game },
    // Returns the running stage, or null on campus. Opens and closes scenes as matches change.
    sync(state) {
      const m = state?.match
      const want = m ? m.code + ':' + m.game : null
      if (want !== id) {
        close()
        if (m) {
          const root = new T.Group()
          scene.add(root)
          game = stages[m.game].create({
            T, root, scene, camera, unit, height, sites, body, sfx, hud: wired.hud,
            act: (type, data) => wired.send?.('match', { ...data, op: 'act', type }),
            shake: (power = 0.3) => { shake = Math.max(shake, power) },
          })
          game.root = root
          seen = state.play?.events?.at(-1)?.n || 0
          id = want
        }
      }
      return game
    },
    frame(state, t, dt, focus, tag) {
      const now = clock(state.time)
      for (const e of state.play?.events || []) if (e.n > seen) {
        seen = e.n
        wired.event?.(e, state)
        game.event?.(e, state)
      }
      game.frame({ state, match: state.match, play: state.play, me: state.match.you, now, t, dt, focus, tag })
      if (shake > 0.002) {
        kicked.set(Math.sin(t * 91), Math.sin(t * 77 + 1), Math.sin(t * 83 + 2)).multiplyScalar(shake * 0.12)
        camera.position.add(kicked)
        shake *= Math.exp(-dt * 6)
      }
      camera.updateMatrixWorld()
    },
  }
}
