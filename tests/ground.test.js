import test from 'node:test'
import assert from 'node:assert/strict'
import { coverAt } from '../client/geo/cartography.js'
import { standing } from '../client/geo/trunks.js'

// Ground that was compared with the USGS aerial photo of September 2023. Each point is well inside the
// thing it names, and each was drawn as something else before.
const LAWN = 1, GRAVEL = 3, BRICK = 4, SLABS = 9

test('Old Main has its pavement, brick walks, terrace and planting', () => {
  for (const [what, x, y, kind] of [
    ['the pavement along University Drive', 800, 955.8, SLABS],
    ['its planter', 801, 953.5, GRAVEL],
    ['the brick walk across the west lawn', 765, 972.5, BRICK],
    ['the west lawn', 768, 962, LAWN],
    ['the brick walk across the east lawn', 831, 967.4, BRICK],
    ['the brick pad at the end of the east walk', 827.6, 977, BRICK],
    ['the planting beside the parking', 834.8, 985, GRAVEL],
    ['the terrace on the south side', 813, 1052, BRICK],
  ]) assert.equal(coverAt(x, y), kind, what)
})

test('no tree stands on the open grass of the east lawn', () => {
  assert.deepEqual(standing.filter(([x, y]) => x > 828 && x < 833 && y > 985 && y < 990), [])
})

test('Palm Walk has its plaza at Tyler Mall, the marked crossing and sandy ground', () => {
  for (const [what, x, y, kind] of [
    ['the eight-sided plaza', 872, 1055, SLABS],
    ['the lawn east of it', 895, 1054.5, LAWN],
    ['the crossing of the street', 877.5, 1264.5, SLABS],
    ['the sandy ground south-west of the walk', 865, 1347, GRAVEL],
  ]) assert.equal(coverAt(x, y), kind, what)
  const near = (x, y, reach) => standing.filter(([tx, ty, , , kind]) => kind === 0 && Math.hypot(tx - x, ty - y) < reach)
  for (const [x, y] of [[871.1, 1050.8], [883.7, 1053.6]]) assert.equal(near(x, y, 0.5).length, 1, 'a ring tree')
  assert.ok(near(864, 1053, 2).every(([, , , r]) => r < 3), 'no giant crown over the lawn')
})

test('Cady Mall has its paved court, planter and the round paving at Tyler Mall', () => {
  for (const [what, x, y, kind] of [
    ['the paved court', 745, 968, 5],
    ['its planter', 745, 975, GRAVEL],
    ['the round brick paving at Tyler Mall', 748.5, 1060, BRICK],
    ['the planter north of it', 744, 1056, GRAVEL],
  ]) assert.equal(coverAt(x, y), kind, what)
})

test('the court north of Orange Mall is bare granite with two rows of trees', () => {
  for (const [x, y] of [[842, 1187], [860, 1187], [848, 1196.5], [861, 1196.5], [852, 1201]]) assert.equal(coverAt(x, y), GRAVEL, `${x},${y}`)
  for (const z of [1193.1, 1200.4]) assert.ok(standing.filter((t) => t[4] === 0 && t[0] > 834 && t[0] < 865 && Math.abs(t[1] - z) < 0.6).length >= 7, `row at ${z}`)
})

test('Orange Mall has its north row of trees and Old Main east lawn its palm', () => {
  const near = (x, y, gap) => standing.filter((t) => Math.hypot(t[0] - x, t[1] - y) < gap)
  assert.ok(standing.filter((t) => t[4] === 0 && t[0] > 881 && t[0] < 919 && t[1] > 1187 && t[1] < 1191).length >= 11)
  assert.deepEqual(near(835.9, 1048.9, 1.5).map((t) => t[4]), [1])
  assert.equal(near(825.5, 1044.5, 1.5).length, 0)
})

test('the planting south of the Hayden Library court is gravel with small trees', () => {
  assert.equal(coverAt(725, 1177), GRAVEL)
  for (const [x, y] of [[719.6, 1171.6], [735.2, 1171.6], [734.7, 1180.2]]) assert.ok(standing.some((t) => t[4] === 0 && Math.hypot(t[0] - x, t[1] - y) < 1), `${x},${y}`)
})

