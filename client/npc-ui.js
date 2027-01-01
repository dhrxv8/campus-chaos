// Turns what characters are saying into speech bubbles, and speaks the lines said to you.
import { byId } from './core/npc-cast.js'
import { clear, readingTime, TALK } from './core/npcs.js'
import { dist } from './core/config.js'
import { npcVoice, hushCrowd, audible, speaking, speechLevel } from './dialogue.js'
import { vocal, kindFor } from './dialogue-sounds.js'
import { studentVoiceSlot } from './core/npc-cast.js'
import { levels } from './core/spatial.js'
import { takes } from './dialogue-takes.js'
import { down } from './core/falls.js'
import { bonk, context } from './audio.js'
import { shovable, canShove } from './core/shove.js'
const heard = new Map(), fallen = new Map(), recent = new Map()
let lastTime = Infinity, nextAmbient = 0, nextNoise = 0, partner, listener
// No recording for this line: a noise that fits it, so that the bubble is not silent.
function grunt(state, q, direct) {
  const d = dist(q, state.me)
  if (state.time < nextNoise || d > (direct ? 8 : 4.5) || (q.zone || '') !== (state.me.zone || '')) return
  if (!audible() || speaking() || !globalThis.AudioContext) return
  const ctx = context()
  if (ctx.state !== 'running') return
  nextNoise = state.time + (direct ? 2 : 6)
  const { volume, pan } = levels(state.me, q, state.yaw)
  vocal(ctx, ctx.destination, kindFor(q.line), { pitch: studentVoiceSlot(q) ? 0.66 : 1.08, level: 0.085 * volume * (1 - d / 10) * speechLevel(), pan })
}
const voiceFor = q => {
  const id = q.id.slice(2)
  const lighter = /^(casey|prophet|chloe|quinn|bailey)$/.test(id)
  const relaxed = /^(nate|prophet|gary|unc)$/.test(id)
  return { voices: [lighter ? 'Ava' : 'Nathan'], pitch: relaxed ? .96 : 1, rate: relaxed ? .95 : id === 'larry' ? 1.07 : 1 }
}
export function hearNpcs(state, bubbles, quiet) {
  if (state.time < lastTime || state.me.id !== listener) {
    listener = state.me.id
    recent.clear()
    nextAmbient = 0
    nextNoise = 0
    partner = null
    heard.clear()
    fallen.clear()
  }
  lastTime = state.time
  if (quiet) hushCrowd()
  let best
  for (const q of [state.me, ...state.players, ...state.npcs]) {
    if (q.fellAt == null || fallen.get(q.id) === q.fellAt) continue
    fallen.set(q.id, q.fellAt)
    const d = dist(q, state.me)
    if (state.time - q.fellAt < 0.5 && d < 12 && !document.hidden) bonk(1 - d / 13)
  }
  for (const q of state.npcs) {
    if (!q.line || heard.get(q.id) === q.lineAt) continue
    heard.set(q.id, q.lineAt)
    const left = q.lineAt + readingTime(q.line) - state.time
    if (left <= 0.3) continue
    bubbles.set(q.id, { text: q.line, end: performance.now() / 1000 + left, to: q.lineTo })
    if (quiet || state.time - q.lineAt > .75 || (recent.get(q.line) || 0) > state.time) continue
    const direct = q.lineTo === state.me.id, reply = q.id === partner?.id && state.time < partner.until
    if (!takes.has(q.line) && !byId[q.id.slice(2)]) {
      grunt(state, q, direct)
      continue
    }
    if (!direct && (!q.lineTo || !takes.has(q.line) || (!reply && state.time < nextAmbient) || !state.npcs.some(n => n.id === q.lineTo))) continue
    const d = dist(q, state.me), radius = direct ? 9 : 5.5
    if (d >= radius || (q.zone || '') !== (state.me.zone || '')) continue
    const score = (direct ? 20 : reply ? 10 : 0) - d
    if (!best || best.score < score) best = { q, score, direct, d, radius }
  }
  if (!best) return
  const { q, direct, d, radius } = best
  const { volume, pan } = levels(state.me, q, state.yaw)
  if (!npcVoice(q.line, voiceFor(q), volume * (direct ? .92 : .56) * (1 - (d / radius) ** 2), pan)) return
  recent.set(q.line, state.time + 65)
  if (recent.size > 50) recent.delete(recent.keys().next().value)
  nextAmbient = state.time + 13
  partner = direct ? null : { id: q.lineTo, until: state.time + 6 }
}
export const named = (q) => q.kind === 'character' || q.kind === 'cat'
export function npcHint(state) {
  const p = state.me
  if (p.zone || p.vehicle || p.ride) return ''
  const n = state.npcs.filter((q) => named(q) && dist(q, p) < TALK && !down(q, state.time) && clear(q, p))
    .sort((a, b) => dist(a, p) - dist(b, p))[0]
  if (!n) return ''
  return n.id === 'c-moonwalk' && n.emote === 7 ? '<kbd>2</kbd> Dance with Moonwalk Guy' : '<kbd>Space</kbd> Talk to ' + byId[n.id.slice(2)].name + shoveHint(state).replace(' ' + byId[n.id.slice(2)].name, '')
}
// Added to whatever else the hint says, when somebody is within reach.
export function shoveHint(state) {
  const n = canShove(state.me, state.time) && shovable(state.me, state.npcs, state.time, ahead(state.yaw))
  return n ? ' · <kbd>X</kbd> Shove' + (named(n) ? ' ' + byId[n.id.slice(2)].name : '') : ''
}
// The way the camera looks. It sits behind the player at this yaw.
export const ahead = (yaw) => (yaw || 0) + Math.PI
