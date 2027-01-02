// Every campus sound that is not a recording, made from noise and oscillators. Each function draws
// into whatever context and node it is given, so the same code plays in the game and renders offline
// in the checks. Nothing here reads the game.

const buffers = new WeakMap()
export function noise(ctx) {
  let buffer = buffers.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, 2 * ctx.sampleRate, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    buffers.set(ctx, buffer)
  }
  return buffer
}
// A stereo position in front of `out`. Gives back `out` where panning is not available.
export function panned(ctx, out, pan = 0) {
  if (!ctx.createStereoPanner || !pan) return out
  const node = ctx.createStereoPanner()
  node.pan.value = Math.max(-1, Math.min(1, pan))
  node.connect(out)
  return node
}
const envelope = (ctx, out, at, attack, length, level) => {
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.00001, at)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.00002, level), at + attack)
  gain.gain.exponentialRampToValueAtTime(0.00001, at + length)
  gain.connect(out)
  return gain
}
// A short piece of filtered noise.
export function burst(ctx, out, { hz, to = hz, q = 1, at = ctx.currentTime, length = 0.08, level = 0.1, attack = 0.006, type = 'bandpass' }) {
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
  source.buffer = noise(ctx)
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(hz, at)
  if (to !== hz) filter.frequency.exponentialRampToValueAtTime(to, at + length)
  source.connect(filter).connect(envelope(ctx, out, at, attack, length, level))
  source.start(at, Math.random() * (2 - length))
  source.stop(at + length + 0.02)
}
// One note, which may glide.
export function note(ctx, out, { hz, to = hz, at = ctx.currentTime, length = 0.2, level = 0.05, attack = 0.005, type = 'sine' }) {
  const osc = ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(hz, at)
  if (to !== hz) osc.frequency.exponentialRampToValueAtTime(to, at + length)
  osc.connect(envelope(ctx, out, at, attack, length, level))
  osc.start(at)
  osc.stop(at + length + 0.02)
}

// ---- Feet ----------------------------------------------------------------------------
// layers: [hz, q, seconds, share of the step]. `knock` is a hollow note, `grains` loose stones,
// `drops` splashes.
export const SURFACES = {
  brick: { layers: [[1500, 2.2, 0.045, 0.75], [420, 1.1, 0.085, 1]] },
  concrete: { layers: [[2500, 1.2, 0.03, 0.6], [560, 0.9, 0.07, 1]] },
  asphalt: { layers: [[1100, 0.8, 0.055, 0.6], [330, 1, 0.09, 1]] },
  grass: { layers: [[4200, 0.6, 0.15, 0.5], [950, 0.8, 0.12, 0.7]], attack: 0.032 },
  dirt: { layers: [[700, 0.7, 0.13, 1], [2100, 0.8, 0.08, 0.3]], attack: 0.016 },
  gravel: { layers: [[1900, 0.9, 0.12, 0.6]], grains: 7 },
  wood: { layers: [[900, 1.4, 0.05, 0.7]], knock: 165 },
  water: { layers: [[900, 0.6, 0.24, 1]], sweep: 3.2, drops: 3, attack: 0.02 },
  court: { layers: [[1800, 2, 0.04, 0.7], [380, 1.2, 0.08, 1]] },
  tile: { layers: [[2900, 2.4, 0.03, 0.6], [470, 1.3, 0.065, 1]] },
  carpet: { layers: [[380, 0.7, 0.09, 0.7]], attack: 0.018 },
}
export function footstep(ctx, out, name, level, pan = 0, at = ctx.currentTime) {
  const s = SURFACES[name] || SURFACES.concrete, to = panned(ctx, out, pan), vary = () => 0.92 + Math.random() * 0.16
  for (const [hz, q, length, share] of s.layers)
    burst(ctx, to, { hz: hz * vary(), to: s.sweep ? hz * s.sweep : undefined, q, at, length, level: level * share, attack: s.attack })
  if (s.knock) note(ctx, to, { hz: s.knock * vary(), to: s.knock * 0.72, at, length: 0.11, level: level * 0.55, type: 'triangle' })
  for (let i = 0; i < (s.grains || 0); i++)
    burst(ctx, to, { hz: 2600 + Math.random() * 3800, q: 5, at: at + Math.random() * 0.085, length: 0.014 + Math.random() * 0.012, level: level * (0.35 + Math.random() * 0.6), attack: 0.002 })
  for (let i = 0; i < (s.drops || 0); i++) {
    const hz = 500 + Math.random() * 900
    note(ctx, to, { hz, to: hz * 1.9, at: at + 0.04 + Math.random() * 0.14, length: 0.05, level: level * 0.25 })
  }
}

