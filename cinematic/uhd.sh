#!/bin/zsh
# Hybrid UHD master. Film plates are 1080p 3D. Artwork and typography are native 2160p.
set -euo pipefail
cd "${0:A:h}/.."
dir=test-results/premiere
ff=(ffmpeg -nostdin -hide_banner -loglevel error -y -threads 3)
up="gblur=sigma=0.46:steps=1:planes=1,scale=3840:2160:flags=lanczos:in_color_matrix=bt709,format=bgra"
raw=(-an -fps_mode passthrough -f rawvideo -pix_fmt bgra -threads 2 -)
# Keep the end plate at its original size. Each side of the plate is a separate concat to avoid scaling the logo twice.
build_frames(){
  if [[ -n "${TEST_UHD:-}" ]]; then
    "${ff[@]}" -i "$dir/rushes/morning.mp4" -vf "$up" -frames:v 72 "${raw[@]}"
    return
  fi
  sed '/title-landscape/,$d' "$dir/trailer.ffconcat" > "$dir/first.ffconcat"
  { echo 'ffconcat version 1.0'; sed '1,/title-landscape/d' "$dir/trailer.ffconcat"; } > "$dir/last.ffconcat"
  "${ff[@]}" -f concat -safe 0 -i "$dir/first.ffconcat" -vf "$up" "${raw[@]}"
  "${ff[@]}" -i "$dir/title.mp4" "${raw[@]}"
  "${ff[@]}" -f concat -safe 0 -i "$dir/last.ffconcat" -vf "$up" "${raw[@]}"
}
build_frames | "$dir/overlay" trailer 0 uhd |
  "${ff[@]}" -f rawvideo -pix_fmt bgra -s 3840x2160 -framerate 24 -i - -i "$dir/trailer.wav" -map 0:v:0 -map 1:a:0 -vf 'scale=out_color_matrix=bt709,format=yuv420p' -threads 4 -preset veryfast -crf 17 -g 48 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -c:v libx264 -c:a aac -ar 48000 -b:a 256k -shortest -movflags +faststart -metadata title="Campus Chaos • Reveal Trailer • UHD" -metadata comment="Native 4K motion titles with upscaled 1080p scripted game cinematics. Map © OpenStreetMap contributors." "$dir/master-uhd.mp4"
if [[ -z "${TEST_UHD:-}" ]];then
  test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$dir/master-uhd.mp4")" -eq 2160
  mv "$dir/master-uhd.mp4" cinematic/exports/CAMPUS-CHAOS-Reveal-UHD.mp4
fi
