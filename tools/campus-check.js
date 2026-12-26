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
  ['Physical Education East', 'matching', 'undated, blurry', 'Bulldog Hall: north porch, south and east sides compared, west side behind trees'],
  ['Ross-Blakley', 'matching', 'Apr 2013', 'No newer sharp photo'], ['Schwada', 'needs work', 'undated, blurry', 'Brick colour corrected, no sharp photo of any side'],
  ['Biodesign', 'matching', 'Oct 2025', ''], ['(ISTB) 4', 'matching', 'Apr 2013', ''], ['Psychology Building', 'matching', 'undated, blurry', 'Stair towers'],
  ['Vista del Sol J', 'matching', 'Jun 2024', 'Courtyard sides'], ['Vista del Sol K', 'matching', 'undated, blurry', 'Courtyard sides'], ['Vista del Sol I', 'matching', 'undated, blurry', 'Which set-back parts are red or olive'],
  ...['D', 'E', 'G'].map((n) => ['Vista del Sol ' + n, 'matching', 'Apr 2013 on McAllister', 'Courtyard sides and end walls']), ...['B', 'C', 'F', 'H'].map((n) => ['Vista del Sol ' + n, 'needs work', 'Apr 2013 on McAllister', 'Same style as its neighbours, own walls not seen']),
  ['922 Place', 'matching', 'Apr 2022', 'North and east sides'], ['The Carmin', 'needs work', 'undated, blurry', 'No sharp photo of any side'],
  ['Sonora', 'matching', 'Jun 2024, aerial Jun 2025', 'Garden wall on the west side, window positions'],
  ['Cereus Hall', 'matching', 'undated, blurry', 'No sharp photo'], ['Juniper Hall', 'matching', 'undated, blurry', 'No sharp photo'],
  ['McCord Hall', 'matching', 'Mar 2017, aerial Jun 2025', 'Exact place of each window; court side'],
  ['Business Administration C Wing', 'matching', 'undated, blurry', 'Rooftop details'], ['Business Administration', 'matching', 'undated, blurry', 'Hedge island and gate house west of the stairs'],
  ['Wilson Hall', 'matching', 'architect and ASU photos, 2024 or later', 'Brick block under the west wing'],
  ['Fulton Center', 'needs work', 'aerial Jun 2025', 'Walls and roof edge corrected, new picture not checked yet'],
  ['Murdock Lecture', 'needs work', 'aerial Jun 2025', 'Decks corrected, new picture not checked yet'],
  ['Best Hall A', 'to check', 'aerial Jun 2025', 'Position confirmed from the air, walls not compared'],
  ['Mullett Arena', 'matching', 'Oct 2022', 'Only the south side seen in a photo'],
  ['Verde Dickey Dome', 'matching', 'Nov 2025', ''],
  ['Weatherup Center', 'matching', 'undated, builder', 'Only the south side seen in a photo'],
  ['Performing & Media Arts', 'matching', 'Nov 2025', 'Only the west side seen'],
  ["Women's Gymnastics", 'matching', 'Feb 2019', 'East and north sides'],
  ['Wrestling Training', 'matching', 'Feb 2019', 'East and north sides'],
  ['Material Services', 'matching', 'Nov 2025', 'Seen from across its car park'],
  ['Grounds Maintenance', 'matching', 'Nov 2025', 'Behind a wall, only the roof and wall tops seen'],
  ['Sun Devil Sports Performance', 'needs work', 'aerial Jun 2025', 'Walls hidden behind hedges'],
  ['North Locker', 'needs work', 'aerial Jun 2025', 'No street photo shows it'],
  ['Walton Center', 'matching', 'Oct and Nov 2025', 'Railway side not seen from the street'], ['Psychology North', 'matching', 'Mar 2017', 'North stair placed from the air'],
  ['Desert Financial Arena', 'matching', 'Apr 2025 east, Apr 2013 south', 'South steps and planter walls missing'], ['Engineering Center G', 'matching', 'Mar 2017', 'North side'], ['Engineering Research', 'matching', 'Apr 2025', 'East side'],
  ...['B', 'D', 'F'].map((n) => ['Engineering Center ' + n + '-Wing', 'matching', 'Mar 2017', 'East end not seen from the street']),
  ...['C', 'E'].map((n) => ['Engineering Center ' + n + '-Wing', 'needs work', 'Mar 2017', 'Only the edge of the covered walk seen']), ['Engineering Center A-Wing', 'matching', 'Apr 2025', 'North court'],
  ...['C', 'D', 'E'].map((n) => ['Physical Science ' + n + ' Wing', 'matching', 'Mar 2017', 'White plant boxes placed from the air']),
  ...['University Center B', 'University Center C'].map((n) => [n, 'matching', 'Jul 2018', 'North side hidden by solar roofs']),
  ['San Pablo Hall', 'needs work', 'undated, blurry', 'No sharp photo'],
  ['Packard South', 'matching', 'Mar 2018', 'South side'], ['Tyler Street Parking', 'matching', 'Oct 2025', 'West side'], ['Combined Heat', 'matching', 'Oct 2025', 'East side not seen'],
  ['(ISTB) 2', 'matching', 'Oct 2025', 'West end assumed to mirror the east'], ['(ISTB) 10', 'to check', '', ''], ['(ISTB) 1', 'needs work', 'Apr 2025', 'South and south-east sides match; the lane side was not seen'], ['Wexler', 'matching', 'Mar 2017', 'North side'],
  ['Tooker House A', 'matching', 'Feb 2019', 'South front from published photos only'],
  ['Tooker House B', 'matching', 'Feb 2019, and undated', 'North side and east end; south front from published photos only'],
  ['Tooker House C', 'matching', 'undated, blurry', 'East end; south front from published photos only'],
  ['Tooker House Dining', 'matching', 'Apr 2025', 'East side only'],
  ['San Pablo Residence Hall', 'matching', 'Apr 2013', 'North and west sides'],
  ['Noble Science', 'matching', 'Apr 2025', ''], ['Goldwater', 'matching', 'Mar 2017 and Apr 2025', 'West side'],
  ['Physical Science F', 'matching', 'Apr 2025', ''], ['(ISTB) 5', 'matching', 'Apr 2025', 'Real door not found'],
  ['Manzanita Hall', 'matching', 'Oct 2025', 'North side'],
  ['Palo Verde East', 'matching', 'Apr 2013', 'North side'],
  ['Palo Verde West', 'matching', 'Apr 2013', 'North side'],
  ['Agave Hall', 'matching', 'Nov 2025 on Apache, Apr 2013 inside', 'Garden sides'],
  ...['Sage', 'Cottonwood', 'Rosewood', 'Willow'].map((n) => [n + ' Hall', 'needs work', 'Apr 2013', 'Same walls as its neighbours, own window pattern not checked']),
  ['Rural Road Parking Structure', 'matching', 'Oct 2025', ''],
  ['Stadium Parking Structure', 'matching', 'Apr 2013', ''],
  ['University Services', 'matching', 'Feb 2019', 'Only the north side seen'],
  ['University Center A', 'matching', 'Mar 2018', 'Only the west side seen'],
  ['Northern Chiller Plant', 'matching', 'Feb 2019', ''],
  ['Central Plant South', 'matching', 'Nov 2025', 'Only the north side seen'],
  ['Engineering Annex', 'needs work', 'aerial Jun 2025', 'No street photo shows it'],
  ['District on Apache', 'matching', 'Nov 2025', 'Only the Apache side seen'], ['777 Tower at Novus', 'needs work', 'undated, blurry', 'North side compared; other sides follow it'],
  ['Piedmont', 'needs work', 'undated, blurry', 'South-west corner compared; other sides follow it'], ['Vero', 'needs work', 'undated, blurry', 'Seen from a distance only'],
  ['Mira Tempe', 'needs work', 'undated, blurry', 'Rural Road side compared; other sides follow it'], ['Nine20', 'needs work', 'undated, blurry', 'Terrace Road side compared; other sides follow it'],
  ['Canvas', 'needs work', 'undated, blurry', 'South-west corner compared; height not confirmed'], ['Residence Inn', 'needs work', 'undated, blurry', '5th Street corner compared; garage walls not seen'],
  ['Physical Science H', 'matching', 'undated, blurry', 'University Drive side and east end'], ['Urban Systems', 'needs work', 'undated, blurry', 'Only a corner seen, camera spot uncertain'],
  ['Moxy Phoenix', 'matching', 'undated, blurry', 'Rural Road side only'],
  ['Marina Heights Building #2', 'matching', 'undated, blurry', 'Street side'],
  ['Marina Heights Building #4', 'matching', 'undated, blurry', 'Street side'],
  ['Marina Heights Building #1', 'needs work', 'undated, blurry', 'Same system as its neighbours, own sides only partly seen'],
  ['Marina Heights Building #3', 'needs work', 'undated, blurry', 'Same system as its neighbours, own sides only partly seen'],
  ['Marina Heights Building #5', 'needs work', 'undated, blurry', 'Same system as its neighbours, own sides only partly seen'],
  ['Omni Tempe Hotel', 'matching', 'undated, blurry', 'All four sides compared; heights from photos, newer than the laser survey'], ['Mirabella at ASU', 'matching', 'undated, blurry', 'University Drive side and west end; south end from published photos'],
  ['Hayden Flour Mill', 'matching', 'published photos', 'Mill Avenue side'], ['Hayden Silos', 'matching', 'published photos', 'Mill Avenue side'],
  ['Canopy', 'matching', 'undated, blurry', 'University Drive side'], ['AC Hotel', 'matching', 'undated, blurry', 'Street sides'],
  ['Bridgeview at Hayden Ferry Lakeside', 'needs work', 'undated, blurry', 'Street tower compared; lake side not seen'], ['Edgewater at Hayden Ferry Lakeside', 'needs work', 'undated, blurry', 'Same style as its neighbour, own walls not seen'],
  ['Verve Tempe', 'matching', 'undated, during construction', 'Terrace Road sides; 15 storeys from published plans, street level was unfinished'], ['Aura Watermark', 'matching', 'undated, blurry', 'North street side; lake side not seen'],
  ['The Watermark Tempe', 'matching', 'undated, blurry', 'South and east sides'], ['Norte Town Lake Apartments', 'matching', 'undated, blurry', 'Scottsdale Road side'], ['Nexa Apartments', 'matching', 'undated, blurry', 'Apache Boulevard side'],
  ['Vertex Apartments', 'needs work', 'undated, at dusk', 'Colours read from one dusk photo'], ['Novus Parking Structure', 'matching', 'undated, blurry', 'University Drive side'],
  ['US Airways', 'matching', 'undated, blurry', 'All but the west side; low annex heights by eye'], ['Orchidhouse', 'needs work', 'undated, at night', 'South side only'], ['Skywater at Town Lake', 'matching', 'undated, blurry', '1st Street end'],
  ['Ten01', 'matching', 'undated, blurry', 'West side; lake side not seen'], ['Aloft Tempe', 'matching', 'undated, blurry', 'Seen from the south only'],
  ['Union Tempe South Tower', 'matching', 'undated, blurry', 'Forest Avenue side; other sides from older photos'], ['Union Tempe North Tower', 'matching', 'undated, blurry', 'Seen from Forest Avenue'], ['Emerson Mill Avenue', 'matching', 'undated, blurry', 'Maple Avenue side'],
  ['The Marshall', 'needs work', 'undated, under construction', 'Finished front not seen in any photo yet'],
  ['Mission Palms', 'matching', 'Jan 2021', 'Only the 5th Street side seen; other sides from the aerial'],
  ['Westin Tempe', 'needs work', 'undated, blurry', 'West end and south side compared; north and east sides not seen'],
  ['Tempe City Hall', 'matching', 'Nov 2025', 'Fenced building work beside it is not in the map'],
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
