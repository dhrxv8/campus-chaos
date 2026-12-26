import { dist, TEXT } from './config.js'
import { cast } from './story.js'
import { barrier, privateZone } from './world.js'
import { allow, quadPost } from './phone.js'
import { clean } from './safety.js'
import { squeaky, shouting, loud } from './surprises.js'
export { clean }
export function nickname(value) {
  return (
    clean(value, 18)
      .replace(/[^\p{L}\p{N}_ -]/gu, '')
      .trim() || 'Guest'
  )
}
export function visible(a, b) {
  return !a.blocks.has(b.id) && !b.blocks.has(a.id) && !barrier(a, b)
}
// The server picks the line, so everyone in earshot hears the same joke and no
// client can use this to send its own text.
export function voiceLine(g, p) {
  if (p.nextLine > g.time) return
  p.nextLine = g.time + 1.8
  p.lineIndex = ((p.lineIndex ?? -1) + 1) % cast[p.look].lines.length
  for (const q of g.players.values())
    if (q === p || (visible(p, q) && (dist(p, q) <= TEXT || privateZone(p.zone))))
      g.send(q, { t: 'quip', id: p.id, look: p.look, line: p.lineIndex })
}
export function chat(g, p, a) {
  if ((p.nextChat || 0) > g.time) return g.tip(p, 'Take a breath between messages.')
  p.nextChat = g.time + 1
  if (!allow(g, p, 'chat')) return g.tip(p, 'Easy there. Try again in a few seconds.')
  let text = clean(a.text)
  if (!text) return g.tip(p, 'Keep it campus friendly.')
  const shout = shouting(text)
  if (squeaky(g, p)) text = '🎈 ' + text + ' 🎈'
  const global=a.global===true
  if (global) quadPost(g, p, text)
  for (const q of g.players.values())
    if(global ? !p.blocks.has(q.id)&&!q.blocks.has(p.id) : visible(p,q)&&(dist(p,q)<=TEXT||privateZone(p.zone))) {
      g.send(q, { t: 'chat', id: p.id, name: p.name, text, global })
    }
  if (shout && !global) loud(g, p) // caps count as shouting in a library
}
