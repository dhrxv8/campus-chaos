"""Measure every mapped building against the USGS 3DEP lidar raster.
Writes client/geo/massing.js: render-only roof tiers in game units, keyed by
building index in client/geo/tempe.js. Never changes footprints or collision.
Usage: python3 tools/fetch_lidar.py CACHE && python3 tools/build_massing.py CACHE
"""
import json, math, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from shapely import contains_xy
from shapely.geometry import Polygon, box
from shapely.ops import unary_union

cache = Path(sys.argv[1])
geo = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    "import {geo as g} from './client/geo/tempe.js';"
    "const {W,H,dx,dy,north,west,terrain,buildings}=g;console.log(JSON.stringify({W,H,dx,dy,north,west,terrain,buildings}))"],
    ))
UNIT, DATUM = 1.6, 355
SHIFT = (1.0, 0.0)  # metres east, south: best footprint/roof overlap, see README
raw = np.load(cache / 'lidar.npz')
k = float(raw['k']); R = 6378137
merc = lambda lat: np.log(np.tan(np.pi / 4 + np.radians(lat) / 2)) * R
X0, Y1 = math.radians(-111.9478) * R, merc(33.4356)
ny, nx = raw['top'].shape
g = raw['ground']
hole = ~np.isfinite(g)
g = g[tuple(nd.distance_transform_edt(hole, return_distances=False, return_indices=True))]
ground = nd.gaussian_filter(g, 1.5)
foliage = raw['multi'] / np.maximum(raw['count'], 1) > .45
roof = np.where(np.isfinite(raw['solid']) & ~foliage, raw['solid'], np.nan)
terrain = np.array(geo['terrain'], float).reshape(598, 568) / 10 + DATUM

def cells(x, y):
    """Game units to lidar column and row."""
    lon, lat = geo['west'] + x / geo['dx'], geo['north'] - y / geo['dy']
    return (np.radians(lon) * R - X0) * k + SHIFT[0], (Y1 - merc(lat)) * k + SHIFT[1]
def look(grid, x, y):
    c, r = cells(x, y)
    return grid[np.clip(r.astype(int), 0, ny - 1), np.clip(c.astype(int), 0, nx - 1)]
def floor(x, y):
    return nd.map_coordinates(terrain, [np.asarray(y) / geo['H'] * 598 - .5, np.asarray(x) / geo['W'] * 568 - .5], order=1, mode='nearest')
def orientation(ring):
    e = np.diff(np.vstack([ring, ring[:1]]), axis=0)
    n = np.hypot(*e.T)
    return np.angle((n * np.exp(4j * np.arctan2(e[:, 1], e[:, 0]))).sum()) / 4
def polygons(s):
    return [p for p in getattr(s, 'geoms', [s]) if isinstance(p, Polygon) and not p.is_empty]
def rings(p):
    return [[[round(x, 2), round(y, 2)] for x, y in r.coords[:-1]] for r in [p.exterior, *p.interiors]]
def drop_small(mask, area):
    for want in (True, False):  # islands, then pinholes
        lab, n = nd.label(mask == want)
        if n:
            size = nd.sum(np.ones_like(lab), lab, range(1, n + 1))
            for i in np.flatnonzero(size < area): mask[lab == i + 1] = not want
    return mask

# Buildings finished after the 2020-21 survey. Published storey counts, metres estimated from them.
NEWER = {18094599: (54, 'Omni Tempe, 16 storeys'), 1123501778: (24, 'Vero, 7 storeys'), 1363020677: (24, 'Mira, 7 storeys'),
         1321482333: (75, 'Shorehaven tower, 75 m listed for tower 3'), 1321482334: (75, 'Shorehaven tower'),
         1125289643: (14, 'Mullett Arena, 3 arena storeys'), 30420661: (4.3, 'open-air pools, low scan reading')}
