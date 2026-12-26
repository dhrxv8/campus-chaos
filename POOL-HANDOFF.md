# Campus Chaos · 8-ball pool

The local `codex-pool` branch starts from `mini-games` at `6fbbd14`. Nothing was pushed.

- `baf9f6cf414245a7eccab40c89c7c1048e871ca4` adds the game and tests.
- `2c41310d6ebf2f6e1a9e17789b3685c5f8e701ea` is the final code revision. It clears old reactions as soon as the next shooter aims and checks that behavior in the browser.

Merge both commits in order or take the branch, which also includes this handoff.

## Run locally

From this clone, use Node 22 or newer. The existing dependencies were copied into the clone after checking that the lockfiles matched. No packages were added.

```sh
npm ci
HOST=127.0.0.1 PORT=0 npm start
```

Open the printed address, enter campus, press **G**, and pick **8-ball pool**. Choose **Play bots** for a quick game and select Easy, Medium or Hard at the table. For a friend, choose **Play friends**, invite a guest on the same campus and press **Start**. Other guests can watch from the mini games list.

- Tap, click or drag on the cloth to aim. The dashed line reaches first contact. Gold shows the object ball's direction and red warns of an illegal first hit.
- Use the chevrons or left and right arrows to fine-tune. Set power with the slider or up and down arrows. Press **Break** or **Shoot**, or use Space.
- Move the red dot on the white pad up for follow, down for draw, or sideways for cushion spin. Tap the centre to reset.
- With ball in hand, choose **Move cue** and tap clear felt. On the 8, tap a numbered pocket before shooting.

## Rules and integration

- A legal break pockets an object ball or drives four distinct object balls to cushions. A short break re-racks for the opponent. An 8 on the break is spotted. Opening placements and break scratches stay behind the head line.
- The table stays open after the break. The first legal pot assigns groups. If both groups fall, the first down decides. A legal own-group pot keeps the turn. Missed contact, the wrong first ball, a scratch, or no pot and no rail after contact give the opponent ball in hand.
- Only the 8 requires a call. The shooter must start the stroke with their group cleared. An early 8, wrong pocket or foul while sinking the 8 loses.
- Each turn has 32 seconds. The timeout takes a shot and the existing arcade handles repeated inactivity, return to a seat, spectating, rematches, invite expiry and aura. There is no separate pool payout.
- The server or solo match simulates one stroke and sends sparse per-ball paths and contact times. Clients interpolate against the match clock. Pool uses the existing cup-pong replay timing helpers for the winning close-up. Spin is a tabletop approximation. There are no jumps or airborne shots.

## Shared files changed

| File | Merge detail |
| --- | --- |
| `client/core/games/index.js` | Import pool and include it in the games registry. |
| `client/three/arcade.js` | Import the pool stage and include it in the stages registry. |
| `client/arcade-art.js` | Add the pool card's original inline SVG. |

Keep the other branches' game entries in all three places. The rest of the implementation lives in the two pool modules, their pool subdirectories and the two pool tests. The scene generates its own textures and props, uses the shared student rigs, and synthesizes effects through the existing audio kit.

## Verification

```sh
node --test tests/pool.test.js
npm test
npm run smoke
node tests/pool-browser.js solo
node tests/pool-browser.js
```

- All 13 pool tests passed. The full suite passed all 119 tests on two consecutive runs. The first run missed the existing cup-pong assertion about a bot taking over for Bob and cancelled a nested test. No changes were made to those tests or to cup pong.
- The standalone build and offline smoke harness passed.
- The solo Chromium check exercised touch input, power, spin, Hard selection and the bot's reply. The online check used separate guest contexts in one Chromium browser, desktop mouse and emulated phone touch. In a 26-stroke rack Ann took 12 shots, Bo took 14 and won on a called 8. Ann won a second rack in 16 strokes. On the final code revision both guests took nine strokes and Ann won on the called 8. Every shot passed the check that the previous reaction had cleared. The check compared both players' tables, scores and results, verified a single rematch and saw a bot cover a departing player. An earlier attempt reached an early-8 loss and found that the browser lock was missing on cleanup. The driver now adds its own marker to the lock and checks ownership before releasing it.
- The two-player driver reads public positions and the camera projection to plan strokes, then uses the actual controls. It does not set scores or ball positions. Each browser job waits for the shared directory lock at `/tmp/campus-chaos-browser.lock`, runs one browser and closes it before releasing its own lock. Captures go to the ignored `test-results/pool/` directory.

## Limits and questions

Touch was emulated in Chromium. Physical phones, Safari, Firefox, lossy networks and a third live browser spectator were not tested. Spectator permissions, background inactivity and invite expiry were checked through the game and hub tests. No deployment was attempted.

No blocking questions. The merge decision to revisit is whether the lounge should keep calling only the 8 or require a called pocket for every object ball.
