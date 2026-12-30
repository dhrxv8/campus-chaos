// The listener and footfalls follow actual motion. No timeouts to survive
// a paused game, switch of rooms or visit to the menu.
import { context } from './audio.js'
import { audible, decode, speaking } from './dialogue.js'
import { coverAt } from './geo/cartography.js'
import { levels } from './core/spatial.js'
import { dist } from './core/config.js'

export function surface(kind, indoor = false) {
  if (indoor) return [310, .11]
  if (kind === 1 || kind === 2) return [820, .18]
  if (kind === 3) return [1850, .15]
  if (kind === 6) return [530, .095]
  return [460, .08]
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

function environment(ctx) {
  const bed = ctx.createGain(), filter = ctx.createBiquadFilter(), air = ctx.createGain()
  bed.gain.value = air.gain.value = 0
  filter.type = 'lowpass'
  bed.connect(filter).connect(ctx.destination)
  const white = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate), data = white.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const wind = ctx.createBufferSource(), band = ctx.createBiquadFilter()
  wind.buffer = white
  wind.loop = true
  band.type = 'bandpass'
  band.Q.value = .58
  wind.connect(band).connect(air).connect(ctx.destination)
  wind.start()
  const bus = { bed, filter, air, band, wind, white }
  import('./voices/palms.js').then(({ default: clip }) => decode(ctx, clip)).then(buffer => {
    if (bus !== mix || !audible()) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    // MP3 encoder delay and end padding. Join inside the pre-crossfaded part.
    source.loopStart = .04
    source.loopEnd = Math.min(buffer.duration, source.loopStart + 26)
    source.connect(bed)
    source.start(0, source.loopStart)
    bus.source = source
  }).catch(() => {}) // Keep wind and footsteps if the optional recording is unavailable.
  return bus
}
let mix, feet = new Map(), last = -Infinity
export function stopAmbience() {
  last = -Infinity
  feet.clear()
  if (!mix) return
  mix.wind.stop()
  mix.source?.stop()
  mix = null
}

function tap(ctx, hz, length, volume, pan, roll) {
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), t = ctx.currentTime
  source.buffer = mix.white
  filter.type = 'bandpass'
  filter.frequency.value = hz * (.93 + .14 * Math.random())
  filter.Q.value = roll ? .64 : 1.4
  gain.gain.setValueAtTime(.00001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + (roll ? .06 : .012))
  gain.gain.exponentialRampToValueAtTime(.00001, t + length)
  source.connect(filter).connect(gain)
  if (ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    gain.connect(stereo).connect(ctx.destination)
  } else gain.connect(ctx.destination)
  source.start(t, Math.random(), length)
}
export function ambience(state, talking) {
  if (!state || !audible() || !globalThis.AudioContext) return stopAmbience()
  const { me, time, hour, weather } = state
  if (time >= last && time - last < .085) return
  last = time
  const ctx = context()
  if (ctx.state !== 'running') return
  mix ??= environment(ctx)
  const indoor = !!me.zone, night = hour < 6 || hour > 19, rain = weather?.rain || 0
  const quiet = indoor ? .11 : talking || speaking() ? .42 : 1
  const change = (param, n) => param.setTargetAtTime(n, ctx.currentTime, .36)
  change(mix.bed.gain, quiet * (night ? .055 : .22))
  change(mix.filter.frequency, indoor ? 570 : night ? 1750 : 10800)
  change(mix.air.gain, quiet * (.004 + Math.min(.06, rain * .025) + (weather?.dust ? .022 : 0)))
  change(mix.band.frequency, rain ? 3600 : weather?.dust ? 600 : 290)
  const next = new Map()
  for (const q of [me, ...state.players, ...state.npcs]) {
    const own = q === me, d = own ? 0 : dist(q, me)
    if (d > 7 || (q.zone || '') !== (me.zone || '')) continue
    const f = stride(feet.get(q.id), q, time)
    next.set(q.id, f)
    const roll = !own && q.vehicle && !q.ride && !q.alt && Math.hypot(q.vx, q.vy) > 2
    if (!f.step && !roll) continue
    const [hz, length] = surface(coverAt(q.x, q.y), indoor)
    const pan = own ? f.side * .105 : levels(me, q, state.yaw).pan
    const loudness = own ? .093 : .042 * (1 - d / 7)
    if (roll) tap(ctx, 380, .29, loudness * .58, pan, true)
    else tap(ctx, hz, length, loudness, pan, false)
  }
  feet = next
}
