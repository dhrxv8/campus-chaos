// The noises people make that are not words, for lines with no recording: "huh?", a laugh, a gasp.
// Made in code from a buzz through two mouth shapes, so there is no licence to keep track of.
import { note, burst, panned } from './sound-kit.js'

// First and second resonance of a few vowels.
const vowels = { uh: [620, 1200], ah: [800, 1250], oh: [500, 900], mm: [260, 950], ow: [700, 1050] }
function voiced(ctx, out, { vowel, from, to = from, at, length, level, attack = 0.02 }) {
  for (const [i, formant] of vowels[vowel].entries()) {
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = formant
    band.Q.value = i ? 9 : 6
    band.connect(out)
    note(ctx, band, { hz: from, to, at, length, level: level * (i ? 0.7 : 1.6), attack, type: 'sawtooth' })
  }
}
export const KINDS = ['huh', 'laugh', 'gasp', 'oof', 'hm']
export function kindFor(text) {
  if (/\b(oof|ow|ouch|hnngh)\b/i.test(text)) return 'oof'
  if (/\bha\b|\bha!|haha/i.test(text)) return 'laugh'
  if (/[A-Z]{4,}.*!|^(oh|wow|whoa|ah)\b/i.test(text) && /!/.test(text)) return 'gasp'
  if (/\?/.test(text)) return 'huh'
  return 'hm'
}
// pitch: about 1 for a higher voice, 0.6 for a lower one.
export function vocal(ctx, out, kind, { pitch = 1, level = 0.08, pan = 0, at = ctx.currentTime } = {}) {
  const to = panned(ctx, out, pan), hz = 190 * pitch * (0.94 + Math.random() * 0.12)
  if (kind === 'huh') voiced(ctx, to, { vowel: 'uh', from: hz * 0.9, to: hz * 1.45, at, length: 0.28, level })
  else if (kind === 'laugh') {
    for (let i = 0; i < 3; i++) {
      burst(ctx, to, { hz: 1400, q: 0.8, at: at + i * 0.15, length: 0.05, level: level * 0.5 })
      voiced(ctx, to, { vowel: 'ah', from: hz * (1.35 - i * 0.1), to: hz * (1.15 - i * 0.1), at: at + i * 0.15 + 0.03, length: 0.1, level })
    }
  } else if (kind === 'gasp') {
    burst(ctx, to, { hz: 700, to: 2600, q: 1.4, at, length: 0.26, level: level * 1.3, attack: 0.16 })
    voiced(ctx, to, { vowel: 'oh', from: hz * 1.5, to: hz * 1.7, at: at + 0.18, length: 0.14, level: level * 0.7 })
  } else if (kind === 'oof') voiced(ctx, to, { vowel: 'ow', from: hz * 1.15, to: hz * 0.7, at, length: 0.22, level: level * 1.2, attack: 0.008 })
  else {
    voiced(ctx, to, { vowel: 'mm', from: hz * 0.95, at, length: 0.16, level: level * 0.9 })
    voiced(ctx, to, { vowel: 'mm', from: hz * 1.1, to: hz * 1.02, at: at + 0.19, length: 0.22, level: level * 0.9 })
  }
}
