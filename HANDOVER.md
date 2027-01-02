# Handover

Where the project stands on 2027-01-02. Start with [CLAUDE.md](CLAUDE.md) for commands and rules, [ARCHITECTURE.md](ARCHITECTURE.md) for the design, [QA_REPORT.md](QA_REPORT.md) for what was checked and [ROADMAP.md](ROADMAP.md) for what comes next.

## The one shared version

Everything is joined on branch `claude/project-thread-aedjig` (pull request 1 into `main`). It contains `codex/next`, the map, graphics and campus-life branches, the photo-textured students and the repaired browser checks. `main` is older and has none of this.

```sh
git clone --branch claude/project-thread-aedjig https://github.com/dhrxv8/campus-chaos.git
cd campus-chaos
npm ci
npm run dev
```

Open [the game with stats](http://localhost:3210/?stats&muted&quality=medium). For a second player, open the room code in another browser profile. `npm run smoke` builds the offline file, which cannot host a room.

To carry on, branch from it, commit in small steps, push your own branch without force, and say what you joined here.

## State

A playable multiplayer game that has only run locally. Nothing is deployed or released; a public deploy needs the owner's explicit OK ([DEPLOYMENT.md](DEPLOYMENT.md)).

What works, meaning it passed in headless Chromium with one machine playing every side ([details](QA_REPORT.md)):

- Title to walking on desktop and phone layouts; the opening film can be skipped.
- The four story chapters with checkpoints and the final quiz; friend missions with classmates in empty seats.
- Summoning, riding and leaving a scooter; the other vehicles.
- Mini golf, cup pong, 8-ball pool, hoops and Frame Check, against bots or friends.
- The phone: messages, posts, crew, parties, map, missions, calls to invented characters, camera and photos.
- Private campuses by invite link, nearby chat, proximity voice, and coming back after a dropped connection.

## Who works on what

| Area | Files | State |
| --- | --- | --- |
| Students and movement | `client/three/{people,gear,motion,actors,flop}.js`, `client/three/people/` | New cast joined. Polish list in [ROADMAP.md](ROADMAP.md#1-students) |
| Map | `client/geo/`, `client/three/{places,landmarks}/`, `tools/` | 27 named buildings need work, 78 have only shape checks ([list](docs/CAMPUS-CHECK.md)) |
| Graphics and speed | `client/three/{batch,cull,slim,canopy,groves,grading}.js` | Aim: 400 draw calls and 1.2 million triangles on Medium |
| Campus life and sound | `client/core/{npcs,campus-life}.js`, `client/soundscape.js`, `client/sound-kit.js` | Nobody has yet listened to the new sounds on real speakers |

World data, the wire format (`client/core/wire.js`, `server/validate.js`) and the order of character looks are shared by every branch: say so before changing them.

## Known faults

None of these stops play.

- A dye looks patchy on the one student with thinning hair, and silver leaves a ragged sideburn on another.
- Shorter people squat low under the couch. The jump hardly swings the arms. A shove leaves someone in a seated vehicle sitting.
- Speech bubbles can cover name tags when several people stand close together.
- The opening film still shows the earlier cast, and the earlier banners with a burst of rays.

## Before any release

- The film's sound has no recorded source ([ASSET_LICENSES.md](ASSET_LICENSES.md)). Five old recording packs have none either; the game no longer plays them, so delete them or document them.
- The trailer scripts use a commercial song without cleared rights.
- "Forks up", used as an emote name, a goal and in passers-by's lines, is the university's own slogan. Ask for permission or rename it. The gold letter on Hayden Butte is the real landmark and needs the same question.
- The game's own code has no licence file.
- Frame rate on a real graphics card, physical phones, Safari, Firefox and a real voice relay are unchecked.
