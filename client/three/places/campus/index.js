// Campus buildings modelled one by one from photographs, on surveyed outlines and roof heights.
import * as T from 'three'
import { LAWN } from '../../../core/config.js'
import { find } from '../halls-kit.js'
import { Campus } from './kit.js'
import { buildings as main } from './old-main.js'
import { buildings as south } from './south.js'
import { buildings as science } from './science.js'
import { buildings as arts } from './arts.js'
import { buildings as courts } from './courts.js'
import { buildings as library } from './hayden.js'
import { buildings as mall } from './mall.js'
import { buildings as edges } from './edges.js'
import { buildings as dorms } from './dorms.js'
import { buildings as town } from './town.js'
import { buildings as more } from './town2.js'
import { buildings as apache } from './apache.js'
import { buildings as novus } from './novus.js'
import { buildings as support } from './support.js'
import { buildings as college } from './college-avenue.js'
import { buildings as pavilions } from './pavilions.js'
import { buildings as stands } from './stands.js'
import { buildings as athletics } from './athletics.js'
import { buildings as mill } from './mill.js'
import { buildings as flats } from './flats.js'
export const buildings = [...main, ...library, ...mall, ...courts, ...edges, ...town, ...more, ...mill, ...flats, ...apache, ...athletics, ...stands, ...novus, ...pavilions, ...college, ...support, ...south, ...science, ...arts, ...dorms]
// OSM building ids drawn here. blocks() skips them.
export const owns = buildings.flatMap((b) => b.ids)
export const looks = []
export const report = []
// Whether every corner of a building is further than `reach` map units from the lawn.
const beyondReach = (b, reach) => {
  let near = Infinity
  for (const id of b.ids) for (const [, rings] of find(id)) for (const [x, z] of rings[0]) near = Math.min(near, Math.hypot(x - LAWN.x, z - LAWN.y))
  return near > reach && near < Infinity
}
export function build(root, { m, reach, rest }) {
  report.length = 0
  const make = (b, into) => {
    const k = new Campus(b.name, m)
    b.build(k, Object.fromEntries(b.ids.map((id) => [id, find(id)])))
    const o = new T.Group(); o.name = b.name; into.add(o)
    report.push(k.build(o))
  }
  // With a reach given, what cannot be seen from the start is left in `rest` for later (later.js).
  for (const b of buildings) {
    if (reach && beyondReach(b, reach)) rest.push((into) => make(b, into))
    else make(b, root)
  }
}
