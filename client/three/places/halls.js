// Residence halls and dining halls. The halls themselves are in the halls-*.js files.
import { nightfall } from './halls-kit.js'
import { north, owns as northern } from './halls-north.js'
import { south, owns as southern } from './halls-south.js'
// OSM building ids whose walls and roof these files draw. blocks() skips them.
export const owns = [...northern, ...southern]
// [ids or name pattern, facade style, wall colour, roof colour?, shop?] tried before finishes.js.
export const looks = []
export const report = []
export function build(root, { m }) {
  report.length = 0
  for (const hall of [...north, ...south]) report.push(hall(root, m))
  return (t, day) => nightfall(day)
}