test('south of the stadium there is the brick forecourt, the lawn and young trees', () => {
  assert.equal(coverAt(865, 736), BRICK)
  assert.equal(coverAt(910, 747), LAWN)
  for (const [x, y] of [[852, 731.8], [864.2, 744.1], [891.8, 745.5], [920.2, 731.4]]) assert.ok(standing.some((t) => t[4] === 0 && Math.hypot(t[0] - x, t[1] - y) < 1), `${x},${y}`)
})

test('the walk from the stadium to Palm Walk has its brick promenade, planting and trees', () => {
  assert.equal(coverAt(860, 884), BRICK)
  assert.equal(coverAt(871, 888.5), BRICK)
  assert.equal(coverAt(872, 881), 2)
  assert.equal(coverAt(891, 883), SLABS)
  for (const [x, y] of [[886.4, 882], [896, 882], [894.8, 888]]) assert.ok(standing.some((t) => t[4] === 0 && Math.hypot(t[0] - x, t[1] - y) < 1), `${x},${y}`)
})

test('south of Hayden Library the paving is pale, and the court has its two planting beds to walk round', async () => {
  assert.equal(coverAt(734, 1173), 8)
  const { geo } = await import('../client/geo/tempe.js'), { courtBeds } = await import('../client/geo/additions.js'), { blocked } = await import('../client/geo/navigation.js')
  assert.equal(courtBeds.length, 2)
  assert.ok(geo.solids.length > 0)
  assert.equal(blocked({ x: 722, y: 1165 }), true)
  assert.equal(blocked({ x: 733, y: 1165 }), true)
  assert.equal(blocked({ x: 722, y: 1156 }), false)
  assert.equal(blocked({ x: 727.4, y: 1155 }), false)
})

test('Mill Avenue has its brick pavements, corner plaza, islands and bare lots', () => {
  for (const [what, x, y, kind] of [
    ['the west pavement above University Drive', 443, 900, BRICK],
    ['the east pavement above University Drive', 461, 885, BRICK],
    ['the corner plaza', 424.5, 937, BRICK],
    ['a cream stripe across it', 436, 929.9, 5],
    ['the island above University Drive', 453.6, 893, GRAVEL],
    ['the island at 6th Street', 452.5, 732, GRAVEL],
    ['the long island north of 5th Street', 452.5, 615, GRAVEL],
    ['the island below Rio Salado', 451.8, 465, GRAVEL],
    ['the bare lot west of it', 430, 465, GRAVEL],
    ['the bare lot east of it', 475, 485, GRAVEL],
  ]) assert.equal(coverAt(x, y), kind, what)
})

test('Mill Avenue has the trees and the stop shelter that the 2023 photo shows', async () => {
  const tree = (x, y) => standing.some((t) => Math.hypot(t[0] - x, t[1] - y) < 0.5)
  for (const [x, y] of [[451.4, 738.4], [445, 507.7], [444.8, 543.9], [459.2, 528.4], [428.8, 930.2]]) assert.ok(tree(x, y), `a tree at ${x}, ${y}`)
  const { stops } = await import('../client/core/campus-life.js')
  assert.ok(stops().some((q) => q.rail && q.name === '3rd St / Mill Ave'), 'students can wait under the shelter at 3rd Street')
})

test('feet and wheels stand on the raised medians and islands, not in them', async () => {
  const { lift, medians } = await import('../client/three/places/medians.js')
  assert.equal(lift(453.6, 893), 0.1, 'an island on Mill Avenue')
  assert.equal(lift(452.5, 615), 0.1, 'the long island north of 5th Street')
  assert.equal(lift(448, 893), 0, 'the road beside it')
  const [a, b] = medians.find((run) => run.length > 4).slice(2, 4)
  assert.equal(lift((a.x + b.x) / 2, (a.z + b.z) / 2), 0.1, 'an older planted median')
})
