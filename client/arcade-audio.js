// Mini game sounds, all synthesized. Every voice honours the sound button.
import { context, sound, bus as channel } from './audio.js'
// One compressor for each volume slider that mini games play under: 'effects' and 'music'.
const buses = {}
let noise
function out(on) {
  const ac = context()
  if (!noise) {
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  if (!buses[on]) {
    buses[on] = ac.createDynamicsCompressor()
    buses[on].connect(channel(on))
  }
  return { ac, bus: buses[on] }
}
const ready = () => sound() && !!globalThis.AudioContext
// "at" is seconds from now. Frequency glides from hz to "to".
export function tone(hz, { to = hz, at = 0, d = 0.15, v = 0.08, type = 'sine', attack = 0.004, on = 'effects' } = {}) {
  if (!ready()) return
  const { ac, bus } = out(on), t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain()
  o.type = type
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + d)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(v, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g).connect(bus)
  o.start(t)
  o.stop(t + d + 0.02)
}
export function hiss({ hz = 1200, to = hz, q = 0.8, at = 0, d = 0.2, v = 0.1, type = 'bandpass', attack = 0.004, on = 'effects' } = {}) {
  if (!ready()) return
  const { ac, bus } = out(on), t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain()
  s.buffer = noise
  s.loop = true
  f.type = type
  f.Q.value = q
  f.frequency.setValueAtTime(hz, t)
  f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(v, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  s.connect(f).connect(g).connect(bus)
  s.start(t, Math.random())
  s.stop(t + d + 0.02)
}
const many = (n, f) => { for (let i = 0; i < n; i++) f(i, Math.random()) }
export const sfx = {
  tone, hiss,
  // The same two for songs, which the Music slider turns down.
  music: { tone: (hz, o) => tone(hz, { ...o, on: 'music' }), hiss: (o) => hiss({ ...o, on: 'music' }) },
  // Seconds on the audio clock, for scheduling music against.
  time: () => (ready() ? out('effects').ac.currentTime : 0),
  putt: (p = 0.5) => { hiss({ hz: 2400, d: 0.035, v: 0.1 + p * 0.2 }); tone(720 + p * 300, { to: 300, d: 0.07, v: 0.09 + p * 0.1, type: 'triangle' }) },
  bounce: (p = 0.5) => { tone(1150, { to: 760, d: 0.05, v: 0.03 + p * 0.08, type: 'triangle' }); hiss({ hz: 3200, d: 0.02, v: 0.05 * p }) },
  thud: (p = 1) => { tone(130, { to: 42, d: 0.28, v: 0.3 * p }); hiss({ hz: 320, d: 0.14, v: 0.16 * p, type: 'lowpass' }) },
  splash: () => { hiss({ hz: 900, to: 2600, d: 0.4, v: 0.16 }); many(6, (i, r) => tone(420 + r * 600, { to: 900 + r * 700, at: 0.05 + i * 0.035, d: 0.07, v: 0.04 })) },
  sink: () => { many(4, (i) => tone(300 - i * 34, { at: i * 0.055, d: 0.06, v: 0.09, type: 'triangle' })); [523, 659, 784, 1047].forEach((f, i) => tone(f, { at: 0.2 + i * 0.07, d: 0.3, v: 0.07, type: 'triangle' })) },
  whoosh: (p = 1) => hiss({ hz: 420, to: 1900, d: 0.32, v: 0.1 * p, attack: 0.09 }),
  tick: () => tone(1450, { d: 0.03, v: 0.04, type: 'square' }),
  go: () => { tone(880, { d: 0.4, v: 0.09, type: 'square' }) },
  buzzer: () => { tone(156, { to: 118, d: 0.55, v: 0.13, type: 'sawtooth' }); tone(149, { to: 111, d: 0.55, v: 0.1, type: 'square' }) },
  boom: () => { tone(92, { to: 24, d: 1.2, v: 0.5 }); hiss({ hz: 700, to: 60, d: 0.9, v: 0.24, type: 'lowpass' }) },
  sad: () => [392, 370, 349, 311].forEach((f, i) => tone(f, { to: f * (i === 3 ? 0.86 : 0.985), at: i * 0.27, d: i === 3 ? 0.95 : 0.25, v: 0.11, type: 'sawtooth', attack: 0.03 })),
  win: () => [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { at: i * 0.085, d: 0.32, v: 0.075, type: 'triangle' })),
  // A crowd is many short vowel-shaped noise bursts.
  cheer: (p = 1) => { many(26, (i, r) => hiss({ hz: 700 + r * 1300, q: 5, at: r * 0.45, d: 0.6 + Math.random() * 0.9, v: 0.05 * p, attack: 0.14 })); many(24, (i, r) => hiss({ hz: 1500 + r * 900, at: 0.1 + Math.random() * 1.3, d: 0.035, v: 0.05 * p })) },
  gasp: () => hiss({ hz: 500, to: 1500, q: 2, d: 0.5, v: 0.13, attack: 0.3 }),
  ooh: () => many(9, (i, r) => tone(190 + r * 170, { to: (190 + r * 170) * 1.35, at: r * 0.08, d: 0.85, v: 0.022, type: 'sawtooth', attack: 0.2 })),
}
