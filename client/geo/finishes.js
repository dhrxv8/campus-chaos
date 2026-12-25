// Wall systems and colours for recognisable Tempe buildings, written by hand from general
// knowledge and openly licensed photos. Approximate: colours are set by hand, and no Google imagery is used.
// [name pattern, facade style, wall colour, roof colour]
const red = 0x9c5039, white = 0xe9e4d9
const rules = [
  [/parking|garage/i, 'garage', 0xcbbda9],
  [/coor hall/i, 'curtain', 0x6f9fd0],
  [/biodesign institute building c/i, 'fins', 0xa8714c],
  [/biodesign/i, 'ribbon', 0xa4553d],
  [/walton center/i, 'fins', 0xd2b79a],
  [/\(istb\) 4/i, 'curtain', 0xb5835f],
  [/istb|interdisciplinary science/i, 'ribbon', 0xb27a5c],
  [/noble science/i, 'slots', 0xbfa283],
  [/music building/i, 'fins', 0xc98a68, 0xd9b8a0],
  [/nelson fine arts/i, 'blank', 0xb59a9b, 0xa98f90],
  [/college of design north/i, 'slots', 0xb99a80],
  [/college of design south|stauffer|art (building|warehouse)|neeb/i, 'slots', 0xb98266],
  [/mccord/i, 'ribbon', 0xb0644a],
  [/business administration/i, 'slots', 0xb08765],
  [/college avenue commons/i, 'ribbon', 0x9b5742],
  [/fulton center/i, 'ribbon', 0xb77e5e],
  [/student pavilion/i, 'curtain', 0xb7795a],
  [/student services/i, 'punched', 0xa8583f],
  [/memorial union/i, 'ribbon', 0xc09a70],
  [/manzanita/i, 'lattice', 0xa65b43],
  [/tooker/i, 'fins', 0xc4b39c],
  [/goldwater/i, 'slots', 0xc8b195],
  [/schwada|social sciences|payne|farmer education|education lecture/i, 'slots', 0xb48a69],
  [/moeur/i, 'punched', 0xc9ab86],
  [/matthews|dixie gammage|west hall|wilson|discovery|lyceum|university club|center for family|murdock|a ?j matthews|danforth/i, 'punched', red],
  [/physical science|life sciences|bateman|psychology|wexler|engineering|durham|urban systems|armstrong|ross-blakley|creativity|physical education|interdisciplinary [ab]/i, 'punched', 0xb27454],
  [/sun devil fitness|weatherup|locker|sports performance|gymnastics|wrestling/i, 'ribbon', 0xa9674c],
  [/mullett/i, 'ribbon', 0x8c4a3b],
  [/verde dickey/i, 'blank', white, 0xf2f0ea],
  [/health services|mirabella/i, 'balcony', 0xc9a78a],
  [/gateway building/i, 'curtain', 0xb08468],
  [/hall$|san pablo|palo verde|sonora|mcclintock|greek leadership|barrett|honors/i, 'punched', 0xbf8f6c],
  [/vista del sol|villas @/i, 'balcony', 0xc79b74],
  [/central plant|heat & power|chiller|material services|university services|materials and/i, 'blank', 0xb49a82],
  [/marina heights/i, 'curtain', 0x86a2ac],
  [/hayden ferry|777 tower|us airways|the watermark|skywater|union tempe/i, 'curtain', 0xc7bba6],
  [/west 6|centerpoint|sonesta/i, 'balcony', 0xd9d2c4],
  [/omni/i, 'fins', 0xd8c9b4],
  [/westin|canopy|moxy|aloft|ac hotel|residence inn|holiday inn|aiden|graduate/i, 'punched', 0xd5c8b3],
  [/mission palms/i, 'balcony', 0xd0a882],
  [/flour mill|hayden silos/i, 'blank', 0xdfdad0],
  [/brickyard/i, 'punched', 0xa35a41],
  [/orchidhouse/i, 'balcony', 0xb8735a],
  [/hayden square|university towers|university house|gardens/i, 'balcony', 0xc4876a],
  [/transportation center/i, 'curtain', 0xb5a48e],
  [/church|catholic|methodist|congregational|institute of religion|islamic/i, 'slots', 0xc99f7c],
  [/apartments|condominiums|lofts?|residences|nexa|nine20|ten01|canvas|district on|piedmont|emerson|aura|carmin|922|vertex|vero|mira|verve|marshall|oliv|ōliv|north shore|edgewater|bridgeview|atmosphere/i, 'balcony', 0xd3c5b0],
]
const stucco = [0xd9c6a7, 0xcfae8c, 0xe3d8c6, 0xb98a6b, 0xc8b8a0, 0xd8bfa6]
const shops = [0xa6553d, 0xc28b67, 0xdac6a8, 0x9b5a44, 0xcbb497, 0xb5735a]
export const roofs = { low: 0xd9d3c8, house: [0xa98a74, 0x8d7a6c, 0xb5a08a, 0x977060] }
// Shops line Mill Avenue between University Drive and Rio Salado Parkway.
export const onMill = (x, y) => Math.abs(x - 452) < 24 && y > 440 && y < 946
// extra: rules contributed by client/three/places. A rule matches a name pattern or a set of ids.
export function finish(id, name, area, height, x, y, mill, extra = []) {
  const hit = ([r]) => (r instanceof Set ? r.has(id) : name && r.test(name))
  const rule = extra.find(hit) || rules.find(hit)
  if (rule) return { style: rule[1], wall: rule[2], roof: rule[3] || roofs.low, shop: !!rule[4] }
  if (area < 330 && height < 7) return { style: 'house', wall: stucco[id % 6], roof: roofs.house[id % 4], shop: false }
  if (mill) return { style: 'punched', wall: shops[id % 6], roof: roofs.low, shop: true }
  if (height > 22) return { style: 'balcony', wall: stucco[id % 6], roof: roofs.low, shop: false }
  if (height < 4.5 && area > 260) return { style: 'slots', wall: stucco[id % 6], roof: roofs.low, shop: false }
  return { style: id % 3 ? 'punched' : 'balcony', wall: stucco[id % 6], roof: roofs.low, shop: false }
}
