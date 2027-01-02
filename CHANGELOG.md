# Changelog

Grouped by the date of the commits. There are no version numbers yet, and nothing has been released publicly.

## 2027-01-02

People
- All fifteen strangers' faces are used on Medium and Low too. Only five or six ever were, so groups often looked like copies of one person. Phones still keep nine.
- Hats and bags stay on beyond 22 m, and faces and shoes keep their shape further away. All a student carries is one draw, and a dozen students need a quarter less texture memory.
- Totally Real Campus Tour and the Group Project were played by two players to the end and repaired where they stalled. Speech bubbles and name tags no longer cover each other.
- A friend's mission stays in the hint bar and on top of the mission list, and you are told when a friend leaves. The Group Project card says why a desk refuses you, counts down while you type and warns of the professor.
- Losing the server, being refused and a blocked microphone stay on screen and say what to press.
- Chapter 4 can be finished by a newcomer. Each question is asked in peace with its seconds counting down, and the red Fs rain for four seconds afterwards. They used to strike while the question was being read.
- A failed mission gives its plain reason and a dry line of its own, a new one on each retry.
- The goal label stays clear of the quest card. The practice and timed missions show one message at a time.
- Nobody meets their double: walkers and the lost tour take another face before they come into view, and the tour guide's is hers alone.
- Students keep their clothes, hems and hair when they step back. The middle and far bodies are cut from the near one.
- Online, your own student moves at an even pace. The page used to predict them as a passer-by and be corrected by every answer from the server, which showed as judder and a jump after letting go.
- Players who press sit now walk to the front of the bench, turn and sit. A movement key calls it off.
- Students on lawns, bridges and A Mountain no longer get stuck, and one unreachable goal no longer stops everybody walking.
- A friend who joins by invitation arrives a few steps from the host, facing them.
- Passers-by speak with a voice that fits the person shown.
- Every key press in the library can be heard.
- Hair dyes leave eyebrows, beards and caps alone and fade in at the hairline. Jackets are dyed without the shirt under them. Fair skin no longer turns white at noon.
- A shoved skater comes off the board.
- The second and third characters have dances of their own: step and clap overhead, and a one-arm flex on the beat.
- Passers-by with the same face keep apart, outdoors and in rooms.
- Falling, lying and getting up are real movements: people sit down hard or drop to hands and knees, then push themselves up. Planted shoes stay still when starting, stopping and turning.
- Backpack straps lie on the clothes and move with them, beanies are knitted and snug, and no hat goes over a hood, a headscarf or a uniform cap.
- All 19 emotes and the six signature moves were reviewed. The shrug, facepalm, wave, watch check, key shake and floor sit now read clearly.
- Hands hold things: knuckles close round handlebars, sticks and steering wheels on every body, typists reach the keys, and a couch is carried from underneath at hip height.
- Hands hang relaxed beside the body. Passers-by listen, explain, check a phone, stretch, flinch, nod, wave, catch their breath and lounge in ways that can be read from across the path.
- Faces can be seen at night and against the sun, and campus lamps light the people near them.
- Spoken lines and the wind in the palms come from sources on record.
- 23 photo-textured students, staff and patrol officers replace the earlier six figures, with their own faces, hair and clothes, and three levels of detail each.
- New recorded walks, jogs, sprints, idles, phone checks and talking. Feet stay planted, follow slopes and steps, and turn on the spot. Heads turn to whoever is talking.
- Sitting down and getting up are movements now, on benches from either side. Students also sit on the lawn.
- The wardrobe sells clothes, shoes, bags, hats, glasses and hair dye. Faces and skin belong to the body.

