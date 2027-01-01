#!/bin/zsh
# Build from the game and the user's local recording. Keep the earlier masters.
set -euo pipefail
if [[ $# != 1 || ! -f "$1" ]]; then
  echo 'Usage: PYTHON=python3 zsh cinematic/continuous.sh /path/to/original.m4a' >&2
  exit 1
fi
audio="${1:A}"
cd "${0:A:h}/.."
: "${PYTHON:=python3}"
: "${GAME_ROOT:=worktrees/game}"
export GAME_ROOT
dir=test-results/v2
old=test-results/premiere
mkdir -p "$dir/rushes" cinematic/exports
sh cinematic/src/build.sh
node cinematic/src/student.mjs
node cinematic/src/first-period.mjs
clang++ -O2 -std=c++17 -framework CoreGraphics -framework CoreText -framework CoreFoundation cinematic/title/overlay.mm -o "$dir/overlay"
if [[ ! -f "$old/foley/cues.json" ]]; then "$PYTHON" cinematic/gameaudio/foley.py; fi
if [[ ! -f "$old/student-fx.wav" ]]; then "$PYTHON" cinematic/gameaudio/comedy.py --student; fi
"$PYTHON" cinematic/gameaudio/continuous.py "$audio"
export FILM_DIR="$dir/rushes"
if [[ ! -f "$old/rushes/title-landscape.mp4" && ! -f "$FILM_DIR/title-landscape.mp4" ]]; then
  zsh cinematic/title/build.sh student
  ffmpeg -v error -nostdin -y -i "$old/title-student.mp4" -vf 'scale=1920:1080:flags=lanczos:out_color_matrix=bt709' -an -c:v libx264 -pix_fmt yuv420p -crf 14 -threads 3 -preset veryfast "$FILM_DIR/title-landscape.mp4"
fi
for shot in morning campus swoop whiskers fpv sports cross stadium water gammage downtown; do
  if [[ ! -f "$old/rushes/$shot.mp4" ]]; then node cinematic/src/record.mjs "$shot"; fi
done
node cinematic/src/record.mjs new study frat gym club moon speed pass
node cinematic/src/record.mjs panic silence party jump friends flop grid pursuit
node cinematic/src/record.mjs strike board race glide disaster chase wake lookout oldmain books laces
node cinematic/src/record.mjs promenade fresh late crash mu read neon scoot president explore
node cinematic/src/record.mjs welcome descent errand handoff
node cinematic/src/cast-review.mjs
node cinematic/src/fitting.mjs
node cinematic/src/compare.mjs
node cinematic/src/print.mjs first
sh cinematic/review-copy.sh
node cinematic/src/print.mjs long
"$PYTHON" cinematic/src/verify-continuous.py "$audio"
"$PYTHON" cinematic/src/sync.py cinematic/exports/CAMPUS-CHAOS-First-Period.mp4 --edits "$dir/first.json" --bpm 146 --no-quiet --output "$dir/first-sync.json"
if [[ -f "$old/opening.wav" ]]; then
  node cinematic/src/print.mjs clean
  node cinematic/src/verify.mjs clean
else
  echo 'The existing opening stays in the game. To render it again, restore the original opening.wav in test-results/premiere.'
fi
npm run smoke
