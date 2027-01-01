# Campus Chaos • Tempe premiere

## Current trailers and cast review

Open the files in `cinematic/exports`. Both trailers are 1080p, 24 fps private review edits of the supplied Sheck Wes recording with explicit language. Each uses a single uninterrupted section at the original speed. The game opening keeps the project's separate score.

| File | What to look for |
| --- | --- |
| CAMPUS-CHAOS-First-Period.mp4 | 48.5 seconds. The dash to an 8 a.m. lecture uses 33 shots with cuts on a 146 BPM grid. |
| CAMPUS-CHAOS-First-Period-720p.mp4 | Smaller copy of the short cut for private feedback. It keeps the same AAC audio stream. |
| CAMPUS-CHAOS-Student-Continuous.mp4 | 90 seconds. Keeps the roommate texts and earlier narrative. The song starts further into the recording to line up with the chase. |
| CAMPUS-CHAOS-Looks.html | Pick an outfit for each student, switch between close-up and full-body views, then copy the six codes. No network or save file required. |
| CAMPUS-CHAOS-Cast.jpg | The six default leads in character selection order, rendered under cinematic lighting. |

The comparison uses the actual 3D rigs. A shows the crowd styling, B the playable defaults, and C alternate hair and gear. The page is for review. It leaves the game save unchanged. Run `sh cinematic/src/build.sh`, then `node cinematic/src/fitting.mjs`, `node cinematic/src/compare.mjs` and `node cinematic/src/cast-review.mjs` to update those previews.

Run `PYTHON=python3 zsh cinematic/continuous.sh /path/to/original.m4a` from the game root with the dependencies and game snapshot listed below. The script checks the supplied file against the original recording, uses the existing title and wide shots where present, and writes new footage in `test-results/v2/rushes`. To update just one take, run `FILM_DIR=test-results/v2/rushes REDO=1 node cinematic/src/record.mjs pass` before rerunning the script. The optional opening refresh uses the original `test-results/premiere/opening.wav`.

The new audio checks compare each half-second of the final AAC stream with the corresponding piece of the supplied recording. See `first-qc.json`, `long-qc.json` and `first-sync.json` in `test-results/v2`. Music stays local to the review workflow.

## Earlier Student Cut • 90 seconds with comedy pauses

The three earlier exports below share the original audio pauses and roommate texts. The original game opening, standalone logo and vertical teaser keep their own edits.

| Export | Size | Picture |
| --- | --- | --- |
| CAMPUS-CHAOS-Student-Cut.mp4 | 1920 × 1080 | Native 3D render and student captions |
| CAMPUS-CHAOS-Student-Cut-UHD.mp4 | 3840 × 2160 | Native UHD animation and typography over enlarged game plates |
| CAMPUS-CHAOS-Preview.mp4 | 1280 × 720 | Smaller copy for sharing privately |

The Student Source archive includes the game and camera sources, clean game intro, title renderer, new title plate, all timing data, dialogue, the 24-bit effects mix, quality reports and contact sheets. The original song stays in the separate M4A you supplied. Use that exact file to reproduce the music edit. The path is an argument and the audio match is checked against the recording's hash.

From the project root on a Mac with the dependencies below, run the following command with your M4A path. This script only builds the long trailer.

```sh
PYTHON=/opt/anaconda3/bin/python3 zsh cinematic/recut.sh "/path/to/original.m4a"
```

- Change the shot boundaries, texts and character jokes in `cinematic/src/student.mjs`. It writes a 24 fps edit list, copy, graphic cue data and the frame numbers for notification sounds.
- `cinematic/title/student.h` draws the message bubbles, payment alert, character labels and captions. `punches.h` controls the three reaction zooms. `render.mm` has a student-only tagline.
- `cinematic/gameaudio/comedy.py --student` maps Foley, pings and four existing NPC lines to the new cuts. `song.py` edits the supplied file at native speed and reduces its level around the game voices. `student.sh` combines these tracks with the final picture.
- With existing picture intermediates, run `zsh cinematic/student.sh hd remux` and `zsh cinematic/student.sh uhd remux` after a mix revision. Then run `zsh cinematic/preview.sh`.
- `cinematic/src/confirm-edit.py` checks the recording's timing against the actual AAC stream. `sync.py` checks shot changes and nearby audio attacks. The 35 grid positions include the edges of pauses. The separate onset count covers the 31 cuts made while the song is audible.

## Play the game

Open `Tempe-Simulator.html` from the game folder after a build, or use the web server described in the root README. Select **Play the story**, choose a character and confirm. **Replay opening** on the title screen works without joining a room. Sound starts muted. The player offers captions, volume, pause, a skip button, Esc, or a 700 ms hold on Space or the picture. Holding the skip button also works.

The 30-second film is a fixed performance by Moonwalk Guy, the default for new profiles. A different selected avatar takes over as the picture dissolves into live play. Invitations, free roam and returning story saves bypass the film. The game connects in the last 1.5 seconds. It waits until control has returned and any optional practice is complete before starting the 90-second Murdock Lecture Hall objective. If playback fails, the game continues.

## Earlier score version and companion exports

