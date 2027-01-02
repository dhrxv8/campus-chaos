#!/usr/bin/env python3
"""Cuts recorded takes into a vertical reel or a wide trailer with captions and sound.

    python3 tools/reels/edit.py tools/reels/cuts/<name>.json --takes /tmp/reels --out <dir>

A cut list holds the clips in order (a take, and the seconds of it to use), captions in the
finished film's time, sound cues, and an optional end card.
"""
import argparse, json, math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

FPS, RATE = 30, 48000
FONTS = '/usr/share/fonts/opentype/inter/'
EMOJI = '/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'


def font(size, weight='Black'):
    return ImageFont.truetype(f'{FONTS}InterDisplay-{weight}.otf', size)


def is_emoji(ch):
    return ord(ch) >= 0x2600 and not 0x2190 <= ord(ch) <= 0x21ff


def emoji_image(ch, size):
    big = ImageFont.truetype(EMOJI, 109)
    img = Image.new('RGBA', (160, 160))
    ImageDraw.Draw(img).text((10, 10), ch, font=big, embedded_color=True)
    box = img.getbbox() or (0, 0, 1, 1)
    img = img.crop(box)
    return img.resize((size, max(1, round(size * img.height / img.width))), Image.LANCZOS)


def runs(line):
    out = []
    for ch in line:
        if ord(ch) in (0xfe0f, 0x200d):
            continue
        kind = is_emoji(ch)
        if out and not kind and not out[-1][0]:
            out[-1][1] += ch
        else:
            out.append([kind, ch])
    return out


def caption(text, size=84, fill='white', stroke=10, weight='Black', box=None, width=1000):
    """Draws centred lines with a dark outline, or on a rounded box."""
    f = font(size, weight)
    lines = text.split('\n')
    measure = ImageDraw.Draw(Image.new('RGBA', (1, 1)))

    def line_width(line):
        return sum(size * 1.05 if e else measure.textlength(s, font=f) for e, s in runs(line))

    widest = max(line_width(l) for l in lines)
    if widest > width:
        return caption(text, int(size * width / widest), fill, stroke, weight, box, width)
    gap = int(size * 1.2)
    pad = 40 if box else stroke + 8
    img = Image.new('RGBA', (int(widest) + pad * 2, gap * len(lines) + pad * 2))
    d = ImageDraw.Draw(img)
    if box:
        d.rounded_rectangle((0, 0, img.width - 1, img.height - 1), radius=34, fill=box)
    for i, line in enumerate(lines):
        x = (img.width - line_width(line)) / 2
        y = pad + i * gap
        for e, s in runs(line):
            if e:
                mark = emoji_image(s, size)
                img.alpha_composite(mark, (int(x + size * 0.04), int(y + size * 0.12)))
                x += size * 1.05
            else:
                d.text((x, y), s, font=f, fill=fill, stroke_width=0 if box else stroke, stroke_fill=(12, 10, 20, 255))
                x += measure.textlength(s, font=f)
    return img


def place(frame, art, cx, cy, scale=1.0, alpha=1.0):
    if scale != 1.0:
        art = art.resize((max(1, int(art.width * scale)), max(1, int(art.height * scale))), Image.BICUBIC)
    if alpha < 1:
        art = art.copy()
        art.putalpha(art.getchannel('A').point(lambda v: int(v * alpha)))
    frame.alpha_composite(art, (int(cx - art.width / 2), int(cy - art.height / 2)))


def pop(k):
    """A caption lands a touch large and settles."""
    if k >= 5:
        return 1.0
    return [0.82, 1.06, 1.08, 1.03, 1.01][k]


def zoom(img, factor, cx=0.5, cy=0.5):
    if factor <= 1.001:
        return img
    w, h = img.size
    cw, ch = w / factor, h / factor
    x = min(max(cx * w - cw / 2, 0), w - cw)
    y = min(max(cy * h - ch / 2, 0), h - ch)
    return img.resize((w, h), Image.BICUBIC, box=(x, y, x + cw, y + ch))


# ---- sound -----------------------------------------------------------------------------
def load(path):
    with wave.open(path) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    return a


rng = np.random.default_rng(7)


def band(x, lo, hi):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    gain = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(spec * gain, len(x))


def env(n, attack, release):
    t = np.arange(n) / RATE
    return np.minimum(1, t / max(attack, 1e-4)) * np.minimum(1, (n / RATE - t) / max(release, 1e-4))


def norm(x, peak):
    return (x / (np.max(np.abs(x)) + 1e-9) * peak).astype(np.float32)


