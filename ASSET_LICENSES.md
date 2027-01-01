# Campus Chaos assets

## Campus data

| File | Source | Author | Licence |
| --- | --- | --- | --- |
| `client/geo/infill.js` (building outlines) | [Microsoft ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), Overture Maps release 2026-12-16 | Microsoft | ODbL 1.0 |
| `client/geo/infill.js` (building heights) | [USGS 3DEP lidar](https://registry.opendata.aws/usgs-lidar/), 2020–21 | US Geological Survey | Public domain |

## Sound

Every sound in the game, where it comes from and what it may be used for. Art, map data and software are listed in [CREDITS.md](CREDITS.md).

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

### Recordings: source not recorded yet
These were already in the repository. All five arrived in one commit, e669a3e (2026-12-29), and nothing in that commit or anywhere else in the project says who or what made them, or under which licence. Whoever added them needs to answer this before a public release: a person's voice needs their permission, and a generated voice needs the generator's terms to allow it. The files are MP3 (mono, 24 kHz) stored as text.

| What | File | Source and licence |
|---|---|---|
| Spoken takes, four voices (56 lines) | `client/voices/riley.js`, `drew.js`, `casey.js`, `moonwalk.js` | Not recorded |
| Campus ambience with palms | `client/voices/palms.js` | Not recorded |

Lines without a take are read by the browser's own speech voice for named characters, which ships with the player's device.
