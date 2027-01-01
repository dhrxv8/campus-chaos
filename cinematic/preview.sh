#!/bin/zsh
# Same edit and AAC bitstream as the native master, sized for chat playback.
set -euo pipefail
cd "${0:A:h}/.."
dir=test-results/premiere
out=cinematic/exports
mkdir -p "$dir"
ffmpeg -nostdin -hide_banner -loglevel error -y -threads 2 -i "$out/CAMPUS-CHAOS-Student-Cut.mp4" \
  -map 0:v:0 -map 0:a:0 -filter_threads 1 -vf 'scale=1280:720:flags=lanczos' \
  -c:v libx264 -threads 2 -preset veryfast -crf 22 -g 48 -pix_fmt yuv420p -c:a copy \
  -metadata title="Campus Chaos • Student Cut • Preview" -movflags +faststart "$dir/preview.mp4"
mv "$dir/preview.mp4" "$out/CAMPUS-CHAOS-Preview.mp4"
