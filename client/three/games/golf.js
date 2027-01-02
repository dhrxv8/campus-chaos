// Mini golf on stage. The server owns every shot; this replays its path, aims yours, and films it all.
import * as T from 'three'
import { colors } from '../actors.js'
import { holes, BALL } from '../../core/games/golf/holes.js'
import { simulate, sample } from '../../core/games/golf/sim.js'
import { sets, flights } from './golf/sets.js'
import { parts, ball as orb, own, pin, group, ease, mix } from './golf/look.js'
import { golfer, stroke } from './golf/people.js'
import { hud } from './golf/hud.js'
import { effects } from './golf/fx.js'
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
const spare = [0x3fa7d6, 0xffb52e, 0xe84a5f, 0x7ac74f, 0xa56bd6, 0xff8a3d]
const LEAD = 0.1

export function create(kit) {
  const { root, sites, unit, height, camera, sfx } = kit, course = group(root)
  // High over the Old Main lawn, facing its front steps, and above the crowns of the palms there.
  const spot = { x: sites.main.x, y: sites.main.y - 36 }
  root.position.set(spot.x * unit, height(spot.x, spot.y) + 11.7, spot.y * unit)
  root.rotation.y = Math.PI
  root.updateMatrixWorld(true)
  const panel = hud(kit.hud), fx = effects(root)
  const built = new Map(), people = [], balls = []
  let hole, set, flag, tints = [], cast = '', at = -1
  let play = {}, match = null, me = -1, now = 0, clock = 0, last = null
  // Aiming
  let aim = 0, power = 0, drag = null, orbit = null, charge = null, held = new Set(), sent = 0, sentAim = '', mine = null, touched = false, zoom = 1, yaw = 0, orbitYaw = 0, orbitPitch = 0
  const fingers = new Map()
  // Camera and replay
  const eye = new T.Vector3(), look = new T.Vector3(), wantEye = new T.Vector3(), wantLook = new T.Vector3(), v = new T.Vector3(), w = new T.Vector3(), target = new T.Vector3()
  let cut = true, shotId = null, heard = 0, plan = null, chase = 0, told = '', fov = 52, soaked = 0, spoke = ''
  const cur = {}

  // ---- Course ----
  function build(id) {
    if (!built.has(id)) {
      const h = holes[id], g = group(course), s = sets[h.id](g, h, kit)
      g.visible = false
      built.set(id, { g, s, flag: pin(g, h, (play.order?.indexOf(id) ?? 0) + 1) })
      g.updateMatrixWorld(true)
    }
    return built.get(id)
  }
  function drop(id) {
    const b = built.get(id)
    if (!b) return
    course.remove(b.g)
    b.g.traverse(free)
    built.delete(id)
  }
  function free(o) {
    if (!o.isMesh) return
    if (o.geometry.userData.own) o.geometry.dispose()
    if (o.isInstancedMesh) o.dispose()
    if (o.userData.temporary) { o.material.map?.dispose(); o.material.dispose() }
  }
  function enter(id) {
    for (const k of [...built.keys()]) if (k !== id) drop(k)
    const b = build(id)
    b.g.visible = true
    hole = holes[id]; set = b.s; flag = b.flag; at = id
    fx.clear()
    cut = true
  }
  // ---- Aim guide: a short preview of the real roll ----
  const dots = new T.InstancedMesh(own(new T.SphereGeometry(1, 12, 8)), new T.MeshBasicMaterial({ transparent: true, opacity: 0.95, depthWrite: false }), 16), dummy = new T.Object3D(), tint = new T.Color()
  dots.frustumCulled = false; dots.renderOrder = 4; dots.count = 0; dots.setColorAt(0, tint); dots.userData.temporary = true
  root.add(dots)
  const halo = new T.Mesh(own(new T.RingGeometry(0.13, 0.165, 40)), new T.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, depthWrite: false }))
  halo.rotation.x = -Math.PI / 2; halo.renderOrder = 4; halo.userData.temporary = true
  root.add(halo)
  let guideKey = '', guidePath = null, guideLen = 0
  function guide(b, a, p, color, t) {
    const key = [b.x, b.z, a.toFixed(3), p.toFixed(2)].join()
    if (key !== guideKey) {
      guideKey = key
      guideLen = 0.3 + p * 0.5
      const calm = { ...hole, movers: [], jets: [] }
      guidePath = simulate(calm, b, a, Math.max(0.12, p), 0, { until: guideLen }).path
    }
    dots.count = 14
    for (let i = 0; i < 14; i++) {
      const k = (i + ((t * 1.6) % 1)) / 14
      sample(guidePath, k * guideLen, cur)
      dummy.position.set(cur.x, cur.y - BALL + 0.03, cur.z)
      const s = 0.03 * (1.25 - k * 0.7) * Math.min(1, k * 7)
      dummy.scale.set(s, s * 0.45, s); dummy.updateMatrix(); dots.setMatrixAt(i, dummy.matrix)
      dots.setColorAt(i, color ? tint.set(color) : tint.setHSL(0.34 - p * 0.34, 0.95, 0.56))
    }
    dots.instanceMatrix.needsUpdate = dots.instanceColor.needsUpdate = true
  }
  // The furthest point along the route you can see down a straight line of turf.
  function ahead(b) {
    const left = hole.left(b.x, b.z), list = hole.route.filter((q) => q[2] < left - 0.6)
    let best = list[0] || [hole.cup.x, hole.cup.z]
    for (const q of [...list, [hole.cup.x, hole.cup.z]]) {
      const n = Math.ceil(Math.hypot(q[0] - b.x, q[1] - b.z) / 0.3)
      let open = true
      for (let i = 1; i < n && open; i++) open = !!hole.floor(mix(b.x, q[0], i / n), mix(b.z, q[1], i / n)) || (hole.id === 'roof' && b.z > -7)
      if (open) best = q
    }
    return Math.atan2(best[0] - b.x, b.z - best[1])
  }

  // ---- Input ----
  const myTurn = () => play.phase === 'aim' && match?.turn?.seat === me && me >= 0 && !mine && match.phase === 'play'
  function tell(force) {
    const key = aim.toFixed(2) + power.toFixed(2)
    if (!force && (clock - sent < 0.15 || key === sentAim)) return
    sent = clock; sentAim = key
    kit.act('aim', { angle: aim, power })
  }
  function putt() {
    if (!myTurn() || power < 0.02) return cancel()
    const b = play.balls[me], start = now + LEAD, from = { x: b[0], z: b[2] }
    // Same simulator, same start: the server's answer lands on top of this one.
    const s = simulate(hole, from, +aim.toFixed(3), +power.toFixed(3), +start.toFixed(3))
    mine = { id: 'mine', seat: me, start: +start.toFixed(3), a: aim, p: power, path: s.path, hits: s.hits, len: s.time, sunk: s.sunk, out: s.out, n: play.strokes[me] + 1, wait: clock + 1.6, stroke: play.strokes[me] }
    kit.act('putt', { angle: +aim.toFixed(3), power: +power.toFixed(3), at: +now.toFixed(3) })
    sfx.putt(power); sfx.whoosh(0.3 + power * 0.5)
    drag = charge = null
    power = 0
  }
  const cancel = () => { drag = charge = null; power = 0 }
  function pointer(kind, x, y, e) {
    if (e.pointerType === 'touch') touched = true
    const id = e.pointerId
    if (kind === 'down') {
      fingers.set(id, [x, y])
      if (play.phase === 'intro') { kit.act('skip'); return }
      if (fingers.size > 1) { cancel(); orbit = { x, y }; return }
      if (e.button === 2 || e.button === 1 || !myTurn()) orbit = { x, y }
      else drag = { x, y, yaw }
    } else if (kind === 'move') {
      if (fingers.has(id)) fingers.set(id, [x, y])
      if (orbit) {
        if (fingers.size > 1 && [...fingers.keys()][0] !== id) return
        orbitYaw -= (x - orbit.x) * 0.006; orbitPitch = clamp(orbitPitch + (y - orbit.y) * 0.005, -0.25, 0.9)
        orbit = { x, y }
      } else if (drag && myTurn()) {
        const dx = x - drag.x, dy = y - drag.y, l = Math.hypot(dx, dy), full = Math.min(innerHeight * 0.36, 300)
        power = clamp((l - 12) / full, 0, 1)
        if (l > 12) aim = drag.yaw + Math.atan2(-dx, dy)
      }
    } else {
      fingers.delete(id)
      if (kind === 'up' && drag) putt()
      else cancel()
      if (!fingers.size) orbit = null
    }
  }
  function key(code, down) {
    if (down) held.add(code); else held.delete(code)
    if (code !== 'Space') return
    if (down && play.phase === 'intro') kit.act('skip')
    else if (down && myTurn() && !drag) charge = clock
    else if (!down && charge !== null) putt()
  }
  const menu = (e) => { if (document.body.classList.contains('gaming')) e.preventDefault() }
  addEventListener('contextmenu', menu)

  // ---- Shots ----
  function active() {
    if (play.phase === 'shot' && play.shot) {
      if (mine && play.shot.seat === mine.seat && play.shot.n === mine.n) {
        // The server's word replaces the guess without restarting the replay.
        if (shotId === 'mine') { shotId = play.shot.id; plan = direct(play.shot) }
        mine = null
      }
      return play.shot
    }
    if (mine && (clock > mine.wait || play.phase !== 'aim' || play.strokes?.[mine.seat] !== mine.stroke)) mine = null
    return mine
  }
  // Read the whole path once and decide where the cameras go.
  function direct(s) {
    const c = hole.cup, p = { cup: null, drop: null, land: null, kiss: false }
    let near = 9
    for (let t = 0; t < s.len; t += 1 / 60) {
      sample(s.path, t, cur)
      const d = Math.hypot(cur.x - c.x, cur.z - c.z), lvl = Math.abs(cur.y - c.y) < 0.8, sp = Math.hypot(cur.vx, cur.vz)
      if (lvl) near = Math.min(near, d)
      if (lvl && d < 1.7 && p.cup === null && sp < 4.2) p.cup = { t, x: cur.x - c.x, z: cur.z - c.z }
      if (lvl && d > 2.4 && p.cup && near > 0.4) p.cup = null
      if (hole.id === 'roof') { if (p.drop === null && cur.y > 5 && cur.z < -6.2) p.drop = t; if (p.drop !== null && p.land === null && cur.y < 1.1) p.land = t }
    }
    if (!s.sunk && near > 0.42) p.cup = null
    p.kiss = !s.sunk && near < 0.24
    return p
  }
  const noises = {
    wood: (p) => sfx.bounce(p), curb: (p) => sfx.bounce(p), stone: (p) => { sfx.bounce(p); sfx.tone(900, { d: 0.04, v: 0.05 }) },
    rock: (p) => { sfx.hiss({ hz: 700, d: 0.05, v: 0.1 * p }); sfx.bounce(p * 0.6) }, land: (p) => { sfx.hiss({ hz: 420, d: 0.07, v: 0.16 * p, type: 'lowpass' }); sfx.tone(210, { to: 90, d: 0.09, v: 0.12 * p }) },
    fries: (p) => sfx.hiss({ hz: 2600, to: 1500, d: 0.07, v: 0.16 * p }), hedge: (p) => sfx.hiss({ hz: 3000, to: 1400, d: 0.18, v: 0.13 * p }),
    pad: () => { sfx.tone(120, { to: 320, d: 0.34, v: 0.24 }); sfx.tone(180, { to: 470, d: 0.3, v: 0.09, type: 'triangle' }) },
    cup: () => sfx.tone(520, { d: 0.05, v: 0.05, type: 'triangle' }), lip: () => { sfx.tone(1320, { d: 0.12, v: 0.09, type: 'triangle' }); sfx.tone(1980, { d: 0.16, v: 0.04 }) },
    cone: (p) => { sfx.tone(240, { to: 520, d: 0.16, v: 0.16 * p + 0.04, type: 'triangle' }) }, scooter: () => { sfx.thud(0.7); sfx.tone(1480, { d: 0.35, v: 0.07 }); sfx.tone(1760, { at: 0.12, d: 0.4, v: 0.07 }) },
    bun: (p) => { sfx.tone(170, { to: 95, d: 0.2, v: 0.24 * p + 0.05 }); sfx.hiss({ hz: 600, d: 0.08, v: 0.08, type: 'lowpass' }) }, pick: () => { sfx.whoosh(0.8); sfx.bounce(0.8) }, dish: () => [1900, 2500, 3100].forEach((f, i) => sfx.tone(f, { at: i * 0.03, d: 0.18, v: 0.05, type: 'triangle' })),
    car: () => { sfx.thud(0.45); for (let i = 0; i < 4; i++) sfx.tone(i % 2 ? 760 : 980, { at: 0.15 + i * 0.16, d: 0.13, v: 0.025, type: 'square' }) }, arm: () => { sfx.bounce(1); sfx.tone(140, { d: 0.25, v: 0.1, type: 'sawtooth' }) },
    spray: () => sfx.hiss({ hz: 2600, to: 1100, d: 0.5, v: 0.13 }), splash: () => sfx.splash(), out: () => { sfx.thud(0.6); sfx.sad() }, sink: () => sfx.sink(),
  }
  function impact(kind, p) {
    noises[kind]?.(p)
    set.bump?.(kind, cur)
    const y = cur.y - BALL * 0.8
    if (kind === 'land') fx.burst(cur.x, y, cur.z, 5 + p * 12, 0x8cc258, { up: 1 + p * 2 })
    if (kind === 'splash') fx.burst(cur.x, y, cur.z, 40, 0x9fe0ee, { up: 4, out: 1.6, size: 0.05 })
    if (kind === 'spray') fx.burst(cur.x, y, cur.z, 14, 0xd8f4ff, { up: 1.6 })
    if (kind === 'out' || kind === 'rock') fx.burst(cur.x, y, cur.z, 14, 0xd9b48a, { up: 1.4, size: 0.05 })
    if (kind === 'hedge') fx.burst(cur.x, y, cur.z, 16, 0x5da345, { up: 2 })
    if (kind === 'fries') fx.burst(cur.x, y, cur.z, 6, 0xffd069, { up: 1.5, size: 0.022 })
    if (kind === 'scooter' || kind === 'pick' || (kind === 'land' && p > 0.8)) kit.shake(0.25 + p * 0.3)
    if (kind === 'sink') flag.ring()
  }
  const lines = {
    lost: { lawn: 'Found the only puddle in Tempe', scooter: 'It lives in traffic now', roof: 'Return to sender', dining: 'Gone with the dirty dishes', garage: 'Towed at owner’s expense', butte: 'Gravity said no' },
    capped: ['That’s seven. Pick it up, bestie.', 'Seven. The hole has filed a complaint.', 'Seven strokes. We are cooked.'],
    kiss: ['Robbed.', 'It looked right at the hole.', 'The cup said “read at 9:41”.'],
  }
  function verdictOn(s) { // once, when the ball stops
    if (s.id === spoke) return
    spoke = s.id
    const total = play.strokes[s.seat], who = match.seats[s.seat]?.name || '', own = s.seat === me, h = hole.cup
    if (s.sunk) {
      const word = panel.verdict(total, hole.par)
      panel.pop(word + (total <= hole.par ? '!' : ''), total === 1 ? `${who} needs to be studied` : `${own ? 'You' : who} in ${total}`, false, total === 1 ? 3.4 : 2)
      v.copy(h); fx.confetti(h.x, h.y + 0.1, h.z, total === 1 ? 200 : total <= hole.par ? 80 : 24)
      if (total === 1) { sfx.win(); sfx.cheer(1.4); kit.shake(0.5) } else if (total <= hole.par) sfx.cheer(0.7)
    } else if (s.capped) { panel.pop('Picked up', lines.capped[Math.floor(s.id) % 3], true); sfx.sad() }
    else if (s.out) panel.pop('+1 penalty', lines.lost[hole.id], true)
    else if (plan?.kiss) { panel.pop('So close', lines.kiss[Math.floor(s.id) % 3], true, 1.4); sfx.gasp(); sfx.ooh() }
  }

  // ---- People ----
  function recast() {
    const next = match.seats.map((s) => JSON.stringify(s.style)).join('|')
    if (next === cast) return
    cast = next
    for (const p of people.splice(0)) { p.club.traverse(free); root.remove(p.club); p.remove() }
    for (const b of balls.splice(0)) { b.traverse(free); root.remove(b) }
    const used = new Set()
    tints = match.seats.map((s) => {
      let c = colors[s.style.outfit ?? s.style.look] ?? spare[0]
      const near = (q) => [...used].some((u) => Math.abs((q >> 16) - (u >> 16)) + Math.abs(((q >> 8) & 255) - ((u >> 8) & 255)) + Math.abs((q & 255) - (u & 255)) < 190)
      if (near(c) || c === 0x222031) c = spare.find((q) => !near(q)) ?? c
      used.add(c)
      return c
    })
    match.seats.forEach((s, i) => {
      people[i] = golfer(kit, root, s.style, tints[i])
      const p = parts(root)
      orb(p.gloss, 0, 0, 0, BALL, BALL, BALL, tints[i])
      const band = new T.Mesh(own(new T.TorusGeometry(BALL * 0.93, BALL * 0.16, 8, 36)), new T.MeshStandardMaterial({ color: 0xfffaf0 }))
      band.castShadow = false
      p.gloss.add(band)
      p.done()
      balls[i] = p.root
      p.root.userData.at = new T.Vector3()
    })
    told = ''
  }
  // Waiting players stand on the path beside the ball, never in the way of the shot.
  function crowd(b, seat) {
    const taken = [], base = b[1] > hole.base + 5 ? b[1] - 0.17 : hole.base, dir = ahead({ x: b[0], z: b[2] })
    people.forEach((p, i) => {
      if (i === seat) return
      let best = null, score = 1e9
      for (let k = 0; k < 72; k++) {
        const a = k * 0.44 + i, d = 2.1 + (k % 9) * 0.42, x = b[0] + Math.cos(a) * d, z = b[2] + Math.sin(a) * d
        if (base > hole.base + 1 ? Math.abs(x) < 2 || Math.abs(x) > 4.7 || z < -0.7 || z > 6.8 || (x > 2.6 && z > 4) || (x < -2.4 && z > 1) : hole.floor(x, z) || hole.walls.some((q) => x > q.x0 - 0.35 && x < q.x1 + 0.35 && z > q.z0 - 0.35 && z < q.z1 + 0.35)) continue
        if (hole.id === 'butte' && base === hole.base && Math.hypot(x, z) < 8) continue
        if (hole.id === 'lawn' && x < -1.7 && x > -4.6 && z < -2 && z > -6) continue
        if (hole.id === 'dining' && Math.abs(z + 6.1) < 2) continue
        // Off to the sides in view of the camera, not behind it or on the line.
        const off = Math.abs(turnTo(dir, Math.atan2(x - b[0], b[2] - z))), s = Math.abs(off - 1.05) * 2.2 + d * 0.3 + (taken.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.85) ? 9 : 0)
        if (s < score) { score = s; best = [x, z] }
      }
      best ||= [b[0] - 2.6 - i, b[2] + 2.5]
      taken.push(best)
      p.place(best[0], base, best[1], Math.atan2(b[0] - best[0], b[2] - best[1]))
    })
  }
  function address(p, b, a) {
    const fx1 = Math.cos(a), fz = Math.sin(a), x = b[0] - fx1 * 0.6 + Math.sin(a) * 0.1, z = b[2] - fz * 0.6 - Math.cos(a) * 0.1
    const f = hole.floor(x, z), y = f ? f.h(x, z) : b[1] - BALL
    p.root.position.set(x, clamp(y, b[1] - BALL - 0.35, b[1] - BALL + 0.3), z)
    p.root.rotation.y = Math.PI / 2 - a
  }

  function frame(f) {
    const { t, dt, focus, tag } = f
    match = f.match; play = f.play || {}; me = f.me; now = f.now
    clock = performance.now() / 1000
    // A hidden tab stops drawing. On return, cut straight to the present and stay quiet about the past.
    const gap = last === null || clock - last > 0.6
    last = clock
    if (gap) { cut = true; heard = Infinity; held.clear(); cancel(); fingers.clear(); orbit = null; fx.clear() }
    const id = play.hole ?? 2
    if (id !== at || !hole) enter(id)
    if (play.phase === 'card' && play.order?.[play.at + 1] !== undefined && play.until - now < 2.6 && !gap) build(play.order[play.at + 1])
    recast()
    const lively = match.phase === 'play' && play.balls, shot = lively ? active() : null
    const seat = shot ? shot.seat : lively && play.phase === 'aim' ? match.turn?.seat ?? -1 : -1, b = lively && seat >= 0 ? play.balls[seat] : null
    let tau = 0

    // A new shot: note where the cameras go and start listening from the top, or from here if late.
    if (shot && shot.id !== shotId) {
      shotId = shot.id
      plan = direct(shot)
      heard = gap || now - shot.start > 0.6 ? Infinity : -1
      chase = shot.a
      if (shot.id !== 'mine' && heard < 0) { sfx.putt(shot.p); sfx.whoosh(0.3 + shot.p * 0.5) }
    }
    if (!shot) shotId = null
    const scene = [play.phase === 'intro' ? 'intro' : 'go', play.at, match.rounds, seat, b?.join(), people.length].join()
    if (b && scene !== told) {
      told = scene
      crowd(b, seat)
      aim = yaw = ahead({ x: b[0], z: b[2] })
      orbitYaw = orbitPitch = 0
      address(people[seat], b, aim); people[seat].place(...people[seat].root.position.toArray(), people[seat].root.rotation.y)
      if (!shot || shot.id !== 'mine') cut = cut || seat === me || Math.hypot(look.x - b[0], look.z - b[2]) > 6
      if (seat === me && !shot && !gap) { sfx.tone(660, { d: 0.1, v: 0.05 }); sfx.tone(880, { at: 0.1, d: 0.16, v: 0.05 }) }
    }

    // Aim controls
    const aiming = !shot && seat === me && b && match.phase === 'play'
    if (aiming) {
      const turn = Number(held.has('ArrowRight') || held.has('KeyD')) - Number(held.has('ArrowLeft') || held.has('KeyA'))
      if (turn) { aim += turn * dt * (held.has('ShiftLeft') ? 0.25 : 0.95); yaw += turnTo(yaw, aim) * (1 - Math.exp(-dt * 5)) }
      const tip = Number(held.has('ArrowUp')) - Number(held.has('ArrowDown'))
      orbitPitch = clamp(orbitPitch + tip * dt * 0.7, -0.25, 0.9)
      if (charge !== null) { const k = ((clock - charge) / 1.35) % 2; power = 0.03 + 0.97 * (k < 1 ? k : 2 - k) }
      if (power > 0.02 || turn) tell()
    }
    const rival = !aiming && !shot && b && play.aim?.seat === seat ? play.aim : null, aimA = aiming ? aim : rival ? rival.a : yaw, aimP = aiming ? power : rival ? rival.p : 0

    // The ball in play
    let speed = 0
    if (shot) {
      tau = now - shot.start
      sample(shot.path, tau, cur)
      speed = tau > 0 && tau < shot.len ? Math.hypot(cur.vx, cur.vy, cur.vz) : 0
      if (heard === Infinity) heard = tau
      if (tau - heard > 0.5) heard = tau
      for (const [ms, kind, p] of shot.hits) if (ms / 1000 > heard && ms / 1000 <= tau) { const keep = { ...cur }; sample(shot.path, ms / 1000, cur); impact(kind, p); Object.assign(cur, keep) }
      heard = Math.max(heard, tau)
      if (tau > shot.len && play.phase === 'shot' && shot.id !== 'mine') { if (tau < shot.len + 1.2 && play.done && (play.strokes[seat] >= shot.n)) verdictOn(shot); else if (gap) spoke = shot.id }
    }
    balls.forEach((o, i) => {
      const s = shot?.seat === i, q = play.balls?.[i]
      const waiting = lively && !s && i !== seat && !play.strokes[i]
      o.visible = !!q && lively && play.phase !== 'intro' && play.phase !== 'card' && play.phase !== 'end' && !waiting && (s ? !(shot.sunk && tau > shot.len + 0.6) : !play.done[i])
      if (!o.visible) return
      const p = o.userData.at
      v.copy(p)
      if (s) p.set(cur.x, cur.y, cur.z); else p.set(...q)
      const dx = p.x - v.x, dz = p.z - v.z, l = Math.hypot(dx, dz)
      if (l > 1e-5 && l < 1.5) o.quaternion.premultiply(spin.setFromAxisAngle(w.set(dz / l, 0, -dx / l), l / BALL))
      o.position.copy(p)
    })
    const here = shot ? v.set(cur.x, cur.y, cur.z) : b ? v.set(...b) : v.set(hole.cup.x, hole.cup.y + 0.4, hole.cup.z)
    target.copy(here)

    // Aim line and halo
    dots.count = 0
    halo.visible = !!b && !shot && play.phase === 'aim'
    if (halo.visible) { const g = hole.floor(b[0], b[2]); halo.position.set(b[0], (g ? g.h(b[0], b[2]) : b[1] - BALL) + 0.015, b[2]); halo.scale.setScalar(1 + Math.sin(t * 4) * 0.06); halo.material.opacity = aiming ? 0.85 : 0.35; guide({ x: b[0], z: b[2] }, aimA, aimP || 0.3, aiming ? 0 : tints[seat], t) }

    // Everyone on the course
    const over = play.phase === 'end' || match.phase === 'done' || play.phase === 'card', ranks = play.score ? match.seats.map((_, i) => i).sort((x, y) => play.score[x] - play.score[y]) : []
    people.forEach((p, i) => {
      const act = { mode: 'stand', watch: target, shown: true }
      if (!lively || over || play.phase === 'intro') {
        // Line-up for the lobby, the card and the final bow, by the flag.
        const n = people.length, a = (i - (n - 1) / 2) * 0.42, spotAt = lineup(i, n)
        if (told !== 'line' + at + n) p.place(...spotAt, 0)
        p.root.rotation.y = Math.atan2(eye.x - spotAt[0], eye.z - spotAt[2]) + a * 0.1
        act.watch = eye
        const won = match.phase === 'done' ? match.result?.winners.includes(i) : over && ranks[0] === i
        if (over && won) Object.assign(act, { mode: 'joy', hop: match.phase === 'done' ? 1 : 0.6, wobble: 0.6 })
        else if (match.phase === 'done') Object.assign(act, ranks.at(-1) === i ? { mode: 'crushed', low: 0.34 } : { mode: 'clap' })
        else if (over) act.mode = ranks.at(-1) === i ? 'palm' : 'clap'
      } else if (i === seat && b) {
        if (!shot) { address(p, b, aimA); act.mode = 'address'; act.swing = aimP > 0.02 ? stroke(-1, aimP) : Math.sin(t * 2.6) * 0.05 }
        else if (tau < 0.75) { address(p, b, shot.a); act.mode = 'address'; act.swing = stroke(tau + LEAD, shot.p) }
        else if (tau > shot.len - (shot.sunk ? 0.45 : 0)) {
          const total = play.strokes[seat]
          if (shot.sunk) Object.assign(act, total === 1 ? { mode: 'joy', hop: 1, wobble: 1 } : total <= hole.par ? { mode: 'joy', hop: 0.7 } : { mode: 'pump' })
          else if (shot.capped) Object.assign(act, { mode: 'crushed', low: 0.34 })
          else if (shot.out) act.mode = tau < shot.len + 0.9 ? 'hands' : 'palm'
          else if (plan?.kiss) act.mode = 'hands'
        } else if (plan?.kiss && tau > (plan.cup?.t ?? 99) + 0.5) act.mode = 'hands'
        else if (speed > 1) act.wobble = 0.35 // body English
      } else if (shot && tau > shot.len - 0.3) {
        if (shot.sunk) Object.assign(act, (i + shot.n) % 2 ? { mode: 'clap' } : { mode: 'joy', hop: play.strokes[seat] <= hole.par ? 0.5 : 0 })
        else if (shot.out || shot.capped) act.mode = (i + shot.n) % 2 ? 'laugh' : 'palm'
        else if (plan?.kiss) act.mode = 'hands'
      }
      // Nobody gets to walk through the lens.
      if (Math.hypot(p.root.position.x - eye.x, p.root.position.z - eye.z) < 1.15 && Math.abs(p.root.position.y + 1 - eye.y) < 1.8) act.shown = false
      p.frame(t + i * 1.7, dt, act)
    })
    if (!b) told = 'line' + at + people.length

    // Set dressing
    set.frame(now, dt, t, target)
    if (!gap && hole.jets.length && lively && play.phase !== 'card') {
      const on = hole.jets.map((j) => (j.on(now) ? 1 : 0)).join('')
      if (soaked && on > soaked) sfx.hiss({ hz: 3400, to: 2200, d: 1.1, v: 0.028, attack: 0.1 })
      soaked = on
    }
    for (const [o, at, reach] of set.block || []) o.visible = Math.hypot(at.position.x - eye.x, at.position.z - eye.z) > reach || Math.abs(at.position.y + 0.8 - eye.y) > 1.7
    root.localToWorld(w.copy(target))
    for (const e of set.look) e.look(w, t)
    flag.frame(t, dt, !!b && Math.hypot(target.x - hole.cup.x, target.z - hole.cup.z) < 2.1 && Math.abs(target.y - hole.cup.y) < 1, 0)
    fx.frame(dt, camera, shot && balls[seat]?.visible ? { x: cur.x, y: cur.y, z: cur.z, fast: speed } : null, tints[seat] ?? 0xffffff)

    film({ t, dt, shot, tau, b, aiming, aimA, speed, over })
    focus.copy(root.localToWorld(v.copy(look).lerp(target, 0.5)))
    if (b && lively && !shot) label(tag, seat)
    people.forEach((p, i) => { if (i !== seat && lively && play.phase !== 'intro' && !over && match.seats.length > 2) return; if (i !== seat && !over) label(tag, i) })
    const lone = match.seats[seat], note = !lively ? '' : aiming ? (touched || globalThis.matchMedia?.('(pointer:coarse)').matches ? 'Drag back anywhere, let go to putt' : 'Drag back and let go. Or arrows and hold Space.') : play.phase === 'aim' && lone ? lone.name + ' is lining it up' : ''
    panel.frame({ match, play, me, touch: touched, aiming: aiming && (power > 0 || drag), power, note })
  }
  const spin = new T.Quaternion()
  function label(tag, i) {
    const p = people[i]
    if (!p?.root.visible) return
    root.localToWorld(w.copy(p.root.position).setY(p.root.position.y + 2.05))
    tag(w, match.seats[i].name, '#fff8e8', '#2b1b33d9')
  }
  function lineup(i, n) {
    // On the green, in a shallow arc behind the cup.
    const c = hole.cup, k = i - (n - 1) / 2, away = { lawn: [-0.9, 0.5], scooter: [0.1, 1.1], roof: [-0.3, -1.4], dining: [0.6, -0.55], garage: [-0.2, 0.9], butte: [0.6, 0.5] }[hole.id]
    let x = c.x + away[0] + k * 0.72, z = c.z + away[1] - Math.abs(k) * 0.12
    const g = hole.floor(x, z)
    return [x, g ? g.h(x, z) : c.y, z]
  }

  // ---- Camera ----
  function film({ t, dt, shot, tau, b, aiming, aimA, speed, over }) {
    const tall = camera.aspect < 0.9
    let rate = 6, wide = tall ? 68 : 50
    if (over || !b) {
      if (play.phase === 'intro' && play.balls && match.phase === 'play') {
        // Flyover, landing exactly where the first aim view starts.
        const k = clamp(1 - (play.until - now) / 3.6, 0, 1), keys = flights[hole.id], tb = play.balls[0], ty = ahead({ x: tb[0], z: tb[2] })
        const end = [[tb[0] - Math.sin(ty) * 3.7, tb[1] + 1.75, tb[2] + Math.cos(ty) * 3.7], [tb[0] + Math.sin(ty) * 2, tb[1] + 0.2, tb[2] - Math.cos(ty) * 2]], all = [...keys, end], u = ease(k) * (all.length - 1), i = Math.min(all.length - 2, Math.floor(u)), s = u - i
        for (const [n, out] of [[0, wantEye], [1, wantLook]]) for (const [m, ax] of ['x', 'y', 'z'].entries()) {
          const p0 = all[Math.max(0, i - 1)][n][m], p1 = all[i][n][m], p2 = all[i + 1][n][m], p3 = all[Math.min(all.length - 1, i + 2)][n][m]
          out[ax] = 0.5 * (2 * p1 + (p2 - p0) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (3 * p1 - p0 - 3 * p2 + p3) * s * s * s)
        }
        rate = 30
      } else {
        const c = hole.cup, base = { lawn: 0.3, scooter: 0.2, roof: 0.15, dining: 0.35, garage: 0.3, butte: -0.6 }[hole.id], a = base + Math.sin(t * 0.13) * 0.35 + orbitYaw, r = tall ? 7.5 : 5.6
        wantEye.set(c.x + Math.sin(a) * r, c.y + 1.9 + orbitPitch * 3, c.z + Math.cos(a) * r)
        wantLook.set(c.x, c.y + (tall ? 0.4 : match.phase === 'done' ? 0.35 : 0.8), c.z)
        rate = 3
      }
    } else if (!shot) {
      // Behind the ball, looking down the line. A held drag never moves the camera under your finger.
      const a = (aiming ? yaw : yaw + turnTo(yaw, aimA) * 0.25) + orbitYaw, high = hole.id === 'butte' ? 0.5 : 0, r = (tall ? 4.5 : 3.7) * zoom, h = (1.65 + high + orbitPitch * 2.6) * Math.sqrt(zoom)
      wantEye.set(b[0] - Math.sin(a) * r + Math.cos(a) * 0.4, b[1] + h, b[2] + Math.cos(a) * r + Math.sin(a) * 0.4)
      wantLook.set(b[0] + Math.sin(a) * 2.2, b[1] + 0.12 - orbitPitch, b[2] - Math.cos(a) * 2.2)
      rate = 5
    } else {
      const p = plan, c = hole.cup
      if (p?.drop !== null && tau > p.drop && tau < (p.land ?? shot.len)) {
        // The clip: alongside the falling ball with the sunset behind it.
        const k = (tau - p.drop) / ((p.land ?? shot.len) - p.drop), side = tall ? 6 : 4.7
        wantEye.set(cur.x - side, cur.y + mix(1.1, 2.3, k), cur.z + mix(2.9, 1.5, k)); wantLook.set(cur.x, cur.y - 0.1, cur.z - mix(0.2, 0.9, k))
        if (stage !== 'fall') cut = true
        stage = 'fall'; rate = 14; wide = tall ? 66 : 54
      } else if (p?.cup && tau > p.cup.t) {
        const l = Math.hypot(p.cup.x, p.cup.z) || 1, ux = p.cup.x / l, uz = p.cup.z / l
        wantEye.set(c.x - ux * 0.95 + uz * 0.32, c.y + 0.3, c.z - uz * 0.95 - ux * 0.32)
        const done = tau > shot.len, g = people[shot.seat].root.position
        // After the drop, look up at whoever is responsible.
        if (done && Math.hypot(g.x - c.x, g.z - c.z) < 7 && Math.abs(g.y - c.y) < 2) wantLook.set(mix(c.x, g.x, 0.5), c.y + 0.75, mix(c.z, g.z, 0.5))
        else wantLook.set(mix(c.x, cur.x, 0.55), Math.max(c.y, cur.y) - 0.02, mix(c.z, cur.z, 0.55))
        const g2 = hole.floor(wantEye.x, wantEye.z)
        if (g2) wantEye.y = Math.max(wantEye.y, g2.h(wantEye.x, wantEye.z) + 0.2)
        if (stage !== 'cup') cut = true
        stage = 'cup'; rate = 5; wide = tall ? 58 : 44
      } else {
        const flat = Math.hypot(cur.vx, cur.vz)
        if (tau > 0.35 && flat > 0.8 && tau < shot.len) chase += turnTo(chase, Math.atan2(cur.vx, -cur.vz)) * (1 - Math.exp(-dt * 1.9))
        // Drift to the open side at first, so the camera passes the golfer instead of meeting them.
        const side = 1.1 * Math.exp(-Math.max(0, tau) * 0.8), a = chase + orbitYaw, r = (tall ? 4.6 : 3.7) + speed * 0.16, h = 1.6 + speed * 0.07 + (hole.id === 'butte' ? 0.7 : 0) + orbitPitch * 2.6
        wantEye.set(cur.x - Math.sin(a) * r + Math.cos(a) * side, Math.max(cur.y, hole.base + 0.6) + h, cur.z + Math.cos(a) * r + Math.sin(a) * side)
        wantLook.set(cur.x + Math.sin(a) * 1.1, cur.y + 0.1, cur.z - Math.cos(a) * 1.1)
        if (shot.out && tau > shot.len + 0.5) { const g = people[shot.seat].root.position; wantLook.set(g.x, g.y + 1.1, g.z); wantEye.set(g.x + Math.cos(shot.a) * 3 + Math.sin(shot.a) * 1.6, g.y + 1.4, g.z + Math.sin(shot.a) * 3 - Math.cos(shot.a) * 1.6); if (stage !== 'react') cut = true; stage = 'react' }
        else if (stage === 'fall' || stage === 'cup') { cut = true; stage = 'chase' } else if (stage !== 'react') stage = 'chase'
        rate = stage === 'react' ? 5 : 7
        if (hole.roof && stage === 'chase' && wantEye.z < -15) wantEye.y = Math.max(wantEye.y, 3.6)
      }
    }
    if (!shot && stage) { if (stage === 'cup' || stage === 'fall' || stage === 'react') cut = true; stage = '' }
    const k = cut ? 1 : 1 - Math.exp(-dt * rate)
    eye.lerp(wantEye, k); look.lerp(wantLook, k); fov = cut ? wide : mix(fov, wide, 1 - Math.exp(-dt * 4))
    cut = false
    camera.position.copy(root.localToWorld(v.copy(eye)))
    camera.lookAt(root.localToWorld(w.copy(look)))
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
  let stage = ''
  return {
    get hour() { return hole?.hour ?? 17.35 },
    frame, pointer, key,
    wheel(dy) { zoom = clamp(zoom + dy * 0.0012, 0.65, 1.9) },
    dispose() {
      removeEventListener('contextmenu', menu)
      for (const id of [...built.keys()]) drop(id)
      root.traverse(free)
    },
  }
}
