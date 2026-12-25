import { building } from './landmarks/kit.js'
import { sites } from '../core/world.js'
import { gammage } from './landmarks/gammage.js'
import { cityHall } from './landmarks/city-hall.js'
import { arena } from './landmarks/arena.js'
import { stadium } from './landmarks/stadium.js'
// Buildings that a stepped extrusion cannot describe, one file each. Plan positions and heights
// follow the USGS lidar survey, the aerial photo and the OSM outline, in game units.
export function landmarks(root, height, m) {
  const mapped = (id) => building(id)[3].toUpperCase()
  gammage(root, height, m, sites.gammage.name.toUpperCase())
  cityHall(root, height, m, mapped(182798022))
  arena(root, height, m, mapped(28753079))
  stadium(root, height, m, sites.stadium.name.toUpperCase())
}
