// The camera takes the reels are cut from. Places are in campus tiles, one tile is 1.6 m.
// Looking towards larger y, larger x is on the left of the picture.
import { elevation } from '/three/campus.js'
import { approach } from '/geo/landmark-plans.js'
import { SPEED } from '/core/config.js'
import { sites } from '/core/world.js'

const UNIT = 1.6
const ground = (x, y) => approach(x, y, elevation) * UNIT
// A point h metres above the ground at a tile.
const P = (x, y, h = 0) => [x * UNIT, ground(x, y) + h, y * UNIT]
const lerp = (a, b, k) => a + (b - a) * k
const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k))
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k) }
const toward = (from, to) => Math.atan2(to.x - from.x, to.y - from.y)
// Runs once, on the first frame at or after a time.
const at = (c, time, key, act) => { if (c.t >= time && !(c.done ||= new Set()).has(key)) { c.done.add(key); act() } }
const ride = (p, mode) => Object.assign(p, { vehicle: mode, speed: SPEED[mode], gas: 1 })
const hero = (c, id) => c.g.players.get(id)

// ---- Old Main walk: the parking warden ------------------------------------------------
const peteHook = {
  wide: 0.65,
  seconds: 2.4, focus: 'me', hour: 17.3, preroll: 1.5, clear: true,
  setup(c) {
    c.player('me', { look: 2, x: 802.35, y: 1002.9, heading: 0 })
    c.npc('pete', 802.35, 1004.05, { heading: Math.PI })
    c.only = []
  },
  step(c) {
    const me = hero(c, 'me'), pete = c.g.npcs.find((n) => n.id === 'c-pete')
    at(c, 0, 'line', () => c.say('c-pete', 'Do you have a permit for that walk?', 0.85))
    at(c, 0.8, 'shove', () => { c.bubbles.delete('c-pete'); c.do('me', { t: 'shove', look: toward(me, pete) }) })
  },
  camera(c, t) {
    const pete = c.g.npcs.find((n) => n.id === 'c-pete')
    const k = ease((t - 0.8) / 0.9)
    return { eye: P(800.05 - 0.3 * k, 1001.5, 1.55), at: P(lerp(802.35, pete.x, k * 0.85), lerp(1003.4, pete.y, k * 0.85), lerp(1.2, 0.75, k)), fov: 55 }
  },
}

// ---- Palm Walk: four friends --------------------------------------------------------
const friendsPalm = {
  wide: 0.65,
  seconds: 1.8, focus: 'a', hour: 17.1, preroll: 0,
  setup(c) {
    const o = { heading: Math.PI }
    c.player('a', { look: 0, x: 877.0, y: 1222, ...o })
    c.player('b', { look: 2, x: 877.75, y: 1222.35, ...o })
    c.player('c', { look: 4, x: 876.25, y: 1222.3, ...o })
    c.player('d', { look: 3, x: 878.45, y: 1223.1, ...o })
    c.only = []
  },
  pre(c) { for (const id of 'abcd') c.press(id, 0, -1) },
  step(c) { for (const id of 'abcd') c.press(id, 0, -1) },
  camera(c, t) {
    const y = hero(c, 'a').y
    return { eye: P(877.1, y - 3.9, 0.95), at: P(877.1, y, 1.25), fov: 50 }
  },
}

// ---- Old Main -------------------------------------------------------------------------
const oldMain = {
  seconds: 1.5, focus: 'a', hour: 17.4, preroll: 2,
  setup(c) { c.player('a', { look: 1, x: 802.2, y: 1009 }) },
  step(c) { c.press('a', 0, 1) },
  camera(c, t) {
    const k = ease(t / 1.5)
    return { eye: mix(P(802.2, 990, 1.6), P(802.2, 993, 8.5), k), at: mix(P(802.2, 1027, 5.5), P(802.2, 1027, 8), k), fov: 55 }
  },
}

// ---- A scooter, by lightning ------------------------------------------------------------
const summon = {
  seconds: 2.2, focus: 'me', hour: 18.4, preroll: 1,
  setup(c) {
    c.player('me', { look: 5, x: 877.2, y: 1230, heading: 0 })
    c.only = []
    c.crowd = false
  },
  step(c) { at(c, 0.15, 'call', () => c.do('me', { t: 'summon', look: 0 })) },
  camera(c, t) {
    const me = hero(c, 'me')
    return { eye: P(me.x - 2.6, me.y - 2.9, 1.25), at: P(me.x + 0.2, me.y + 1.1, 1.7 - 0.5 * ease((t - 1) / 0.8)), fov: 58 }
  },
}

