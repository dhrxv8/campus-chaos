"""Draw the two picture sheets the game builds its textures from: client/assets/surfaces.jpg (brick, palm bark,
pebble paving, grass, one quarter each) and client/assets/windows.jpg (four storeys of four window bays).
Everything is drawn here from random numbers with a fixed seed, so no photograph and no outside terms are
involved. The layout, sizes and average colours match what the game's crops expect.
Usage: python3 tools/draw_sheets.py      (needs numpy and pillow; run from the repository)
Then:  node tools/pack-assets.js
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIDE, HALF, PAD = 1254, 627, 6
TILE = HALF - 2 * PAD  # the part the game actually draws; it must repeat without a seam
rng = np.random.default_rng(1885)


def noise(w, h, cell, amp):
    """Smooth noise that wraps at the edges."""
    gw, gh = max(2, round(w / cell)), max(2, round(h / cell))
    g = rng.random((gh, gw)) - 0.5
    big = np.tile(g, (3, 3))
    im = Image.fromarray(((big + 0.5) * 255).astype(np.uint8)).resize((w * 3, h * 3), Image.BICUBIC)
    return (np.asarray(im, float)[h:2 * h, w:2 * w] / 255 - 0.5) * 2 * amp


def match(a, mean, spread):
    """Shift and stretch each channel to a wanted average and contrast."""
    flat = a.reshape(-1, 3)
    return np.clip((a - flat.mean(0)) * (np.array(spread) / (flat.std(0) + 1e-6)) + mean, 0, 255)


def wrapped(draw, fn, x, y, reach):
    """Draw something at (x, y) and again across whichever edges it overhangs."""
    for dx in (-TILE, 0, TILE):
        for dy in (-TILE, 0, TILE):
            if -reach < x + dx < TILE + reach and -reach < y + dy < TILE + reach:
                fn(draw, x + dx, y + dy)


def brick():
    base = np.array([178, 164, 148], float) + noise(TILE, TILE, 3, 22)[..., None]
    courses, along = 22, 7
    ch, bw = TILE / courses, TILE / along
    shades = [(150, 58, 42), (166, 70, 48), (137, 50, 40), (176, 86, 58), (112, 47, 42), (156, 64, 44)]
    odds = [0.28, 0.27, 0.18, 0.12, 0.05, 0.10]
    grain = noise(TILE, TILE, 2, 26) + noise(TILE, TILE, 9, 16)
    for row in range(courses):
        off = (row % 2) * bw / 2
        for col in range(along):
            colour = np.array(shades[rng.choice(len(shades), p=odds)], float) * rng.uniform(0.92, 1.08)
            x0, y0 = int(off + col * bw + 2), int(row * ch + 2)
            x1, y1 = int(off + (col + 1) * bw - 2), int((row + 1) * ch - 2)
            xs, ys = np.arange(x0, x1) % TILE, np.arange(y0, y1) % TILE
            block = colour + grain[np.ix_(ys, xs)][..., None]
            block[:2] *= 1.16   # lit top edge
            block[-3:] *= 0.76  # shadowed bottom edge
            block[:, -2:] *= 0.86
            base[np.ix_(ys, xs)] = block
    return np.clip(base, 0, 255)


def bark():
    im = Image.new('RGB', (TILE, TILE), (86, 58, 40))
    draw = ImageDraw.Draw(im)
    cols, rows = 5, 6
    sx, sy = TILE / cols, TILE / rows

    def stub(d, x, y):
        w, h = sx * 0.64, sy * 1.0
        d.polygon([(x - w, y + 4), (x - w * 0.15, y - h * 0.55), (x + w, y - 2), (x + w * 0.1, y + h * 0.62)], fill=(52, 34, 24))
        d.polygon([(x - w * 0.82, y), (x - w * 0.12, y - h * 0.48), (x + w * 0.1, y + h * 0.4)], fill=(150, 103, 66))
        d.polygon([(x - w * 0.12, y - h * 0.48), (x + w * 0.84, y - 4), (x + w * 0.1, y + h * 0.4)], fill=(112, 76, 50))
        d.polygon([(x - w * 0.48, y - h * 0.17), (x - w * 0.08, y - h * 0.47), (x + w * 0.42, y - h * 0.18), (x - w * 0.02, y + h * 0.02)], fill=(177, 156, 134))

    for r in range(rows):
        for c in range(cols):
            wrapped(draw, stub, (c + 0.5 * (r % 2)) * sx + rng.uniform(-6, 6), r * sy + rng.uniform(-5, 5), 90)
    for _ in range(2600):  # loose fibres
        x, y = rng.uniform(0, TILE), rng.uniform(0, TILE)
        slope = (0.38 if rng.random() < 0.5 else -0.38) + rng.uniform(-0.12, 0.12)
        length = rng.uniform(8, 34)
        tone = rng.uniform(0.6, 1.35)
        colour = tuple(int(min(255, v * tone)) for v in (128, 88, 55))
        wrapped(draw, lambda d, px, py: d.line([(px, py), (px + length, py + length * slope)], fill=colour, width=1), x, y, 40)
    a = np.asarray(im, float) + (noise(TILE, TILE, 2, 24) + noise(TILE, TILE, 24, 14))[..., None]
    return np.clip(a, 0, 255)


def pebbles():
    scale = 2  # drawn large, then reduced, so the small stones stay round
    im = Image.new('RGB', (TILE * scale, TILE * scale), (178, 156, 128))
    draw = ImageDraw.Draw(im)
    tones = [(196, 174, 143), (171, 146, 114), (143, 121, 98), (214, 201, 178), (112, 100, 90), (232, 224, 208), (160, 120, 90)]
    odds = [0.28, 0.25, 0.17, 0.13, 0.08, 0.05, 0.04]
    for _ in range(9000):
        x, y, r = rng.uniform(0, TILE), rng.uniform(0, TILE), rng.uniform(1.6, 4.6)
        squash, colour = rng.uniform(0.7, 1.0), tones[rng.choice(len(tones), p=odds)]

        def stone(d, px, py):
            for (ox, oy, k, f) in ((1.1, 1.3, 1.0, 0.58), (0, 0, 1.0, 1.0), (-r * 0.28, -r * 0.3, 0.45, 1.14)):
                d.ellipse([(px + ox - r * k) * scale, (py + oy - r * squash * k) * scale, (px + ox + r * k) * scale,
                           (py + oy + r * squash * k) * scale], fill=tuple(int(min(255, v * f)) for v in colour))
        wrapped(draw, stone, x, y, 7)
    a = np.asarray(im.resize((TILE, TILE), Image.LANCZOS), float) + noise(TILE, TILE, 2, 12)[..., None]
    return np.clip(a, 0, 255)


def grass():
    base = np.array([44, 78, 20], float) + (noise(TILE, TILE, 40, 12) + noise(TILE, TILE, 6, 14))[..., None]
    scale = 2
    im = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)).resize((TILE * scale, TILE * scale), Image.BICUBIC)
    draw = ImageDraw.Draw(im)
    tones = [(62, 112, 28), (82, 134, 36), (48, 94, 24), (108, 152, 46), (150, 152, 74), (34, 70, 18)]
    odds = [0.3, 0.25, 0.22, 0.13, 0.03, 0.07]
    for _ in range(11000):
        x, y = rng.uniform(0, TILE), rng.uniform(0, TILE)
        turn, length = rng.uniform(0, 2 * np.pi), rng.uniform(5, 15)
        bend = rng.uniform(-0.5, 0.5)
        colour = tones[rng.choice(len(tones), p=odds)]

        def blade(d, px, py):
            mid = (px + np.cos(turn) * length * 0.55, py + np.sin(turn) * length * 0.55)
            tip = (mid[0] + np.cos(turn + bend) * length * 0.45, mid[1] + np.sin(turn + bend) * length * 0.45)
            d.line([(px * scale, py * scale), (mid[0] * scale, mid[1] * scale)], fill=colour, width=3)
            d.line([(mid[0] * scale, mid[1] * scale), (tip[0] * scale, tip[1] * scale)], fill=colour, width=2)
        wrapped(draw, blade, x, y, 18)
    return np.asarray(im.resize((TILE, TILE), Image.LANCZOS), float)


def surfaces():
    sheet = Image.new('RGB', (SIDE, SIDE))
    parts = [(brick(), (132, 70, 54), (38, 30, 27)), (bark(), (127, 93, 71), (53, 47, 42)),
             (pebbles(), (174, 153, 127), (36, 35, 34)), (grass(), (51, 84, 19), (22, 27, 12))]
    for i, (a, mean, spread) in enumerate(parts):
        a = match(a, mean, spread).astype(np.uint8)
        a = np.pad(a, ((PAD, PAD + HALF - TILE - 2 * PAD), (PAD, PAD + HALF - TILE - 2 * PAD), (0, 0)), mode='wrap')
        sheet.paste(Image.fromarray(a), ((i % 2) * HALF, (i // 2) * HALF))
    sheet.save('client/assets/surfaces.jpg', quality=86)


def palm(draw, x, y, size, colour):
    draw.line([(x, y), (x + rng.uniform(-6, 6), y + size * 1.6)], fill=colour, width=max(2, int(size / 14)))
    for k in range(11):
        turn = np.pi * (1.05 + 0.9 * k / 10) + rng.uniform(-0.12, 0.12)
        reach = size * rng.uniform(0.7, 1.05)
        pts = [(x + np.cos(turn) * reach * t, y + np.sin(turn) * reach * t + reach * 0.5 * t * t) for t in np.linspace(0, 1, 9)]
        draw.line(pts, fill=colour, width=2)
        for t in range(1, 8):
            px, py = pts[t]
            for side in (-1, 1):
                draw.line([(px, py), (px + np.cos(turn + side * 0.9) * size * 0.2, py + np.sin(turn + side * 0.9) * size * 0.2 + 4)], fill=colour, width=1)


def glass_bay(w, h, storey, bay):
    """What one window shows: sky and clouds in the glass, and the room behind it."""
    t = np.linspace(0, 1, h)[:, None]
    a = (np.array([104, 124, 146]) * (1 - t)[..., None] + np.array([58, 72, 88]) * t[..., None]) * np.ones((h, w, 3))
    clouds = np.clip(noise(w, h, 46, 1) + 0.6 * noise(w, h, 17, 1) - rng.uniform(0.1, 0.5), 0, 1)
    a += clouds[..., None] * np.array([78, 76, 72]) * (1.1 - t)[..., None]
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    draw = ImageDraw.Draw(im, 'RGBA')
    for _ in range(rng.integers(1, 3)):  # a column or a partition inside
        x = rng.integers(0, w - 30)
        draw.rectangle([x, h * 0.1, x + rng.integers(14, 34), h], fill=(110, 124, 136, 60))
    for _ in range(rng.integers(1, 3)):  # ceiling lights
        x, y = rng.integers(20, w - 90), rng.integers(int(h * 0.2), int(h * 0.65))
        draw.rectangle([x, y, x + rng.integers(40, 70), y + 6], fill=(236, 232, 206, 205))
    for _ in range(rng.integers(1, 4)):  # desks and shelves
        x, y = rng.integers(0, w - 60), rng.integers(int(h * 0.78), h - 18)
        draw.rectangle([x, y, x + rng.integers(26, 60), h], fill=(38, 42, 50, 170))
        draw.line([(x, y), (x + 40, y)], fill=(170, 178, 184, 140), width=2)
    if storey == 3:  # the buildings across the way, low in the glass
        x = 0
        while x < w:
            bw, bh = rng.integers(46, 100), rng.integers(int(h * 0.28), int(h * 0.55))
            draw.rectangle([x, h - bh, x + bw, h], fill=(112, 72, 62, 235))
            for wx in range(x + 8, x + bw - 10, 17):
                for wy in range(h - bh + 10, h - 8, 24):
                    draw.rectangle([wx, wy, wx + 7, wy + 13], fill=(44, 46, 56, 235))
            x += bw + rng.integers(0, 10)
    if rng.random() < 0.65:
        palm(draw, rng.integers(30, w - 30), h * rng.uniform(0.5, 0.75), rng.integers(44, 84), (34, 52, 40, 215))
    for third in range(3):  # blinds, drawn down to different heights
        if (storey * 3 + bay * 5) % 4 < 2 and rng.random() < 0.9:
            x0, x1 = third * w // 3, (third + 1) * w // 3
            drop = int(h * (0.52 if bay % 2 else 0.4))
            draw.rectangle([x0, 0, x1, drop], fill=(150, 162, 178, 150))
            for y in range(4, drop, 6):
                draw.line([(x0, y), (x1, y)], fill=(88, 100, 118, 190), width=2)
    return im


def windows():
    step = SIDE / 4
    im = Image.new('RGB', (SIDE, SIDE), (74, 76, 80))
    draw = ImageDraw.Draw(im)
    bays = [(16, 305), (330, 615), (640, 926), (953, 1238)]
    for storey in range(5):  # the fifth only supplies the top of the sheet's seam
        y = int(round(storey * step)) - 6
        if storey < 4:
            for bay, (x0, x1) in enumerate(bays):
                top, bottom = y + 96, y + 308
                im.paste(glass_bay(x1 - x0, bottom - top, storey, bay), (x0, top))
                for m in range(4):  # frame and the two mullions
                    x = x0 + round((x1 - x0) * m / 3)
                    draw.rectangle([x - 2, top, x + 1, bottom], fill=(38, 42, 48))
                draw.rectangle([x0 - 2, top - 2, x1 + 1, top + 2], fill=(46, 50, 56))
                draw.rectangle([x0 - 2, bottom - 3, x1 + 1, bottom + 2], fill=(150, 152, 156))
        # the stone band, its veins, the joints and the metal shade under it
        h = 68
        veins = noise(SIDE, h, 5, 9) + noise(SIDE * 1, h, 38, 12)
        streak = np.asarray(Image.fromarray(((rng.random((14, 12)) * 255)).astype(np.uint8)).resize((SIDE, h), Image.BICUBIC), float) / 255 - 0.5
        stone = np.array([199, 154, 112]) + (veins + streak * 46)[..., None]
        im.paste(Image.fromarray(np.clip(stone, 0, 255).astype(np.uint8)), (0, y))
        for joint in (0, 318, 630, 940, 1252):
            draw.rectangle([joint, y, joint + 1, y + h], fill=(104, 86, 70))
        draw.rectangle([0, y + h, SIDE, y + h + 5], fill=(92, 92, 96))
        draw.rectangle([0, y + h + 6, SIDE, y + h + 14], fill=(176, 176, 178))
        draw.rectangle([0, y + h + 15, SIDE, y + h + 19], fill=(110, 110, 114))
        draw.rectangle([0, y + h + 20, SIDE, y + h + 27], fill=(52, 54, 60))
    im.filter(ImageFilter.GaussianBlur(0.4)).save('client/assets/windows.jpg', quality=88)


surfaces()
windows()
print('drew client/assets/surfaces.jpg and windows.jpg')
