"""Trailer-only comic sound edit from the project score, Foley and NPC takes.

Run from the project root with /opt/anaconda3/bin/python3 cinematic/gameaudio/comedy.py.
COMEDY_PINGS may override the comma-separated ping times in seconds, on 24 fps frames.
"""
from pathlib import Path
import json
import os
import tempfile
import argparse
import bisect
import inspect

import numpy as np
from scipy import signal

import mix


FPS = 24
DEFAULT_PINGS = (1, 2.5, 4.5, 6, 10, 12.5, 17, 28, 30, 32, 34, 38,
                 40.5, 44, 45.5, 74.5, 76)
MOON = "My major? Floor."
MOON_START = 58 + 4 / FPS


def frame_time(t):
    frame = round(t * FPS)
    if abs(frame / FPS - t) > 1e-6 or not 0 <= frame < 90 * FPS:
        raise ValueError(f"Time must be on a 24 fps frame within the trailer: {t}")
    return frame


def cut_window(bus, a, b, fade=1 / FPS):
    """Silence [a,b), with the fades outside the silent interval."""
    i, j = mix.frames(a), mix.frames(b)
    n = mix.frames(fade)
    left = max(0, i - n)
    right = min(len(bus), j + n)
    if i > left:
        bus[left:i] *= np.linspace(1, 0, i-left, dtype=np.float32)[:, None]
    bus[i:j] = 0
    if right > j:
        bus[j:right] *= np.linspace(0, 1, right-j, dtype=np.float32)[:, None]


def ping_source(foley, variant):
    """A short, quiet glassy tick from the existing aura and shutter Foley."""
    bright = foley["aura-bright"][mix.frames(.155):mix.frames(.335)].copy()
    shutter = foley["camera-shutter"][mix.frames(.195):mix.frames(.34)].copy()
    # Trim away the source pre-roll so the attack follows the frame boundary.
    sos = signal.butter(2, [1250, 7200], btype="bandpass", fs=mix.SR, output="sos")
    bright = signal.sosfilt(sos, bright, axis=0).astype(np.float32)
    shutter = signal.sosfilt(sos, shutter, axis=0).astype(np.float32)
    x = bright.copy()
    x[:len(shutter)] += shutter * .16
    if variant:
        x = mix.sped(x, 1.14)
    x *= mix.envelope(len(x), .002, .075)[:, None]
    x *= 10 ** (-23 / 20) / max(float(np.max(np.abs(x))), 1e-9)
    return x


def master_with_stems(music, fx, tmp):
    """Use the normal master, retaining its identical gain curve for the stems."""
    original_limit, original_write = mix.limit_gain, mix.write_pcm
    state = {}
    raw = music + fx
    peak_index = np.unravel_index(np.argmax(np.abs(raw)), raw.shape)

    def capture_limit(x, gain, ceiling_db=-1.5):
        g = original_limit(x, gain, ceiling_db)
        state["gain"] = g
        return g

    def capture_write(path, x):
        # master() may apply a final true-peak correction after limiting.
        state["correction"] = float(x[peak_index] /
                                    (raw[peak_index] * state["gain"][peak_index[0]]))
        original_write(path, x)

    mix.limit_gain, mix.write_pcm = capture_limit, capture_write
    try:
        stats = mix.master("comedy", music, fx, -14, tmp)
    finally:
        mix.limit_gain, mix.write_pcm = original_limit, original_write
    gain = state["gain"] * state["correction"]
    original_write(mix.OUT / "comedy-music.wav", music * gain[:, None])
    original_write(mix.OUT / "comedy-fx.wav", fx * gain[:, None])
    return stats, state["correction"]


