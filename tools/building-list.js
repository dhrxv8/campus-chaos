// Writes docs/BUILDINGS.md: how closely each campus building follows the real one.
import { writeFileSync } from 'node:fs'
const soft = new Proxy(() => {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : soft), apply: () => soft })
globalThis.document = { createElement: () => ({ getContext: () => soft }) }
const { buildings } = await import('../client/three/places/campus/index.js')
const c = 'https://commons.wikimedia.org/wiki/Category:'
// Buildings drawn by older files, outside the campus registry.
const older = [
  ['Tooker House', 'matched'], ['Palo Verde East and West, POD Market', 'matched'], ['Hassayampa Academic Village', 'matched', c + 'Hassayampa_Academic_Village'], ['Barrett, the Honors College', 'matched', c + 'Barrett_the_Honors_College'],
  ['Manzanita Hall', 'matched', c + 'Manzanita_Hall_(Arizona_State_University)'], ['San Pablo', 'matched'], ['Vista del Sol, its dome and community center', 'matched', c + 'Vista_del_Sol_Community_Center_(A)'], ['Old Main and fountain', 'matched', c + 'Old_Main_(Arizona_State_University)'],
  ['Hayden Library', 'matched', c + 'Charles_Trumbull_Hayden_Library'], ['Gammage', 'matched', c + 'Gammage_Memorial_Auditorium'], ['Football stadium bowl', 'matched', c + 'Sun_Devil_Stadium'], ['Arena', 'matched', c + 'Desert_Financial_Arena'], ['Tempe City Hall', 'matched'], ['University Drive footbridges', 'matched'],
]
const rows = [...older.map(([n, m, r]) => ({ n, m, r: r ? [r] : [] })), ...buildings.map((b) => ({ n: b.name, m: b.match === 'photo' ? 'matched' : b.match, r: b.refs || [] }))]
const part = (m) => rows.filter((r) => r.m === m).sort((a, b) => a.n.localeCompare(b.n)).map((r) => `- ${r.n}${r.r.length ? ' (' + r.r.map((u, i) => `[ref ${i + 1}](${encodeURI(decodeURI(u)).replaceAll('(', '%28').replaceAll(')', '%29')})`).join(', ') + ')' : ''}`).join('\n')
writeFileSync('docs/BUILDINGS.md', `# How close each building is

Outlines come from OpenStreetMap and roof heights from USGS lidar, except a few heights set by hand. Photos were only looked at, never used as textures.

## Matched
The main sides were compared with photos. Sides that no photo shows are inferred.

${part('matched')}

## Approximate
Right place, outline and general look, but few photos were found, or some sides are guessed.

${part('approximate')}

## Generic
Off-campus homes, shops and offices without an entry above have the real outline and height with a general wall style. Greek village names and shop signs are made up on purpose.
`)
console.log(rows.length, 'entries')
