// An original beat, written as code. Every note is placed against the song clock a moment
// before it is due, so a slow frame never moves the groove.
import { context, sound } from '../../../audio.js'
const A = 55, semi = (n) => A * 2 ** (n / 12)
const roots = [0, 0, -4, -5] // A, A, F, E
const bass = [{ 0: 0, 3: 0, 6: 12, 8: 0, 11: 3, 14: -2 }, { 0: 0, 2: 0, 5: 12, 7: 0, 8: 3, 10: 0, 13: 12, 14: 10 }, { 0: 0, 1: 0, 3: 12, 4: 0, 6: 0, 7: 15, 8: 0, 10: 12, 11: 0, 12: 3, 14: 10, 15: 12 }]
const bell = [24, null, null, 27, null, null, 31, null, 29, null, null, 27, null, 24, null, 22]
export const note = [36, 31, 43, 39] // left, down, up, right: low pose, low note

// One steady clock: follows server time without ever jumping mid-round.
export function clock() {
  let song = null, last = 0, woke = false
  return {
    frame(now) {
      const p = performance.now() / 1000
      woke = song !== null && (p - last > 1 || Math.abs(now - song) > 1)
      if (song === null || woke || Math.abs(now - song) > 0.4) song = now
      else {
        const d = p - last, off = now - song
        song += d + Math.max(-0.02, Math.min(0.02, off * 0.5)) * d
      }
      last = p
      return song
    },
    at: (ms) => song + ms / 1000 - last,
    // True on the first frame after a sleeping tab, or any other long hole in time.
    get woke() { return woke },
  }
}
export function band(sfx) {
  let done = -Infinity, id = '', offset = null, heard = 0, moved = 0
  const { tone, hiss } = sfx
  // The beat is music. Calls, stabs and scratches are game sounds.
  const record = sfx.music || sfx
  function step(n, at, level, part) {
    const s = ((n % 16) + 16) % 16, bar = Math.floor(n / 16), root = roots[((bar % 4) + 4) % 4]
    if (part.kick && (s % 4 === 0 || (level > 0 && s === 14 && bar % 2) || (level > 1 && s === 10))) {
      record.tone(168, { to: 43, at, d: 0.2, v: 0.4 })
      record.hiss({ hz: 3000, at, d: 0.012, v: 0.1 })
    }
    if (part.snare && s % 8 === 4) { record.hiss({ hz: 1900, q: 0.7, at, d: 0.13, v: 0.2 }); record.hiss({ hz: 1300, at: at + 0.012, d: 0.16, v: 0.1 }); record.tone(210, { to: 150, at, d: 0.08, v: 0.09, type: 'triangle' }) }
    if (part.hat && (s % 4 === 2 || (level > 0 && s % 2 === 0) || (level > 1 && s % 2 === 1))) record.hiss({ hz: 8800, type: 'highpass', at, d: s % 4 === 2 ? 0.075 : 0.028, v: s % 4 === 2 ? 0.05 : 0.026 })
    const b = part.bass && bass[level][s]
    if (b !== undefined && b !== false) {
      const f = semi(root + b)
      record.tone(f, { to: f * 0.985, at, d: 0.2, v: 0.13, type: 'sawtooth' })
      record.tone(f, { at, d: 0.24, v: 0.2 })
    }
    if (part.lead && bell[s] !== null && (level > 1 || bar % 2)) {
      const f = semi(root + bell[s] + 12)
      record.tone(f, { at, d: 0.17, v: 0.026, type: 'square' })
      record.tone(f * 1.5, { at, d: 0.1, v: 0.014, type: 'square' })
    }
  }
  return {
    // origin: song time of beat zero. beats before "until" are played.
    play({ key, song, origin, spb, level = 0, part, silent = () => false, cues = [], until = Infinity }) {
      if (!sound()) return
      const t = sfx.time()
      if (t !== heard) { heard = t; moved = song }
      // A suspended context would hoard notes and play them all at once later.
      if (!t || song - moved > 0.15) return
      const drift = t - song
      offset = offset === null || Math.abs(drift - offset) > 0.08 ? drift : offset + (drift - offset) * 0.03
      const early = Math.min(0.1, context().outputLatency || 0)
      const when = (beat) => origin + beat * spb + offset - t - early
      const here = Math.ceil(((song - origin) / spb) * 4) - 1
      // Start, or start again, at the present. Notes that were slept through stay unplayed.
      if (key !== id || here - done > 8) { id = key; done = here }
      const head = ((song + 0.18 - origin) / spb) * 4
      while (done + 1 < head) {
        done++
        const beat = done / 4, at = when(beat)
        if (at < -0.03 || beat >= until) continue
        if (!silent(beat)) step(done, Math.max(0, at), level, part(beat))
        for (const c of cues) if (c.t === beat) c.play(Math.max(0, at))
      }
    },
    stop() { id = '' },
    call(b, at) {
      if (b.k === 1) { tone(1180, { to: 760, at, d: 0.3, v: 0.05 }); tone(760, { to: 700, at: at + 0.24, d: 0.22, v: 0.035 }) }
      else if (b.k !== 2) { tone(semi(note[b.p] + 12), { at, d: 0.14, v: 0.05, type: 'triangle' }); tone(semi(note[b.p] + 24), { at, d: 0.05, v: 0.02, type: 'square' }) }
    },
    stab(p, perfect, streak) {
      const f = semi(note[p] ?? 36)
      for (const [m, v] of [[1, 0.075], [1.5, 0.045], [2, 0.05], ...(perfect ? [[3, 0.03], [4, 0.024]] : [])]) tone(f * m, { d: perfect ? 0.3 : 0.18, v, type: m > 2 ? 'triangle' : 'sawtooth' })
      hiss({ hz: perfect ? 5200 : 2600, d: 0.05, v: 0.1 })
      if (streak && streak % 6 === 0) [12, 19, 24].forEach((n, i) => tone(f * 2 ** (n / 12), { at: i * 0.045, d: 0.2, v: 0.045, type: 'triangle' }))
    },
    miss: () => { tone(140, { to: 86, d: 0.2, v: 0.1, type: 'square' }); hiss({ hz: 420, d: 0.09, v: 0.07 }) },
    // A record scratch for the person who could not do nothing
    flinch: () => { hiss({ hz: 700, to: 4200, q: 3, d: 0.11, v: 0.24 }); hiss({ hz: 3800, to: 500, q: 3, at: 0.11, d: 0.17, v: 0.24 }); tone(620, { to: 180, at: 0.05, d: 0.3, v: 0.09, type: 'sawtooth' }) },
    riser(at, d) { hiss({ hz: 300, to: 7000, q: 1.6, at, d, v: 0.13, attack: d * 0.92 }); tone(110, { to: 880, at, d, v: 0.05, type: 'sawtooth', attack: d * 0.9 }) },
    roll(at, spb) { for (let i = 0; i < 12; i++) hiss({ hz: 1500 + i * 130, at: at + i * spb / 6, d: 0.06, v: 0.05 + i * 0.011 }) },
    drop() { sfx.boom(); tone(55, { to: 27.5, d: 2.4, v: 0.42 }); [0, 7, 12, 15].forEach((n) => tone(semi(24 + n), { d: 1.8, v: 0.045, type: 'sawtooth', attack: 0.01 })) },
    leave() { [31, 34, 38, 43, 46].forEach((n, i) => tone(semi(n + 12), { to: semi(n + 13), at: i * 0.13, d: 0.6, v: 0.04, attack: 0.05 })); hiss({ hz: 900, to: 3600, q: 4, d: 1.1, v: 0.07, attack: 0.5 }) },
    no: (i) => tone([330, 262, 330, 247][i % 4], { to: [262, 330, 247, 220][i % 4], d: 0.2, v: 0.06, type: 'triangle', attack: 0.03 }),
    slide: (d) => tone(880, { to: 130, d, v: 0.06, attack: 0.1 }),
  }
}
