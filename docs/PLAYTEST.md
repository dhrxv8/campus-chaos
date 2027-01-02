# Playtest and development guide

See the [README](../README.md) for setup and controls, and [Deployment](../DEPLOYMENT.md) for hosting, durable saves and rollback.

## First campus loop

1. Start **Be On Time** with J. Follow the gold route to the Murdock Lecture Hall entrance. Finish before roll call and check the result, GPA and cash.
2. Open B, select a destination and follow its marker. Routes appear where the path mesh connects the locations. Marker distances are straight-line estimates. Use E at an entrance or vehicle and Space for nearby activities.
3. Eat at Memorial Union or a food shop, get coffee, rest in a dorm and study at Hayden. Work a shift at Engineering. Watch energy, hunger and vibes as you sprint or spend time in the heat.
4. Drive a vehicle with W or S and steer with A and D. Shift brakes and R changes the radio. Fast sidewalk driving attracts patrol attention. Try going indoors or joining a crowd to lose attention.
5. Open the phone for events, contacts and crews. Try a live event and follow its waypoint. Flash mobs, free pizza and the tabling gauntlet offer a one-time event reward.

Select **Explore Tempe** on the title screen to cycle through live landmark views. Escape returns to character selection. The campus is a stylized reconstruction. See [building references](BUILDINGS.md) and [extended QA](ULTRA-QA.md) for uncertainties.

## Story and mission playtests

The four story chapters advance when the matching mission succeeds. Other missions are available from J. Players can start or join an eligible run through the mission menu. The race has a nine-second grid countdown.

| Mission | Goal |
| --- | --- |
| Be On Time | Reach the Murdock Lecture Hall entrance before the clock expires. |
| Rivalry Week Prank | Hang three correction banners at Old Main. Wait for the monitor to move away or distract them from the side path. |
| Throw The Party | Collect snacks at Memorial Union and tacos at Nacho Professor. Regroup at Union Tempe. Dance and fix interruptions during the 30-second set, ending with at least 45% party vibes. |
| Finals Week Boss | Stay in the plaza, dodge red Fs, collect coffee and answer six questions (Z or X, or 1 to 3). Use Space near a fallen teammate to revive them. |
| Late Night Delivery | Pick up tacos at Nacho Professor and carry them to the ring outside Tooker House B. Hand the bag to a nearby teammate when prompted. |
| Scooter Rampage | Pass the five checkpoints in order. Placements use progress and remaining time. |

The friend missions open a crew lobby. The host starts the run and classmates fill empty required seats for solo play.

| Mission | Players | Controls and goal |
| --- | --- | --- |
| Couch Commute | 2–4 | E grabs a corner. Push together to carry, or push opposite ways to turn. Space braces at scooters, lifts on stairs and helps at the door. |
| Group Project | 4–6 | Space adds slides at a desk. Rotate desks and watch for the freeloader. Vote with 1–5 when the deck is done or time expires. |
| Totally Real Campus Tour | 2–6 | The guide selects a fact with 1–3. Teammates make it true at the gold ring before visitors turn around. The guide changes at each stop. |

Open G for golf, Pong, pool, hoops and Frame Check. Check invitations, watching and rematches with a second guest. Bots can fill seats where the game allows them. Aura rewards require actual play and respect repeat-opponent limits.

## Multiplayer, phone and privacy

- Open a second browser profile and join the same campus code. Check independent movement and nearby chat with Enter. Shift + Enter sends room chat. Move apart to check the nearby range.
- Use P for people and C for social options. Friends require mutual acceptance. Follow a guide, then steer away to stop following. Private rooms, active missions and riders restrict teleporting.
- Use N to leave a place note and check reporting or deletion. A public note belongs to its current instance. The host can moderate reported notes. Check the plaza board and house voting in the phone.
- The phone camera captures the game only. Photos and silent clips up to 15 seconds stay in browser storage until saved or deleted. Private browsing can limit storage. The camera does not access a device camera or upload shots.
- House voting uses fictional chapters and allows one replaceable vote per guest per month. The server stores house votes in `houses.json`. Open-campus yaps can appear at `/yap` and `/yap/<id>` for 30 days. `/rankings` shows rankings. These pages are local-only unless `PUBLIC_PAGES=1` is set.
- Private party links grant access to anyone holding the link while the party is open and has room. Share them privately. A block hides the two players from each other for the session. Reports go to the server log and can include a nickname, identifier or reported note text.
- The guest cookie identifies a host-side save. Clearing it loses access to the anonymous profile. A second simultaneous tab initially uses a temporary profile. Room membership, live matches and bans have separate lifetimes and reset when the process restarts.

## Voice and safety checks

Use headphones and two windows on localhost, or two devices on the same trusted HTTPS deployment. Localhost on a second device refers to that device. On a LAN, use a certificate trusted by both devices and covering the hostname. Do not bypass certificate warnings.

```sh
HOST=0.0.0.0 PORT=3443 TLS_CERT=/path/to/fullchain.pem TLS_KEY=/path/to/privkey.pem npm run dev
```

