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
  // West court of Hayden Library: parapets on three sides, open between the south gate piers.
  [719.6, 1150.8, 724.4, 1151.5], [731, 1150.8, 735.9, 1151.5], [724.4, 1150.2, 731, 1152.2],
  [719.2, 1150.8, 719.9, 1170.2], [735.3, 1150.8, 735.9, 1170.2], [719.2, 1169.6, 725.8, 1170.4], [731.8, 1169.6, 735.9, 1170.4],
  // Beacon of Knowledge, and the planters at the north-east door of Gammage.
  [725.2, 1134.4, 730.4, 1139.4], [590.9, 1319.7, 592.5, 1321.3], [585.3, 1314.1, 586.9, 1315.7],
]
for (const [a, b, c, d] of furniture) geo.solids.push([[[a, b], [c, b], [c, d], [a, d]]])
