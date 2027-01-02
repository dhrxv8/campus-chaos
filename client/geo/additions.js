import {facilityRows, adjustOutlines, openRoofs} from './facility-plans.js'
import {softball, courts} from './east-courts.js'
import {infill} from './infill.js'
// Real buildings that OpenStreetMap does not have. Outlines and heights were measured from
// public-domain USDA NAIP 2025 photography and USGS lidar. They are appended after the OSM rows,
// so existing building indexes (massing.js) do not move. Client and server both load this file.
import {geo} from './tempe.js'
import {museumSolids} from './nelson.js'
export const additions = [
  [900000001,[[[660.3,1360.6],[696.9,1360.6],[696.9,1369.3],[660.3,1369.3]]],5.9,"Best Hall A","",false],
  [900000002,[[[660.3,1394.3],[696.9,1394.3],[696.9,1402.8],[660.3,1402.8]]],5.9,"Best Hall B","",false],
  [900000003,[[[667,1374.6],[692.8,1374.6],[692.8,1388.8],[667,1388.8]]],9.8,"Best Hall C","",false],
  [900000004,[[[692.8,1372.4],[698.3,1372.4],[698.3,1390.5],[692.8,1390.5]]],6.3,"Best Hall C","",false],
  [900000005,[[[701.8,1356.9],[721.9,1356.9],[721.9,1371.4],[701.8,1371.4]],[[706,1361],[718,1361],[718,1367.4],[706,1367.4]]],4.1,"Irish Hall B","",false],
  [900000006,[[[701.8,1390.6],[721.9,1390.6],[721.9,1405.2],[701.8,1405.2]],[[705.2,1394],[718,1394],[718,1402],[705.2,1402]]],4.1,"Irish Hall C","",false],
  [900000007,[[[726.2,1364.6],[733.8,1364.6],[733.8,1397.3],[726.2,1397.3]]],4.1,"Irish Hall A","",false],
  [900000008,[[[660.8,1405],[667.6,1405],[667.6,1409.2],[696.9,1409.2],[696.9,1416.8],[671.3,1416.8],[671.3,1424.8],[660.8,1424.8]]],6.4,"Hayden Hall West","",false],
  [900000009,[[[733.3,1399.3],[739.6,1399.3],[739.6,1424.8],[729.5,1424.8],[729.5,1416.8],[703.9,1416.8],[703.9,1409.2],[733.3,1409.2]]],6.4,"Hayden Hall East","",false],
  [900000010,[[[678,1425.4],[723.3,1425.4],[723.3,1431.8],[678,1431.8]]],5.7,"Hayden Hall","",false],
  [900000011,[[[665.2,1425.4],[678,1425.4],[678,1431.8],[665.2,1431.8]]],4.1,"Hayden Hall","",false],
  [900000012,[[[723.3,1425.4],[735.7,1425.4],[735.7,1431.8],[723.3,1431.8]]],4.1,"Hayden Hall","",false],
  [900000013,[[[680.3,1416.8],[685.5,1416.8],[685.5,1420.6],[680.3,1420.6]]],3.9,"Hayden Hall West","",false],
  [900000014,[[[715.8,1416.8],[721.8,1416.8],[721.8,1420.6],[715.8,1420.6]]],3.9,"Hayden Hall East","",false],
  [900000015,[[[696.5,1420.9],[706.5,1420.9],[706.5,1425.4],[696.5,1425.4]]],2,"Hayden Hall","",false],
  // West side of the pool court in the apartments at Apache and Terrace.
  [900000016,[[[1458.8,1395],[1465.2,1395],[1465.2,1421],[1458.8,1421]]],7.5,"","",false],
  [900000017,[[[893.2,837.5],[919.4,837.5],[919.4,841.2],[893.2,841.2]]],3.1,"Tooker House Service Block","",false],
  // Mirrored bay on the west side of ISTB 5, and the closed corner of the F wing entrance.
  [900000018,[[[967.63,1029.4],[966.9,1031.5],[966.4,1032.5],[966.2,1034],[966.5,1035.7],[967.6,1037.5]]],3.3,"","",false],
  [900000019,[[[959,1027.6],[960.4,1031.2],[964.6,1027.6]]],3.4,"","",false],
  // Lecture halls at the south-east corner of Coor Hall and the wall that joins them.
  [900000030,[[[628.9,1126.4],[638.3,1126.4],[638.3,1134.5],[637.6,1134.5],[637.6,1132.5],[628.9,1132.5]]],3.6,"Coor Hall","",false],
  ...facilityRows,
  ...infill
]
// Outlines that the June 2025 aerial corrects: the curved tower beside the lake is a smooth lens.
const lens = [[519.5,304.1],[517.5,302.7],[519.1,297.5],[522.8,290.9],[527.5,286.2],[535,281.1],[542.5,277.3],[550,275],[557.5,274.5],[565,275],[566.4,277.8],[565,283.4],[561.3,289.1],[556.6,294.2],[550.9,298.4],[544.4,301.7],[536.9,304.5],[528.4,305.8]]
geo.buildings.find((b) => b[0] === 504282771)[1] = [lens]
geo.buildings.push(...additions)
// Collision keeps the same small margin as the mapped buildings.
const pad = 0.27
adjustOutlines(geo)
for (const [id, rings] of additions) {
  if (openRoofs.has(id)) continue
  const ring = rings[0], n = ring.length
  const turn = Math.sign(ring.reduce((s, [x, y], i) => s + x * ring[(i + 1) % n][1] - y * ring[(i + 1) % n][0], 0))
  const grown = ring.map(([x, y], i) => {
    const [a, b] = ring[(i + n - 1) % n], [c, d] = ring[(i + 1) % n]
    const u = Math.hypot(x - a, y - b) || 1, v = Math.hypot(c - x, d - y) || 1
    const nx = turn * ((y - b) / u + (d - y) / v), ny = -turn * ((x - a) / u + (c - x) / v), l = Math.max(0.6, Math.hypot(nx, ny))
    return [x + (nx / l) * pad * 1.3, y + (ny / l) * pad * 1.3]
  })
  geo.solids.push([grown, ...rings.slice(1)])
}
// Buildings that stood in the 2020 laser survey and are bare ground in the June 2025 aerial. Each row keeps
// its place in the list, so later indexes do not move, but it has no size, no name and no wall to walk into.
export const cleared = [1275935458, 544915196, 944936777, 958942922, 1230202206, 765916577, 1077132294, 938428713, 938173592, 938427692, 938427695]
for (const id of cleared) {
  const row = geo.buildings.find((b) => b[0] === id); if (!row) continue
  const [x, z] = row[1][0][0], n = row[1][0].length
  const at = geo.solids.findIndex(([r]) => r.length <= n * 2 + 2 && r.some(([a, b]) => Math.hypot(a - x, b - z) < 0.4))
  if (at >= 0) geo.solids.splice(at, 1)
  row[1] = [[[x, z], [x + 0.01, z], [x, z + 0.01]]]; row[3] = ''
}
// The mapped outline of Fulton Center is the edge of its floating roof. People can walk under it, up to the walls.
export const fultonWalls = [[796,912],[796,936.4],[762.4,936.4],[762.4,926.6],[754.2,926.6],[754.2,912]]
// The south-east corner of the Memorial Union is a top floor on tall columns over an open forecourt. People can walk
// under it, up to the walls, round the columns and the glass drum of the stair. Measured from street photos and the laser.
export const unionCourt = { walls: [[781.6, 1268.15], [797, 1268.15], [800.5, 1264.7], [800.5, 1247.45], [808.15, 1247.45], [808.15, 1242.05], [802.25, 1242.05]], drum: [801, 1260.4],
  columns: [[806.2, 1273.4], [798.9, 1273.4], [791.7, 1273.4], [784.4, 1273.4], [806.2, 1266.2], [806.2, 1258.9], [806.2, 1251.6], [801.7, 1269]] }
