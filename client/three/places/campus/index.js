// Campus buildings modelled one by one from photographs, on surveyed outlines and roof heights.
import * as T from 'three'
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
export function build(root, { m }) {
  report.length = 0
  for (const b of buildings) {
    const k = new Campus(b.name, m)
    b.build(k, Object.fromEntries(b.ids.map((id) => [id, find(id)])))
    const o = new T.Group(); o.name = b.name; root.add(o)
    report.push(k.build(o))
  }
}
