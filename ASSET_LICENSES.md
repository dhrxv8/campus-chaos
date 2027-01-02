# Campus Chaos assets

## People and animation

| Material | Source | Terms |
| --- | --- | --- |
| Student meshes, clothes, shoes, hair and skin inputs | [MakeHuman](http://www.makehumancommunity.org/) and community packs identified in [CREDITS.md](CREDITS.md), processed in `tools/people` | CC0 as recorded in the project credits. Retain upstream pack records for release review. |
| Motion clips | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | MIT, see the [included licence](client/three/people/ROCKETBOX-LICENSE.md) |
| Character fitting, expressions, hand poses, clothing details and the [cast](docs/screens/students.jpg) and [bench](docs/screens/bench.jpg) renders | Original project work on the existing rigs | No new external assets in this pass |

## Campus data

| File | Source | Author | Licence |
| --- | --- | --- | --- |
| Base map and `client/geo/doors.js` | [OpenStreetMap](https://www.openstreetmap.org/copyright) | OpenStreetMap contributors | ODbL 1.0 |
| Infill review and corrected roof bounds | [USDA NAIP](https://planetarycomputer.microsoft.com/dataset/naip), June 7, 2025 | USDA | Public domain imagery used for comparison. The underlying footprint data remain ODbL. |
| Terrain heights | [USGS 3DEP](https://registry.opendata.aws/usgs-lidar/) | US Geological Survey | Public domain |
| `client/geo/infill.js` (building outlines) | [Microsoft ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), Overture Maps release 2026-12-16 | Microsoft | ODbL 1.0 |
| `client/geo/infill.js` (building heights) | [USGS 3DEP lidar](https://registry.opendata.aws/usgs-lidar/), 2020–21 | US Geological Survey | Public domain |

The [campus review](QA_REPORT.md#campus-photo-review) links to photographs used for visual comparison. No pixels from those photos were included in the new models or render. See [CREDITS.md](CREDITS.md) for software licences and the weather source.

## Sound

The table covers sound generated in code. The recordings below still need source and rights documentation.

### Made in code for this game
No recordings and no outside material. The code is the asset, so it carries the repository's own terms.

| What | File |
|---|---|
| Footsteps on every ground and floor, light rail and bike bells, doors, birds, cups, pages and keys, planes, cicadas, crickets, wind, rain, fountain, crowd murmur, street hum, room tone, passing wheels | `client/sound-kit.js` |
| Short noises for lines with no recording (huh, laugh, gasp, oof, hm) | `client/dialogue-sounds.js` |
| Title and party tune, written for this game | `client/soundtrack.js` |
| Scooter and vehicle engines, beeps, radio stations, the shush, the fall whistle | `client/audio.js` |
| Scooter delivery | `client/summon-audio.js` |
| Mini game sounds | `client/arcade-audio.js` |

### Recordings with undocumented sources
These were already in the repository. All five arrived in one commit, e669a3e (2026-12-29), and nothing in that commit or anywhere else in the project says who or what made them, or under which licence. Before public release, document the source, any required performer permissions and any applicable generator terms, or replace the material. The files are MP3 (mono, 24 kHz) stored as text.

| What | File | Source and licence |
|---|---|---|
| Spoken takes, four voices (56 lines) | `client/voices/riley.js`, `drew.js`, `casey.js`, `moonwalk.js` | Not recorded |
| Campus ambience with palms | `client/voices/palms.js` | Not recorded |

Lines without a take are read by the browser's own speech voice for named characters, which ships with the player's device.
