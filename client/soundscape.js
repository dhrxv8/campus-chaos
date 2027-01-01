// What the campus sounds like where you are standing: the place, the hour, the weather, and whatever
// is moving nearby. Footfalls follow actual motion, and nothing here runs on its own timers, so a
// paused game, a switch of rooms or a visit to the menu needs no tidying up.
import { context, bus, duck } from './audio.js'
import { audible, decode, speaking } from './dialogue.js'
import { coverAt } from './geo/cartography.js'
import { roofAt, tram } from './geo/navigation.js'
import { levels } from './core/spatial.js'
import { dist, clamp } from './core/config.js'
import { sites, fountain } from './core/world.js'
import * as kit from './sound-kit.js'

// Which floor or ground is underfoot, by name in kit.SURFACES.
const outdoor = { 1: 'grass', 2: 'dirt', 3: 'gravel', 4: 'brick', 5: 'concrete', 6: 'asphalt', 7: 'water', 8: 'court' }
const floors = { study: 'carpet', private: 'carpet', rest: 'wood', dance: 'wood', party: 'wood', food: 'tile', coffee: 'tile', gym: 'court' }
export function surface(cover, zone = '') {
  if (zone) return zone.startsWith('party:') ? 'wood' : floors[sites[zone]?.job] || 'tile'
  return outdoor[cover] || 'concrete'
}
export function stride(before, p, now) {
  const next = { x: p.x, y: p.y, zone: p.zone, time: now, distance: 0, side: before?.side || 1 }
  if (!before || p.vehicle || p.ride || p.seated != null || now - p.jumpAt < .7 ||
      now - p.fellAt < 1 || before.zone !== p.zone || now - before.time > .45 || before.time > now) return next
  const delta = dist(before, p)
  if (delta > 1.8) return next
  next.distance = before.distance + delta
  const length = Math.min(.94, .28 + .18 * delta / Math.max(.01, now - before.time))
  if (delta > .008 && next.distance >= length) {
    next.side *= -1
    next.step = true
    next.distance %= length
  }
  return next
}
// A building between two people. Sound gets round it, but only just.
export function occluded(a, b) {
  const d = dist(a, b), steps = Math.floor(d / 1.2)
  for (let i = 1; i < steps; i++) if (roofAt(a.x + (b.x - a.x) * i / steps, a.y + (b.y - a.y) * i / steps) > 4) return true
  return false
}
export function inside(zone) {
  if (!zone) return null
  if (zone.startsWith('party:')) return 'party'
  const job = sites[zone]?.job
  return job === 'study' || job === 'private' ? 'library' : job === 'food' || job === 'coffee' ? 'food' : job === 'dance' || job === 'party' ? 'party' : job === 'gym' ? 'gym' : 'hall'
}
const between = (h, from, to) => (from < to ? h >= from && h < to : h >= from || h < to)
const near = (me, at, range) => clamp(1 - dist(me, at) / range, 0, 1)
// How loud each lasting sound should be here and now, from 0 to 1. Pure, so it can be checked.
export function scene({ me, hour, weather, npcs = [], players = [] }) {
  const room = inside(me.zone), rain = weather?.rain || 0, dust = !!weather?.dust
  const night = between(hour, 19.5, 5.75), heat = (weather?.temp ?? 90) > 78
  const close = [...players, ...npcs].filter((q) => q.id !== me.id && (q.zone || '') === (me.zone || '') && dist(q, me) < 9).length
  const murmur = clamp((close - 2) / 6, 0, 1)
  if (room) {
    return { room, palms: 0, wind: 0, rain: 0, cicadas: 0, crickets: 0, fountain: 0, street: 0, birds: 0,
      hum: room === 'library' ? 0.35 : 1, murmur: room === 'library' ? 0.05 : room === 'food' ? Math.max(0.6, murmur) : room === 'party' ? 0.8 : murmur }
  }
  const mill = near(me, sites.mill, 70), walk = near(me, sites.palm, 45)
  return {
    room: null, hum: 0, murmur,
    palms: night ? 0.25 : 1,
    // Palm Walk is a long row of dry fronds.
    wind: clamp(0.35 + walk * 0.4 + rain * 0.3 + (dust ? 0.65 : 0), 0, 1),
    rain: clamp(rain, 0, 1),
    cicadas: heat && between(hour, 9.5, 19.5) && !rain ? 1 - walk * 0.3 : 0,
    crickets: night && !rain ? 1 - mill * 0.7 : 0,
    fountain: near(me, { x: fountain.x, y: fountain.z }, 24),
    street: mill * (between(hour, 17, 2) ? 1 : 0.4),
    birds: rain ? 0 : between(hour, 5.5, 10) ? 1 : between(hour, 10, 18.5) ? 0.3 : 0,
  }
}
const loud = { wind: 0.05, rain: 0.04, cicadas: 0.012, crickets: 0.02, fountain: 0.089, murmur: 0.035, street: 0.12, room: 0.05 }
const PLANE_EVERY = 97

