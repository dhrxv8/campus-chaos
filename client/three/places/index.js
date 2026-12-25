// Detailed places, one file each, drawn over the measured city.
import * as bridges from './bridges.js'
import * as halls from './halls.js'
import * as greek from './greek.js'
import * as streetscape from './streetscape.js'
import * as canopy from './canopy.js'
import * as shades from './shades.js'
const all = [bridges, halls, greek, streetscape, canopy, shades]
export const owned = new Set(all.flatMap((p) => p.owns || []))
export const looks = all.flatMap((p) => p.looks || [])
export function places(root, tools) {
  const updates = all.map((p) => p.build(root, tools)).filter(Boolean)
  return (...args) => updates.forEach((fn) => fn(...args))
}
