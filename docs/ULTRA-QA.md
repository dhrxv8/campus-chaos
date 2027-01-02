# Campus Chaos playtest report

**Decision** · Ready for a local playtest. Public launch, exact street-level fidelity and sustained 60 FPS remain open.

## Acceptance checklist

| Area | Result | Evidence and limits |
| --- | --- | --- |
| Shared game | Pass | `npm test` passed 407 of 407 tests with no skips. The same 407 checks and the production probe passed with Node 22.24.0 as well. `npm run smoke` built the standalone file and checked startup, menu, movement, tutorial and reload. |
| Tempe geography | Partial | Reviewed [52 sites individually](TEMPE-52.md) using the stored ASU pins, aerial overlays, game scenes and walking-height views. The gallery loaded all 156 images and its controls at 1370 and 390 CSS pixels. Roof comparison was possible for 48. All 52 remain approximate. |
| Paths and collisions | Pass for routes tested | `node tools/walk-campus.js STADS VDSB ALBER` replayed the gold line from Palm Walk, Old Main lawn and those three markers to all 240 ASU destinations. All 1,200 reached their targets. Real door access and every off-route path remain unconfirmed. |
| Monsoon Courier | Pass | Two browser profiles saw the delivery. A player summoned with U, mounted with E, steered, braked with Shift, dismounted and jumped. Tests cover duplicate calls, obstructed sites, bridge decks, stale reservations, remote poses and disconnection. Summon on open ground away from bridges. Two clients crossed the 1931 Mill Avenue bridge on separate scooters and the 1994 bridge together in a golf cart, staying connected throughout. |
| NPCs and voices | Partial | Behavior tests cover paths, separation, animation and contextual reactions. Four synthetic voices supply 56 original lines. Offline decoding found durations of 1.128–3.912 s and 26.064 s of campus ambience. Other lines may use device speech. All game tests stayed muted. Naturalness and audible balance remain unassessed. |
| Story | Pass for scripted progression | `tests/story.test.js` exercises all four chapters through the final exam, team progression, failures, checkpoints and saves. The browser test checks onboarding, route, retry, roll call and chapter two access, with controlled timing and positioning. A two-client run also exercised the timed sprint. A first-time human playthrough of all four chapters is still needed. |
| Aura | Pass for cases tested | Covered gains and losses, diminishing returns, the daily limit, achievements, unlocks, restored progress, inactive opponents, repeat opponents and concurrent guest tabs. Verified the journal at desktop and touch sizes. Rewards are adjudicated by the online simulation. |
| Multiplayer and voice | Partial | Local browsers exercised chat, private and open rooms, invitations, decline, rematch, fake-microphone WebRTC links, voice range, library rules, crew chat and a two-player couch delivery with 100% condition. Physical microphones, separate networks and a deployed relay remain untested. |
| Controls and rendering | Partial | Movement, action keys, steering, camera orbit, recenter, sensitivity persistence, quality controls and day and night captures passed. Graphics checks collected browser errors and failed asset requests. No such failures appeared in the completed runs. Real phones and gamepads need device testing. |
| Server and persistence | Pass locally | `node tests/staging-probe.js` exercised the production entry point, allowed and rejected origins, two guests, movement, chat, a purchase and a restart. `npm run load -- 100 360` simulated 100 clients in two rooms over 360 ticks. The 95th percentile was 8.69 ms and the 99th was 10.37 ms with zero ticks over budget. Hosted capacity is unknown. |
| Hosting | Planned | [Deployment and rollback](../DEPLOYMENT.md) covers a single Node service, shared HTTPS and WebSocket origin, persistent disk, health checks and TURN. No public deployment or paid infrastructure was created. |

## What the map checks establish

The [site ledger](TEMPE-52.md) records the remaining uncertainties by facility. A median can hide inconsistent roof edges and equipment. Of 308,289 comparable surface cells, about 15.7% differed by over 1 m. Fifteen sites exceeded 10%. Apache parking, College Avenue Market Place, Orchidhouse and Engineering Center F are the highest priorities for another survey. The Tempe District Utility Plant, Locker Annex, Mill Avenue Student Housing and University Gateway Building lack comparable historic roofs.

The live ASU polygon service returned an error and the sampled Google viewpoints yielded no usable street imagery. Field photos or accessible street views are needed to confirm entrances, facades, courtyards and surrounding paths. The [broader register](CAMPUS-CHECK.md) has a different scope from the ASU pins. It lists 360 named buildings, of which 133 match the reviewed features, 120 have survey work, 29 need work and 78 await a first check.

## Graphics measurements

Chrome ran headless through Metal on an Apple M2 at a 1920 × 1080 viewport. Each row shows average frames per second from a five-second stationary sample after a 2.5-second warmup. Low renders at 1280 × 720. Medium and High render at 1920 × 1080. Memorial Union uses rain at night. The stadium uses daylight. Both location tests use Medium.

| Run | Medium | Low | High | Back to Medium | Memorial Union | Stadium |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| First | 60 | 60 | 60 | 60 | 58.4 | 60 |
| Second | 60 | 60 | 56.4 | 60 | 60 | 60 |
| Repeat with overlapping checks | 60 | 60 | 59.2 | 60 | 49.6 | 57.4 |
| Isolated repeat | 60 | 60 | 59.8 | 60 | 60 | 60 |

The first menu appeared in 5.1–6.3 seconds in the completed runs. The JavaScript heap after forced collection grew by about 5 MiB across the first two individual sequences. A short run cannot rule out longer-term memory growth. Medium is the first setting to try for 1080p. Sustained 60 FPS in motion and on other hardware is unconfirmed.

In a separate fresh local preview, the first game load took 9.96 seconds and the online campus was ready in 15.779 seconds. These observations are separate from the graphics samples and do not guarantee load times on other runs or devices.

## Failure log and retests

- **Fixed and retested** · The roll-call replay could begin at the finish. A teammate leaving the delivery mission could move a player remotely. Saving from a second tab could lose progress. Idle or duplicate arcade seats could generate Aura. Observers could see a double offset when a rider stepped on. Each received a focused regression check.
- **Fixed and retested** · Rechecked collision at the band building approach, the voice control hit area and the wait for nearby character models. Slow model loads can still finish after the bounded loading wait.
- **Test repairs** · The offline harness needed current dialog and cloning behavior. A Pong handover fixture sometimes finished the game too early. A pool spectator fixture expected a payout without play. The updated tests passed in the combined suite.
- **Arcade reconnect** · The browser check first waited for a status button hidden while playing. It then requested a rematch from only one player. The final verification passed with three browser profiles. Players voted for a rematch, kept their seats and exited successfully.
- **Intermittent** · One graphics run exceeded the 45-second online wait. The failure capture showed the game already in play. The cause is unconfirmed. Two reruns completed. Keep tracking the join time on cold starts.

## Repeat the checks

Run the checks in the [playtest guide](PLAYTEST.md) one browser session at a time with game audio muted. Run the graphics test alone on an idle machine. The browser checks for this pass used `tests/arcade-browser.js`, `tests/bridge-browser.js`, `tests/story-browser.js`, `tests/browser.js`, `tests/summon-browser.js`, `tests/aura-browser.js`, `tests/voice-live.js`, `tests/phone-live.js`, `tests/phone-games-live.js`, `tests/couch-browser.js`, `tests/challenge-browser.js` and `tests/graphics-browser.js`. Keep a separate guest profile and data directory for playtests.
