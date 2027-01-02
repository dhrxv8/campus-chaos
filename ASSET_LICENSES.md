# Campus Chaos assets

## People and animation

Every body and every recorded movement comes from [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), Copyright (c) 2020 Microsoft, under the MIT licence. The licence text is in [ROCKETBOX-LICENSE.md](client/three/people/ROCKETBOX-LICENSE.md). Hats, glasses, bags, poses for riding and emotes, and the recolouring are original project work (`client/three/gear.js`, `motion.js`, `people.js`). `tools/people` rebuilds the files from the originals.

| File | Source avatar | Author | Licence |
| --- | --- | --- | --- |
| `client/three/people/b_m04.js` | `Assets/Avatars/Adults/Male_Adult_04` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m01.js` | `Assets/Avatars/Adults/Male_Adult_01` | Microsoft Rocketbox | MIT |
| `client/three/people/b_sm04.js` | `Assets/Avatars/Professions/Sports_Male_04` | Microsoft Rocketbox | MIT |
| `client/three/people/b_f12.js` | `Assets/Avatars/Adults/Female_Adult_12` | Microsoft Rocketbox | MIT |
| `client/three/people/b_f05.js` | `Assets/Avatars/Adults/Female_Adult_05` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m17.js` | `Assets/Avatars/Adults/Male_Adult_17` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m03.js` | `Assets/Avatars/Adults/Male_Adult_03` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m06.js` | `Assets/Avatars/Adults/Male_Adult_06` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m09.js` | `Assets/Avatars/Adults/Male_Adult_09` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m10.js` | `Assets/Avatars/Adults/Male_Adult_10` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m12.js` | `Assets/Avatars/Adults/Male_Adult_12` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m16.js` | `Assets/Avatars/Adults/Male_Adult_16` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m18.js` | `Assets/Avatars/Adults/Male_Adult_18` | Microsoft Rocketbox | MIT |
| `client/three/people/b_m20.js` | `Assets/Avatars/Adults/Male_Adult_20` | Microsoft Rocketbox | MIT |
| `client/three/people/b_f01.js` | `Assets/Avatars/Adults/Female_Adult_01` | Microsoft Rocketbox | MIT |
| `client/three/people/b_f03.js` | `Assets/Avatars/Adults/Female_Adult_03` | Microsoft Rocketbox | MIT |
| `client/three/people/b_f06.js` | `Assets/Avatars/Adults/Female_Adult_06` | Microsoft Rocketbox | MIT |
| `client/three/people/b_f08.js` | `Assets/Avatars/Adults/Female_Adult_08` | Microsoft Rocketbox | MIT |
| `client/three/people/b_bf01.js` | `Assets/Avatars/Professions/Business_Female_01` | Microsoft Rocketbox | MIT |
| `client/three/people/b_md01.js` | `Assets/Avatars/Professions/Medical_Female_01` | Microsoft Rocketbox | MIT |
| `client/three/people/b_fp02.js` | `Assets/Avatars/Adults/Female_Party_02` | Microsoft Rocketbox | MIT |
| `client/three/people/b_sf02.js` | `Assets/Avatars/Professions/Sports_Female_02` | Microsoft Rocketbox | MIT |
| `client/three/people/b_sec.js` | `Assets/Avatars/Professions/Security_Male_01` | Microsoft Rocketbox | MIT |
| `client/three/people/motion-data.js` | `Assets/Animations` (recorded clips, retargeted) | Microsoft Rocketbox | MIT |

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
