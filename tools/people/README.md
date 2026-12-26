# Building the people

`run.sh` builds a body with Blender from `specs`, and `pack.py` packs it into `client/three/people/tN.js`.

The downloaded sources (MakeHuman packs, Blender's Python module, Rocketbox clips) are not in this repository and must be fetched again before a rebuild.
The shipped t2, t3, t5 and t6 were packed just before the last changes to their spec files, so a rebuild will shift those faces slightly.
Clothes colours, skin tones, hats, glasses, mouth and nose touch-ups are set in `client/three/people.js`, `gear.js` and `client/core/story.js` and need no rebuild.
