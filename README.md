# Campus Chaos

Explore Arizona State University’s Tempe campus in a 3D browser game. Race to an 8 AM class, take a detour through Hayden Library, or meet friends on Palm Walk for a round of mini golf. Play solo or share a room with friends.

An unofficial student project built with Three.js and Node.js. [See the campus comparison](docs/screens/real-vs-game.jpg) · [Controls](#controls) · [8-ball pool](docs/POOL.md) · [Credits](CREDITS.md)

## Play locally

Use Node.js 22.9 or newer and npm. From a terminal, run

```sh
git clone https://github.com/dhrxv8/campus-chaos.git
cd campus-chaos
npm ci
npm run dev
```

Open [localhost:3210](http://localhost:3210) and choose **Walk around campus** or **Play the story**. Press **B** for the map and **G** for mini-games. The default map works without an API key.

- **Multiplayer** runs on the same Node server as the game. Anyone who can reach your server can use **Join a friend** with a six-character room code. The first guest hosts the room. When they leave, the next guest takes over.
- **Solo** works at [localhost:3210/?solo](http://localhost:3210/?solo). To play without the server, run `npm run build` and open `Tempe-Simulator.html`.
- **Development** uses `npm test` for game and server tests and `npm run smoke` to build and exercise the offline game. See [verification commands](#verification-commands) for the load and browser checks.

For optional map imagery, voice relay or server settings, copy [`.env.example`](.env.example) to `.env` and see [Environment](#environment). Keep credentials and local player data out of Git.

### Saved progress and compatibility

A failed connection or a dropped server also starts a fresh local campus with NPCs. WebGL 2 is the default. A compatibility renderer uses a 2D view if WebGL 2 is unavailable. Browser storage keeps nickname and avatar preferences, plus solo cash, GPA, earned points and wardrobe. The Node host remembers cash, GPA, points and cosmetics using a one-year HttpOnly guest cookie. A second simultaneous tab on the same identity uses a temporary profile. The server never imports a local wallet. A browser may restrict storage for local files.

## How the game works

Three.js renders the campus in the browser. The client and Node.js server share the same map and movement code. In multiplayer, the server updates each room 20 times per second over WebSockets. The browser predicts your movement and smooths the motion of other players between updates. Solo mode runs the simulation locally.

A bundled map supplies the terrain, paths and collision boundaries. Optional streamed scenery changes how the campus looks while keeping player positions consistent. See the [roadmap](ROADMAP.md) for planned features and playtests.

## Geospatial sources and limits

* © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The adapted OSM geographic database in client/geo and the OSM-derived landmark data are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The snapshot covers 33.4087–33.4356 N and 111.9478–111.9173 W. Overpass supplied ways, relations and tagged points. Keep the credit and share adapted databases under the same terms.
* The [ASU facilities directory](https://gis.m.asu.edu/server/rest/services/FDM/UniversityFacilities/MapServer/0) supplies names, codes and approximate centres. [The village directory](https://eoss.asu.edu/sites/g/files/litvpz141/files/2025-10/2025-FSL-GLV-map-102925-2.pdf) informs estimated chapter bays. See Tempe-Landmarks.csv for uncertainty by row. [Gordon Commons](https://cfo.asu.edu/capstone-student-housing), formerly Taylor Place, stays in the Phoenix inventory only. A directory entry does not guarantee an accessible building, current tenancy or surveyed front door.
* [USGS 3DEP](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) supplies the ground raster. [NOAA GEOID18](https://geodesy.noaa.gov/api/geoid/ght?lat=33.42&lon=-111.933&model=14) supplies an approximate local geoid separation. Both are US government data. The local projection uses WGS84 scale at mid-latitude with east to the right and north up. The game uses 1.6 metres per simulation tile.
* Building heights and roof shapes come from the [USGS 3DEP lidar survey](https://registry.opendata.aws/usgs-lidar/) AZ_MaricopaPinal_1_2020 (US government data, free of use restrictions). `tools/fetch_lidar.py CACHE` rasterises the public point cloud at one metre and `tools/build_massing.py CACHE` writes `client/geo/massing.js`: stepped roof planes for 2,403 of 2,455 mapped buildings, plus a measured surface for the stadium and the arena roof. The scan is shifted 1 m east to match the OSM outlines. Buildings finished after 2020–21 use published storey counts or OSM tags. The module changes rendering only. Footprints, paths, collision and places still come from `client/geo/tempe.js`.
* `client/geo/finishes.js` holds hand-written wall systems and colours for named buildings. They are approximations. ASU publishes no licence with its campus map layers, so no geometry was imported from them.
* Google Maps Platform Photorealistic 3D Tiles are optional for deployments with an eligible account and coverage. Use a browser key restricted to the Map Tiles API and allowed website origins. [Follow the display policy](https://developers.google.com/maps/documentation/tile/policies) and [renderer guidance](https://developers.google.com/maps/documentation/tile/create-renderer). Stream directly with provider attribution. No tile archive, extraction, tracing, collision generation or offline copy. The offline edition uses open-data geometry only.
* This is a geographic prototype. Heights of buildings newer than the survey, visual details, vegetation, interiors and gameplay entrances are estimates. Source omissions, changes on campus and vertical offsets can affect alignment. This game is unsuitable for real-world directions.

## People on campus

238 characters live in every room: open, private and solo. The simulation runs in the shared `Game`, so everyone in a room sees the same person say the same line. People who are out of everyone's sight move to wherever players are, so no place stays empty. Buildings and parties fill when somebody walks in.

- **Talk:** press Space beside a named character. They also start conversations, and react to emotes, jumps, fast rides, standing still and being chased.
- **Regulars:** Moonwalk Guy, Permit Pete, Let's Connect Larry, Content Major Casey, Huss Guy, Nonchalant Nate, Pilates Prophet, Eighth-Year Ethan, Crying Quinn, Professor Unc, Clipboard Chloe, Group Project Gary, Backwards Bailey and Dean Whiskers. All are invented.
- **Surprises:** the wrong wave, hold the door, the Dean Whiskers stare (Heart or Facepalm earns forgiveness) and the Moonwalk Guy dance ambush. Each reaches a player at most once every ten minutes, and never during a mission.
- **Shove:** X, or the Shove button on touch. The person flops, complains and gets up, and somebody nearby comments. Rude people come back for you on the second shove and most others on the third. Six shoves in 25 seconds bring security. Two characters cannot be knocked over. Players cannot shove each other, and nobody can be shoved during a mission.
- **The lost tour:** Backwards Bailey leads seven visitors between buildings and gets the facts wrong. Shove one, sprint through or ride through to scatter them. They regroup in about half a minute.

Jokes are in `client/core/npc-cast.js`. Behaviour is in `client/core/npcs.js`, `shove.js` and `tour.js`. A fall is only a start time and a direction in the game state. `client/three/flop.js` turns that into movement for any body: it tips a wrapper group and bends `shoulder1`, `elbow1`, `hip1`, `knee1` and their `-1` partners when the model has them. A new private place needs its zone added to `livable` there to get people. Set `g.aura` in `Game` to connect rewards to the aura score.

## Story and characters

Choose **Play the story**, pick a character, then confirm **Play the story**. The 30-second opening plays on your first story launch. You take control on Palm Walk with a gold marker for Murdock Lecture Hall. To try the five-step tutorial first, select **Practice the controls before class** when choosing your character. The roll call clock starts when you have control and any optional tutorial is finished.

Sound starts off. Use **Sound** to turn it on and the slider to adjust the film's volume. On devices that control volume directly, use the hardware buttons. **CC** toggles subtitles. Click or tap **Skip**, press Esc, or hold Space or the picture to skip. **Replay opening** on the title screen plays the film without joining a room or changing story progress. **Sterling’s speech** still plays the separate Old Main welcome. **Walk around campus** and invitations bypass the opening.

| Chapter | Mission | Rank when cleared |
| --- | --- | --- |
| 1. The 8 AM incident | Be On Time | Roll Call Rookie |
| 2. Public service announcement | Rivalry Week Prank | Campus Insider |
| 3. Accidental headliner | Throw The Party | Crowd Favorite |
| 4. The extra final | Finals Week Boss | Campus Legend |

Continue the story from J. Friends on the same chapter progress together when they join a crew. The chapter saves with the guest profile online and in browser storage in solo mode.

The server streams `client/assets/arrival.mp4`. Running `npm run build` copies it to `dist/assets/` for on-demand playback on a static host and embeds it in `Tempe-Simulator.html` for offline play. Captions in `client/arrival-cues.js` follow the video clock. If the movie is missing or cannot play, the story still starts.

The [cinematic production guide](cinematic/README.md) covers the trailer, opening, vertical teaser, title animation, camera paths and audio stems. The [cut review](cinematic/REVIEW.md) explains the changes and remaining recording work.

Chapter text, character looks, perks (`mods`), voice lines, Sterling’s speech and tutorial steps live in client/core/story.js. Read perk numbers with `mod(player, key, base)`. The server picks each character line, so everyone in earshot hears the same one. Character dialogue uses the text-to-speech voices on the player's own device. A device with no English voice still shows the captions and speech bubbles.

## Four-location graphics preview

Open **Graphics** on the title screen or from Esc. High is the default on computers and Medium on phones. A computer that cannot keep up steps down one setting by itself, unless the player picked one. **Show frame rate** adds a live display of the actual rendering dimensions and recent frame rate. Settings persist on that browser. The renderer fits the pixel budget to the viewport and its device pixel ratio. A wide window may have more horizontal pixels and fewer vertical pixels.

| Setting | Internal budget at 16∶9 | Shadow maps | Finishing |
| --- | --- | --- | --- |
| Low | 1280 × 720 | Two 1024² maps | View to about 200 metres. Direct rendering with native antialiasing and tone mapping |
| Medium | 1920 × 1080 | Two 1280² maps | View to about 460 metres. Depth-based ambient occlusion, quarter-resolution bloom, directional edge smoothing and filmic grading |
| High | 1920 × 1080 | Two 1536² maps | View to about 920 metres. Longer view and shadow distance, stronger occlusion and bloom |

**Try the block.** Explore Tempe opens the existing landmark tour. Compare views 1, 2, 3 and 5. Enter campus and face north with H. Sprint on Palm Walk and press F near a bench. Start a dance with 2, then watch the transition back to idle. From spawn, the cart and delivery car are southeast at East Orange Street. Drive with WASD, release the throttle to coast, and hold Shift to brake. R switches the radio. Turn sound on before listening for wheel noise and engine pitch. To see the south entrance of Hayden Library, west patio of the Memorial Union or north steps of Old Main, use B and choose the destination.

**Scope.** The four locations use the existing geographic data. Façade bays, surface finishes, architectural proportions, clothing, plants and street furniture are art-directed estimates. Close-up models remain visibly stylized. No other landmark has had a dedicated reconstruction in this preview. The shared lighting, camera, people, interface and controls apply throughout the game. The existing optional imagery adapter was left off for all comparisons. These captures use no streamed imagery or extracted Google geometry.

### Local assets and implementation

- The two original, AI-generated material sheets are `client/assets/surfaces.jpg` and `client/assets/windows.jpg`. They supply masonry, bark, aggregate, grass and window surfaces. Their embedded copies keep the offline build self-contained.
- Original geometry includes a ten-joint student rig with skin weights, joint-space animation blending, spoked bikes, courtyard plants, benches, signs, lighting and vehicle details. The sky and half-float environment, noise, engine tones, tire sounds and radio are synthesized locally. No licensed game characters, real people, voice recordings or third-party music are included.
- Three.js 0.180.0 and its cascaded shadow helper are MIT licensed. See LICENSE-THREE.txt. Run `npm run assets` to regenerate the two embedded modules after changing the material sheets or the helper. Source data credits are listed above.
- The lighting pass lives in client/three/grading.js. The near cascade updates every frame. The farther map is reused for one frame unless a camera jump requires a refresh. Small props use distance culling and plants use instances. Surface textures are shared. The WebGL 2 renderer requests a half-float color buffer where supported. Browser or graphics driver limits can affect the appearance.
- Movement and road handling are shared by the game server and solo simulation. The client predicts a fraction of the next tick only for rendering and discards the result. Vehicle response coefficients live in client/core/world.js. The main voice and simulation controls remain in client/core/config.js.

### Reproduce the checks

With dependencies installed, run `npm run review` and open [the local review](http://localhost:3211/review?label=after&quality=high). Keep the tab visible. Set the browser content viewport to 1920 × 1080 at 100% zoom. Select **Run 1080p comparison**. Change the quality query value to medium or low for those settings. Use a fresh page for each run. Each scene warms up for 42 frames, measures roughly 3.6 seconds of animation frames and saves a JPEG plus a JSON record under test-results. The first four shots use the landmark cameras and fixed times of day. The last runs the actual local simulation at 20 Hz with a 3.6-second sprint. This measures the renderer and the sprint simulation with local students. It omits the live network, DOM HUD, audio and crowd load. The review adds location and attribution captions to each capture. Draw counters are single-frame samples, and the original renderer and post-processed renderer count passes differently.

| Chrome on M2 MacBook Air | Original 1080p | Low 720p | Medium 1080p | High 1080p |
| --- | ---: | ---: | ---: | ---: |
| Palm Walk | 60.0 | 59.7 | 58.9 | 60.0 |
| Old Main | 60.0 | 55.0 | 60.0 | 59.7 |
| Hayden Library | 60.0 | 60.0 | 60.0 | 60.0 |
| Memorial Union | 60.0 | 60.0 | 60.0 | 60.0 |
| Palm Walk sprint | 60.0 | 60.0 | 60.0 | 60.0 |

These are the final short runs for this preview, in frames per second. The original game was already at the display limit in those samples. High registered 17.1–17.6 ms at the 95th percentile in the final run. Earlier builds showed large spikes, including a 14.9 fps High sprint before culling and shadow changes. Timing varies with warm-up and other activity. A long multiplayer session, thermal stability, TURN, mobile and cross-browser performance still need separate testing. The unscaled game frames and timing records are under test-results in the review archive. Run `swift tools/comparison.swift` on macOS with the original and High captures present to reproduce the sheet.

Open the review page in two tabs and choose **Join with synthetic mic** in both. Check that the same room appears, both sides say connected, the packet counts increase and the decoded peaks are above zero. **Release talk** should silence just the opposite receiver. **Press talk** resumes. Select **Walk 7 tiles** in one tab, then **Walk 14 tiles**, then **Return to spawn**. Look for gain around 0.5, zero links, then one link at full gain. Leave voice on each side. This local-only test uses Web Audio test tones with real WebRTC signaling. The review server disables microphone and camera permission. It keeps no audio.

### Map screenshots

`node tests/atlas.js OUTPUT_DIR [name filter]` renders the fixed cameras in `tests/atlas-views.json` with an installed Chrome. Views marked `clear` lift the in-game haze and draw distance for inspection. Set `FPS=1` to measure frame rate over 40 frames.

## Geographic playtest

**Start here.** Join at Palm Walk and press B to find a building or facility code. Hit J and try Be On Time. Head south a few steps to East Orange Mall, turn west and go north at Murdock. Keep going west along the mall for Hayden. A map line is displayed when the local path mesh connects the two markers. A gold marker is a destination, even if a continuous route cannot be found. Distances on markers are straight-line distances. One minute at normal pace covers about 96 metres.

**Movement and voice.** WASD moves, Shift sprints, Q jumps, F sits beside a mapped bench, E uses a door or vehicle, Space performs an activity. Drag to look, scroll to zoom and press B for directions. Press C for the wardrobe and activities, 1–6 for gestures, P for nearby students and Esc for the menu. Enter sends nearby messages, Shift + Enter addresses your whole room. Voice is opt-in. With two headphones, join the same code in two tabs, enable the mic in both, speak while holding V and walk apart. Confirm the ring, pan and fade beyond 19.2 m. Check M, blocking, permission denial and a private party. Off localhost use HTTPS and WSS and test TURN over two networks.

**Where to tune it.** client/core/config.js holds TICK, CAP, VIEW, VOICE, TIMERS, SPEED and DAY. client/geo/navigation.js handles the collision grid. The public path mesh consists of triangles cut from buffered OSM footways after removing obstacles. Open areas also permit free walking. Student clearance is 0.30 m. A height grid follows USGS terrain with approximate five-metre sampling. Vertically stacked walkways share the same horizontal collision plane. OSM objects without dimensions use estimated widths and floor heights. The five custom hero models and other renderings are visual approximations. Furniture coverage, bus stops, apartments, chapter assignments and signage are incomplete. Distinct in-world zones can refer to the same campus feature, including two areas on Palm Walk. A scripted train follows the light rail centreline without a timetable. Interiors other than Hayden’s are invented sets, one for each kind of place.

**Data refresh.** The included snapshot works offline. From the project root, install the packages listed in tools/requirements.txt into a Python virtual environment and run sh tools/fetch-geo.sh to refresh OSM and terrain. Reconcile the dated directory CSV separately before refreshing it. Keep the OSM credit and offer the derived database under ODbL. Avoid frequent Overpass downloads. A new snapshot needs a server restart and client reload.

**Optional Google layer.** Run npm run tiles after changing tools/stream.js or its dependencies. With Node 22.9 or later, set GOOGLE_MAPS_API_KEY in .env for npm run dev or use environment variables at deployment. This browser key is public. Restrict to allowed website referrers and the Map Tiles API. Configure billing, quotas and permitted uses with your provider before enabling it. The three-dimensional layer uses the Google cloud auth plugin for session handling and visible-tile credits, with the official logo. TILES_HEIGHT_OFFSET adjusts the vertical alignment in metres. Use ?openmap to force the local open-data scene. Missing keys and tile errors leave open geometry available. Test licensing, live attribution, geographic registration, coverage and low-end devices before launch. Solo files have no tile connection.

**Storage and launch.** Guest profiles and leaderboard records use DATA_DIR on one host. Store this on a persistent volume and exclude it from source bundles. Anonymous browser profiles have no account recovery. The first active tab saves progress. Friends, parties, votes, reports and room memberships have separate session lifetimes. A cleared cookie starts another profile. Give ALLOWED_ORIGINS explicit HTTPS origins, use a TLS reverse proxy or TLS_CERT and TLS_KEY, and keep TURN_SECRET private. Run npm test, npm run smoke and npm run load -- 100 360 before publishing. The latter exercises simulated sessions on one machine. Live WebRTC, public deployment and full campus accuracy require separate validation.

## Explore Tempe

Choose **Explore Tempe** on the WebGL title screen. Left and right cycle through ten live views. Esc returns to player select. The tour uses the same scene as gameplay and works offline.

Start on Palm Walk. Hayden Library and Memorial Union are to the west. Mill Avenue is farther west and downtown lies northwest. Use E at a marked entrance, Space to study and E to return.

The buildings, landscaping and surface textures are original, generated locally. Visual references include [ASU’s photo of Old Main](https://www.asu.edu/sites/default/files/2022-03/210618-CollegeSchool-InfoTempe_0.jpeg), [Palm Walk](https://campus.asu.edu/sites/g/files/litvpz616/files/2025-03/palm-walk-gallery.jpg), [ASU’s Hayden renovation coverage](https://news.asu.edu/20200110-sun-devil-life-new-doors-open-hayden-library) and [Ayers Saint Gross’s exterior and reading room photos](https://ayerssaintgross.com/work/project/asu-hayden-library-reinvention/). Hayden has a dedicated reading room. Every other building you can enter has its own invented room.

Restart the Node process after updating shared world data so all players use the same collision and shade rules. Refresh open game tabs after the restart.

## Controls

| Action | Input |
| --- | --- |
| Walk, sprint, jump and sit | WASD, Shift, Q and F |
| Look around and zoom | Drag on the scene or use the arrow keys. Scroll to zoom. H resets the view. |
| Enter or leave a building, drive, ride along, read the plaza board | E when close |
| Drive a bike, cart or delivery car | W or S with A and D for steering. Shift brakes. R changes station. |
| Interact, repair, hand off, distract, decorate or revive | Space |
| Talk or mute yourself | V to open voice settings, then hold V to talk. M mutes. |
| Nearby text and people controls | Enter and P. Shift + Enter opens room chat. |
| Campus life, pins and map | C, N and B. Select a map destination to navigate. |
| Wave, dance, forks up, shrug, facepalm, heart | 1 to 6 |
| Signature move and voice line | 7 |
| Missions and exam answers | J, then Z for yes or X for no during Finals |
| Menu | Esc. Solo pauses while a dialog is open. Online time continues. |

Touch devices have a virtual stick, drag camera, V, E, action and exam buttons. The standard gamepad mapping uses the left and right sticks, A for interaction, X for action, Y for missions, Start for the menu, LB for talk and RB for sprint. The keyboard remains useful for chat and menus.

## What to try first

| Milestone | Playtest |
| --- | --- |
| 1. Campus | Start Be On Time with J. From the initial camera, go south past the lecture building edge, then west and north to Murdock. Expect $120 and 3.30 GPA. Reload in solo mode. |
| 2. Multiplayer | Join a second browser with the room code, move independently and use Enter. Separate by 13 tiles to check nearby chat isolation. |
| 3. Voice | Run the two-player checks below, including mute, block, permission denial and an indoor wall. |
| 4. Social | C starts a tour. P lets the second guest follow. Visit Old Main, press N to save a note, report or delete it and vote on the plaza board. Watch the live map totals. Start an apartment from C, share its private link and switch the music as host. |
| 5. Co-op | Start a crew with J. Have the next guest join the named crew through J. Try a relay, then board the same cart with E. Check the room and all-time standings under Esc. |
| 6. Deployment | Run the tests below, check the public /health endpoint and repeat the voice test on two different networks with a configured relay. |

Tour followers move toward the guide until they steer, enter a different room or the guide stops. Friends require mutual acceptance. Teleports are disabled for private rooms, active missions and riders. The social menu has announcements and wardrobe options. Paid cosmetics cost $45 each. A public note stays in the current instance until deleted, evicted from the latest 50 or the instance closes. Each connected guest has one replaceable vote per Tempe day. Private party invitations are bearer links. Anyone with the link can join until the host leaves or nine people are inside. Keep them private.

### Campus loop

- Eat at Memorial Union, the taco shop or Slice Shop. Get coffee at Bean There, nap in the dorms and cool off under palms or indoors. Use Space inside.
- Solve short problems at Hayden or the lecture hall to raise GPA. Work an Engineering shift for $22. Heat above 85 drains energy outdoors. Empty hunger prevents sprinting.
- Fast sidewalk driving attracts up to five stars of attention. Lose the patrol in a building or a crowd. Getting caught costs up to $8 and some vibes. Pedestrians dodge vehicles.
- Flash mobs, free pizza and the tabling gauntlet pay $25 once per guest per event. Click the event notice for a waypoint.

### Missions

Crews take up to six players. Each mission can also be completed alone. Start the crew before collecting the first objective. The race has a nine-second join window.

**Missions for friends** wait in a lobby until the host presses Space, and classmates fill empty spots, so each one also works alone.

| Mission | Players | What to do |
| --- | --- | --- |
| Couch Commute | 2–4 | E grabs a corner, and it takes someone at each end. Push the same way: pulling apart costs grip, and pushing the ends opposite ways turns it. Space braces for scooters, lifts on the stairs when everyone presses together, and shoves at the door while the couch is tipped. |
| Group Project | 4–6 | Stand at a desk and press Space to add slides. Nobody can do two in a row at one desk. One secret freeloader types but adds nothing. After the deck or four minutes, vote with 1–5. |
| Totally Real Campus Tour | 2–6 | The guide picks a fact with 1–3 while the visitors look away. Everyone else makes it true on the gold ring as they turn. The guide can stall twice. The guide changes at every stop. |

`carry.js` is the shared carrying. Make an object with `load`, hand out corners with `grab`, and call `haul` each tick. `crew.js` has the lobby, classmates and the panel. Panel text comes from the server. The freeloader's identity is only sent to the freeloader until the reveal. `moment` in `crew.js` is the one place these missions report aura.

| Mission | How to finish |
| --- | --- |
| Be On Time | Reach the outside of Lecture Hall before roll call. |
| Throw The Party | Visit Memorial Union and Midnight Tacos in either order. Regroup outside Mill Apartments. The crew enters together. Press Space to solve complaints, loose cables and overcrowding. Dance between disruptions and finish 30 seconds at 45% vibes or better. |
| Late Night Delivery | Pick up at Midnight Tacos. Space hands the bag to a nearby teammate. The carrier must reach Desert Dorms. |
| Rivalry Week Prank | Use Space away from the door but near the guard to distract them. Approach Old Main and use Space three times, more than a second apart, to hang removable banners. Solo players can lure and decorate in succession. |
| Scooter Rampage | Ride through the five gold gates in order. Finish before time runs out. Placements use checkpoint points and remaining seconds. |
| Finals Week Boss | Stay in the plaza. Dodge red F marks, grab caffeine and answer quick true-or-false math with Z or X. Get two correct answers in each phase. Stand near a downed player and use Space to revive. |

## Voice and safety

**Two devices on the same trusted Wi-Fi network.** Use a certificate trusted by both devices that covers the Mac’s LAN hostname. With the normal dev server stopped, start the game on a LAN interface using your own absolute certificate paths. You can also use a different PORT to keep the loopback server running.

```sh
HOST=0.0.0.0 PORT=3443 TLS_CERT=/path/to/fullchain.pem TLS_KEY=/path/to/privkey.pem npm run dev
```

Visit https://your-mac-hostname:3443 on both devices with the same hostname as the certificate. Do not bypass a certificate warning. Join one room and follow the listening checks below. The full-volume and silent radii are about 3.2 and 19.2 metres. A phone can hold the V touch button. Testing across restrictive networks may also require a reachable TURN service.

The implementation uses native RTCPeerConnection and browser Web Audio. It implements the bounded peer mesh directly. The Node server exchanges offers, answers and ICE candidates only for authorized pairs. It never receives or records the microphone stream. The app does not store voice. WebRTC peers may learn one another’s network addresses. Other people can independently capture what they hear.

A room-wide edge list prioritizes shared rides and private parties, then proximity, with a small preference for existing connections. Both ends are limited to eight connections. A busy plaza can have more people in the radius than active links. The voice button shows the number of incoming audio streams. Volume stays full within two tiles, falls smoothly to zero at twelve, and pans with the camera. An ordinary indoor boundary activates an 850 Hz low-pass filter. Study Rooms and invited apartments are isolated. Apartment and ride peers hear full volume. The receiving gain ramps down when a link closes.

1. Use two **windows** on localhost with headphones or two devices on the same HTTPS deployment. A localhost link on a second device points back to that device.
2. Join the same instance with different names. On both clients, open Voice, read the community notice, enable the mic, and grant permission. Wait for the connection count to reach one. Hold V on just one client, check the speaking ring, then trade roles. Try open mic and M. Avoid two open microphones in the same physical room.
3. Move from two to twelve tiles apart. Toggle the hearing radius, orbit the camera to reverse stereo, cross a normal doorway and then try the private study room. Check the private party link from C.
4. In P, test volume, mute, report and block. The room host can kick or ban from that same list. A block hides both peers from each other for this session. Player reports contain identifiers and a nickname. Pin reports include the reported text. Both go to the server log. The host can remove reported pins. Guest bans use a browser identifier in server memory and can be evaded by clearing storage. Room data and bans reset on process restart.
5. Deny permission or disconnect the microphone. Enter still sends nearby messages. The server filters common profanity, limits chat to one message per second and rejects oversized frames.

## Deploy on Render

The repository includes a [Render Blueprint](https://render.com/docs/blueprint-spec) for a single Node web service. The client and server can share the same origin. Render terminates HTTPS and the game selects WSS automatically. No certificate file belongs in the repository.

1. Put the source in your own Git repository, keeping `render.yaml` in its root. Leave the generated build, credentials, node_modules and player data out of Git.
2. In Render choose **New → Blueprint**, connect that repository, inspect the service plan and apply the Blueprint. It runs `npm ci --omit=dev` and `npm start` on the supplied port with HOST set to 0.0.0.0.
3. Open the assigned HTTPS URL. Verify that `/health` returns `ok` and that the browser connects to `wss://YOUR-HOST/play`. Keep one process per service. Shards are independent in-memory rooms in that process, without a shared room registry across machines.
4. Set the TURN environment values below for restrictive networks. Test from separate networks before inviting a group.
5. Use a persistent disk mounted at DATA_DIR to retain the top ten across restarts. The included free preview plan has ephemeral storage and may sleep. An all-time score is the best session score per nickname on this server, which is a casual guest ranking. Duplicate names share a row.

For a separate static host, set `SERVER` in `client/network.js` to the server’s HTTPS origin without a trailing slash. Run `npm run build`, upload `dist/` to any HTTPS static host and set ALLOWED_ORIGINS on Node to include that host’s exact origin. The generated HTML bundles Three.js locally. Rebuild after changing client code. The hosted game uses WebSockets, while opening the same HTML via the file protocol selects solo mode.

For direct Node TLS, provide a trusted certificate chain and private key as paths in TLS_CERT and TLS_KEY. Both must be set together. On a LAN, use a hostname covered by the certificate. A plain HTTP LAN IP is unsuitable for voice. Local development uses localhost.

References include [Render web services and TLS](https://render.com/docs/web-services), [WebSockets](https://render.com/docs/websocket), [free instance limitations](https://render.com/docs/free), [microphone permissions](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) and [coturn configuration](https://github.com/coturn/coturn/blob/master/examples/etc/turnserver.conf).

### Environment

No environment values are required for local play. To load a local file, copy `.env.example` to `.env` and run `node --env-file=.env server/index.js`.

| Variable | Purpose |
| --- | --- |
| HOST, PORT | Bind address and port. Defaults to 127.0.0.1 and 3210. |
| DATA_DIR | Server score directory, default ./data. |
| ALLOWED_ORIGINS | Comma-separated list of exact trusted page origins. Defaults to matching the request host. |
| STUN_URL | Optional STUN override. Defaults to stun:stun.l.google.com:19302. |
| TURN_URLS | Comma-separated relay URLs, for example turn:turn.example.org:3478?transport=udp,turns:turn.example.org:5349?transport=tcp |
| TURN_SECRET | Server-only shared secret for the coturn REST authentication mechanism. Both TURN settings are required to activate relay candidates. |
| TLS_CERT, TLS_KEY | Optional paths for direct HTTPS. Leave unset behind Render. |

For a coturn host, enable `use-auth-secret`, set `static-auth-secret` to the same private value as TURN_SECRET, set the realm to the relay domain and configure the relay’s public address, firewall, TLS certificate and relay ports for that host. Use a managed TURN provider supporting this credential scheme as an alternative. The game hands out expiring credentials. Keep the master secret off the client. Set relay quotas and monitor bandwidth before public launch. Without relay credentials, some networks will have text chat only.

## Code and tuning

| File | Main controls |
| --- | --- |
| client/core/config.js | TICK 20 Hz, CAP 50, VIEW 31 tiles, TEXT 12, VOICE full 2, range 12, peers 8, fade 0.045 seconds, cutoff 850 Hz. TIMERS in menu order are 75, 180, 100, 115, 105 and 135 seconds. DAY lasts 600 seconds. |
| client/core/world.js | Door coordinates, landmark trivia, shade, walk speed and collision. |
| client/core/streets.js and missions.js | Vehicle spawns, action costs, attention, mission stages and checkpoints. |
| client/three/view.js | Camera distance, pitch, field of view, shadow resolution and pixel ratio. |
| client/three/tour.js | Landmark cameras, lighting time and field of view. Interior shots use local coordinates. |
| client/three/actors.js and campus.js | Character profiles, vehicles and scene assembly. A tile is 1.6 scene units. |
| client/three/architecture.js, old-main.js and reading-room.js | Buildings, the tiered fountain and Hayden’s interior. |
| client/core/rooms.js and client/three/rooms.js | Every other interior: what stands where, which the simulation uses too, and how each room looks and is lit. |
| client/three/grounds.js, desert.js and groves.js | Paths, elevation, lake, bridge, vegetation and distant terrain. |
| client/three/materials.js and reflections.js | Texture generation, window reflections and the lake’s mirrored camera. |
| client/core/wire.js and client/network.js | Cached snapshot fields, input replay, reconciliation, interpolation and offline fallback. |
| server/hub.js and server/voice.js | Instance allocation, moderation, voice edge selection and signaling. |
| client/voice.js and audio.js | Web Audio routing, microphone controls, synthesized music and DJ banter. |

### Bucket list, place cards and weather

- `client/core/bucket.js` holds the list. Each entry has an id, a group, its text, its points and one rule. Points only add up, and `level(player)` turns them into a level that never falls. The same points are paid once as aura where aura is present.
- `client/core/facts.js` holds the place cards. Lines that start with `!` are true and need a source in `docs/FACTS.md`.
- `server/weather.js` reads Tempe's weather, `client/core/weather.js` holds the jokes, `client/three/weather.js` changes the sky. Start the server with `WEATHER=off` to play without it, or with `WEATHER='{"f":112,"cloud":0,"text":"Sunny"}'` to pretend. `cloud` runs from 0 to 1 and `rain` from 0 to 3.

### Verification commands

```sh
npm test
npm run smoke
npm run load -- 100 360
npx playwright-core install chromium
npm run browser
```

The unit suite checks mission and social logic, server authority, filtering, WebSocket frames, voice math and the 3D scene graph. The smoke harness runs the bundled script with test doubles for browser APIs. The load harness simulates clients, voice pairing and serialization in memory. It excludes internet latency, microphone media, TURN throughput and GPU frame rates. The optional browser test launches an isolated localhost server and two Chromium sessions with synthetic microphones. It requires permission to bind a port and launch Chromium. Confirm audio quality with actual headphones and a second person.

Unofficial fan project, not affiliated with Arizona State University.

## Map sources and accuracy

Outlines and streets: OpenStreetMap contributors (ODbL). Ground and roof heights: USGS lidar (public domain). Ground cover and tree positions: USDA NAIP aerial photo, June 2025 (public domain). Building fronts were modelled by eye from photos, which are not included as textures. [docs/BUILDINGS.md](docs/BUILDINGS.md) lists which buildings are matched, approximate or generic; `node tools/building-list.js` rewrites it. The photos in `docs/screens/real-vs-game.jpg` keep the Creative Commons licences printed under them.

This is a fan project and is not affiliated with Arizona State University.
## Phone extras

- Camera: open it from the phone. Photos and silent 15-second clips stay in the browser (IndexedDB) until saved.
- House of the month: `client/core/houses.js` (invented chapters from `client/geo/names.js`) and `server/ballot.js`. One vote per guest per month, stored in `data/houses.json`.
- Web pages: `/yap`, `/yap/<id>` and `/rankings` (`server/pages.js`). Only yaps shared from the open campus appear, for 30 days. The pages answer only on this computer unless the server runs with `PUBLIC_PAGES=1`.
- Campus surprises: `client/core/surprises.js`, with every line in `surprise-lines.js`. One surprise per player every ten minutes, never during a match or a mission. The library's shush meter (`client/library.js`) reads the microphone level on the player's own device and only ever sends "that was loud". Helium boba raises the pitch on the listener's side, so voice calls are unchanged.
- `node tests/voice-live.js` checks voice chat and its effects with two real browsers and fake microphones.
- `node tests/phone-live.js` plays the phone with three real browser clients.
