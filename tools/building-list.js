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
const reference = (u, i) => /^https?:\/\//.test(u) ? `[ref ${i + 1}](${encodeURI(decodeURI(u)).replaceAll('(', '%28').replaceAll(')', '%29')})` : u
const part = (m) => rows.filter((r) => r.m === m).sort((a, b) => a.n.localeCompare(b.n)).map((r) => `- ${r.n}${r.r.length ? ' (' + r.r.map(reference).join(', ') + ')' : ''}`).join('\n')
writeFileSync('docs/BUILDINGS.md', `# How close each building is

See the [ASU facility register](ASU-FACILITIES.md) for individual map entries, including shared models.
The plans use OpenStreetMap and the June 2025 USDA NAIP aerial. Roof heights use USGS lidar where available.
Buildings completed after the survey use estimates. Photos serve as visual references only.

## Matched
The main sides were compared with photos. Sides that no photo shows are inferred.

${part('matched')}

## Approximate
Right place, outline and general look, but few photos were found, or some sides are guessed.

${part('approximate')}

## Generic
Other homes, shops and offices use mapped outlines with general wall styles. Greek village names and some shop signs are fictional.
`)
console.log(rows.length, 'entries')
