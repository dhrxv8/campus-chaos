// Writes docs/CAMPUS-CHECK.md: every named building in the map, by zone, with the state of its check
// against recent photos. Edit `checked` as zones are done, then run: node tools/campus-check.js
import { writeFileSync } from 'node:fs'
import { geo } from '../client/geo/tempe.js'
import { floors } from '../client/geo/floors.js'
import { facilityIds, modelFor, writeFacilities } from './asu-facilities.js'
writeFacilities()
// name part: [state, newest street photo used, what is left or could not be confirmed]
const checked = [
  ['Mill Avenue Parking Structure', 'surveyed', 'DFDG and Jun 2025 aerial', 'South driveway and screened parking bays. Exact opening widths not confirmed'],
  ['University Gateway Building', 'surveyed', 'ASU and DFDG', 'Mill Avenue entrance and canopy. Details on the garage side not confirmed'],
  ['Mill Avenue Student Housing (MASH)', 'surveyed', 'ASU tour, SCB and Jun 2025 aerial', 'Residential wings and east portal. Courtyard depth and door positions are approximate'],
  ['Tooker House Service Block', 'surveyed', 'Jun 2025 aerial', 'Separate north block checked. Roller doors and glazing not confirmed'],
  ['Packard Stadium Shed', 'surveyed', 'Jun 2025 aerial', 'Small shed beside the ballpark. Openings not confirmed'],
  ['ALBER', 'matching', 'ASU Athletics, Jun 2025 aerial', 'Farrington stands, dugouts, press box, solar roof and playing field. Rear walls not confirmed'],
  ['RPF', 'surveyed', 'ASU Athletics, Jun 2025 aerial', 'Robson player facility beside the eight courts. West doorway inferred'],
  ['Outdoor Room', 'surveyed', 'ASU News 2020, Jun 2025 aerial', 'Roof panels and heights checked. Desk, chair and fan positions inferred'],
  ['Skyspace Ramada', 'matching', 'ASU design dimensions', 'Opening, frame and suspended plate checked. Internal lighting not confirmed'],
  ['Durham Hall', 'matching', 'ASU News 2022, architect and aerial', 'Roof heights, exposed screens and stair towers checked. Hidden sides inferred'],
  ['Fulton Center Parking Structure', 'surveyed', 'Jun 2025 aerial and 3DEP', 'Solar rows run north to south. Exact structural connections not confirmed'],
  ['Vista del Sol Community Center', 'surveyed', 'Jun 2025 aerial and 3DEP', 'Wide roof at 12.49 m above datum. Courtyard openings inferred'],
  ['College Avenue Commons', 'surveyed', 'ASU virtual tour and architect', 'Now Paul C. Helmick Center. North glazing and entry checked'],
  ['Tempe District Utility Plant', 'surveyed', 'ASU Facilities, Jun 2025 aerial', 'Separate plant with two glazed floors. Post-survey height and mechanical details inferred'],
  ['Brickyard Artisan Courtyard', 'surveyed', 'ASU virtual tour, 3DEP', 'Curved balcony and Myrtle Avenue ramp. Rear details not confirmed'],
  ['Sun Angel Stadium', 'surveyed', 'Jun 2025 aerial and 3DEP', 'Grandstand and track. Aisles and rail spacing inferred'],
  ['Packard Stadium', 'surveyed', 'Jun 2025 aerial and 3DEP', 'Retained seating and cleared field. Current site changes not confirmed'],
  ['The Chuckbox', 'surveyed', 'Tempe History Museum, 3DEP', 'Timber walls and double slopes. Shop lettering adapted for the game'],
  ...['Flower Child', 'North Italia', 'Blanco'].map((n) => [n, 'surveyed', 'Novus Place and Dig Studio', 'Patio, roof and lawn. Post-survey heights inferred']),
  // Campus core. The earlier building passes and the new courtyards were also
  // compared against the 2020–21 laser survey with tools/check-roofs.js.
  ['Old Main', 'matching', 'ASU News 2025', 'Broad stairs, porch and north entrance compared. Directory moved off the stairs. Rear service details inferred'],
  ['Memorial Union', 'surveyed', 'ASU News 2025', 'Compared the north canopy and glazed entrance. Panel spacing and door count inferred'],
  ['Mountain America Stadium', 'surveyed', 'ASU News 2024', 'South approach compared obliquely. Southwest portal and upper window bands need a closer match'],
  ['Hayden Library', 'matching', 'ASU News 2020, architect', 'Screens, overhang, glazing and west court compared. Underground rooms outside the survey'],
  ['Dixie Gammage Hall', 'matching', 'ASU tour, undated', 'Rear windows unconfirmed'],
  ['West Hall', 'matching', 'ASU tour, undated', 'Rear windows unconfirmed'],
  ['Discovery Hall', 'matching', 'ASU tour, undated', 'Round entrance and terrace checked. Rear openings unconfirmed'],
  ['Student Pavilion', 'matching', 'ASU tour, Jun 2025 aerial', 'Glazed entry, canopy and roof equipment checked. Small rooftop details inferred'],
  ['Social Sciences', 'matching', 'ASU tour, undated', 'Brick, screens and terrace checked. Inner courtyard partly inferred'],
  ['Sch. Human Ev. Soc. Chg', 'matching', 'ASU tour, undated', 'Portico, stairs and court checked. Rear openings unconfirmed'],
  ['Education Lecture Hall', 'matching', 'ASU tour, undated', 'Front steps and arcade checked. Rear openings unconfirmed'],
  ['Stauffer Communication Arts', 'surveyed', 'ASU tour, Commons and 3DEP', 'A and B entrances, east columns, fluted walls, mast and roof checked. Far sides not confirmed'],
  ['Nelson Fine Arts Center', 'surveyed', 'ASU tour, Commons and 3DEP', 'Museum stair, gates, playhouse arcade and theatre roof checked. Rear openings not confirmed'],
  ['Student Services Building', 'matching', 'ASU tour, undated', 'East lobby, terrace and north loggia checked. West service bays inferred'],
  ['Life Sciences C-Wing', 'matching', 'ASU tour, undated', 'North and south approaches checked. Side glazing inferred'],
  ['Life Sciences B-Wing', 'surveyed', '3DEP', 'Brick block and links compared with the survey. Individual windows not confirmed'],
  ['Life Sciences E-Wing', 'surveyed', 'ASU News, published photos and 3DEP', 'Greenhouse and roof equipment adjusted. Individual window counts on both long fronts not confirmed'],
  ['Greek Leadership Village', 'matching', 'Nov 2025', 'Chapter names are fictional on purpose'], 
  ['Biodesign Institute Building C', 'matching', 'undated, blurry', 'Window pattern of the back sides'],
  ['Creativity Commons', 'matching', 'Apr 2025', 'East side seen only from the air'], 
  ['Brickyard', 'matching', 'Nov 2025', 'Two rear buildings still to compare'], ['Institute of Religion', 'matching', 'Apr 2013', 'No newer sharp photo'],
  ['Campus Store', 'matching', 'Apr 2025', 'East side'], 
  ['Sun Devil Fitness', 'matching', 'Apr 2013, aerial Jun 2025', 'West and south fronts'], 
  ...['Acacia', 'Acourtia', 'Arroyo', 'Jojoba', 'Mohave', 'Chuparosa', 'Honors Hall'].map((n) => [n + (n.includes('Hall') ? '' : ' Hall'), 'matching', 'Nov 2025 on Apache, Apr 2013 inside', 'Courtyards seen only from the air']), ['Armstrong', 'matching', 'undated, blurry', 'East side has no sharp photo'],
  ['Physical Education East', 'matching', 'undated, blurry', 'Bulldog Hall: north porch, south and east sides compared, west side behind trees'],
  ['Ross-Blakley', 'matching', 'Apr 2013', 'No newer sharp photo'], ['Schwada', 'surveyed', 'ASU tour, Commons and 3DEP', 'Roof height and brick colour checked. Side openings not confirmed'],
  ['Biodesign', 'matching', 'Oct 2025', ''], ['(ISTB) 4', 'matching', 'Apr 2013', ''], ['Psychology Building', 'matching', 'undated, blurry', 'Stair towers'],
  ['Vista del Sol J', 'matching', 'Jun 2024', 'Courtyard sides'], ['Vista del Sol K', 'matching', 'undated, blurry', 'Courtyard sides'], ['Vista del Sol I', 'matching', 'undated, blurry', 'Which set-back parts are red or olive'],
  ...['D', 'E', 'G'].map((n) => ['Vista del Sol ' + n, 'matching', 'Apr 2013 on McAllister', 'Courtyard sides and end walls']), ...['B', 'C', 'F', 'H'].map((n) => ['Vista del Sol ' + n, 'surveyed', 'ASU Housing and 3DEP', 'Roof levels checked. Window rows follow the adjoining walls. Exact placement and entrance details not confirmed']),
  ['922 Place', 'matching', 'Apr 2022', 'North and east sides'], ['The Carmin', 'needs work', 'undated, blurry', 'No sharp photo of any side'],
  ['Sonora', 'matching', 'Jun 2024, aerial Jun 2025', 'Garden wall on the west side, window positions'],
  ['Cereus Hall', 'matching', 'undated, blurry', 'No sharp photo'], ['Juniper Hall', 'matching', 'undated, blurry', 'No sharp photo'],
  ['McCord Hall', 'matching', 'Mar 2017, aerial Jun 2025', 'Exact place of each window; court side'],
  ['Business Administration C Wing', 'matching', 'undated, blurry', 'Rooftop details'], ['Business Administration', 'matching', 'undated, blurry', 'Hedge island and gate house west of the stairs'],
  ['Wilson Hall', 'matching', 'architect and ASU photos, 2024 or later', 'Brick block under the west wing'],
  ['Fulton Center', 'surveyed', 'Jun 2025 aerial and 3DEP', 'Walls and roof edge checked. Ground-level glazing not confirmed'],
  ['Murdock Lecture', 'surveyed', 'Jun 2025 aerial and 3DEP', 'Decks compared with the survey. Street-level details not confirmed'],
  ['Best Hall A', 'surveyed', 'ASU tour and Jun 2025 aerial', 'Plan and long elevation checked. Door positions not confirmed'],
  ['Mullett Arena', 'matching', 'Oct 2022', 'Only the south side seen in a photo'],
  ['Verde Dickey Dome', 'matching', 'Nov 2025', ''],
  ['Weatherup Center', 'matching', 'undated, builder', 'Only the south side seen in a photo'],
  ['Performing & Media Arts', 'matching', 'Nov 2025', 'Only the west side seen'],
  ["Women's Gymnastics", 'matching', 'Feb 2019 and 3DEP', 'East and north sides, roof ridge and eaves. Rear openings not confirmed'],
  ['Wrestling Training', 'matching', 'Feb 2019 and 3DEP', 'East and north sides, roof ridge and eaves. Rear openings not confirmed'],
  ['Material Services', 'matching', 'Nov 2025', 'Seen from across its car park'],
  ['Grounds Maintenance', 'matching', 'Nov 2025', 'Behind a wall, only the roof and wall tops seen'],
  ['Sun Devil Sports Performance', 'surveyed', 'ASU Athletics, Jun 2025 aerial and 3DEP', 'Roof profile checked. Ground floor behind hedges not confirmed'],
  ['North Locker', 'surveyed', 'Jun 2025 aerial and 3DEP', 'Roof and pale canopy checked. Doors not confirmed'],
  ['Walton Center', 'matching', 'Oct and Nov 2025', 'Railway side not seen from the street'], ['Psychology North', 'matching', 'Mar 2017', 'North stair placed from the air'],
  ['Desert Financial Arena', 'matching', 'Apr 2025 east, Apr 2013 south', 'South steps and planter walls missing'], ['Engineering Center G', 'matching', 'Mar 2017', 'North side'], ['Engineering Research', 'matching', 'Apr 2025', 'East side'],
  ['Engineering Center F-Wing', 'surveyed', 'ASU tour and 3DEP', 'Raised centre above the 6.1 m roof. Eastern wall and roof transitions not confirmed'],
  ...['B', 'D'].map((n) => ['Engineering Center ' + n + '-Wing', 'matching', 'Mar 2017', 'East end not seen from the street']),
  ...['C', 'E'].map((n) => ['Engineering Center ' + n + '-Wing', 'needs work', 'Mar 2017', 'Only the edge of the covered walk seen']), ['Engineering Center A-Wing', 'matching', 'Apr 2025', 'North court'],
  ...['C', 'D', 'E'].map((n) => ['Physical Science ' + n + ' Wing', 'matching', 'Mar 2017', 'White plant boxes placed from the air']),
  ...['University Center B', 'University Center C'].map((n) => [n, 'matching', 'Jul 2018', 'North side hidden by solar roofs']),
  ['San Pablo Hall', 'needs work', 'undated, blurry', 'No sharp photo'],
  ['Packard South', 'matching', 'Mar 2018', 'South side'], ['Tyler Street Parking', 'matching', 'Oct 2025', 'West side'], ['Combined Heat', 'matching', 'Oct 2025', 'East side not seen'],
  ['(ISTB) 2', 'matching', 'Oct 2025', 'West end assumed to mirror the east'], ['(ISTB) 10', 'surveyed', 'Commons 2009 and 3DEP', 'Wrigley Hall. Upper storey and roof height checked. Current window details not confirmed'], ['(ISTB) 1', 'needs work', 'Apr 2025', 'South and south-east sides match; the lane side was not seen'], ['Wexler', 'matching', 'Mar 2017', 'North side'],
  ['Tooker House A', 'matching', 'Feb 2019', 'South front from published photos only'],
  ['Tooker House B', 'matching', 'Feb 2019, and undated', 'North side and east end; south front from published photos only'],
  ['Tooker House C', 'matching', 'undated, blurry', 'East end; south front from published photos only'],
  ['Tooker House Dining', 'matching', 'Apr 2025 and ASU News', 'East side, louvres and glazing compared. Individual panels inferred'],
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
  ['Engineering Annex', 'surveyed', 'Jun 2025 aerial and 3DEP', 'Roof checked. Street-level doors and windows not confirmed'],
  ['District on Apache', 'matching', 'Nov 2025', 'Only the Apache side seen'], ['777 Tower at Novus', 'surveyed', 'Novus and 3DEP', 'North entrance, upper window rows and roof equipment checked. Rear openings not confirmed'],
  ['Piedmont', 'needs work', 'undated, blurry', 'South-west corner compared; other sides follow it'], ['Vero', 'needs work', 'undated, blurry', 'Seen from a distance only'],
  ['Mira Tempe', 'needs work', 'undated, blurry', 'Rural Road side compared; other sides follow it'], ['Nine20', 'needs work', 'undated, blurry', 'Terrace Road side compared; other sides follow it'],
  ['Canvas', 'needs work', 'undated, blurry', 'South-west corner compared'], ['Residence Inn', 'needs work', 'undated, blurry', '5th Street corner compared; garage walls not seen'],
  ['Physical Science H', 'matching', 'undated, blurry', 'University Drive side and east end'], ['Urban Systems', 'surveyed', 'ASU tour and 3DEP', 'Entrance awning, 651 address and brick fins checked. Rear walls not confirmed'],
  ['Moxy Phoenix', 'matching', 'undated, blurry', 'Rural Road side only'],
  ['Marina Heights Building #2', 'matching', 'undated, blurry', 'Street side'],
  ['Marina Heights Building #4', 'matching', 'undated, blurry', 'Street side'],
  ['Marina Heights Building #1', 'needs work', 'undated, blurry', 'Same system as its neighbours, own sides only partly seen'],
  ['Marina Heights Building #3', 'needs work', 'undated, blurry', 'Same system as its neighbours, own sides only partly seen'],
  ['Marina Heights Building #5', 'needs work', 'undated, blurry', 'Same system as its neighbours, own sides only partly seen'],
  ['Omni Tempe Hotel', 'matching', 'undated, blurry', 'All four sides compared; heights from photos, newer than the laser survey'], ['Mirabella at ASU', 'matching', 'undated, blurry', 'University Drive side and west end; south end from published photos'],
  ['Hayden Flour Mill', 'matching', 'published photos', 'Mill Avenue side'], ['Hayden Silos', 'matching', 'published photos', 'Mill Avenue side'],
  ['Canopy', 'matching', 'undated, blurry', 'University Drive side'], ['AC Hotel', 'matching', 'undated, blurry', 'Street sides'],
  ['Bridgeview at Hayden Ferry Lakeside', 'matching', 'Commons Haydenferry.jpg, undated', 'Street tower compared; lake side seen from across the water, 2 Jan 2027'], ['Edgewater at Hayden Ferry Lakeside', 'matching', 'Commons Haydenferry.jpg, undated', 'Lake side seen from across the water only, 2 Jan 2027'],
  ['Verve Tempe', 'matching', 'undated, during construction', 'Terrace Road sides; 15 storeys from published plans, street level was unfinished'], ['Aura Watermark', 'matching', 'undated, blurry', 'North street side; lake side not seen'],
  ['The Watermark Tempe', 'matching', 'undated, blurry', 'South and east sides'], ['Norte Town Lake Apartments', 'matching', 'undated, blurry', 'Scottsdale Road side'], ['Nexa Apartments', 'matching', 'undated, blurry', 'Apache Boulevard side'],
  ['Vertex Apartments', 'needs work', 'undated, at dusk', 'Colours read from one dusk photo'], ['Novus Parking Structure', 'matching', 'undated, blurry', 'University Drive side'],
  ['US Airways', 'matching', 'undated, blurry', 'All but the west side; low annex heights by eye'], ['Orchidhouse', 'surveyed', 'ASU tour, NAIP and 3DEP', 'Main roof and entrance revised. Upper terraces, all sides and window counts still need photos'], ['Skywater at Town Lake', 'matching', 'undated, blurry', '1st Street end'],
  ['Ten01', 'matching', 'undated, blurry', 'West side; lake side not seen'], ['Aloft Tempe', 'matching', 'undated, blurry', 'Seen from the south only'],
  ['Union Tempe South Tower', 'matching', 'undated, blurry', 'Forest Avenue side; other sides from older photos'], ['Union Tempe North Tower', 'matching', 'undated, blurry', 'Seen from Forest Avenue'], ['Emerson Mill Avenue', 'matching', 'undated, blurry', 'Maple Avenue side'],
  ['West 6 Apartments', 'needs work', 'undated, from a distance', 'Glass and white bands read from one far photo'], ['Sonesta Select Tempe Downtown', 'matching', 'undated, blurry', 'Ash Avenue side and roof'], ['Tempe Towne Centre', 'matching', 'undated, blurry', 'University Drive side; may be an older photo'],
  ['Aiden Tempe', 'needs work', 'undated, blurry', 'Newer than the laser survey, height by eye'], ["McDonald's", 'matching', 'undated, may be old', 'Rural Road side'], ["Raising Cane's", 'matching', 'undated, from a distance', 'University Drive side'],
  ['Culinary Dropout', 'surveyed', 'Trademark Visual, DTR and Jun 2025 aerial', 'South entrance, paired canopies and high windows compared. Perimeter detailing approximate'],
  ['Tempe Police Department', 'needs work', 'undated, blurry', '5th Street side only'], ['University Inn', 'matching', 'undated, blurry', 'Mill Avenue side'], ['Jack in the Box', 'matching', 'undated, blurry', 'Mill Avenue side'],
  ['Chick-fil-A', 'needs work', 'undated, from a distance', 'University Drive side'], ['Encore On Farmer', 'matching', 'undated, blurry', 'Farmer Avenue side'], ['Residences on Farmer', 'needs work', 'undated, blurry', 'North end of the front only'],
  ['The Marshall', 'surveyed', 'A.R. Mays, Jul 2026', 'Seven storeys, Apache frontage and west side compared. Height, rear and parking layout unconfirmed'],
  ['Mission Palms', 'matching', 'Jan 2021', 'Only the 5th Street side seen; other sides from the aerial'],
  ['Westin Tempe', 'needs work', 'undated, blurry', 'West end and south side compared; north and east sides not seen'],
  ['Tempe City Hall', 'matching', 'Nov 2025', 'Fenced building work beside it is not in the map'],
]
// Floor counts recorded in OpenStreetMap for buildings that have their own models.
const recorded = { Canvas: 7, 'Rosewood Hall': 6, 'Willow Hall': 4, 'San Pablo Hall': 1, 'West 6 Apartments': 30, 'Residences on Farmer': 4,
  'Bridgeview at Hayden Ferry Lakeside': 7, 'Edgewater at Hayden Ferry Lakeside': 7 }
