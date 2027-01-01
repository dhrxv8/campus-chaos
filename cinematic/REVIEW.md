# CAMPUS CHAOS • Cut review

## Student Cut

A roommate looking for a missing student ties the 43 shots together. The palm-tree reveal holds on a typing indicator. The payment notification follows the lightning. The cat gets a silent close-up. The last look plays without music after the Polytechnic line.

Two visual passes covered the full 90 seconds, sampling both sides of every scene and one frame each second. Separate checks covered text placement, character punchlines, the last look and the title. The music is the supplied M4A at original speed, with effects and existing game dialogue mixed underneath the text gags. The new edit leaves the other films alone.

At 24 fps, the 35 planned beat positions are each within half a frame of the 146 BPM grid. All 31 cuts during music have a measured attack within 65 ms in the mixed track. The first frame of the title is black, so the bass entrance follows the transition by one frame. The detector also marks the following frame, where the sunset brightens fastest. The three AAC exports matched the source timing at 28 probes apiece. Playback was muted during production and QC.

The extracted game source produced a byte-identical standalone build. One run of the existing Pong test missed a bot takeover. The case passed three isolated reruns and all 278 tests passed on the next full run. No Pong behavior was changed.

## Earlier game-score cut

The 90-second reveal has 43 shots. Two visual passes sampled the full cut at one-second intervals and at two positions within every shot. A closer look covered the scooter arrival, all seven character transitions and the post-credit reaction. The contact sheets are in `test-results/premiere/qc` in the production archive.

## Changes from review

| Sequence | Change | Reason |
| --- | --- | --- |
| Arrival at Old Main | Reframed the stage and the President against the building | The fountain obscured the podium in the earlier angle. |
| Character introductions | Adjusted the camera at the library desk and kept names separate from dialogue | Study Gremlin's eyes and expression need to read over the laptop. |
| Scooter race | Reframed the riders in the portrait camera | Both scooters need room in the vertical edit. |
| Title and post-credit scene | Ended the release card before the runner's entrance and left a silent look after the last line | The punch line depends on seeing the two students react. |
| First story launch | Matched the final camera position to the Palm Walk spawn and delayed the objective clock | Players keep their full time to reach Murdock Lecture Hall. |

## Playback checks

| Cut | Frames at 24 fps | Integrated loudness | True peak |
| --- | ---: | ---: | ---: |
| Reveal HD | 2,160 | −14.2 LUFS | −1.3 dBTP |
| Opening | 720 | −16.0 LUFS | −1.5 dBTP |
| In-game opening | 720 | −16.0 LUFS | −1.5 dBTP |
| Vertical teaser | 360 | −14.0 LUFS | −1.3 dBTP |
| Logo | 144 | −16.1 LUFS | −2.5 dBTP |

The verification reports in `test-results/premiere` give the frame timestamps check, duration, peak level, detected holds and checksum for each delivered movie. The extended hold at 78–84 seconds is the animated title. The edit cuts to black at the start, the break before the lightning, the title impact and the end of the joke.

## Release considerations

The staged scenes use game models and animation with offline lighting, camera moves and directed action. The separate portrait edit uses its own 3D camera. The HD render is the source for the UHD environments. The UHD graphics and logo are rendered at full resolution.

The original music and effects mix includes existing NPC voice clips. The 20 reveal lines and seven opening cues remain on screen. The lead narration and character performances still need recording. The timing sheet in `cinematic/exports/Dialogue.csv` gives an actor, exact line and available time for each cue.

Development remained muted. Digital metering and decoding cannot assess vocal delivery or the subjective balance on speakers. Automated tests cover first use, replay, skipping, missing video, multiplayer joins and the first objective. Browser restrictions prevented an interactive end-to-end viewing of the final handoff.
