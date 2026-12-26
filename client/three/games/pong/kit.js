import * as T from 'three'
import { mesh, group } from '../../geometry.js'
export { sites } from '../../../core/world.js'
export { group }
export const lathe = (o, pts, col, x = 0, y = 0, z = 0, n = 28) => {
  const g = new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(a, b)), n)
  g.userData.own = true
  return mesh(o, g, col, x, y, z)
}
