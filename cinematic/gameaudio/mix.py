"""Edit the existing Campus Chaos stems and Foley into timed stereo mixes.

Run: /opt/anaconda3/bin/python3 cinematic/gameaudio/mix.py
No synthesis or external audio is used. music.wav is the trailer's score bus,
with the same gain and limiter automation as trailer.wav.
"""
from pathlib import Path
import json
import math
import base64
import os
import re
import subprocess
import tempfile
import wave

import numpy as np
from scipy import ndimage, signal
from scipy.io import wavfile

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent.parent / "test-results" / "premiere"
FOLEY = OUT / "foley"
SR = 48000
STEMS = ("keys", "melody", "pads", "strings", "guitar", "synth", "bass", "drums")
FFMPEG = "ffmpeg"
GAME_ROOT = Path(os.environ.get("GAME_ROOT", ROOT.parent.parent / "worktrees" / "game")).resolve()


def read_wav(path):
    rate, x = wavfile.read(path)
    if rate != SR or x.ndim != 2 or x.shape[1] != 2:
        raise ValueError(f"Expected stereo {SR} Hz: {path}")
    if x.dtype == np.int32:
        return x.astype(np.float32) / 2147483648
    if x.dtype == np.int16:
        return x.astype(np.float32) / 32768
    return x.astype(np.float32)


def frames(seconds):
    return round(seconds * SR)


def envelope(n, fade_in=0, fade_out=0):
    e = np.ones(n, dtype=np.float32)
    a = min(n, frames(fade_in))
    b = min(n, frames(fade_out))
    if a:
        e[:a] *= np.sin(np.linspace(0, np.pi / 2, a, dtype=np.float32)) ** 2
    if b:
        e[-b:] *= np.cos(np.linspace(0, np.pi / 2, b, dtype=np.float32)) ** 2
    return e


def level_curve(n, points):
    if isinstance(points, (float, int)):
        return np.full(n, points, dtype=np.float32)
    t = np.arange(n, dtype=np.float64) / SR
    return np.interp(t, [p[0] for p in points], [p[1] for p in points]).astype(np.float32)


def place(dst, src, at, gain=1, pan=0, fade_in=0, fade_out=0):
    i = frames(at)
    if i < 0:
        src = src[-i:]
        i = 0
    n = min(len(src), len(dst) - i)
    if n <= 0:
        return
    x = src[:n].copy()
    x *= envelope(n, fade_in, fade_out)[:, None]
    if pan:
        x[:, 0] *= np.sqrt(1 - np.clip(pan, -1, 1))
        x[:, 1] *= np.sqrt(1 + np.clip(pan, -1, 1))
    if isinstance(gain, (float, int)):
        x *= gain
    else:
        x *= level_curve(n, gain)[:, None]
    dst[i:i+n] += x


def edit_score(dst, stems, at, source, duration, levels, fade_in=.012,
               fade_out=.045, gain=1):
    a, n = frames(source), frames(duration)
    bus = np.zeros((n, 2), np.float32)
    for name, vol in levels.items():
        bus += stems[name][a:a+n] * vol
    place(dst, bus, at, gain=gain, fade_in=fade_in, fade_out=fade_out)


def sped(x, speed):
    if speed == 1:
        return x
    # Resampling preserves the original recording while changing its speed.
    from fractions import Fraction
    ratio = Fraction(1 / speed).limit_denominator(100)
    return signal.resample_poly(x, ratio.numerator, ratio.denominator, axis=0).astype(np.float32)


def cue(dst, foley, name, at, gain=1, pan=0, start=0, duration=None,
        fade_in=.015, fade_out=.08, speed=1):
    x = foley[name]
    a = frames(start)
    x = x[a:a+frames(duration)] if duration is not None else x[a:]
    if speed != 1:
        x = sped(x, speed)
    place(dst, x, at, gain, pan, fade_in, fade_out)


