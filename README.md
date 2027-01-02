# Campus Chaos

Explore a 3D version of Arizona State University’s Tempe campus. Walk, drive, complete missions, play arcade games, and meet friends in shared or private campuses. Campus Chaos is an unofficial fan project, not affiliated with Arizona State University.

[QA report](QA_REPORT.md) · [Handover](HANDOVER.md) · [Campus comparison](docs/screens/real-vs-game.jpg) · [Controls](#controls) · [Deployment](DEPLOYMENT.md) · [Credits](CREDITS.md)

## Play locally

Install Node.js 22 and npm, then run

```sh
git clone --branch codex/next https://github.com/dhrxv8/campus-chaos.git
cd campus-chaos
npm ci
npm run dev
```

Open [localhost:3210](http://localhost:3210). Sound starts off until you press **Sound**. Choose story or free roam, or join a friend with a room code. [Solo mode](http://localhost:3210/?solo) runs locally in the browser. Run `npm run build` to produce the self-contained `Tempe-Simulator.html` for offline solo play. The bundled map needs no API key.

Online rooms use the same Node server for the game and WebSockets. The guest cookie saves chapter progress, cash, GPA, points, Aura and wardrobe on the host. Opening the game in a second tab with the same cookie moves your session there and stops the first. Solo progress stays in browser storage, which may be restricted for local files. Server and solo wallets remain separate.

## Story and campus life

Choose **Play the story**, pick a character, then confirm **Play the story**. The 30-second opening plays on your first story launch. You take control on Palm Walk with a gold marker for Murdock Lecture Hall. To try the short movement tutorial first, select **Practice the controls before class** when choosing your character. The roll call clock starts when you have control and any optional tutorial is finished.

Sound starts off. Use **Sound** to turn it on and the slider to adjust the film's volume. On devices that control volume directly, use the hardware buttons. **CC** toggles subtitles. Click or tap **Skip**, press Esc, or hold Space or the picture to skip. **Replay opening** on the title screen plays the film without joining a room or changing story progress. **Sterling’s speech** still plays the separate Old Main welcome. **Walk around campus** and invitations bypass the opening.

The fictional President Max Sterling’s runaway orientation scooter sets off the story. Start missions with **J** and follow the gold route. Successful story missions advance these chapters in order.

| Chapter | Mission and goal |
| --- | --- |
| The 8 AM incident | **Be On Time** · Reach Murdock Lecture Hall before roll call. |
| Public service announcement | **Rivalry Week Prank** · Hang three correction banners at Old Main while avoiding or distracting the monitor. |
| Accidental headliner | **Throw The Party** · Collect food, regroup at Union Tempe and keep the 30-second party going. |
| The extra final | **Finals Week Boss** · Pass a six-question pop quiz, dodge flying Fs, collect coffee and revive teammates. |

Other missions include Late Night Delivery, Scooter Rampage, Couch Commute, Group Project and Totally Real Campus Tour. Friend missions use shared objectives, with classmates filling eligible empty seats. Play golf, Pong, 8-ball pool, hoops and Frame Check from **G**. Matches support invitations, spectators and bots where available. Use the phone for messages, events, crews, camera and photos. The camera saves game images and silent clips locally in the browser.

Eat, rest, study, work shifts and manage energy, hunger and vibes. Fast driving can attract patrol attention. Characters react to nearby actions, and the lost tour and campus surprises can interrupt free roam.

### Summon a scooter

Press **U** on open ground or tap **Summon scooter**. Lightning marks the landing spot. The Monsoon Courier brings your ride and heads back into the sky. Press **E** when the mount prompt appears, steer with **WASD**, hold **Shift** to brake and press **E** again to step off. If the landing area is blocked, move away from doors, overhangs and bridge decks.

### Aura journal and fairness

Open the Aura meter to view your current tier, lifetime peak, recent changes, achievements and wardrobe rewards. Hidden Tempe’s three-clue trail unlocks at 500 peak Aura. Peak-based rewards stay unlocked after losses. Repeated activities and repeated opponents yield diminishing returns. Positive gains have a daily cap, and penalties can take Aura into debt. Variety can build a timed activity streak. The server validates awards and match participation in online play.

## Controls

| Action | Input |
| --- | --- |
| Move, sprint, jump, sit | WASD, Shift, Q, F |
| Look and zoom | Drag or arrow keys, scroll to zoom, H to recenter |
| Enter, exit, board or drive | E near an interaction |
| Interact or talk | Space |
| Call a scooter | U |
| Brake and change radio | Shift and R while driving |
| Shove | X outside Finals questions |
| Emotes | 1–6, signature with 7 |
| More emotes | Y opens the emote selector |
| Map, missions, games, bucket list | B, J, G, L |
| Social, pins, people | C, N, P |
| Nearby chat and room chat | Enter, Shift + Enter |
| Voice | V opens setup or holds push-to-talk, M toggles mute |
| Finals answers | Z for true, X for false, 1 to 3 for a choice |
| Menu | Esc |

Touch controls provide movement, camera dragging and action buttons. The gamepad supports sticks, interaction, action, missions, sprint, talk and the menu. Open **Phone → Camera** to switch selfie mode, record a silent clip up to 15 seconds, apply filters and zoom.

## Graphics and camera

Open **Graphics** from the menu to choose Automatic, Low, Medium or High, adjust camera sensitivity from 50% to 175%, and optionally show the frame rate. Automatic starts at High on desktop and Medium on touch devices and can step down when frame times stay slow. The camera follows movement, adjusts field of view with speed and checks nearby obstructions. WebGL 2 is used when available, with a 2D compatibility view otherwise.

| Preset | Pixel budget | Shadow maps | Shadow range | Far shadow refresh |
| --- | --- | --- | --- | --- |
| Low | 1280 × 720 | 896² + 512² | 43 | Every 12 frames |
| Medium | 1920 × 1080 | 1152² + 768² | 58 | Every 8 frames |
| High | 1920 × 1080 | 1536² + 1280² | 68 | Every 5 frames |

These are renderer budgets and scene-space shadow ranges. Camera changes can trigger additional shadow updates. Medium adds ambient occlusion and bloom. High adds sharper shadows and light shafts. Actual resolution and performance depend on the viewport and device.

See the [current graphics measurements](docs/ULTRA-QA.md#graphics-measurements) for recent runs, including rain after dark.

The server streams `client/assets/arrival.mp4`. Running `npm run build` copies it to `dist/assets/` for on-demand playback on a static host and embeds it in `Tempe-Simulator.html` for offline play. Captions in `client/arrival-cues.js` follow the video clock. If the movie is missing or cannot play, the story still starts.

The [cinematic production guide](cinematic/README.md) covers the trailer, opening, vertical teaser, title animation, camera paths and audio stems. The [cut review](cinematic/REVIEW.md) explains the changes and remaining recording work.

Chapter text, character looks, perks (`mods`), voice lines, Sterling’s speech and tutorial steps live in client/core/story.js. Read perk numbers with `mod(player, key, base)`. The server picks each character line, so everyone in earshot hears the same one. Character dialogue plays a recorded take where there is one and otherwise uses the text-to-speech voices on the player's own device. A device with no English voice still shows the captions and speech bubbles.

### Historical benchmark

The following short M2 MacBook Air Chrome runs came from an earlier graphics preview. They do not measure the current build, live multiplayer, mobile performance or long sessions.

| Chrome on M2 MacBook Air | Original 1080p | Low 720p | Medium 1080p | High 1080p |
| --- | ---: | ---: | ---: | ---: |
| Palm Walk | 60.0 | 59.7 | 58.9 | 60.0 |
| Old Main | 60.0 | 55.0 | 60.0 | 59.7 |
| Hayden Library | 60.0 | 60.0 | 60.0 | 60.0 |
| Memorial Union | 60.0 | 60.0 | 60.0 | 60.0 |
| Palm Walk sprint | 60.0 | 60.0 | 60.0 | 60.0 |

## People and voice

Nearby NPC dialogue includes 56 original lines performed by four generated voices. Character audio and the campus ambience load on demand. Missing takes can use a local English speech-synthesis voice when available. Captions remain available when speech is unavailable. Audio requires sound to be enabled. Character voices and lines are fictional.

Player voice uses WebRTC with server-authorized signaling and browser microphone permission. Open Voice to enable the mic, choose push-to-talk or open mic, and mute as needed. Nearby audio fades with distance and changes with the camera. The game does not record voice. Peers may learn each other’s network addresses. HTTPS or localhost is required for microphone access. A TURN relay improves connectivity on restrictive networks. Use People to mute, block or report.

## Map sources and limits

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Adapted OSM geographic data is available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
- [Microsoft ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints), ODbL 1.0, through [Overture Maps](https://docs.overturemaps.org/attribution/), supply a few outlines OpenStreetMap lacks (`client/geo/infill.js`).
- The [ASU facilities directory](https://gis.m.asu.edu/server/rest/services/FDM/UniversityFacilities/MapServer/0) supplies names and approximate centres. [USGS 3DEP](https://registry.opendata.aws/usgs-lidar/) supplies survey heights and [USDA NAIP](https://naip-usdaonline.hub.arcgis.com/) supplies aerial reference imagery. [NOAA GEOID18](https://geodesy.noaa.gov/) informs the local height conversion.
- Building finishes, entrances, vegetation and some newer structures are approximations. See [building references](docs/BUILDINGS.md), [central exterior review](docs/TEMPE-CENTRAL.md), [Tempe support review](docs/TEMPE-SUPPORT.md), [Tempe 52](docs/TEMPE-52.md) and [extended QA](docs/ULTRA-QA.md). This map is unsuitable for real-world directions.
- Optional Google 3D Tiles require an eligible account, restricted key and [provider attribution](https://developers.google.com/maps/documentation/tile/policies). The bundled offline map uses open-data geometry.

See the [asset register](ASSET_LICENSES.md) for components, attribution and five recording packs that still need source and permission records. See [CREDITS.md](CREDITS.md) and [LICENSE-THREE.txt](LICENSE-THREE.txt) for Rocketbox, Three.js and other credits. The photos in the campus comparison retain the Creative Commons licences printed beneath them. Retain required attribution when redistributing.

## Verification and deployment

```sh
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

The unit suite covers simulation, missions, profiles, rendering geometry and server behavior. Smoke builds and exercises the offline bundle. The staging probe checks the production server on a temporary loopback port. The load harness measures in-memory simulation and serialization. Use one heavy job at a time on an 8 GB Mac. Automated browsers stay muted. Browser checks use Playwright and need Chromium; set `PLAYWRIGHT_CHROMIUM` to use one that is already installed. New here? Start with [CLAUDE.md](CLAUDE.md), [ARCHITECTURE.md](ARCHITECTURE.md) and [HANDOVER.md](HANDOVER.md).

See the [playtest and development guide](docs/PLAYTEST.md) for mission walkthroughs, privacy checks, review commands and tuning. See [Deployment](DEPLOYMENT.md) for Render settings, persistent saves, HTTPS, TURN, release checks and rollback. Copy [`.env.example`](.env.example) to `.env` for optional local settings. Keep credentials and player data out of Git.
