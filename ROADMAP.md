# Roadmap

Priorities from where the project stands ([HANDOVER.md](HANDOVER.md)). An item is done when its criteria are met and recorded in [QA_REPORT.md](QA_REPORT.md). Keep the map, saves, rooms, parties, voice, missions and solo play working throughout.

## 1. Students

- Light: faces readable at night and against the sun, at noon and at dusk, without looking lit from inside.
- Fit: backpack straps on the cloth, a beanie that looks knitted, glasses and hats in profile, no bright specks along seams.
- Hair dye leaves eyebrows and beards natural. Jacket dye leaves the shirt under it alone.
- Hands rest and grip naturally. Poses for passers-by who listen, explain, check a phone, stretch or wave.
- Middle and far bodies: no visible pop between levels, no change of colour.
- The playable cast shows the range of people on a real campus.
- Check turns, stops, sitting, grass, emotes and scooter grips from both players' cameras.
- Render the opening film again with this cast once it is approved.

## 2. Map accuracy and movement

- Start with [the photo review](QA_REPORT.md#campus-photo-review). Match the stadium southwest gate from a comparable camera and check the inferred Memorial Union door spacing. Confirm the back sides of Tooker and the Mill storefronts.
- Work down [the named buildings](docs/CAMPUS-CHECK.md): 27 in need of work, then 78 with only shape checks. Keep provisional elevations marked. Edit the source in `tools/campus-check.js` and regenerate with `node tools/campus-check.js` and `node tools/building-list.js`.
- Revisit the ambiguous infill sites in the [aerial review](QA_REPORT.md#aerial-review). Walk approaches to the 32 newly drawn door panels. Confirm collision and camera clearance around stalls, seats, shade structures and parked cars.
- Check Cady Mall, the bridges, rail stops and A Mountain at different times of day.

## 3. Hardware and playtests

| Item | Done when |
| --- | --- |
| Frame rate | On an 8 GB MacBook Air, [measured](QA_REPORT.md#performance) at 1080p while walking: 60 fps on Medium or High. Medium stays within 400 draw calls and 1.2 million triangles over many frames. |
| Loading and memory | Cold start under ten seconds on that laptop; campus playable within 20 s on a mid-range phone on 4G; graphics memory under 300 MB on Medium. |
| Real devices | The 15 minute checklist passes on one iPhone (Safari), one Android phone, and desktop Chrome, Safari and Firefox. |
| Sound | Someone has listened to the mix on speakers and headphones: dialogue by the fountain, indoors, in weather and during voice chat. |
| Two networks | Two devices on different networks talk through the relay, including distance, push-to-talk, blocking, reconnects and chapter saves after a restart. |
| First-time players | Five people who have not seen the game finish chapter 1 without help, on phone and desktop. |

## 4. Before release

- Document or replace every asset marked unknown in [ASSET_LICENSES.md](ASSET_LICENSES.md). Use only cleared music in a trailer.
- The owner chooses a licence for the game's own code.
- Persistent storage, backups, moderation and capacity as in [DEPLOYMENT.md](DEPLOYMENT.md). Public deployment needs the owner's explicit OK.

## Later

- Daily and weekly boards with real scores, or remove the placeholder.
- More than one server: room workers and a room directory, saves in shared storage.
- Accounts that keep progress across devices without weakening guest privacy.