Map, graphics and campus life
- With your back to a wall, the camera rises and looks over your shoulder, and it can tilt up about 55 degrees at towers and palms. In a narrow gap it goes over the middle, and walking past somebody no longer makes it leap.
- Speed is shown in miles an hour and flying height in feet.
- The back alleys south of Apache are dirt, and the high school there has its football field, track, ball diamonds and tennis courts, from the 2023 aerial photo.
- Feet follow every step of Old Main's stairs, and planted medians have a height.
- Low has the same lamps, lit windows and dark corners at night as Medium.
- The mulberries beside Old Main's steps are weeping crowns of hanging shoots instead of round bushes.
- Rain puddles are dark water that mirrors the sky at a low angle, not white patches.
- Mill Avenue has its brick pavements, the striped plaza at University Drive, gravel islands down the middle, the bare lots north of 3rd Street and the 3rd Street stop shelter, from the 2023 aerial photo.
- The camera stays out of big bushes, tall hedges and the mulberries at Old Main's steps, and draws in by degrees before a corner instead of snapping.
- The summoned scooter rides along a wall and rounds corners instead of stopping dead.
- The stadium's south forecourt, the promenade by Tooker House, the foot of the University Drive bridge and the beds in Hayden Library's west court follow the aerial photo.
- Treetops reflected in windows are soft, and some panes show a roofline.
- The sandy court north of Orange Mall has its two rows of trees, Orange Mall its northern row, and the south gate of Hayden Library's court its planting, all from the aerial photo.
- Parked cars have their full shape only when they are close. The view over Gammage draws 0.9 million triangles instead of 2.0 million.
- Lamp-post and stage banners carry the game's own mark, a saguaro in sunglasses, instead of a burst of rays that looked like the university's.
- Name tags of people standing close together make room for each other. The phone's Boards app shows the rankings. Event notices name the key to press.
- Windows show sky and what stands across the way. A mission result stays up when it arrives while you are still pressing a key.
- On High, brick and painted walls vary gently in tone. Cady Mall has its paved court.
- The ground along Palm Walk follows the 2023 aerial photo. Players get round a thick trunk met head-on.
- The far ground is drawn in sixteen pieces, so those off screen are skipped. Medium near the start now averages 1.20 million triangles.
- The character picker fits short phones held sideways.
- Medium and Low read the shadow map nine times for each pixel instead of sixteen.
- One bar of controls at the start of a walk, and no arrow at a mission spot you are standing on.
- The ground round Old Main follows the 2023 aerial photo: brick walks across the side lawns, the wide pavement on University Drive, gravel planting and the south terrace.
- The sound check covers all 138 mixes of place, hour, weather and crowd against speech.
- Plain buildings take the roof colours seen on 2023 aerial photography (`tools/sample_roofs.py`). Outline-only buildings were compared with the same photo.
- Replaced the two texture sheets of unrecorded origin with sheets drawn in code (`tools/draw_sheets.py`), keeping their layout and average colours.
- Integrated the shared game with the map, graphics and campus-life branches. Preserved both asset lists and the existing wire protocol.
- Matched the seated pose to the rendered bench, placed hands on thighs and added a separate grass pose. Fixed rear approaches so seated players face away from the backrest on both clients. Added contact tests using the deformed jeans and shoes of all six students.
- Repaired blocked student routes, corrected first-tick movement and added brief local activities at Cady Mall, bridge crossings, rail stops and the summit.
- Moved the Old Main directory clear of the stairs, refined Memorial Union doors and canopy, reduced repeating glass glare and varied wall surfaces. Added the latest survey of 52 entrances, including 32 additional doors. Updated The Marshall and the south façade at the Farmer Arts District. Fixed colour channel packing in native renders.
- Compared all 31 inherited infill footprints with June 2025 aerial data. Removed one cleared site, reduced two oversized collisions and retained 30 structures.
- Reduced distant tree and trim detail, bounded texture sizes and added a spawn view to the rendering budget. Added Mac process sampling and multi-frame scene counts for software runners. The coarse shadow pass skips subpixel trim.
- Restored the offline movement and saved GPA check. Added two-client chat and disconnect coverage. Ran muted multiplayer and audio-level checks on the integration branch.

## 2027-01-01

Safety and server
- One bad message or broken campus can no longer take the server down; opening campuses is limited and cheap.
- Only the server can create guest identities. The newest tab takes over a guest; rejoin and mission-spam loopholes closed.
- Hardened the web server (headers, refused requests, limits) and made it stop cleanly. Updated `ws` for a denial of service fix.
- Moderation: reports, bans and an operator's route, saved while the server runs.
- Voice goes only through the relay when one is set, so it does not give away players' addresses.
- Snapshots are compressed, cutting each player's traffic to about a fifth.

Movement, camera and controls
- Real walking, jogging and sprinting speeds with weight; players and scooters no longer stick on corners and cliffs.
- The camera rides a spring arm that never goes inside anything.
- Held strafe keys walk straight; gamepad mapped like a third-person game; other players carry on through a lost packet.
- Riders can always step off, onto open ground, and bump into people.

Story and play
- Every arrival opens with the runaway scooter, and the goal, the way and the button to press show from the first second.
- Chapter 3 tells you to take the scooter; every mission clock is tested against its route.
- The finals became a pop quiz on student life. One daily campus errand with a streak.
- Tests that every chapter and friend mission finishes with one or two players.

Interface and sharing
- HUD, menus and settings rebuilt for laptops, phones and controllers, with a layout check at four sizes.
- Invite links keep working and start friends beside the host.
- Link preview picture and tags, the address on photos, and share buttons.
- Notices no longer cover quiz answers or the arrival shout; Join a friend fits on short screens.

Project
- `npm run test:browser` runs every browser check; CI also parses every script and audits shipped packages.
- New guides: CLAUDE, ARCHITECTURE, HANDOVER, ROADMAP, QA report, asset licences, deployment.
- Fixed black holes on Old Main's porch and 12 other buildings.

## 2026-12-31
- New cast looks, the story opening film and the cinematic tools.

## 2026-12-29
- Rebuilt building exteriors around Tempe; the Monsoon Courier delivers a scooter.

## 2026-12-26
- More of the map: parking bays, the Mill Avenue corners, downtown and lakeside towers, free throws.

## 2026-12-25
- Mini games: mini golf, cup pong, 8-ball pool and Frame Check made playable, with invites, watching and bots.
- People: six film-style students, then recorded walking and dancing; emotes, shoving, paybacks and surprises.
- World: lighting, weather, lakes and bridges, A Mountain, interiors, and many buildings matched to photographs.
- Phone camera and photos, place cards, a bucket list, house of the month, shareable yaps and rankings.
- Vehicles including a jetpack, helicopter and sports car. The project moved to GitHub with automated checks.

## 2026-12-24
- Imported the story draft; finished the intro, characters, tutorial and chapters.
- Mini game core, Aura score, the in-game phone with private campuses, talking characters and friend missions.

## 2026-12-21
- First geographic build of the campus, with two-tab voice checks and detailed landmarks.
