// The high school's playing fields south-west of campus, traced from the public-domain USGS aerial of
// September 2023. Only painted on the ground, so nothing here adds a triangle. The school's letters and
// badge are left out.
// The red surfaces and the greens beside them. The ground shader reads these so that it does not lay brick on them.
export const sport = { track: '#a4584a', turf: '#456844', clay: '#b67a58', grass: '#6f8f4a' }
const box = (l, t, r, b) => [[l, t], [r, t], [r, b], [l, b]]
// A running track: two half circles joined by straights.
export const track = { x: 290, top: 1665.6, bottom: 1724.8, outer: 26.6, inner: 20 }
const oval = (r) => [[Math.PI, track.top], [0, track.bottom]].flatMap(([from, z]) => Array.from({ length: 13 }, (_, i) => [track.x + r * Math.cos(from + (i * Math.PI) / 12), z + r * Math.sin(from + (i * Math.PI) / 12)]))
// The football field inside it: 100 yards between the goal lines, and the two end zones.
const pitch = { left: 274.4, right: 307.6, north: 1661.2, south: 1730.4, goals: [1667.6, 1724] }
const grass = [
  [[332.8,1687],[353.4,1681.8],[367.4,1683.4],[391.2,1695.4],[402.8,1718],[403,1749.4],[379,1753.2],[338,1754.2],[332.8,1748]],
  [[409.6,1707.2],[421,1707.6],[432,1712],[442,1722],[448,1734],[450.2,1746.8],[430.6,1749],[408.2,1749.4],[408.2,1722],[409.2,1714]],
  [[257.4,1766],[326,1765.6],[326.2,1856.4],[257.4,1857.2]],
]
const clay = [
  [[339.2,1723.4],[345,1721.4],[354,1721.2],[360,1724],[364.4,1729.6],[366.8,1736],[366.8,1743.6],[365.2,1747.6],[359,1748.2],[342.4,1748.4],[339,1749.4],[338.4,1747],[340.6,1744.4],[339.6,1738]],
  [[408,1727.6],[419,1727.4],[427.4,1730],[430.4,1736],[430.4,1748.6],[408.2,1749.4]],
  [[263,1772.6],[267.4,1772],[268.6,1775.2],[281,1774.8],[282.2,1773],[289,1773.2],[291.4,1780],[291,1787],[287,1794],[280,1799],[269,1799.6],[265,1796],[264.6,1790]],
  [[304.2,1856],[304.6,1844],[308,1839],[314,1835.6],[324,1834.8],[324.2,1856]],
]
const infields = [
  [[341.6,1731.2],[356.6,1731],[357.2,1745.6],[341.8,1746.6]],
  [[266.4,1775],[281.4,1775],[281.6,1790],[266.6,1790.6]],
]
const runway = [[278.6,1732.6],[298.4,1732.6],[298.4,1742.4],[278.6,1742.4]]
const pads = [box(346.6, 1762.2, 387, 1785.2), box(389.8, 1760, 428.6, 1782.8)]
// Eight tennis courts, four on each pad, as [west edge, north edge].
const courts = [[349.2, 1766], [358.4, 1766], [368.8, 1766], [378, 1766], [392.6, 1763.6], [401.8, 1763.6], [411, 1763.6], [420, 1763.6]]
// What grows where: no desert plants on any of it, and grass only on the three natural fields.
export const fieldCover = [[3, oval(track.outer)], ...grass.map((r) => [1, r]), ...clay.map((r) => [3, r]), ...infields.map((r) => [1, r]), ...pads.map((r) => [5, r])]

export function drawFields(c, x, z, w, h) {
  if (x > 452 || x + w < 257 || z > 1857 || z + h < 1638) return
  const path = (ring) => { c.beginPath(); ring.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath() }
  const fill = (ring, colour) => { path(ring); c.fillStyle = colour; c.fill() }
  const line = (points, width, colour) => { c.beginPath(); points.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.lineWidth = width; c.strokeStyle = colour; c.stroke() }
  const ring = (points, width, colour) => { path(points); c.lineWidth = width; c.strokeStyle = colour; c.stroke() }
  c.save()
  // Natural grass behind its fences, then the dirt of the diamonds.
  for (const r of grass) { fill(r, sport.grass); ring(r, 0.3, '#5c5a52') }
  for (const r of clay) fill(r, sport.clay)
  for (const r of infields) fill(r, sport.grass)
  for (const [a, b] of [[348.6, 1739.6], [274, 1801]]) { c.beginPath(); c.arc(a, b, 1.8, 0, 2 * Math.PI); c.fillStyle = sport.clay; c.fill() }
  // The track with its lanes, and artificial turf inside.
  fill(oval(track.outer), sport.track)
  for (let i = 1; i < 6; i++) ring(oval(track.inner + (i * (track.outer - track.inner)) / 6), 0.08, '#cfae9f')
  fill(oval(track.inner), sport.turf)
  fill(runway, sport.track)
  // Stripes every ten yards, a line every five, dark end zones.
  const yard = (pitch.goals[1] - pitch.goals[0]) / 100
  for (let i = 0; i < 10; i += 2) fill(box(pitch.left, pitch.goals[0] + i * 10 * yard, pitch.right, pitch.goals[0] + (i + 1) * 10 * yard), '#4f7449')
  fill(box(pitch.left, pitch.north, pitch.right, pitch.goals[0]), '#2d3c52')
  fill(box(pitch.left, pitch.goals[1], pitch.right, pitch.south), '#2d3c52')
  for (let i = 0; i <= 20; i++) { const b = pitch.goals[0] + i * 5 * yard; line([[pitch.left, b], [pitch.right, b]], 0.12, '#d9ded5') }
  ring(box(pitch.left, pitch.north, pitch.right, pitch.south), 0.5, '#e4e7e0')
  // Tennis: blue-grey pads, darker courts, white lines and the net across the middle.
  for (const r of pads) fill(r, '#8f98a0')
  for (const [a, b] of courts) {
    const court = box(a, b, a + 6.6, b + 15)
    fill(court, '#647a8b'); ring(court, 0.12, '#e4e7e4')
    for (const s of [0.8, 5.8]) line([[a + s, b], [a + s, b + 15]], 0.08, '#e4e7e4')
    for (const s of [3.5, 11.5]) line([[a + 0.8, b + s], [a + 5.8, b + s]], 0.08, '#e4e7e4')
    line([[a + 3.3, b + 3.5], [a + 3.3, b + 11.5]], 0.08, '#e4e7e4')
    line([[a - 0.4, b + 7.5], [a + 7, b + 7.5]], 0.18, '#3d4448')
  }
  c.restore()
}