// ---- The leaf blower ------------------------------------------------------------------
const jetpack = {
  seconds: 2.4, focus: 'me', hour: 17.6, preroll: 0.5,
  setup(c) {
    const me = c.player('me', { look: 3, x: 877.1, y: 1226, heading: Math.PI })
    ride(me, 6)
  },
  step(c, t) { c.press('me', 0, t < 0.5 ? 0 : -1, false, t < 0.2 ? 0 : 1) },
  camera(c, t) {
    const me = hero(c, 'me'), h = (me.alt || 0) * UNIT, k = ease(t / 2.4)
    return { eye: P(me.x + 0.9 - 1.6 * k, me.y - 3.4, 0.6 + h * 0.75), at: P(me.x, me.y + 0.2, 1.3 + h), fov: 56 }
  },
}

// ---- Over the campus ------------------------------------------------------------------
const heli = {
  seconds: 2.6, focus: 'me', hour: 17.5, preroll: 3,
  setup(c) {
    const me = c.player('me', { look: 0, x: 878, y: 1215, heading: Math.PI, alt: 30 })
    ride(me, 7)
  },
  pre(c) { c.press('me', 0, -1, false, 0) },
  step(c) { c.press('me', 0, -1, false, 0) },
  camera(c, t) {
    const me = hero(c, 'me'), h = (me.alt || 0) * UNIT
    return { eye: P(me.x + 2.5 - 2.5 * ease(t / 2.6), me.y + 9, h + 5), at: P(me.x - 0.3, me.y - 13, h - 13), fov: 60 }
  },
}

// ---- Mill Avenue after dark -----------------------------------------------------------
const millDrive = {
  wide: 0.65,
  seconds: 1.6, focus: 'me', hour: 20.3, preroll: 1.4, clear: true,
  setup(c) {
    const me = c.player('me', { look: 1, x: 456.4, y: 775, heading: Math.PI })
    ride(me, 8)
  },
  pre(c) { c.press('me', 0, -1) },
  step(c) { c.press('me', 0, -1) },
  camera(c) {
    const me = hero(c, 'me')
    return { eye: P(me.x - 2, me.y - 4.5, 0.85), at: P(me.x - 0.2, me.y + 0.5, 0.9), fov: 55 }
  },
}

// ---- The networking guy -----------------------------------------------------------------
const larryChase = {
  wide: 0.65,
  seconds: 2.4, focus: 'me', hour: 17, preroll: 0,
  setup(c) {
    c.player('me', { look: 3, x: 877.1, y: 1214, heading: Math.PI })
    c.only = []
    c.extra('larry', { x: 878.15, y: 1215.6, vy: -3.45, body: 10, name: 'Let’s Connect Larry', who: 'larry', kind: 'character', hair: 1, pack: 0, outfit: 7, extra: 3, heading: Math.PI })
  },
  pre(c) { c.press('me', 0, -1, true) },
  step(c, t, dt) {
    c.press('me', 0, -1, true)
    const me = hero(c, 'me'), larry = c.extras[0]
    // He keeps pace a couple of steps behind.
    const gap = larry.y - me.y
    larry.vy = -(3.45 + (gap - 1.5) * 0.8)
    larry.y += larry.vy * dt
    at(c, 0, 'line', () => c.say('larry', 'Wait! You didn’t accept my request!', 2.4))
  },
  camera(c) {
    const me = hero(c, 'me')
    return { eye: P(me.x - 0.35, me.y - 3.4, 1.35), at: P(me.x + 0.45, me.y + 1.2, 1.35), fov: 52 }
  },
}

// Where someone's body reaches: past their feet, away from the other, while they are down.
function reach(c, q, from) {
  if (q.fellAt == null || c.g.time - q.fellAt >= 2.6) return q
  const d = Math.hypot(q.x - from.x, q.y - from.y) || 1
  return { x: q.x + ((q.x - from.x) / d) * 0.9, y: q.y + ((q.y - from.y) / d) * 0.9 }
}

