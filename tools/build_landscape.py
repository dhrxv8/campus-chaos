"""Ground cover and trees for the map, from public-domain surveys.
aerial.npy (USDA NAIP, June 2025, tools/fetch_aerial.py) gives lawns, planting, brick, concrete,
asphalt and pools. lidar.npz (USGS 3DEP 2020-21, tools/fetch_lidar.py) gives tree positions,
heights and crown widths. A tree is kept only if the 2025 photo is still green there.
Usage: python3 tools/build_landscape.py CACHE_DIR    (needs numpy, scipy, pillow, shapely, rasterio, node)
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from rasterio import features
from scipy import ndimage as nd
from shapely.geometry import Polygon, shape

cache, repo = Path(sys.argv[1]), Path(__file__).resolve().parent.parent
geo = json.loads(subprocess.run(['node', '--input-type=module', '-e',
    f"import {{geo as g}} from '{(repo / 'client/geo/tempe.js').as_uri()}';process.stdout.write(JSON.stringify({{b:g.buildings.map(b=>b[1]),land:g.land,lines:g.lines,trees:g.trees,sites:g.sites,spawn:g.spawn,fountain:g.fountain}}))"],
    capture_output=True, text=True, check=True).stdout)
a = np.roll(np.load(cache / 'aerial.npy').astype(np.float32), -1, 1)  # 1 px (0.8 m) measured offset
ny, nx = a.shape[:2]
S = 2

def mask(polys=(), lines=()):
    im = Image.new('L', (nx, ny)); d = ImageDraw.Draw(im)
    for rings in polys:
        d.polygon([(x * S, y * S) for x, y in rings[0]], fill=1)
        for r in rings[1:]:
            if len(r) > 2: d.polygon([(x * S, y * S) for x, y in r], fill=0)
    for w, pts in lines:
        d.line([(x * S, y * S) for x, y in pts], fill=1, width=max(1, round(w * S)), joint='curve')
    return np.asarray(im) > 0
building = mask(geo['b'])
roads = mask([l[1] for l in geo['land'] if l[0] == 'lot'], [(l[1] + 1, l[3]) for l in geo['lines'] if l[0] == 'road'])
walks = mask([], [(l[1] + .4, l[3]) for l in geo['lines'] if l[0] in ('walk', 'steps')])
lake = mask([l[1] for l in geo['land'] if l[0] == 'water'])
z = np.load(cache / 'lidar.npz')
chm = z['top'] - z['ground']; chm[~np.isfinite(chm)] = 0; chm = np.clip(chm, 0, 60)
H = nd.zoom(chm, (ny / chm.shape[0], nx / chm.shape[1]), order=1, grid_mode=True, mode='nearest')[:ny, :nx]

# --- ground cover -------------------------------------------------------------------------
R, G, B, N = (nd.gaussian_filter(a[..., i], .8) for i in range(4))
L, warm, green = (R + G + B) / 3, R - B, (N - R) / (N + R + 1)
LAWN, BED, GRAVEL, BRICK, CONCRETE, ASPHALT, POOL = range(1, 8)
c = np.full((ny, nx), GRAVEL, np.uint8)
hard = green <= .14
c[~hard] = BED; c[green > .24] = LAWN
c[hard & (warm < 4) & (L < 135)] = ASPHALT
c[hard & ((L > 158) | ((warm < 9) & (L >= 135)))] = CONCRETE
c[hard & (warm > 16) & (R / G > 1.07) & (L < 150)] = BRICK
c[(B - R > 45) & (green < -.2) & (B > 120)] = POOL
known = ~nd.binary_dilation(building, iterations=2) & (H < 1.6) & (L > 58)
known |= (c == POOL) & ~building
# Grey ground away from streets and large lots is shaded paving, not asphalt.
lab, n = nd.label(nd.binary_opening((c == ASPHALT) & known, iterations=3))
big = np.isin(lab, 1 + np.flatnonzero(nd.sum(lab > 0, lab, range(1, n + 1)) > 1800))
street = nd.binary_dilation(roads, iterations=4) | nd.binary_dilation(big, iterations=4)
c[(c == ASPHALT) & ~street] = CONCRETE
known &= ~((c == ASPHALT) & ~roads & ~big)
idx = nd.distance_transform_edt(~known, return_distances=False, return_indices=True)
c = c[tuple(idx)]
c = np.stack([nd.gaussian_filter((c == k).astype(np.float32), 1.7 if k != POOL else .8) * (1.5 if k == POOL else 1) for k in range(1, 8)]).argmax(0).astype(np.uint8) + 1
c[lake] = GRAVEL
c = features.sieve(c, 56)
out, cover = [], {}
for k in (CONCRETE, ASPHALT, BRICK, BED, LAWN, POOL):
    rows = []
    for geom, _ in features.shapes(c, mask=(c == k) & ~nd.binary_erosion(building, iterations=3), connectivity=4):
        p = shape(geom)
        if p.area < (30 if k == POOL else 110): continue
        p = p.simplify(1.3)
        if p.is_empty or p.geom_type != 'Polygon': continue
        rings = [p.exterior] + [r for r in p.interiors if Polygon(r).area > 90]
        rows.append([[(round(x / S * 4), round(y / S * 4)) for x, y in r.coords[:-1]] for r in rings])
    out.append([k, rows]); cover[k] = float((c == k).mean())

# --- trees --------------------------------------------------------------------------------
smooth = nd.gaussian_filter(H, 1.0)
canopy = (H > 2.2) & ~nd.binary_dilation(building, iterations=1) & (nd.gaussian_filter(green, 1.5) > .1)
peaks = np.zeros_like(canopy)
for lo, hi, r in ((2.2, 6, 3), (6, 11, 4), (11, 60, 5)):  # wider spacing for taller trees
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    top = smooth == nd.maximum_filter(smooth, footprint=x * x + y * y <= r * r)
    peaks |= top & canopy & (smooth > lo * .8) & (H >= lo) & (H < hi + 2)
marks, n = nd.label(peaks, np.ones((3, 3)))
from scipy.ndimage import watershed_ift
seg = watershed_ift((255 - np.clip(smooth / 30, 0, 1) * 255).astype(np.uint8), np.where(canopy, marks, -1).astype(np.int32))
seg[seg < 0] = 0
size = nd.sum(canopy, seg, range(1, n + 1)); high = nd.maximum(H, marks, range(1, n + 1)); at = nd.center_of_mass(peaks, marks, range(1, n + 1))
grid = {}
for x, y, _ in geo['trees']: grid.setdefault((int(x // 4), int(y // 4)), []).append((x, y))
near = lambda x, y, r: next(((u, v) for i in (-1, 0, 1) for j in (-1, 0, 1) for u, v in grid.get((int(x // 4) + i, int(y // 4) + j), ()) if (x - u) ** 2 + (y - v) ** 2 < r * r), None)
stay = [(s[5], s[6], 2.6) for s in geo['sites']] + [(*geo['spawn'][:2], 7), (*geo['fountain'][:2], 8)]
free = ~(nd.binary_dilation(building, iterations=1) | mask([], [(l[1] * .92, l[3]) for l in geo['lines'] if l[0] == 'road']) | mask([], [(l[1] * .7, l[3]) for l in geo['lines'] if l[0] in ('walk', 'steps')]) | lake)
off = nd.distance_transform_edt(~free, return_distances=False, return_indices=True)
done, trees, seen = set(), [], dict(existing=0, moved=0, dropped=0)
for (py, px), s, h in zip(at, size, high):
    i, j = int(round(px)), int(round(py))
    if not free[j, i]:
        v, u = off[0, j, i], off[1, j, i]
        if (u - i) ** 2 + (v - j) ** 2 > 25: seen['dropped'] += 1; continue
        i, j = int(u), int(v); seen['moved'] += 1
    x, y, radius = i / S, j / S, float(np.sqrt(max(s, 4) / np.pi)) / S
    if 860 < x < 895 and 1020 < y < 1290: continue  # Palm Walk is furnished by hand
    if any((x - u) ** 2 + (y - v) ** 2 < r * r for u, v, r in stay): seen['dropped'] += 1; continue
    match = near(x, y, 2.6)
    if match:  # a mapped tree keeps its place and takes the measured height
        if match in done: continue
        seen['existing'] += 1; x, y = match
    h = float(h) / 1.6; radius = min(radius, 5.5, h * .75)
    kind = 1 if h > 4.4 and radius < 1.75 and h / radius > 3.1 else 2 if h < 2.3 else 0  # palm, large shrub, broadleaf
    if not match: grid.setdefault((int(x // 4), int(y // 4)), []).append((x, y))
    done.add((x, y))
    trees.append((x, y, h, radius, kind))
trees.sort(key=lambda t: (int(t[1] // 64), int(t[0] // 64)))

# Shade roofs over parking and walkways: OSM outline, lidar height, solar if dark blue from above.
shades = []
W_, no, we, dx, dy = nx / S, 33.4356, -111.9478, 58128.522488, 69319.995444
low = z['top'] - np.where(np.isfinite(z['ground']), z['ground'], np.nan)
floor = z['ground'].copy(); gone = ~np.isfinite(floor)
floor = floor[tuple(nd.distance_transform_edt(gone, return_distances=False, return_indices=True))]
roofs = nd.zoom(np.nan_to_num(z['top'] - floor, neginf=0), (ny / chm.shape[0], nx / chm.shape[1]), order=0, grid_mode=True, mode='nearest')[:ny, :nx]
for e in json.loads((cache / 'campus.json').read_text())['elements']:
    if e.get('tags', {}).get('building') not in ('roof', 'carport') or not e.get('geometry'): continue
    p = [((q['lon'] - we) * dx, (no - q['lat']) * dy) for q in e['geometry'] if q]
    if len(p) < 4 or min(min(q) for q in p) < 1 or max(q[0] for q in p) > nx / S - 1 or max(q[1] for q in p) > ny / S - 1: continue
    q = mask([[p]]); ys, xs = np.nonzero(q)
    if len(ys) < 12: continue
    tall = float(np.percentile(roofs[ys, xs], 60)); r, g_, b_ = a[ys, xs, :3].mean(0)
    if not 2 < tall < 16: tall = 2.8 if e['tags']['building'] == 'carport' else 4
    if p[0] == p[-1]: p = p[:-1]
    shades.append([round(tall / 1.6, 2), int(b_ - r > 12 and r < 135), [[round(u, 1), round(v, 1)] for u, v in p]])

# Numbers travel as zigzag deltas in base 45 with a continuation flag, one printable character per digit.
ALPHA = '!' + ''.join(chr(i) for i in range(35, 127) if chr(i) not in '\\`<')  # safe inside inline scripts
def pack(values):
    s = []
    for v in values:
        v = v * 2 if v >= 0 else -v * 2 - 1
        while v >= 45: s.append(ALPHA[45 + v % 45]); v //= 45
        s.append(ALPHA[v])
    return ''.join(s)
def deltas(points):
    px = py = 0
    for x, y in points: yield x - px; yield y - py; px, py = x, y
ground = []
for k, rows in out:
    v, last = [len(rows)], (0, 0)
    for rings in rows:
        v.append(len(rings))
        for r in rings:
            v += [len(r), *deltas([(r[0][0] - last[0], r[0][1] - last[1])]), *list(deltas(r))[2:]]; last = r[0]
    ground.append([k, pack(v)])
v, last = [len(trees)], (0, 0)
for x, y, h, r, k in trees:
    p = (round(x * 4), round(y * 4)); v += [p[0] - last[0], p[1] - last[1], round(h * 4) * 3 + k, round(r * 5)]; last = p
js = f"""// Generated by tools/build_landscape.py. Public-domain sources: USDA NAIP 2025, USGS 3DEP 2020-21.
// Shade roofs: outlines from OpenStreetMap contributors, ODbL.
const alpha = {json.dumps(ALPHA)}, code = new Uint8Array(128)
for (let i = 0; i < alpha.length; i++) code[alpha.charCodeAt(i)] = i
function* read(s) {{
  for (let i = 0; i < s.length; ) {{
    let v = 0, m = 1, d
    do {{ d = code[s.charCodeAt(i++)]; v += (d % 45) * m; m *= 45 }} while (d >= 45)
    yield v % 2 ? -(v + 1) / 2 : v / 2
  }}
}}
const packed = {json.dumps(ground, separators=(',', ':'))}
// [class, outlines]: 1 lawn, 2 planting, 4 brick, 5 concrete, 6 asphalt, 7 pool.
export const ground = packed.map(([kind, s]) => {{
  const it = read(s), next = () => it.next().value
  let x0 = 0, y0 = 0
  return [kind, Array.from({{ length: next() }}, () => Array.from({{ length: next() }}, () => {{
    const n = next()
    let x = (x0 += next()), y = (y0 += next())
    const ring = [[x / 4, y / 4]]
    for (let i = 1; i < n; i++) ring.push([(x += next()) / 4, (y += next()) / 4])
    return ring
  }}))]
}})
const wood = read({json.dumps(pack(v))}), take = () => wood.next().value
let u = 0, w = 0
// [x, y, height, crown radius, kind]: 0 broadleaf, 1 palm, 2 large shrub. Game units.
export const canopy = Array.from({{ length: take() }}, () => {{
  u += take(); w += take()
  const h = take()
  return [u / 4, w / 4, Math.floor(h / 3) / 4, take() / 5, h % 3]
}})
// [height, solar, outline]
export const shades = {json.dumps(shades, separators=(',', ':'))}
"""
(repo / 'client/geo/landscape.js').write_text(js)
print('shades', len(shades), 'solar', sum(q[1] for q in shades))
np.save(cache / 'cover.npy', c)
print('bytes', len(js), 'polygons', {k: len(r) for k, r in out}, 'cover', {k: round(v, 3) for k, v in cover.items()})
print('trees', len(trees), 'palms', sum(t[4] == 1 for t in trees), 'shrubs', sum(t[4] == 2 for t in trees), seen, 'median h m', np.median([t[2] for t in trees]) * 1.6, 'median crown m', np.median([t[3] for t in trees]) * 1.6)
