"""Rasterise the public-domain USGS 3DEP lidar survey over the game map.
Source: AZ_MaricopaPinal_1_2020 (USGS 3DEP, no use restrictions), read from the
public EPT copy at s3://usgs-lidar-public. Streams tiles and keeps only rasters.
Usage: python3 tools/fetch_lidar.py CACHE_DIR [max_depth]
"""
import io, json, math, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import laspy
import numpy as np

ROOT = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/AZ_MaricopaPinal_1_2020/'
south, west, north, east = 33.4087, -111.9478, 33.4356, -111.9173
R = 6378137
mx = lambda lon: math.radians(lon) * R
my = lambda lat: math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) * R
X0, X1, Y0, Y1 = mx(west), mx(east), my(south), my(north)
CELL = 1.0  # metres on the ground
k = math.cos(math.radians((north + south) / 2))
nx, ny = math.ceil((X1 - X0) * k / CELL), math.ceil((Y1 - Y0) * k / CELL)
cache = Path(sys.argv[1])
depth = int(sys.argv[2]) if len(sys.argv) > 2 else 11

def get(path):
    for attempt in range(4):
        try:
            return urllib.request.urlopen(ROOT + path, timeout=60).read()
        except Exception:
            if attempt == 3: raise

info = json.loads(get('ept.json'))
bx, by, bz, *_ = info['bounds']
size = info['bounds'][3] - bx
def hits(key):
    d, x, y, _ = map(int, key.split('-'))
    s = size / 2 ** d
    return d <= depth and bx + x * s < X1 and bx + (x + 1) * s > X0 and by + y * s < Y1 and by + (y + 1) * s > Y0
nodes, pages = {}, ['0-0-0-0']
while pages:
    with ThreadPoolExecutor(12) as pool:
        got = list(pool.map(lambda p: json.loads(get(f'ept-hierarchy/{p}.json')), pages))
    pages = []
    for page in got:
        for key, n in page.items():
            if not hits(key): continue
            if n == -1: pages.append(key)
            elif n > 0: nodes[key] = n
print(len(nodes), 'tiles', sum(nodes.values()), 'points', flush=True)

def tile(key):
    las = laspy.read(io.BytesIO(get(f'ept-data/{key}.laz')))
    x, y, z = np.asarray(las.x), np.asarray(las.y), np.asarray(las.z)
    keep = (x >= X0) & (x < X1) & (y > Y0) & (y <= Y1)
    i = ((x[keep] - X0) * k / CELL).astype(np.int32)
    j = ((Y1 - y[keep]) * k / CELL).astype(np.int32)
    cls = np.asarray(las.classification)[keep]
    last = np.asarray(las.return_number)[keep] == np.asarray(las.number_of_returns)[keep]
    many = np.asarray(las.number_of_returns)[keep] > 1
    return i, j, z[keep].astype(np.float32), cls.astype(np.uint8), last, many
ground = np.full(nx * ny, np.inf, np.float32)
top = np.full(nx * ny, -np.inf, np.float32)   # highest valid return
solid = np.full(nx * ny, -np.inf, np.float32) # highest single return: roofs, not foliage
multi = np.zeros(nx * ny, np.uint16); count = np.zeros(nx * ny, np.uint16)
classes = np.zeros(256, np.int64)
with ThreadPoolExecutor(12) as pool:
    for n, (i, j, z, cls, last, many) in enumerate(pool.map(tile, nodes)):
        classes += np.bincount(cls, minlength=256)
        good = ~np.isin(cls, (7, 18)); c = i + j * nx
        g = cls == 2
        np.minimum.at(ground, c[g], z[g])
        np.maximum.at(top, c[good], z[good])
        s = good & ~many
        np.maximum.at(solid, c[s], z[s])
        np.add.at(multi, c[good & many], 1); np.add.at(count, c[good], 1)
        if n % 200 == 0: print(n, flush=True)
print('classes', {i: int(v) for i, v in enumerate(classes) if v})
shape = (ny, nx)
np.savez_compressed(cache / 'lidar.npz', ground=ground.reshape(shape), top=top.reshape(shape),
    solid=solid.reshape(shape), multi=multi.reshape(shape), count=count.reshape(shape), k=k)
print('grid', nx, ny, 'filled', float((count > 0).mean()), 'per cell', float(count.mean()))
