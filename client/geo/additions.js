// Real buildings that OpenStreetMap does not have. Outlines and heights were measured from
// public-domain USDA NAIP 2025 photography and USGS lidar. They are appended after the OSM rows,
// so existing building indexes (massing.js) do not move. Client and server both load this file.
import {geo} from './tempe.js'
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
  [900000015,[[[696.5,1420.9],[706.5,1420.9],[706.5,1425.4],[696.5,1425.4]]],2,"Hayden Hall","",false]
]
geo.buildings.push(...additions)
// Collision keeps the same small margin as the mapped buildings.
const pad = 0.27
for (const [, rings] of additions) {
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
// Low walls and monuments that a player must walk around: [x0, z0, x1, z1].
export const furniture = [
  // West court of Hayden Library: parapets all round and beside the steps, open at the south gate.
  [719, 1150.8, 724.4, 1151.5], [730.6, 1150.8, 736.2, 1151.5], [724.4, 1150.2, 730.6, 1152],
  [719, 1150.8, 719.7, 1170.4], [735.5, 1150.8, 736.2, 1170.4], [719, 1169.6, 725.6, 1170.4], [729.3, 1169.6, 736.2, 1170.4],
  [725.2, 1160.6, 725.6, 1170.4], [729.3, 1160.6, 729.7, 1170.4],
  // Beacon of Knowledge, and the planters at the north-east door of Gammage.
  [725.2, 1134.4, 730.4, 1139.4], [590.9, 1319.7, 592.5, 1321.3], [585.3, 1314.1, 586.9, 1315.7],
  // Corner pavilion of the Music Building, porch screens at Student Health, a garage stair tower.
  [475.6, 1232.7, 480.2, 1237.3], [864.5, 1008.3, 870.9, 1008.9], [870.5, 1002.8, 871.1, 1008.9],
  [1090.5, 736.4, 1095.1, 741.1],
  // Screened window bays on the south wall of the Health building.
  [847.8, 1006.4, 850.1, 1007.4], [851.8, 1006.4, 856.2, 1007.4], [857.4, 1006.4, 861.9, 1007.4],
  // Legs of the gold dome at Vista del Sol.
  [1101.6, 1504.6, 1102.8, 1505.8], [1093.1, 1510.7, 1094.3, 1511.9], [1096.4, 1520.7, 1097.6, 1521.9], [1106.8, 1520.7, 1108.0, 1521.9], [1110.1, 1510.7, 1111.3, 1511.9],
  // Museum steps at Nelson Fine Arts: the wide flight and the narrow one beside it.
  [522.6, 1169.6, 536, 1175], [524.6, 1176, 531.2, 1178.2],
  // Columns of the College of Design bridge.
  [611.8, 990.3, 612.8, 991.3], [615.6, 990.3, 616.6, 991.3], [611.8, 1000.8, 612.8, 1001.8], [615.6, 1000.8, 616.6, 1001.8],
]
for (const [a, b, c, d] of furniture) geo.solids.push([[[a, b], [c, b], [c, d], [a, d]]])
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
export const hedges = [[1240.9, 1316.5, 1241.9, 1357.5], [1240.9, 1376, 1241.9, 1404]]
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
  for (const [a, b, c, d] of hedges) geo.solids.push([[[a, b], [c, b], [c, d], [a, d]]])
}
