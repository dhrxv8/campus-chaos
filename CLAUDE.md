# Working on Campus Chaos

A Three.js multiplayer browser game of a believable Tempe campus. Plain ES modules, no framework, no bundler for the online game. Node 22, one `ws` server, 20 Hz authoritative rooms.

Read [HANDOVER.md](HANDOVER.md) for where the project stands and [ARCHITECTURE.md](ARCHITECTURE.md) for how it fits together.

## Run, test, build

```sh
npm ci
npm run dev            # http://localhost:3210 ; add ?solo to play without a server
npm test               # unit tests: node --test tests/*.test.js
npm run check          # every script parses
npm run test:browser   # every browser check, two at a time, muted
npm run smoke          # build Tempe-Simulator.html (offline solo) and test it
node tests/sound-browser.js   # levels of every sound, rendered offline
BUDGET=1 node tests/budget.test.js   # draw calls and triangles of fixed cameras
node tests/measure.js medium high    # the same over many frames in the real page
node tests/studio/people.js jobs.json   # pictures of students in any pose, see the file's header
node tests/staging-probe.js   # the production entry point on a temporary port
npm run load -- 100 360       # simulation and serialisation cost
```

- While working, run only what your change touches: `node --test tests/<name>.test.js`.
- `npm run test:browser -- pool golf` runs the checks whose names contain those words. `BROWSERS=1` on a small machine, `PLAYWRIGHT_CHROMIUM=/path` for an installed Chromium, `LIMIT=900` seconds per check. Logs and pictures go to `test-results/`.
- The client needs no build step. Restart the server after changing shared world data; reload the page after client changes.
- On a machine with 8 GB run one heavy job at a time.

## Creative direction

Build a believable Tempe campus with realistic, fictional adult students. The jokes come from dialogue, situations and wardrobe, never from cartoon proportions. Keep the measured plan: change a façade, furniture or a route only where there is evidence. The six playable characters keep their personalities. People arrive gradually, never as a crowd at once, and a few are always passing by. Vaping appears only as a joke about the trend, cup pong is alcohol-free, and Greek organisations are invented.

Bodies are photo-textured scans in `client/three/people/`, each with three levels of detail and one shared skeleton. After any change to them look at hands, shoes, hair and face close up, by day and by night, and at sitting, riding and every emote.

## Where things are

| Path | What |
| --- | --- |
| `client/core/` | The simulation and rules. Runs in the server and in solo play in the browser. |
| `client/core/games/` | Mini game rules ([how to add one](client/core/games/README.md)). |
| `client/geo/` | Map data, terrain, collision and walking routes. Shared by both sides. |
| `client/three/` | Everything drawn. `client/*.js` is the interface, sound and networking. |
| `server/` | HTTP, WebSocket, rooms, saves, voice signalling, moderation. |
| `tests/` | `*.test.js` unit tests; `*-browser.js` and `*-live.js` browser checks. |
| `tools/` | Builds map data, character meshes and packed assets. |
| `cinematic/` | Renders the film and trailers. Not needed to play. |
| `docs/` | Facility notes, building references, playtest guide. |

## Conventions

- **One simulation.** Rules belong in `client/core/` so the server and solo play behave the same. No DOM or Node APIs there. The server is the authority; the client only predicts its own movement and replays what it is told.
- **Wire format.** Snapshots are packed by `client/core/wire.js`. A new public actor field goes in `fields`, a slow-changing state key in `cached`, and `pack` and `unpack` must stay in step. The order of character looks in `client/core/story.js` is stored in saves: append, never reorder.
- **New client message.** Add its type and every field's check to `server/validate.js` first, then handle it. Trust nothing: check turn, phase, type, `Number.isFinite`, and clamp.
- **Code style.** Two spaces, single quotes, no semicolons, short modules, comments that say why. Match the file you are in.
- **Text shown to players** goes through `escape` before it becomes HTML.
- **No new runtime dependencies** without asking. The server ships `ws`, `three` and `3d-tiles-renderer`.
- **Tests.** A fix comes with a check where one is possible. Change a test only when it describes old behaviour. Never weaken, skip or delete a check to make it pass.

## Testing pitfalls

- Browsers are always muted (`--mute-audio`, and `?muted` in the address).
- Machines without a graphics card are supported: `tests/no-gpu.js` skips painting except while a picture is taken, so frame rates measured there mean nothing. `PAINT=1` paints anyway.
- The game takes no keys until the loading cover (`#loading`) is hidden. Wait for that, not for the room code.
- Scripts are served under `/v/<build>/`. To reach the page's own module from a test, import from the address of `main.js`, not from `/core/...`.
- The pool, golf and hoops checks share one lock, `/tmp/campus-chaos-browser.lock`.

## Rules that do not bend

- No ASU logos, marks or official colours used as branding. The footer says the project is unofficial.
- No real people: every character is invented, and the phone cannot call anyone real.
- Every asset needs a source and licence in [ASSET_LICENSES.md](ASSET_LICENSES.md). OpenStreetMap credit stays on screen.
- Do not publish a trailer with the commercial song the trailer scripts use.
- Keep secrets and player data out of Git. The repository is public: no personal details, local paths or exploit details in it.
- Never force-push.
- No public deploy without the owner's explicit OK ([DEPLOYMENT.md](DEPLOYMENT.md)).
