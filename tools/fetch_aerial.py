"""Read public-domain USDA NAIP aerial photography (red, green, blue, infrared) for the map.
June 2025, 0.6 m, from the open copy on Microsoft Planetary Computer. The game never ships
the photo: tools/build_landscape.py reduces it to a small ground-cover map.
Usage: python3 tools/fetch_aerial.py CACHE_DIR      (needs rasterio)
"""
import json, sys, urllib.request
from pathlib import Path
import numpy as np
import rasterio
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT
from rasterio.enums import Resampling

BASE = 'https://naipeuwest.blob.core.windows.net/naip/v002/az/2025/az_060cm_2025/33111/m_3311133_%s_12_060_20250607.tif'
# Same extent as client/geo/tempe.js.
W, H, dx, dy, north, west = 1772.9199358869967, 1864.707877445371, 58128.522488091534, 69319.99544407176, 33.4356, -111.9478
SCALE = 2  # pixels per game unit, 0.8 m
nx, ny = round(W * SCALE), round(H * SCALE)
token = json.load(urllib.request.urlopen('https://planetarycomputer.microsoft.com/api/sas/v1/token/naip', timeout=30))['token']
grid = dict(crs='EPSG:4326', transform=from_origin(west, north, 1 / dx / SCALE, 1 / dy / SCALE), width=nx, height=ny, resampling=Resampling.bilinear)
out = np.zeros((4, ny, nx), np.uint8)
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY=4, GDAL_HTTP_MULTIPLEX='YES', GDAL_NUM_THREADS='ALL_CPUS'):
    for quad in ('SW', 'SE'):
        with rasterio.open('/vsicurl/' + BASE % quad + '?' + token) as src, WarpedVRT(src, **grid) as view:
            a = view.read(indexes=(1, 2, 3, 4))
            have = a.any(0)
            out[:, have] = a[:, have]
            print(quad, have.mean(), flush=True)
out = out.transpose(1, 2, 0)
np.save(Path(sys.argv[1]) / 'aerial.npy', out)
print(out.shape, 'covered', out.any(2).mean(), out.reshape(-1, 4).mean(0))
