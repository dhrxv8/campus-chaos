"""Measure the finished 3D map against two public sources that it can be checked with independently.
Heights and positions: USGS 3DEP lidar, 2020-21 (tools/fetch_lidar.py). Streets and paths: USDA NAIP
aerial photo, June 2025 (tools/fetch_aerial.py). The map side comes from tools/survey-map.js.
Usage: python3 tools/compare_survey.py CACHE_DIR      (needs numpy, scipy, Pillow)
Writes report.json and pictures next to the inputs, and prints a summary.
"""
import json, math, sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw

cache = Path(sys.argv[1])
plan = json.loads((cache / 'plan.json').read_text())
W, H, PER, UNIT = plan['W'], plan['H'], plan['per'], plan['unit']
CELL = UNIT / PER  # metres per pixel
DATUM = 355.0      # metres NAVD88 at height zero of the map

# ---- the survey on the map grid ----
L = np.load(cache / 'lidar.npz')
R = 6378137
mx = lambda lon: np.radians(lon) * R
my = lambda lat: np.log(np.tan(np.pi / 4 + np.radians(lat) / 2)) * R
north, west = plan['north'], plan['west']
# Both sources use the US frame NAD83(2011), the map uses WGS84. In Tempe the two differ by 1.34 m east and
# 0.36 m south (NOAA NGS, 14 parameters, epoch 2020), so a true map must seem that much too far north-west.
EAST, SOUTH = 1.34 / CELL, .36 / CELL  # in pixels
lon = west + (np.arange(W) + .5 + EAST) / PER / plan['dx']
lat = north - (np.arange(H) + .5 + SOUTH) / PER / plan['dy']
k = float(L['k'])
ci = np.clip(((mx(lon) - mx(west)) * k).astype(int), 0, L['top'].shape[1] - 1)
cj = np.clip(((my(33.4356) - my(lat)) * k).astype(int), 0, L['top'].shape[0] - 1)
def survey(name, bad=None):
    a = L[name].astype(np.float32)
    return a if bad is None else np.where(np.isfinite(a), a, np.nan)
def fill(a):
    holes = ~np.isfinite(a)
    near = nd.distance_transform_edt(holes, return_distances=False, return_indices=True)
    return a[tuple(near)]
count = survey('count')
ground = survey('ground', 1); seen = np.isfinite(ground)
ground = nd.median_filter(fill(ground), 3)
hard = fill(np.where(count > 0, survey('solid', 1), np.nan)); del count
calm = nd.median_filter(hard, 3)
rough = nd.uniform_filter(np.abs(hard - calm), 5)  # a roof is smooth, a treetop is not
hard = calm; del calm
grid = lambda a: a[np.ix_(cj, ci)]
ground, hard, rough, seen = grid(ground), grid(hard), grid(rough), grid(seen)
rise = hard - ground; del hard  # metres above the ground around it
# Leaves reflect infrared. The laser file itself says nothing about foliage: it holds one return per pulse.
photo = np.load(cache / 'aerial.npy')[:H, :W]
red, infra = (nd.shift(photo[..., b].astype(np.float32), (-SOUTH, -EAST), order=1, mode='nearest') for b in (0, 3))
green = nd.uniform_filter((infra - red) / np.maximum(infra + red, 1), 3) > .08
del photo, red, infra
roof = nd.binary_opening((rise > 1.5) & ~green & (rough < .25), iterations=2)
leafy = (rise > 1.5) & (green | ~nd.binary_dilation(roof, iterations=5))
del roof

# ---- the map ----
model = np.fromfile(cache / 'solid.f32', np.float32).reshape(H, W) * UNIT + DATUM
nope = ~np.isfinite(model)
drawn = np.where(nope, 0, model - ground); del model, ground  # metres the map stands above the surveyed ground
# 1. Ground levels, on open ground only.
def mask_of(rings, grow=0):
    im = Image.new('1', (W, H)); d = ImageDraw.Draw(im)
    d.polygon([(x * PER, y * PER) for x, y in rings[0]], fill=1)
    for r in rings[1:]: d.polygon([(x * PER, y * PER) for x, y in r], fill=0)
    return np.array(im)
everything = Image.new('1', (W, H)); d = ImageDraw.Draw(everything)
for b in plan['buildings']: d.polygon([(x * PER, y * PER) for x, y in b['rings'][0]], fill=1)
built = np.array(everything)
clear = seen & ~nd.binary_dilation(built, iterations=6) & (np.abs(rise) < .4) & ~nope
ground_error = drawn[clear]

