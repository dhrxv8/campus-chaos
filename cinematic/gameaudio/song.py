"""Conform the supplied stereo track to the 90-second student trailer.

Usage: /opt/anaconda3/bin/python3 cinematic/gameaudio/song.py /path/to/track.m4a
The Foley and voice bed must exist at test-results/premiere/student-fx.wav.
"""

import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile

import numpy as np
from scipy.io import wavfile

from mix import SR, limit_gain, meter, write_pcm


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "test-results" / "premiere"
DURATION = 90
BEAT = 60 / 146
BREAKDOWN_START = 63 - 8 * BEAT
DUCKS = [(19.042, 20.382), (21.25, 22.508), (58.083, 59.412), (69.708, 71.048)]


def sample(seconds):
    return round(seconds * SR)


def decode(path):
    result = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-vn", "-ar", str(SR),
         "-ac", "2", "-f", "f32le", "pipe:1"],
        capture_output=True, check=True)
    return np.frombuffer(result.stdout, dtype="<f4").reshape(-1, 2)


def sha256(path):
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def arrange(track):
    music = np.zeros((sample(DURATION), 2), dtype=np.float32)
    placements = []

    def place(start, end, source, fade_in=.005, fade_out=.005):
        a, b, s = sample(start), sample(end), sample(source)
        n = b - a
        if a < 0 or b > len(music) or s < 0 or s + n > len(track):
            raise ValueError("Song placement exceeds available audio")
        segment = track[s:s+n].copy()
        fi, fo = min(n, sample(fade_in)), min(n, sample(fade_out))
        if fi:
            segment[:fi] *= np.linspace(0, 1, fi, dtype=np.float32)[:, None]
        if fo:
            segment[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)[:, None]
        music[a:b] += segment
        placements.append({"start": a / SR, "end": b / SR, "source_start": s / SR,
                           "source_end": (s+n) / SR, "fade_in": fi / SR,
                           "fade_out": fo / SR})

    # Align the intro's first bass hit to 7.500, then cut just before it.
    place(7.5 - 7.139, 7.2916666667, 0, .025, .012)

    # The cat cut mutes the track while its source clock keeps running.
    main_source = 33.439
    for start, end in [(18.4, 23), (23.8333333333, 57.9583333333)]:
        place(start, end, main_source + start - 18.5, .004, .004)

    # Two bars of lead-in land the source hit on the crash. The next large
    # entrance falls on the jumping shot without changing playback speed.
    place(BREAKDOWN_START, 74.5, 102.482 + BREAKDOWN_START - 63, .015, .004)

    # The title gets its own distinct bass entrance. Leave the tag exposed.
    # Plate frame zero is black. The first visible sunset is on frame 1873.
    place(77.9 + 1/24, 83.8, 151.7, .004, .012)

    # Dip the song around the game's short spoken reactions.
    t = np.arange(len(music), dtype=np.float64) / SR
    duck = np.ones(len(music), dtype=np.float32)
    for start, end in DUCKS:
        envelope = np.interp(t, [start-.04, start, end, end+.18],
                             [1, 10**(-4/20), 10**(-4/20), 1],
                             left=1, right=1).astype(np.float32)
        duck = np.minimum(duck, envelope)
    music *= duck[:, None]
    return music, placements


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("track", type=Path, help="User-supplied audio file")
    args = parser.parse_args()
    fx_path = OUT / "student-fx.wav"
    if not args.track.is_file():
        parser.error("The supplied track does not exist")
    if not fx_path.is_file():
        parser.error("The student-fx.wav bed is not ready")

    track = decode(args.track)
    fx = decode(fx_path)
    if abs(len(fx) - sample(DURATION)) > sample(.05):
        raise ValueError("The Foley bed must be 90 seconds long")
    if len(fx) < sample(DURATION):
        fx = np.pad(fx, ((0, sample(DURATION)-len(fx)), (0, 0)))
    fx = fx[:sample(DURATION)]
    music, placements = arrange(track)
    combined = music * np.float32(.8) + fx
    del music

    OUT.mkdir(parents=True, exist_ok=True)
    output = OUT / "student.wav"
    with tempfile.TemporaryDirectory(prefix="cc-song-") as td:
        raw = Path(td) / "raw.wav"
        wavfile.write(raw, SR, combined)
        base = meter(raw)
        gain_db = -14 - base["input_i"]
        for _ in range(4):
            gain = limit_gain(combined, 10**(gain_db/20), ceiling_db=-1.75)
            write_pcm(output, combined * gain[:, None])
            stats = meter(output)
            delta = -14 - stats["input_i"]
            if abs(delta) <= .15:
                break
            gain_db += delta
        if stats["input_tp"] > -1.4:
            gain *= 10**((-1.55 - stats["input_tp"])/20)
            write_pcm(output, combined * gain[:, None])
            stats = meter(output)

    metadata = {
        "track_sha256": sha256(args.track), "sample_rate": SR, "channels": 2,
        "duration": DURATION, "bpm": 146, "music_gain": .8,
        "placements": placements,
        "song_mutes": [[7.2916666667, 18.4], [23, 23.8333333333],
                       [57.9583333333, BREAKDOWN_START],
                       [74.5, 77.9 + 1/24], [83.8, 90]],
        "duck_db": -4, "duck_cues": DUCKS,
        "meter": stats,
    }
    (OUT / "student-audio.json").write_text(json.dumps(metadata, indent=2) + "\n")
    print("student.wav", json.dumps(stats), flush=True)


if __name__ == "__main__":
    main()
