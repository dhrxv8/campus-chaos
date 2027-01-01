# Building the people

The live game loads six MakeHuman student rigs in `client/three/people/p0.js` through `p5.js` and eight hairstyles from `hair.js`. These are the original CC0 packs from the parent of commit `b75f4b6`. The wire-format character IDs and skeleton names stay the same. Sterling uses the suit, hands and skeleton from `t6.js` with a separately fitted head. The older `t0.js` through `t5.js` are unused in live 3D play.

The packed assets are ready to run. To work from the original student packs, run `node tools/people/mend.mjs` once after restoring them. It repairs the split trouser seams on p1 and p2 at both detail levels. It checks for a completed repair and skips those files. Its edge indices are specific to that revision of the meshes.

For new geometry, `run.sh` builds a body with Blender from `specs` and `pack.py` packs it. The MakeHuman packs, Blender Python module and Rocketbox clips are external build inputs. New meshes can change vertex order, so inspect seams and clothing before packing them. Keep the entire denim pattern attached to the leg weights.

Change the face and hair fitting in `client/three/people.js`, props in `gear.js` and playable defaults in `client/core/story.js`. Run `node --test tests/people.test.js tests/motion.test.js` to check the packed meshes and animation. See `cinematic/README.md` for rendering the comparison page.
