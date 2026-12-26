"""Real crown widths, and the trees the first survey missed. Reads the same public-domain surveys as
build_landscape.py: aerial.npy (USDA NAIP, June 2025) and lidar.npz (USGS 3DEP). Writes client/geo/crowns.js.
Usage: python3 tools/build_crowns.py CACHE_DIR      (needs numpy, scipy, pillow, node)
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

cache, repo, S = Path(sys.argv[1]), Path(__file__).resolve().parent.parent, 2
g = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"""import {{ geo as g }} from '{(repo / 'client/geo/tempe.js').as_uri()}'
import '{(repo / 'client/geo/additions.js').as_uri()}'
import {{ canopy }} from '{(repo / 'client/geo/landscape.js').as_uri()}'
import {{ planted, open }} from '{(repo / 'client/geo/planting.js').as_uri()}'
process.stdout.write(JSON.stringify({{ b: g.buildings.map((b) => b[1]), land: g.land, lines: g.lines, mapped: g.trees, trees: canopy, planted, open }}))"""], capture_output=True, text=True, check=True).stdout)
# Measured against the mapped outlines, both surveys fit best one pixel (0.8 m) further west.
shift = lambda v: nd.shift(v, (0, -1), order=1, mode='nearest')
a = np.dstack([shift(v) for v in np.moveaxis(np.load(cache / 'aerial.npy').astype(np.float32), 2, 0)])
ny, nx = a.shape[:2]
z = np.load(cache / 'lidar.npz')
chm = z['top'] - z['ground']; chm[~np.isfinite(chm)] = 0; chm = np.clip(chm, 0, 60)
H = nd.zoom(chm, (ny / chm.shape[0], nx / chm.shape[1]), order=1, grid_mode=True, mode='nearest')[:ny, :nx]
H = shift(H)

def mask(polys=(), lines=()):
    im = Image.new('L', (nx, ny)); d = ImageDraw.Draw(im)
    for rings in polys:
        d.polygon([(x * S, y * S) for x, y in rings[0]], fill=1)
        for r in rings[1:]:
            if len(r) > 2: d.polygon([(x * S, y * S) for x, y in r], fill=0)
    for w, pts in lines: d.line([(x * S, y * S) for x, y in pts], fill=1, width=max(1, round(w * S)), joint='curve')
    return np.asarray(im) > 0
building = mask(g['b'])
R, N = (nd.gaussian_filter(a[..., i], .8) for i in (0, 3))
leaf = ((N - R) / (N + R + 1) > .1) & (H > 2) & ~building
leaf = nd.binary_closing(leaf, iterations=1) & ~building
street = mask([l[1] for l in g['land'] if l[0] in ('water', 'pitch')], [(l[1] * .95, l[3]) for l in g['lines'] if l[0] == 'road'] + [(l[1] * .8, l[3]) for l in g['lines'] if l[0] in ('walk', 'steps')])
rooted = ~(nd.binary_dilation(building, iterations=1) | street)
for x0, y0, x1, y1 in g['open']: rooted[int(y0 * S):int(y1 * S), int(x0 * S):int(x1 * S)] = False
yy, xx = np.mgrid[-14:15, -14:15]; dist = np.hypot(xx, yy) / S

def share(x, y, r):
    i, j = round(x * S), round(y * S)
    if not (14 <= i < nx - 14 and 14 <= j < ny - 14): return 0
    return leaf[j - 14:j + 15, i - 14:i + 15][dist <= r].mean()
points = [t[:2] for t in g['trees']] + [t[:2] for t in g['planted']]
from scipy.spatial import cKDTree
near = cKDTree(points).query(points, 2)[0][:, 1]
wide, cover = {}, []
for n, (x, y, h, r, kind) in enumerate(g['trees']):
    best = r
    for q in np.arange(1.2, 5.4, .2):
        if q > max(r, near[n] * .8) or share(x, y, q) < .8: break
        best = max(best, q)
    # A palm crown is never wider than about 2.2 units, so a wide one is a shade tree.
    if kind == 1 and best < 2.4: best = r
    if best > r + .15: wide[n] = round(best * 10)
    cover.append((x, y, best))
cover += [(t[0], t[1], t[3]) for t in g['planted']] + [(t[0], t[1], 2.2) for t in g['mapped'] if t[2]]
im = Image.new('L', (nx, ny)); d = ImageDraw.Draw(im)
for x, y, r in cover: d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=1)
left = leaf & ~(np.asarray(im) > 0)
deep = nd.distance_transform_edt(left) / S
more = []
for j, i in sorted(zip(*np.nonzero((deep >= 1.3) & rooted)), key=lambda p: -deep[p]):
    x, y, r = i / S, j / S, float(deep[j, i])
    if any((x - u) ** 2 + (y - v) ** 2 < (.8 * (r + q)) ** 2 for u, v, _, q in more[-4000:]): continue
    r = min(r * 1.2, 4.5); h = float(np.percentile(H[max(0, j - 2):j + 3, max(0, i - 2):i + 3], 80)) / 1.6
    if h < 1.4: continue
    more.append((x, y, min(h, 3.2 + 2.2 * r), r))
print(len(wide), 'crowns widened,', len(more), 'trees added; canopy', leaf.mean().round(4))
# No trunk on a path or inside a wall: step aside by up to 3 units, or leave the tree out.
node = f"""import {{ onPath }} from '{(repo / 'client/geo/cartography.js').as_uri()}'
import {{ blocked }} from '{(repo / 'client/geo/navigation.js').as_uri()}'
const list = JSON.parse(await new Response(process.stdin).text()), bad = (x, z) => blocked({{ x, y: z }}) || onPath(x, z, .3), out = []
for (const [x, z, h, r] of list) {{
  let at = bad(x, z) ? null : [x, z]
  for (let d = .5; !at && d <= 3; d += .5) for (let k = 0; !at && k < 16; k++) {{ const q = [x + d * Math.cos(k * Math.PI / 8), z + d * Math.sin(k * Math.PI / 8)]; if (!bad(...q)) at = q }}
  if (at) out.push([...at, h, r])
}}
process.stdout.write(JSON.stringify(out))"""
more = json.loads(subprocess.run(['node', '--input-type=module', '-e', node], input=json.dumps([[float(v) for v in t] for t in more]), capture_output=True, text=True, check=True).stdout)
print(len(more), 'trees kept clear of paths')
(repo / 'client/geo/crowns.js').write_text('// Written by tools/build_crowns.py from public-domain USDA NAIP 2025 and USGS lidar surveys.\n'
    '// wide: crown radius in tenths for a surveyed tree, by its index. more: x, z, height, radius in tenths.\n'
    f"export const wide = {json.dumps(wide, separators=(',', ':'))}\nexport const more = {json.dumps([[round(v * 10) for v in t] for t in more], separators=(',', ':'))}\n")
