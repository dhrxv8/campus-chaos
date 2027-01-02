# Deploying Campus Chaos

**Nothing is deployed.** There is no public server, and a public deploy needs the owner's explicit OK first. This file is the plan and the checklist for that day. Provider prices and limits quoted below were recorded when this was written; check them again before spending anything.

Before any public release also settle these, which hosting does not solve:

- The trailer scripts in `cinematic/` use a commercial song whose rights have not been cleared. No trailer may be published with it.
- Assets marked "origin unknown" in [ASSET_LICENSES.md](ASSET_LICENSES.md) must be replaced or cleared.
- The game's own code has no licence file. GitHub labels the repository MIT only because of `LICENSE-THREE.txt`, which is the licence of three.js. A proposal, for the owner to decide: add a `LICENSE` for the game's own code (MIT if others may reuse it, otherwise a short "all rights reserved" notice), and move the third-party text to a `licenses/` folder so the label is not misleading.

Run the game as one Render Node web service in Oregon for the initial Tempe playtest. The Node process serves the game and accepts the browser’s `/play` WebSocket on the same hostname. It also runs the room simulation and writes guest saves. Render terminates HTTPS and WSS at its edge and assigns the port the Node process listens on. [Render web services](https://render.com/docs/web-services) · [Render WebSockets](https://render.com/docs/websocket)

## Preview and persistent beta

- **Free preview.** Use a separate service and share its URL with a small test group. The existing [`render.yaml`](render.yaml) describes a free preview. For a manually promoted preview, set Auto-Deploy to Off in Render. A free service spins down after 15 idle minutes and may take about a minute to wake. Local saves are lost on spin-down, restart or redeploy. Tell testers that preview progress is temporary. The preview URL is reachable by anyone who has it. Check included build minutes and outbound bandwidth since excess usage can incur charges in a billed workspace. [Render free instances](https://render.com/docs/free)
- **Persistent beta.** With a budget approved, use a separate service with one paid instance and an attached disk at `/var/data`. The smallest paid web instance is listed at $7/month and a 1 GB disk at $0.25/month, for an estimated base of $7.25/month before bandwidth, a domain or a voice relay. Validate that size under the expected player load before opening the link widely. [Render pricing](https://render.com/pricing) · [Render persistent disks](https://render.com/docs/disks)

## Service settings

From **New → Web Service**, link the GitHub repository and the branch that contains the reviewed release commit. Select the Node runtime and use the repository root.

| Setting | Value |
| --- | --- |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check path | `/health` |
| Auto-Deploy | Off for manually promoted releases |
| `NODE_VERSION` | `22`, matching [`.nvmrc`](.nvmrc) and GitHub checks |
| `NODE_ENV` | `production` |
| `HOST` and `PORT` | `HOST=0.0.0.0` and the Render-assigned `PORT` |
| `ALLOWED_ORIGINS` | Exact browser HTTPS origin, such as `https://campus-chaos-staging.onrender.com`. For multiple origins, use a comma-separated list with no spaces or trailing slashes. |
| `DATA_DIR` | `/var/data` on the persistent beta, matching its disk mount. The free preview can use its default `./data` directory. |

Leave `TLS_CERT` and `TLS_KEY` unset behind Render. Keep `PUBLIC_PAGES` unset for the first playtest so `/yap` and `/rankings` stay off the public web. Leave `GOOGLE_MAPS_API_KEY` unset to use the bundled map. Use one canonical HTTPS URL for the beta because the anonymous guest cookie belongs to that hostname. [Render Node versions](https://render.com/docs/node-version) · [Render health checks](https://render.com/docs/health-checks)

## Environment variables

All are optional on a single local machine. [`.env.example`](.env.example) shows the common ones; `npm run dev` reads `.env`, `npm start` does not.

| Variable | Default | What it does |
| --- | --- | --- |
| `HOST`, `PORT` | `127.0.0.1`, `3210` | Where the server listens. |
| `TLS_KEY`, `TLS_CERT` | none | Serve HTTPS directly. Set both or neither. Leave unset behind a proxy that terminates TLS. |
| `DATA_DIR` | `./data` | Saves, reports, bans and the cookie key. Put it on persistent storage. |
| `SECRET` | made once in `DATA_DIR/secret` | Signs guest cookies. Changing it makes every returning player a new guest. Set it to a long random value in production, and keep it out of Git. |
| `ADMIN_TOKEN` | none | Turns on the moderation routes. At least 16 characters. |
| `ALLOWED_ORIGINS` | same host only | Comma-separated browser origins allowed to open the WebSocket. |
| `TRUST_PROXY` | 1 hop from a private network, else 0 | How many proxies append to `X-Forwarded-For`. Wrong values let players share or fake an address for limits and bans. |
| `PUBLIC_URL` | empty | The public address, used for the picture in link previews. |
| `PUBLIC_PAGES` | off | `1` opens `/yap` and `/rankings` to everyone. Otherwise they answer only on the server itself. |
| `TURN_URLS`, `TURN_SECRET` | none | Voice relay with shared-secret credentials (coturn's `use-auth-secret`). |
| `STUN_URL` | a public Google STUN server | Used for voice. |
| `GOOGLE_MAPS_API_KEY`, `TILES_HEIGHT_OFFSET` | none | Optional Google 3D Tiles. The key is visible to browsers, so restrict it. |
| `WEATHER` | live US National Weather Service | `off` disables the outbound request. |
| `MAX_ROOMS`, `ROOMS_PER_ADDRESS` | 100, 6 | Limits on open campuses. |
| `MAX_GUESTS`, `GUESTS_PER_ADDRESS` | 20000, 60 an hour | Limits on stored saves and new guests. |
| `NODE_ENV` | none | `production` marks the guest cookie `Secure`. |

## Health check

`GET /health` answers `200` with the text `ok` once the process is listening. It says nothing about rooms or disk writes, so also watch the log for `write failed`.

## Saves, rooms and voice

- Keep everything in `DATA_DIR` (`guests.json`, `scores.json`, `houses.json`, `shared.json`, `reports.json`, `bans.json`, `secret`) on the persistent disk and out of Git. Test a save and restart using the same browser profile. Clearing cookies or changing hostnames starts a new anonymous guest. The server flushes saves periodically and on `SIGTERM`. A hard crash can lose changes since the last flush.
- Live room, mission, match and call state is held in process memory. Render stops the old instance before starting the replacement when a disk is attached. Schedule the brief outage and expect active WebSockets to reconnect. The game can reopen a private campus code for returning clients, with a fresh simulation. Horizontal scaling would require shared durable storage and coordinated room placement and recovery. [Render disk limitations](https://render.com/docs/disks#disk-limitations-and-considerations) · [Render WebSocket reconnects](https://render.com/docs/websocket#client-side-reconnects)
- The game uses WebSockets for voice signaling and WebRTC for the audio. Without a relay, calls are direct and players in a call can learn each other's network address; the voice screen says so. With a relay set, calls go only through it. The default STUN service enables some direct calls. For wider public voice support, use a separate TURN service compatible with the game’s shared-secret credentials, such as coturn. Configure `TURN_URLS` for UDP and a TLS/TCP fallback and set `TURN_SECRET` in Render’s environment settings and on the relay. The Node server sends short-lived credentials to players who enable voice. Verify relay use on two different networks, including a restrictive network, and monitor relay bandwidth. [coturn configuration](https://github.com/coturn/coturn/blob/master/README.turnserver)

## Moderation

Reports are kept in `reports.json` in `DATA_DIR` (the newest 500), with the reported player's key and their last few lines. Reports from three different addresses within an hour stop that player talking or posting for half an hour.

Bans are kept in `bans.json`. To manage them, set `ADMIN_TOKEN` to a long random value and use it over HTTPS. Without the token the admin routes do not exist.

```sh
curl -H "Authorization: Bearer $ADMIN_TOKEN" https://<host>/admin/reports
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" "https://<host>/admin/ban?key=<key>&note=<why>"
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" "https://<host>/admin/unban?key=<key>"
```

A key is the digest of a guest cookie, or `addr:` and a digest of an address for someone without one. Clearing cookies makes a new guest, so a determined player needs the report log watched.

## Backups

There is no automatic backup in the game. Copy the whole of `DATA_DIR`, including `secret`, on a schedule to storage off the host; files are written whole and swapped in, so copying while the server runs gives a usable copy of each file. Without `secret` (or the same `SECRET`), restored saves cannot be matched to their players. The copy holds player data, so keep it private. Test a restore into an empty `DATA_DIR` on another port before relying on it.

## Release checks

Run the following in sequence on the release candidate with Node 22 and a clean install.

```sh
npm ci
npm run check
npm test
npm run test:browser
npm run smoke
node tests/staging-probe.js
node tests/sound-browser.js
BUDGET=1 node tests/budget.test.js
node tests/measure.js medium high
npm run load -- 100 360
```

Run one heavy job at a time. The browser scripts launch muted Chromium. Use a graphics-capable Mac for painted frame timing. The automated scene sample on Linux omits frame timing.

The staging probe starts the production entry point on a temporary loopback port. It checks health, the versioned entry script, secure guest cookies, origin rejection, two guests in a private campus, chat and input, and a wardrobe purchase restored after `SIGTERM` and restart. It uses temporary data and runs without a browser, microphone or TURN. The load command measures simulation and serialization in memory. The 20 Hz simulation has a 50 ms tick budget. Review its p95, p99 and over-budget tick count before choosing a hosted player count.

1. In Render, deploy the reviewed commit SHA to the preview and record the commit, settings and result. Check that HTTPS `/health` returns `200` with `ok`, the first game page and its assets load, and two fresh browser profiles can join the same private campus and exchange movement and chat over `wss://<host>/play`. Verify both an allowed and an excluded WebSocket `Origin` on the preview. [Render manual deploys](https://render.com/docs/deploys#deploying-a-specific-commit)
2. Before inviting more players, check desktop and mobile play and test a brief network interruption. On the disk-backed service, earn progress or buy a wardrobe item with a test guest, restart once and return with the same cookie. Check that the save survives and assess whether the expected number of simultaneous players fits the service. Watch CPU, memory, outbound traffic, repeated disconnects and log messages about failed writes. If voice is part of the launch, verify relay, push-to-talk, mute and blocking with real devices on two networks and assign an owner for report logs.
3. Record the last working deploy and schedule each beta update for a quiet period. Keep the player URL stable. After an update, repeat health, join and returning-guest checks before announcing the release.

## Rollback and recovery

If the game fails to load, guests cannot join, or saves regress, stop promotion. In Render’s Deploys tab, roll back to the last known good deploy if its build is still retained, or manually deploy the recorded commit SHA. Check health, WebSocket joins, the current origin and relay settings, and a returning guest. A code rollback keeps the disk contents and may temporarily use an older deploy’s environment settings. Confirm those settings in the dashboard before the next normal deploy. [Render rollbacks](https://render.com/docs/rollbacks)

Treat a disk restore as a separate data recovery decision. Render takes disk snapshots daily and retains them for seven days. Restoring a snapshot discards newer writes. Rehearse recovery with test data before relying on it for guest progress. [Render disk snapshots](https://render.com/docs/disks#disk-snapshots)