def load_dialogue():
    """Decode only selected original game takes, indexed by their exact captions."""
    client = GAME_ROOT / "client"
    index = (client / "dialogue-takes.js").read_text()
    entries = {
        json.loads(caption): (voice, int(number))
        for caption, voice, number in re.findall(
            r'takes\.set\(("(?:[^"\\]|\\.)*"), \[(\w+), (\d+)\]\)', index)
    }
    wanted = {caption for scenes in DIALOGUE.values()
              for caption, _, _, _ in scenes}
    voices, clips = {}, {}
    for caption in wanted:
        voice, number = entries[caption]
        if voice not in voices:
            source = (client / "voices" / (voice + ".js")).read_text()
            voices[voice] = re.findall(r'"([A-Za-z0-9+/=]{100,})"', source)
        compressed = base64.b64decode(voices[voice][number])
        decoded = subprocess.run(
            [FFMPEG, "-v", "error", "-i", "pipe:0", "-f", "f32le",
             "-ac", "1", "-ar", str(SR), "pipe:1"],
            input=compressed, capture_output=True, check=True).stdout
        x = np.frombuffer(decoded, dtype="<f4").copy()
        active = np.flatnonzero(np.abs(x) > np.max(np.abs(x)) * 10**(-35/20))
        a = max(0, active[0] - frames(.035))
        b = min(len(x), active[-1] + frames(.075))
        clips[caption] = x[a:b]
    return clips


# Times mark the start of the trimmed take. Background greetings sit across
# the path. The action reactions stay closer to the center of the picture.
DIALOGUE = {
    "trailer": [
        ("Oh, hey!", 7.35, -.57, "background"),
        ("Hey, how’s it going?", 8.65, .48, "background"),
        ("Whoa, watch it!", 19.05, .22, "foreground"),
        ("Hey, on your left.", 21.35, -.38, "foreground"),
        ("Oof. You good?", 69.53, .30, "foreground"),
    ],
    "opening": [
        ("Oh, hey!", 16.05, -.5, "background"),
    ],
    "teaser": [
        ("Whoa, watch it!", 3.25, .20, "foreground"),
        ("Oof. You good?", 7.38, -.25, "foreground"),
    ],
}


def add_dialogue(name, music, fx, clips):
    for caption, at, pan, depth in DIALOGUE.get(name, []):
        x = clips[caption].copy()
        background = depth == "background"
        # Remove low rumble and soften the more distant voices.
        sos = signal.butter(2, [95, 4700 if background else 11000],
                            btype="bandpass", fs=SR, output="sos")
        x = signal.sosfilt(sos, x).astype(np.float32)
        rms = np.sqrt(np.mean(x*x))
        # Level is measured per stereo channel after panning.
        target = -27 if background else -20
        x *= 10**((target + 3 - 20*np.log10(max(rms, 1e-8))) / 20)
        x *= envelope(len(x), .009, .045)
        angle = (pan + 1) * np.pi / 4
        stereo = np.column_stack((x*np.cos(angle), x*np.sin(angle))).astype(np.float32)
        # Small, differently timed reflections keep the location in the scene.
        n = len(stereo) + frames(.15)
        space = np.zeros((n, 2), np.float32)
        space[:len(stereo)] += stereo
        for delay, channel, amount in [(.043, 0, .13), (.067, 1, .11), (.103, 0, .05)]:
            i = frames(delay)
            space[i:i+len(x), channel] += x * amount
        place(fx, space, at, fade_out=.025)
        # Speech-aware gain rides leave the beat in time and recover smoothly.
        pre, post = (.09, .20) if background else (.11, .24)
        start = max(0, frames(at-pre))
        end = min(len(music), frames(at) + len(x) + frames(post))
        t = np.arange(start, end, dtype=np.float64) / SR
        duck = 10**(-(2.3 if background else 5.0)/20)
        curve = np.interp(t, [at-pre, at+.015, at+len(x)/SR-.02,
                              at+len(x)/SR+post], [1, duck, duck, 1])
        music[start:end] *= curve.astype(np.float32)[:, None]


QUIET = dict(keys=.83, melody=.91, pads=2.05, strings=1.65)
GROOVE = dict(keys=.85, melody=.9, pads=1.8, strings=1.55,
              guitar=.92, synth=1.25, bass=.88, drums=.86)


