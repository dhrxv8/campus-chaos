# Deploying Campus Chaos

The integration branch is for review. A push to GitHub does not authorize a public deployment. Obtain explicit approval before creating a reachable preview or promoting a release. Resolve the five [recording provenance gaps](../ASSET_LICENSES.md) or replace those recordings first. Review [the test evidence](../QA_REPORT.md) for remaining hardware and network checks.

Run the game as one Render Node web service in Oregon for the initial Tempe playtest. The Node process serves the game and accepts the browser’s `/play` WebSocket on the same hostname. It also runs the room simulation and writes guest saves. Render terminates HTTPS and WSS at its edge and assigns the port the Node process listens on. [Render web services](https://render.com/docs/web-services) · [Render WebSockets](https://render.com/docs/websocket)

## Preview and persistent beta

- **Free preview.** Use a separate service and share its URL with a small test group. The existing [`render.yaml`](../render.yaml) describes a free preview. For a manually promoted preview, set Auto-Deploy to Off in Render. A free service spins down after 15 idle minutes and may take about a minute to wake. Local saves are lost on spin-down, restart or redeploy. Tell testers that preview progress is temporary. The preview URL is reachable by anyone who has it. Check included build minutes and outbound bandwidth since excess usage can incur charges in a billed workspace. [Render free instances](https://render.com/docs/free)
- **Persistent beta.** With a budget approved, use a separate service with one paid instance and an attached disk at `/var/data`. The smallest paid web instance is listed at $7/month and a 1 GB disk at $0.25/month, for an estimated base of $7.25/month before bandwidth, a domain or a voice relay. Validate that size under the expected player load before opening the link widely. [Render pricing](https://render.com/pricing) · [Render persistent disks](https://render.com/docs/disks)

## Service settings

From **New → Web Service**, link the GitHub repository and the branch that contains the reviewed release commit. Select the Node runtime and use the repository root.

| Setting | Value |
| --- | --- |
| Build command | `npm ci --omit=dev` |
| Start command | `npm start` |
| Health check path | `/health` |
| Auto-Deploy | Off for manually promoted releases |
| `NODE_VERSION` | `22`, matching [`.nvmrc`](../.nvmrc) and GitHub checks |
| `NODE_ENV` | `production` |
| `HOST` and `PORT` | `HOST=0.0.0.0` and the Render-assigned `PORT` |
| `ALLOWED_ORIGINS` | Exact browser HTTPS origin, such as `https://campus-chaos-staging.onrender.com`. For multiple origins, use a comma-separated list with no spaces or trailing slashes. |
| `DATA_DIR` | `/var/data` on the persistent beta, matching its disk mount. The free preview can use its default `./data` directory. |

Leave `TLS_CERT` and `TLS_KEY` unset behind Render. Keep `PUBLIC_PAGES` unset for the first playtest so `/yap` and `/rankings` stay off the public web. Leave `GOOGLE_MAPS_API_KEY` unset to use the bundled map. Use one canonical HTTPS URL for the beta because the anonymous guest cookie belongs to that hostname. [Render Node versions](https://render.com/docs/node-version) · [Render health checks](https://render.com/docs/health-checks)

## Saves, rooms and voice

- Keep `guests.json`, `scores.json`, `houses.json` and `shared.json` on the persistent disk and out of Git. Test a save and restart using the same browser profile. Clearing cookies or changing hostnames starts a new anonymous guest. The server flushes saves periodically and on `SIGTERM`. A hard crash can lose changes since the last flush.
- Live room, mission, match and call state is held in process memory. Render stops the old instance before starting the replacement when a disk is attached. Schedule the brief outage and expect active WebSockets to reconnect. The game can reopen a private campus code for returning clients, with a fresh simulation. Horizontal scaling would require shared durable storage and coordinated room placement and recovery. [Render disk limitations](https://render.com/docs/disks#disk-limitations-and-considerations) · [Render WebSocket reconnects](https://render.com/docs/websocket#client-side-reconnects)
- The game uses WebSockets for voice signaling and WebRTC for the audio. The default STUN service enables some direct calls. For wider public voice support, use a separate TURN service compatible with the game’s shared-secret credentials, such as coturn. Configure `TURN_URLS` for UDP and a TLS/TCP fallback and set `TURN_SECRET` in Render’s environment settings and on the relay. The Node server sends short-lived credentials to players who enable voice. Verify relay use on two different networks, including a restrictive network, and monitor relay bandwidth. [coturn configuration](https://github.com/coturn/coturn/blob/master/README.turnserver)

## Moderation

Reports are kept in `reports.json` in `DATA_DIR` (the newest 500), with the reported player's key and their last few lines. Reports from three different addresses within an hour stop that player talking or posting for half an hour.

Bans are kept in `bans.json`. To manage them, set `ADMIN_TOKEN` to a long random value and use it over HTTPS. Without the token the admin routes do not exist.

```sh
curl -H "Authorization: Bearer $ADMIN_TOKEN" https://<host>/admin/reports
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" "https://<host>/admin/ban?key=<key>&note=<why>"
curl -X POST -H "Authorization: Bearer $ADMIN_TOKEN" "https://<host>/admin/unban?key=<key>"
```

A key is the digest of a guest cookie, or `addr:` and a digest of an address for someone without one. Clearing cookies makes a new guest, so a determined player needs the report log watched.

## Release checks

Run the following in sequence on the release candidate with Node 22 and a clean install.

```sh
npm ci
npm test
npm run smoke
node tests/staging-probe.js
./node_modules/.bin/playwright-core install chromium
npm run browser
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
