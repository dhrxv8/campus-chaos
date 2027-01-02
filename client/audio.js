let ac,
  enabled = !new URLSearchParams(globalThis.location?.search).has('muted'),
  effectsPaused = false
// A room can send a phone notification before the last shot has faded.
// Keep the player's sound preference intact while the movie owns the speakers.
export function pauseEffects(paused) {
  effectsPaused = paused
}
export const held = () => effectsPaused
const canPlay = () => enabled && !effectsPaused && !!window.AudioContext
export function sound() {
  return enabled
}
export function toggle() {
  enabled = !enabled
  return enabled
}
// One master level: every sound in the game ends at the context's destination.
let level = 1, master
export function volume(v) {
  level = v
  if (master) master.gain.value = v
}
// Under the master, one bus for each slider. Voices set their own level in dialogue.js.
const mix = { effects: 1, ambience: 1, music: 1 }, buses = new Map()
let ducked = 1
const under = (name) => mix[name] * (name === 'effects' ? 1 : ducked)
export function bus(name) {
  const ctx = context()
  if (!globalThis.GainNode) return ctx.destination
  let node = buses.get(name)
  if (!node) {
    node = new GainNode(ctx, { gain: under(name) })
    node.connect(ctx.destination)
    buses.set(name, node)
  }
  return node
}
export function busVolume(name, v) {
  mix[name] = v
  const node = buses.get(name)
  if (node) node.gain.value = under(name)
}
// Ambience and music make room while somebody is talking.
export function duck(on) {
  const next = on ? 0.45 : 1
  if (next === ducked) return
  ducked = next
  for (const name of ['ambience', 'music']) buses.get(name)?.gain.setTargetAtTime(under(name), ac.currentTime, 0.25)
}
export function context() {
  if (!ac) {
    ac = new AudioContext()
    if (globalThis.GainNode) {
      master = new GainNode(ac, { gain: level })
      master.connect(ac.destination)
      Object.defineProperty(ac, 'destination', { value: master })
    }
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {})
  return ac
}
export function beep(hz = 550, delay = 0, d = 0.1, volume = 0.035, type = 'square', on = 'effects') {
  if (!canPlay()) return
  const ctx = context(),
    osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime + delay
  osc.type = type
  osc.frequency.value = hz
  osc.connect(gain).connect(bus(on))
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
  osc.start(t)
  osc.stop(t + d + 0.01)
}
// A slide whistle going the wrong way, then the pavement.
export function bonk(volume = 1) {
  if (!canPlay()) return
  const ctx = context(), t = ctx.currentTime
  for (const [type, from, to, at, long, loud] of [['sine', 980, 210, 0, 0.32, 0.06], ['triangle', 170, 48, 0.33, 0.2, 0.2], ['square', 330, 120, 0.33, 0.05, 0.03]]) {
    const osc = ctx.createOscillator(), gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, t + at)
    osc.frequency.exponentialRampToValueAtTime(to, t + at + long)
    gain.gain.setValueAtTime(loud * volume + 0.0001, t + at)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + at + long)
    osc.connect(gain).connect(bus('effects'))
    osc.start(t + at)
    osc.stop(t + at + long + 0.02)
  }
}
// A real shhh: a soft burst of noise, longer each time they have to repeat it.
export function shh(stage = 1) {
  if (!canPlay()) return
  const ctx = context(), d = 0.35 + stage * 0.3, buffer = ctx.createBuffer(1, ctx.sampleRate * d, ctx.sampleRate), data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / data.length)
  const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain()
  source.buffer = buffer
  band.type = 'bandpass'
  band.frequency.value = 5200
  band.Q.value = 0.8
  gain.gain.value = 0.05 + stage * 0.03
  source.connect(band).connect(gain).connect(bus('effects'))
  source.start()
}
export function win() {
  ;[392, 523, 659, 784, 1047].forEach((hz, i) => beep(hz, i * 0.08, 0.23))
}
let beat = -1
export function music(station, time) {
  if (!station || !enabled) return
  const tick = Math.floor(time * [0, 4, 3, 4.5][station])
  if (tick === beat) return
  beat = tick
  const n = [0, 7, 12, 5, 10, 5, 7, 3][(tick * station + Math.floor(tick / 8)) % 8]
  beep([0, 110, 147, 98][station] * 2 ** (n / 12), 0, 0.25, 0.032, 'triangle', 'music')
  if (tick % 2 === 0) beep(64, 0.01, 0.17, 0.045, 'sine', 'music')
}
const banter = [
  [],
  [
    'Desert Disco • Forecast says 110. That’s just the dance floor.',
    'Desert Disco • You’re listening to the only station with a parking permit.',
  ],
  [
    'Library Lo-Fi • This next beat is due at 11:59.',
    'Library Lo-Fi • Shout-out to the guy microwaving salmon in the study room.',
  ],
  [
    'Mill After Dark • Traffic update. It’s all scooters.',
    'Mill After Dark • Lost your friends? Check the taco line.',
  ],
]
export const radio = (station, n) => banter[station][n % 2]