function environment(ctx) {
  const out = bus('ambience'), filter = ctx.createBiquadFilter(), palms = ctx.createGain()
  palms.gain.value = 0
  filter.type = 'lowpass'
  palms.connect(filter).connect(out)
  const beds = {}
  for (const kind of Object.keys(loud)) beds[kind] = kit.bed(ctx, out, kind)
  const made = { out, filter, palms, beds, wheels: new Map(), rang: new Map(), next: {}, zone: undefined, flight: null, source: null }
  import('./voices/palms.js').then(({ default: clip }) => decode(ctx, clip)).then(buffer => {
    if (made !== mix || !audible()) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    // MP3 encoder delay and end padding. Join inside the pre-crossfaded part.
    source.loopStart = .04
    source.loopEnd = Math.min(buffer.duration, source.loopStart + 26)
    source.connect(palms)
    source.start(0, source.loopStart)
    made.source = source
  }).catch(() => {}) // Keep everything else if the optional recording is unavailable.
  return made
}
let mix, feet = new Map(), last = -Infinity
export function stopAmbience() {
  last = -Infinity
  feet.clear()
  duck(false)
  if (!mix) return
  for (const b of Object.values(mix.beds)) {
    b.stop()
    b.gain.disconnect?.()
  }
  for (const w of mix.wheels.values()) w.stop()
  mix.source?.stop()
  mix.flight?.stop()
  mix = null
}