// The drawn height of every footprint then unchecked or needing work was compared with the raw laser points on
// 1 January 2027. These are the exceptions: bare ground in 2020–21, or the survey reads differently.
const unsurveyed = { Vero: 'Built after the survey, height not confirmed', 'Mira Tempe': 'Built after the survey, height not confirmed',
  'Aiden Tempe': 'Built after the survey, height not confirmed',
  'CVS Pharmacy': 'Survey reads about 2 m higher than drawn' }
// What can be said without a photo: the height and any floor count on record.
function shape(name) {
  let count = recorded[name]
  for (const [id, , , other] of geo.buildings) if (other === name) count ??= floors[id]
  const height = unsurveyed[name] || 'Drawn height agrees with the 2020–21 survey'
  return height + (count ? `; OpenStreetMap records ${count} floor${count > 1 ? 's' : ''}` : '')
}
// Every shape-only outline was then laid over 2023 aerial photography on 2 January 2027 and still matched a roof.
const hidden = { ThaiTini: 'In deep shadow on the 2023 aerial, so the outline is not confirmed' }
const zones = [
  ['1 Rural Road and Greek Village', (x, z) => x > 1100 && z > 1000 && z < 1300], ['2 Barrett, Hassayampa and Adelphi', (x, z) => x > 1015 && z >= 1300],
  ['3 Fitness complex, Armstrong and Orange Street east', (x, z) => x > 870 && z > 1040], ['4 Science and engineering, east of Palm Walk', (x, z) => x > 870 && z > 800],
  ['5 Stadium district and Tooker', (x) => x > 870], ['6 W. P. Carey, Memorial Union and Hayden Library', (x, z) => x > 640 && z > 1040],
  ['7 Old Main, Palm Walk north and engineering west', (x, z) => x > 640 && z > 640], ['8 Gammage, music and arts', (x, z) => x > 440 && z > 1040],
  ['9 Mill Avenue and downtown', () => true],
]
const mean = (r) => r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]), out = zones.map(() => new Map())
for (const [id, rings, , name] of geo.buildings) {
  if (!name) continue
  const [x, z] = mean(rings[0]), i = zones.findIndex(([, f]) => f(x, z)), model = modelFor(id)
  // Prefer a full name or a word boundary. For example, Vista del Sol C should not select the Community Center.
  const matches = checked.filter(([n]) => {
    const at = name.toLowerCase().indexOf(n.toLowerCase())
    return at >= 0 && (!/^Vista del Sol [A-Z]$/.test(n) || !/[a-z]/i.test(name.charAt(at + n.length)))
  })
  let hit = matches.find(([n]) => n === name) || matches[0]
  if (!hit && (facilityIds.has(id) || model)) hit = [name, 'surveyed', model?.refs?.length ? 'See model references' : 'Map and survey',
    (model?.name || name) + ' model. Individual faces not confirmed']
  // Nothing to compare walls with yet: say what the outline and height rest on.
  if (!hit) hit = [name, 'shape only', 'OpenStreetMap, USGS; 2 Jan 2027',
    `${hidden[name] || 'Outline matches a roof on the 2023 aerial'}. ${shape(name)}. Walls not compared: no ground-level photo yet`]
  else if (hit[1] === 'needs work') hit = [name, hit[1], hit[2], `${hit[3]}. ${shape(name)} (checked 1 Jan 2027)`]
  if (!out[i].has(name)) out[i].set(name, `| ${name} | ${hit[1]} | ${hit[2]} | ${hit[3]} |`)
}
const all = out.flatMap((m) => [...m.values()]), n = (s) => all.filter((r) => r.includes(`| ${s} |`)).length
writeFileSync('docs/CAMPUS-CHECK.md', `# Campus check, building by building

See the [campus photo review](../QA_REPORT.md#campus-photo-review) for source links and remaining work.

This checklist covers the named buildings on the map. Matching means the main visible features agree with the references.
Surveyed means a custom model is present and the plan or survey has been reviewed. Individual faces may be unconfirmed.
Shape only means the outline and height come from public map and survey data; the roof has been seen on an aerial
photo, and no photo of the walls has been compared.
The [ASU register](ASU-FACILITIES.md) also covers unnamed footprints and the [model list](BUILDINGS.md) includes sources.
Photos served as visual references only. The survey includes the public-domain USDA aerial
photo of June 2025, USGS NAIP Plus imagery of 2023 and USGS lidar from 2020–21. Of ${all.length} buildings, ${n('matching')} match, ${n('surveyed')} are surveyed, ${n('needs work')} need work and ${n('shape only')} have only their shape checked.

${zones.map(([t], i) => `## ${t}\n\n| Building | State | Reference | Scope and outstanding checks |\n| --- | --- | --- | --- |\n${[...out[i].values()].sort().join('\n')}`).join('\n\n')}
`)
console.log(all.length, 'buildings', n('matching'), n('surveyed'), n('needs work'), n('shape only'))
