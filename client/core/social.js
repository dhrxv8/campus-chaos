import { dist, TEXT } from './config.js'
import { cast } from './story.js'
import { barrier, privateZone } from './world.js'
const banned = /f+u+c+k|s+h+i+t|c+u+n+t|b+i+t+c+h|n+i+g+g+(a|er)|f+a+g+g+o+t|a+s+s+h+o+l+e/i
export function clean(value, len = 120) {
  const str =
    typeof value === 'string'
      ? value
          .normalize('NFKC')
          .replace(/[\p{Cc}\p{Cf}]/gu, '')
          .trim()
          .slice(0, len)
      : ''
  return banned.test(
    str
      .toLowerCase()
      .replace(/0/g, 'o')
      .replace(/1/g, 'i')
      .replace(/3/g, 'e')
      .replace(/4/g, 'a')
      .replace(/[^a-z]/g, ''),
  )
    ? ''
    : str
}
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
  const text = clean(a.text)
  if (!text) return g.tip(p, 'Keep it campus friendly.')
  const global=a.global===true
  for (const q of g.players.values())
    if(global ? !p.blocks.has(q.id)&&!q.blocks.has(p.id) : visible(p,q)&&(dist(p,q)<=TEXT||privateZone(p.zone))) {
      g.send(q, { t: 'chat', id: p.id, name: p.name, text, global })
    }
}
