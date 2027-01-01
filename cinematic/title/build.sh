#!/bin/zsh
set -euo pipefail

root="${0:A:h}/../.."
output="$root/test-results/premiere"
build="$(mktemp -d "${TMPDIR:-/tmp}/campus-title.XXXXXX")"
trap 'rm -rf "$build"' EXIT
mkdir -p "$output"

clang++ -O2 -fobjc-arc -framework Foundation -framework CoreGraphics \
  -framework CoreText -framework ImageIO "$root/cinematic/title/render.mm" \
  -o "$build/render"

render_plate() {
  local layout="$1" size="$2" name="$3"
  "$build/render" "$layout" stream | ffmpeg -hide_banner -loglevel warning -y \
    -f rawvideo -pixel_format bgra -video_size "$size" -framerate 24 -i pipe:0 \
    -an -c:v libx264 -threads 3 -preset veryfast -crf 16 -pix_fmt yuv420p \
    -movflags +faststart "$output/$name"
}

if [[ "${1:-all}" == all ]]; then
  render_plate landscape 3840x2160 title.mp4
  render_plate vertical 1080x1920 title-vertical.mp4
fi
render_plate student 3840x2160 title-student.mp4
