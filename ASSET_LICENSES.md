# Asset licences

Every non-code asset the game or its documents ship, with where it came from. "Made for this game" means the code that draws or synthesises it is in this repository. **Origin unknown, replace before launch** means the repository cannot prove who made it or under what terms.

Software libraries and the credits shown to players are in [CREDITS.md](CREDITS.md).

## Open items before launch

| Asset | Problem |
| --- | --- |
| `client/assets/surfaces.jpg`, `windows.jpg` (also embedded in `client/three/atlas.js`) | Origin unknown, replace before launch. |
| Recorded voices, `client/voices/{casey,drew,moonwalk,riley}.js` | Origin unknown, replace before launch. |
| Campus ambience, `client/voices/palms.js` | Origin unknown, replace before launch. |
| Sound track of `client/assets/arrival.mp4` | Not proven; see Film. |
| Trailer music | A commercial song with no cleared rights. Never publish a trailer with it. The song itself is not in the repository. |
| The game's own code and art | No licence chosen. `LICENSE-THREE.txt` covers three.js only. |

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

## Textures and images

| Asset | Source and author | Licence |
| --- | --- | --- |
| `client/assets/surfaces.jpg`, `windows.jpg`, packed into `client/three/atlas.js` by `tools/pack-assets.js` | Photo-like brick, palm bark, paving, grass and window sheets. Earlier notes call them original; no tool, photographer or terms are recorded. | Origin unknown, replace before launch |
| `client/assets/share.jpg` | Link preview picture taken from the game | Made for this game (shows the assets listed here) |
| All other textures, signs, posters, sprites and icons | Drawn in code (`client/art/`, `client/three/`, `client/ui.js`) | Made for this game |
| `client/geo/google.svg` | Google Maps logo, shown only with Google's map tiles | Google trademark, used under the Map Tiles attribution rules |
| `docs/screens/real-vs-game.jpg`, real photographs | Wikimedia Commons: Beyond My Ken, davidpinter, Cygnusloop99, w_lemay, as printed under each photo | CC BY-SA 4.0, CC BY-SA 3.0, CC BY-SA 2.0, CC BY 3.0 as printed. Keep the credits with the picture. |

## Sounds and voices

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
| Campus ambience with palms | `client/palm-loop.js` |

### Spoken takes made with a voice model
| What | File | Source and licence |
|---|---|---|
| 56 lines in four voices, MP3 (mono, 24 kHz) stored as text | `client/voices/kokoro/*.js` | Generated from the game's own captions by `tools/make-voices.py` with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), using its preset voices `af_heart`, `am_michael`, `af_bella` and `am_eric`. The model itself is not shipped. |

### Recordings with undocumented sources
The game no longer plays these: the takes above and `client/palm-loop.js` replace them. They are kept so they can be switched back on in `client/voices/set.js` if their source turns up. All five arrived in one commit, e669a3e (2026-12-29), and nothing in that commit or anywhere else in the project says who or what made them, or under which licence. Before public release, document the source, any required performer permissions and any applicable generator terms, or delete them. The files are MP3 stored as text.

| What | File | Source and licence |
|---|---|---|
| Spoken takes, four voices (56 lines) | `client/voices/riley.js`, `drew.js`, `casey.js`, `moonwalk.js` | Not recorded |
| Campus ambience with palms | `client/voices/palms.js` | Not recorded |

Lines without a take are read by the browser's own speech voice for named characters, which ships with the player's device.

Player voice chat is live between players and never recorded by the game.

## Fonts

| Asset | Source and author | Licence |
| --- | --- | --- |
| Game interface | Fonts already on the player's device (CSS font lists). No font file is shipped. | Not shipped |
| Title lettering | Drawn as paths in `client/art/` and `cinematic/title/` | Made for this game |
| Captions and typography in rendered films | macOS system fonts (Avenir Next) | Apple's licence for system fonts; confirm it covers the intended release |

## Map data

| Asset | Source and author | Licence |
| --- | --- | --- |
| Footprints, roads, paths, names and points (`client/geo/tempe.js`, `streets-data.js` and derived files) | © OpenStreetMap contributors | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/): keep the on-screen credit, and share adapted databases under the same licence |
| Ground height, roof heights, tree positions | USGS 3DEP (survey AZ_MaricopaPinal_1_2020) | US public domain |
| Ground cover | Derived from USDA NAIP 2025 aerial photography; the photo is not shipped | US public domain |
| Height datum | NOAA GEOID18 | US public domain |
| Building names and approximate centres, `Tempe-Landmarks.csv` | ASU facilities directory, and OpenStreetMap per row | OpenStreetMap rows: ODbL. The facilities directory states no licence here: confirm before launch |
| Weather | US National Weather Service, fetched live | US public domain |
| Infill building outlines (`client/geo/infill.js`) | [Microsoft ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), Overture Maps release 2026-12-16 | ODbL 1.0 |
| Infill building heights | USGS 3DEP lidar, 2020-21 | US public domain |
| Infill review and corrected roof bounds | USDA NAIP, June 7, 2025, compared by eye and not shipped | US public domain |
| Hand-measured buildings and street furniture (`client/geo/additions.js`, plans, `client/three/places/`) | Made for this game from the sources above and published photographs listed in `docs/`. No photograph is shipped in the game. | Made for this game |

## Film

| Asset | Source and author | Licence |
| --- | --- | --- |
| `client/assets/arrival.mp4`, picture | Rendered from the game's own scenes with `cinematic/` | Made for this game; map data © OpenStreetMap contributors (ODbL) |
| `client/assets/arrival.mp4`, sound | Described as the project's own synthesised score (`cinematic/gameaudio/`). The file cannot be proven to match those scripts, and any recorded voices in it share the unknown origin above. | Confirm before launch |
