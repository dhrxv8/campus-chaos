// Greek village, Mill Avenue and off-campus buildings. Each part has its own file.
import { night } from './town-kit.js'
import * as village from './greek-village.js'
import * as street from './mill-avenue.js'
import * as town from './town-homes.js'
// OSM building ids whose walls and roof this file draws itself. blocks() skips them.
export const owns = [...village.ids, ...street.ids, ...town.ids]
// [name pattern, facade style, wall colour, roof colour?, shop?] tried before finishes.js.
export const looks = town.looks
export function build(root, tools) {
  const updates = [village.village(root, tools), street.avenue(root, tools), town.homes(root, tools)]
  return (t, day, x, z) => { night(day); for (const fn of updates) fn(t, day, x, z) }
}
