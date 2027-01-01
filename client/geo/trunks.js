// Every tree that stands on its own, and where its trunk stops walkers.
// client/three/places/canopy.js draws `standing`; the shared simulation blocks the same trunks.
import { geo } from './tempe.js'
import { canopy, inMall } from './planting.js'
import { cleared, palmRows, millTrees, bowlFrame } from './plazas.js'
import * as street from './streets-data.js'
import { unpack } from './unpack.js'

const trees = geo.trees.map(([x, y, row]) => ({ x, y, row }))
// Bins, lamp posts, planters and the like. A tree is not drawn through one.
const furniture = new Map(), spot = (x, y) => Math.floor(x / 4) + Math.floor(y / 4) * 1024
for (const [x, y] of [...Object.values(street.props).flatMap(unpack), ...street.signals, ...street.masts, ...street.plates]) {
  if (!furniture.has(spot(x, y))) furniture.set(spot(x, y), [])
  furniture.get(spot(x, y)).push([x, y])
}
const inFurniture = (t) => {
  if (t[4] === 2) return false
  const gap = trunkRadius(t) + 0.05
  return [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => (furniture.get(spot(t[0] + i * gap, t[1] + j * gap)) || []).some(([x, y]) => Math.hypot(t[0] - x, t[1] - y) < gap)))
}
// [x, z, height, crown radius, kind (0 shade tree, 1 palm, 2 shrub), 'date' | 'fine', trunk width]
export const standing = (() => {
  // Mapped trees the survey did not match still stand, at an ordinary size.
  const known = new Set(canopy.map(([x, y]) => Math.round(x * 2) + ',' + Math.round(y * 2)))
  const close = (x, y) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => known.has(Math.round(x * 2) + i + ',' + (Math.round(y * 2) + j))))
  // Old Main lawn: the palm rows stand where they are mapped, and trees that are gone stay away.
  const inRow = (x, y) => y > 956 && y < 1001 && palmRows.find(([a, b]) => x > a && x < b)
  // Nothing grows inside the football bowl.
  const bowl = (x, y) => { const c = Math.cos(bowlFrame.turn), s = Math.sin(bowlFrame.turn), a = x - bowlFrame.x, b = y - bowlFrame.z; return Math.abs(a * c - b * s) < 43 && Math.abs(a * s + b * c) < 60 }
  // The mapped palm rows are drawn on their own, so the survey's copies of them are skipped.
  const rows = trees.filter(inMall), twin = (x, y) => rows.some((t) => Math.abs(t.x - x) < 1.7 && Math.abs(t.y - y) < 1.7)
  const all = canopy.filter(([x, y]) => !inRow(x, y) && !twin(x, y) && !bowl(x, y) && !cleared.some(([a, b, c, d]) => x > a && x < c && y > b && y < d))
  for (const { x, y, row } of trees) {
    const palm = inRow(x, y)
    if (palm) all.push([x, y, palm[2] * (0.93 + 0.14 * Math.abs(Math.sin(y))), palm[2] > 9 ? 1.6 : 1.3, 1])
    else if (!row && !close(x, y)) all.push([x, y, 3.6, 1.9, 0])
  }
  // Young street trees between Barrett and Rural Road, spaced as in the 2025 aerial.
  for (let z = 1318; z < 1405; z += 4.1) if (z < 1359 || z > 1371) if (!close(1238.6, z)) if (Math.abs(z - 1364.7) > 3) all.push([1238.6, z, 2.5 + (z % 3) * 0.2, 0.8, 0])
  const nearMill = (x, y) => x > 440 && x < 462 && y > 585 && y < 890 && millTrees.some((t) => Math.hypot(t[0] - x, t[1] - y) < 4)
  for (let i = all.length - 1; i >= 0; i--) if (nearMill(all[i][0], all[i][1])) all.splice(i, 1)
  all.push(...millTrees)
  return all.filter((t) => !inFurniture(t))
})()
// Mapped trees that nothing draws. The survey's solids still hold a post for each, which would be a
// wall of air, so the simulation takes those posts out.
export const undrawn = (() => {
  const near = new Map()
  for (const t of standing) {
    if (!near.has(spot(t[0], t[1]))) near.set(spot(t[0], t[1]), [])
    near.get(spot(t[0], t[1])).push(t)
  }
  const close = (t) => [-1, 0, 1].some((i) => [-1, 0, 1].some((j) => (near.get(spot(t.x + i, t.y + j)) || []).some(([x, y]) => Math.hypot(x - t.x, y - t.y) < 1)))
  return trees.filter((t) => !inMall(t) && !close(t))
})()
// How far from the middle of its trunk a walker stops. It follows the drawn thickness, plus a little
// for the walker's own width. Mapped palm rows are already solid in the survey data.
export function trunkRadius(t) {
  const [, , , r, kind] = t
  return kind === 1 ? 0.3 : Math.min(0.46, Math.max(0.28, 0.07 * 1.06 * r + 0.14))
}
