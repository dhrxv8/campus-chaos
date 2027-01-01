# Handover

Where the project stands on 2027-01-01. Start with [CLAUDE.md](CLAUDE.md) for commands and rules, [ARCHITECTURE.md](ARCHITECTURE.md) for the design, [QA_REPORT.md](QA_REPORT.md) for what was checked and [ROADMAP.md](ROADMAP.md) for what comes next.

## State

A playable multiplayer game that has only run locally. Nothing is deployed and nothing has been released; a public deploy needs the owner's explicit OK ([DEPLOYMENT.md](DEPLOYMENT.md)).

## What works

- Title to walking on desktop and phone layouts; the opening film can be skipped.
- The four story chapters, with checkpoints and the final quiz; friend missions with classmates filling empty seats.
- Summoning, riding and leaving a scooter; other vehicles.
- Mini golf, cup pong, 8-ball pool, hoops and Frame Check, against bots or friends.
- The phone: messages, posts, crew, parties, map, missions, calls to invented characters, camera and photos.
- Private campuses by invite link, nearby chat, proximity voice, and coming back after a dropped connection.

"Works" means passed in headless Chromium, with one machine playing every side. See [what is not tested](QA_REPORT.md#not-tested).

## In progress

- **Characters.** The MakeHuman bodies are being replaced with Microsoft Rocketbox avatars on a separate branch (`client/three/people/`, `people.js`, `gear.js`, `motion.js`, `actors.js`, `tools/`). When it merges, update the character paragraph in ARCHITECTURE.md and the Characters section of [ASSET_LICENSES.md](ASSET_LICENSES.md), and run the browser checks again.

## Known faults

None of these stops play.

- A story objective marker can show a diagonal arrow at "0 m".
- The invite form still offers "Join a friend" while it already shows the room code field.
- An invited friend starts very close to the host; two players with the default look overlap.
- On 568x320 the character picker's side panel is cramped, and at 667x320 it scrolls by a few pixels.
- Long names are cut short on the pool scoreboard on a narrow phone.
- The phone's Boards app is a placeholder: there are no daily, weekly or Greek life boards yet.
- [docs/PLAYTEST.md](docs/PLAYTEST.md) walks through play, but [docs/ULTRA-QA.md](docs/ULTRA-QA.md) is an older report; its test counts and results are out of date.

## Before any release

- The trailer scripts use a commercial song without cleared rights.
- Some assets have an unknown origin or an unconfirmed licence ([ASSET_LICENSES.md](ASSET_LICENSES.md)).
- The game's own code has no licence file ([DEPLOYMENT.md](DEPLOYMENT.md) has a proposal for the owner).
- Frame rate on a real graphics card, physical phones, Safari, Firefox and a real voice relay are all unchecked.

## How work is split

- One lead reviews and integrates. Each other piece of work runs in its own git worktree and branch, from the integration branch, and touches an agreed set of files.
- Commit after every finished piece. The lead merges; contributors do not push or force-push.
- A change is ready when `npm run check`, `npm test` and the browser checks it touches pass. The whole of `npm run test:browser` runs on the merged result; it takes about an hour one check at a time.
- World data, the wire format and the order of character looks are shared by every branch: say so before changing them (see [CLAUDE.md](CLAUDE.md#conventions)).
