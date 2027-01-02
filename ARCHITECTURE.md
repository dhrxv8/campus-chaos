# Campus Chaos architecture

## Play and networking

`client/main.js` owns the lobby, story handoff, camera input, HUD and frame loop. The story starts on Palm Walk. Free roam starts at the Old Main lawn. `client/core/game.js` runs shared rules at 20 ticks per second. The online server owns player state and room membership. The offline build uses the same rules locally.

`server/index.js` serves the client and hands WebSockets to `server/socket.js`. `server/validate.js` checks incoming messages. `server/hub.js` manages sessions and rooms. Snapshots and pose fields travel through `client/core/wire.js`. Voice signaling is separate from movement. A fake microphone check verifies browser negotiation and remote tracks. Real devices and remote relay connectivity still require a separate playtest.

## Space and motion

The map uses 1.6 metres per unit. `client/geo/navigation.js` owns movement clearance, surface height and furniture. `client/geo/walks.js` searches paths and makes bounded detours around previously unmapped obstacles. Shared footprint data controls geometry and collision. `client/geo/doors.js` positions door panels at recorded entrances. A panel alone does not enable entry to a building. The [building survey](docs/CAMPUS-CHECK.md) records the confidence of the visual match.

`client/core/npcs.js` controls which students are active. `client/core/campus-life.js` chooses destinations, routes, stops and gatherings. Local breaks reuse ordinary students, pose numbers and existing conversation limits. They create no new network message. The campus sound mix is in `client/soundscape.js`.

## Rendering

`client/three/view.js` builds the campus, batches compatible walls and runs the culler before drawing. The static paint index puts thin trim last. Distant blocks shorten the drawn range and restore it nearby. The coarse shadow map also skips trim narrower than one shadow texel. The main pass retains its own range. The culler splits palm instances between full and distant meshes. Both levels share the same leaf layout. Tree and garden instances are filtered against a widened view including shadows. `slim.js` packs vertex attributes and releases eligible CPU copies after upload. A lost WebGL context requires a page rebuild.

`people.js` loads a shared hairstyle atlas and individual skinned bodies. The third student and Sterling share texture objects while retaining separate fitted geometry. `gear.js` fits accessories to the model. `motion.js` uses the bench surface height from `geometry.js` and solves leg and hand placement. The renderer applies the seat offset along local Z. Both simulations and the furniture share the same front direction from `seatSide`. Grass lounge uses a distinct pose and no bench reservation.

`meter.js` reads renderer counters and estimates buffer and texture storage. `tests/budget.test.js` counts a static main pass. Browser counters include the other passes and moving actors. Treat heap, GPU geometry, texture storage and process resident memory as separate measurements.