// ---- Things that happen ----------------------------------------------------------------
// A bell is a few partials that are not quite in tune with one another.
function bell(ctx, out, base, at, level, length) {
  for (const [ratio, share] of [[1, 1], [2.02, 0.5], [2.74, 0.28], [3.76, 0.14]])
    note(ctx, out, { hz: base * ratio, at, length: length / Math.sqrt(ratio), level: level * share, attack: 0.003 })
}
// The light rail: two strokes.
export function tramBell(ctx, out, level, pan = 0, at = ctx.currentTime) {
  const to = panned(ctx, out, pan)
  bell(ctx, to, 740, at, level, 0.75)
  bell(ctx, to, 740, at + 0.28, level * 0.85, 0.75)
}
export function bikeBell(ctx, out, level, pan = 0, at = ctx.currentTime) {
  const to = panned(ctx, out, pan)
  bell(ctx, to, 2150, at, level, 0.35)
  bell(ctx, to, 2150, at + 0.11, level * 0.8, 0.5)
}
// A latch, the swing and the thud behind you.
export function door(ctx, out, level, at = ctx.currentTime) {
  burst(ctx, out, { hz: 3100, q: 6, at, length: 0.03, level: level * 0.7, attack: 0.002 })
  burst(ctx, out, { hz: 260, to: 900, q: 0.8, at: at + 0.04, length: 0.3, level: level * 0.45, attack: 0.1 })
  note(ctx, out, { hz: 118, to: 55, at: at + 0.33, length: 0.16, level })
  burst(ctx, out, { hz: 380, q: 1, at: at + 0.33, length: 0.08, level: level * 0.8, type: 'lowpass' })
}
// A grackle, a dove or something small, as heard in a Tempe tree.
export function bird(ctx, out, kind, level, pan = 0, at = ctx.currentTime) {
  const to = panned(ctx, out, pan)
  if (kind === 0) for (let i = 0; i < 3; i++) note(ctx, to, { hz: 3400, to: 4700, at: at + i * 0.13, length: 0.08, level: level * 0.6 })
  else if (kind === 1) {
    note(ctx, to, { hz: 470, to: 540, at, length: 0.24, level, attack: 0.06 })
    note(ctx, to, { hz: 520, to: 440, at: at + 0.34, length: 0.5, level: level * 0.9, attack: 0.1 })
  } else {
    note(ctx, to, { hz: 900, to: 3100, at, length: 0.2, level: level * 0.35, type: 'sawtooth' })
    note(ctx, to, { hz: 2400, to: 1500, at: at + 0.22, length: 0.16, level: level * 0.3, type: 'square' })
  }
}
// Somebody else's afternoon: a cup, a plate, a page, a few keys.
export function clink(ctx, out, level, pan = 0, at = ctx.currentTime) {
  const to = panned(ctx, out, pan), hz = 2300 + Math.random() * 1800
  note(ctx, to, { hz, at, length: 0.12, level, attack: 0.002 })
  note(ctx, to, { hz: hz * 1.51, at, length: 0.07, level: level * 0.5, attack: 0.002 })
}
export function page(ctx, out, level, pan = 0, at = ctx.currentTime) {
  burst(ctx, panned(ctx, out, pan), { hz: 2200, to: 6500, q: 0.7, at, length: 0.22, level, attack: 0.08 })
}
export function keys(ctx, out, level, pan = 0, at = ctx.currentTime) {
  const to = panned(ctx, out, pan), count = 3 + Math.floor(Math.random() * 6)
  for (let i = 0, t = at; i < count; i++, t += 0.07 + Math.random() * 0.11) {
    const hard = level * (0.7 + Math.random() * 0.3)
    // The tap is noise, whose strength is down to luck. The key landing is a note, so every press is heard.
    burst(ctx, to, { hz: 1900 + Math.random() * 1500, q: 1.4, at: t, length: 0.022, level: hard, attack: 0.002 })
    note(ctx, to, { hz: 420 + Math.random() * 90, to: 240, at: t, length: 0.034, level: hard * 0.55, attack: 0.002, type: 'triangle' })
  }
}
// An airliner on its way into Sky Harbor: a long rumble that swells, crosses and sinks in pitch.
export function plane(ctx, out, level, seconds = 22, at = ctx.currentTime) {
  const source = ctx.createBufferSource(), low = ctx.createBiquadFilter(), gain = ctx.createGain()
  source.buffer = noise(ctx)
  source.loop = true
  low.type = 'lowpass'
  low.Q.value = 0.9
  low.frequency.setValueAtTime(260, at)
  low.frequency.linearRampToValueAtTime(900, at + seconds * 0.5)
  low.frequency.linearRampToValueAtTime(190, at + seconds)
  gain.gain.setValueAtTime(0.00001, at)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.00002, level), at + seconds * 0.5)
  gain.gain.exponentialRampToValueAtTime(0.00001, at + seconds)
  source.connect(low).connect(gain)
  // It comes in from the east and goes off to the west.
  if (ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner()
    stereo.pan.setValueAtTime(0.75, at)
    stereo.pan.linearRampToValueAtTime(-0.75, at + seconds)
    gain.connect(stereo).connect(out)
  } else gain.connect(out)
  source.start(at)
  source.stop(at + seconds + 0.05)
  return { stop: () => source.stop() }
}

