#!/bin/zsh
# Retime clean source plates to the measured beat grid before drawing graphics.
# Keep a picture-only intermediate so a mix revision never requires a new picture pass.
set -euo pipefail
cd "${0:A:h}/.."
dir=test-results/premiere
out=cinematic/exports
ff=(ffmpeg -nostdin -hide_banner -loglevel error -y -threads 3)
size=1920x1080
mode=hd
suffix=''
crf=16
scale="scale=in_color_matrix=bt709"
plate=title-student
if [[ "${1:-hd}" == uhd ]];then
  size=3840x2160
  suffix=-UHD
  mode=uhd
  crf=17
  scale="scale=3840:2160:flags=lanczos:in_color_matrix=bt709"
fi
target="$out/CAMPUS-CHAOS-Student-Cut$suffix"
picture="$dir/student-$mode.mp4"
raw=(-an -fps_mode passthrough -f rawvideo -pix_fmt bgra -threads 2 -)
build_frames(){
  local filt="gblur=sigma=0.46:steps=1:planes=1,$scale,format=bgra"
  sed '/title-landscape/,$d' "$dir/trailer.ffconcat" > "$dir/first-$mode.ffconcat"
  { echo 'ffconcat version 1.0'; sed '1,/title-landscape/d' "$dir/trailer.ffconcat"; } > "$dir/last-$mode.ffconcat"
  "${ff[@]}" -f concat -safe 0 -i "$dir/first-$mode.ffconcat" -vf "$filt" "${raw[@]}"
  "${ff[@]}" -i "$dir/$plate.mp4" -vf "scale=${size}:flags=lanczos,format=bgra" "${raw[@]}"
  "${ff[@]}" -f concat -safe 0 -i "$dir/last-$mode.ffconcat" -vf "$filt" "${raw[@]}"
}
if [[ "${2:-}" != remux ]];then
  build_frames | "$dir/overlay" student 0 "$mode" |
    "${ff[@]}" -f rawvideo -pix_fmt bgra -s "$size" -framerate 24 -i - -vf 'scale=out_color_matrix=bt709,format=yuv420p' \
      -threads 4 -preset veryfast -crf "$crf" -g 48 -colorspace bt709 -color_trc bt709 -color_primaries bt709 \
      -c:v libx264 -an -progress "$dir/student-$mode.progress" "$dir/student-$mode-temp.mp4"
  mv "$dir/student-$mode-temp.mp4" "$picture"
fi
test "$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$picture")" -eq 2160
"${ff[@]}" -i "$picture" -i "$dir/student.wav" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -ar 48000 -b:a 288k \
  -movflags +faststart -metadata title="CAMPUS CHAOS • Student Cut" \
  -metadata comment="Scripted game-engine cinematic. Mo Bamba by Sheck Wes. Map © OpenStreetMap contributors." "$dir/student-$mode-master.mp4"
mv "$dir/student-$mode-master.mp4" "$target.mp4"
cp "$dir/student.srt" "$out/CAMPUS-CHAOS-Student-Cut.srt"
cp "$dir/student.csv" "$out/Student-Dialogue.csv"
echo "Wrote $target.mp4"
