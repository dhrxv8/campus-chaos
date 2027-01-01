#!/bin/zsh
# Run from the game root using the production bundle or an equivalent game checkout.
set -euo pipefail
cd "${0:A:h}/.."
: "${GAME_ROOT:=worktrees/game}"
export GAME_ROOT
if [[ ! -f "$GAME_ROOT/client/three/summon.js" ]]; then
  echo "Set GAME_ROOT to the game snapshot shipped in CAMPUS-CHAOS-Production.zip." >&2
  exit 1
fi
if [[ ! -d node_modules/three ]];then npm ci;fi
: "${PYTHON:=python3}"
sh cinematic/src/build.sh
sh cinematic/title/overlay.sh
zsh cinematic/title/build.sh
"$PYTHON" cinematic/gameaudio/render.py
"$PYTHON" cinematic/gameaudio/foley.py
"$PYTHON" cinematic/gameaudio/mix.py
zsh cinematic/rushes.sh
VERTICAL=1 node cinematic/src/record.mjs
zsh cinematic/finish.sh
zsh cinematic/uhd.sh
node cinematic/src/captions.mjs
npm run build
node --test --test-concurrency=3 tests/*.test.js
node cinematic/src/verify.mjs
node cinematic/src/contact.mjs