| File ending | Duration | Picture | Use |
| --- | ---: | --- | --- |
| Reveal-UHD.mp4 | 90 s | 3840 × 2160 | Hybrid UHD master with native 4K graphics and enlarged 1080p game footage |
| Reveal.mp4 | 90 s | 1920 × 1080 | Native game render with the full end tag |
| Opening.mp4 | 30 s | 1920 × 1080 | Standalone version with visible captions and chapter title |
| Teaser.mp4 | 15 s | 1080 × 1920 | New 3D portrait camera renders and vertical logo |
| Logo.mp4 | 6 s | 3840 × 2160 | Native animated title, tagline and release card |
| Thumbnail.png | Still | Landscape | Illustrated promotional key art based on the game and wordmark |

All movies are 24 fps H.264, with stereo 48 kHz AAC and the MP4 index at the beginning. The game serves its own clean picture from `client/assets/arrival.mp4` with switchable text. The standalone SRT files reproduce the on-screen script. Leave them off when watching the captioned masters. `Dialogue.csv` gives in and out times for recording.

The earlier reveal mix contains the original game score, designed sound effects and short recorded NPC exchanges. The lead dialogue, narrator, and Polytechnic joke are on screen. There is no lead vocal take in these cuts. Sound was checked by digital analysis with playback muted.

## What was filmed

The production archive includes two snapshots. The integrated playable game at the root uses the main project at `f722564` plus the opening changes. The cinematic reads its mesh, vehicle, material, motion, dialogue and campus data from the included `worktrees/game` client at `610e575`. This second client is source material for the renderer. It includes the Monsoon Courier and newer campus work. The project uses its local campus geometry. No photorealistic tile service or external key is required.

The reveal and teaser are scripted cinematic sequences. At 64 seconds, three characters move using the Game simulation, with the first starting a story mission. The other shots use directed performances. The party, podium blocking, props, lighting, camera work, and floating score typography are for the film. The aura amounts match the mission and cringe values in the asset snapshot. Neither film documents a live multiplayer or proximity voice session. See both CREDITS files for asset terms and map attribution.

## Edit and rebuild

Start in the extracted project root. Use macOS on Apple silicon with Xcode command line tools, the system Avenir Next fonts, Node and npm, FFmpeg and ffprobe with H.264 and AAC, Cairo, libwebp, libjpeg-turbo, Python 3, NumPy and SciPy. The native build uses the Apple Silicon Homebrew headers and libraries in `/opt/homebrew`. The original edit used Node 26.7, FFmpeg 9.0.2, Apple Clang 21, NumPy 2.4.6 and SciPy 1.18.0.

```sh
npm ci
npm run build
node --test --test-concurrency=3 tests/*.test.js
```

Those commands rebuild the playable release with the supplied opening. A full offline render is computationally expensive. The following rebuilds the earlier game-score version and companion movies.

```sh
PYTHON=/opt/anaconda3/bin/python3 zsh cinematic/rebuild.sh
```

Use the path to any Python 3 installation with NumPy and SciPy if yours differs.

- `cinematic/src/shots.mjs` controls duration, camera position, aim, focus, roll, lighting, cast and action. `tile` converts a 3D tile position to metres. `point` takes tile X and Z plus an optional height in metres. All `offset` values are metres.
- `cinematic/src/scene.mjs` adapts the game scene, rigs, skeletal poses, skin palettes and morph targets to the CPU renderer. `scene.h` and `light.h` handle triangle clipping, shadows, sky, water, atmosphere, focus and grading.
- `cinematic/src/timeline.mjs` orders the edits and specifies portrait trims and fields of view. Separate JSON files under `test-results/premiere` record all cut points and lengths in frames. Preserve 24 fps.
- `cinematic/title/render.mm` draws the original letter paths, mountain layers, sun and independent reveal beats. `overlay.mm` supplies the typography, captions and credits. Keep the opening text equal to `client/arrival-cues.js`. The caption exporter checks that they match.
- `cinematic/gameaudio/render.py` creates eight 30-second stems at 120 BPM. `foley.py` builds the stereo effects. `mix.py` arranges the score, cuts the triggers, pans voices and ducks music around the game's NPC takes. The Audio archive includes the editable stems, alternate mixes, finished WAVs, Foley cue sheet and original NPC sources.
- The release assets are in `cinematic/exports`. Local rushes and contact sheets are scratch files under `test-results/premiere`. The production archive includes the source needed to recreate them. It omits the scratch videos and duplicate delivery MP4s.

### Individual shots

```sh
sh cinematic/src/build.sh
PROOF=1 W=640 node cinematic/src/record.mjs strike race lookout
REDO=1 node cinematic/src/record.mjs strike
VERTICAL=1 REDO=1 node cinematic/src/record.mjs strike
sh cinematic/title/overlay.sh
zsh cinematic/finish.sh trailer teaser
zsh cinematic/uhd.sh
node cinematic/src/captions.mjs
node cinematic/src/verify.mjs
node cinematic/src/contact.mjs
```

Reassembling requires the other rushes and title plates from a full render. Existing clips are reused unless REDO is set. The renderer locks time to frame indices and seeds the game random number generator at process start. Repeating the same batch order reproduces performance timing. Rendering a different subset may change background variations, blinks or glances. The proof command produces three silent inspection frames per camera. Verification decodes every stream to a null sink, checks presentation timestamps, frame counts and true peaks, and records black or near-static intervals for visual inspection. The held logo and character introductions intentionally pause.

The illustrated thumbnail is a finished raster source. The title animation itself uses editable vector paths and has no dependency on that illustration.
