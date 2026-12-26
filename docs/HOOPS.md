# Distraction Curtain

The local branch is `codex-hoops`, based on `mini-games` at `6fbbd14`. The game ID is `hoops`.

The tested game and browser checks are at `eba40afe7d9caffd3071653e1c21d7eeb70f1ae4`. This includes the initial implementation in `a81b9cba357591673c68c62fdca69b2018de1102`. Merge the local branch to include both commits and this handoff. Nothing was pushed.

## Run locally

From the repository root, run `npm start` and open the localhost address it prints. The offline npm cache was incomplete, so this clone uses a separate copy of the existing dependencies from `minigames` after comparing the lockfiles. A fresh checkout uses `npm ci`. No package or lockfile change is needed.

1. Enter free roam and press **G**. Choose **Distraction Curtain** and **Play bots** or **Play friends**. The bot defaults to Easy. Change the level in the lobby or on your turn against a bot. For offline play, use `?solo`.
2. When the marker enters the green band, click, tap or press Space. Do it once for aim and again for power. There are five shots per player. If the scores tie, both players shoot once more per round until the scores differ.
3. On defense or while watching, choose a prop, then press **Open curtain** when you want the act to start. Arrow keys and Space also work. Each person gets one reveal per shot. Each of the eight acts has its own 15–20 second cooldown per person.
4. A make earns 2 points. An act running at either tap adds 1 point on a make, or 2 extra for consecutive makes through distractions. If a distracted shot misses, the defender gets 1 point. A miss or clean make ends the streak. The numbers are together in `client/core/games/hoops/timing.js` (`POINTS` and `SWAY`). Simultaneous reveals never multiply the award. The same scoring applies in sudden death.

## Merge notes

These are all the pre-existing files changed in this branch.

| Shared file | Change |
| --- | --- |
| `client/core/games/index.js` | Import and register the hoops rules. Keep other game entries when merging. |
| `client/three/arcade.js` | Import and register the hoops scene. Keep other scene entries. |
| `client/arcade-art.js` | Add the original SVG picker art under the hoops key. |
| `client/core/arcade.js` | During play, dispatch unseated inputs to an optional `watch(m, playerId, action)` hook. Only hoops opts in. The ID comes from match membership. Spectators cannot take a turn or clear a seat’s idle status. |

All other game code lives under the new `client/core/games/hoops.js`, `client/core/games/hoops/`, `client/three/games/hoops.js` and `client/three/games/hoops/`. Invite expiry, turn deadlines, absent-seat bots, results, rematch votes and aura use the shared match code. The normal match finish awards the winner and charges the loser once. There is no second game-specific aura call.

The server reads tap times within a bounded latency window, samples the same meter shown on screen, resolves rim and backboard contact and sends one path. The clients interpolate that path for the live shot and replay. Reduced motion holds the camera and props still and removes confetti and jumps. The meter, ball flight and replay remain visible. Sound effects use the shared mute-aware synthesizer.

## Verification

- All 119 tests passed on the tested game commit, including 10 new hoops tests. The offline smoke check also passed. Hub tests cover invite timeout, a silent seat, watcher permissions and departure, rematch voting, and one aura change per player. The two-human test observed +300 and −80 aura with no change for the watcher.
- The local Chromium match passed with two human seats and a watcher in separate contexts. One shooter used mouse input. The other used touch emulation at 390 × 812 with reduced motion. The watcher used all eight acts across ten shots. All guests agreed on the final 19–0 score. The script deliberately aimed one player wide to exercise the miss replay. Both players pressed rematch, the watcher left and the players continued.
- The solo Chromium check passed. It switched between Easy, Medium and Hard, used keyboard input for both roles and watched the bot shoot and distract. Seeded rules tests play complete matches at each level.

### Repeat the checks

- `npm test` runs the full suite. `node --test tests/hoops.test.js` focuses on rules, timing, acts, bot play, shared match behavior and the Three.js scene.
- `npm run smoke` builds and exercises the offline bundle without opening a browser.
- `node tests/hoops-browser.js` uses the shared arcade harness for two players and a watcher. `node tests/hoops-browser.js solo` checks bot controls. Run each on its own. Both wait for exclusive directory creation at `/tmp/campus-chaos-browser.lock` and close Chromium before removing their own lock. Captures stay in the ignored `test-results/hoops/` folder.

## Untested

I did not run on physical phones, Safari or Firefox, over a high-latency connection, or with a full crowd of connected browsers. Sudden death and extended inactivity were exercised in automated rules or hub tests. I did not manually listen to the audio mix or merge with the other agents’ work.

## Questions

No open questions. The scoring and cooldown choices above can be tuned independently in the hoops rules and timing module.
