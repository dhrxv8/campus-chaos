import { context, sound } from './audio.js'
import { takes } from './dialogue-takes.js'

// One channel shared by calls, the story and people around you. A late network
// response must never start talking over a new line or after a mute.
let generation = 0, pending = false, current, npc = false, level = 1
export function speechVolume(v) { level = v }
export const speechLevel = () => level
const synth = globalThis.speechSynthesis
synth?.getVoices()
export function silence() {
  generation++
  pending = npc = false
  if (current) { current.stop(); current.disconnect(); current = null }
  synth?.cancel()
}
export function hushCrowd() { if (npc) silence() }
export function speaking() { return !!(pending || current || synth?.speaking || synth?.pending) }
export const audible = () => sound() && !globalThis.document?.hidden
export const decode = (ctx, encoded) => ctx.decodeAudioData(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)).buffer)

export function pronounce(text) {
  return text.replace(/\*[^*]*\*|[()]/g, ' ').replace(/\bASU\b/g, 'A S U').replace(/\bMU\b/g, 'M U')
    .replace(/\bGPA\b/g, 'G P A').replace(/\bTempe\b/g, 'Tem pee').replace(/\s+/g, ' ').trim()
}
const natural = ['Ava', 'Samantha', 'Zoe', 'Allison', 'Aria', 'Serena', 'Karen', 'Moira']
const lower = ['Nathan', 'Evan', 'Tom', 'Aaron', 'Alex', 'Daniel', 'Guy', 'Ryan']
const friendly = (names) => names.some(name => /Samantha|Sandy|Flo|Shelley|Karen|Moira|Ava/.test(name))
function fallback(text, { voices = [], pitch = 1, rate = 1 } = {}, volume) {
  const all = synth?.getVoices().filter(v => v.localService && /^en[-_]/i.test(v.lang)) || []
  const names = friendly(voices) ? natural : lower
  const standard = all.find(v => /enhanced|premium|natural/i.test(v.name)) || all.find(v => v.default)
  const voice = names.map(n => all.find(v => v.name.includes(n))).find(Boolean) || standard || all[0]
  if (!voice || !globalThis.SpeechSynthesisUtterance || !audible()) return
  const line = new SpeechSynthesisUtterance(pronounce(text))
  Object.assign(line, { voice, lang: voice.lang, pitch: Math.min(1.07, Math.max(.94, pitch)), rate: Math.min(1.07, Math.max(.93, rate)), volume: volume * level })
  synth.speak(line)
}

async function deliver(text, actor, volume, pan) {
  const id = ++generation, start = performance.now(), take = takes.get(text)
  if (take && globalThis.AudioContext) {
    pending = true
    try {
      const ctx = context(), [bank, index] = take
      const buffer = await decode(ctx, (await bank()).default[index])
      if (id !== generation || !audible() || performance.now() - start > 1150 || ctx.state !== 'running') return
      const source = ctx.createBufferSource(), gain = ctx.createGain()
      gain.gain.value = volume * level
      source.buffer = buffer
      source.connect(gain)
      if (ctx.createStereoPanner) {
        const stereo = ctx.createStereoPanner()
        stereo.pan.value = pan
        gain.connect(stereo).connect(ctx.destination)
      } else gain.connect(ctx.destination)
      source.onended = () => { if (current === source) current = null }
      source.start()
      current = source
      return
    } catch {
      if (id !== generation || performance.now() - start > 1150) return
    } finally { if (id === generation) pending = false }
  }
  fallback(text, actor, volume)
}
export function say(text, actor, volume = .84) {
  silence()
  if (audible()) return deliver(text, actor, volume, 0)
}
export function npcVoice(text, actor, volume, pan = 0) {
  if (!audible() || speaking() || volume < .025 || !pronounce(text)) return false
  npc = true
  void deliver(text, actor, volume, pan)
  return true
}