def make_trailer(stems, f):
    music = np.zeros((frames(90), 2), np.float32)
    fx = np.zeros_like(music)
    edit_score(music, stems, 0, 0, 12, QUIET, 1.35, .075,
               [(0, .62), (3, .79), (8, .88), (12, .92)])
    edit_score(music, stems, 12, 12, 2.6, QUIET, .035, .012, .92)
    # The drop is edited to the picture's half-second offset.
    edit_score(music, stems, 18.5, 12, 16, GROOVE, .005, .055,
               [(0, 1.05), (3, 1), (8, 1.03), (16, 1.02)])
    edit_score(music, stems, 34.5, 16, 8, GROOVE, .01, .055, 1.02)
    edit_score(music, stems, 42.5, 12, 5.5, GROOVE, .01, .055,
               [(0, .98), (3, 1.05), (5.5, .95)])
    # Six two-second character cards, each with a separate phrase downbeat.
    for at, src, level in [(48, 16, 1.03), (50, 20, 1.02), (52, 14, .98),
                           (54, 18, 1.03), (56, 24, 1.05), (58, 22, 1.07)]:
        edit_score(music, stems, at, src, 2, GROOVE, .008, .045, level)
    edit_score(music, stems, 60, 4, 3, QUIET, .015, .03,
               [(0, .73), (1.7, .55), (3, .35)])
    # One second of space after the podium impact.
    edit_score(music, stems, 64, 16, 10, GROOVE, .006, .012,
               [(0, 1.1), (2, 1.08), (4.5, 1.13), (5.2, .84),
                (6, .78), (7, 1.12), (9, 1.19), (10, 1.13)])
    # The logo uses the original closing harmonic resolution.
    edit_score(music, stems, 78, 24, 2, QUIET, .10, .08,
               [(0, .55), (1, .8), (2, 1.05)])
    logo = dict(QUIET, bass=.52, drums=.35, guitar=.38, synth=.6)
    edit_score(music, stems, 80, 26, 2, logo, .03, .07,
               [(0, .9), (1.8, 1.13), (2, 1.1)])
    edit_score(music, stems, 82, 28, 2, QUIET, .012, .18, 1.13)

    cue(fx, f, "ambience-campus", 0, .16, duration=14.6, fade_in=1.0, fade_out=.045)
    cue(fx, f, "skateboard-roll", 9.55, .30, pan=-.22, duration=2.95, fade_out=.16)
    cue(fx, f, "footsteps-concrete", 12.25, .23, pan=.26, duration=2.35, fade_out=.08)
    cue(fx, f, "thunder-roll", 15.19, .47, pan=-.08, duration=3.2, fade_out=.6)
    cue(fx, f, "scooter-pass", 15.74, .37, pan=.15, start=2.36,
        duration=2.76, fade_in=.09, fade_out=.15)
    cue(fx, f, "whoosh-fall", 15.92, .24, pan=.36, fade_out=.12)
    cue(fx, f, "sub-impact", 16.41, .48, pan=.06, duration=1.12, fade_out=.15)
    cue(fx, f, "thunder-roll", 17.09, .16, pan=-.4, duration=1.45, fade_out=.35)
    cue(fx, f, "whoosh-rise", 17.79, .24, pan=-.25, duration=.71, fade_out=.025)
    cue(fx, f, "sub-impact", 18.28, .49, duration=1.0, fade_out=.15)
    cue(fx, f, "scooter-pass", 18.5, .32, pan=-.12, start=.9, duration=4.8,
        speed=1.35, fade_in=.09, fade_out=.28)
    cue(fx, f, "footsteps-concrete", 20.42, .22, pan=-.38, duration=2.9,
        speed=1.24, fade_out=.12)
    cue(fx, f, "aura-negative", 22.85, .22, pan=.5, duration=.82, fade_out=.17)
    cue(fx, f, "whoosh-rise", 23.29, .24, pan=.25, duration=.71, fade_out=.025)
    cue(fx, f, "crash-debris", 23.65, .62, pan=-.06, fade_out=.22)
    cue(fx, f, "sub-impact", 23.78, .34, duration=1.1, fade_out=.2)
    cue(fx, f, "students-crowd", 24.55, .11, pan=.18, duration=3.2, fade_in=.22, fade_out=.3)
    cue(fx, f, "whoosh-rise", 25.35, .23, pan=-.3, duration=.71, fade_out=.025)
    cue(fx, f, "ambience-campus", 26.1, .075, start=3.1, duration=21.9,
        fade_in=.5, fade_out=.5)
    for at, pan, gain in [(27.3, -.35, .23), (28.95, .38, .13),
                          (30.85, -.38, .17), (32.85, .3, .16),
                          (34.35, -.27, .15), (35.85, .32, .18),
                          (37.35, -.32, .2), (39.85, .38, .16),
                          (41.85, -.3, .16), (43.35, .35, .17),
                          (44.85, -.3, .17), (46.35, .3, .2)]:
        cue(fx, f, "whoosh-rise", at, gain, pan=pan, duration=.71, fade_out=.025)
    cue(fx, f, "students-party", 46.35, .15, pan=.15, duration=2.1, fade_in=.3, fade_out=.3)
    for j, at in enumerate((48, 50, 52, 54, 56, 58)):
        cue(fx, f, "sub-impact", at-.22, .22 if j < 4 else .25,
            duration=.75, fade_out=.12)
        cue(fx, f, "camera-shutter" if j in (0, 2, 5) else "whoosh-fall",
            at+.03 if j in (0, 2, 5) else at-.22, .17,
            pan=(-.35 if j % 2 == 0 else .35), duration=.75, fade_out=.08)
    cue(fx, f, "students-crowd", 59.7, .065, start=5, duration=3.3,
        fade_in=.25, fade_out=.25)
    cue(fx, f, "whoosh-rise", 62.29, .2, pan=.15, duration=.71, fade_out=.025)
    cue(fx, f, "crash-debris", 62.65, .79, pan=-.04, duration=1.35, fade_out=.2)
    cue(fx, f, "sub-impact", 62.78, .51, duration=1.15, fade_out=.12)
    cue(fx, f, "sub-impact", 63.78, .51, duration=1.0, fade_out=.12)
    cue(fx, f, "footsteps-concrete", 64.15, .22, pan=-.38, speed=1.2, fade_out=.12)
    cue(fx, f, "scooter-pass", 64.85, .29, pan=.22, speed=1.32, duration=3.9,
        fade_in=.14, fade_out=.2)
    cue(fx, f, "students-party", 66.45, .17, pan=-.25, duration=2.6,
        fade_in=.32, fade_out=.4)
    cue(fx, f, "aura-bright", 68.35, .34, pan=.25, duration=.64, fade_out=.08)
    cue(fx, f, "crash-debris", 68.65, .46, pan=-.18, duration=1.2, fade_out=.15)
    cue(fx, f, "aura-negative", 69.85, .35, pan=-.16, duration=.95, fade_out=.17)
    cue(fx, f, "footsteps-concrete", 70.68, .27, pan=.25, speed=1.25, fade_out=.08)
    cue(fx, f, "students-party", 70.85, .26, pan=.1, duration=3.15,
        fade_in=.2, fade_out=.12)
    cue(fx, f, "whoosh-rise", 72.75, .23, pan=-.18, duration=1.25, fade_out=.05)
    # A quiet, exposed vista after the cut.
    cue(fx, f, "ambience-campus", 74, .035, start=8, duration=4,
        fade_in=.045, fade_out=.26)
    cue(fx, f, "sub-impact", 77.78, .66, duration=2.1, fade_out=.16)
    cue(fx, f, "thunder-roll", 77.45, .28, pan=-.1, duration=4.9, fade_out=1.0)
    cue(fx, f, "whoosh-rise", 79.0, .12, pan=.25, duration=1.42, fade_out=.06)
    cue(fx, f, "sub-impact", 81.78, .32, duration=1.6, fade_out=.24)
    cue(fx, f, "footsteps-concrete", 83.97, .23, pan=-.15, speed=1.28,
        duration=1.95, fade_out=.08)
    # Sparse, high-passed bird fragments from the campus recording suggest
    # distant insects in the awkward pause. The scene remains almost silent.
    for at, src, pan in [(86.65, 17.2, -.62), (87.14, 17.2, -.62),
                          (87.62, 18.4, .55), (88.58, 17.2, -.62),
                          (89.05, 18.4, .55)]:
        raw = f["ambience-campus"][frames(src):frames(src+.36)]
        sos = signal.butter(3, [2700, 6500], btype="bandpass", fs=SR, output="sos")
        raw = signal.sosfilt(sos, raw, axis=0).astype(np.float32)
        place(fx, raw, at, .085, pan, .025, .08)
    return music, fx


