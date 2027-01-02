# Changes

## January 1, 2027 • Integration branch

- Integrated the shared game with the map, graphics and campus-life branches. Preserved both asset lists and the existing wire protocol.
- Refitted the student faces, sleeves, glasses and accessories. Adjusted gait, idle posture, eye motion and speech. Added a shared texture cache for two rigs and capped texture resolution by quality.
- Matched the seated pose to the rendered bench, placed hands on thighs and added a separate grass pose. Fixed rear approaches so seated players face away from the backrest on both clients. Added contact tests using the deformed jeans and shoes of all six students.
- Repaired blocked student routes, corrected first-tick movement and added brief local activities at Cady Mall, bridge crossings, rail stops and the summit.
- Moved the Old Main directory clear of the stairs, refined Memorial Union doors and canopy, reduced repeating glass glare and varied wall surfaces. Added the latest survey of 52 entrances, including 32 additional doors. Updated The Marshall and the south façade at the Farmer Arts District. Fixed colour channel packing in native renders.
- Compared all 31 inherited infill footprints with June 2025 aerial data. Removed one cleared site, reduced two oversized collisions and retained 30 structures.
- Reduced distant tree and trim detail, bounded texture sizes and added a spawn view to the rendering budget. Added Mac process sampling and multi-frame scene counts for software runners. The coarse shadow pass skips subpixel trim.
- Restored the offline movement and saved GPA check. Added two-client chat and disconnect coverage. Ran muted multiplayer and audio-level checks on the integration branch.