out, log = [], []
for index, (ident, contour, height, name, material, tagged) in enumerate(geo['buildings']):
    poly = Polygon(contour[0], contour[1:]).buffer(0)
    ring = np.array(contour[0]); area = poly.area * UNIT ** 2
    base = float(floor(ring[:, 0], ring[:, 1]).max()); low = float(floor(ring[:, 0], ring[:, 1]).min())
    a = orientation(ring); ca, sa = math.cos(a), math.sin(a)
    u, v = ring[:, 0] * ca + ring[:, 1] * sa, -ring[:, 0] * sa + ring[:, 1] * ca
    step = 1 / UNIT
    U, V = np.meshgrid(np.arange(u.min() + step / 2, u.max(), step), np.arange(v.min() + step / 2, v.max(), step))
    X, Y = U * ca - V * sa, U * sa + V * ca
    inside = contains_xy(poly, X, Y)
    inner = contains_xy(poly.buffer(-(1.2 if area > 200 else .5) / UNIT), X, Y)
    if inner.sum() < 4: inner = inside
    z = np.where(inner, look(roof, X, Y), np.nan)
    ok = np.isfinite(z)
    estimate = base + height * UNIT
    if ident in NEWER:
        out.append([round((base + NEWER[ident][0] - DATUM) / UNIT, 2), []])
        log.append((index, ident, name, area, height * UNIT, NEWER[ident][0], NEWER[ident][1])); continue
    if ok.sum() < 4:
        out.append(None); log.append((index, ident, name, area, height * UNIT, None, 'no points')); continue
    typical = float(np.nanpercentile(z, 75)) - low
    covered = float((z[ok] - low > 2.2).mean())
    if covered < .5 or (tagged and height * UNIT > typical * 1.7 + 4):
        out.append(None)
        log.append((index, ident, name, area, height * UNIT, round(typical, 1), 'newer than survey' if covered < .5 or tagged else ''))
        continue
    z[ok & (z - low < 2.2)] = np.nan; ok = np.isfinite(z)
    far = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True)
    f = nd.median_filter(z[tuple(far)], 5 if area > 900 else 3, mode='nearest')
    if area < 330:
        tiers = [(float(min(np.percentile(f[inside], 45), low + 4.6 if area < 150 and not tagged else 1e9)), [poly])]
        fit = tiers[0][0] * np.ones_like(f)
    else:
        # One-dimensional clustering of roof planes, merging anything under 1.6 m apart.
        vals = np.sort(f[inside]); levels = []
        for q in np.array_split(vals, max(2, min(60, len(vals) // 12))):
            m = float(np.median(q))
            if levels and m - levels[-1][0] < 1.6:
                h, w = levels[-1]; levels[-1] = ((h * w + m * len(q)) / (w + len(q)), w + len(q))
            else: levels.append((m, len(q)))
        need = max(14, inside.sum() * .012)
        hs = [h for h, w in levels if w >= need] or [float(np.median(vals))]
        hs = hs[:7] if len(hs) <= 7 else [hs[i] for i in np.linspace(0, len(hs) - 1, 7).round().astype(int)]
        label = np.abs(f[..., None] - np.array(hs)).argmin(-1)
        tiers = []; fit = np.full_like(f, hs[0])
        for i, h in enumerate(hs):
            if i == 0: tiers.append((h, [poly])); continue
            mask = np.pad(label >= i, 3, mode='edge')
            sq = np.ones((5, 5) if area > 2500 else (3, 3))
            mask = nd.binary_closing(nd.binary_opening(mask, sq), sq)
            mask = drop_small(mask, 12)
            # Rows become rectangles in the building's own axes, so edges stay square.
            boxes = []
            for r, row in enumerate(mask):
                d = np.flatnonzero(np.diff(np.concatenate([[0], row.astype(int), [0]])))
                for s, e in zip(d[::2], d[1::2]):
                    boxes.append(box(u.min() + (s - 3) * step, v.min() + (r - 3) * step, u.min() + (e - 3) * step, v.min() + (r - 2) * step))
            if not boxes: continue
            shape = unary_union(boxes).simplify(.8 / UNIT)
            turn = lambda p: Polygon([(x * ca - y * sa, x * sa + y * ca) for x, y in p.exterior.coords], [[(x * ca - y * sa, x * sa + y * ca) for x, y in q.coords] for q in p.interiors])
            shape = unary_union([turn(p).buffer(0) for p in polygons(shape)]).intersection(poly)
            keep = [p for p in polygons(shape) if p.area * UNIT ** 2 > 10]
            if not keep: continue
            tiers.append((h, keep))
            fit[contains_xy(unary_union(keep), X, Y)] = h
    residual = float(np.median(np.abs(f - fit)[inside])); worst = float(np.percentile(np.abs(f - fit)[inside], 90))
    up = lambda h: round((max(h, low + 2.4) - DATUM) / UNIT, 2)
    out.append([up(tiers[0][0]), [[up(h), rings(p)] for h, ps in tiers[1:] for p in ps]])
    log.append((index, ident, name, area, height * UNIT, round(tiers[-1][0] - low, 1), 'ok', residual, worst, len(tiers), estimate - tiers[-1][0]))
# Roofs that are not flat planes: keep a measured height field instead of tiers.
relief = {}
for ident, step, turn in ((15635252, 1.25, .232), (28753079, 1.6, 0)):  # stadium grid follows its stands
    index, row = next((i, b) for i, b in enumerate(geo['buildings']) if b[0] == ident)
    ring = np.array(row[1][0]); ca, sa = math.cos(turn), math.sin(turn)
    u, v = ring[:, 0] * ca + ring[:, 1] * sa, -ring[:, 0] * sa + ring[:, 1] * ca
    us, vs = np.arange(u.min(), u.max() + step, step), np.arange(v.min(), v.max() + step, step)
    U, V = np.meshgrid(us, vs); X, Y = U * ca - V * sa, U * sa + V * ca
    smooth = nd.median_filter(np.where(np.isfinite(raw['solid']), raw['solid'], ground), 3)
    z = np.maximum(look(smooth, X, Y), floor(X, Y))
    relief[ident] = [round(float(u.min()), 2), round(float(v.min()), 2), step, len(us), np.rint((z - DATUM) / UNIT * 10).astype(int).ravel().tolist(), turn]
    out[index] = None
body = json.dumps(out, separators=(',', ':'))
Path('client/geo/massing.js').write_text(
    '// Measured roofs. USGS 3DEP lidar AZ_MaricopaPinal_1_2020 (public domain) over OSM footprints (ODbL).\n'
    '// Regenerate with tools/build_massing.py. [base roof, [[roof, rings]...]] in game units above 355 m.\n'
    'export const massing = ' + body + '\n'
    '// [u0, v0, step, columns, heights x10, grid rotation] for the stadium bowl and the arena roof.\n'
    'export const relief = ' + json.dumps(relief, separators=(',', ':')) + '\n')
(cache / 'massing-log.json').write_text(json.dumps(log))
good = [l for l in log if l[6] == 'ok']
print('measured', len(good), 'of', len(log), 'module KB', len(body) // 1024)
print('fit error m: median', np.median([l[7] for l in good]), 'p95 of building medians', np.percentile([l[7] for l in good], 95))
err = np.array([abs(l[10]) for l in good]); print('old height error m: median', np.median(err), 'p90', np.percentile(err, 90), 'max', err.max())
print('tiers', np.bincount([l[9] for l in good]))
print('\nNOT MEASURED, large or named')
for l in log:
    if l[6] != 'ok' and (l[2] or l[3] > 500): print(l)
print('\nWORST FIT')
for l in sorted(good, key=lambda l: -l[8] * math.sqrt(l[3]))[:30]: print(l[0:3], round(l[3]), 'top', l[5], 'med', round(l[7], 1), 'p90', round(l[8], 1), l[9])
