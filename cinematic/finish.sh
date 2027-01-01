#!/bin/zsh
# Run from the project root. Never plays a stream or opens an audio device.
set -euo pipefail
dir=test-results/premiere
out=cinematic/exports
mkdir -p "$out" "$dir/rushes" client/assets
run=(ffmpeg -nostdin -hide_banner -loglevel error -y -threads 3)
h264=(-c:v libx264 -threads 3 -preset veryfast -pix_fmt yuv420p -colorspace bt709 -color_trc bt709 -color_primaries bt709)
aac=(-c:a aac -ar 48000 -b:a 256k -movflags +faststart)
if (( $# == 0 ));then set -- clean intro logo trailer teaser;fi
for mode in "$@"; do
  target="$out/CAMPUS-CHAOS"
  size=1920x1080
  crf=16
  case "$mode" in
    clean) file=client/assets/arrival.mp4; audio=opening; title="Arrival in Tempe"; crf=23 ;;
    intro) file="$target-Opening.mp4"; audio=opening; title="Opening Cinematic";;
    trailer)
      file="$target-Reveal.mp4"; audio=trailer; title="Reveal Trailer"
      "${run[@]}" -i "$dir/title.mp4" -vf "scale=1920:1080:flags=lanczos:out_color_matrix=bt709" -an "${h264[@]}" -crf 14 "$dir/rushes/title-landscape.mp4";;
    teaser)
      file="$target-Teaser.mp4"; size=1080x1920; audio=teaser; title="Vertical Teaser"
      "${run[@]}" -i "$dir/title-vertical.mp4" -vf "setpts=PTS*2/3,fps=24,scale=out_color_matrix=bt709" -frames:v 96 -an "${h264[@]}" -crf 14 "$dir/rushes/title-short.mp4";;
    logo)
      "${run[@]}" -i "$dir/title.mp4" -i "$dir/logo.wav" -map 0:v:0 -map 1:a:0 -c:v copy "${aac[@]}" -metadata title="Campus Chaos • Title Reveal" "$target-Logo.mp4"
      cp "$dir/music.wav" "$target-Score.wav"
      continue;;
    *) echo "Unknown edit $mode"; exit 1;;
  esac
  node cinematic/src/conform.mjs "$mode"
  # Light spatial filtering below the lettering removes single-pixel shimmer on foliage.
  # Disable frame duplication at both ends of the raw pipeline.
  "${run[@]}" -f concat -safe 0 -i "$dir/$mode.ffconcat" -an -vf 'gblur=sigma=0.46:steps=1:planes=1,scale=in_color_matrix=bt709,format=bgra' -fps_mode passthrough -f rawvideo -pix_fmt bgra -threads 2 - |
    "$dir/overlay" "$mode" 0 |
    "${run[@]}" -f rawvideo -pix_fmt bgra -s "$size" -framerate 24 -i - -i "$dir/$audio.wav" -map 0:v:0 -map 1:a:0 -vf 'scale=out_color_matrix=bt709,format=yuv420p' "${h264[@]}" -g 48 -crf "$crf" "${aac[@]}" -metadata title="Campus Chaos • $title" -metadata comment="Scripted game-engine cinematic. Map © OpenStreetMap contributors." "$dir/$mode-encoded.mp4"
  mv "$dir/$mode-encoded.mp4" "$file"
  echo "Wrote $file"
done
