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

## Characters

See the Characters section of [CREDITS.md](CREDITS.md) (MakeHuman CC0 meshes, Microsoft Rocketbox animation under MIT).

## Textures and images

| Asset | Source and author | Licence |
| --- | --- | --- |
| `client/assets/surfaces.jpg`, `windows.jpg`, packed into `client/three/atlas.js` by `tools/pack-assets.js` | Photo-like brick, palm bark, paving, grass and window sheets. Earlier notes call them original; no tool, photographer or terms are recorded. | Origin unknown, replace before launch |
| `client/assets/share.jpg` | Link preview picture taken from the game | Made for this game (shows the assets listed here) |
| All other textures, signs, posters, sprites and icons | Drawn in code (`client/art/`, `client/three/`, `client/ui.js`) | Made for this game |
| `client/geo/google.svg` | Google Maps logo, shown only with Google's map tiles | Google trademark, used under the Map Tiles attribution rules |
| `docs/screens/real-vs-game.jpg`, real photographs | Wikimedia Commons: Beyond My Ken, davidpinter, Cygnusloop99, w_lemay, as printed under each photo | CC BY-SA 4.0, CC BY-SA 3.0, CC BY-SA 2.0, CC BY 3.0 as printed. Keep the credits with the picture. |

## Sounds

| Asset | Source and author | Licence |
| --- | --- | --- |
| Effects, footsteps, wind, engines, scooter, arcade and phone sounds | Synthesised at run time (`client/audio.js`, `soundscape.js`, `summon-audio.js`, `arcade-audio.js`) | Made for this game |
| `client/voices/palms.js`, stereo campus ambience | No source or recipe in the repository | Origin unknown, replace before launch |

## Voices

| Asset | Source and author | Licence |
| --- | --- | --- |
| `client/voices/casey.js`, `drew.js`, `moonwalk.js`, `riley.js` (NPC lines) | Described as four generated voices. The service, voice names and terms are not recorded. | Origin unknown, replace before launch |
| Lines without a recording | The speech voices on the player's own device | Not shipped |
| Player voice chat | Live between players, never recorded by the game | Not an asset |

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
| Hand-measured buildings and street furniture (`client/geo/additions.js`, plans, `client/three/places/`) | Made for this game from the sources above and published photographs listed in `docs/`. No photograph is shipped in the game. | Made for this game |

## Film

| Asset | Source and author | Licence |
| --- | --- | --- |
| `client/assets/arrival.mp4`, picture | Rendered from the game's own scenes with `cinematic/` | Made for this game; map data © OpenStreetMap contributors (ODbL) |
| `client/assets/arrival.mp4`, sound | Described as the project's own synthesised score (`cinematic/gameaudio/`). The file cannot be proven to match those scripts, and any recorded voices in it share the unknown origin above. | Confirm before launch |