// ---- Parking enforcement, start to finish ---------------------------------------------
// Two shoves earn a real payback: a rude character gets up, runs over and returns the favour.
const PETE = { x: 455.9, y: 736.2 }
const pete = (c) => c.g.npcs.find((n) => n.id === 'c-pete')
const parking = {
  wide: 0.6,
  seconds: 12.4, focus: 'me', hour: 16.4, preroll: 1, park: [{ id: 'ticketed', mode: 8, x: 458.2, y: 736.4, angle: 0 }],
  setup(c) {
    c.player('me', { look: 2, x: PETE.x, y: PETE.y - 1.25, heading: 0 })
    c.npc('pete', PETE.x, PETE.y, { heading: Math.PI })
    c.only = ['c-pete']
  },
  step(c) {
    const me = hero(c, 'me'), n = pete(c)
    at(c, 0.1, 'permit', () => c.say('c-pete', 'Do you have a permit for that walk?', 2))
    at(c, 2.2, 'nine', () => c.say('c-pete', 'You’ve been standing here nine seconds. That’s a ticket.', 2.1))
    const shove = () => { c.bubbles.delete('c-pete'); c.loose(n); c.do('me', { t: 'shove', look: toward(me, n) }) }
    at(c, 4.4, 'one', shove)
    // Walk up to him while he picks himself up.
    if (c.t > 5 && c.t < 7.1) c.goto('me', n.x - Math.sin(toward(me, n)) * 1.05, n.y - Math.cos(toward(me, n)) * 1.05)
    at(c, 7.05, 'hold', () => c.pins.set(n.id, { x: n.x, y: n.y, heading: toward(n, me) }))
    at(c, 7.25, 'two', () => { c.press('me', 0, 0); shove() })
    if (c.t >= 7.4) c.press('me', 0, 0)
    // The camera follows both of them, and a body on the ground takes more room.
    const a = reach(c, me, n), b = reach(c, n, me)
    const aim = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, wide: Math.max(0, Math.hypot(a.x - b.x, a.y - b.y) - 1.25) }
    const k = c.cam ? Math.min(1, (1 / 30) * 5) : 1
    c.cam ||= { ...aim }
    for (const key of ['x', 'y', 'wide']) c.cam[key] += (aim[key] - c.cam[key]) * k
  },
  camera(c, t) {
    if (t < 2.2 || !c.cam) return { eye: P(PETE.x - 1.15, PETE.y - 2.9, 1.6), at: P(PETE.x + 0.15, PETE.y - 0.4, 1.3), fov: 50 }
    const { x, y, wide } = c.cam
    return { eye: P(x - 2.7 - wide * 1.3, y - 1.7 - wide * 0.8, 1.55 + wide * 0.2), at: P(x, y, 0.95), fov: 55 }
  },
}

// ---- The networking guy, start to finish ------------------------------------------------
const networking = {
  wide: 0.7,
  seconds: 11.6, focus: 'me', hour: 17, preroll: 0,
  setup(c) {
    c.player('me', { look: 3, x: 877.2, y: 1214, heading: 0 })
    c.npc('larry', 877.3, 1217.5, { heading: Math.PI })
    c.only = ['c-larry']
    c.larry = { y: 1217.5, x: 877.3 }
  },
  step(c, t, dt) {
    const me = hero(c, 'me'), n = c.g.npcs.find((n) => n.id === 'c-larry')
    const say = (time, key, text, seconds) => at(c, time, key, () => c.say('c-larry', text, seconds))
    say(0.05, 'hi', 'Hi! Let’s connect!', 1.9)
    say(2.3, 'walk', 'Walking away. Classic negotiator. Love it.', 2.4)
    say(4.6, 'wait', 'Wait! You didn’t accept my request!', 1.9)
    say(6.6, 'mutual', 'We have one mutual! It’s me! I have two accounts!', 2.3)
    // Away from him: a walk, then a run, then a stop.
    const run = t >= 4.4 && t < 9
    c.press('me', 0, t < 2 || t >= 9 ? 0 : -1, run)
    const gap = t < 2.2 ? Math.max(1.25, 3.5 - t * 1.3) : t >= 9 ? 0.9 : 1.9
    if (t < 9.35) {
      const want = me.y + gap, v = Math.max(-4.2, Math.min(0, (want - c.larry.y) * 3 + (t < 2 ? 0 : me.vy)))
      c.larry.y += v * dt
      c.larry.x = me.x + (t < 2.2 ? 0.1 : t >= 9 ? 0.3 : 0.75)
      c.pins.set(n.id, { x: c.larry.x, y: c.larry.y, vx: 0, vy: v, heading: Math.PI })
    }
    at(c, 9.35, 'shove', () => {
      c.bubbles.delete('c-larry'); c.loose(n); c.do('me', { t: 'shove', look: toward(me, n) })
    })
  },
  camera(c, t) {
    const me = hero(c, 'me'), n = c.g.npcs.find((n) => n.id === 'c-larry')
    // His first words are seen through your own eyes.
    if (t < 2.2) return { eye: P(me.x + 0.05, me.y + 0.35, 1.6), at: P(n.x, n.y, 1.4), fov: 50 }
    const k = ease((t - 9.0) / 0.6)
    return { eye: P(me.x - 0.35 - 1.55 * k, me.y - 3.5 + 2.1 * k, 1.4 - 0.05 * k), at: P(me.x + 0.45 - 0.2 * k, me.y + 1.2 - 0.2 * k, 1.3 - 0.5 * k), fov: 52 }
  },
}