# 2. Every building: roof height, position and overlap, from the drawn model.
rows = []
up_model = drawn > 2.5
up_survey = (rise > 2.5) & ~leafy
LOW, TALL = np.clip(rise, 0, 25), np.clip(drawn, 0, 25)
def shift_of(window, reach=8):
    """Offset in metres that best lays the drawn building over the surveyed one."""
    (z0, z1), (x0, x1) = window
    pad = reach + 1
    if z0 < pad or x0 < pad or z1 > H - pad or x1 > W - pad: return None
    thin = 1 if (z1 - z0) * (x1 - x0) < 20000 else 2  # every other pixel is plenty on a large building
    a = LOW[z0:z1:thin, x0:x1:thin]
    use = ~leafy[z0:z1:thin, x0:x1:thin]
    if use.mean() < .4: return None
    a = a[use]
    def misfit(dx, dz):
        if (dx, dz) not in best: best[dx, dz] = float(np.minimum(np.abs(a - TALL[z0 - dz:z1 - dz:thin, x0 - dx:x1 - dx:thin][use]), 5).mean())
        return best[dx, dz]
    # Coarse steps first, then every pixel around the best of them.
    best = {}
    coarse = min(((misfit(dx, dz), dx, dz) for dz in range(-reach, reach + 1, 2) for dx in range(-reach, reach + 1, 2)))
    low, dx, dz = min((misfit(dx, dz), dx, dz) for dz in range(max(-reach, coarse[2] - 2), min(reach, coarse[2] + 2) + 1) for dx in range(max(-reach, coarse[1] - 2), min(reach, coarse[1] + 2) + 1))
    def fine(a, b, c): return 0 if a + c - 2 * b <= 1e-9 else .5 * (a - c) / (a + c - 2 * b)
    fx = fine(misfit(dx - 1, dz), low, misfit(dx + 1, dz)) if abs(dx) < reach else 0
    fz = fine(misfit(dx, dz - 1), low, misfit(dx, dz + 1)) if abs(dz) < reach else 0
    return (dx + fx) * CELL, (dz + fz) * CELL, misfit(0, 0), low
for b in plan['buildings']:
    ring = np.array(b['rings'][0]); lo = (ring.min(0) * PER).astype(int); hi = (ring.max(0) * PER).astype(int) + 1
    x0, z0 = np.maximum(lo - 10, 0); x1, z1 = min(W, hi[0] + 10), min(H, hi[1] + 10)
    im = Image.new('1', (int(x1 - x0), int(z1 - z0))); d = ImageDraw.Draw(im)
    for i, r in enumerate(b['rings']): d.polygon([(x * PER - x0, y * PER - z0) for x, y in r], fill=int(i == 0))
    full = np.array(im); area = full.sum() * CELL ** 2
    if area < 60: continue
    inner = nd.binary_erosion(full, iterations=2)
    if inner.sum() < 20: inner = full
    m, s, lf = drawn[z0:z1, x0:x1], rise[z0:z1, x0:x1], leafy[z0:z1, x0:x1]
    ok = inner & ~lf
    if ok.sum() < 15: continue
    near = nd.binary_dilation(full, iterations=5)
    near &= ~lf  # nothing can be said about what a tree hides
    um, us = up_model[z0:z1, x0:x1] & near, up_survey[z0:z1, x0:x1] & near
    row = dict(id=b['id'], name=b.get('name') or '', x=float(ring[:, 0].mean()), z=float(ring[:, 1].mean()), area=float(area),
        roof_map=float(np.median(m[ok])), roof_survey=float(np.median(s[ok])), high_map=float(np.percentile(m[ok], 95)), high_survey=float(np.percentile(s[ok], 95)),
        spread=float(np.median(np.abs(m - s)[ok])), hidden=float(lf[full].mean()), size_map=float(um.sum() * CELL ** 2), size_survey=float(us.sum() * CELL ** 2), overlap=float((um & us).sum() / max(1, (um | us).sum())))
    if row['roof_survey'] > 3 and area > 120:
        got = shift_of(((z0, z1), (x0, x1)))
        if got: row.update(dx=got[0], dz=got[1], misfit=got[2], best=got[3])
    rows.append(row)

# 3. Things that stand in one but not the other.
def listing(mask, least):
    lab, n = nd.label(nd.binary_opening(mask, iterations=2)); found = nd.find_objects(lab); out = []
    size = nd.sum(np.ones_like(lab, np.float32), lab, range(1, n + 1)) * CELL ** 2 if n else []
    for i in range(n):
        if size[i] >= least:
            sl = found[i]; hit = lab[sl] == i + 1
            out.append(dict(area=float(size[i]), x=float((sl[1].start + sl[1].stop) / 2 / PER), z=float((sl[0].start + sl[0].stop) / 2 / PER),
                map=float(np.median(drawn[sl][hit])), survey=float(np.median(rise[sl][hit]))))
    return sorted(out, key=lambda o: -o['area'])
wide = lambda m, n: nd.binary_dilation(m, iterations=n)
missing = listing(up_survey & (rise > 3) & (rough < .4) & ~wide(drawn > 1.5, 4), 60)
extra = listing((drawn > 3) & ~wide(rise > 1.5, 4), 60)

good = [r for r in rows if 'dx' in r]
off = np.array([math.hypot(r['dx'], r['dz']) for r in good]); weight = np.array([r['area'] for r in good])
q = lambda a, p: round(float(np.percentile(a, p)), 2)
tall = np.array([abs(r['roof_map'] - r['roof_survey']) for r in rows])
summary = dict(buildings_measured=len(rows), ground_median=q(np.abs(ground_error), 50), ground_p95=q(np.abs(ground_error), 95), ground_bias=round(float(np.median(ground_error)), 2),
    roof_median=q(tall, 50), roof_p90=q(tall, 90), overlap_median=q([r['overlap'] for r in rows], 50), overlap_p10=q([r['overlap'] for r in rows], 10),
    placed=len(good), shift_median=q(off, 50), shift_p90=q(off, 90), mean_dx=round(float(np.average([r['dx'] for r in good], weights=weight)), 2), mean_dz=round(float(np.average([r['dz'] for r in good], weights=weight)), 2),
    missing=len(missing), extra=len(extra))
(cache / 'report.json').write_text(json.dumps(dict(summary=summary, buildings=rows, missing=missing, extra=extra), indent=1))
print(json.dumps(summary, indent=1))
