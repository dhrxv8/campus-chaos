// Writes docs/CAMPUS-CHECK.md: every named building in the map, by zone, with the state of its check
// against recent photos. Edit `checked` as zones are done, then run: node tools/campus-check.js
import { writeFileSync } from 'node:fs'
import { geo } from '../client/geo/tempe.js'
// name part: [state, newest street photo used, what is left or could not be confirmed]
const checked = [
  ['Greek Leadership Village', 'matching', 'Nov 2025', 'Chapter names are fictional on purpose'], 
  ['Biodesign Institute Building C', 'matching', 'undated, blurry', 'Window pattern of the back sides'],
  ['Creativity Commons', 'matching', 'Apr 2025', 'East side seen only from the air'], 
  ['Brickyard', 'matching', 'Nov 2025', 'Two rear buildings still to compare'], ['Institute of Religion', 'matching', 'Apr 2013', 'No newer sharp photo'],
  ['Campus Store', 'matching', 'Apr 2025', 'East side'], 
  ['Sun Devil Fitness', 'matching', 'Apr 2013, aerial Jun 2025', 'West and south fronts'], 
  ...['Acacia', 'Acourtia', 'Arroyo', 'Jojoba', 'Mohave', 'Chuparosa', 'Honors Hall'].map((n) => [n + (n.includes('Hall') ? '' : ' Hall'), 'matching', 'Nov 2025 on Apache, Apr 2013 inside', 'Courtyards seen only from the air']), ['Armstrong', 'matching', 'undated, blurry', 'East side has no sharp photo'],
  ['Physical Education East', 'needs work', 'undated, blurry', 'No sharp photo of any side'],
  ['Ross-Blakley', 'matching', 'Apr 2013', 'No newer sharp photo'], ['Schwada', 'needs work', 'undated, blurry', 'No sharp photo of any side'],
  ['Biodesign', 'matching', 'Oct 2025', ''], ['(ISTB) 4', 'matching', 'Apr 2013', ''], ['Psychology Building', 'matching', 'undated, blurry', 'Stair towers'],
]
const zones = [
  ['1 Rural Road and Greek Village', (x, z) => x > 1100 && z > 1000 && z < 1300], ['2 Barrett, Hassayampa and Adelphi', (x, z) => x > 1015 && z >= 1300],
  ['3 Fitness complex, Armstrong and Orange Street east', (x, z) => x > 870 && z > 1040], ['4 Science and engineering, east of Palm Walk', (x, z) => x > 870 && z > 800],
  ['5 Stadium district and Tooker', (x) => x > 870], ['6 W. P. Carey, Memorial Union and Hayden Library', (x, z) => x > 640 && z > 1040],
  ['7 Old Main, Palm Walk north and engineering west', (x, z) => x > 640 && z > 640], ['8 Gammage, music and arts', (x, z) => x > 440 && z > 1040],
  ['9 Mill Avenue and downtown', () => true],
]
const mean = (r) => r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]), out = zones.map(() => new Map())
for (const [, rings, , name] of geo.buildings) {
  if (!name) continue
  const [x, z] = mean(rings[0]), i = zones.findIndex(([, f]) => f(x, z)), hit = checked.find(([n]) => name.toLowerCase().includes(n.toLowerCase()))
  if (!out[i].has(name)) out[i].set(name, `| ${name} | ${hit ? hit[1] : 'to check'} | ${hit ? hit[2] : ''} | ${hit ? hit[3] : ''} |`)
}
const all = out.flatMap((m) => [...m.values()]), n = (s) => all.filter((r) => r.includes(`| ${s} |`)).length
writeFileSync('docs/CAMPUS-CHECK.md', `# Campus check, building by building

Each named building in the map against recent photos. Street photos were only looked at. Positions and roofs were
compared with the public-domain aerial photo of June 2025. ${all.length} buildings: ${n('matching')} matching, ${n('needs work')} needing work, ${n('to check')} still to check.

${zones.map(([t], i) => `## ${t}\n\n| Building | State | Newest street photo | Left or not confirmed |\n| --- | --- | --- | --- |\n${[...out[i].values()].sort().join('\n')}`).join('\n\n')}
`)
console.log(all.length, 'buildings', n('matching'), n('needs work'), n('to check'))
