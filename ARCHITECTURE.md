# Architecture

## Data flow

1. **Input.** The page samples keys, touch or gamepad 20 times a second and sends `{t:'input', x, y, run, seq}`. Other actions are single messages (`use`, `chat`, `match`, `phone` and so on).
2. **Prediction.** `client/network.js` applies its own movement at once with the shared `move()` and keeps unacknowledged inputs. Between ticks it draws a throwaway step ahead.
3. **Authority.** `server/socket.js` parses each message, applies a per-connection rate limit, and hands it to `server/hub.js`, which checks its shape (`server/validate.js`) and applies it to that room's `Game` (`client/core/game.js`). The server ticks every room at 20 Hz.
4. **Snapshots.** Each player gets their own view of their room, packed by `client/core/wire.js` (unchanged fields are left out) and compressed by the WebSocket.
5. **Reconciliation and playback.** The client replays the inputs the server has not seen over its own position and fades out small corrections. Everyone else is drawn slightly in the past from a short queue (`client/core/playback.js`), 60 to 250 ms depending on how uneven the connection is.

Solo play (`?solo`, the offline file, or a server that cannot be reached) runs the same `Game` in the page, with no socket.

A dropped connection keeps the player's place for 60 seconds. A ticket from the last welcome, together with the guest cookie, gets them back in.

## Rooms

Open campuses are filled with whoever is online. Private campuses are reached only by their code. A room holds up to 50 players; the server runs up to 100 rooms (both adjustable, see [DEPLOYMENT.md](DEPLOYMENT.md)). One tile is 1.6 m; a game day is 600 seconds. Live state is in memory only: a restart clears missions and matches.

## Modules

- `client/core/`: `game.js` drives players, vehicles, missions (`missions.js`, `crew.js`, `carry.js`), story (`story.js`), summoned scooters (`summon.js`, `scooter.js`), the phone (`phone.js`), social features, characters that are not players (`npcs.js`, `npc-cast.js`, `surprises.js`), Aura and bucket list, and the mini game match (`arcade.js`, `games/`).
- `client/`: `main.js` wires the page together; `ui.js`, `phone-ui.js`, `arcade-ui.js`, `story-ui.js` and friends are the interface; `voice.js`, `audio.js`, `soundscape.js` the sound.
- `client/three/`: `view.js` (scene and camera), `boom.js` (camera arm), `grading.js` (quality presets and effects), `campus.js`, `places/` and `landmarks/` (buildings), `district.js`, `terrain.js`, `water.js`, `weather.js`, `vehicles*.js`, `people*.js`, `actors.js`, `games/` (mini game scenes).
- `server/`: `index.js` (listen), `socket.js`, `hub.js`, `static.js` and `files.js` (pages and packed files), `headers.js`, `identity.js`, `moderation.js`, `admin.js`, `voice.js`, `pages.js`, `ballot.js`, `ranking.js`, `weather.js`, `writer.js` and `store.js`.

Without WebGL 2 the game draws a flat 2D view from `client/art/`.

## Map data

`client/geo/tempe.js` is a generated snapshot in game units: OpenStreetMap footprints, paths and points, with USGS lidar heights. `tools/fetch-geo.sh` downloads the inputs and `tools/import_tempe.py` rebuilds it. `build_massing.py` measures roof tiers, `build_landscape.py` derives ground cover and trees (USGS lidar and USDA NAIP), `build_streets.py` places street furniture and parked cars, and `find_bays.py` parking bays; Python needs are in `tools/requirements.txt`. Hand-written additions (`additions.js`, `facility-plans.js`, `client/three/places/`) cover what the survey misses. Collision and routes live in `navigation.js` and `walks.js`, used by server and client alike, so a change to world data must reach both.

## Characters and animation

Player and student bodies are MakeHuman meshes packed into `client/three/people/` with movement recorded in the Microsoft Rocketbox clips (`motion-data.js`) and the rest written in code (`motion.js`, `npc-gestures.js`). `people.js` builds and dresses them, `gear.js` adds props, `actors.js` drives them. This area is being replaced; see [HANDOVER.md](HANDOVER.md). The build steps for the current meshes are in `tools/people/README.md`.

## Voice

WebRTC audio, signalled through the game socket. The server decides who may connect: players in earshot, crews and shared spaces, at most eight each (`server/voice.js`). Full volume within 2 tiles, silent beyond 12, muffled through walls. With a TURN relay configured, calls go only through it; without one, players in a call can learn each other's network address, and the voice screen says so. The game records nothing. The microphone is asked for only when a player turns voice on, and needs HTTPS or localhost.

## Persistence

JSON files in `DATA_DIR`, each written whole to a temporary file and renamed into place, every 2.5 seconds when changed and on shutdown: `guests.json` (progress, cash, Aura, wardrobe), `scores.json`, `houses.json`, `shared.json` (yaps shared as web pages), `reports.json`, `bans.json`, and `secret` (signs cookies unless `SECRET` is set). Solo progress stays in browser storage and is separate.

## Security model

- The server owns all game state; clients send intentions. Message shapes are checked before any handler runs, payloads are size-limited, and connections are rate-limited and dropped after repeated faults.
- Guests are anonymous. A signed, HttpOnly, SameSite cookie identifies a returning one; files store only digests. One guest has one live session.
- WebSocket upgrades check the origin. HTTP answers set a Content Security Policy and refuse methods and bodies the game does not use.
- Players can block and report; reports from several addresses mute for a while; an operator with `ADMIN_TOKEN` can read reports and ban. Only the host of a private campus can remove people.
- Text from players is filtered and escaped. Web pages for yaps and rankings are off to the public unless `PUBLIC_PAGES=1`.

Report a security problem privately to the repository owner, not in a public issue.

## Performance budgets

| Budget | Value | Checked by |
| --- | --- | --- |
| Server tick | 50 ms at 20 Hz | `npm run load` (read p95, p99 and over-budget ticks) |
| Snapshot traffic | compressed to under half its size | `tests/bandwidth.test.js` |
| Backlog per player | state is skipped above 256 KB unsent | `server/hub.js` |
| Render resolution | at most 1280x720 (Low) or 1920x1080 (Medium, High) | `client/three/grading.js` |
| Quality | Automatic starts High with a mouse, Medium on touch, and steps down after 8 s averaging under 48 fps | `tests/quality.test.js` |
| Loading cover | gives up after 25 s so it can never trap a player | `client/loading.js` |
| Memory | one campus tab is about 1.5 GB in software rendering | observed, not enforced |

No frame rate has been measured on a real graphics card for the current build.
