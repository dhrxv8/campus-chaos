# Campus Chaos verification

The integrated game is on [claude/project-thread-aedjig](https://github.com/dhrxv8/campus-chaos/tree/claude/project-thread-aedjig). The runs below were made on `codex/next`, which it contains; results for the joined version are under [January 2](#january-2). This report distinguishes the game tests, an instrumented software browser and local native renders. No public release was made.

## Test coverage

- [First integrated browser run](https://github.com/dhrxv8/campus-chaos/actions/runs/53214336221) passed 546 unit tests after the route and offline fixes. Before those fixes, the combined map and simulation left student trips blocked and the old offline check failed.
- [Second graphics run](https://github.com/dhrxv8/campus-chaos/actions/runs/53230909462) passed all 549 unit tests, the offline harness, two-player browser checks and the audio checks. A previous attempt to time painted frames on software rendering timed out. The replacement sample suppresses rasterization and omits FPS on that runner.
- [Integrated map and performance run](https://github.com/dhrxv8/campus-chaos/actions/runs/53232397567) at `63af1d1` passed all 552 unit tests with zero skipped. The production server probe used two guests on loopback and verified saved progress through a restart. Offline play, the two-client browser test, audio levels and both scene samples passed. The subsequent changes refine brow fit and jaw shading, simplify subpixel trim in coarse shadows and measure multiple frames. See [branch checks](https://github.com/dhrxv8/campus-chaos/actions/workflows/checks.yml?query=branch%3Acodex%2Fnext) for the latest revision.
- [Aerial correction run](https://github.com/dhrxv8/campus-chaos/actions/runs/53234030110) at `ecba44b` passed all 553 tests, offline play, the restart probe, two-player and voice checks, audio checks and both 48-frame scene samples. An additional local in-memory load run with 100 simulated players in two rooms measured 9.89 ms at the 95th percentile and 14.08 ms at the 99th percentile. One of 360 ticks exceeded the 50 ms budget. This measures simulation and serialization only.
- Local Node 26.7 ran 542 checks successfully. Four failures were caused by the sandbox denying loopback listeners with `EPERM`. An affected test file exited before all its cases could register. The same restriction prevented starting a local server. Local offline startup, menu, movement, tutorial and reload passed. All 23 focused geometry, door, mesh and motion checks passed.
- Browser checks launch Chromium with `--mute-audio`. Two separate sessions exercise a room join, chat, remote voice tracks with fake microphones, push-to-talk, mute and movement through the first mission. The separate in-memory client test covers both directions of chat and disconnection. Real microphones, a TURN relay on two networks, prolonged voice quality and real-device group play still need a playtest.
- The audio test measures samples generated in an offline audio context. The fountain gain was reduced from 0.11 to 0.089. In the 549-test run, the fountain measured −27.8 dB RMS, the lawn at noon −32.7 dB and the lawn during speech −39.6 dB. The Music slider silenced the mini-game cue at zero. These measurements leave the Mac speaker and headphone listening check open.

## January 2

Results for the joined version at `0671bf8`, run in the cloud on four cores without a graphics card.

| Check | Result |
| --- | --- |
| Unit tests | 562 of 562 pass, none skipped |
| Syntax check of every script | passes |
| Offline single file: menu, movement, tutorial, reload | passes |
| Two players in a browser: join, chat, voice tracks, first mission | passes in 44 s |

Layout, phone, phone games, story, summon, Couch Commute, aura and phone challenges also passed in a browser. Those eight ran while the roof colours, batched building materials and the walk to the bench were being joined, so they cover a mix of the last four commits and not `0671bf8` alone.

The join at `30260f5` passes 577 of 577 unit tests, the offline check, the two-player browser check and the sound levels. The one at `356da20` passes 581 of 581, the offline check and the two-player browser check. The join at `4d1413f` passes 588 of 588, the offline check, the two-player browser check, Couch Commute played to the end, and the sound levels. That last check now renders 138 mixes of place, hour, weather and crowd; the loudest (rain at Old Main) stays 16 dB under a line spoken to you and 7 dB under one overheard. The join at `e43450a` passes 595 of 595, the offline check, the two-player browser check and the layout check. The join at `0c553c3` passes 601 of 601, the offline check, the two-player browser check and the summon check. The join at `9fb5612` passes 610 of 610, the offline check, and the two-player, layout, phone, phone games and dye browser checks. The join at `668a7bb` passes 611 of 611, the offline check, and the two-player and story browser checks. The join at `7189c2b` passes 618 of 618, the offline check, and the two-player and layout browser checks; summon and Couch Commute passed on the same movement code one join earlier. The join at `ba2522b` passes 626 of 626, the offline check and the two-player browser check; the story and layout checks passed one map join earlier.

Faces near a player were counted every two seconds over six simulated walks of three minutes, tour groups and named characters included. Two people with one face were within 42 m in 29% of moments before the change and in none of 540 after it. Chapter 4 was played to the end in a browser, once from its checkpoint. Couch Commute was played by two browsers from start to finish, and the Group Project with its slide deck filled by the test to reach the vote. The other missions have not been played through by two people on this version.

The join of `4c75200` passes 630 of 630, the offline check, and the two-player, layout, Couch Commute and error message browser checks. The join of `1f1518f` passes 634 of 634, the offline check, and the two-player, summon and Couch Commute browser checks. With Mill Avenue (`988d7f9`) it is 636 of 636, and the offline and two-player checks pass.

The join with weeping mulberries, school fields and the steadier camera passes 651 of 651, the offline check, and the two-player and summon browser checks. Layout, Couch Commute, error messages and hair dye passed one join earlier, before the mulberries and the narrow-gap camera.

Strangers' faces were counted in the real page on Medium: five passers-by were given bodies 7 to 21 in turn, and all fifteen were drawn as themselves. Before, at most five or six ever loaded and the rest wore a stand-in, which the count of faces by number above did not show. The files of all fifteen now load behind the menu, 11.9 MB in all instead of 8.4 MB, and the time to the menu did not change (13.6 s on the software runner).

Twelve students on Palm Walk, spread from 3 to 45 m, add 44 draws and 92,000 triangles to a Medium frame, down from 56 draws. Their texture sheets take 59 MB instead of 83 MB.

The camera was sent along the same 1,500 simulated walks before and after. Pictures in which the lens moved more than 1.2 m went from 194 to 46, and pictures taken from inside leaves from 375 to 6. In 6,000 scooter runs into walls, the rider ended up stuck in 3.6% instead of 11.2%, mostly in pockets too narrow for the scooter. Walking past somebody used to move the lens 1.21 m in one picture and now moves it 0.06 m. In 150 narrow gaps, the looks with the lens closer than 2 m fell from 91 to 63 of 300; most of the rest have a wall right behind the player.

Your own student, as drawn in an online game, was timed frame by frame before and after the prediction fix. The spread of speed while jogging fell from 14% to 8%, while sprinting from 24% to 13% and while turning from 31% to 10%. Reaching nine tenths of jogging speed after the key went down fell from 358 ms to 165 ms, and the jump back after letting go is gone.

On the owner's MacBook Air, one short look at `0062f39` on Medium near the starting point read about 30 to 32 frames a second. The window was off screen, so this is not a proper measurement. `?stats` now shows the graphics card's own milliseconds where the browser reports them, which will tell a slow card from a browser that holds the rate down.

Measured by the graphics work at `25fed9f` in a software renderer at 1080p, near the starting point with 10 to 12 students in view:

| | Medium | High |
| --- | ---: | ---: |
| Draw calls for students, shadows included | 22 | 42 |
| Triangles for students, shadows included | 63,000 | 113,000 |
| Textures for students | 27 MB | 80 MB |
| Textures in total | 192 MB | 273 MB |

A whole Medium frame averages 307 draw calls and 1.24 million triangles. Twelve student files are 4.5 MB on the wire and load behind the menu; on a simulated 20 Mbit line the last one arrives after about 14 s and the menu after about 12 s. The frame rate on a real graphics card has not been measured for this version.

## Students

[The playable cast](docs/screens/students.jpg) and [the bench poses](docs/screens/bench.jpg) are drawn by the game's own renderer in a plain studio scene with the campus light. They are the same bodies, clothes and movement as in play, seen closer and without the campus around them.

Unit tests run on the 23 packed bodies themselves. They check the skeleton, skin weights, height, triangle counts and file sizes; that a planted foot slides less than 3 cm at walking, jogging and sprinting pace; that shoes rest on slopes; that everyone settled on a bench or on the grass touches it within 2.5 cm, with shoes at ground level (skirts and open coats drape and are left out of the seat check); that sitting down and getting up move the hips less than 3.5 cm between frames; and that no clip, ride or emote bends a joint further than a person can.

The bench surface is 0.318 map units, 0.509 metres. Players, students and furniture share one front direction, so nobody faces through a backrest whichever side they come from. A two-player snapshot test checks the other player's seat and direction.

Faces were compared at noon, dusk, midnight, beside a lamp and against the sun on dark, medium and light skin in the studio, and on one player in the game.

Not yet checked: night crowds at a distance, the change between levels of detail while walking past, walking backwards and every emote in a painted scene, and the look on a real graphics card.

## Performance

Run these checks in sequence on an otherwise idle 8 GB MacBook Air. Set graphics explicitly, open [the stats overlay](http://localhost:3210/?stats&muted) in free roam and repeat the same view after a cold start and a long walk. Use the same 1920 × 1080 viewport. Compare normal frames and shadow refresh frames separately.

```sh
BUDGET=1 node tests/budget.test.js
node tests/measure.js medium high
```

**Static Medium camera** counts the campus main pass. The spawn view fell from 314 calls and 1,401,997 triangles before optimization to 202 and 806,806 on January 2. Gammage fell from 2,136,158 triangles to 883,900 once a parked car had its full shape only within 30 m. Actors, shadow passes and post-processing are excluded. The tests also exercise near and far detail after moving the camera in both directions.

| Static camera | Draw calls | Triangles |
| --- | ---: | ---: |
| Spawn | 202 | 806,806 |
| Old Main | 213 | 963,727 |
| Palm Walk | 205 | 1,023,536 |
| Hayden | 218 | 815,397 |
| Memorial Union | 208 | 871,160 |
| Stadium | 219 | 836,712 |
| Gammage | 141 | 883,900 |

**Browser scene sample** uses a fresh 1080p context for each level. The Linux software runner uses `SCENE_ONLY=1 SETTLE=12000 node tests/measure.js medium high`. It builds the WebGL scene and counts submitted work including actors and any other passes in that frame. It throttles the connection to 20 Mbit/s with 40 ms latency. Counts vary with activity, shadow updates and view. The first successful sample at `376291c` recorded 342 calls and 1,330,455 triangles on Medium, before the scaled-block correction and palm detail change.

The next run at `63af1d1` caught a heavier Medium frame. The two snapshots below illustrate the cost of different passes. Neither represents a sustained rate.

| Level | Calls | Triangles | Estimated geometry | Estimated textures | To menu | Play click to world |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium | 494 | 2,083,916 | 230.1 MiB | 212.2 MiB | 15.85 s | 5.60 s |
| High | 665 | 2,031,610 | 227.3 MiB | 245.0 MiB | 15.48 s | 5.65 s |

To account for shadow refreshes, the revised measurement script collects up to 48 distinct frames after settling and reports mean, median, 95th percentile and maximum. A successful sample means it returned valid data without page errors. It does not certify the performance targets. Compare both median and peak submissions with 400 calls and 1.2 million triangles. The measured loader missed ten seconds on the throttled software runner. High textures alone were below 300 MB. High textures and geometry combined exceeded 300 MB, before render targets or process overhead. The meter estimates storage from the scene. Heap, process memory and GPU storage overlap on some platforms and should not be added together. Painted frame rate, local load time and device memory pressure remain unverified on Mac.

Tried and dropped on January 2: making the roughly 96 buildings beyond the camera's reach only after the menu showed brought the menu 0.7 s sooner at 20 Mbit on the software runner (12.8 to 12.1 s, median of three), but Play took about 1 s longer for anyone who pressed it at once, and the budget views drew 6 to 11 more calls for the second set of batches. Leave loading alone until there is a reading from a real computer.

### Repeated measurements

The [48-frame run](https://github.com/dhrxv8/campus-chaos/actions/runs/53234030110) at `ecba44b` captured the following variation after the shadow and palm changes. Each sample includes the simulation and the render submission path with painting suppressed.

| Quality | Mean calls | 95th percentile calls | Mean triangles | 95th percentile triangles | To menu | Play to world |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Medium | 411 | 492 | 1,562,754 | 1,913,249 | 12.72 s | 4.32 s |
| High | 700 | 814 | 2,286,297 | 3,080,107 | 12.24 s | 4.28 s |

High estimated 225.1 MiB of geometry and 224.2 MiB of textures. The earlier [48-frame run](https://github.com/dhrxv8/campus-chaos/actions/runs/53233641127) averaged 400 calls and 1,538,844 triangles on Medium. The full-scene targets are still open.

## Campus photo review

The comparisons used native game views and public reference images. The sources were consulted for appearance only. The existing road layout, footprints and player collision boundaries were retained for the façade edits.

| Site and reference | Comparison and limits |
| --- | --- |
| [Old Main](https://news.asu.edu/20251022-university-news-4-asu-faculty-earn-prestigious-presidents-professor-designation) | Compared gables, broad stair and porch. Moved the directory clear of the approach. Rear service details remain inferred. |
| [Palm Walk](https://news.asu.edu/20190116-sun-devil-life-best-selfie-spots-around-campus) | Compared the parallel palms, beds and open centre. The game’s pennants are decorative. |
| [Memorial Union](https://news.asu.edu/sites/default/files/styles/asu_news_gallery_image/public/2025-12/20251022%20MemorialUnion_277.jpg?itok=ipiUmKxv) | Refined the glazed entrance and folded canopy ribs. The five door pairs are an estimate. |
| [Hayden Library](https://news.asu.edu/20200110-sun-devil-life-new-doors-open-hayden-library) and [architect](https://ayerssaintgross.com/work/project/asu-hayden-library-reinvention/) | Compared screens, roof projection, glazed ground storey and angled porch supports. Underground rooms are outside this check. |
| [Tooker](https://news.asu.edu/20190821-sun-devil-life-asu-vintage-photos-then-now) | Compared the dining-side shading and glass. Other elevations and exact louvre spacing are only partly visible. |
| [Stadium](https://news.asu.edu/20240523-university-news-rossini-be-named-asu-athletic-director) | The oblique southern approach does not establish the exact southwest gate or upper window bands. A matched viewpoint remains open. |
| [Mill Avenue](https://www.downtowntempe.com/go/mill-avenue-shops) | Compared broad brick frontage, shade and awnings. Individual storefronts and thresholds still need verification. |
| [The Marshall](https://www.armays.com/the-marshall-tempe) | Compared the finished front and west side with the July 2026 gallery. Replaced generic walls with pale panels, rust accents, blue trim, six residential floors above the lobby and parking piers. Roof height, internal parking and rear layout remain approximate. |
| [Farmer Arts District](https://www.trademarkvisual.com/projects/farmer-arts-district) and [side view](https://www.dtrlandscapedevelopment.com/project/culinary-dropout) | Refined the south entry, clerestory glazing and paired canopies. The name on the sign is fictional. |

The [regenerated register](docs/CAMPUS-CHECK.md) counts 360 named buildings. Of these, 133 match the primary references and 122 have surveyed models. There are 27 remaining in need of work and 78 with outlines and heights only. Those totals include earlier work. The review above did not independently recheck all 360 buildings.

The entrance data contains 52 mapped points. The latest map update adds 32 door panels, leaving existing doors and open garages alone. The geometric check verifies the wall and outward clearance. It does not guarantee a walkable route or an enterable interior.

## Aerial review

Compared all 31 inherited infill outlines with the June 7, 2025 USDA NAIP survey cached in the format produced by [fetch_aerial.py](tools/fetch_aerial.py). At two pixels per map unit, align each vertex to the original image at (2x + 1, 2y), including the one-pixel eastward sample offset used by [build_landscape.py](tools/build_landscape.py). Reviewed both the unmarked RGB image and the projected outline. No aerial photography is included in the new assets.

| Infill ID | Observation and change |
| --- | --- |
| `900001013` | Bare ground continuous with the surrounding parcel. Removed the obsolete outline and its collision. |
| `900001001` | The white roof covers only the south part of the former outline. Reduced the footprint from about 187 to 82 square metres. |
| `900001018` | Parking and open ground occupy much of the former west and north extent. Retained the light roof, about 148 square metres of the former 480. |
| Ending in 006, 010, 011, 016, 022 or 024 | A dark roof, cover or vegetation obscures part of the site. Retained these for a ground-level check. |
| Other 22 | Visible roof or structure remains consistent with the outline at this scale. No edits. |

This leaves 30 infill buildings. The [collision tests](tests/infill.test.js) check that the three cleared areas are walkable, the remaining roof centres are solid and the separate courtyard stays open. All 33 focused map, campus-life and render tests passed after the edits. The survey does not establish changes after June 2025. Some props still require an in-game walk around all sides. See the [roadmap](ROADMAP.md) for follow-up checks and the [asset register](ASSET_LICENSES.md) for the unresolved recording sources.
