// The game's own tune: eight bars written for it, played by oscillators. Quiet and unhurried on the
// title screen, with a drum underneath at parties.
import { context, sound, bus, held } from './audio.js'
import { burst, note } from './sound-kit.js'

export const BPM = 104
const BEAT = 60 / BPM, BAR = 4 * BEAT
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)
// A bar each: bass note, then the chord.
const chords = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65], [38, 53, 57, 62], [40, 56, 59, 64]]
// [beat, note, beats long]
const tune = [
  [[0, 76, 1], [1.5, 72, 0.5], [2, 69, 1.5]],
  [[0, 72, 0.5], [0.5, 74, 0.5], [1, 76, 1], [2.5, 72, 1]],
  [[0, 79, 1.5], [1.5, 76, 0.5], [2, 72, 1.5]],
  [[0, 74, 1], [1, 71, 0.5], [1.5, 74, 0.5], [2, 79, 1.5]],
  [[0, 76, 1], [1.5, 72, 0.5], [2, 69, 1.5]],
  [[0, 72, 0.5], [0.5, 74, 0.5], [1, 76, 1], [2, 81, 1.5]],
  [[0, 77, 1], [1, 74, 1], [2, 69, 1.5]],
  [[0, 71, 1], [1, 68, 1], [2, 64, 2]],
]
export function playBar(ctx, out, index, at, party = false) {
  const [bass, ...chord] = chords[index % chords.length]
  for (const midi of chord) note(ctx, out, { hz: hz(midi), at, length: BAR, level: 0.012, attack: 0.25, type: 'triangle' })
  for (const beat of party ? [0, 0.75, 1.5, 2, 2.75, 3.5] : [0, 2]) note(ctx, out, { hz: hz(bass), at: at + beat * BEAT, length: BEAT * (party ? 0.6 : 1.6), level: 0.05 })
  for (const [beat, midi, long] of tune[index % tune.length])
    note(ctx, out, { hz: hz(midi), at: at + beat * BEAT, length: long * BEAT, level: 0.028, attack: 0.012, type: party ? 'square' : 'sine' })
  if (!party) return
  for (let beat = 0; beat < 4; beat++) {
    note(ctx, out, { hz: 130, to: 45, at: at + beat * BEAT, length: 0.18, level: 0.11, attack: 0.004 })
    burst(ctx, out, { hz: 8000, at: at + (beat + 0.5) * BEAT, length: 0.04, level: 0.025, type: 'highpass', attack: 0.002 })
    if (beat % 2) burst(ctx, out, { hz: 1800, q: 0.7, at: at + beat * BEAT, length: 0.12, level: 0.05, attack: 0.003 })
  }
}

let playing = null, fader, timer, next = 0, bar = 0
function schedule() {
  // The opening film has the speakers to itself.
  if (!playing || !sound() || held() || globalThis.document?.hidden) return
  const ctx = context()
  if (ctx.state !== 'running') return
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05
  while (next < ctx.currentTime + 0.5) {
    playBar(ctx, fader, bar++, next, playing === 'party')
    next += BAR
  }
}
function fade() {
  if (!fader) return
  const old = fader, ctx = context()
  old.gain.setTargetAtTime(0, ctx.currentTime, 0.12)
  setTimeout(() => old.disconnect(), 800)
  fader = null
}
// 'title', 'party' or nothing. Safe to call every frame.
export function soundtrack(kind) {
  kind ||= null
  if (kind === playing) return
  playing = kind
  fade()
  clearInterval(timer)
  if (!kind || !globalThis.AudioContext) return
  // A browser will not start sound before somebody has clicked or typed.
  const begin = () => {
    if (!playing || fader || !sound() || globalThis.navigator?.userActivation?.hasBeenActive === false) return
    const ctx = context()
    fader = ctx.createGain()
    fader.connect(bus('music'))
    next = 0
    bar = 0
  }
  timer = setInterval(() => {
    begin()
    if (fader) schedule()
  }, 120)
}
