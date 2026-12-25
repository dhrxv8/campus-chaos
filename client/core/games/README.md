# Adding a mini game

A game is two files plus one line in `client/core/games/index.js` and one in `client/three/arcade.js`.

## Rules: `client/core/games/<id>.js` (pure, runs on the server and in solo)

Default export: `id, title, blurb, how, tint, seats: [min, max], even?, options?: [{ key, label, values: [labels] }]` and

- `begin(m)`: set `m.play` (public, plain JSON). `m.memo` is private scratch space.
- `act(m, seat, a)`: one player's input. `a.type` plus their numbers. Trust nothing: check turn, phase, type, `Number.isFinite`, clamp.
- `tick(m, dt)`: 20 times a second.
- `bot(m, seat, dt)`: called each tick for every bot or absent seat.
- `timeout(m, seat)`: the deadline from `m.clock(seat, seconds)` passed. Play something sensible for them.
- `result(m)`: `null` until finished, then `{ winners: [seat], headline, sub, places: [{ seat, label }] }`, best first, every seat listed.

`m` gives you: `now` (absolute game time), `seats` (`{ id, name, bot, away, style }`), `options`, `rand()`, `clock(seat, seconds)` / `clock(null)`, `emit(kind, data)` for one-off moments.
`m.play.score[seat]` is shown beside each name. Only changed top-level keys of `play` travel, so keep big values (a shot path) and busy values (live aim) in separate keys. Use absolute times, never countdowns.

**Shots:** simulate the whole shot once on the server, publish a compact path and a start time, and let clients replay it against `now`. Never simulate on clients.

## Scene: `client/three/games/<id>.js`

`export function create(kit)` returns `{ hour?, frame(f), key?(code, down), pointer?(kind, x, y, event), wheel?(dy), event?(e, state), dispose?() }`. `kit.root` is a group already in the scene; put everything under it.

- `kit`: `T, root, scene, camera, unit, height(tx, ty), sites, body(style), sfx, hud (div), act(type, data), shake(power)`.
- `frame({ state, match, play, me, now, t, dt, focus, tag })`: set the camera and copy the point of interest to `focus` (shadows and campus detail follow it). `now` is a smooth copy of server time. `me` is your seat or -1 when watching. `tag(worldVec3, text, fg?, bg?, size?)` draws a label. `play` may be empty (`{}`) in the lobby, and `frame` still runs then and after the result.
- `kit.body(style)`: `{ root, person, bones, animate(t, { speed, emote, sitting, pose, mix }), remove() }`. `pose` maps bone names to `[x, y, z]`: `spine neck shoulder1 shoulder-1 elbow1 elbow-1 hip1 hip-1 knee1 knee-1`. Do not reach into actors.js in any other way.
- Campus is 1.6 m per tile: world x = tile x * `unit`, z = tile y * `unit`, y = `height(tx, ty)`. Another thread is rebuilding the map, so stand on your own deck, never on campus colliders.
- Flag your own one-off geometry with `geometry.userData.own = true` so it is freed on leave.
- Kinds of event `left`, `back` and `cheer` come from the match core. The rest are yours.
- Send live aim at most 8 times a second. The socket closes on floods.
