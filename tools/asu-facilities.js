// Cross-check the ASU point export against the actual runtime geometry, including the
// extra buildings appended after the original map export. Run with tools/campus-check.js.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { models } from './kit-models.js'
import { facilities } from '../client/geo/facilities.js'
import { geo } from '../client/geo/tempe.js'
import { contains, blocked, elevation } from '../client/geo/navigation.js'
import { sites } from '../client/core/world.js'
import { owned } from '../client/three/places/index.js'
import { deckAt } from '../client/three/places/bridges.js'

const landmarks = new Map([
  [15635252, 'Mountain America Stadium'],
  [28753079, 'Desert Financial Arena'],
  [30407398, 'ASU Gammage'],
])
const byId = new Map(models.flatMap((m) => m.ids.map((id) => [id, m])))
// With concave or shared plans, the centre may land in an arcade, a court or even a neighbouring building.
// Only these specific pins may sit outside a building polygon. The maximum offset is in map units.
const offsets = {
  ACACI: [30407994, 1],
  ACHAL: [12347002, 1],
  PABLO: [71887, 2],
  PVE: [3444657, 2],
  PVW: [3444658, 2],
  PBS: [900000040, 2.7],
  VDSTC: [900000051, 3.6],
}
// Guard against quietly changing the association to an adjoining building during later map work.
const required = {
  190: 900000060,
  MASH: 1327767001,
  PS9: 1327767000,
  UGB: 1123220741,
  ALBER: 30421182,
  WTC: 30420695,
  RFPF: 30420690,
  HLMK: 544817159,
  X62: 900000053,
  INTDSA144: 900000056,
  MSHAL127: 900000057,
  SCOB227: 900000058,
  PSC208: 900000059,
  STADS: 15635252,
  stadium: 15635252,
  gammage: 30407398,
  DFA: 28753079,
}
function edgeDistance(x, z, ring) {
  return Math.min(
    ...ring.map(([a, b], i) => {
      const [u, v] = ring[(i + 1) % ring.length],
        dx = u - a,
        dz = v - b
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
      return Math.hypot(x - a - t * dx, z - b - t * dz)
    }),
  )
}
function facility(key, [x, z]) {
  const site = sites[key]
  assert.ok(site && !blocked(site), 'Missing or blocked destination ' + key)
  const name = site.name
  if (key === 'UTN') return { key, name, model: 'University tunnels', detail: 'Below grade, map pin only' }
  if (key === 'X96') {
    assert.ok(deckAt(x, z)?.y > elevation(x, z))
    return { key, name, model: 'University Drive bridge', detail: 'Walkable deck' }
  }
  if (key === 'RP02') {
    assert.ok(elevation(x, z) < 0 && byId.has(230588068))
    return { key, name, model: 'Brickyard parking ramp', detail: 'Entrance only' }
  }
  if (key === 'VDSDM') {
    assert.ok(owned.has(256986557) && blocked({ x: 1102.2, y: 1505.2 }))
    return { key, name, model: 'Vista del Sol gold dome', detail: 'Open shelter' }
  }
  const [wanted, limit] = offsets[key] || [required[key], 0]
  const row = geo.buildings.find(
    ([id, rings]) => (wanted === undefined || wanted === id) && (contains(x, z, rings) || (limit && edgeDistance(x, z, rings[0]) <= limit)),
  )
  assert.ok(row, 'No footprint for ' + key)
  const [id, , , label] = row,
    b = byId.get(id)
  assert.ok(landmarks.has(id) || owned.has(id), 'Generic building at ' + key)
  const model = landmarks.get(id) || b?.name || (/^(MSHAL|VBHAL|ACHAL)$/.test(key) ? 'Hassayampa Academic Village' : label) || name
  const detail = b?.match === 'approximate' ? 'Approximate' : landmarks.has(id) ? 'Landmark' : b ? 'Custom exterior' : 'Residence complex'
  return { key, name, id, model, detail }
}
export const records = Object.entries(facilities).map(([key, point]) => facility(key, point))
export const facilityIds = new Set(records.map((r) => r.id).filter(Boolean))
export const modelFor = (id) => byId.get(id)
export function writeFacilities() {
  const outside = records.filter((r) => !r.id),
    approx = records.filter((r) => r.detail === 'Approximate')
  const lines = records.map((r) => '| ' + [r.key, r.name, r.model, r.id || '—', r.detail].join(' | ') + ' |')
  writeFileSync(
    'docs/ASU-FACILITIES.md',
    `# Tempe campus facilities

This register covers the ${records.length} entries in the game's [ASU UniversityFacilities](https://gis.m.asu.edu/server/rest/services/FDM/UniversityFacilities/MapServer/0) point export.
${records.length - outside.length} have dedicated building or landmark geometry. A single complex may cover several entries.
The remaining four are a walkable bridge, an open dome, a garage ramp and the underground tunnel network. The tunnels have a map pin only.

The register checks each marker for obstructions and compares the campus coordinate to the footprint or a documented offset. The walking test follows the gold line from spawn and Old Main lawn to each marker using the game’s movement and collision rules.
The model register flags ${approx.length} entries as approximate. Other entries can also have inferred details.
These checks establish coverage. They cannot verify individual windows, hidden walls or changes since the aerial survey.
See [exterior checks](CAMPUS-CHECK.md) and [model references](BUILDINGS.md) for evidence and limitations.

## Survey notes

- The base uses the June 2025 USDA NAIP aerial and Maricopa 2020–21 USGS 3DEP points. Building heights use metres relative to a datum of 355 m. Newer buildings use the newer plan, photographs and published descriptions.
- The [district utility plant](https://cfo.asu.edu/tempe-district-utility-plant) has a distinct footprint from the Mill Avenue residence hall. The [Helmick Center](https://tours.asu.edu/tempe/paul-helmick-center) was formerly College Avenue Commons.
- [University Gateway](https://tours.asu.edu/tempe/gateway) and the [Mill Avenue garage](https://www.dfdg.com/our-work/project/asu-mill-avenue-parking-garage) have separate approaches from Mill Avenue and 10th Street. The [residence hall](https://tours.asu.edu/tempe/new-residence-hall) is across the garage from Gateway.
- [Vista del Sol](https://housing.asu.edu/housing-communities/residential-colleges/vista-del-sol) has several wings. Window groupings on B, C, F and H are inferred from the available views and measured heights.
- All four [outdoor classrooms](https://news.asu.edu/20201103-sun-devil-life-asu-herberger-institute-outdoor-trumpet-opera-classes-covid) use the measured white roof bays. Furniture locations are inferred. [Skyspace](https://cfo.asu.edu/skyspace) has a clear central aperture.
- [Brickyard parking](https://venus.sod.asu.edu/roboticscamp/directions.html) follows the surveyed drop on Myrtle Avenue. Parking levels and building interiors are outside this exterior model.
- Run \`node tools/campus-check.js\` to reproduce the pin checks and rebuild both registers. Run \`node tools/walk-campus.js\` to verify the routes. Append building keys to check more origins. Run \`node tools/check-roofs.js SURVEY_DIR\` to compare the model roofs with the survey. Separate solar meshes, open roofs, construction and trees can affect the roof differences.

| Game key | Destination | Model | Footprint ID | Coverage |
| --- | --- | --- | --- | --- |
${lines.join('\n')}
`,
  )
  console.log(records.length, 'ASU destinations checked,', approx.length, 'flagged approximate')
}
