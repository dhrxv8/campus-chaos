// Turns what characters are saying into speech bubbles, and speaks the lines said to you.
import { byId } from './core/npc-cast.js'
import { readingTime, TALK } from './core/npcs.js'
import { dist } from './core/config.js'
import { npcVoice } from './story-ui.js'
import { down } from './core/falls.js'
import { bonk } from './audio.js'
import { shovable, canShove } from './core/shove.js'
// Stock system voices only, spread out so the regulars are easy to tell apart.
const voices = {
  moonwalk: [['Eddy', 'Daniel'], 1.06, 1.08], pete: [['Reed', 'Fred'], 0.7, 1.12], larry: [['Rocko', 'Eddy'], 1.25, 1.22],
  casey: [['Sandy', 'Samantha'], 1.2, 1.2], huss: [['Rocko', 'Reed'], 0.85, 1.35], nate: [['Reed', 'Eddy'], 0.9, 0.88],
  prophet: [['Shelley', 'Moira'], 1.05, 0.84], ethan: [['Ralph', 'Daniel'], 0.78, 0.98], quinn: [['Flo', 'Karen'], 1.45, 1.02],
  unc: [['Grandpa', 'Daniel'], 0.95, 0.94], chloe: [['Shelley', 'Karen'], 1.3, 1.26], gary: [['Eddy', 'Fred'], 0.86, 0.82],
  bailey: [['Sandy', 'Karen'], 1.35, 1.3],
}
const heard = new Map(), fallen = new Map()
export function hearNpcs(state, bubbles, quiet) {
  if (state.time < 1) {
    heard.clear()
    fallen.clear()
  }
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
    const [names, pitch, rate] = voices[q.id.slice(2)] || []
    const d = dist(q, state.me)
    if (names && !quiet && q.lineTo === state.me.id && d < 9)
      npcVoice(q.line, { voices: names, pitch, rate }, 0.8 * (1 - d / 12))
  }
}
export const named = (q) => q.kind === 'character' || q.kind === 'cat'
export function npcHint(state) {
  const p = state.me
  if (p.zone || p.vehicle) return ''
  const n = state.npcs.find((q) => named(q) && dist(q, p) < TALK && !down(q, state.time))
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