def make_opening(stems, f):
    music = np.zeros((frames(30), 2), np.float32)
    fx = np.zeros_like(music)
    edit_score(music, stems, 0, 0, 18, QUIET, 1.35, .045,
               [(0, .64), (5.5, .82), (9, .9), (13, .96), (18, .96)])
    edit_score(music, stems, 18, 18, 12,
               dict(QUIET, guitar=.55, synth=.6, bass=.48, drums=.34),
               .012, .18, [(0, .83), (2.5, .92), (6, .96), (10, .9), (12, .85)])
    cue(fx, f, "ambience-campus", 0, .17, fade_in=1.1, fade_out=.7)
    cue(fx, f, "ambience-campus", 19.6, .11, start=6.5, duration=10.4,
        fade_in=.7, fade_out=1.0)
    cue(fx, f, "skateboard-roll", 17.6, .32, pan=-.24, duration=3.35, fade_out=.23)
    cue(fx, f, "footsteps-concrete", 20.35, .23, pan=.25, duration=3.15, fade_out=.15)
    cue(fx, f, "footsteps-concrete", 24.25, .18, pan=-.1, duration=3.15, fade_out=.18)
    return music, fx


def make_logo(stems, f):
    music = np.zeros((frames(6), 2), np.float32)
    fx = np.zeros_like(music)
    edit_score(music, stems, 0, 24, 2, QUIET, .1, .08,
               [(0, .55), (1, .8), (2, 1.05)])
    logo = dict(QUIET, bass=.52, drums=.35, guitar=.38, synth=.6)
    edit_score(music, stems, 2, 26, 2, logo, .03, .07,
               [(0, .9), (1.8, 1.13), (2, 1.1)])
    edit_score(music, stems, 4, 28, 2, QUIET, .012, .18, 1.13)
    cue(fx, f, "sub-impact", 0, .66, start=.22, fade_in=.001, fade_out=.2)
    cue(fx, f, "thunder-roll", 0, .28, start=.45, duration=4.35, fade_in=.025, fade_out=.9)
    cue(fx, f, "whoosh-rise", 1, .12, pan=.25, fade_out=.06)
    cue(fx, f, "sub-impact", 3.78, .32, duration=1.6, fade_out=.24)
    return music, fx


