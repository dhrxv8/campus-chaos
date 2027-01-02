# Campus Chaos priorities

Use the [QA report](QA_REPORT.md) for measured results and the [handover](HANDOVER.md) for the integrated checkout. Develop and review on a branch. Keep the current map, saves, rooms, parties, voice and missions working throughout.

## 1. Students in motion

- Compare the [six rigs](docs/screens/students.jpg) in the live character picker, on Palm Walk and in multiplayer. Focus next on thumb placement, wrist rotation, fabric at the shoulders, hair edges and skin in direct sun. Check glasses, backpacks and towels in profile.
- Review turns, sprint stops, seated transitions, grass, speech, emotes and scooter grips from both players’ cameras. Preserve sole and seat contact for every body type. Check an actual close-up before calling the cast photorealistic.
- Review the pre-rendered opening separately. Decide which shots need a new render after the live cast is approved.

## 2. Map accuracy and movement

- Start with [the photo review](QA_REPORT.md#campus-photo-review). Match the stadium southwest gate from a comparable camera and check the inferred Memorial Union door spacing. Confirm the back sides of Tooker and the Mill storefronts.
- Work down [the named buildings](docs/CAMPUS-CHECK.md) with 27 in need of work, followed by 78 with only shape checks. Keep provisional elevations marked. Edit the source in `tools/campus-check.js` and regenerate with `node tools/campus-check.js` and `node tools/building-list.js`.
- Revisit the ambiguous infill sites in the [aerial review](QA_REPORT.md#aerial-review) with newer imagery or ground-level views. Check changes since June 2025 before removing more outlines. Walk approaches to the 32 newly drawn door panels. Confirm collision and camera clearance around stalls, seats, shade structures and parked cars.
- Check Cady Mall, the bridges, rail stops and A Mountain at different times. Watch a passing group from arrival through departure. Preserve gradual arrivals and avoid repeated lines.

## 3. Hardware and playtests

1. On an 8 GB MacBook Air run the [measurement procedure](QA_REPORT.md#performance) at 1080p, one workload at a time. Verify the Medium 400-call and 1.2-million-triangle goals over many frames, including shadow refreshes. Measure cold startup against ten seconds. Track High geometry, textures, heap and resident memory independently. The combined estimate still exceeds 300 MB.
2. Check context loss and recovery, long walks, destination changes and the overhead view. Profile Gammage first among the remaining high-cost landmark views. Reduce allocation for distant blocks before reducing close-up face detail.
3. Keep automated browsers muted. Check the actual Mac speaker and headphone mix separately, especially dialogue by the fountain, indoors, in weather and during voice chat. Confirm music and effects sliders affect only the intended sounds.
4. Test a party with two real devices on different networks. Verify distance falloff, push-to-talk, blocking, reconnects, relay use and chapter saves after a restart.

## 4. Release

Obtain source and permission records for the five inherited recording packs, or replace them. Check accessibility, persistent storage, backups, moderation and capacity using the [release checklist](docs/DEPLOYMENT.md). Public deployment needs explicit approval.
