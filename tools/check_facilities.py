"""Audit the map against ASU UniversityFacilities GeoJSON, in WGS84.
Usage: python3 tools/check_facilities.py path/to/asu.json [--write]
"""
import json
import math
import subprocess
import sys
from pathlib import Path

from shapely.geometry import shape, Point

data = json.loads(subprocess.check_output([
    'node', '--input-type=module', '-e',
    "import {geo as g} from './client/geo/tempe.js';"
    "const {sites,west,north,dx,dy}=g;console.log(JSON.stringify({sites,west,north,dx,dy}))"
]))
def project(pt):
    return [(pt.x - data['west']) * data['dx'], (data['north'] - pt.y) * data['dy']]

def geographic(x, y):
    return Point(data['west'] + x / data['dx'], data['north'] - y / data['dy'])

pins, errors, adjusted = {}, [], []
for entry in json.loads(Path(sys.argv[1]).read_text())['features']:
    info = entry['properties']
    poly = shape(entry['geometry'])
    center = project(poly.centroid)
    candidates = [s for s in data['sites'] if s[2] in (info['BLDG_CODE'], str(info['BLDG_NUMBER']))
                  or s[1].casefold() == info['BLDG_NAME'].casefold()]
    if not candidates:
        raise ValueError(f"Facility missing from game: {info}")
    site = min(candidates, key=lambda s: math.dist(s[3:5], center))
    key = site[0]
    error = math.dist(site[3:5], center) * 1.6
    if error > 5 or key in pins:
        raise ValueError(f"Review ambiguous or moved facility {key}: {error:.2f} m")
    errors.append(error)
    # Courtyards and disconnected wings can put the centroid outside the facility.
    if not poly.contains(poly.centroid):
        adjusted.append(key)
        center = project(poly.representative_point())
    pins[key] = [round(c, 3) for c in center]
    if not poly.covers(geographic(*pins[key])):
        raise ValueError(f"Outside facility: {key}")
if len(pins) != 240:
    raise ValueError('Review changed facility count before updating the baseline.')
print(f'{len(pins)} matched, {len(adjusted)} courtyard/wing corrections, max input center offset {max(errors):.2f} m.')
dest = Path('client/geo/facilities.js')
output = ('// ASU UniversityFacilities point facts. Regenerate with tools/check_facilities.py.\n'
          'export const facilities = {\n' +
          ''.join(f'  {json.dumps(k)}: {json.dumps(v)},\n' for k, v in sorted(pins.items())) + '}\n')
if '--write' in sys.argv:
    dest.write_text(output)
elif dest.read_text() != output:
    raise ValueError('Pins changed. Inspect GIS source before regenerating.')

