# Tempe release plan

Each phase builds on the same client and authoritative world. Keep solo play available throughout.

1. **Geographic prototype** — Project WGS84 into local metres. Walk Palm Walk, inspect Hayden, Old Main and Mill, match street bearings and verify hill elevation. Try the scene with the imagery key unset.
2. **Student movement** — Replay inputs on both ends. Check obstacles, water, benches, stairs, jumping, sprinting, camera clearance and the Hayden interior. Compare a timed walk with the mapped distance.
3. **Shared campus** — Join a second browser by code, walk and wave, then test nearby and campus chat on opposite ends of the world. Test voice with two headsets. Verify blocking, room limits and reconnection.
4. **Campus life** — Save a character, meet at a pin, sit, take a tour and play a mission. Review district activity at dusk, landmark labels and low-end rendering.
5. **Launch** — Exercise bots, moderation, optional tile failure and TLS. Before a general launch validate licensed live imagery and attribution in the target region, real TURN connectivity, independent browsers and phones, storage and backups, production identity controls and host credentials. Verify routes against current closures and accessible entrances in person.

An initial guest playtest can run on one Node host. Scale with independent room workers and a room directory before introducing multiple replicas. Move shared durable records to a managed database when operating across hosts. No automated check can certify every façade, temporary path or building entrance.