def synth(name, seconds=None):
    if name == 'whoosh':
        n = int(RATE * 0.42)
        t = np.arange(n) / RATE
        x = rng.standard_normal(n)
        low, high = band(x, 200, 900), band(x, 1200, 6000)
        k = t / t[-1]
        return norm((low * (1 - k) + high * k) * np.sin(math.pi * k) ** 2.4, 0.32)
    if name == 'impact':
        n = int(RATE * 0.5)
        t = np.arange(n) / RATE
        body = np.sin(2 * math.pi * np.cumsum(140 * np.exp(-t * 9) + 45) / RATE) * np.exp(-t * 7)
        slap = band(rng.standard_normal(n), 300, 3500) * np.exp(-t * 38)
        return norm(body * 0.9 + norm(slap, 0.6), 0.75)
    if name == 'boom':
        n = int(RATE * 1.8)
        t = np.arange(n) / RATE
        tone = np.sin(2 * math.pi * np.cumsum(38 + 70 * np.exp(-t * 14)) / RATE)
        x = np.tanh(tone * 2.4) * np.exp(-t * 2.2) + norm(band(rng.standard_normal(n), 60, 500), 0.5) * np.exp(-t * 9)
        return norm(x * env(n, 0.003, 0.3), 0.8)
    if name == 'pop':
        n = int(RATE * 0.09)
        t = np.arange(n) / RATE
        return norm(np.sin(2 * math.pi * np.cumsum(420 + 900 * t / t[-1]) / RATE) * np.exp(-t * 30), 0.22)
    if name == 'riser':
        n = int(RATE * (seconds or 1.2))
        k = np.arange(n) / n
        x = band(rng.standard_normal(n), 500, 5000) * k ** 2.5
        tone = np.sin(2 * math.pi * np.cumsum(160 + 900 * k ** 2) / RATE) * k ** 2
        return norm(x + norm(tone, np.max(np.abs(x)) * 0.5), 0.26)
    if name == 'blower':
        n = int(RATE * (seconds or 2.0))
        t = np.arange(n) / RATE
        spin = np.minimum(1, t / 0.45)
        rush = band(rng.standard_normal(n), 220, 2600)
        whine = np.sin(2 * math.pi * np.cumsum(90 + 170 * spin + 6 * np.sin(t * 31)) / RATE)
        x = norm(rush, 1) * (0.5 + 0.5 * spin) + norm(np.tanh(whine * 3), 0.55) * spin
        return norm(x * env(n, 0.06, 0.25), 0.3)
    if name == 'chopper':
        n = int(RATE * (seconds or 2.4))
        t = np.arange(n) / RATE
        blade = np.maximum(0, np.sin(2 * math.pi * 11.5 * t)) ** 3
        x = norm(band(rng.standard_normal(n), 40, 420), 1) * (0.15 + blade) + norm(np.sin(2 * math.pi * 58 * t), 0.35) * blade
        return norm(x * env(n, 0.12, 0.35), 0.38)
    if name == 'engine':
        n = int(RATE * (seconds or 1.6))
        t = np.arange(n) / RATE
        rev = 55 + 95 * np.minimum(1, t / 0.9) ** 0.6
        phase = np.cumsum(rev) / RATE
        saw = sum(np.sin(2 * math.pi * phase * k) / k for k in range(1, 12))
        x = np.tanh(saw * 1.8) + norm(band(rng.standard_normal(n), 80, 900), 0.5)
        return norm(band(x, 40, 1800) * env(n, 0.04, 0.2), 0.34)
    raise KeyError(name)