def make_teaser(stems, f):
    music = np.zeros((frames(15), 2), np.float32)
    fx = np.zeros_like(music)
    edit_score(music, stems, 0, 0, 2.5, QUIET, .25, .04,
               [(0, .65), (1.7, .72), (2.5, .82)])
    edit_score(music, stems, 2.5, 12, 8.5, GROOVE, .005, .045, 1.1)
    logo = dict(QUIET, bass=.52, drums=.35, guitar=.38, synth=.6)
    edit_score(music, stems, 11, 26, 2, logo, .015, .06, 1.1)
    edit_score(music, stems, 13, 28, 2, QUIET, .012, .25, 1.15)
    cue(fx, f, "ambience-campus", 0, .10, duration=.74, fade_in=.08, fade_out=.04)
    cue(fx, f, "thunder-roll", .19, .47, duration=2.5, fade_out=.35)
    cue(fx, f, "whoosh-fall", .72, .24, pan=.32, duration=1.4, fade_out=.1)
    cue(fx, f, "scooter-pass", .74, .3, pan=.1, start=1.6, duration=2.6,
        fade_in=.08, fade_out=.2)
    cue(fx, f, "sub-impact", 2.28, .53, duration=1.1, fade_out=.16)
    cue(fx, f, "scooter-pass", 2.5, .31, pan=-.1, speed=1.4, duration=4,
        fade_in=.07, fade_out=.23)
    cue(fx, f, "footsteps-concrete", 5.2, .21, pan=-.35, speed=1.23, fade_out=.13)
    cue(fx, f, "crash-debris", 6.65, .43, pan=.17, duration=1.3, fade_out=.17)
    cue(fx, f, "aura-bright", 7.85, .25, pan=.32, duration=.9, fade_out=.13)
    cue(fx, f, "aura-negative", 8.85, .24, pan=-.25, duration=.8, fade_out=.13)
    cue(fx, f, "students-party", 9.05, .19, duration=1.95, fade_in=.18, fade_out=.13)
    cue(fx, f, "whoosh-rise", 10.29, .22, pan=-.25, duration=.71, fade_out=.025)
    cue(fx, f, "sub-impact", 10.78, .66, duration=2.2, fade_out=.2)
    cue(fx, f, "thunder-roll", 10.45, .23, duration=3.65, fade_out=.6)
    return music, fx