1. Join the same instance. Open Voice, review the notice, enable the microphone and grant permission on both clients. Wait for the incoming connection count. Hold V on one side, check the speaking ring, then trade roles. M toggles mute.
2. Walk from two to twelve tiles apart. Check the fade, camera panning and ordinary doorway filtering. Private study rooms and invited apartments isolate speech. Shared rides and apartments use full-volume links.
3. Test open mic, mute, block, report and permission denial. Text chat remains available when microphone permission is denied. Avoid open microphones in the same physical room.
4. Test two networks with a configured TURN relay before public play. Some networks cannot connect directly. See [Deployment](../DEPLOYMENT.md) for relay setup and HTTPS.

Voice uses WebRTC and Web Audio. The server exchanges signaling for authorized pairs. A room-wide selection prioritizes shared rides, parties and proximity, with up to eight connections per player. Full volume applies within two tiles and fades to zero at twelve. Ordinary indoor boundaries apply an 850 Hz low-pass filter. The game does not record microphone streams. Peers can learn network addresses, and listeners can independently record what they hear.

NPC dialogue uses on-demand bundled speech takes. Lines without a take can use an available local English speech-synthesis voice. Captions remain when speech is unavailable. The library shush meter reads the local microphone level and reports only the loudness event. Helium boba changes the listener-side pitch effect during free roam.

## Verification and review

```sh
npm test
npm run smoke
node tests/staging-probe.js
npm run load -- 100 360
```

The tests cover shared simulation, server authority, profile handoff, scene geometry and client helpers. Smoke builds and runs the offline bundle with browser test doubles. The staging probe starts the production entry point on a temporary loopback port. The load harness measures in-memory simulation and serialization. It excludes internet latency, real media, TURN bandwidth and GPU performance.

For optional browser checks, install Chromium with `npx playwright-core install chromium`. These scripts launch local browsers and may use synthetic microphones.

```sh
npm run browser
node tests/bridge-browser.js
node tests/couch-browser.js
node tests/story-browser.js
node tests/aura-browser.js
node tests/voice-live.js
node tests/phone-live.js
```

The bridge test exercises shared travel across the Mill Avenue bridges. The couch test checks a two-player Couch Commute. Voice and phone tests exercise connected clients. Some browser tests skip painting on Linux. Set `PAINT=1` for the bridge and couch checks when a graphics environment is available.

Run `npm run review` for the loopback review at [localhost:3211/review](http://localhost:3211/review). The review can capture fixed views and timing records under `test-results/`. Compare at a consistent viewport and quality setting. Review samples omit real network traffic and long-session load. Use `node tests/atlas.js OUTPUT_DIR [name filter]` for fixed map views. `FPS=1` adds a short frame-rate measurement. Historical benchmark figures in the README describe an earlier build.

## Code and tuning

| Location | Purpose |
| --- | --- |
| `client/core/config.js` | 20 Hz simulation, 50-player room capacity, 31-tile view, 12-tile chat range, voice limits, mission timers, and 600-second days. One tile spans 1.6 metres. |
| `client/core/story.js`, `missions.js`, `crew.js`, `carry.js` | Chapters, objectives, checkpoints, crew lobbies and shared carrying. |
| `client/core/aura.js`, `aura-rewards.js`, `bucket.js` | Aura rules, reward unlocks and one-time bucket-list points. |
| `client/core/facts.js`, `surprises.js`, `surprise-lines.js` | Place cards and campus surprises. Fact sources are in [FACTS.md](FACTS.md). |
| `client/three/view.js`, `grading.js`, `tour.js` | Camera, graphics presets, shadows and landmark views. |
| `client/three/places/campus/`, `reading-room.js`, `client/geo/` | Exterior geometry, Hayden’s reading room, terrain and collision data. |
| `client/core/wire.js`, `client/network.js`, `server/hub.js`, `server/voice.js` | Snapshots, prediction, room allocation, profiles and voice signaling. |
| `server/weather.js`, `client/three/weather.js` | Weather feed and scene effects. Set `WEATHER=off` to disable the feed. |

For a fixed weather test, set `WEATHER='{"f":112,"cloud":0,"text":"Sunny"}'` when starting the server. Cloud cover ranges from 0 to 1 and rain from 0 to 3. Flight controls use Space to climb and Shift to descend.

The included geographic snapshot works offline. To refresh OSM and terrain, install `tools/requirements.txt` in a Python virtual environment and review `tools/fetch-geo.sh` before running it. Check dated facility data separately. Retain OSM attribution and the ODbL for adapted databases. Restart the server and reload clients after changing shared world data.

Original material sheets live in `client/assets/surfaces.jpg` and `windows.jpg`. Run `npm run assets` after changing the sheets or bundled rendering dependencies. Character source, animation and software licences are listed in [CREDITS.md](../CREDITS.md) and [LICENSE-THREE.txt](../LICENSE-THREE.txt). Keep required credits with redistributions. Optional Google tiles require a restricted key, appropriate billing and live provider attribution. See the [Map Tiles policy](https://developers.google.com/maps/documentation/tile/policies). Use `?openmap` to force the bundled map.
