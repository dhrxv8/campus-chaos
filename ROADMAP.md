# Roadmap

Priorities from where the project stands ([HANDOVER.md](HANDOVER.md)). An item is done when its criteria are met and recorded in [QA_REPORT.md](QA_REPORT.md). Keep the map, saves, rooms, parties, voice, missions and solo play working throughout.

## 1. Students

- Done on January 2: light at night and noon, straps and hats, hair and jacket dyes, hands on things, emotes, falls, starts, stops and turns. What is still off is under "Known faults" in [HANDOVER.md](HANDOVER.md#known-faults).
- Middle and far bodies: no visible pop between levels, no change of colour.
- The playable cast shows the range of people on a real campus.
- Film a minute of real play with another player's camera on the students and review it frame by frame.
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

- Daily and weekly boards; the phone now shows this campus and all time.
- More than one server: room workers and a room directory, saves in shared storage.
- Accounts that keep progress across devices without weakening guest privacy.