// ---- Trailer only ---------------------------------------------------------------------
// The president, from the game's own opening scene.
const sterling = {
  seconds: 6.6, focus: 'a', hour: 17.3, preroll: 0, cinema: (t) => 5 + t, wide: 1,
  setup(c) { c.player('a', { look: 0, x: 600, y: 1340 }); c.only = []; c.crowd = false },
  // His face is 1.9 metres up on the stage at the foot of Old Main's stair, facing north.
  camera(c, t) {
    const k = ease(t / 6.6), x = sites.main.x + 0.45, y = sites.main.y - 2.9, h = ground(x, y) + 1.96
    return { eye: [(x - (0.35 - 0.2 * k) / 1.6) * 1.6, h + 0.08, (y - (2.5 - 0.55 * k) / 1.6) * 1.6], at: [x * 1.6, h - 0.08, y * 1.6], fov: 23 }
  },
}
const hayden = {
  seconds: 2, focus: 'a', hour: 17.4, preroll: 1,
  setup(c) { c.player('a', { look: 0, x: 772, y: 1200 }) },
  camera(c, t) {
    const k = ease(t / 2)
    return { eye: mix(P(797, 1208, 21), P(790, 1200, 19), k), at: P(761, 1156, 7), fov: 50 }
  },
}
const gammageWalk = {
  seconds: 2, focus: 'a', hour: 18.6, preroll: 2,
  setup(c) { c.player('a', { look: 2, x: 600, y: 1340 }) },
  camera(c, t) {
    const k = ease(t / 2)
    return { eye: mix(P(614, 1388, 5), P(605, 1379, 9), k), at: P(573, 1344, 8), fov: 58 }
  },
}
// Friends in one room: names over their heads, chat in bubbles, and everyone dancing.
const crew = [
  { id: 'sam', look: 4, x: 803.5, y: 1008.6 },
  { id: 'kai', look: 0, x: 802.55, y: 1008.2 },
  { id: 'alex', look: 1, x: 801.55, y: 1008.3 },
  { id: 'jordan', look: 2, x: 800.6, y: 1008.8 },
]
const dance = {
  seconds: 4, focus: 'kai', hour: 17.2, preroll: 0.5, names: true,
  setup(c) {
    for (const q of crew) c.player(q.id, { look: q.look, x: q.x, y: q.y, heading: Math.PI, name: q.id })
    c.only = []
  },
  step(c) {
    const go = () => { for (const q of crew) c.do(q.id, { t: 'emote', i: 2 }) }
    // Started on whole beats at 120 a minute, so the dances stay with the music.
    at(c, 0, 'go', go)
    at(c, 0.5, 'hi', () => c.say('sam', 'bro where are you', 1.4))
    at(c, 2, 'come', () => c.say('kai', 'old main. come dance', 1.8))
    at(c, 2.5, 'again', go)
  },
  camera(c, t) {
    const k = ease(t / 4)
    return { eye: mix(P(803.4, 1004.9, 1.45), P(801.2, 1005.3, 1.65), k), at: P(802.05, 1008.5, 1.15), fov: 50 }
  },
}
// The first character's own move, seen from three quarters so the slide reads.
const slide = {
  seconds: 2.4, focus: 'a', hour: 17.1, preroll: 0.5,
  setup(c) { c.player('a', { look: 0, x: 877.2, y: 1216, heading: Math.PI }); c.only = [] },
  step(c) { at(c, 0, 'go', () => c.do('a', { t: 'emote', i: 7 })) },
  camera(c) {
    const me = hero(c, 'a')
    return { eye: P(877.2 - 1.9, me.y - 1.25, 1.2), at: P(877.2, me.y, 0.98), fov: 46 }
  },
}

export const takes = {
  parking, networking,
  sterling, hayden, gammageWalk, dance, slide,
  peteHook, friendsPalm, oldMain, summon, jetpack, heli, millDrive, larryChase,
}
