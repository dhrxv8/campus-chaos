// June 2025 NAIP. Court centres, the two dugouts and the home-plate cut-out
// are shared by the map, the 3D stands and player collision.
export const courts = [715.9, 744.4].flatMap((z) => [1184.3, 1195.7, 1207.1, 1218.5].map((x) => [x, z]))
// Trees and desert shrubs inferred from the field markings are false positives.
export const playingSurfaces = [
  [1142, 531, 1196, 561],
  [1160.5, 582, 1222, 686],
  [1177, 703.8, 1225.5, 727.9],
  [1177, 732, 1225.5, 756.5],
  [1471, 726, 1528, 802],
]
export const softball = {
  stands: [
    [1400, 685.3],
    [1409.8, 685.3],
    [1409.8, 682.3],
    [1412.6, 682.3],
    [1412.6, 709.9],
    [1415.8, 712.6],
    [1433.3, 712.6],
    [1433.3, 724.9],
    [1404.3, 724.9],
    [1400, 720.6],
  ],
  fence: [
    [1413, 670.4],
    [1422, 669.9],
    [1429, 670.9],
    [1434.6, 672.9],
    [1440.1, 674.9],
    [1444.6, 677.8],
    [1447.6, 679.8],
    [1450.6, 685.3],
    [1454.6, 692.8],
    [1455.1, 699.2],
    [1455.1, 706.7],
    [1454.6, 712.6],
  ],
  plate: [1417, 708.2],
  // Beyond the dugouts the solar canopy extends over the concourse. Only its posts stop a walker.
  posts: [
    [1398.5, 683.6],
    ...[1398.5, 1406, 1413.5, 1421, 1428.5, 1436, 1443.5, 1451].map((x) => [x, 727.9]),
    ...[1436, 1443.5, 1451].map((x) => [x, 722.6]),
  ],
}

// Paint the playing lines into the same texture as the underlying terrain, including the minimap.
export function courtLines(c, x, z, w, h) {
  const overlaps = (l, t, r, b) => x < r && x + w > l && z < b && z + h > t
  if (overlaps(1160, 574, 1225, 697)) {
    // The stands are west of the back straight. The aerial still shows the blue track, but no baseball turf.
    const cx = 1192,
      a = 605,
      b = 663
    c.save()
    const lap = (r) => {
      c.beginPath()
      c.arc(cx, a, r, Math.PI, 2 * Math.PI)
      c.arc(cx, b, r, 0, Math.PI)
      c.closePath()
    }
    lap(30.1)
    c.fillStyle = '#7d949f'
    c.fill()
    lap(23.2)
    c.fillStyle = '#668453'
    c.fill()
    c.strokeStyle = '#d0d4d2'
    c.lineWidth = 0.045
    for (let i = 0; i <= 9; i++) {
      lap(23.2 + i * 0.76)
      c.stroke()
    }
    c.restore()
  }
  if (overlaps(1177, 704, 1226, 756)) {
    c.save()
    for (const [cx, cz] of courts) {
      c.fillStyle = '#51816d'
      c.fillRect(cx - 5.71, cz - 11.45, 11.42, 22.9)
      c.fillStyle = '#3b6466'
      c.fillRect(cx - 3.43, cz - 7.43, 6.86, 14.86)
      c.fillStyle = '#ece7d9'
      for (const s of [-1, 1]) {
        for (const d of [3.43, 2.57]) c.fillRect(cx + s * d - 0.04, cz - 7.43, 0.08, 14.86)
        c.fillRect(cx - 3.47, cz + s * 7.43 - 0.04, 6.94, 0.08)
        c.fillRect(cx - 2.57, cz + s * 4 - 0.04, 5.14, 0.08)
      }
      c.fillRect(cx - 0.04, cz - 4, 0.08, 8)
    }
    c.restore()
  }
  if (overlaps(1481, 727, 1527, 801)) {
    c.save()
    c.fillStyle = c.strokeStyle = '#ece9d8'
    c.lineWidth = 0.1
    c.strokeRect(1482.5, 729, 43, 70)
    c.fillRect(1482.5, 763.95, 43, 0.1)
    for (const z of [729, 799]) {
      const dir = z === 729 ? 1 : -1
      c.strokeRect(1491.4, z, 25.2, dir * 10.3)
      c.strokeRect(1498.3, z, 11.4, dir * 3.44)
      c.fillRect(1503.85, z + dir * 6.88, 0.3, 0.3)
    }
    c.beginPath()
    c.arc(1504, 764, 5.72, 0, Math.PI * 2)
    c.stroke()
    c.restore()
  }
  if (overlaps(1414, 669, 1456, 711)) {
    const [px, pz] = softball.plate,
      d = 11.43
    c.save()
    c.fillStyle = c.strokeStyle = '#f8efe0'
    c.fillRect(px - 0.06, pz - 38, 0.12, 38)
    c.fillRect(px, pz - 0.06, 38, 0.12)
    for (const [a, b] of [
      [0, 0],
      [d, 0],
      [d, -d],
      [0, -d],
    ])
      c.fillRect(px + a - 0.16, pz + b - 0.16, 0.32, 0.32)
    c.beginPath()
    c.arc(px + 5.79, pz - 5.79, 1.52, 0, 2 * Math.PI)
    c.lineWidth = 0.09
    c.stroke()
    c.restore()
  }
}
