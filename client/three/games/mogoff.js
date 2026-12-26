// The mog-off, staged. Rules and timing windows live in client/core/games/mogoff.
import * as T from 'three'
import rules from '../../core/games/mogoff.js'
import { wide, grade, times } from '../../core/games/mogoff/chart.js'
import { stageLight, GOLD, VIOLET } from './mogoff/light.js'
import { buildStage, DROP } from './mogoff/stage.js'
import { auraOf, ghostOf, clash, debris, flesh } from './mogoff/aura.js'
import { crowd } from './mogoff/crowd.js'
import { puppet, idle, calls, finishers, chill, folded, stumble, flinch, ghostly, blend, slump, clutch, plead, fall, LAND, SIZE } from './mogoff/poses.js'
import { clock, band } from './mogoff/music.js'
import { makeHud, tints } from './mogoff/hud.js'

const { clamp, lerp, smoothstep } = T.MathUtils
const PLACE = { x: 866, y: 1020, turn: 0 } // open ground beside the palms
const keysOf = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 }
const word = { perfect: 'Perfect', good: 'Good', miss: 'Miss', flinch: 'Flinched', chill: 'Unbothered' }
// Beats of the finale, in seconds after the bass drop
const PEEL = 2, LOOK = 3.05, SHAKE = 3.65, EXIT = 5, DOWN = 5.25
const BACK = [0.3, -0.85]

