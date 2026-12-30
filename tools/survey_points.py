"""Grid every laser point over the campus: the highest surface and how strongly the ground reflects.

Source: USGS 3DEP lidar AZ_MaricopaPinal_1_2020 (public domain), read tile by tile over the network.
Usage: python3 tools/survey_points.py CACHE_DIR      (needs numpy, scipy, laspy with lazrs, Pillow; about 10 minutes)
CACHE_DIR must hold lidar.npz and plan.json from tools/compare_survey.py. Writes, on a grid of 4 pixels per map unit
(0.4 m) over x 440-1360 and z 640-1700:
  top.npy     highest point in metres above the map's zero level, -99 where there is none (tools/check-roofs.js reads it)
  ground.npy  reflectance of the ground, which tells brick, concrete, soil and grass apart; ground.png shows it
"""
import io, json, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import laspy
import numpy as np
from PIL import Image
from scipy import ndimage as nd

CACHE = Path(sys.argv[1])
ROOT = 'https://s3-us-west-2.amazonaws.com/usgs-lidar-public/AZ_MaricopaPinal_1_2020/'
R = 6378137
DX, DZ = 58128.522488, 69319.995444  # map units per degree
OX, OZ = 1.34 / 1.6, 0.36 / 1.6      # the survey's offset against the map
P, X0, Z0, X1, Z1 = 4, 440, 640, 1360, 1700
W, H = (X1 - X0) * P, (Z1 - Z0) * P


def east(lon):
    return np.radians(lon) * R


def north(lat):
    return np.log(np.tan(np.pi / 4 + np.radians(lat) / 2)) * R


def get(path):
    for n in range(4):
        try:
            return urllib.request.urlopen(ROOT + path, timeout=60).read()
        except Exception as e:
            time.sleep(1 + n * 2)
            err = e
    raise err


left, right = east(-111.9478 + (X0 + OX) / DX), east(-111.9478 + (X1 + OX) / DX)
upper, lower = north(33.4356 - (Z0 + OZ) / DZ), north(33.4356 - (Z1 + OZ) / DZ)
base = np.load(CACHE / 'lidar.npz')
k, ground = float(base['k']), base['ground'].astype(np.float32)
ground = ground[tuple(nd.distance_transform_edt(~np.isfinite(ground), return_distances=False, return_indices=True))]
west = json.loads((CACHE / 'plan.json').read_text())['west']
info = json.loads(get('ept.json'))
bx, by, size = info['bounds'][0], info['bounds'][1], info['bounds'][3] - info['bounds'][0]


def hit(node):
    d, i, j, _ = map(int, node.split('-'))
    s = size / 2 ** d
    return bx + i * s < right and bx + (i + 1) * s > left and by + j * s < upper and by + (j + 1) * s > lower


nodes, pages = [], ['0-0-0-0']
while pages:
    with ThreadPoolExecutor(6) as pool:
        got = list(pool.map(lambda q: json.loads(get(f'ept-hierarchy/{q}.json')), pages))
    pages = []
    for page in got:
        for node, n in page.items():
            if hit(node):
                (pages if n < 0 else nodes).append(node) if n else None


def tile(node):
    las = laspy.read(io.BytesIO(get(f'ept-data/{node}.laz')))
    x, y, z, c, v = (np.asarray(a) for a in (las.x, las.y, las.z, las.classification, las.intensity))
    m = (x >= left) & (x < right) & (y >= lower) & (y < upper) & ~np.isin(c, (7, 18))  # 7 and 18 are noise
    x, y, z, v = x[m], y[m], z[m], v[m]
    if not len(x):
        return None
    g = ground[np.clip(((north(33.4356) - y) * k).astype(int), 0, ground.shape[0] - 1), np.clip(((x - east(west)) * k).astype(int), 0, ground.shape[1] - 1)]
    u = (np.degrees(x / R) + 111.9478) * DX - OX
    w = (33.4356 - np.degrees(2 * np.arctan(np.exp(y / R)) - np.pi / 2)) * DZ - OZ
    i, j = ((u - X0) * P).astype(int), ((w - Z0) * P).astype(int)
    ok = (i >= 0) & (i < W) & (j >= 0) & (j < H)
    return (j * W + i)[ok], (z - 355)[ok].astype(np.float32), (np.abs(z - g) < 0.4)[ok], v[ok].astype(np.float32) / 1000


refl, count, top = np.zeros(W * H, np.float32), np.zeros(W * H, np.uint16), np.full(W * H, -99, np.float32)
for s in range(0, len(nodes), 24):
    with ThreadPoolExecutor(6) as pool:
        for r in pool.map(tile, nodes[s:s + 24]):
            if r is None:
                continue
            cell, z, low, v = r
            np.maximum.at(top, cell, z)
            np.add.at(refl, cell[low], v[low])
            np.add.at(count, cell[low], 1)
    if s % 480 == 0:
        print(s, 'of', len(nodes), 'tiles', flush=True)
refl, count, top = refl.reshape(H, W), count.reshape(H, W).astype(np.float32), top.reshape(H, W)
smooth = nd.gaussian_filter(refl, 0.6) / np.maximum(nd.gaussian_filter(count, 0.6), 1e-3)
smooth[nd.gaussian_filter(count, 0.6) < 0.03] = 0
np.save(CACHE / 'top.npy', top)
np.save(CACHE / 'ground.npy', smooth)
Image.fromarray(np.clip(smooth * 4.6, 0, 255).astype('uint8')).save(CACHE / 'ground.png')
print('saved', CACHE / 'top.npy')
