# Asset licences

Every sound in the game, where it comes from and what it may be used for. Art, map data and software are listed in [CREDITS.md](CREDITS.md).

## Made in code for this game
No recordings and no outside material. The code is the asset, so it carries the repository's own terms.

| What | File |
|---|---|
| Footsteps on every ground and floor, light rail and bike bells, doors, birds, cups, pages and keys, planes, cicadas, crickets, wind, rain, fountain, crowd murmur, street hum, room tone, passing wheels | `client/sound-kit.js` |
| Short noises for lines with no recording (huh, laugh, gasp, oof, hm) | `client/dialogue-sounds.js` |
| Title and party tune, written for this game | `client/soundtrack.js` |
| Scooter and vehicle engines, beeps, radio stations, the shush, the fall whistle | `client/audio.js` |
| Scooter delivery | `client/summon-audio.js` |
| Mini game sounds | `client/arcade-audio.js` |

## Recordings: source not recorded yet
These were already in the repository. Nothing in it says who or what made them, or under which licence, so check this before a public release. The files are MP3 audio stored as text.

| What | File | Source and licence |
|---|---|---|
| Spoken takes, four voices (56 lines) | `client/voices/riley.js`, `drew.js`, `casey.js`, `moonwalk.js` | Not recorded |
| Campus ambience with palms | `client/voices/palms.js` | Not recorded |

Lines without a take are read by the browser's own speech voice for named characters, which ships with the player's device.