def write_pcm(path, x):
    x = np.clip(np.rint(x * 8388607), -8388608, 8388607).astype(np.int32)
    packed = np.stack((x & 255, (x >> 8) & 255, (x >> 16) & 255), axis=-1).astype(np.uint8)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(3)
        w.setframerate(SR)
        w.writeframes(packed.tobytes())


def meter(path):
    p = subprocess.run([FFMPEG, "-hide_banner", "-nostats", "-i", str(path),
                        "-af", "loudnorm=I=-14:TP=-1.3:LRA=12:print_format=json",
                        "-f", "null", "-"], capture_output=True, text=True, check=True)
    match = re.search(r'\{\s*"input_i".*?\}', p.stderr, re.S)
    if not match:
        raise RuntimeError(p.stderr[-1500:])
    d = json.loads(match.group())
    return {k: float(d[k]) for k in ("input_i", "input_tp", "input_lra", "input_thresh")}


def limit_gain(x, gain, ceiling_db=-1.5):
    # 1 ms peak blocks, 10 ms lookahead and a 90 ms release.
    block = 48
    n = len(x)
    pad = (-n) % block
    p = np.max(np.abs(x), axis=1)
    if pad:
        p = np.pad(p, (0, pad))
    p = p.reshape(-1, block).max(axis=1) * gain
    future = ndimage.maximum_filter1d(p, size=11, origin=-5, mode="constant", cval=0)
    need = np.minimum(1, 10 ** (ceiling_db / 20) / np.maximum(future, 1e-9))
    smoothed = np.empty_like(need)
    last = 1.
    release = math.exp(-.001 / .09)
    for i, v in enumerate(need):
        last = min(float(v), 1 - (1 - last) * release)
        smoothed[i] = last
    # Interpolate block gains, keeping the lookahead ahead of transients.
    g = np.interp(np.arange(n, dtype=np.float64) / block, np.arange(len(smoothed)), smoothed)
    return (g * gain).astype(np.float32)


def master(name, music, fx, target, tmp):
    mix = music + fx
    raw = tmp / "raw.wav"
    wavfile.write(raw, SR, mix.astype(np.float32))
    base = meter(raw)
    gain_db = target - base["input_i"]
    out = OUT / (name + ".wav")
    for attempt in range(4):
        g = limit_gain(mix, 10 ** (gain_db / 20))
        write_pcm(out, mix * g[:, None])
        stats = meter(out)
        delta = target - stats["input_i"]
        if abs(delta) <= .15:
            break
        gain_db += delta
    # A conservative correction catches intersample peaks after PCM conversion.
    if stats["input_tp"] > -1.05:
        correction = 10 ** ((-1.2 - stats["input_tp"]) / 20)
        g *= correction
        write_pcm(out, mix * g[:, None])
        stats = meter(out)
    if name == "trailer":
        write_pcm(OUT / "music.wav", music * g[:, None])
    print(name, "gain dB", round(gain_db, 2), "meter", stats, flush=True)
    return stats


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    stems = {name: read_wav(ROOT / "stems" / (name + ".wav")) for name in STEMS}
    f = {p.stem: read_wav(p) for p in FOLEY.glob("*.wav")}
    clips = load_dialogue()
    for scene, takes in DIALOGUE.items():
        for caption, at, _, _ in takes:
            print(scene, f"{at:.3f}–{at + len(clips[caption])/SR:.3f}",
                  caption, flush=True)
    with tempfile.TemporaryDirectory() as td:
        tmp = Path(td)
        for name, fn, target in [("trailer", make_trailer, -14),
                                  ("opening", make_opening, -16),
                                  ("logo", make_logo, -16),
                                  ("teaser", make_teaser, -14)]:
            music, fx = fn(stems, f)
            add_dialogue(name, music, fx, clips)
            master(name, music, fx, target, tmp)
            del music, fx


if __name__ == "__main__":
    main()