const unionWalls = () => {
  const [ring] = geo.solids.find(([r]) => r.some(([a, b]) => Math.hypot(a - 781.6, b - 1274.41) < 0.3)) || [], keep = ring?.filter(([x, z]) => !(x > 781.7 && z > 1246 && z < 1275)), at = keep?.findIndex(([x, z]) => Math.hypot(x - 781.6, z - 1274.41) < 0.3)
  if (!ring) throw Error('Memorial Union outline not found')
  return [...keep.slice(0, at), ...unionCourt.walls, ...keep.slice(at + 1)]
}
// Education Lecture Hall: only the hall itself is closed, its north porch and the low arcade stand on piers.
export const lecturePorch = { hall: [[570.5, 1218.5], [585.45, 1218.5], [585.45, 1234.05], [570.7, 1234.05]], piers: [...[574.8, 577.05, 579.4, 581.7].map((x) => [x, 1214.75]), ...Array.from({ length: 10 }, (_, i) => 581.5 + i * 1.268).flatMap((x) => [[x, 1215.1], [x, 1218]])] }
for (const [x, z, ring] of [[1415.67, 712.61, softball.stands], [752.3, 938.6, fultonWalls], [519.45, 300.7, lens], [781.6, 1274.41, unionWalls()], [582.1, 1214.5, lecturePorch.hall]]) {
  const at = geo.solids.findIndex(([r]) => r.some(([a, b]) => Math.hypot(a - x, b - z) < 0.3))
  if (at < 0) throw Error('Mapped wall not found near ' + x)
  geo.solids[at] = [ring]
}
const round = (x, z, r) => Array.from({ length: 8 }, (_, i) => [x + r * Math.cos((i + 0.5) * Math.PI / 4), z + r * Math.sin((i + 0.5) * Math.PI / 4)])
// Keep both foul-line gaps open, but stop at the padded outfield wall and the tennis nets.
for (let i = 1; i < softball.fence.length; i++) {
  const [x,z] = softball.fence[i-1], [u,v] = softball.fence[i], l = Math.hypot(u-x,v-z)
  const a = (v-z)*.19/l, b = (x-u)*.19/l
  geo.solids.push([[[x+a,z+b],[u+a,v+b],[u-a,v-b],[x-a,z-b]]])
}
for (const [x,z] of courts) geo.solids.push([[[x-4,z-.16],[x+4,z-.16],[x+4,z+.16],[x-4,z+.16]]])
for (const [x, z] of softball.posts) geo.solids.push([round(x, z, 0.32)])
for (const [x, z] of unionCourt.columns) geo.solids.push([round(x, z, 0.36)])
for (const [x, z] of lecturePorch.piers) geo.solids.push([round(x, z, 0.17)])
geo.solids.push([round(...unionCourt.drum, 1.4)])
// Round bronze basins on the plaza south-east of the union: aerial of June 2025, sizes from street photos.
export const plazaBasins = [[797.6, 1281], [813.6, 1282.5], [810, 1297.2]]
for (const [x, z] of plazaBasins) geo.solids.push([round(x, z, 1.88)])
// Hayden Library. The mapped outline is the edge of its roof. The stone screens hang 3.5 m inside it on tall piers, seven
// bays by fourteen, and the glass of the ground floor stands another 2.2 m back, so people can walk round under the
// screens. Bays and eaves were solved from street photographs, the rest is from the laser survey.
export const library = { x0: 751.13, x1: 785.9, z0: 1118.07, z1: 1180.2, eave: 2.1875, walk: 1.375, bays: [7, 14] }
{
  const { x0, x1, z0, z1, eave, walk, bays: [short, long] } = library, at = geo.solids.findIndex(([r]) => r.some(([a, b]) => Math.hypot(a - 751.1, b - 1180.17) < 0.3)), i = eave + walk
  if (at < 0) throw Error('Hayden Library outline not found')
  const box = (a, b, c, d) => [[[a, b], [c, b], [c, d], [a, d]]]
  geo.solids[at] = box(x0 + i, z0 + i, x1 - i, z1 - i)
  // Piers, 0.7 m wide and 0.8 m deep, their backs just inside the line of the screens.
  for (let k = 0; k < short; k++) { const x = x0 + eave + ((k + 0.5) * (x1 - x0 - 2 * eave)) / short; for (const z of [z0 + eave - 0.28, z1 - eave - 0.22]) geo.solids.push(box(x - 0.21, z, x + 0.21, z + 0.5)) }
  for (let k = 0; k < long; k++) { const z = z0 + eave + ((k + 0.5) * (z1 - z0 - 2 * eave)) / long; for (const x of [x0 + eave - 0.28, x1 - eave - 0.22]) geo.solids.push(box(x, z - 0.21, x + 0.5, z + 0.21)) }
  // The walled service yard on the east side reaches under the screens.
  geo.solids.push(box(782.3, 1139.6, 789.5, 1168.2))
}
// Orange Mall between the library and the union: two solar roofs on broad clad piers, a round seat island, a gravel bed and
// cafe tables. Roofs, island and openings are from the laser survey and the June 2025 aerial, the piers were solved from street
// photographs of April 2025. Piers are [x, z, runs east-west], openings [row from the north, panel from the west].
export const mall = {
  piers: [[732.6, 1188.1], [756.6, 1189.8], [769.9, 1189.2, 1], [782, 1188.1], [794.8, 1187.9], [745.8, 1199], [757.2, 1199.3, 1], [769.8, 1198.6], [733.7, 1207.9, 1], [745.4, 1207.9, 1], [733.7, 1217.1, 1], [745.4, 1217.1]],
  posts: [[784.6, 1198.6], [796, 1198.6]], island: [738.5, 1198.1, 5.85], blocks: [[736.4, 1192, 740.6, 1193.5], [736.4, 1202.8, 740.6, 1204.5], [732, 1196, 733.8, 1200.2], [743, 1196, 744.9, 1200.1]], seat: [764.5, 1191.6, 2.45],
  bed: [787, 1192.9, 798.1, 1199.2], lamps: [[793.8, 1193.3], [784.8, 1186.7], [751.6, 1188.9]], totem: [763.3, 1201.4], notice: [790.7, 1193.4], hydrant: [787.5, 1193.5], bins: [765, 1202.3], porch: [[801.7, 1188.8], [807.4, 1188.8], [807.4, 1197.2], [801.7, 1197.2]],
  tables: [[772.2, 1194.6], [775.9, 1194.5], [779.7, 1194.8], [783.4, 1194.4], [774, 1196.5], [777.8, 1196.5], [781.6, 1196.4], [785.2, 1196.2], [772.4, 1198.3], [776, 1198.3], [780.9, 1198.3], [774.4, 1200.2], [778.2, 1200.3], [782.4, 1200], [787.6, 1200.6], [791.4, 1200.6]],
  umbrellas: [[793.7, 1206.4], [797.8, 1204.7], [797.8, 1206.6], [802, 1204.9], [802, 1206.7]],
  gaps: [[0, 60], [0, 75, 2], [0, 93], [1, 75, 2], [2, 70], [2, 82], [2, 99], [3, 100], [4, 100], [1, 22], [1, 34], [1, 59], [1, 83], [1, 91], [1, 96], [3, 6], [3, 11], [3, 17], [3, 22], [3, 48], [3, 64], [3, 79], [3, 91], [3, 94], [4, 64], [4, 75], [4, 81], [5, 18], [5, 64], [5, 75], [5, 81], [5, 88], [5, 99], [6, 7], [6, 27], [6, 31], [6, 40], [6, 50], [6, 86], [6, 96], [7, 6], [7, 23], [7, 45], [7, 79], [7, 91], [7, 95], [7, 101], [8, 51], [8, 64], [9, 27], [9, 60], [9, 81], [9, 101]],
  gaps2: [[1, 16], [2, 8], [4, 8], [4, 15], [6, 8], [6, 21], [8, 16], [8, 20], [9, 6]],
}
{
  const box = (a, b, c, d) => geo.solids.push([[[a, b], [c, b], [c, d], [a, d]]])
  for (const [x, z, across] of mall.piers) { const [a, b] = across ? [1.05, 0.5] : [0.5, 1.05]; box(x - a, z - b, x + a, z + b) }
  for (const [x, z] of [...mall.posts, ...mall.lamps, ...mall.porch, mall.hydrant]) geo.solids.push([round(x, z, 0.16)])
  for (const [x, z] of [...mall.tables, ...mall.umbrellas]) geo.solids.push([round(x, z, 0.36)])
  geo.solids.push([Array.from({ length: 20 }, (_, i) => [mall.island[0] + 5.8 * Math.cos(i * Math.PI / 10), mall.island[1] + 5.8 * Math.sin(i * Math.PI / 10)])], [round(...mall.seat)])
  for (const b of mall.blocks) box(...b)
  box(mall.bed[2] - 0.17, mall.bed[1], mall.bed[2] + 0.17, mall.bed[3]); box(mall.totem[0] - 0.45, mall.totem[1] - 0.25, mall.totem[0] + 0.45, mall.totem[1] + 0.25); box(mall.bins[0] - 0.68, mall.bins[1] - 0.28, mall.bins[0] + 0.68, mall.bins[1] + 0.28)
}
museumSolids(geo.solids)
// Planting beds on the floor of Hayden Library's sunken court, in its two south corners.
export const courtBeds = [[719.7, 1161.4, 724.9, 1169.6], [730.9, 1161.4, 735.5, 1169.6]]
// Low walls and monuments that a player must walk around: [x0, z0, x1, z1].
export const furniture = [
  // Steel plate fence of the Barrett garden on Rural Road.
  [1234.3, 1408.5, 1234.7, 1424],
  // West court of Hayden Library: parapets all round and beside the steps, open at the south gate.
  [719, 1150.8, 724.4, 1151.5], [730.6, 1150.8, 736.2, 1151.5], [724.4, 1150.2, 730.6, 1152],
  [719, 1150.8, 719.7, 1170.4], [735.5, 1150.8, 736.2, 1170.4], [719, 1169.6, 725.6, 1170.4], [729.3, 1169.6, 736.2, 1170.4],
  [725.2, 1160.6, 725.6, 1170.4], [729.3, 1160.6, 729.7, 1170.4],
  // Pale steel screen beside the stair tower of the Memorial Union.
  [802.2, 1236.6, 806, 1242.1],
  ...courtBeds,
  // Beacon of Knowledge, and the planters at the north-east door of Gammage.
  [725.2, 1134.4, 730.4, 1139.4], [590.9, 1319.7, 592.5, 1321.3], [585.3, 1314.1, 586.9, 1315.7],
  // Corner pavilion of the Music Building, porch screens at Student Health, a garage stair tower.
  [475.6, 1232.7, 480.2, 1237.3], [864.5, 1008.3, 870.9, 1008.9], [870.5, 1002.8, 871.1, 1008.9],
  [1090.5, 736.4, 1095.1, 741.1],
  // Screened window bays on the south wall of the Health building.
  [847.8, 1006.4, 850.1, 1007.4], [851.8, 1006.4, 856.2, 1007.4], [857.4, 1006.4, 861.9, 1007.4],
  // Legs of the gold dome at Vista del Sol.
  [1101.6, 1504.6, 1102.8, 1505.8], [1093.1, 1510.7, 1094.3, 1511.9], [1096.4, 1520.7, 1097.6, 1521.9], [1106.8, 1520.7, 1108.0, 1521.9], [1110.1, 1510.7, 1111.3, 1511.9],
  // Columns of the College of Design bridge.
  [611.8, 990.3, 612.8, 991.3], [615.6, 990.3, 616.6, 991.3], [611.8, 1000.8, 612.8, 1001.8], [615.6, 1000.8, 616.6, 1001.8],
]
for (const [a, b, c, d] of furniture) geo.solids.push([[[a, b], [c, b], [c, d], [a, d]]])
// The concrete fins that carry the covered walk around Desert Financial Arena, 24 in all.
for (let i = 0; i < 24; i++) {
  const t = ((i * 4 + 2) * Math.PI) / 48, c = Math.cos(t), n = Math.sin(t), at = (d, k) => [975.93 + (35.3 + d) * c - n * k, 768.845 + (29.395 + d) * n + c * k]
  geo.solids.push([[at(0.6, -0.28), at(3.1, -0.28), at(3.1, 0.28), at(0.6, 0.28)]])
}
// The design bridge is one floor up, so people walk under it. OSM joins it to the halls on both
// sides, so that joined wall is split into the two halls.
{
  const at = geo.solids.findIndex((p) => p[0].length > 20 && p[0].some(([x, y]) => Math.hypot(x - 616.1, y - 990.3) < 0.3) && p[0].some(([x, y]) => Math.hypot(x - 616.1, y - 1001.7) < 0.3))
  if (at >= 0) {
    const [ring] = geo.solids.splice(at, 1)[0], z = 996
    geo.solids.push([ring.filter(([, y]) => y < z)], [ring.filter(([, y]) => y > z)])
  }
}
// Barrett's gateway on Rural Road is an open passage through Juniper Hall, four storeys high.
// The 2025 aerial shows it as a separate roof. The joined wall is split into the two sides.
export const gateway = { z0: 1360.9, z1: 1368.6, x0: 1225.9, x1: 1235.05, posts: [[1234, 1363.5], [1234, 1366], [1230.5, 1363.5], [1230.5, 1366], [1227, 1363.5], [1227, 1366]] }
export const hedges = [[1240.9, 1316.5, 1241.9, 1357.5], [1240.9, 1376, 1241.9, 1404],
  // Vista del Sol, along the Apache Boulevard walk
  [1062.5, 1457.6, 1073.8, 1458.6], [1094.5, 1457.6, 1106, 1458.6], [1010, 1457.6, 1020, 1458.6]]