// ---- Beds that keep going ---------------------------------------------------------------
// Each starts silent. Set `.gain.gain` to bring it in.
export function bed(ctx, out, kind) {
  const gain = ctx.createGain(), started = []
  gain.gain.value = 0
  gain.connect(out)
  const hiss = (type, hz, q, into) => {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter()
    source.buffer = noise(ctx)
    source.loop = true
    filter.type = type
    filter.frequency.value = hz
    filter.Q.value = q
    source.connect(filter).connect(into)
    source.start(0, Math.random())
    started.push(source)
    return filter
  }
  const tone = (hz, type, into) => {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.value = hz
    osc.connect(into)
    osc.start()
    started.push(osc)
  }
  const level = (value) => {
    const node = ctx.createGain()
    node.gain.value = value
    node.connect(gain)
    return node
  }
  // Loudness that comes and goes `rate` times a second, by `depth` either way.
  const wobble = (param, rate, depth, type = 'sine') => {
    const amount = ctx.createGain()
    amount.gain.value = depth
    amount.connect(param)
    tone(rate, type, amount)
  }
  if (kind === 'wind') hiss('bandpass', 290, 0.58, gain)
  else if (kind === 'rain') hiss('bandpass', 3600, 0.5, gain)
  else if (kind === 'cicadas') {
    const buzz = level(0.55), swell = level(0.45)
    hiss('bandpass', 5300, 9, buzz)
    wobble(buzz.gain, 52, 0.45)
    hiss('bandpass', 4600, 11, swell)
    wobble(swell.gain, 0.17, 0.45)
  } else if (kind === 'crickets') {
    for (const [hz, pulse, chirps] of [[4300, 31, 1.7], [3850, 27, 1.2]]) {
      const trill = level(0), gate = ctx.createGain()
      gate.gain.value = 0.25
      gate.connect(trill)
      trill.gain.value = 0.25
      tone(hz, 'sine', gate)
      wobble(gate.gain, pulse, 0.25, 'square')
      wobble(trill.gain, chirps, 0.25, 'square')
    }
  } else if (kind === 'fountain') {
    const water = level(0.8)
    hiss('highpass', 900, 0.5, water)
    hiss('bandpass', 520, 1.2, level(0.5))
    wobble(water.gain, 6.3, 0.18)
  } else if (kind === 'murmur') {
    for (const [hz, rate] of [[380, 3.7], [640, 5.3], [1150, 4.4]]) {
      const voice = level(0.5)
      hiss('bandpass', hz, 2.6, voice)
      wobble(voice.gain, rate, 0.35)
      wobble(voice.gain, rate * 0.23, 0.15)
    }
  } else if (kind === 'street') {
    hiss('lowpass', 190, 0.7, level(1.4))
    // Bass through somebody's closed door.
    const thump = level(0.12)
    tone(58, 'sine', thump)
    wobble(thump.gain, 2, 0.12, 'square')
  } else if (kind === 'room') hiss('lowpass', 240, 0.6, gain)
  return { gain, stop: () => started.forEach((s) => s.stop()) }
}
// A scooter, bike or cart going by: a thin motor and the noise of the wheels.
export function wheels(ctx, out) {
  const gain = ctx.createGain(), osc = ctx.createOscillator(), tone = ctx.createGain(), roll = ctx.createBufferSource(), band = ctx.createBiquadFilter()
  const low = ctx.createBiquadFilter()
  gain.gain.value = 0
  low.type = 'lowpass'
  low.frequency.value = 12000
  osc.type = 'triangle'
  tone.gain.value = 0
  roll.buffer = noise(ctx)
  roll.loop = true
  band.type = 'bandpass'
  band.frequency.value = 520
  band.Q.value = 0.8
  osc.connect(tone).connect(gain)
  roll.connect(band).connect(gain)
  gain.connect(low)
  let stereo
  if (ctx.createStereoPanner) {
    stereo = ctx.createStereoPanner()
    low.connect(stereo).connect(out)
  } else low.connect(out)
  osc.start()
  roll.start()
  return {
    // motor: 0 for a bike or a board.
    set({ level, pan, speed, motor, muffled }, at = ctx.currentTime) {
      const to = (param, value) => param.setTargetAtTime(value, at, 0.08)
      to(gain.gain, level)
      to(tone.gain, motor ? 0.5 : 0)
      to(osc.frequency, 190 + speed * 55)
      to(band.frequency, 380 + speed * 70)
      to(low.frequency, muffled ? 750 : 12000)
      if (stereo) to(stereo.pan, pan)
    },
    stop() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
      osc.stop(ctx.currentTime + 0.3)
      roll.stop(ctx.currentTime + 0.3)
    },
  }
}
