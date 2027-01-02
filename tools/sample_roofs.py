"""Read the roof colour of every plain block from public-domain aerial photography and write
client/geo/roof-colours.js. Photo: USGS NAIP Plus (imagery.nationalmap.gov). The game never ships it.
Usage: python3 tools/sample_roofs.py CACHE_DIR      (needs numpy and pillow; run from the repository)
"""
import io, json, subprocess, sys, time, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

Image.MAX_IMAGE_PIXELS = None
SERVICE = 'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage'
S = 2.5  # pixels per game unit, about 0.64 m
DIM = 0.92  # the game's sun is stronger on a flat roof than the photo's
cache = Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True)

# What to sample: every building drawn as a plain block, and its upper roofs.
DUMP = """
const { owned } = await import('./client/three/places/index.js')
const { geo } = await import('./client/geo/tempe.js')
await import('./client/geo/additions.js')
const { massing } = await import('./client/geo/massing.js')
const models = new Set([30406665, 28822655, 30407398, 15635252, 28753079, 182798022])
console.log(JSON.stringify({ size: [geo.W, geo.H, geo.dx, geo.dy, geo.north, geo.west],
  blocks: geo.buildings.map((b, i) => ({ id: b[0], rings: b[1], upper: (massing[i]?.[1] || []).map((t) => t[1]) })).filter((b) => !owned.has(b.id) && !models.has(b.id)) }))
"""
data = json.loads(subprocess.run(['node', '--input-type=module', '-e', DUMP], check=True, capture_output=True, text=True).stdout)
W, H, dx, dy, north, west = data['size']
NX, NY = int(W * S) + 1, int(H * S) + 1

def photo(name, bands):
    path = cache / name
    if not path.exists():
        full = Image.new('RGB', (NX, NY))
        for i in range(3):
            for j in range(3):
                x0, x1, y0, y1 = NX * i // 3, NX * (i + 1) // 3, NY * j // 3, NY * (j + 1) // 3
                box = f'{west + x0 / S / dx},{north - y1 / S / dy},{west + x1 / S / dx},{north - y0 / S / dy}'
                url = f'{SERVICE}?bbox={box}&bboxSR=4326&imageSR=4326&size={x1 - x0},{y1 - y0}&format=jpg{bands}&adjustAspectRatio=false&f=image'
                for attempt in range(4):
                    try:
                        got = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'map-check/1.0'}), timeout=150).read()
                        full.paste(Image.open(io.BytesIO(got)).convert('RGB'), (x0, y0)); break
                    except Exception:
                        if attempt == 3: raise
                        time.sleep(5)
        full.save(path)
    return np.asarray(Image.open(path).convert('RGB'))

colour = photo('colour.png', '')
infra = photo('infrared.png', '&bandIds=3,0,1').astype(float)  # near infrared, red, green

def sample(shape, without=()):
    pts = [p for ring in shape for p in ring]
    x0, x1 = int(min(p[0] for p in pts) * S), int(max(p[0] for p in pts) * S) + 1
    y0, y1 = int(min(p[1] for p in pts) * S), int(max(p[1] for p in pts) * S) + 1
    if x0 < 0 or y0 < 0 or x1 >= NX or y1 >= NY: return None
    mask = Image.new('L', (x1 - x0, y1 - y0), 0); draw = ImageDraw.Draw(mask)
    for n, ring in enumerate(shape):
        draw.polygon([(x * S - x0, y * S - y0) for x, y in ring], fill=0 if n else 255)
    for other in without:
        draw.polygon([(x * S - x0, y * S - y0) for x, y in other[0]], fill=0)
    inside = np.asarray(mask) > 0
    for _ in range(2):  # pull in from the edge by about 1 m
        inside = inside & np.roll(inside, 1, 0) & np.roll(inside, -1, 0) & np.roll(inside, 1, 1) & np.roll(inside, -1, 1)
    px = colour[y0:y1, x0:x1][inside].astype(float)
    if len(px) < 20: return None
    n = infra[y0:y1, x0:x1][inside]
    leaves = (n[:, 0] - n[:, 1]) / (n[:, 0] + n[:, 1] + 1) > 0.12
    if leaves.mean() > 0.45: return None  # mostly under trees
    px = px[~leaves]
    light = px @ [0.299, 0.587, 0.114]
    px = px[(light > np.percentile(light, 30)) & (light <= np.percentile(light, 95))]
    if len(px) < 10 or np.median(px @ [0.299, 0.587, 0.114]) < 70: return None  # in shadow
    return [int(v) for v in np.median(px, 0)]

main, upper = {}, {}
for b in data['blocks']:
    got = sample(b['rings'], b['upper']) or sample(b['rings'])
    if got: main[b['id']] = got
    for i, shape in enumerate(b['upper']):
        own = sample(shape)
        if own: upper.setdefault(b['id'], {})[i] = own

hexed = lambda rgb: '0x%02x%02x%02x' % tuple(int(v * DIM) for v in rgb)
block = lambda rows, per: ''.join('  ' + ' '.join(rows[i:i + per]) + '\n' for i in range(0, len(rows), per))
lines = [f'{k}:{hexed(v)},' for k, v in sorted(main.items())]
tops = []
for k, tiers in sorted(upper.items()):  # only an upper roof that clearly differs from the one below
    base = main.get(k)
    own = [f'{i}:{hexed(v)}' for i, v in sorted(tiers.items()) if base is None or sum(abs(a - b) for a, b in zip(v, base)) > 60]
    if own: tops.append(f'{k}:{{{",".join(own)}}},')
Path('client/geo/roof-colours.js').write_text(f"""// Roof colour of each plain block, the median inside its outline on USGS NAIP Plus aerial photography of 2023
// (public domain, imagery.nationalmap.gov), at {DIM} of the photographed value. A building under trees, in shadow
// or past the edge of the picture has no row and keeps its hand-picked colour.
// Written by tools/sample_roofs.py; do not edit rows by hand.
export const roofColours = {{
{block(lines, 6)}}}
// Upper roofs (by tier in massing.js) that differ clearly from the roof below.
export const upperRoofColours = {{
{block(tops, 5)}}}
""")
print(len(lines), 'roofs,', len(tops), 'with their own upper roofs')