// True about once every `every` seconds, on average a little more.
function due(name, now, every) {
  if (!(name in mix.next)) mix.next[name] = now + every * Math.random()
  if (now < mix.next[name]) return false
  mix.next[name] = now + every * (0.6 + Math.random() * 0.9)
  return true
}
const side = (state, at) => levels(state.me, at, state.yaw).pan
function happenings(ctx, state, here) {
  const { me, time, players = [], npcs = [] } = state, out = bus('effects')
  // Through a door, one way or the other.
  if (mix.zone !== undefined && mix.zone !== me.zone) kit.door(ctx, out, 0.16)
  mix.zone = me.zone
  if (here.birds && due('bird', time, 5 / here.birds)) kit.bird(ctx, mix.out, Math.floor(Math.random() * 3), 0.014 + Math.random() * 0.012, Math.random() * 1.6 - 0.8)
  if (here.room === 'library') {
    if (due('page', time, 6)) kit.page(ctx, mix.out, 0.018, Math.random() * 1.4 - 0.7)
    if (due('keys', time, 9)) kit.keys(ctx, mix.out, 0.012, Math.random() * 1.4 - 0.7)
  } else if (here.room === 'food' && due('clink', time, 2.2)) kit.clink(ctx, mix.out, 0.012, Math.random() * 1.6 - 0.8)
  else if (here.room === 'gym' && due('iron', time, 4)) kit.clink(ctx, mix.out, 0.03, Math.random() * 1.6 - 0.8)
  if (me.zone) return
  // The light rail rings as it comes.
  const car = tram(time), d = dist(me, car), closing = dist(me, tram(time + 0.5)) < d
  if (d < 26 && closing && !(time < mix.next.bell)) {
    mix.next.bell = time + 3.2
    kit.tramBell(ctx, out, 0.085 * (1 - d / 28) * (occluded(me, car) ? 0.35 : 1), side(state, car))
  }
  // Arrivals into Sky Harbor. The same flight for everybody, by the clock.
  const flight = Math.floor(time / PLANE_EVERY)
  if (mix.next.flight !== flight && time % PLANE_EVERY < 2) {
    mix.next.flight = flight
    mix.flight = kit.plane(ctx, mix.out, 0.085)
  }
  // Bikes ring once as they come up on you.
  for (const q of [...players, ...npcs]) {
    if (q.id === me.id || q.vehicle !== 3 || q.zone || dist(q, me) > 6) continue
    const coming = (me.x - q.x) * (q.vx || 0) + (me.y - q.y) * (q.vy || 0) > 0
    if (!coming || time < mix.rang.get(q.id) + 20) continue
    mix.rang.set(q.id, time)
    kit.bikeBell(ctx, out, 0.05, side(state, q))
  }
}
// The nearest few things on wheels other than your own, which has its engine in audio.js.
function rolling(ctx, state) {
  const { me, players = [], npcs = [] } = state
  const moving = (q) => q.id !== me.id && !q.ride && !q.alt && (q.zone || '') === (me.zone || '') && (q.vehicle || q.kind === 'skater') && Math.hypot(q.vx, q.vy) > 1 && dist(q, me) < 12
  const closest = [...players, ...npcs].filter(moving).sort((a, b) => dist(a, me) - dist(b, me)).slice(0, 3)
  for (const [id, voice] of mix.wheels) if (!closest.some((q) => q.id === id)) {
    voice.stop()
    mix.wheels.delete(id)
  }
  for (const q of closest) {
    let voice = mix.wheels.get(q.id)
    if (!voice) mix.wheels.set(q.id, (voice = kit.wheels(ctx, bus('effects'))))
    const speed = Math.hypot(q.vx, q.vy), muffled = occluded(me, q)
    voice.set({ level: 0.05 * (1 - dist(q, me) / 12) ** 1.5 * (muffled ? 0.35 : 1), pan: side(state, q), speed: Math.min(8, speed), motor: q.vehicle && q.vehicle !== 2 && q.vehicle !== 3, muffled })
  }
}
function footsteps(ctx, state) {
  const { me, time } = state, out = bus('effects'), next = new Map()
  for (const q of [me, ...state.players, ...state.npcs]) {
    const own = q === me, d = own ? 0 : dist(q, me)
    if (d > 7 || (q.zone || '') !== (me.zone || '')) continue
    const f = stride(feet.get(q.id), q, time)
    next.set(q.id, f)
    if (!f.step) continue
    const pan = own ? f.side * .105 : side(state, q)
    const level = own ? .15 : .065 * (1 - d / 7) * (!q.zone && occluded(me, q) ? .35 : 1)
    kit.footstep(ctx, out, surface(coverAt(q.x, q.y), q.zone), level, pan)
  }
  feet = next
}
export function ambience(state, talking) {
  if (!state || !audible() || !globalThis.AudioContext) return stopAmbience()
  const { me, time } = state
  if (time >= last && time - last < .085) return
  last = time
  const ctx = context()
  if (ctx.state !== 'running') return
  mix ??= environment(ctx)
  const here = scene(state)
  const change = (param, n) => param.setTargetAtTime(n, ctx.currentTime, .36)
  change(mix.palms.gain, here.palms * .2)
  change(mix.filter.frequency, here.palms < 1 ? 1750 : 10800)
  for (const [kind, bed] of Object.entries(mix.beds)) {
    const amount = kind === 'room' ? here.hum : kind === 'wind' ? here.wind : here[kind]
    change(bed.gain.gain, amount * loud[kind])
  }
  duck(talking || speaking())
  happenings(ctx, state, here)
  rolling(ctx, state)
  footsteps(ctx, state)
}
