# Building the people

The 23 bodies in `client/three/people/b_*.js` are [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars (MIT). `client/core/bodies.js` gives each its number: 0 to 5 are the playable students, 6 is President Sterling, 7 to 21 are other students and 22 is campus security. `ASSET_LICENSES.md` lists the source of each file.

## Rebuilding a body

    pip install bpy numpy pillow
    python tools/people/rocketbox.py <rocketbox clone> client/three/people m04

The middle and far bodies come from `thin.py`, which the build runs first. They are shorter lists of triangles over the near body's own vertices (edges collapsed one end onto the other), so they share its colours, textures and skinning and only carry a second set of normals. Each part of the body keeps a set share of the triangles, and far off, hem linings and tiny pieces go. It can be run alone on the packed files, and running it again changes nothing:

    python tools/people/thin.py client/three/people

The build then runs `repaint.py`, which puts right what the mask and textures get wrong (brows, beards, caps, fair scalps, white under-layers, two logos) and fades each hairline so a dye has no hard edge. The mask's red channel therefore holds a ramp between skin and hair, not only 0 or 255. It can be run alone on the packed files, and a second run changes nothing:

    python tools/people/repaint.py client/three/people

The clone is read as data only: fetch each avatar's `*_facial.fbx` and its colour and normal textures. Run it from a scratch folder, since it also writes `review/<name>-atlas.jpg` and `-mask.png` there. Look at both before committing: the mask decides what the wardrobe recolours (red shirt, green trousers, yellow shoes, blue skin, magenta hair), and the options beside each name in the script repair what it gets wrong. Proportions are the avatar's own.

Each file holds three levels of detail, a colour atlas (body and head side by side), a half-size normal map, the mask, cut-out hair and six face morphs. Keep a file under 730 KB.

## Movement

`motion.py` retargets Rocketbox clips to the game's skeleton and writes `motion-data.js` (keep it under 1 MB). Step length comes from the recording, so re-run the tests after adding a gait.

## Fitting and checks

Hats, glasses and bags are shaped to each head and back in `client/three/gear.js`. Playable defaults are in `client/core/story.js`. Run `node --test tests/people.test.js tests/motion.test.js`.
