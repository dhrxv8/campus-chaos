#!/bin/zsh
# Rebuild the 90-second Student Cut using the original supplied audio file.
set -euo pipefail
if [[ $# -ne 1 || ! -f "$1" ]]; then
  echo 'Usage: PYTHON=python3 zsh cinematic/recut.sh /path/to/original.m4a' >&2
  exit 1
fi
audio="${1:A}"
cd "${0:A:h}/.."
: "${PYTHON:=python3}"
: "${GAME_ROOT:=worktrees/game}"
export GAME_ROOT
dir=test-results/premiere
out=cinematic/exports/CAMPUS-CHAOS-Student-Cut
if [[ ! -d node_modules/three ]];then npm ci;fi
sh cinematic/src/build.sh
sh cinematic/title/overlay.sh
zsh cinematic/title/build.sh student
# Fresh extractions can recreate the rushes here. Re-edits reuse all completed takes.
zsh cinematic/rushes.sh
ffmpeg -nostdin -y -hide_banner -loglevel error -i "$dir/title-student.mp4" -vf 'scale=1920:1080:flags=lanczos:out_color_matrix=bt709' -an -c:v libx264 -pix_fmt yuv420p -crf 14 -threads 3 -preset veryfast "$dir/rushes/title-landscape.mp4"
node cinematic/src/conform.mjs trailer
node cinematic/src/student.mjs
if [[ ! -f "$dir/foley/cues.json" ]]; then "$PYTHON" cinematic/gameaudio/foley.py;fi
"$PYTHON" cinematic/gameaudio/comedy.py --student
"$PYTHON" cinematic/gameaudio/song.py "$audio"
zsh cinematic/student.sh hd
zsh cinematic/preview.sh
zsh cinematic/student.sh uhd
node cinematic/src/verify.mjs student preview student4k
node cinematic/src/contact.mjs student
"$PYTHON" cinematic/src/sync.py "$out.mp4" --bpm 146 --cutlist "$dir/student.json" --output "$dir/student-sync.json"
for video in "$out.mp4" "$out-UHD.mp4" cinematic/exports/CAMPUS-CHAOS-Preview.mp4; do
  "$PYTHON" cinematic/src/confirm-edit.py "$video" "$audio"
done
