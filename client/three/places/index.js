// Detailed places, one file each, drawn over the measured city.
import * as bridges from './bridges.js'
import * as halls from './halls.js'
import * as campus from './campus/index.js'
import * as greek from './greek.js'
import * as streetscape from './streetscape.js'
import * as canopy from './canopy.js'
import * as shades from './shades.js'
import * as medians from './medians.js'
import * as plants from './desert-plants.js'
import * as turf from './turf.js'
import * as hillside from './hillside.js'
import * as dress from './plaza-dress.js'
import * as garden from './old-main-garden.js'
import * as stadium from './stadium-dress.js'
import * as gammage from './gammage-dress.js'
import * as solar from './solar.js'
import * as fitness from './fitness-grounds.js'
import * as coffee from './coffee.js'
import * as storeFront from './store-front.js'
import * as lakeBridges from './lake-bridges.js'
import * as walls from './garden-walls.js'
import * as streetLife from './street-life.js'
const all = [bridges, walls, lakeBridges, coffee, storeFront, solar, fitness, halls, campus, greek, streetscape, canopy, shades, medians, plants, turf, dress, garden, stadium, gammage, hillside, streetLife]
export const owned = new Set(all.flatMap((p) => p.owns || []))
export const looks = all.flatMap((p) => p.looks || [])
export function places(root, tools) {
  const updates = all.map((p) => p.build(root, tools)).filter(Boolean)
  return (...args) => updates.forEach((fn) => fn(...args))
}
