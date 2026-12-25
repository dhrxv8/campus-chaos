// Residence halls and dining halls. The halls themselves are in the halls-*.js files.
import { nightfall } from './halls-kit.js'
import { glow } from './campus/kit.js'
import { north, owns as northern } from './halls-north.js'
import { homes, owns as others, looks as plain } from './halls-homes.js'
import { shades } from '../../geo/landscape.js'
import { south, owns as southern } from './halls-south.js'
// OSM building ids whose walls and roof these files draw. blocks() skips them.
export const owns = [...northern, ...southern, ...others]
// [ids or name pattern, facade style, wall colour, roof colour?, shop?] tried before finishes.js.
export const looks = [...plain]
// Four surveyed shade roofs are modelled here instead: Barrett's covered walks and the gold dome.
const replaced = [[1141.5, 1373], [1130.5, 1383], [1137, 1398], [1101, 1514]]
for (let i = shades.length - 1; i >= 0; i--) {
  const xs = shades[i][2].map((p) => p[0]), zs = shades[i][2].map((p) => p[1]), mid = (a) => (Math.min(...a) + Math.max(...a)) / 2
  if (replaced.some(([x, z]) => Math.hypot(mid(xs) - x, mid(zs) - z) < 2.5)) shades.splice(i, 1)
}
export const report = []
export function build(root, { m }) {
  report.length = 0
  for (const hall of [...north, ...south, ...homes]) report.push(hall(root, m))
  return (t, day) => { nightfall(day); glow(day) }
}
