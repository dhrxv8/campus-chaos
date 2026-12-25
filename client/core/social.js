import { dist, TEXT } from './config.js'
import { barrier, privateZone } from './world.js'
import { allow, quadPost } from './phone.js'
import { clean } from './safety.js'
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
export function chat(g, p, a) {
  if ((p.nextChat || 0) > g.time) return g.tip(p, 'Take a breath between messages.')
  p.nextChat = g.time + 1
  if (!allow(g, p, 'chat')) return g.tip(p, 'Easy there. Try again in a few seconds.')
  const text = clean(a.text)
  if (!text) return g.tip(p, 'Keep it campus friendly.')
  const global=a.global===true
  if (global) quadPost(g, p, text)
  for (const q of g.players.values())
    if(global ? !p.blocks.has(q.id)&&!q.blocks.has(p.id) : visible(p,q)&&(dist(p,q)<=TEXT||privateZone(p.zone))) {
      g.send(q, { t: 'chat', id: p.id, name: p.name, text, global })
    }
}