def mix(cues, total, sfx_dir, beds):
    out = np.zeros(int(total * RATE) + RATE, np.float32)
    cache = {}

    def add(at, clip, gain):
        i = int(at * RATE)
        j = min(len(out), i + len(clip))
        if j > i >= 0:
            out[i:j] += clip[:j - i] * gain

    for bed in beds:
        clip = load(os.path.join(sfx_dir, bed['name'] + '.wav'))
        a, b = bed.get('from', 0), bed.get('to', total)
        n = int((b - a) * RATE)
        clip = np.tile(clip, n // len(clip) + 1)[:n]
        add(a, clip * env(n, 0.25, 0.3), bed.get('gain', 1))
    for cue in cues:
        at, name = cue['t'], cue['name']
        key = (name, cue.get('len'))
        if key not in cache:
            path = os.path.join(sfx_dir, name + '.wav')
            cache[key] = load(path) if os.path.exists(path) else synth(name, cue.get('len'))
        clip = cache[key]
        if cue.get('len') and os.path.exists(os.path.join(sfx_dir, name + '.wav')):
            clip = clip[:int(cue['len'] * RATE)]
            clip = clip * env(len(clip), 0.005, 0.08)
        add(at, clip, cue.get('gain', 1))
    out = out[:int(total * RATE)]
    # Soft limit, then level to a loud but clean peak.
    peak = np.max(np.abs(out)) + 1e-9
    out = np.tanh(out / peak * 1.4) / math.tanh(1.4) * 0.89
    return out


def write_wav(path, samples):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((samples * 32767).astype(np.int16).tobytes())


# ---- picture ---------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cut')
    ap.add_argument('--takes', default='/tmp/reels')
    ap.add_argument('--sfx', default='/tmp/reels/sfx')
    ap.add_argument('--wordmark', default='/tmp/reels/wordmark.png')
    ap.add_argument('--out', default='/tmp/reels/out')
    ap.add_argument('--stills', help='seconds, comma separated: write these frames as JPEG and stop')
    args = ap.parse_args()
    cut = json.load(open(args.cut))
    W, H = cut.get('size', [1080, 1920])
    os.makedirs(args.out, exist_ok=True)
    timeline, clips = 0.0, []
    for c in cut['clips']:
        length = (c['to'] - c['from']) / c.get('speed', 1)
        clips.append({**c, 'start': timeline, 'end': timeline + length})
        timeline += length
    end = cut.get('end')
    total = timeline + (end['seconds'] if end else 0)
    frames = round(total * FPS)
    mark = Image.open(args.wordmark).convert('RGBA') if end else None
    captions = [{**c, 'art': caption(c['text'], c.get('size', 84), c.get('fill', 'white'), c.get('stroke', 10), c.get('weight', 'Black'), tuple(c['box']) if c.get('box') else None, c.get('width', W - 90))} for c in cut.get('captions', [])]

    def source(clip, t):
        i = int((clip['from'] + (t - clip['start']) * clip.get('speed', 1)) * FPS + 1e-6)
        folder = os.path.join(args.takes, clip['take'])
        # A take may hold only the stretch that was asked for, numbered by its place in the shot.
        have = [int(f[1:-4]) for f in os.listdir(folder) if f.endswith('.jpg')]
        i = min(max(i, min(have)), max(have))
        return Image.open(os.path.join(folder, f'f{i:04d}.jpg')).convert('RGB')

    def frame_at(n):
        t = n / FPS
        if end and t >= timeline:
            k = (t - timeline)
            base = source({**end, 'start': timeline}, t)
            dim = ImageEnhance.Brightness(base.filter(ImageFilter.GaussianBlur(min(14, k * 40)))).enhance(max(0.42, 1 - k * 2))
            img = dim.convert('RGBA')
            i = int(k * FPS)
            mw = int(W * end.get('mark', 0.86))
            art = mark.resize((mw, int(mw * mark.height / mark.width)), Image.LANCZOS)
            place(img, art, W / 2, H * end.get('y', 0.38), pop(i))
            for j, line in enumerate(end.get('lines', [])):
                if i >= 6 + j * 5:
                    art = caption(line['text'], line.get('size', 60), line.get('fill', 'white'), line.get('stroke', 8), line.get('weight', 'Black'), None, W - 80)
                    place(img, art, W / 2, H * line['y'], pop(i - 6 - j * 5))
        else:
            clip = next(c for c in clips if c['start'] <= t < c['end'] + 1e-6)
            img = source(clip, t)
            since = int(round((t - clip['start']) * FPS))
            # A small punch on every cut, and any slow push the clip asks for.
            punch = [1.07, 1.045, 1.025, 1.01][since] if since < 4 and clip.get('punch', True) and clip['start'] > 0 else 1
            k = (t - clip['start']) / (clip['end'] - clip['start'])
            z = clip.get('zoom', [1, 1])
            img = zoom(img, punch * (z[0] + (z[1] - z[0]) * k), *clip.get('at', [0.5, 0.5]))
            img = img.convert('RGBA')
        for c in captions:
            if c['from'] - 1e-6 <= t < c['to'] - 1e-6:
                i = int(round((t - c['from']) * FPS))
                place(img, c['art'], W / 2 + c.get('dx', 0), c['y'], pop(i) if c.get('pop', True) else 1)
        return img.convert('RGB')

    name = cut['name']
    if args.stills:
        for s in args.stills.split(','):
            frame_at(int(float(s) * FPS)).save(os.path.join(args.out, f'{name}-{float(s):05.2f}.jpg'), quality=90)
        return
    audio = os.path.join(args.out, name + '.wav')
    write_wav(audio, mix(cut.get('sfx', []), total, args.sfx, cut.get('beds', [])))
    movie = os.path.join(args.out, name + '.mp4')
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-i', audio, '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-maxrate', '12M', '-bufsize', '24M',
                           '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-shortest', '-movflags', '+faststart', movie], stdin=subprocess.PIPE)
    for n in range(frames):
        ff.stdin.write(frame_at(n).tobytes())
    ff.stdin.close()
    if ff.wait():
        sys.exit('ffmpeg failed')
    os.remove(audio)
    print(movie, f'{total:.2f}s', f'{os.path.getsize(movie) / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