// Free-running engine harmonics plus filtered rolling noise. This bus only
// feeds local speakers. It is kept separate from peer audio and mic sources.
let drive
function powertrain() {
  const output = ac.createGain(),
    wind = ac.createGain(),
    tone = ac.createBiquadFilter()
  const throttle = ac.createGain(),
    rumble = ac.createOscillator(),
    whine = ac.createOscillator()
  const tire = ac.createBufferSource(),
    hiss = ac.createBiquadFilter()
  tire.buffer = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
  const data = tire.buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  tire.loop = true
  output.gain.value = wind.gain.value = throttle.gain.value = 0
  rumble.type = 'triangle'
  whine.type = 'sine'
  tone.type = 'lowpass'
  hiss.type = 'bandpass'
  hiss.Q.value = 0.71
  tire.connect(hiss).connect(wind).connect(output)
  rumble.connect(tone)
  whine.connect(tone)
  tone.connect(throttle).connect(output)
  output.connect(bus('effects'))
  tire.start()
  rumble.start()
  whine.start()
  return { output, wind, throttle, tone, hiss, rumble, whine }
}
export function motor(p) {
  if (!ac) return
  const mode = p?.vehicle || 0
  const target = (param, v, tau = 0.058) => param.setTargetAtTime(v, ac.currentTime, tau)
  if (!enabled || !mode || document.hidden) {
    if (drive?.live) {
      drive.live = false
      target(drive.output.gain, 0, 0.024)
    }
    return
  }
  drive ??= powertrain()
  drive.live = true
  const { output, wind, throttle, tone, hiss, rumble, whine } = drive
  const speed = Math.hypot(p.vx, p.vy),
    rate = Math.min(1, speed / (p.speed || 12))
  const engine = mode === 5 || mode === 8, blower = mode === 6, chopper = mode === 7
  const push = Math.min(1, Math.max(0, (p.climb || 0) / 3))
  const base = blower ? (p.alt > 0 || push ? 176 + push * 92 + rate * 30 : 96) : chopper ? 26 + push * 6 + rate * 5 : engine
    ? 44 + rate * 84 - (rate > 0.54 ? 19 : 0)
    : mode === 4
      ? 72 + rate * 97
      : 118 + rate * 202
  target(rumble.frequency, base)
  target(whine.frequency, base * (engine ? 2.017 : 1.502))
  target(tone.frequency, 140 + rate * 310)
  target(throttle.gain, blower ? 0.03 + push * 0.02 : chopper ? 0.055 : engine ? 0.033 + rate * 0.022 : mode === 4 || mode === 1 ? 0.018 * rate : 0)
  target(hiss.frequency, (mode === 2 ? 910 : 420) + rate * 518)
  target(wind.gain, blower ? 0.05 + push * 0.05 : chopper ? 0.05 + rate * 0.05 : rate * (mode === 2 ? 0.09 : 0.055))
  target(output.gain, 1)
}