def comedy_main():
    ping_times = DEFAULT_PINGS
    if "COMEDY_PINGS" in os.environ:
        ping_times = tuple(float(v.strip()) for v in os.environ["COMEDY_PINGS"].split(",")
                           if v.strip())
    ping_frames = [frame_time(t) for t in ping_times]
    if len(set(ping_frames)) != len(ping_frames):
        raise ValueError("Duplicate ping frames")

    mix.OUT.mkdir(parents=True, exist_ok=True)
    stems = {name: mix.read_wav(mix.ROOT / "stems" / (name + ".wav"))
             for name in mix.STEMS}
    foley = {p.stem: mix.read_wav(p) for p in mix.FOLEY.glob("*.wav")}
    # Loading this extra scene does not change the original mix.py on disk.
    voices = [("Whoa, watch it!", 19.05, .22, "foreground"),
              ("Hey, on your left.", 21.35, -.38, "foreground"),
              (MOON, MOON_START, -.12, "foreground"),
              ("Oof. You good?", 69.53, .30, "foreground")]
    mix.DIALOGUE["comedy"] = voices
    clips = mix.load_dialogue()
    music, fx = mix.make_trailer(stems, foley)
    mix.add_dialogue("comedy", music, fx, clips)

    # The palm reveal gets an exposed soundscape. At the cat zoom, the
    # preceding sweep stops and the collision lands on the cut at 24 seconds.
    cut_window(music, 7.5, 10)
    cut_window(music, 23, 24)
    cut_window(fx, 23, 24)
    # Preserve the nearly silent two-person look after the last caption.
    cut_window(music, 88.5, 90)
    cut_window(fx, 88.5, 90)

    pings = [ping_source(foley, False), ping_source(foley, True)]
    for k, frame in enumerate(ping_frames):
        mix.place(fx, pings[k % 2], frame / FPS,
                  pan=(-.33 if k % 2 == 0 else .33), fade_out=.012)

    with tempfile.TemporaryDirectory() as tmp:
        stats, correction = master_with_stems(music, fx, Path(tmp))

    log = {
        "fps": FPS, "sample_rate": mix.SR, "duration_seconds": 90,
        "music_bpm": 120,
        "sources": "Existing local game score stems, Foley and NPC recordings only",
        "ping_frames": ping_frames,
        "pings": [{"seconds": f / FPS, "frame": f,
                   "source": "aura-bright + camera-shutter", "variant": k % 2}
                  for k, f in enumerate(ping_frames)],
        "dialogue": [{"caption": caption, "start_seconds": at,
                      "end_seconds": at + len(clips[caption]) / mix.SR,
                      "duration_seconds": len(clips[caption]) / mix.SR}
                     for caption, at, _, _ in voices],
        "edits": [
            {"start": 7.5, "end": 10, "effect": "Music out for palm reveal, no greetings"},
            {"start": 23, "end": 24, "effect": "Cat zoom stop; crash lands at 24"},
            {"start": 60, "end": 63, "effect": "Quiet score and crowd under president; crash transient lands at 63"},
            {"start": 78, "effect": "Original title impact retained"},
            {"start": 88.5, "end": 90, "effect": "Silent look"},
        ],
        "master_meter": stats, "final_peak_correction": correction,
        "outputs": ["comedy.wav", "comedy-fx.wav", "comedy-music.wav"],
    }
    (mix.OUT / "comedy-timing.json").write_text(json.dumps(log, indent=2) + "\n")
    print(f"{MOON}: {len(clips[MOON]) / mix.SR:.3f}s, starts {MOON_START:.3f}s", flush=True)


class StudentTimeline:
    def __init__(self, cuts):
        self.cuts = cuts
        self.original = [c["originalFrame"] for c in cuts]
        self.by_name = {c["clip"]: c for c in cuts}
        self.end = max(c["frame"] + c["frames"] for c in cuts)
        if self.original != sorted(self.original) or len(self.by_name) != len(cuts):
            raise ValueError("Expected ordered, uniquely named cuts")

    def cut_at(self, seconds):
        index = max(0, bisect.bisect_right(self.original, seconds * FPS + 1e-6) - 1)
        return self.cuts[index]

    def map_time(self, seconds):
        c = self.cut_at(seconds)
        fraction = (seconds * FPS - c["originalFrame"]) / c["originalLength"]
        return (c["frame"] + fraction * c["frames"]) / FPS


def collect_foley_events(foley):
    """Read the original cue placements without loading or rendering any score."""
    cue_sig, place_sig = inspect.signature(mix.cue), inspect.signature(mix.place)
    old_cue, old_place, old_score = mix.cue, mix.place, mix.edit_score
    events, direct = [], []

    def capture_cue(*args, **kwargs):
        bound = cue_sig.bind(*args, **kwargs)
        bound.apply_defaults()
        events.append({k: v for k, v in bound.arguments.items() if k not in ("dst", "foley")})

    def capture_place(*args, **kwargs):
        bound = place_sig.bind(*args, **kwargs)
        bound.apply_defaults()
        direct.append({k: v for k, v in bound.arguments.items() if k != "dst"})

    mix.cue, mix.place, mix.edit_score = capture_cue, capture_place, lambda *a, **k: None
    try:
        mix.make_trailer({}, foley)
    finally:
        mix.cue, mix.place, mix.edit_score = old_cue, old_place, old_score
    return events, direct


