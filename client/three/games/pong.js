// Cup pong on a campus roof. The server decides every throw; this replays it and makes a fuss.
import * as T from 'three'
import { sites, group, lathe } from './pong/kit.js'
import { TABLE, CUP, WINDUP, LOB, team, spot, rack, launch, steady, reach, at as flightAt, warp, pace, HIT } from './pong/shared.js'
import { buildTable, buildCups, buildBall, buildArc, LIQUID, TEAMS } from './pong/cups.js'
import { patio } from './pong/set.js'
import { effects } from './pong/fx.js'
import { people } from './pong/people.js'
import { director } from './pong/cameras.js'
import { interface2d } from './pong/hud.js'
import { clamp } from '../../core/config.js'

// Beside Palm Walk, turned so a thrower looks past the palms into the sunset.
const ANCHOR = { x: sites.plaza.x + 11, y: sites.plaza.y + 2, up: 8.4, turn: 2.09 }
const SOUPS = ['Soup’d', 'Souper', 'Broth moment', 'Minestrone’d']
const GAP = 1.5 // seconds without a frame before the scene stops replaying and simply catches up
const top = TABLE.top, wetY = top + CUP.level

export function create(kit) {
  const { root, sfx, unit, height, camera } = kit
  root.position.set(ANCHOR.x * unit, height(ANCHOR.x, ANCHOR.y) + ANCHOR.up, ANCHOR.y * unit)
  root.rotation.y = ANCHOR.turn
  const set = patio(root), field = group(root)
  buildTable(field)
  const cups = buildCups(field), { ball, trail } = buildBall(field), { show } = buildArc(field), fx = effects(root), cast = people(kit, field), film = director(kit), hud = interface2d(kit.hud)
  const hat = toque(field)

  const local = Array.from({ length: 20 }, (_, id) => ({ id, x: 0, y: 0, z: 0, rx: 0, ry: id * 1.3, rz: 0, s: 0, up: false, splash: 9, full: 1, glow: 0, seed: (id * 0.37) % 1, tint: [1, 1, 1], kind: 1, leave: null, wob: null, born: 0 }))
  const v = new T.Vector3(), w = new T.Vector3(), keys = new Set()
  let f = 1, now = 0, play = {}, match = null, me = -1, clock = 0, round = -1
  let aimX = 0, power = 0, drag = null, charge = 0, sentAt = 0, sent = '', flung = null, arm = -9, tick = 0
  let shotKey = '', lastTau = -1, rest = null, geyser = null, swing = null, focusSeat = -1, linger = 0.8, tall = false, swatted = '', later = [], crowdAt = 0, learned = 0
  const talk = new Map()
  const near = (p) => [p[0] * f, p[1], p[2] * f] // field space to viewer space, where effects live
  const cupAt = (id) => { const c = local[id]; return [c.x, top + c.y, c.z] }
  const wait = (s, run) => later.push([clock + s, run])
  const isMine = () => match?.phase === 'play' && play.stage === 'aim' && play.seat === me && me >= 0 && flung?.id !== play.id
  const canSwat = () => match?.phase === 'play' && play.stage === 'fly' && me >= 0 && play.shot && team(play.shot.seat) !== team(me)
  const aimed = () => steady(aimX, power, now - play.since, play.id, play.jitter === me)

  function toss() {
    drag = null
    charge = 0
    if (power < 0.1) { power = 0; return }
    kit.act('throw', { x: aimX, p: power, at: now })
    flung = { id: play.id, at: now }
    arm = -WINDUP
    learned++
    sfx.whoosh(0.5 + power * 0.8)
    sfx.tone(210, { to: 340 + power * 260, d: 0.13, v: 0.05, type: 'triangle' })
    navigator.vibrate?.(12)
  }
  function slap() {
    const id = `${round}:${play.shot.id}`, tau = warp(play.shot, now - play.shot.at)
    if (swatted === id || tau < 0.1) return
    swatted = id
    kit.act('swat', { at: now })
    swing = { seat: me, at: now }
    sfx.whoosh(1)
  }
  function burst(kind, id) {
    const p = near(cupAt(id)), c = local[id]
    p[1] = wetY
    fx.splash(p[0], p[1], p[2], c.tint, kind === 0 ? 34 : 24, kind === 0 ? 1.05 : 0.8)
    c.splash = 0
  }
  // Contacts are played as the replay passes them, so sound and picture can never drift apart.
  function contact([, kind, id, speed], late) {
    const p = near(flightAt(play.shot.path, lastTau)), hard = clamp(speed / 4, 0.1, 1), c = local[id]
    if (late) return
    if (kind === HIT.table) { sfx.bounce(0.3 + hard * 0.7); sfx.tone(240, { to: 170, d: 0.06, v: 0.05 * hard, type: 'triangle' }); fx.dust(p[0], top + 0.01, p[2]) }
    if (kind === HIT.floor) { sfx.bounce(0.25 + hard * 0.4); fx.dust(p[0], 0.02, p[2]) }
    if (kind === HIT.rim || kind === HIT.inside || kind === HIT.outside) {
      const bright = kind === HIT.rim
      sfx.tone(bright ? 1980 + id * 23 : 1240, { to: bright ? 1720 : 900, d: bright ? 0.16 : 0.08, v: 0.05 + 0.07 * hard, type: 'triangle' })
      sfx.tone(bright ? 3130 : 620, { d: 0.05, v: 0.03 + 0.03 * hard })
      if (c) c.wob = { at: clock, power: 0.05 + 0.2 * hard, a: Math.atan2(c.x * f - p[0], c.z * f - p[2]) + (f < 0 ? Math.PI : 0) }
      if (bright && clock > crowdAt) { crowdAt = clock + 1; cast.cheer('ooh', now, 0.7); sfx.gasp() }
    }
    if (kind === HIT.sink) {
      sfx.tone(320, { to: 940, d: 0.09, v: 0.14 })
      sfx.tone(180, { to: 520, at: 0.05, d: 0.12, v: 0.09 })
      sfx.hiss({ hz: 1400, to: 3400, d: 0.24, v: 0.12 })
      burst(c.kind, id)
    }
  }
  const event = (e, state) => {
    // A tab that was asleep gets its whole backlog at once. Old news stays old.
    if (state.time - now > GAP) return
    const mine = me >= 0 && team(e.seat ?? -1) === team(me), who = state.match.seats[e.seat]?.name || '', foe = e.seat === undefined ? -1 : 1 - team(e.seat), foes = state.match.seats.map((_, i) => i).filter((i) => team(i) === foe)
    if (e.kind === 'sink') {
      const p = near(cupAt(e.id)), c = local[e.id]
      tall = false
      cast.cheer(e.what === 1 ? 'yuck' : 'joy', now, 1.9)
      cast.feel(e.seat, 'joy', now + 0.05, e.what === 2 ? 3 : 2)
      focusSeat = e.seat
      linger = 0.85
      if (e.what === 0) {
        fx.sparks(p[0], wetY, p[2], c.tint, 34)
        c.flare = clock
        sfx.tone(180, { to: 1760, d: 0.42, v: 0.07, type: 'sawtooth' })
        ;[880, 1320, 1760, 2640].forEach((h, i) => sfx.tone(h, { at: 0.3 + i * 0.05, d: 0.18, v: 0.05, type: 'square' }))
        foes.forEach((i) => cast.feel(i, 'palm', now, 2))
        hud.say('Bonus ball', e.seat === me ? 'The caffeine has found your hands.' : `${who} is vibrating slightly.`, '#3fe0cc', 1500)
      } else if (e.what === 1) {
        linger = 1.05
        focusSeat = foes[0]
        c.boil = clock
        const to = [p[0] * 0.3, 1.5, p[2] < 0 ? -1.95 : 1.95]
        ;[0, 0.12, 0.2, 0.31].forEach((d, i) => sfx.tone(260 + i * 70, { to: 480 + i * 60, at: d, d: 0.09, v: 0.06 }))
        wait(0.42, () => {
          fx.puff(p[0], wetY + 0.04, p[2], to)
          sfx.tone(128, { to: 58, d: 0.62, v: 0.2, type: 'sawtooth', attack: 0.02 })
          sfx.tone(97, { to: 71, d: 0.55, v: 0.14, type: 'square', attack: 0.03 })
          sfx.hiss({ hz: 420, to: 160, q: 3, d: 0.6, v: 0.12 })
        })
        foes.forEach((i) => cast.feel(i, 'yuck', now + 0.35, 2.2))
        hud.say(SOUPS[e.n % SOUPS.length], e.seat === me ? 'They can smell it from there.' : mine ? `${who} freed the soup.` : `${who} opened one of yours. Hold your breath.`, '#ff9d42', 1500)
      } else {
        linger = 2.2
        tall = true
        c.boil = clock
        geyser = { id: e.id, from: clock + 0.4, until: clock + 2, tint: c.tint }
        hat.fly(c, clock + 0.45)
        kit.shake(0.35)
        sfx.tone(46, { to: 88, d: 0.55, v: 0.3, type: 'triangle', attack: 0.1 })
        wait(0.4, () => { sfx.boom(); sfx.splash(); kit.shake(1) })
        foes.forEach((i) => cast.feel(i, 'hands', now + 0.3, 3))
        hud.say('Chef’s special', 'Health inspector notified.', '#ff5d8f', 2600)
      }
      if (e.bounce) wait(e.what === 2 ? 2.4 : 0.75, () => hud.say('Two for one', `${who} used the table. It counts double.`, '#ffcd42', 1200))
      wait(0.12, () => sfx.cheer(e.run > 2 ? 1.1 : 0.7))
      if (e.run === 3) wait(1, () => hud.say('Three straight', `${who} is unreasonably locked in.`, '#ffcd42', 1300))
    }
    if (e.kind === 'miss') {
      focusSeat = e.rim ? e.seat : -1
      linger = 0.45
      cast.feel(e.seat, e.rim ? 'hands' : e.n % 2 ? 'shrug' : 'palm', now, 1.4)
      if (e.rim) { cast.cheer('ooh', now, 1.1); sfx.ooh() }
      if (e.swat) foes.forEach((i) => cast.feel(i, 'joy', now, 1.3))
    }
    if (e.kind === 'own') hud.say('Own cup', `${who} would like that one stricken from the record.`, '#ff9d42')
    if (e.kind === 'swat') {
      if (e.seat !== me) swing = { seat: e.seat, at: now }
      hud.say('Swatted', e.text, '#3fe0cc', 1500)
      sfx.tone(520, { to: 120, d: 0.12, v: 0.2, type: 'square' })
      sfx.hiss({ hz: 2600, d: 0.08, v: 0.24 })
      kit.shake(0.4)
      cast.cheer('joy', now, 1.4)
      wait(0.1, () => sfx.cheer(0.7))
    }
    if (e.kind === 'whiff') { if (e.seat !== me) swing = { seat: e.seat, at: now }; else hud.say('Air ball', 'Swat only counts after the bounce, right before the cups.', '#fff4de', 1500) }
    if (e.kind === 'late' && e.seat === me) hud.say('Too slow', 'Your hand made the decision for you.', '#fff4de', 1300)
    if (e.kind === 'ballsback') { hud.say('Balls back', 'Both in. Do it again.', '#3fe0cc'); sfx.win() }
    if (e.kind === 'redeem') { hud.say('Last chance', me >= 0 && team(me) === e.team ? 'Keep sinking until the rack is gone. No pressure.' : 'They throw until they miss.', '#ff5d8f', 2100); sfx.sad() }
    if (e.kind === 'overtime') { hud.say('Overtime', 'Three cups each. Homework can wait.', '#ff5d8f', 2200); sfx.win() }
    if (e.kind === 'rerack') hud.say('Re-rack', 'Slide them together. Everyone breathe.', '#fff4de', 1300)
    if (e.kind === 'talk') talk.set(e.seat, { text: e.text, until: now + 3.2 })
  }

  function syncCups(slept) {
    const empty = !play.cups?.length
    for (let id = 0; id < 20; id++) {
      const t = Math.floor(id / 10), i = id % 10, c = local[id], row = empty ? demo(t, i) : play.cups[t][i], up = !!row?.[3]
      if (row) {
        const kind = row[2] === 0 ? 0 : 1, set2 = LIQUID[kind]
        c.kind = kind
        c.tint = set2[(i + t) % set2.length]
      }
      if (slept) Object.assign(c, { up, x: row?.[0] ?? c.x, z: row?.[1] ?? c.z, leave: null, wob: null, born: clock - 9, full: 1, splash: 9, flare: 0, boil: 0 })
      if (up && !c.up) { Object.assign(c, { up: true, x: row[0], z: row[1], leave: null, born: clock + i * 0.045 + t * 0.12, full: 1, splash: 9, rx: 0, rz: 0, flare: 0, boil: 0 }); rest = null }
      else if (!up && c.up) {
        c.up = false
        const how = play.gone?.findLast((g) => g[1] === id), late = !how || how[0] !== play.shot?.id || match.phase !== 'play'
        const delay = late ? 0 : how[3] === 'chef' ? 0.5 : how[3] === 'bounce' ? 0.5 : [0.8, 1.3, 2.1][how[2]]
        c.leave = { at: clock + delay, how: how?.[3], x: c.x, z: c.z, a: Math.random() * 6.3 }
      }
      if (up) { const k = 1 - Math.exp(-frameDt * 5); c.x += (row[0] - c.x) * k; c.z += (row[1] - c.z) * k }
      let lift = 0, size = up ? 1 : 0
      c.rx = c.rz = 0
      if (up) {
        const age = clock - c.born
        size = clamp(age * 6, 0, 1)
        lift = age < 0.5 ? Math.max(0, 0.35 * (1 - age / 0.28)) : 0
      }
      if (c.leave) {
        const k = clock - c.leave.at
        if (k < 0) size = 1
        else if (c.leave.how === 'chef') {
          // The neighbour leaves for campus.
          size = k < 2.4 ? 1 : 0
          c.x = c.leave.x + Math.cos(c.leave.a) * 1.1 * k
          c.z = c.leave.z + Math.sin(c.leave.a) * 1.1 * k
          lift = 4.6 * k - 2.6 * k * k
          c.rx = k * 9; c.rz = k * 6
          c.full = Math.max(0, 1 - k * 3)
          if (!c.leave.gone) { c.leave.gone = true; burst(c.kind, id); sfx.whoosh(1.2) }
        } else {
          const q = clamp(k / 0.42, 0, 1)
          size = 1 - q * q * q
          lift = 0.34 * Math.sin(q * 1.9)
          c.ry += frameDt * 16
          if (!c.leave.gone) { c.leave.gone = true; sfx.tone(620, { to: 1240, d: 0.12, v: 0.05, type: 'triangle' }) }
        }
        if (size <= 0) { c.leave = null; if (rest?.id === id) rest = null }
      }
      if (c.wob) {
        const k = clock - c.wob.at, a = c.wob.power * Math.exp(-k * 5.5) * Math.sin(k * 34)
        c.rx += Math.cos(c.wob.a) * a
        c.rz -= Math.sin(c.wob.a) * a
        if (k > 1) c.wob = null
      }
      if (c.boil && clock - c.boil < 1.3 && !c.leave?.gone) { const k = clock - c.boil; c.rx += Math.sin(k * 50) * 0.035; c.rz += Math.cos(k * 43) * 0.035; lift += Math.abs(Math.sin(k * 25)) * 0.006; if (Math.random() < 0.4) fx.splash(...near([c.x, wetY, c.z]), c.tint, 1, 0.55) }
      c.y = lift
      c.s = size
      c.splash += frameDt
      c.glow = c.kind === 0 ? 0.85 + 0.18 * Math.sin(clock * 2.3 + id) + (c.flare ? 4 * Math.exp(-(clock - c.flare) * 3) : 0) : 0.09
      cups.place(id, c, clock)
      if (up && c.kind === 1 && Math.random() < frameDt * 1.3) fx.steam(...near([c.x, wetY + 0.03, c.z]), 0.75)
    }
  }
  let frameDt = 0
  function frame(s) {
    const { t, dt, focus } = s
    frameDt = dt
    const slept = round >= 0 && Math.abs(s.now - now) > GAP
    clock = t
    now = s.now
    match = s.match
    play = s.play || {}
    me = s.me
    if (match.rounds !== round || slept) {
      if (!slept) for (const c of local) { c.up = false; c.leave = null }
      round = match.rounds
      shotKey = ''
      lastTau = charge = power = 0
      rest = flung = drag = geyser = swing = null
      focusSeat = -1
      later = []
      arm = -9
      talk.clear()
      fx.clear()
      hat.hide()
      cast.wake()
      film.cut()
    }
    f = me >= 0 && team(me) ? -1 : 1
    field.rotation.y = f < 0 ? Math.PI : 0
    later = later.filter(([when, run]) => clock < when || void run())

    // Aim input.
    const mine = isMine()
    if (!mine) { if (drag || charge) { drag = null; charge = 0 } if (!flung || flung.id !== play.id) power = 0 }
    else {
      const turn = (keys.has('ArrowRight') || keys.has('KeyD')) - (keys.has('ArrowLeft') || keys.has('KeyA'))
      aimX = clamp(aimX + turn * dt * 0.85, -1, 1)
      if (charge) { const k = ((t - charge) / 1.9) % 2; power = k < 1 ? k : 2 - k }
      const step = Math.floor(power * 12)
      if (step !== tick) { if ((drag || charge) && step > tick) sfx.tone(240 + step * 38, { d: 0.03, v: 0.018, type: 'triangle' }); tick = step }
      const word = aimX.toFixed(2) + ',' + power.toFixed(2)
      if (word !== sent && t - sentAt > 0.15 && (drag || charge || turn)) { sent = word; sentAt = t; kit.act('aim', { x: aimX, p: power }) }
    }

    // Replay the shot.
    const shot = play.stage === 'fly' || play.stage === 'over' || match.phase === 'done' ? play.shot : null, count = Math.max(2, match.seats.length)
    const real = shot ? now - shot.at : -9, tau = shot ? Math.min(warp(shot, real), shot.end) : -9
    if (shot && shotKey !== round + ':' + shot.id) {
      shotKey = round + ':' + shot.id
      lastTau = real > 0.8 || slept ? tau : -1
      focusSeat = -1
      tall = false
    }
    if (shot && tau > lastTau) {
      const from = lastTau
      lastTau = tau
      for (const h of shot.hits) if (h[0] > from && h[0] <= tau) contact(h, tau - from > 0.5)
    }
    const after = shot ? real - shot.end - pace(shot) : -1, thrower = play.stage === 'aim' ? play.seat : shot && after < 0.3 ? shot.seat : -1
    const want = shot ? real : flung && flung.id === play.id ? now - flung.at - WINDUP : -9
    arm = want < -1 ? -9 : arm < -1 ? want : arm + dt + (want - arm - dt) * 0.25
    const lean = mine ? aimX : play.aim?.[0] || 0, act = thrower >= 0 ? { seat: thrower, clock: arm, aim: lean } : null
    if (swing && now - swing.at > 0.6) swing = null
    cast.frame(match, t, dt, now, act, swing && { seat: swing.seat, k: now - swing.at }, play.stage === 'aim' ? play.jitter : -1, seenBall)
    if ((play.stage === 'over' || match.phase === 'done') && play.winner >= 0) {
      match.seats.forEach((_, i) => cast.feel(i, team(i) === play.winner ? 'party' : 'sad', now, 0.5))
      cast.cheer('joy', now, 0.5)
      if (partied !== round && slept) partied = round
      if (partied !== round) { partied = round; sfx.cheer(1.3); if (me < 0 || team(me) === play.winner) sfx.win(); else sfx.sad(); for (const x of [-1.2, 0, 1.2]) fx.confetti(x, 1.1, x ? 0.6 : -0.6, [0xffcd42, 0x3fe0cc, 0xff5d8f, 0xfff4de, TEAMS[play.winner]], 52) }
    }
    syncCups(slept)

    // Where is the ball?
    let at = null
    ball.visible = true
    if (shot && tau >= 0) {
      const p = flightAt(shot.path, tau)
      at = p.slice(0, 3)
      if (tau < 0.09 && cast.hand(shot.seat, v)) { const k = tau / 0.09; at = [v.x + (at[0] - v.x) * k, v.y + (at[1] - v.y) * k, v.z + (at[2] - v.z) * k] }
      const last = shot.hits.at(-1)
      if (tau >= shot.end && last?.[1] === HIT.sink) rest = { id: last[2] }
      ball.rotation.x -= dt * 9
      ball.rotation.z += dt * 4
      trail(after < 0 ? shot.path : null, tau, camera)
      if (after > 0.5 && !rest) ball.visible = false
    } else {
      trail(null)
      if (thrower >= 0 && cast.hand(thrower, v)) at = [v.x, v.y, v.z]
      rest = null
    }
    if (rest && shot) {
      const c = local[rest.id], k = Math.max(0, after)
      at = [c.x + 0.012 * Math.sin(clock * 1.7), top + c.y + CUP.level + 0.004 + 0.016 * Math.exp(-k * 4) * Math.sin(k * 16), c.z + 0.01 * Math.cos(clock * 1.3)]
      if (c.s < 0.9 || (geyser && geyser.id === rest.id && clock > geyser.from)) ball.visible = false
    }
    if (!at) ball.visible = false
    else ball.position.set(...at)
    // Heads follow the ball, or drift to the cups when there is none.
    seenBall = at || [0.2 * Math.sin(t * 0.4), 1, 0.7 * Math.sin(t * 0.23)]
    cups.ball(ball.visible ? at : null)
    cups.done(t)

    if (geyser && clock > geyser.from) {
      const c = local[geyser.id], k = 1 - (clock - geyser.from) / (geyser.until - geyser.from)
      if (k > 0) { const p = near([c.x, wetY, c.z]); fx.geyser(p[0], p[1], p[2], geyser.tint, 0.45 + 0.55 * k); c.full = Math.max(0.05, k); if (Math.random() < 0.3) sfx.hiss({ hz: 700, to: 400, d: 0.16, v: 0.05 }) }
      else geyser = null
    }
    hat.frame(clock)
    set.frame(t, dt, fx)
    fx.step(dt)

    // Preview: exactly the throw you would get right now, but only the start of it.
    let pull = 0
    if (mine && power > 0.1) {
      const a = aimed(), from = spot(me, count), list = []
      play.cups.forEach((r, k) => r.forEach(([x, z, , up], i) => up && list.push({ id: k * 10 + i, team: k, x, z })))
      const go = launch(from, team(me), a.x, a.p, list)
      show(from, go, reach(go[1], 1).t, t, a.p < LOB)
      pull = power
    } else show(null)

    const narrow = camera.aspect < 0.8, slow = !!shot?.slow && real > shot.slow[0] - 0.02 && after < 0, hitCup = shot?.hits.findLast((h) => h[2] >= 0 && h[0] <= Math.max(tau, slow ? shot.slow[1] : 0))
    const sank = shot?.hits.at(-1)?.[1] === HIT.sink, pick = sank ? shot.hits.at(-1)[2] : hitCup?.[2]
    if (sank && shot) { const c = local[pick]; w.set(c.x, 0, c.z) } else if (pick >= 0) w.set(local[pick].x, 0, local[pick].z)
    film.frame({
      t, narrow, me, play, phase: match.phase, f, ball: at && near(at), cup: pick >= 0 && (slow || sank) ? near([w.x, top, w.z]) : null, seats: cast.seats.map((a) => a.root.position),
      act, tau, shot: play.stage === 'fly' ? shot : null, after, focusSeat, slow, linger, tall, count: match.seats.length, pull,
    }, dt)
    kit.root.localToWorld(focus.set(0, 0.8, 0))

    // Words.
    const touch = matchMedia('(pointer:coarse)').matches, ringing = canSwat() && shot?.swat && !shot.by && tau > shot.hits[0][0] && tau < shot.swat[1] && swatted !== `${round}:${shot.id}`
    hud.pull(drag && mine ? drag.from : null, drag?.to)
    hud.power(mine ? clamp(power + (power > 0.1 ? aimed().p - power : 0), 0, 1) : 0)
    hud.racks(match.phase === 'lobby' ? {} : play, me < 0 ? -1 : team(me))
    if (ringing) {
      v.set(...at)
      field.localToWorld(v).project(camera)
      const hot = tau >= shot.swat[0]
      hud.ring((v.x * 0.5 + 0.5) * innerWidth, (0.5 - v.y * 0.5) * innerHeight, hot ? 1 : 1 + (shot.swat[0] - tau) * 4, hot, hot ? 'Swat!' : '')
    } else hud.ring(null)
    const name = match.seats[play.seat]?.name
    hud.tip(match.phase !== 'play' ? '' : mine ? (now < play.since ? 'You’re up' : learned < 2 || power < 0.1 ? (touch ? 'Pull back, aim, let go' : 'Drag back and let go, or hold Space') : power < LOB ? 'Bounce shot: takes two, can be swatted' : 'Let go when it’s lined up') : ringing ? (touch ? 'Tap to swat it' : 'Click or Space to swat it') : play.stage === 'aim' && name && play.seat !== me ? `${name} is lining one up` : '', mine)
    // The picker can stay open over a solo match. Tuck it away until the shared panel does.
    const panel = match.phase === 'play' && document.querySelector('#arcade-panel.pick')
    if (panel) panel.hidden = true
    if (match.phase === 'play') match.seats.forEach((q, i) => {
      if (/^(cup|splash)/.test(film.name) || !cast.head(i, v)) return
      const say = talk.get(i)
      if (say?.until > now) s.tag(v.setY(v.y + 0.16), say.text, '#1d1428', '#fff4de', 15)
      else if (i !== me && !(film.name === 'aim' && team(i) === team(me))) s.tag(v, q.name, i === play.seat ? '#ffcd42' : '#fff4de')
    })
  }
  let partied = -1, seenBall = null
  return {
    hour: 18.02,
    frame, event,
    key(code, down) {
      down ? keys.add(code) : keys.delete(code)
      if (code !== 'Space') return
      if (down) { if (isMine()) charge = clock - 0.001; else if (canSwat()) slap() }
      else if (charge && isMine()) toss()
    },
    pointer(kind, x, y) {
      if (kind === 'down') {
        if (canSwat()) return slap()
        if (isMine()) { drag = { from: [x, y], to: [x, y] }; charge = 0 }
      } else if (kind === 'move' && drag) {
        const full = clamp(innerHeight * 0.34, 150, 270), dx = x - drag.from[0], dy = y - drag.from[1], way = dy < 0 ? 1 : -1
        drag.to = [x, y]
        power = clamp(Math.abs(dy) / full, 0, 1)
        aimX = clamp((way * dx) / (full * 0.85), -1, 1)
      } else if (kind === 'up' && drag) isMine() ? toss() : (drag = null)
      else if (kind === 'cancel') { drag = null; power = 0 }
    },
    dispose() {
      hud.remove()
      root.traverse((o) => {
        if (o.isSkinnedMesh || !o.material || o.material.userData.span !== undefined) return
        if (o.userData.baked) o.geometry.dispose()
        for (const m of [o.material]) { m.map?.dispose(); m.dispose() }
        if (o.isInstancedMesh) o.dispose()
      })
    },
  }
}
// Before the first round the table is already set, half energy and half regret.
const shown = [0, 1].map((t) => rack(t, 10))
const demo = (t, i) => [...shown[t][i], (i * 7 + t) % 3 ? 1 : 0, 1]
// The chef leaves with the soup.
function toque(field) {
  const g = group(field), cloth = new T.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.8 })
  lathe(g, [[0.034, 0], [0.036, 0.002], [0.036, 0.034], [0.04, 0.038], [0.052, 0.05], [0.056, 0.066], [0.048, 0.08], [0.026, 0.088], [0, 0.086]], cloth)
  g.visible = false
  let from = 0, x = 0, z = 0
  return {
    hide() { from = 0 },
    fly(c, when) { from = when; x = c.x; z = c.z },
    frame(t) {
      const k = t - from
      g.visible = from > 0 && k > 0 && k < 3.4
      if (!g.visible) return
      // Rides the column up, hangs there with dignity, then parachutes down.
      const y = k < 0.5 ? 1.35 * (1 - (1 - k / 0.5) ** 2) : 1.35 - Math.max(0, k - 1.5) * 0.7
      g.position.set(x + Math.sin(k * 2.4) * 0.07, top + CUP.height + y + Math.sin(k * 13) * 0.02, z + Math.cos(k * 2) * 0.05)
      g.rotation.set(Math.sin(k * 5) * 0.25, k * 3, Math.cos(k * 4.3) * 0.25)
      g.scale.setScalar(1.5)
    },
  }
}
