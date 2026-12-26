// Student lounge. The only clock for the roll, pocket close-up and contact
// sounds is the shot published by the match, including for late spectators.
import * as T from 'three'
import { clamp } from '../../core/config.js'
import { R, X, Z, rack, target, legal, pockets, free, point } from '../../core/games/pool/table.js'
import { sample, warp } from '../../core/games/pool/sim.js'
import { lounge, TOP } from './pool/lounge.js'
import { pieces } from './pool/pieces.js'
import { hud } from './pool/hud.js'

const HEIGHT = TOP + R, GAP = 1.1
export function create(kit) {
  const { root, sites, unit, height, camera, sfx } = kit, site = sites.loft
  const gentle = matchMedia('(prefers-reduced-motion:reduce)').matches
  root.position.set(site.x * unit, height(site.x, site.y) + 32, site.y * unit)
  root.updateMatrixWorld(true)
  lounge(root)
  const table = pieces(root, camera), demo = rack(() => 0.57), cast = []
  const vec = new T.Vector3(), ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), -root.position.y - HEIGHT)
  const screen = (x, z) => {
    vec.set(x, HEIGHT, z).add(root.position).project(camera)
    return [(vec.x + 1) * innerWidth / 2, (1 - vec.y) * innerHeight / 2]
  }
  const onTable = (x, y) => {
    ray.setFromCamera({ x: 2 * x / innerWidth - 1, y: 1 - 2 * y / innerHeight }, camera)
    if (!ray.ray.intersectPlane(plane, vec)) return null
    vec.sub(root.position)
    return [vec.x, vec.z]
  }

  let play = {}, match, now = 0, me = -1, aim, sent = -1, changed = false, last = -1, locked = -1, moving = false
  let pointerId = null, replay = null, heard = -1, mood = null, slow = false, held = new Set()
  const mine = () => me >= 0 && match?.phase === 'play' && play.phase === 'aim' && me === play.seat && locked !== play.id
  function change(data) {
    if (!mine()) return
    panel.dismiss()
    Object.assign(aim, data)
    changed = true
  }
  function shoot() {
    if (!mine() || moving || (target(play) === 8 && aim.pocket < 0)) return
    panel.dismiss()
    locked = play.id
    kit.act('shoot', { id: play.id, ...aim })
  }
  const panel = hud(kit.hud, {
    shoot,
    level: (i) => kit.act('level', { i }),
    power: (power) => change({ power }),
    nudge: (d) => change({ angle: aim.angle + d * 0.0015 }),
    spin: (side, follow) => change({ side, follow }),
    call: (pocket) => { change({ pocket }); sfx.tick() },
    place: () => { if (mine() && play.hand) { panel.dismiss(); moving = !moving } },
  })
  function reset() {
    pointerId = null
    moving = changed = false
    held.clear()
    last = play.id
    locked = -1
    if (play.phase !== 'aim') return
    const [x, z] = play.balls[0], set = target(play)
    let angle = 0, min = Infinity
    for (const [id, b] of play.balls.entries()) {
      if (!b || !legal(set, id)) continue
      const d = Math.hypot(b[0] - x, b[1] - z)
      if (d < min) { angle = Math.atan2(b[1] - z, b[0] - x); min = d }
    }
    aim = { angle, power: play.break ? 0.98 : 0.38, side: 0, follow: 0, pocket: -1 }
  }
  function pointer(kind, x, y, e) {
    if (!mine()) return
    if (kind === 'down' && pointerId === null && e.button === 0) pointerId = e.pointerId
    if (e.pointerId !== pointerId) return
    if (kind === 'up' || kind === 'cancel') pointerId = null
    if (kind === 'cancel') return
    const q = onTable(x, y)
    if (!q) return
    if (moving) {
      if (kind !== 'up') return
      const pos = point(...q)
      if (!free(play.balls, pos, play.kitchen)) {
        panel.say('No room there', play.kitchen ? 'Stay behind the head line.' : 'Leave space around the cue ball.', now + 1.5)
        return
      }
      kit.act('place', { id: play.id, x: pos[0], z: pos[1] })
      moving = false
      changed = true
      return
    }
    const [a, b] = play.balls[0], dx = q[0] - a, dz = q[1] - b
    if (dx * dx + dz * dz >= R * R) change({ angle: Math.atan2(dz, dx) })
  }
  function key(code, down) {
    if (!down) { held.delete(code); return }
    if (!mine()) return
    if (code === 'Space' || code === 'Enter') return shoot()
    if (code === 'KeyB' && play.hand) { panel.dismiss(); moving = !moving }
    if (code === 'ArrowLeft' || code === 'ArrowRight') change({ angle: aim.angle + (code === 'ArrowLeft' ? -1 : 1) * 0.0015 })
    if (code === 'ArrowUp' || code === 'ArrowDown') change({ power: clamp(aim.power + (code === 'ArrowUp' ? 1 : -1) * 0.01, 0.04, 1) })
    if (code === 'KeyX') change({ side: 0, follow: 0 })
    held.add(code)
  }
  function input(dt) {
    const dx = held.has('ArrowRight') - held.has('ArrowLeft'), dy = held.has('ArrowUp') - held.has('ArrowDown')
    if (dx) change({ angle: aim.angle + dx * dt * 0.17 })
    if (dy) change({ power: clamp(aim.power + dy * dt * 0.35, 0.04, 1) })
    if (changed && now - sent >= 0.14) {
      sent = now; changed = false
      kit.act('aim', { id: play.id, ...aim })
    }
  }

  function faces(t) {
    while (cast.length > match.seats.length) cast.pop().body.remove()
    for (const [i, seat] of match.seats.entries()) {
      const id = JSON.stringify(seat.style)
      if (cast[i]?.id !== id) {
        cast[i]?.body.remove()
        const body = kit.body({ ...seat.style, pack: 4 })
        cast[i] = { id, body }
        root.add(body.root)
        body.root.position.set(i ? 1.45 : -1.45, 0, -1.37)
        body.root.rotation.y = i ? -0.57 : 0.57
      }
      const { body } = cast[i], over = play.phase === 'over', won = over && i === play.winner
      const feeling = mood && mood.until > now && mood.seat === i
      const emote = over ? won ? 2 : 5 : feeling ? mood.foul ? 5 : 4 : 0
      const pose = emote ? null : { spine: [0.1, 0, 0], neck: [0.24, i ? -0.18 : 0.18, 0], elbow1: [-0.42, 0, 0], 'elbow-1': [-0.6, 0, 0] }
      body.animate(t + i * 1.8, { pose, emote })
      body.root.position.y = won && !gentle ? 0.12 * Math.abs(Math.sin(t * 6)) : 0
    }
  }
  function film(t, shot, tau) {
    const w = innerWidth, h = innerHeight, portrait = w < h * 0.94, short = h <= 550 && w > 610
    const look = (eye, at, fov, ox = 0, oy = 0) => {
      camera.position.set(...eye).add(root.position)
      camera.lookAt(vec.set(...at).add(root.position))
      camera.fov = fov
      camera.setViewOffset(w, h, ox, oy, w, h)
      camera.updateMatrixWorld()
    }
    if (!play.balls) {
      const sweep = gentle ? 0 : Math.sin(t * 0.15) * 0.26
      return look([1.13 + sweep, 2.06, 3.46], [0, 1.02, 0], portrait ? 66 : 39, portrait ? 0 : -w * 0.13, portrait ? h * 0.17 : 0)
    }
    if (play.phase === 'over') {
      const x = play.winner === 0 ? -1.45 : 1.45
      // The results panel fills the lower middle, so the winner stands beside it, or above it on a small screen.
      const beside = w > 1000 && !portrait
      return look([x * 0.48, 1.72, 1.03], [x, beside ? 1.2 : 1.3, -1.31], portrait ? 61 : 43, beside ? w * 0.31 : 0, beside ? 0 : h * 0.27)
    }
    if (slow && !gentle) {
      const [px, pz] = pockets[shot.pocket], [x, z] = sample(shot.paths[8], tau)
      const a = x * 0.73 + px * 0.27, b = z * 0.73 + pz * 0.27
      return look([a + (px > 0 ? -0.23 : 0.23), TOP + 0.31, b - Math.sign(pz) * 0.29], [a, HEIGHT, b], portrait ? 51 : 36)
    }
    // Fit both lip and pocket markers between the shared seats, cheers and controls.
    // On phones play up the long axis. Keep this camera still during the entire shot.
    const top = short ? 82 : 97, bottom = short ? 102 : w <= 1040 ? 161 : 133
    const width = w - (portrait ? 63 : 116), room = Math.max(h * 0.46, h - top - bottom)
    const across = (portrait ? Z : X) + 0.176, along = (portrait ? X : Z) + 0.176
    const tilt = portrait ? 0.19 : 0.42, c = Math.cos(tilt), s = Math.sin(tilt), fov = 28
    const focal = h / (2 * Math.tan(fov * Math.PI / 360)), near = 2 * focal * Math.max(across / width, along * c / room)
    const d = near + along * s, shift = (bottom - top) / 2 + focal * c * s * along * along / (d * d - along * along * s * s)
    look(portrait ? [-d * s, HEIGHT + d * c, 0] : [0, HEIGHT + d * c, d * s], [0, HEIGHT, 0], fov, portrait ? 20 : 0, shift)
  }

  function sound(shot, tau, gap) {
    if (!shot) return
    if (replay !== shot.id) { replay = shot.id; heard = -1 }
    if (!gap && tau > heard) {
      if (heard < 0 && tau >= 0 && tau < 0.24) {
        sfx.hiss({ hz: 2900, d: 0.025, v: 0.23 })
        sfx.tone(460, { to: 190, d: 0.092, v: 0.12 + shot.power * 0.11, type: 'triangle' })
      }
      if (shot.slow && heard < shot.slow[0] && tau >= shot.slow[0] && tau < shot.slow[1]) {
        sfx.hiss({ hz: 1800, to: 110, d: 1.24, v: 0.17, attack: 0.34 })
        sfx.tone(96, { to: 43, d: 1.54, v: 0.23 })
      }
      for (const [ms, kind, id, value] of shot.hits) {
        const at = ms / 1000
        if (at <= heard || at > tau || tau - at > 0.14) continue
        const loud = clamp(value / 360, 0.12, 1)
        if (kind === 'pot') {
          sfx.tone(320, { to: 67, d: 0.19, v: 0.18, type: 'triangle' })
          sfx.hiss({ hz: 490, d: 0.12, v: 0.12 })
          sfx.tone(145, { to: 82, at: 0.12, d: 0.14, v: 0.1 })
        } else if (kind === 'click') {
          sfx.tone(1550 + id * 19, { to: 820, v: loud * 0.22, d: 0.051, type: 'triangle' })
          sfx.hiss({ hz: 3800, d: 0.03, v: loud * 0.23 })
        } else sfx.tone(218, { to: 92, d: 0.092, v: loud * 0.21 })
      }
    }
    heard = tau
  }
  function event(e, state) {
    if (!Number.isFinite(e.at) || state.time - e.at > GAP || state.time - now > GAP) return
    if (e.kind === 'ruling') {
      if (e.joke) {
        mood = { seat: e.seat, until: e.at + 2, foul: e.foul }
        sfx.tone(420, { to: 98, type: 'triangle', v: 0.08, d: 0.48 })
        sfx.hiss({ hz: 230, to: 95, v: 0.15, d: 0.32, at: 0.24 })
      }
      if (e.text !== 'Turn over' || e.joke) panel.say(e.text, e.joke, e.at + (e.joke ? 2.35 : 1.24))
    }
    if (e.kind === 'eight') {
      panel.say(e.why, e.won ? 'Class dismissed.' : 'That one’s going on the transcript.', e.at + 1.48)
      if (e.won) { sfx.cheer(0.62); if (!gentle) kit.shake(0.25) }
      else sfx.gasp()
    }
    if (e.kind === 'late' && e.seat === me) panel.say('Time’s up', 'Your lab partner took this shot.', e.at + 1.7)
  }
  return {
    hour: 17.35, event, key, pointer,
    frame(f) {
      const gap = Math.abs(f.now - now) > GAP
      now = f.now; play = f.play || {}; match = f.match; me = f.me
      if (last !== play.id || gap) reset()
      if (mine()) input(f.dt)
      const shot = play.phase === 'shot' ? play.shot : null, tau = shot ? warp(shot, now - shot.at) : 0
      const aiming = play.phase === 'aim' && !moving ? mine() ? aim : play.aim : null
      slow = shot?.slow && tau >= shot.slow[0] && tau < shot.slow[1] + 0.35
      faces(f.t)
      film(f.t, shot, tau)
      table.frame(play.balls || demo, shot, tau, shot && tau < 0 ? shot : aiming, f.t)
      sound(shot, tau, gap)
      panel.frame(f, moving ? aim : aiming, mine(), moving, screen)
      f.focus.copy(root.position).y += TOP
    },
    dispose() {
      camera.clearViewOffset()
      panel.dispose()
      table.dispose()
      for (const obj of root.children) if (obj.userData.picture) {
        obj.material.map.dispose()
        obj.material.dispose()
      }
    },
  }
}
