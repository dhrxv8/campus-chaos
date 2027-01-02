#!/usr/bin/env python3
"""An original beat for the trailer, synthesised from nothing, so nobody else owns any of it.

    python3 tools/reels/music.py /tmp/reels/sfx/beat.wav --seconds 38 --drop 6

120 beats a minute, the pace of the game's own dances. A quiet pad and a riser lead to the drop, which lands on a beat.
"""
import argparse, math, wave
import numpy as np

RATE, BPM = 48000, 120
BEAT = 60 / BPM
rng = np.random.default_rng(11)


def seconds(n):
    return np.arange(int(n * RATE)) / RATE


def lowpass(x, cut):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(spec / (1 + (f / cut) ** 4), len(x))


def highpass(x, cut):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    return np.fft.irfft(spec / (1 + (cut / np.maximum(f, 1)) ** 4), len(x))


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def kick():
    t = seconds(0.32)
    return np.sin(2 * math.pi * np.cumsum(45 + 130 * np.exp(-t * 35)) / RATE) * np.exp(-t * 11)


def clap():
    t = seconds(0.22)
    burst = sum(np.where(t >= d, np.exp(-(t - d) * 60), 0) for d in (0, 0.011, 0.023))
    return highpass(lowpass(rng.standard_normal(len(t)), 5200), 900) * burst * 0.45


def hat(long=False):
    t = seconds(0.16 if long else 0.045)
    return highpass(rng.standard_normal(len(t)), 7000) * np.exp(-t * (24 if long else 110)) * 0.35


def bass(note, beats):
    t = seconds(beats * BEAT)
    f = hz(note) * (1 + 0.5 * np.exp(-t * 40))
    x = np.tanh(np.sin(2 * math.pi * np.cumsum(f) / RATE) * 2.2)
    return x * np.minimum(1, t / 0.005) * np.exp(-t * 1.6) * np.minimum(1, (len(t) / RATE - t) / 0.03)


def pluck(note):
    t = seconds(0.4)
    x = sum(np.sin(2 * math.pi * hz(note) * k * t) / k ** 1.6 for k in (1, 2, 3, 4))
    return x * np.exp(-t * 11) * np.minimum(1, t / 0.003)


def pad(notes, n):
    t = seconds(n)
    x = sum(np.sin(2 * math.pi * hz(m) * (1 + d) * t) for m in notes for d in (-0.003, 0.003))
    return lowpass(x, 1400) / (2 * len(notes)) * np.minimum(1, t / 0.8) * np.minimum(1, (n - t) / 0.3)


def riser(n):
    t = seconds(n)
    k = t / n
    return (highpass(rng.standard_normal(len(t)), 900) * 0.25 + np.sin(2 * math.pi * np.cumsum(180 + 900 * k * k) / RATE) * 0.2) * k ** 2.5


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out')
    ap.add_argument('--seconds', type=float, default=38)
    ap.add_argument('--drop', type=float, default=6)
    ap.add_argument('--stop', type=float, help='where the drums end, for the end card')
    args = ap.parse_args()
    total, drop = args.seconds, args.drop
    stop = args.stop or total - 4
    out = np.zeros(int(total * RATE) + RATE)

    def add(at, clip, gain):
        i = int(at * RATE)
        j = min(len(out), i + len(clip))
        if 0 <= i < j:
            out[i:j] += clip[:j - i] * gain

    # A minor, F, C, G: one chord a bar.
    chords = [(57, 60, 64), (53, 57, 60), (48, 55, 64), (55, 59, 62)]
    roots = [33, 29, 36, 31]
    arp = [0, 2, 1, 2, 0, 2, 1, 2]

    # Before the drop: the chords alone, then the riser.
    add(0, pad(chords[0], drop * 0.6), 0.16)
    add(drop * 0.55, pad(chords[1], drop * 0.45), 0.18)
    add(drop - 2.2, riser(2.2), 0.55)

    bars = int((stop - drop) / (4 * BEAT)) + 1
    for bar in range(bars):
        chord, root, start = chords[bar % 4], roots[bar % 4], drop + bar * 4 * BEAT
        for beat, length in ((0, 1.4), (1.5, 0.9), (2.5, 1.4)):
            if start + beat * BEAT < stop:
                add(start + beat * BEAT, bass(root, length), 0.5)
        for beat in (0, 1.5, 2, 3.5):
            if start + beat * BEAT < stop:
                add(start + beat * BEAT, kick(), 0.85)
        for beat in (1, 3):
            if start + beat * BEAT < stop:
                add(start + beat * BEAT, clap(), 0.8)
        for eighth in range(8):
            at = start + eighth * BEAT / 2
            if at >= stop:
                continue
            add(at, hat(eighth == 7), 0.4 if eighth % 2 else 0.28)
            # A roll of quick hats closes every other bar.
            if bar % 2 and eighth == 6:
                for k in (1, 2, 3):
                    add(at + k * BEAT / 8, hat(), 0.22)
            add(at, pluck(chord[arp[eighth]] + 12), 0.075)
        add(start, pad(chord, 4 * BEAT), 0.07)
    # The last hit and a held chord under the end card.
    add(stop, kick(), 1.0)
    add(stop, bass(33, (total - stop) / BEAT), 0.55)
    add(stop, pad(chords[0], total - stop), 0.22)
    for k, note in enumerate((69, 72, 76, 81)):
        add(stop + k * BEAT / 2, pluck(note), 0.12)

    out = out[:int(total * RATE)]
    out = np.tanh(out / (np.max(np.abs(out)) + 1e-9) * 1.5) / math.tanh(1.5) * 0.9
    with wave.open(args.out, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((out * 32767).astype(np.int16).tobytes())
    print(args.out, f'{total:.1f}s')


if __name__ == '__main__':
    main()