export function create(kit) {
  const { root, camera, unit, height, sfx, hud: host } = kit
  const gentle = matchMedia('(prefers-reduced-motion:reduce)').matches, small = matchMedia('(pointer:coarse)').matches || innerWidth < 700
  let ground = -Infinity
  for (let a = 0; a < 6.3; a += 0.4) for (const r of [0, 4, 8.6]) ground = Math.max(ground, height(PLACE.x + Math.cos(a) * r, PLACE.y + Math.sin(a) * r))
  root.position.set(PLACE.x * unit, ground + DROP + 0.62, PLACE.y * unit)
  root.rotation.y = PLACE.turn
  root.updateMatrixWorld(true)
  const light = stageLight(), { uniforms } = light
  uniforms.uInv.value.copy(root.matrixWorld).invert()
  const set = buildStage(root, light, { names: ['', ''], title: rules.title })
  const people = crowd(kit, root, light, small ? 10 : 18), seam = clash(root, light), specks = debris(root, light)
  const ui = makeHud(host, { gentle }), song = clock(), music = band(sfx), cloth = light.lit()
  const floorY = root.position.y
  const seats = [null, null], eye = new T.Vector3(0, 2, 9), aim = new T.Vector3(0, 1, 0), at = new T.Vector3(), tmp = new T.Vector3(), scratch = new Float32Array(SIZE), pity = new T.Vector4()
  let round = -1, chartKey = '', mine = null, phase = '', seen = {}, fov = 42, last = null, me = -1, now = 0, warm = 0, energy = 0.3, cut = true, slam = 0, wasPressed = {}, tune = null, gone = null, quiet = -Infinity

  // ---- performers
  function seat(i, s) {
    const id = [s.id, s.name, JSON.stringify(s.style)].join()
    if (seats[i]?.id === id) return seats[i]
    drop(i)
    const style = { ...s.style, pack: 4 }, body = kit.body(style), spirit = kit.body(style)
    flesh(body).material = cloth
    flesh(body).castShadow = false
    flesh(body).frustumCulled = false
    root.add(body.root, spirit.root)
    const ghost = ghostOf(light, spirit, i)
    return (seats[i] = { id, body, rig: puppet(body), aura: auraOf(root, light, body, i), spirit, spook: puppet(spirit), ghost, size: 0.4, hot: 0, until: 0, note: null, line: null, from: null, side: i ? 1 : -1 })
  }
  function drop(i) {
    const p = seats[i]
    if (!p) return
    for (const o of [p.aura.quad, p.aura.sparks, p.aura.mirror]) o.removeFromParent()
    p.body.remove(); p.spirit.remove()
    seats[i] = null
  }
  function strike(p, pose, until, power = 1) {
    if (!p) return
    p.rig.aim(pose, { snap: 27, settle: 0.42 })
    p.rig.squash(1.5 + power)
    p.until = until
    p.hot = Math.max(p.hot, power)
  }
  function react(i, e, chart) {
    const p = seats[i], b = chart?.beats[e.beat], t = song.at(performance.now())
    if (!p || !b) return
    if (t - chart.t0 - b.t * chart.spb > 1.2) return // old news from a sleeping tab
    const end = chart.t0 + (b.t + Math.max(0.62, (b.h || 0) + 0.1)) * chart.spb
    p.note = { text: word[e.grade], kind: e.grade, end: t + 0.6 }
    if (e.grade === 'perfect' || e.grade === 'good') {
      if (b.k === 2) { strike(p, finishers[b.p], Infinity, 1.6); specks.ring(p.body.root.position, i ? VIOLET : GOLD); slam = 1; people.react('hype', 4, t) }
      else strike(p, calls[b.p], end, e.grade === 'perfect' ? 1 : 0.5)
    } else if (e.grade === 'flinch') { strike(p, flinch, t + 0.9, 0); p.rig.kick('move', 1, 2.4); people.react('recoil', 2, t) }
    else if (e.grade === 'miss') { strike(p, stumble, t + 0.5, 0); p.rig.kick('spine', 2, i ? -5 : 5) }
  }

  // ---- my own hands
  function judge(kind, i, points = 0) {
    mine.done[i] = { kind, age: 0 }
    ui.grade(kind, points, mine.streak)
    react(me, { beat: i, grade: kind }, mine.chart)
  }
  function press(p) {
    const t = song.at(performance.now()), chart = mine?.chart
    if (me < 0) return
    if (last?.play.phase !== 'round' || !chart) return strike(seats[me], calls[p], t + 0.7, 0.4)
    let best = -1, off = 0, soon = -1
    chart.beats.forEach((b, i) => {
      if (mine.done[i]) return
      const d = t - (chart.t0 + b.t * chart.spb)
      if (Math.abs(d) <= wide(b) && (best < 0 || Math.abs(d) < Math.abs(off))) { best = i; off = d }
      else if (d < 0 && d > -wide(b) - 0.09 && b.k !== 1 && soon < 0) soon = i
    })
    if (best < 0) {
      if (soon < 0) return strike(seats[me], calls[p], t + 0.3, 0)
      mine.streak = 0
      music.miss()
      judge('miss', soon)
      return ui.grade('early')
    }
    const b = chart.beats[best]
    kit.act('pose', { beat: best, pose: p, offset: +off.toFixed(4) })
    if (b.k === 1) { mine.streak = 0; music.flinch(); return judge('flinch', best, -200) }
    if (b.k !== 2 && p !== b.p) { mine.streak = 0; music.miss(); return judge('miss', best) }
    const kind = grade(off)
    mine.streak++
    mine.active = true
    music.stab(b.k === 2 ? 1 : p, kind === 'perfect', mine.streak)
    judge(kind, best, b.k === 2 ? Math.round(500 * (1 - Math.abs(off) / wide(b))) + 100 : (kind === 'perfect' ? 100 : 60) * times(mine.streak))
    if (b.k === 2) { kit.shake(gentle ? 0 : 0.6); ui.flash(0.5) }
    if (b.h) mine.held = { beat: best, pose: p, over: false }
  }
  function release(p) {
    const h = mine?.held
    if (!h || h.over || h.pose !== p) return
    const { t0, spb, beats } = mine.chart, b = beats[h.beat], f = (song.at(performance.now()) - t0 - b.t * spb) / (b.h * spb)
    h.over = true
    kit.act('hold', { beat: h.beat, held: clamp(f, 0, 1) })
    if (f > 0.9) ui.grade('held', 100 * times(mine.streak), mine.streak)
    else seats[me].until = 0
  }
  function follow(t, dt) {
    const { chart, done } = mine
    chart.beats.forEach((b, i) => {
      if (done[i]) return void (done[i].age += dt)
      const late = t - chart.t0 - b.t * chart.spb - wide(b)
      if (late > 0.8) { done[i] = { kind: 'past', age: 9 }; mine.streak = 0 }
      else if (late > 0) {
        if (b.k === 1) { if (mine.active) judge('chill', i, 150); else done[i] = { kind: 'chill', age: 0 } }
        else { mine.streak = 0; judge('miss', i); if (mine.active) music.miss() }
      }
    })
    const h = mine.held
    if (h && !h.over) {
      const b = chart.beats[h.beat]
      if (t >= chart.t0 + (b.t + b.h) * chart.spb) release(h.pose)
    }
  }

  // ---- camera. Shots are written in stage metres: eye, target, lens.
  function shot(e, a, lens, speed, dt) {
    const k = cut || gentle && speed > 6 ? 1 : 1 - Math.exp(-dt * speed)
    eye.lerp(tmp.fromArray(e), k)
    aim.lerp(tmp.fromArray(a), k)
    fov += (lens - fov) * k
    cut = false
  }
  function reach(half, lens, aspect) { return half / (Math.tan((lens * Math.PI) / 360) * aspect) }

  function finale(f, t, dt, aspect, gap) {
    const s = Math.max(0, t - f.at), tall = aspect < 0.9, both = f.winner < 0
    for (const i of [0, 1]) {
      const p = seats[i]
      if (!p) continue
      const { side } = p, lost = i !== f.winner
      if (!p.from) { p.from = Float32Array.from(p.rig.x); p.until = Infinity }
      if (!lost) {
        // The winner never lets go of the pose. Later, when it is safe, arms fold.
        p.rig.aim(s > DOWN + 3.4 && !both ? folded : finishers[f.pose], { snap: s > 6 ? 9 : 22, settle: 0.62 })
        p.rig.step(dt)
        p.rig.show(t, { bob: 0.012 * Math.sin(t * 2.2) })
        p.size += ((s > 0.2 ? 1.15 : 0.7) - p.size) * (1 - Math.exp(-dt * 3))
        continue
      }
      // Loser. The pose starts to doubt itself, the head turns, and then gravity.
      const kind = both ? (f.fall + i) % 4 : f.fall, d = s - DOWN
      if (d < 0) {
        // Something is leaving. Curl in, get pulled along with it, check for a pulse, then beg.
        const doubt = smoothstep(s, 0.9, 1.7), pull = smoothstep(s, PEEL, PEEL + 0.45) * (1 - smoothstep(s, PEEL + 0.65, PEEL + 1.05))
        const beg = smoothstep(s, LOOK + 0.05, LOOK + 0.45), no = smoothstep(s, SHAKE + 0.45, SHAKE + 0.7) * 0.4 + smoothstep(s, SHAKE + 0.95, EXIT + 0.1) * 0.6
        const pat = smoothstep(s, PEEL + 0.65, PEEL + 0.95) * (1 - beg)
        blend(scratch, p.from, slump, doubt * 0.8)
        blend(scratch, scratch, clutch, smoothstep(s, 1.35, 1.8) * (1 - pull) * (1 - beg))
        blend(scratch, scratch, plead[side > 0 ? 0 : 1], beg * (1 - no))
        blend(scratch, scratch, slump, no * beg)
        scratch[0] -= 0.42 * pull; scratch[2] += side * 0.34 * pull; scratch[3] -= 0.5 * pull
        scratch[9] += Math.sin(s * 22) * 0.24 * pat; scratch[21] -= Math.sin(s * 22) * 0.24 * pat
        // The hand opens and closes the distance. It is not a big distance. It is enough.
        const want = Math.sin((s - LOOK) * 13) * 0.07 * beg * (1 - no)
        scratch[side > 0 ? 20 : 8] += want
        scratch[4] = lerp(scratch[4], -side * 0.95, smoothstep(s, LOOK - 0.2, LOOK + 0.2))
        scratch[31] *= 1 - doubt
        const shiver = smoothstep(s, 1.2, 1.9) * (1 - smoothstep(s, PEEL, PEEL + 0.2))
        scratch[2] += Math.sin(s * 38) * 0.016 * shiver
        const flat = 0.07 * smoothstep(s, 1.5, 1.95) * (1 - pull) * (1 - smoothstep(s, PEEL + 0.5, PEEL + 0.9)) - 0.1 * pull
        p.rig.put(scratch)
        p.rig.show(t, { flat })
        p.last = Float32Array.from(scratch)
      } else {
        const r = fall(kind, d, p.last || p.from, side)
        if (d < 0.35) r.joints[4] = lerp((p.last || p.from)[4], r.joints[4], d / 0.35)
        p.rig.put(r.joints)
        p.rig.show(t, { lift: r.hop, flat: r.flat })
        if (r.landed && !p.landed) {
          p.landed = true
          if (d < LAND[kind] + 0.5) {
            const flat = { 0: [side * 1.1, 0, 0], 1: [0, 0, 0.95], 2: [0, 0, -0.95], 3: [0, 0, -0.5] }[kind]
            specks.puff(at.copy(p.body.root.position).add(tmp.fromArray(flat)).setY(0.05))
            sfx.thud(1); sfx.tone(520, { to: 210, at: 0.42, d: 0.16, v: 0.05, type: 'triangle' })
            if (!gentle) kit.shake(0.5)
            people.react('stun', 0, t)
          }
        }
      }
      p.size += ((s < PEEL ? 0.32 : 0) - p.size) * (1 - Math.exp(-dt * (s < PEEL ? 3 : 4)))
      ghost(p, f, s, t, gap, both)
    }
    // Sounds of the moment, each once
    cue('drop', 0, s, () => { music.drop(); ui.flash(0.9); if (!gentle) kit.shake(1.6); specks.ring(at.set(both ? 0 : f.winner ? gap : -gap, 0, 0), both ? white : f.winner ? VIOLET : GOLD); people.react('hype', 6, t) })
    cue('peel', PEEL, s, () => music.leave())
    for (let i = 0; i < 4; i++) cue('no' + i, SHAKE + i * 0.29, s, () => music.no(i))
    cue('bye', EXIT, s, () => sfx.whoosh(1))
    cue('fall', DOWN + 0.4, s, () => music.slide(1.9))
    cue('crowd', DOWN + LAND[f.fall] + 0.5, s, () => { sfx.ooh(); sfx.gasp() })
    cue('roar', DOWN + LAND[f.fall] + 1.5, s, () => { sfx.cheer(1); people.react('hype', 8, t) })
    ui.show({ film: s < 10.4 })
    if (s < 1.6 && !both) ui.say('')

    const w = both ? 0 : f.winner ? gap : -gap, l = both ? 0 : -w, side = Math.sign(l) || 1
    const was = seen.shot, wide2 = reach(gap + 1.15, 40, aspect)
    if (both) at.set(0, 1.5, 0)
    else root.worldToLocal(at.setFromMatrixPosition(seats[f.winner].body.bones.neck.matrixWorld))
    const chin = at.y, lean = at.x - w
    const pick = both ? (s < 1.9 ? 'a' : 'wide') : s < 0.42 ? 'a' : s < PEEL - 0.05 ? 'hero' : s < DOWN + 0.15 ? 'peel' : s < DOWN + LAND[f.fall] + 1.25 ? 'fall' : 'end'
    if (pick !== was) { seen.shot = pick; cut = true }
    const q = s
    if (pick === 'a') shot([0, 1.1, Math.max(3.4, wide2 * (0.98 - q * 0.45))], [0, 1.15, 0], 40, 30, dt)
    else if (pick === 'hero') { const r = reach(tall ? 1.2 : 1.9, 44, aspect); shot([w * 0.62 + side * 0.5, 0.42, Math.max(2.5, r) - (q - 0.4) * 0.28], [w + (tall ? lean * 0.6 : side * 0.3), Math.max(0.95, chin - 0.22), 0], 44, 40, dt) }
    else if (pick === 'peel') { const r = Math.max(3.5, reach(tall ? 1.02 : 1.9, 36, aspect)); shot([(tall ? l - side * 0.36 : l * 0.72) - side * (tall ? 0.1 : 0.35), 1.25, r + 0.35 - (q - PEEL) * 0.12], [tall ? l - side * 0.36 : l * 0.72, tall ? 0.95 : 1.06, 0], 36, 40, dt) }
    else if (pick === 'fall') {
      // Wide enough to watch the aura go, then in close for the landing.
      const k = f.fall, close = smoothstep(q, DOWN + 0.5, DOWN + 2.1), r = Math.max(4.7, reach(tall ? 1.35 : 2.6, 42, aspect)), near = Math.max(3.5, reach(tall ? 1.2 : 1.7, 42, aspect))
      const x = lerp(l * (tall ? 0.85 : 0.52), l + side * (k === 0 ? 0.6 : tall ? 0 : 0.35), close)
      shot([x - side * lerp(0.9, 0.55, close), lerp(0.7, k === 1 ? 0.95 : 1.2, close), lerp(r, near + (k === 1 ? 0.75 : k === 0 ? 0 : -0.35), close)], [x, lerp(f.exit === 0 ? 1.15 : 0.95, 0.52, close), 0], 42, 40, dt)
    } else if (pick === 'wide') shot([0, 1.1, wide2 + 0.7 - q * 0.05], [0, tall ? 0.7 : 0.9, 0], 40, 40, dt)
    else {
      // Leave the lower half clear: the results card sits there.
      const r = reach(gap + (f.fall === 0 ? 1.8 : 1.2), 44, aspect), out = Math.max(tall ? 0 : 6.4, r) + 0.4
      shot([Math.sin(t * 0.16) * 0.5, 1.55, out], [0, tall ? -out * 0.1 : -0.12, 0], 44, 40, dt)
    }
  }
  const cue = (name, when, s, run) => { if (s >= when && !seen[name]) { seen[name] = true; if (s < when + 0.5) run() } }
  const white = new T.Color(1, 0.9, 0.8)

  // The aura, on its way out
  function ghost(p, f, s, t, gap, both) {
    const { spirit, spook, ghost: g, side, body } = p, u = g.uniforms, x0 = body.root.position.x
    g.visible = s > PEEL - 0.02
    if (s < PEEL - 0.02) return
    const peel = clamp((s - PEEL) / 1.15, 0, 1), exit = both ? 0 : f.exit, tight = camera.aspect < 0.9, stand = x0 - side * (tight ? 0.86 : 1.12)
    u.uPeel.value = peel
    u.uFeetY.value = floorY
    u.uBack.value.set(-(stand - x0), 0, -0.3).applyQuaternion(root.quaternion)
    u.uAlpha.value = smoothstep(s, PEEL, PEEL + 0.35) * 0.95
    spook.x[33] = 0
    let px = stand, py = 0, pz = 0.3, yaw = 0, lift = 0
    blend(scratch, p.last || p.from, ghostly.stand, smoothstep(s, PEEL + 0.5, LOOK + 0.35))
    yaw = side * 1.12 * smoothstep(s, LOOK - 0.1, LOOK + 0.35) // turns to look at what it used to work with
    const no = smoothstep(s, SHAKE - 0.1, SHAKE + 0.1) * (1 - smoothstep(s, EXIT - 0.25, EXIT))
    scratch[4] += Math.sin((s - SHAKE) * 10.8) * 0.62 * no
    scratch[3] += 0.16 * no
    const q = s - EXIT
    if (q > 0) {
      if (exit === 0) {
        // Straight up, one arm first, no goodbye
        blend(scratch, scratch, ghostly.fly, smoothstep(q, 0, 0.45))
        const squat = Math.sin(clamp(q / 0.4, 0, 1) * Math.PI)
        scratch[12] -= squat * 0.6; scratch[24] -= squat * 0.6; scratch[15] += squat * 1.1; scratch[27] += squat * 1.1
        lift = 0.95 * Math.max(0, q - 0.3) ** 1.75
        yaw += smoothstep(q, 0.4, 2.6) * -side * 5.4
        px += Math.sin(q * 1.7) * 0.12
      } else {
        const go = exit === 1 ? [stand - side * 0.5, 4.6] : [-x0 + side * (0.98 - BACK[0]), BACK[1] + 0.1]
        const T0 = 0.35, span = exit === 1 ? 3.6 : 2.4, k = clamp((q - T0) / span, 0, 1), dx = go[0] - stand, dz = go[1] - pz
        const face = Math.atan2(dx, dz), moving = smoothstep(q, 0.1, 0.4) * (1 - smoothstep(k, 0.93, 1))
        yaw = lerp(yaw, face, smoothstep(q, 0, 0.45))
        walk(scratch, q * 6.4, moving, exit === 1)
        px += dx * k; pz += dz * k
        if (exit === 2) {
          // It has found a better host
          const there = smoothstep(q, T0 + span - 0.1, T0 + span + 0.5)
          blend(scratch, scratch, folded, there)
          yaw = lerp(yaw, 0, there)
        } else u.uAlpha.value *= 1 - smoothstep(k, 0.72, 0.95)
      }
      if (exit === 0) u.uAlpha.value *= 1 - smoothstep(lift, 3.4, 5.2)
    }
    scratch[31] = lerp(scratch[31], 0, smoothstep(s, LOOK, LOOK + 0.4)) + yaw
    spook.put(scratch)
    spirit.root.position.set(px, 0, pz)
    // It pops out long and thin, wobbles into shape, and crouches before it goes.
    const pop = s - PEEL - 0.85, leap = exit === 0 && q > 0 ? 0.2 * Math.sin(clamp(q / 0.4, 0, 1) * Math.PI) - 0.2 * smoothstep(q, 0.4, 0.6) * (1 - smoothstep(q, 0.9, 1.6)) : 0
    const flat = -0.16 * smoothstep(s, PEEL, PEEL + 0.6) * (1 - smoothstep(pop, 0, 0.12)) + (pop > 0 ? 0.17 * Math.exp(-pop * 5) * Math.sin(pop * 17) : 0) + leap
    spook.show(t, { flat, lift: lift + (q > 0 && exit === 0 ? 0 : 0.012 * Math.sin(t * 3)) })
  }
  function walk(v, phase, amount, sulk) {
    const s = Math.sin(phase), k = amount
    v[12] = lerp(v[12], -s * 0.52, k); v[24] = lerp(v[24], s * 0.52, k)
    v[15] = lerp(v[15], 0.1 + 0.75 * Math.max(0, Math.cos(phase)), k); v[27] = lerp(v[27], 0.1 + 0.75 * Math.max(0, -Math.cos(phase)), k)
    v[14] = lerp(v[14], 0.03, k); v[26] = lerp(v[26], -0.03, k)
    v[0] = lerp(v[0], sulk ? 0.08 : -0.12, k); v[3] = lerp(v[3], sulk ? 0.1 : -0.15, k)
    v[6] = lerp(v[6], s * 0.5, k); v[18] = lerp(v[18], -s * 0.5, k)
    v[8] = lerp(v[8], 0.16, k); v[20] = lerp(v[20], -0.16, k)
    for (const e of [9, 21]) { v[e] = lerp(v[e], -0.45, k); v[e + 2] = lerp(v[e + 2], 0, k) }
  }

  function reset() {
    seen = {}
    mine = null
    chartKey = ''
    phase = ''
    music.stop()
    for (const p of seats) if (p) Object.assign(p, { from: null, last: null, landed: false, until: 0, note: null, line: null, size: 0.4 })
    ui.say('')
  }

  return {
    hour: 21.4,
    key(code, down) {
      const p = keysOf[code]
      if (p === undefined) return
      ui.press(p, down)
      if (down) press(p)
      else release(p)
    },
    pointer(kind, x, y, e) {
      const id = e?.pointerId ?? 0
      if (kind === 'down') {
        const p = ui.hit(x, y)
        wasPressed[id] = { p, x, y }
        if (p >= 0) { ui.press(p, true); press(p) }
      } else if (kind === 'move') {
        // A flick anywhere works too
        const h = wasPressed[id]
        if (!h || h.p >= 0) return
        const dx = x - h.x, dy = y - h.y
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return
        h.p = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 3) : dy < 0 ? 2 : 1
        ui.press(h.p, true)
        press(h.p)
      } else {
        const h = wasPressed[id]
        if (h?.p >= 0) { ui.press(h.p, false); release(h.p) }
        delete wasPressed[id]
      }
    },
    event(e, state) {
      const { play, match } = state, t = song.at(performance.now())
      if (e.kind === 'hit') { if (e.seat !== match.you) react(e.seat, e, play.chart) }
      else if (e.kind === 'say' && seats[e.seat]) seats[e.seat].line = { text: e.text, end: t + 3 }
      else if (e.kind === 'cheer') people.react('hype', 1, t)
    },
    frame(f) {
      const { match, play, t, tag, focus } = f, clockNow = song.frame(f.now), aspect = camera.aspect, tall = aspect < 0.9
      now = clockNow
      // A tab that slept wakes up in the present: cut the camera, settle every spring, stay quiet.
      const woke = song.woke, dt = woke ? 2 : Math.min(f.dt, 0.1)
      if (woke) { cut = true; slam = 0; quiet = now + 0.5; if (mine?.held) mine.held.over = true; for (const p of seats) if (p) { p.hot = 0; p.note = null; if (p.until !== Infinity) p.until = 0 } }
      // The shared picker can stay open over a solo match: it skips a repaint to "nothing".
      if (!warm && match.phase === 'play') { const panel = document.querySelector('#arcade-panel.pick'); if (panel) panel.hidden = true }
      last = f
      if (me !== f.me) { me = f.me; mine = null; chartKey = '' }
      if (round !== match.rounds) { round = match.rounds; reset() }
      const gap = tall ? 0.98 : 1.42
      for (const i of [0, 1]) match.seats[i] ? seat(i, match.seats[i]) : drop(i)
      set.write([0, 1].map((i) => match.seats[i]?.name || 'Open seat'))
      const live = play.phase || 'lobby', chart = live === 'round' ? play.chart : null
      if (live !== phase) { phase = live; cut ||= live !== 'finale'; if (live === 'finale') seen = {} }
      const key = chart ? chart.round + ':' + chart.t0 : ''
      if (key !== chartKey) {
        chartKey = key
        tune = gone = null
        for (const p of seats) if (p) p.until = 0
        mine = chart && me >= 0 ? { chart, done: chart.beats.map((b) => (chart.t0 + b.t * chart.spb < now - 0.3 ? { kind: 'past', age: 9 } : null)), streak: 0, held: null, active: false } : null
      }
      if (mine) follow(now, dt)

      // ---- music
      const spb = chart ? chart.spb : 0.5, origin = chart ? chart.t0 : (play.at ?? 0), beat = chart || play.at ? (now - origin) / spb : t * 2
      if (chart) {
        const end = chart.beats.at(-1).t, quiet = chart.beats.filter((b) => b.k === 1)
        const cues = (tune ??= [
          ...chart.beats.map((b) => ({ t: b.t - 4, play: (at) => music.call(b, at) })),
          { t: end - 4, play: (at) => music.riser(at, 4 * spb) }, { t: end - 2, play: (at) => music.roll(at, spb) },
          ...[-4, -3, -2, -1].map((n) => ({ t: n, play: (at) => sfx.tone(n === -1 ? 1320 : 880, { at, d: 0.09, v: 0.06, type: 'square' }) })),
        ])
        music.play({ key, song: now, origin, spb, level: chart.round, cues, until: end, silent: (b) => quiet.some((q) => b >= q.t && b < q.t + 0.75),
          part: (b) => ({ kick: b >= 0 && b < end - 2, snare: b >= 4 && b < end - 4, hat: b >= -4, bass: b >= 4 && b < end - 4, lead: b >= 8 && b < end - 4 && chart.round > 0 }) })
      } else if (live === 'intro' || live === 'tally') music.play({ key: live + origin, song: now, origin, spb, level: 0, part: () => ({ kick: true, hat: true, bass: live === 'tally' }), until: live === 'intro' ? 9 : 8 })

      const pulse = Math.max(0, 1 - (((beat % 1) + 1) % 1) * 2.4) ** 2
      uniforms.uBeat.value = gentle ? pulse * 0.3 : pulse
      uniforms.uTime.value = t % 600
      const push = play.push ?? 0.5
      uniforms.uPush.value += (push - uniforms.uPush.value) * (1 - Math.exp(-dt * (live === 'finale' ? 3 : 5)))
      const streaks = play.streak || [0, 0], heat = Math.max(...streaks)
      energy += ((live === 'finale' ? 0.8 : live === 'round' ? 0.35 + 0.2 * chart.round + Math.min(0.25, heat * 0.03) : 0.25) - energy) * (1 - Math.exp(-dt * 2))
      if (live === 'round' && heat && heat % 8 === 0 && seen.heat !== heat) people.react('hype', 3, t)
      seen.heat = heat

      // ---- performers
      for (const i of [0, 1]) {
        const p = seats[i]
        if (!p) continue
        const { root: r } = p.body
        r.position.set(p.side * gap, 0, 0)
        // On the cut to the loser the winner takes a step back, so nothing covers the ghost.
        if (live === 'finale' && play.finale.winner === i && now - play.finale.at > PEEL - 0.05) r.position.set(p.side * (gap + BACK[0]), 0, BACK[1])
        r.rotation.y = 0
        if (live !== 'finale') {
          const chart2 = chart, b = chart2 && chart2.beats.find((q) => q.k === 1 && Math.abs(now - chart2.t0 - q.t * chart2.spb) < 0.62 * chart2.spb + 0.12)
          if (now > p.until || p.until === Infinity && live !== 'round' && live !== 'tally') {
            let rest = b ? chill : idle
            if (live === 'lobby') { const n = Math.floor(beat / 4 + i * 0.5); rest = beat / 4 + i * 0.5 - n < 0.62 ? [...calls, ...finishers][(n * 3 + i) % 7] : idle }
            else if (live === 'intro') { const s = now - play.at; rest = s > 1.1 + i * 1.2 && s < 2.2 + i * 1.2 ? finishers[i * 2] : s > 3.4 ? idle : folded }
            else if (live === 'tally') rest = play.tally?.winner === i ? folded : now - play.at > 1.2 ? slump : idle
            p.rig.aim(rest, { snap: 17, settle: 0.6 })
          }
          p.rig.step(dt)
          const resting = now > p.until && live !== 'lobby'
          p.rig.show(t + i * 0.7, { bob: resting ? (0.09 + energy * 0.12) * Math.max(0, Math.cos(beat * Math.PI * 2)) : 0.03 * pulse })
          const share = i ? 1 - push : push, want = live === 'round' || live === 'tally' ? 0.18 + 0.72 * share + Math.min(0.2, streaks[i] * 0.02) : 0.5
          p.size += (want - p.size) * (1 - Math.exp(-dt * 4))
          p.ghost.visible = warm < 4
          p.ghost.uniforms.uAlpha.value = 0
          if (warm < 4) p.spirit.root.position.copy(r.position)
        }
        p.hot *= Math.exp(-dt * 5)
      }
      warm++

      // ---- words, camera
      ui.show({ lane: live === 'round' && now < (chart ? chart.t0 + (chart.beats.at(-1).t + 1.6) * spb : 0), keys: live === 'round' && me >= 0, tug: live === 'round' || live === 'tally' })
      ui.push(uniforms.uPush.value, play.wins || [0, 0])
      set.screen.uShow.value = 0
      set.screen.uWin.value = -1
      set.screen.uCardAge.value = 9
      seam.uPower.value += ((live === 'round' ? 0.5 + energy * 0.7 : live === 'tally' ? 0.35 : live === 'lobby' ? 0.18 : live === 'finale' ? 0 : 0.3) - seam.uPower.value) * (1 - Math.exp(-dt * 3))
      seam.uJolt.value = Math.max(0, ...seats.map((p) => p?.hot || 0))
      slam *= Math.exp(-dt * 2.2)
      const lens = tall ? 54 : 42, far = Math.max(tall ? 0 : 6.5, reach(gap + (tall ? 0.72 : 1.35), lens, aspect))
      if (live === 'lobby' || live === 'intro') {
        set.screen.uShow.value = 1
        set.screen.uRow.value = 2
        const s = live === 'intro' ? now - play.at : 9
        if (live === 'intro' && s > 1.05) set.screen.uShow.value = 0
        if (live === 'lobby') shot([Math.sin(t * 0.13) * 2.4 - (tall ? 0 : 0.6), 1.25, far + 1.5], [tall ? 0 : -1.35, tall ? -0.5 : 1.15, 0], lens, 3, dt)
        else if (s < 1.05) shot([lerp(2.6, 1.1, s), 3.3 - s * 0.9, far + 2.6 - s], [0, 1.7, 0], lens, 30, dt)
        else if (s < 3.45) {
          const i = s < 2.25 ? 0 : 1
          if (seen.star !== i) { seen.star = i; cut = true; if (now > quiet) { sfx.thud(0.6); ui.flash(0.25) } people.react('hype', 1, t) }
          const x = i ? gap : -gap, r = Math.max(2.7, reach(tall ? 0.95 : 1.75, 40, aspect)), k = (s - (i ? 2.25 : 1.05)) * 0.25
          shot([x * 0.6, 0.42, r - k], [x * (tall ? 1 : 1.12), 1.32, 0], 40, 40, dt)
          ui.say(esc(match.seats[i]?.name || ''))
        } else { if (seen.star !== 2) { seen.star = 2; cut = true } shot([0, 1.1, far], [0, 0.9, 0], lens, 6, dt); ui.say(live === 'intro' ? 'Match the pose' : '', live === 'intro' ? (small ? 'Tap the matching button as each prompt lands in the frame.' : 'Press the matching arrow as each prompt lands in the frame.') : '') }
        if (live === 'lobby') ui.say('')
      } else if (live === 'round') {
        const next = chart.beats.findIndex((b) => b.t - 4 > beat - 0.02), called = (next < 0 ? chart.beats.length : next) - 1
        const b = chart.beats[called]
        if (b && beat >= 4) {
          const id = b.k === 1 ? 4 : b.k === 2 ? 5 + b.p : b.p
          set.screen.uCard.value = id
          set.screen.uCardAge.value = (beat - b.t + 4) * spb
          set.screen.uCardTint.value.set(b.k === 1 ? '#d9d4e8' : b.k === 2 ? '#ffd05a' : tints[id])
        } else if (beat > 0) { set.screen.uShow.value = 1; set.screen.uRow.value = 3 + chart.round }
        if (beat < -0.02) ui.say(['Round one', 'Round two', 'Round three'][chart.round], beat < -3.6 ? ['Hit the pose on the beat', 'New: hold the long ones, and stay nonchalant', 'Off-beats. Good luck to your aura'][chart.round] : String(Math.ceil(-beat)))
        else if (chart.beats.at(-1).t - beat < 4 && beat < chart.beats.at(-1).t) ui.say('', '')
        else ui.say('')
        const bar = Math.floor((beat + 0.02) / 8), end = chart.beats.at(-1).t
        // A new angle every two bars. The last one never lets go of the finisher.
        const angle = beat < 0 ? 0 : beat > end - 4 ? 9 : [0, 1, 2, 3][bar % 4]
        if (seen.angle !== angle) { seen.angle = angle; cut = true }
        const sway = Math.sin(t * 0.35) * 0.35, low = tall ? 0.45 : 0.5, y = tall ? 0.35 : 0.78
        if (angle === 0) shot([sway, 1.05, far], [0, y, 0], lens, 5, dt)
        else if (angle === 1) shot([-far * 0.4 + sway, 0.55, far * 0.93], [-0.1, y + 0.12, 0], lens, 5, dt)
        else if (angle === 2) shot([far * 0.4 + sway, 0.55, far * 0.93], [0.1, y + 0.12, 0], lens, 5, dt)
        else if (angle === 3) shot([sway * 2, low, far * 0.97], [0, y + 0.18, 0], lens, 5, dt)
        else { const k = clamp(1 - (end - beat) / 4, 0, 1); shot([0, lerp(1, 0.6, k), far * lerp(1.04, 0.92, k * k) * (1 - 0.2 * slam)], [0, y + 0.1, 0], lens, 14, dt) }
      } else if (live === 'tally') {
        const { winner, off } = play.tally, s = now - play.at, name = match.seats[winner]?.name
        if (seen.tally !== play.at) { seen.tally = play.at; if (now - play.at < 1) { sfx.cheer(0.7); people.react('hype', 3, t) } }
        const ms = (i) => (off[i] === null ? 'no finisher' : off[i] + ' ms off')
        ui.say(name ? `${esc(name)} takes it` : 'Nobody takes it', `Finisher: ${esc(match.seats[0]?.name || '')} ${ms(0)}, ${esc(match.seats[1]?.name || '')} ${ms(1)}`)
        const x = winner < 0 ? 0 : winner ? gap : -gap, r = Math.max(tall ? 0 : 4.6, reach(tall ? 1.3 : 2.5, 44, aspect))
        shot([x * 0.55 + Math.sin(s * 0.5) * 0.4, 0.75, r - s * 0.08], [x * 0.75, tall ? 0.9 : 1.5, 0], 44, 4, dt)
      } else {
        set.screen.uWin.value = play.finale.winner
        set.screen.uShow.value = now - play.finale.at > DOWN + 3 && play.finale.winner >= 0 ? 1 : 0
        set.screen.uRow.value = 7
        seam.uPower.value *= Math.exp(-dt * 6)
        finale(play.finale, now, dt, aspect, gap)
        if (match.phase === 'done') { ui.show({}); ui.say('') }
      }
      if (gentle) slam = 0
      camera.fov = fov
      camera.updateProjectionMatrix()
      root.localToWorld(camera.position.copy(eye))
      camera.lookAt(root.localToWorld(at.copy(aim)))
      camera.updateMatrixWorld()
      focus.copy(root.position)

      // ---- everything that needs the final camera
      root.updateMatrixWorld()
      const feet = set.floor.material.uniforms.uFeet.value
      seats.forEach((p, i) => {
        if (!p) { feet[i * 2].w = feet[i * 2 + 1].w = 0; uniforms.uAura.value[i].w = 0; return }
        // Once it peels away, the flame belongs to the ghost.
        const gone = live === 'finale' && i !== play.finale.winner && now - play.finale.at > PEEL
        if (gone) { const a = p.ghost.uniforms.uAlpha.value; p.aura.frame(camera, 0.55, 0, floorY, a * smoothstep(now - play.finale.at, PEEL + 0.55, PEEL + 1.25), p.spirit) }
        else p.aura.frame(camera, p.size, Math.min(1.4, p.hot), floorY, live === 'finale' && tall ? 0.7 : 1)
        p.aura.rim.visible = !gone
        const { bones } = p.body, fallen = live === 'finale' && p.landed
        ;[fallen ? ['spine', 1.25, 0.42] : ['knee1', -0.45, 0.2], fallen ? ['spine', 0.8, 0.42] : ['knee-1', -0.45, 0.2]].forEach(([name, y, size], j) => {
          root.worldToLocal(tmp.set(0, y, 0).applyMatrix4(bones[name].matrixWorld))
          feet[i * 2 + j].set(tmp.x, tmp.z, size, 0.85 * (1 - smoothstep(tmp.y, 0.05, 0.5)))
        })
        root.worldToLocal(tmp.set(0, 1.1, 0).applyMatrix4(bones.spine.matrixWorld))
        if (live === 'finale' && i !== play.finale.winner && now - play.finale.at > PEEL + 0.4) {
          // Whatever light they made is gone. A lonely lamp finds them instead.
          pity.set(tmp.x, tmp.y, tmp.z, smoothstep(now - play.finale.at, DOWN - 0.6, DOWN + 0.3))
          uniforms.uAura.value[i].set(tmp.x * 0.93, 1.9, tmp.z + 0.55, 0.3 + 0.5 * pity.w)
        } else uniforms.uAura.value[i].set(tmp.x, Math.max(0.6, tmp.y), tmp.z - 0.15, p.size * (0.75 + 0.3 * uniforms.uBeat.value) + p.hot * 0.35)
        // Names and grades float above whoever earned them.
        if (live !== 'round' && live !== 'tally' && live !== 'intro' && !(p.line?.end > now)) return
        tmp.set(0, 0.62, 0).applyMatrix4(bones.neck.matrixWorld)
        tmp.y = Math.min(tmp.y, floorY + 2.6)
        if (p.line?.end > now) tag(tmp, p.line.text, '#171823', '#fff9eb', 14)
        else if (p.note?.end > now && i !== me) tag(tmp, p.note.text, { perfect: '#ffe27a', good: '#8ff0c4', miss: '#ff8d7a', flinch: '#ff9fce', chill: '#e6e1f2' }[p.note.kind], '#17101fcc', 15)
      })
      set.frame({ t, beat, push: uniforms.uPush.value, winner: live === 'finale' && now - play.finale.at < 40 ? play.finale.winner : -1, energy, eye, pity: live === 'finale' ? pity : null })
      people.frame({ t: now, dt, beat, energy, gentle, eye, gap, seated: live === 'intro' && now - play.at > 1 && now - play.at < 3.4, watchers: match.watchers, tag: live === 'lobby' || live === 'intro' || live === 'tally' ? tag : null })
      specks.frame(dt)
      if (chart) {
        const d = mine || watch(chart, now, dt)
        ui.draw({ song: now, chart, done: d.done, held: d.held, dt, beat: beat < 0 ? 1 + (beat % 1) : beat })
      } else ui.draw({ dt })
      ui.el.dataset.phase = match.phase === 'done' ? 'done' : live
      ui.el.dataset.beat = beat.toFixed(2)
      if (live === 'finale') ui.el.dataset.beat = (now - play.finale.at).toFixed(2)
    },
    dispose() {
      drop(0); drop(1)
      ui.remove()
      light.dispose()
    },
  }
  // Spectators see prompts pass through the frame without a verdict.
  function watch(chart, t, dt) {
    const d = (gone ??= { done: chart.beats.map(() => null), held: null })
    chart.beats.forEach((b, i) => { if (!d.done[i] && t > chart.t0 + b.t * chart.spb) d.done[i] = { kind: 'good', age: 0 }; else if (d.done[i]) d.done[i].age += dt })
    return d
  }
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
