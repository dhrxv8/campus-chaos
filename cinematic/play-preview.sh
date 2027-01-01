#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
dir=test-results/v2
if [ "${1:-}" != finish ]; then
  sh cinematic/src/build.sh
  GAME_ROOT=. node cinematic/src/play-preview.mjs
fi
# Use the original Palm Walk approach and handoff from the game opening.
# The cast and the run come from the local lobby and simulation pass.
ffmpeg -nostdin -v error -y -threads 3 -i "$dir/play-preview.mp4" -threads 2 -i client/assets/arrival.mp4 -filter_complex \
  '[0:v]split=2[c][g];[c]trim=start_frame=0:end_frame=252,setpts=PTS-STARTPTS[roster];[g]trim=start_frame=252:end_frame=372,setpts=PTS-STARTPTS[run];[1:v]trim=start_frame=576:end_frame=720,setpts=PTS-STARTPTS,scale=1280:720:flags=lanczos,setsar=1[opening];[roster][opening][run]concat=n=3:v=1:a=0,fade=t=out:st=21.2:d=0.3[v]' \
  -map '[v]' -an -c:v libx264 -crf 17 -preset veryfast -threads 3 -pix_fmt yuv420p -colorspace bt709 -r 24 -movflags +faststart \
  -metadata title='Campus Chaos • Cast and Palm Walk' -metadata comment='Offline preview using game characters and simulation. Map © OpenStreetMap contributors.' "$dir/play-master.mp4"
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$dir/play-master.mp4")" = 516
mv "$dir/play-master.mp4" cinematic/exports/CAMPUS-CHAOS-Game-Preview.mp4
