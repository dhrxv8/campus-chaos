// Bridges over Tempe Town Lake. Lines are OpenStreetMap ways; piers and widths were measured on the
// public-domain USDA NAIP photo of June 2025. Deck heights join the surveyed banks at both ends.
// points run north to south, half = half width of the deck, ends = deck height at both ends, rise = extra
// height at mid span. road decks carry people and cars, rail decks are only drawn.
const near = (points, [x, z]) => {
  let best = [1e9, 0], along = 0
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (l * l))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)
    if (d < best[0]) best = [d, along + t * l]
    along += l
  }
  return best[1]
}
const make = ({ piers, ends: [a, b], rise, ...o }) => {
  let length = 0
  for (let i = 1; i < o.points.length; i++) length += Math.hypot(o.points[i][0] - o.points[i - 1][0], o.points[i][1] - o.points[i - 1][1])
  const level = Array.from({ length: 25 }, (_, i) => [(i * length) / 24, a + ((b - a) * i) / 24 + rise * Math.sin((Math.PI * i) / 24)])
  return { ...o, length, level, piers: piers.map((p) => near(o.points, p)) }
}
const rail = [[215.8, 30.8], [222.7, 110], [234.2, 236.9], [242, 325.4]], railAt = (z) => { let i = 1; while (i < rail.length - 1 && z > rail[i][1]) i++; const [a, b] = [rail[i - 1], rail[i]]; return [a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]), z] }
const tram = [[222.6, 19], [227.8, 34], [229.1, 42], [231.2, 53], [233, 65.6], [250, 260], [250.9, 285.7], [251.2, 330.6]]
export const spans = [
  make({ id: 'mill-1931', ways: [28751519, 23698487, 436781232, 436781558], kind: 'arch', road: true, half: 4.1, ends: [1.95, 2.35], rise: 0.7,
    points: [[305.7, 31], [319.5, 66.7], [331.6, 94.9], [345.1, 123.2], [360.6, 154.6], [380.8, 194.8], [397, 227], [402.4, 238.3], [409.5, 254.3], [420, 280.7], [425.9, 297.4], [429.7, 308.5]],
    piers: [[307.4, 38.2], [317.8, 63.6], [328.4, 89.4], [340.2, 116.9], [352.8, 141.9], [365.8, 167.2], [378.2, 193], [390.8, 218.5], [402.6, 243.3], [414, 270.7], [426.2, 300.3]] }),
  make({ id: 'mill-1994', ways: [5647675, 572306357, 572306358, 28751543], kind: 'haunch', road: true, half: 4.2, ends: [0.75, 1.75], rise: 1.6,
    points: [[356.1, 21.6], [360.3, 29.4], [376.9, 60.4], [387.9, 82.3], [398.6, 105.8], [407.3, 127.1], [416.7, 153.7], [423.9, 174.8], [431.3, 200.5], [435.5, 216.1], [439, 231.6], [442.9, 252.4], [446.1, 271.8], [449.6, 301.5], [451.5, 320.9]],
    piers: [[374.4, 51.3], [386, 77.5], [397.4, 104.2], [408, 130.5], [417.8, 157.6], [426.2, 185], [434, 213], [440.4, 240.9], [446, 269.5], [450.6, 299.3]] }),
  make({ id: 'scottsdale', ways: [5589756, 28752533], kind: 'haunch', road: true, half: 7.6, ends: [1.8, 1.6], rise: 1,
    points: [[1251.5, 139.3], [1251.1, 187.9], [1250.8, 207.6], [1250.5, 303.8], [1250.5, 399.1]],
    piers: [188, 212, 236, 260, 284, 308, 332, 356, 380].map((z) => [1250.8, z]) }),
  make({ id: 'freight', ways: [28885336], kind: 'truss', half: 1.7, ends: [0.2, 0.35], rise: 0, points: rail, piers: [43, 62.5, 90, 121, 152, 181, 210, 235].map(railAt) }),
  make({ id: 'tram', ways: [30031799, 136566025], kind: 'tube', half: 3.3, ends: [1.75, 1.2], rise: 0.5, points: tram, piers: [[231.8, 57], [235, 90], [237.8, 121], [240.5, 152], [243, 181], [245.6, 210], [247.8, 235], [250.2, 264], [251, 294]] }),
]
export const raisedWays = spans.flatMap((s) => s.ways)
