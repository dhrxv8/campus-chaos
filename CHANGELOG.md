# Changelog

Grouped by the date of the commits. There are no version numbers yet, and nothing has been released publicly.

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
