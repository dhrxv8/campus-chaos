// Distraction Curtain, a rooftop free-throw contest. Play the server's film on its clock.
import * as T from 'three'
import { sample, WINDUP, REPLAY, HEIGHT } from '../../core/games/hoops/shot.js'
import { court, basketball } from './hoops/court.js'
import { theatre } from './hoops/acts.js'
import { players } from './hoops/players.js'
import { hud } from './hoops/hud.js'

const { smoothstep, lerp } = T.MathUtils
const { sin, cos } = Math
function party(root) {
  const geo = new T.BoxGeometry(0.074, 0.12, 0.013), paper = new T.MeshBasicMaterial()
  geo.userData.own = true
  const bits = new T.InstancedMesh(geo, paper, 104), chip = new T.Object3D()
  root.add(bits)
  bits.frustumCulled = false
  const colors = [0xffb61c, 0x59f5c2, 0xfff3c4, 0xff6371, 0xbb86ff]
  for (let j = 0; j < bits.count; j++) bits.setColorAt(j, new T.Color(colors[j % colors.length]))
  return {
    update(age, bonus, gentle) {
      bits.visible = !gentle && age >= 0 && age < 2.15
      if (!bits.visible) return
      bits.count = bonus ? 104 : 24
      for (let j = 0; j < bits.count; j++) {
        const t = Math.max(0, age - (j % 7) * 0.024), a = j * 2.4, r = (1.2 + (j % 9) * 0.29) * t
        chip.position.set(cos(a) * r, HEIGHT + (1.3 + j % 6 * 0.72) * t - 3.6 * t * t, sin(a) * r * 0.44 + 0.35)
        chip.rotation.set(a + t * 6, t * 7, a + t * 4)
        chip.scale.setScalar((bonus ? 1.12 : 0.72) * smoothstep(t, 0, 0.08))
        chip.updateMatrix()
        bits.setMatrixAt(j, chip.matrix)
      }
      bits.instanceMatrix.needsUpdate = true
    },
    dispose() { bits.dispose(); paper.dispose() },
  }
}

function soundtrack(sfx) {
  let previous = -1, last, replayed
  return (p, time, replay) => {
    const shot = p.shot
    if (!shot) return
    if (p.id !== last) { previous = -1; last = p.id; replayed = false }
    if (replay && !replayed && !document.hidden) {
      replayed = true
      sfx.tone(980, { to: 91, d: 0.86, v: 0.068, type: 'triangle' })
      sfx.hiss({ hz: 2500, to: 240, d: 0.45, v: 0.055 })
    }
    if (!document.hidden && time > previous) {
      if (previous < 0 && time >= 0 && time < 0.3) sfx.whoosh(0.58)
      for (const [at, kind] of shot.hits) {
        if (at <= previous || at > time || time - at > 0.32) continue
        if (kind === 'rim') {
          sfx.tone(840, { to: 634, d: 0.14, v: 0.068, type: 'triangle' })
          sfx.tone(2270, { to: 1950, d: 0.24, v: 0.032 })
        } else if (kind === 'floor') sfx.thud(0.42)
        else if (kind === 'board') sfx.thud(0.68)
        else if (kind === 'net') {
          sfx.hiss({ hz: 4600, to: 450, q: 1.1, d: 0.41, v: 0.21 })
          sfx.cheer(p.through ? 1.15 : 0.4)
          if (p.through) {
            sfx.tone(146, { to: 38, d: 0.39, v: 0.19 })
            for (let j = 0; j < 6; j++) sfx.hiss({ hz: 2800 + j * 240, d: 0.06, at: 0.13 * j, v: 0.11 })
          }
        }
      }
      if (!shot.made && previous < shot.verdict && time >= shot.verdict && time < shot.verdict + 0.3) sfx.gasp()
    }
    previous = time
  }
}

export function create(kit) {
  const { root, sites, unit, height, camera } = kit, { x, y } = sites.plaza
  root.position.set(x * unit, height(x, y) + 15, y * unit)
  root.rotation.y = 0.22
  root.updateMatrixWorld(true)
  const set = court(root), ball = basketball(root), cast = players(kit), ui = hud(kit)
  const show = theatre(kit, set.draw), confetti = party(root), sounds = soundtrack(kit.sfx)
  const hand = new T.Vector3(), eye = new T.Vector3(), target = new T.Vector3()
  const reduced = matchMedia('(prefers-reduced-motion:reduce)')
  let mine = false

  function frame(f) {
    const { match, play: p, now, focus } = f, s = p.shot, gentle = reduced.matches
    const live = match.phase === 'play', tall = camera.aspect < 0.87
    mine = live && p.seat === f.me
    const elapsed = s ? now - s.at : -WINDUP, age = s ? elapsed - s.verdict : -1
    const replay = live && s?.bad && age >= 0.55
    const time = replay ? 0.28 + (age - 0.55) / REPLAY * (s.verdict + 0.17) : elapsed
    const open = show(p, now, gentle)
    cast(f, time, open, gentle, hand)
    sounds(p, elapsed, replay)
    confetti.update(s?.made ? age : -1, p.through, gentle)
    set.net.scale.y = !gentle && s?.made && age > 0 ? 1 + 0.54 * sin(Math.min(1, age / 0.32) * Math.PI) : 1
    ball.visible = !!match.seats.length && (time <= 2.25 || replay)
    if (s && time >= 0) {
      ball.position.set(...sample(s.path, time))
      if (time < 0.072) ball.position.lerp(hand, 1 - time / 0.072)
      ball.rotation.set(0.21 + time * 7, 0.13, 0.37 + time * 0.95)
    } else {
      ball.position.copy(hand)
      ball.rotation.set(0.21, 0.13, 0.37)
    }

    // A steady over-shoulder view for both taps. Push in only after the ball is free.
    const zoom = gentle || !s ? 0 : smoothstep(time, 0, 0.96) * (1 - smoothstep(age, 0.54, 1.3))
    const extra = tall ? Math.max(0, 0.55 / camera.aspect - 1) * 2.6 : 0
    eye.set(lerp(tall ? 0.77 : 1.24, 0.82, zoom), 2.13 + zoom * 0.36, lerp(tall ? 7.85 : 7.49, tall ? 6.4 : 4.96, zoom) + extra)
    target.set(0, lerp(gentle ? 2.26 : 2.03, 2.98, zoom), 0)
    camera.fov = tall ? 63 : gentle ? 46 : 43
    if (replay && !gentle) {
      eye.set(tall ? 6.3 : 4.43, 3.29, 2.97)
      target.set(0, 2.87, 0.45)
      camera.fov = tall ? 67 : 44
    }
    if (match.phase === 'lobby' && !tall) {
      eye.set(3.6, 2.44, 8.36)
      target.set(-2.13, 1.85, 0.65)
    }
    camera.position.copy(root.localToWorld(eye))
    camera.lookAt(root.localToWorld(target))
    camera.updateProjectionMatrix()
    root.localToWorld(focus.set(0, 1.8, 1))
    ui.frame(f, replay)
  }
  return {
    hour: 17.08, frame, key: ui.key,
    pointer(kind, x, y, e) {
      if (kind === 'down' && mine && e.isPrimary && e.button === 0) ui.tap()
    },
    dispose() {
      confetti.dispose()
      set.dispose()
    },
  }
}