// Creepers over walls and tall clipped hedges: [x0, z0, x1, z1, lowest leaves, top], heights in metres above map zero.
// The first three hang over the screens of Social Sciences, the last is the hedge along its south side (laser survey, aerial June 2025).
export const vines = [[766, 1066.4, 779.5, 1066.95, 2.5, 4], [754.9, 1067.2, 755.5, 1079.4, 1.9, 4], [754.9, 1092.2, 755.5, 1104.4, 1.9, 4], [757, 1105.1, 791, 1106.5, 1.2, 3.9]]
{
  const at = geo.solids.findIndex(([r]) => r.length > 40 && r.some(([x, y]) => Math.hypot(x - 1235.2, y - 1359.6) < 0.3) && r.some(([x, y]) => Math.hypot(x - 1235.1, y - 1378.3) < 0.3))
  const cut = (ring, z, side) => ring.flatMap((p, i) => {
    const q = ring[(i + 1) % ring.length], a = (p[1] - z) * side, b = (q[1] - z) * side, out = a >= 0 ? [p] : []
    if (a * b < 0) out.push([p[0] + ((q[0] - p[0]) * a) / (a - b), z])
    return out
  })
  if (at >= 0) {
    const [ring] = geo.solids.splice(at, 1)[0]
    geo.solids.push([cut(ring, gateway.z0, -1)], [cut(ring, gateway.z1, 1)])
  }
  for (const [x, z] of gateway.posts) geo.solids.push([[[x - 0.2, z - 0.2], [x + 0.2, z - 0.2], [x + 0.2, z + 0.2], [x - 0.2, z + 0.2]]])
  for (const [a, b, c, d] of [...hedges, ...vines.filter((v) => v[3] - v[1] > 1 && v[2] - v[0] > 1)]) geo.solids.push([[[a, b], [c, b], [c, d], [a, d]]])
}
