# Adding a mini game

A game is two files plus one line in `client/core/games/index.js` and one in `client/three/arcade.js`.

## Rules: `client/core/games/<id>.js` (pure, runs on the server and in solo)

Default export: `id, title, blurb, how, tint, seats: [min, max], even?, options?: [{ key, label, values: [labels] }]` and

- `begin(m)`: set `m.play` (public, plain JSON). `m.memo` is private scratch space.
- `watch(m, id, a)` (optional): the same from someone watching. `id` is theirs, checked by the match. They have no seat, so never let it end a turn.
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

# Challenging someone from outside the panel (phone, chat, profile card)

In the client, `games` in `client/main.js` is the object `arcade()` returns:

- `games.games`: `[{ id, title, blurb, tint, seats }]` for a list to pick from.
- `games.challenge(playerId, gameId)`: makes a match only the two of them see and asks the other player, at any distance on the same campus. It starts the moment they accept. Close your own screen first.

The raw message is `{ t: 'match', op: 'challenge', id, game }`. The other player gets `{ t: 'match', kind: 'invite', duel: true, code, game, from, id, seconds }`, and the shared popup already handles it. To answer from your own screen, send `op: 'join'` or `op: 'decline'` with that `code`.

The challenger sees `state.match.asked`: `[{ id, name, state, until }]`, where `state` is `waiting`, `no`, `busy`, `gone` or `quiet`. Two people who challenge each other to the same game land in one match.

A friend on another campus cannot be challenged this way. Send them the link from "Copy invite link" (`?room=…&match=…`).
