#!/bin/sh
# Keep the exact audio stream and cut timing in a small, 720p review file.
set -eu
cd "$(dirname "$0")/.."
dir=cinematic/exports
target=$dir/CAMPUS-CHAOS-First-Period-720p.mp4
tmp=test-results/v2/review-copy.mp4
ffmpeg -nostdin -v error -y -threads 2 -i "$dir/CAMPUS-CHAOS-First-Period.mp4" \
  -vf 'scale=1280:720:flags=lanczos' -c:v libx264 -preset fast -crf 19 \
  -maxrate 3450k -bufsize 3450k -threads 3 -pix_fmt yuv420p -c:a copy -movflags +faststart "$tmp"
test "$(wc -c <"$tmp")" -lt 24000000
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$tmp")" = 1164
mv "$tmp" "$target"