def student_main():
    cuts = json.loads((mix.OUT / "student.json").read_text())
    timeline = StudentTimeline(cuts)
    ping_data = json.loads((mix.OUT / "messages.json").read_text())
    if isinstance(ping_data, dict):
        ping_data = ping_data.get("frames", ping_data.get("messages"))
    ping_frames = [p["frame"] if isinstance(p, dict) else p for p in ping_data]
    if any(type(f) is not int or not 0 <= f < timeline.end for f in ping_frames):
        raise ValueError("messages.json must contain valid 24 fps frame numbers")
    if len(set(ping_frames)) != len(ping_frames):
        raise ValueError("Duplicate message frames")

    foley = {p.stem: mix.read_wav(p) for p in mix.FOLEY.glob("*.wav")}
    foley_meta = json.loads((mix.FOLEY / "cues.json").read_text())
    events, direct = collect_foley_events(foley)
    fx = np.zeros((mix.frames(timeline.end / FPS), 2), np.float32)
    event_log = []
    for event in events:
        e = event.copy()
        name, at = e["name"], e["at"]
        start, speed = e["start"], e["speed"]
        src = foley[name]
        a = mix.frames(start)
        src = src[a:a+mix.frames(e["duration"])] if e["duration"] is not None else src[a:]
        if speed != 1:
            src = mix.sped(src, speed)
        meta = foley_meta[name]
        # Align the salient transient or sweep peak, retaining its original shape.
        anchor = at + max(0, (meta["peak_seconds"] - start) / speed)
        if name in ("ambience-campus", "students-crowd", "students-party", "footsteps-concrete"):
            anchor = at
        # These gag hits belong exactly on the corresponding new picture cut.
        snap = None
        if name in ("crash-debris", "sub-impact"):
            transient = at + max(0, (meta["onset_seconds"] - start) / speed)
            for old_time, clip in ((24, "crash"), (63, "disaster"), (69, "flop"),
                                   (78, "title-landscape")):
                if abs(transient - old_time) <= .025:
                    snap = clip
                    break
        if name == "footsteps-concrete" and abs(at - 20.42) < .01:
            snap = "late"
        if name == "whoosh-rise" and abs(at - 72.75) < .01:
            snap = "jump"
        if snap:
            # Trim the source pre-roll so the attack begins on the new cut.
            trim = mix.frames(max(0, (meta["onset_seconds"] - start) / speed))
            src = src[trim:]
            dst_at = timeline.by_name[snap]["frame"] / FPS
            fade_in = .001
        else:
            dst_at = timeline.map_time(anchor) - (anchor - at)
            fade_in = e["fade_in"]
        mix.place(fx, src, dst_at, e["gain"], e["pan"], fade_in, e["fade_out"])
        event_log.append({"source": name, "original_start": at, "start_seconds": dst_at,
                          "cut_aligned": snap})

    # The original sparse end-tag bird fragments are direct place() calls.
    for e in direct:
        at = timeline.map_time(e["at"])
        mix.place(fx, e["src"], at, e["gain"], e["pan"], e["fade_in"], e["fade_out"])

    voices = [("Whoa, watch it!", 19.05, .22), ("Hey, on your left.", 21.35, -.38),
              (MOON, MOON_START, -.12), ("Oof. You good?", 69.53, .30)]
    mapped = [(caption, round(timeline.map_time(at) * FPS) / FPS, pan, "foreground")
              for caption, at, pan in voices]
    mix.DIALOGUE["student"] = mapped
    clips = mix.load_dialogue()
    mix.add_dialogue("student", np.zeros_like(fx), fx, clips)

    pings = [ping_source(foley, False), ping_source(foley, True)]
    for k, frame in enumerate(ping_frames):
        mix.place(fx, pings[k % 2], frame / FPS, pan=(-.33 if k % 2 == 0 else .33), fade_out=.012)

    # Cat reaction is completely silent until the crash, and the final look is silent.
    i = mix.frames(23)
    j = mix.frames(timeline.by_name["crash"]["frame"] / FPS)
    if j < i:
        raise ValueError("Crash must follow the 23-second silent cat shot")
    fx[i:j] = 0
    cut_window(fx, 88.5, timeline.end / FPS)
    # Match the previous comedy-fx master gain without consulting any music.
    gain_db = 1.31
    fx *= 10 ** (gain_db / 20)
    limiter = mix.limit_gain(fx, 1, ceiling_db=-1.5)
    fx *= limiter[:, None]
    mix.write_pcm(mix.OUT / "student-fx.wav", fx)
    log = {"fps": FPS, "sample_rate": mix.SR, "frames": timeline.end,
           "duration_seconds": timeline.end / FPS, "gain_db": gain_db,
           "sources": "Local Foley and NPC recordings only; no music",
           "fx_limiter_max_reduction_db": float(-20 * np.log10(max(float(np.min(limiter)), 1e-9))),
           "message_frames": ping_frames, "events": event_log,
           "dialogue": [{"caption": caption, "start_seconds": at,
                         "duration_seconds": len(clips[caption]) / mix.SR}
                        for caption, at, _, _ in mapped],
           "silence": [[23, j / mix.SR], [88.5, timeline.end / FPS]],
           "peak_dbfs": float(20 * np.log10(max(float(np.max(np.abs(fx))), 1e-9)))}
    (mix.OUT / "student-fx.json").write_text(json.dumps(log, indent=2) + "\n")
    print(f"student-fx: {timeline.end / FPS:.3f}s, {len(events)} Foley cues, "
          f"{len(ping_frames)} pings, {len(mapped)} voices, peak {log['peak_dbfs']:.2f} dBFS", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--student", action="store_true", help="render only the retimed effects bus")
    args = parser.parse_args()
    student_main() if args.student else comedy_main()
