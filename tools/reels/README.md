# Reels and trailer

Films the real game one frame at a time, then cuts the shots with captions and sound. The
game's files are not changed: the recorder adds its camera hook as it serves them.

```sh
node tools/reels/wordmark.mjs /tmp/reels/wordmark.png   # the title lettering
node tools/reels/sounds.mjs /tmp/reels/sfx              # the game's own sounds
python3 tools/reels/music.py /tmp/reels/sfx/beat.wav --seconds 38 --drop 6 --stop 33

# vertical shots for the reels; --every 30 and a small size give a quick storyboard
node tools/reels/record.mjs peteHook,parking
python3 tools/reels/edit.py tools/reels/cuts/reel2.json --takes /tmp/reels --out /tmp/reels/out

# wide shots for the trailer; take@2-4 paints only those seconds
node tools/reels/record.mjs sterling@0-6.05,dance --width 1920 --height 1080 --out /tmp/reels/wide
python3 tools/reels/edit.py tools/reels/cuts/trailer.json --takes /tmp/reels/wide --out /tmp/reels/out
```

Shots are in `takes.js`, cut lists in `cuts/`. Without a graphics card a frame takes about
three seconds. Needs Python with Pillow and numpy, ffmpeg, and the Inter and Noto Color Emoji
fonts.

## What is in a finished video

- Pictures: the game itself. Its credits are in `ASSET_LICENSES.md`.
- Sound: the game's own effects, and effects and a beat synthesised by `edit.py` and
  `music.py`. No one else's music.
- Lettering: Inter Display and Noto Color Emoji, both under the SIL Open Font License 1.1.

The end card says the game is unofficial and credits OpenStreetMap. Keep both.
