"""Place street furniture, kerbs, lane markings and parked cars for the whole map.

python tools/build_streets.py DIR_WITH_campus.json     (needs node; writes client/geo/streets-data.js)

Reads the OpenStreetMap extract that import_tempe.py uses plus the finished geographic snapshot,
so that every object is tested against the roads, paths, walls and sites the game really has.
Mapped objects come first in every list and `mapped` says how many there are. The rest are
estimates that follow normal street design. All arithmetic is in game units (1.6 m).
"""
import sys, json, math, re, collections, subprocess, time
from pathlib import Path
import numpy as np
from shapely import STRtree, prepare
from shapely.affinity import rotate, translate
from shapely.geometry import Point, LineString, Polygon, MultiPolygon, box
from shapely.ops import unary_union, linemerge, nearest_points, substring

osm = json.loads((Path(sys.argv[1])/'campus.json').read_text())['elements']
root = Path(__file__).resolve().parent.parent
# Ask the game modules themselves, so that buildings, trees and lamps added after the import count too.
world = json.loads(subprocess.run(['node', '--input-type=module', '-e', '''
import {walkLamps} from './client/geo/navigation.js'
import {geo} from './client/geo/tempe.js'
import {canopy,shades} from './client/geo/landscape.js'
import {places} from './client/core/world.js'
// The same rule as lights in district.js, which cannot load before this script has written its data.
const lights=[...places.filter(a=>a.job||a.id==='GLVCC'||a.id==='GLVA').map(s=>[s.x+1.7,s.y+1.7]),...walkLamps]
const {buildings,solids,lines,land,trees,seats,rail,sites,fountain,spawn,W,H,dx,dy,north,west}=geo
process.stdout.write(JSON.stringify({geo:{buildings,solids,lines,land,trees,seats,rail,sites,fountain,spawn,W,H,dx,dy,north,west},canopy,shades,lights}))
'''],
    cwd=root, capture_output=True, check=True, text=True).stdout)
geo = world['geo']
W, H = geo['W'], geo['H']
extent = box(2, 2, W-2, H-2)
rng = np.random.default_rng(1885)
tags = lambda e: e.get('tags', {})
way_tags = {e['id']: tags(e) for e in osm if e['type'] == 'way'}
def xy(n): return ((n['lon']-geo['west'])*geo['dx'], (geo['north']-n['lat'])*geo['dy'])
def parts(s, kind):
    if s.is_empty: return
    if isinstance(s, kind): yield s
    elif hasattr(s, 'geoms'):
        for p in s.geoms: yield from parts(p, kind)
def polygon(rings): return Polygon(rings[0], rings[1:]).buffer(0)
def unit(a, b):
    d = math.hypot(b[0]-a[0], b[1]-a[1]) or 1
    return ((b[0]-a[0])/d, (b[1]-a[1])/d)
def right(d): return (-d[1], d[0])           # x east, z south: the driver's right-hand side
def yaw(d): return math.atan2(d[0], d[1])    # rotation.y that turns local +z towards d
def along(line, s):
    s = min(max(s, 0), line.length)
    p, q = line.interpolate(max(0, s-.3)), line.interpolate(min(line.length, s+.3))
    c = line.interpolate(s)
    return (c.x, c.y), unit((p.x, p.y), (q.x, q.y))
nodes = [(xy(e), tags(e)) for e in osm if e['type'] == 'node' and tags(e)]
nodes = [(p, t) for p, t in nodes if extent.contains(Point(p))]

# ---------------------------------------------------------------- what is already on the ground
print('what is already on the ground', round(time.process_time(), 1), flush=True)
class Road: pass
roads, paths, services, tracks = [], [], [], []
for kind, width, name, pts, bridge, ident in geo['lines']:
    r = Road(); r.w, r.name, r.line, r.bridge, r.t = width, name, LineString(pts), bridge, way_tags.get(ident, {})
    r.kind = kind; r.id = ident; r.major = r.t.get('highway', '').split('_')[0] in ('primary', 'secondary', 'tertiary')
    if kind == 'rail': tracks.append(r)
    elif kind in ('walk', 'steps'): paths.append(r)
    elif r.t.get('highway') in ('service', 'track'): services.append(r)
    else: roads.append(r)
flat = lambda r, pad=0: r.line.buffer(r.w/2+pad, cap_style='flat')
ground = [r for r in roads if not r.bridge]
# Closing removes the slivers between consecutive ways of different widths.
asphalt = unary_union([r.line.buffer(r.w/2, quad_segs=4) for r in ground]).simplify(.02).buffer(.35, quad_segs=3).buffer(-.35, quad_segs=3).simplify(.03)
allroads = unary_union([asphalt]+[r.line.buffer(r.w/2+.03, quad_segs=3) for r in roads+services])
solids = [polygon(r) for r in geo['solids']]
solid_tree = STRtree(solids)
def tiled(shape, size):
    """Split a large area so that distance queries stay local."""
    out = [shape]
    for axis, top in ((0, W), (1, H)):
        strips = []
        for g in out:
            for k in range(0, int(top)+1, size):
                b = box(k, 0, k+size, H+1) if axis == 0 else box(0, k, W+1, k+size)
                q = g.intersection(b)
                if not q.is_empty: strips.append(q)
        out = strips
    return out
road_tree = STRtree(tiled(allroads, 32))
path_tree = STRtree([p.line for p in paths])
walk_area = [polygon(r) for k, r, _ in geo['land'] if k == 'walk']
rail_lines = [t.line for t in tracks]
rail_tree = STRtree(rail_lines)
tree_tree = STRtree([Point(x, y) for x, y, _ in geo['trees']]+[Point(x, y) for x, y, *_ in world['canopy']])
site_pts = [Point(s[5], s[6]) for s in geo['sites']]
doors = [Point(p) for p, t in nodes if t.get('entrance')]
door_tree = STRtree(site_pts+doors)
fountain = Point(geo['fountain'][:2]).buffer(geo['fountain'][2]+2)
spawn = Point(geo['spawn']).buffer(4)
# Furnished by courtyards.js, navigation.js and old-main.js already.
reserved = unary_union([box(866, 1026, 889, 1286), box(738, 1180, 792, 1252), box(778, 1005, 826, 1036), fountain, spawn])
occupied = [Point(x, y).buffer(.95) for x, y in geo['seats']]
occupied += [Point(p).buffer(1.5) for p in world['lights']]
roofs = STRtree([polygon([r]) for *_, r in world['shades'] if len(r) > 2])
taken = collections.defaultdict(list)
def claim(shape):
    a, b, c, d = shape.bounds
    for i in range(int(a//16), int(c//16)+1):
        for j in range(int(b//16), int(d//16)+1): taken[i, j].append(shape)
for s in occupied: claim(s)
lakes = unary_union([polygon(r) for k, r, _ in geo['land'] if k == 'water'])
prepare(reserved); prepare(lakes)
platforms = []
def free(shape, path_gap=.5, road_gap=.12, whole_path=False, site_gap=2.4, gap=.25, on_platform=False, under_roof=False):
    """True if the footprint is clear of lanes, path centre lines, walls, trees, doors and other props."""
    c = shape.centroid
    if not (4 < c.x < W-4 and 4 < c.y < H-4) or reserved.intersects(shape) or lakes.intersects(shape): return False
    if len(road_tree.query(shape, 'dwithin', road_gap)): return False
    for i in path_tree.query(shape, 'dwithin', 4 if whole_path else path_gap):
        if not whole_path or paths[i].line.distance(shape) < paths[i].w/2+.05: return False
    if not under_roof and len(roofs.query(shape, 'intersects')): return False
    if len(rail_tree.query(shape, 'dwithin', 1.05)): return False
    if len(solid_tree.query(shape, 'dwithin', .05)): return False
    if len(tree_tree.query(shape, 'dwithin', .55)): return False
    if len(door_tree.query(shape, 'dwithin', site_gap)): return False
    if not on_platform and any(p.distance(shape) < .3 for p in platforms): return False
    a, b, e, f = shape.bounds; a -= gap; b -= gap; e += gap; f += gap
    for i in range(int(a//16), int(e//16)+1):
        for j in range(int(b//16), int(f//16)+1):
            if any(s.distance(shape) < gap for s in taken[i, j]): return False
    return True
def rect(x, z, a, w, d):
    """Footprint of a w (local x) by d (local z) object with rotation.y = a."""
    c, s = math.cos(a), math.sin(a)
    return Polygon([(x+u*c+v*s, z-u*s+v*c) for u, v in ((-w/2, -d/2), (w/2, -d/2), (w/2, d/2), (-w/2, d/2))])

props = collections.defaultdict(list); mapped = {}
size = dict(cobra=(.3, .3), lamp=(.3, .3), shelter=(2.7, 1.05), stop=(.2, .2), busstop=(.2, .2), rack=(1.7, 1.2),
            bin=(.4, .4), bollard=(.16, .16), planter=(1.1, 1.1), callbox=(.3, .3), hydrant=(.3, .3), meter=(.14, .14),
            bench=(1.3, .5), pedhead=(.2, .2), cabinet=(.6, .45), plate=(.14, .14))
def put(kind, x, z, a, **k):
    shape = rect(x, z, a, *size[kind])
    if not free(shape, **k): return False
    props[kind].append((x, z, a)); claim(shape); return True
def beside(kind, x, z, d, offsets, turn=0, **k):
    """Slide away from a road along d until the object fits, first clear of the pavement, then only of its middle."""
    for whole in (True, False):
        for o in offsets:
            if put(kind, x+d[0]*o, z+d[1]*o, yaw(d)+turn, whole_path=whole, **k): return True
    return False
road_index = {}
def nearest_road(p, rs=None):
    rs = rs or ground; q = Point(p)
    if len(rs) not in road_index: road_index[len(rs)] = STRtree([r.line for r in rs])
    tree = road_index[len(rs)]
    close = tree.query(q, 'dwithin', tree.geometries[tree.nearest(q)].distance(q)+7)
    r = min((rs[i] for i in close), key=lambda r: r.line.distance(q)-r.w/2)
    c = r.line.interpolate(r.line.project(q))
    return r, (c.x, c.y), r.line.distance(q)-r.w/2

# ---------------------------------------------------------------- lanes, stop bars and crossings
print('lanes, stop bars and crossings', round(time.process_time(), 1), flush=True)
def lanes(r):
    """Lane edges across the carriageway, as offsets to the right of the way's direction."""
    t = r.t; one = t.get('oneway') in ('yes', '-1') or t.get('junction') == 'roundabout'
    n = int(t['lanes']) if t.get('lanes', '').isdigit() else (1 if one else 2)
    lane = lambda *k: any(t.get('cycleway'+s) == 'lane' for s in k)
    rb = lane('', ':both', ':right'); lb = lane(':both', ':left') or (not one and lane(''))
    bike = .94 if (r.w-.94*(rb+lb))/n > 1.6 else .8
    lo, hi = -r.w/2+bike*lb, r.w/2-bike*rb
    mid = int(t.get('lanes:both_ways', 0))
    if one: f, b, mid = n, 0, 0
    else:
        b = int(t['lanes:backward']) if t.get('lanes:backward', '').isdigit() else None
        f = int(t['lanes:forward']) if t.get('lanes:forward', '').isdigit() else None
        if f is None: f = n-mid-b if b is not None else (n-mid)//2 or 1
        if b is None: b = max(1, n-mid-f)
        if not mid and f+b < n: mid = n-f-b
    n = f+b+mid; w = (hi-lo)/n
    return dict(one=one, f=f, b=b, mid=mid, lo=lo, hi=hi, w=w, rb=rb, lb=lb, n=n)
def shifted(line, o):
    pts = list(line.coords); out = []
    for i, p in enumerate(pts):
        d1 = unit(pts[i-1], p) if i else unit(p, pts[1]); d2 = unit(p, pts[i+1]) if i < len(pts)-1 else d1
        n = right((d1[0]+d2[0], d1[1]+d2[1])); l = math.hypot(*n) or 1
        k = min(1.5, 1/max(.4, (d1[0]*d2[0]+d1[1]*d2[1]+1)/2)**.5)
        out.append((p[0]+n[0]/l*o*k, p[1]+n[1]/l*o*k))
    return LineString(out)
prepare(asphalt)
signal_nodes = [p for p, t in nodes if t.get('highway') == 'traffic_signals' and t.get('traffic_signals') != 'ramp_meter']
signal_tree = STRtree([Point(p) for p in signal_nodes])
near_signal = lambda q, d: len(signal_tree.query(Point(q), 'dwithin', d)) > 0
crossings = []
for p in paths:
    t = p.t
    if p.bridge or 'crossing' not in (t.get('footway'), t.get('cycleway')): continue
    style = t.get('crossing:markings', '')
    if t.get('crossing') in ('unmarked', 'no', None) and not style or style == 'no': continue
    look = 'ladder' if 'ladder' in style or 'zebra' in style else 'brick' if style == 'surface' else 'lines'
    for seg in parts(p.line.intersection(asphalt), LineString):
        if seg.length < 2: continue
        a, b = seg.coords[0], seg.coords[-1]
        crossings.append((a, b, look, t.get('crossing') == 'traffic_signals', p))
walk_boxes = [LineString([a, b]).buffer(1.05, cap_style='flat') for a, b, *_ in crossings]
rank = lambda r: {'primary': 3, 'secondary': 3, 'tertiary': 2}.get(r.t.get('highway', '').split('_')[0], 1)
ground_tree = STRtree([r.line for r in ground]); box_tree = STRtree(walk_boxes)
def zone(r):
    """Everything that interrupts r's lane lines: junctions and marked crossings."""
    near = r.line.buffer(r.w/2+1); cut = []
    for i in ground_tree.query(near, 'intersects'):
        o = ground[i]
        if o is r or o.name == r.name or not o.name or not r.name: continue
        x = o.line.intersection(near)
        if x.is_empty: continue
        c = x.centroid
        if rank(o) >= rank(r) or near_signal((c.x, c.y), 14): cut.append(flat(o, .7))
    for i in box_tree.query(near, 'intersects'):
        s = LineString(crossings[i][:2]); m = s.interpolate(.5, normalized=True)
        d = unit(*s.coords); e = along(r.line, r.line.project(m))[1]
        if abs(d[0]*e[0]+d[1]*e[1]) < .75 and r.line.distance(m) < r.w: cut.append(walk_boxes[i])
    return unary_union(cut).buffer(2.4, quad_segs=2).buffer(-2.4, quad_segs=2) if cut else Polygon()
marks = collections.defaultdict(list); approaches = []; arrows = collections.defaultdict(list)
for r in ground:
    L = lanes(r); r.lanes = L
    if not (r.major or r.t.get('lanes') and r.name): continue
    z = zone(r); r.zone = z
    pieces = [p for p in parts(r.line.difference(z), LineString) if p.length > 5]
    for p in pieces:
        def strip(kind, o): marks[kind].append(shifted(p, o))
        x = L['lo']; w = L['w']
        if L['one'] and L['n'] > 1 and not L['lb']: strip('yellow', L['lo']+.14)
        if L['lb']: strip('white', L['lo'])
        if L['rb']: strip('white', L['hi'])
        for i in range(1, L['n']):
            o = L['lo']+i*w
            if not L['one'] and L['mid'] and i in (L['b'], L['b']+L['mid']):
                s = 1 if i == L['b'] else -1
                strip('yellow', o-.07*s); strip('yellowdash', o+.09*s)
            elif not L['one'] and i == L['b']:
                if r.major or L['n'] > 2: strip('yellow', o-.09); strip('yellow', o+.09)
                else: strip('yellowdash', o)
            else: strip('dash', o)
        for s, off in ((1, L['rb'] and L['hi']+(r.w/2-L['hi'])/2), (-1, L['lb'] and L['lo']-(r.w/2+L['lo'])/2)):
            if off is False: continue
            q = shifted(p, off); at = 6
            while at < q.length-4:
                c, d = along(q, at)
                if L['one'] or s > 0: arrows['bike'].append((*c, yaw(d)))
                else: arrows['bike'].append((*c, yaw((-d[0], -d[1]))))
                at += 58
        for end in (1, 0):
            if end == 0 and L['one'] and r.t.get('oneway') != '-1': continue
            if end == 1 and r.t.get('oneway') == '-1': continue
            q = p.coords[-1] if end else p.coords[0]
            if z.is_empty or z.distance(Point(q)) > .08: continue
            c, d = along(p, p.length if end else 0)
            if not end: d = (-d[0], -d[1])
            # Offsets of the incoming lanes to the right of the direction of travel.
            if end: a, b, count, key = L['lo']+(L['b']+(L['mid'] if L['one'] else 0))*w, L['hi'], L['f'], 'turn:lanes' if L['one'] else 'turn:lanes:forward'
            else: a, b, count, key = -L['lo']-L['b']*w, -L['lo'], L['b'], 'turn:lanes:backward'
            if end and not L['one'] and L['mid']: a += w*L['mid']
            sig = near_signal(q, 13)
            if not sig: continue
            n = right(d); at = lambda s, o: (q[0]+d[0]*s+n[0]*o, q[1]+d[1]*s+n[1]*o)
            marks['stop'].append(LineString([at(-.35, a+.1), at(-.35, b-.1)]))
            approaches.append((r, q, d, a, b, count, z))
            turn = r.t.get(key, '').split('|')
            if len(turn) == count:
                for i, m in enumerate(turn):
                    m = {'left;through': 'leftthrough', 'through;right': 'rightthrough', 'slight_left': 'left', 'slight_right': 'right'}.get(m, m)
                    if m not in ('left', 'right', 'leftthrough', 'rightthrough'): continue
                    for back in (4.5, 13):
                        if back+2 < p.length: arrows[m].append((*at(-back, a+(i+.5)*w), yaw(d)))
            if not L['one'] and L['mid'] and p.length > 9:
                arrows['left'].append((*at(-5, a-w*L['mid']/2), yaw(d)))
for a, b, look, *_ in crossings: marks[look].append(LineString([a, b]))
def joined(kind):
    out = []
    for l in parts(linemerge(unary_union([LineString([(round(x, 2), round(y, 2)) for x, y in m.coords]) for m in marks[kind]])), LineString): out.append(l)
    return out

# ---------------------------------------------------------------- kerbs
print('kerbs', round(time.process_time(), 1), flush=True)
ramps = [flat(s, .35) for s in services if not s.bridge]
edge_tree = STRtree(tiled(asphalt.boundary, 32))
for p in paths:
    for i in edge_tree.query(p.line, 'intersects'):
        for q in parts(p.line.intersection(edge_tree.geometries[i]), Point):
            ramps.append(p.line.intersection(q.buffer(1.1)).buffer(p.w/2+.12, cap_style='flat'))
ramps += [t.line.buffer(1) for t in tracks]+[flat(r, .8) for r in roads if r.bridge]
ramps += [polygon(rs) for k, rs, _ in geo['land'] if k == 'lot']
kerb_line = asphalt.boundary.difference(unary_union(ramps)).intersection(extent)
kerbs = [k.simplify(.07) for k in parts(linemerge(list(parts(kerb_line, LineString))), LineString) if k.length > 1.4]
def outward(line, s):
    """Point on a kerb and the direction that leaves the asphalt."""
    c, d = along(line, s); n = right(d)
    if asphalt.contains(Point(c[0]+n[0]*.3, c[1]+n[1]*.3)): n = (-n[0], -n[1])
    return c, n

# ---------------------------------------------------------------- rail: platforms, canopies, masts and wire
print('rail: platforms, canopies, masts and wire', round(time.process_time(), 1), flush=True)
wired = [t for t in tracks if t.t.get('electrified') == 'contact_line' and not t.bridge]
light = [t for t in wired if t.t.get('railway') == 'light_rail']
all_rails = unary_union(rail_lines)
clearance = unary_union([t.line.buffer(.93) for t in tracks])
stations = [(xy(e), re.sub(r'\s*/\s*', ' / ', tags(e)['name'])) for e in osm if e['type'] == 'node' and
            tags(e).get('railway') in ('station', 'tram_stop', 'stop') and tags(e).get('name')]
platform_data = []
# Shelters seen on the USGS aerial of 2023 where the check below finds no room beside the kerb.
SEEN_SHELTERS = {'3rd St / Mill Ave': [(456.1, 530.8, -1.57, 1.6)]}
for e in osm:
    t = tags(e)
    if e['type'] != 'way' or t.get('railway') != 'platform' or not e.get('geometry'): continue
    pts = [xy(p) for p in e['geometry']]
    shape = Polygon(pts).buffer(0) if len(pts) > 3 and pts[0] == pts[-1] else LineString(pts).buffer(.9, cap_style='flat')
    shape = shape.intersection(extent).difference(clearance).difference(unary_union([s for s in solids if s.distance(shape) < 1]))
    for poly in parts(shape.simplify(.04), Polygon):
        if poly.area < 6: continue
        mr = list(poly.minimum_rotated_rectangle.exterior.coords)
        a, b, c = mr[:3]
        if math.dist(a, b) < math.dist(b, c): a, b, c = b, c, mr[3]
        d, n, length, depth = unit(a, b), unit(b, c), math.dist(a, b), math.dist(b, c)
        name = min(stations, key=lambda s: math.dist(s[0], poly.centroid.coords[0]))
        platforms.append(poly)
        shelters, mid = [], []
        def section(s):
            p = (a[0]+d[0]*s, a[1]+d[1]*s)
            cut = LineString([(p[0]-n[0], p[1]-n[1]), (p[0]+n[0]*(depth+1), p[1]+n[1]*(depth+1))]).intersection(poly)
            return max(parts(cut, LineString), key=lambda q: q.length, default=None)
        step = 8.2; count = int((length-1.5)//step) if length > 9 else (1 if length > 4.5 else 0)
        for i in range(count):
            s = length/2+(i-(count-1)/2)*step
            q, q1, q2 = section(s), section(s-2.4), section(s+2.4)
            if not (q and q1 and q2): continue
            m, m1, m2 = (z.interpolate(.5, normalized=True) for z in (q, q1, q2))
            wide = min(q.length, q1.length, q2.length)
            if wide < 1.1: continue
            e2 = unit((m1.x, m1.y), (m2.x, m2.y)); face = right(e2)
            near = nearest_points(m, all_rails)[1]
            if (near.x-m.x)*face[0]+(near.y-m.y)*face[1] < 0: face = (-face[0], -face[1])
            foot = rect(m.x, m.y, yaw(face), 5.6, .5)
            if not free(foot, path_gap=.12, road_gap=.05, site_gap=1.6, on_platform=True): continue
            shelters.append((m.x, m.y, yaw(face), min(1.9, wide-.1)))
            claim(foot)
        station = name[1] if math.dist(name[0], poly.centroid.coords[0]) < 45 else ''
        platform_data.append((poly, station, shelters or SEEN_SHELTERS.get(station, []), t.get('tram') == 'yes' or 'Streetcar' in t.get('network', '')))
wires = []
for t in wired:
    # Contact wire follows the chords between masts closely enough at this spacing.
    wires.append(t.line.simplify(.08))
masts = []
main = LineString(geo['rail'])
off_bridge = unary_union([t.line.buffer(3) for t in tracks if t.bridge])
others = unary_union([t.line for t in light])
def mast(p, d, reach_r, reach_l):
    foot = rect(p[0], p[1], yaw(d), .3, .3)
    if not (4 < p[0] < W-4 and 4 < p[1] < H-4) or off_bridge.intersects(foot) or any(math.dist(m[:2], p) < 15 for m in masts): return False
    if len(road_tree.query(foot, 'dwithin', .1)) or len(path_tree.query(foot, 'dwithin', .5)) or len(solid_tree.query(foot, 'dwithin', .05)): return False
    if len(rail_tree.query(foot, 'dwithin', .78)) or len(door_tree.query(foot, 'dwithin', 1.6)): return False
    if any(s.distance(foot) < .2 for i in range(-1, 2) for j in range(-1, 2) for s in taken[int(p[0]//16)+i, int(p[1]//16)+j]): return False
    masts.append((p[0], p[1], yaw(d), (reach_r, reach_l), foot)); claim(foot); return True
s = 6
while s < main.length-3:
    for ds in (0, 2, -2, 4, -4, 6, 8):
        c, d = along(main, s+ds); n = right(d); done = False
        probe = [LineString([(c[0]+n[0]*k*1.2, c[1]+n[1]*k*1.2), (c[0]+n[0]*k*7, c[1]+n[1]*k*7)]).intersection(others) for k in (1, -1)]
        for k, hit in zip((1, -1), probe):
            if hit.is_empty: continue
            gap = Point(c).distance(hit)
            if gap > 1.75: done = mast((c[0]+n[0]*k*gap/2, c[1]+n[1]*k*gap/2), d, gap/2, gap/2)
            if done: break
        if not done:
            for k in (1, -1):
                for o in (1.5, 1.9, 2.4):
                    if mast((c[0]+n[0]*k*o, c[1]+n[1]*k*o), d, 0 if k > 0 else o, o if k > 0 else 0): done = True; break
                if done: break
        if done: break
    s += 26
for t in wired:
    if t in light or t.line.length < 20: continue
    s = 8
    while s < t.line.length:
        for ds in (0, 3, -3, 6, -6, 9):
            c, d = along(t.line, s+ds); n = right(d)
            if any(mast((c[0]+n[0]*k*o, c[1]+n[1]*k*o), d, 0 if k > 0 else o, o if k > 0 else 0)
                   for o in np.arange(1.4, 8.4, .5) for k in (1, -1)): break
        s += 26

# ---------------------------------------------------------------- signals
print('signals', round(time.process_time(), 1), flush=True)
signals = []; names = []
def name_id(s):
    s = re.sub(r'\s*\(.*\)', '', s)
    s = re.sub(r'^(East|West|North|South) ', '', s)
    for a, b in (('Avenue', 'Ave'), ('Street', 'St'), ('Drive', 'Dr'), ('Boulevard', 'Blvd'), ('Road', 'Rd'), ('Lane', 'Ln'), ('Parkway', 'Pkwy'), ('Place', 'Pl')):
        s = re.sub(a+'$', b, s)
    if s not in names: names.append(s)
    return names.index(s)
def cross_name(r, q, reach=16):
    o = [(k.line.distance(Point(q)), k.name) for k in ground if k.name and k.name != r.name and k.line.distance(Point(q)) < reach]
    return name_id(min(o)[1]) if o else -1
for r, q, d, a, b, count, z in approaches:
    n = right(d); at = lambda s, o: (q[0]+d[0]*s+n[0]*o, q[1]+d[1]*s+n[1]*o)
    s = 1.
    while s < 34 and z.distance(Point(at(s, (a+b)/2))) < .01: s += .5
    found = None
    for extra in np.arange(-1.5, 7, .5):
        for o in np.arange(b+.3, b+6, .3):
            p = at(s+extra, o); shape = rect(*p, yaw(d), .36, .36)
            if free(shape, path_gap=.5): found = (p, o); break
        if found: break
    if not found: continue
    p, o = found; arm = min(8.5, o-(a+b)/2+min(1.2, (b-a)/4))
    claim(rect(*p, yaw(d), .5, .5))
    signals.append((*p, yaw((-d[0], -d[1])), arm, min(3, max(1, count)), cross_name(r, at(8, 0)), 0 if abs(d[0]) > abs(d[1]) else 1))
for a, b, look, sig, _ in crossings:
    if not sig: continue
    d = unit(a, b)
    for p, e in ((a, (-d[0], -d[1])), (b, d)):
        n = right(e)
        for o in (.5, .8, 1.1, 1.5):
            if any(put('pedhead', p[0]+e[0]*o+n[0]*k, p[1]+e[1]*o+n[1]*k, yaw((-e[0], -e[1])), path_gap=.55) for k in (1.0, -1.0, 1.4, -1.4)): break
clusters = []
for p in signal_nodes:
    if all(math.dist(p, q) > 26 for q in clusters): clusters.append(p)
for p in clusters:
    for i in range(80):
        ang, rad = i*2.4, 7+i*.16
        if put('cabinet', p[0]+math.cos(ang)*rad, p[1]+math.sin(ang)*rad, round(ang/1.5708)*1.5708, whole_path=True): break

# ---------------------------------------------------------------- mapped furniture
print('mapped furniture', round(time.process_time(), 1), flush=True)
def record(kind): mapped[kind] = len(props[kind])
def to_road(p, rs=None):
    r, c, gap = nearest_road(p, rs)
    return r, unit(p, c), gap
for p, t in nodes:
    if t.get('highway') != 'street_lamp': continue
    r, d, gap = to_road(p)
    kind = 'cobra' if gap < 5 and r.w > 5 else 'lamp'
    out = (-d[0], -d[1])
    for whole, o in [(w, o) for w in (True, False) for o in (0, .4, .8, 1.2, 1.7, 2.3, -.4, -.8)]:
        if put(kind, p[0]+out[0]*o, p[1]+out[1]*o, yaw(d), whole_path=whole): break
record('cobra'); record('lamp')
for p, t in nodes:
    if t.get('highway') != 'bus_stop': continue
    r, c, gap = nearest_road(p, ground+services); d = unit(p, c); out = (-d[0], -d[1])
    edge = (c[0]+out[0]*r.w/2, c[1]+out[1]*r.w/2)
    if gap > 6: edge = p
    base = [edge[0]+out[0]*0, edge[1]+out[1]*0]
    side = right(d)
    ok = t.get('shelter') == 'yes' and any(put('shelter', base[0]+out[0]*o+side[0]*k, base[1]+out[1]*o+side[1]*k, yaw(d), whole_path=w, path_gap=.55)
        for w in (True, False) for o in (.85, 1.1, 1.4, 1.8, 2.3, 2.9, 3.4) for k in (0, 1.5, -1.5, 3, -3))
    for k in ((2, -2, 2.6, -2.6) if ok else (0, .8, -.8, 1.6)):
        if any(put('busstop', base[0]+out[0]*o+side[0]*k, base[1]+out[1]*o+side[1]*k, yaw(side), whole_path=w) for w in (True, False) for o in (.35, .6, .9, 1.3)): break
    if ok or t.get('bin') == 'yes':
        any(put('bin', base[0]+out[0]*o+side[0]*k, base[1]+out[1]*o+side[1]*k, yaw(d), whole_path=True) for o in (.9, 1.3, 1.8, 2.4) for k in (-1.8, 1.8, 2.4, -2.4))
record('shelter'); record('busstop')
for e in osm:
    t = tags(e)
    if t.get('amenity') != 'bicycle_parking': continue
    n = int(t['capacity']) if t.get('capacity', '').isdigit() else 6
    if e['type'] == 'node': spots = [(xy(e), i, k) for i in (0, .8, -.8, 1.4, 2) for k in (0, .6, 1.2, -.6, -1.2)]; want = min(3, 1+n//10)
    elif e.get('geometry'): spots = None
    else: continue
    if spots:
        r = min(paths, key=lambda p: p.line.distance(Point(spots[0][0])))
        q = r.line.interpolate(r.line.project(Point(spots[0][0]))); d = unit(spots[0][0], (q.x, q.y)); s = right(d); done = 0
        for w in (True, False):
            for p, i, k in spots:
                if done < want and put('rack', p[0]-d[0]*k+s[0]*(i+done*1.9), p[1]-d[1]*k+s[1]*(i+done*1.9), yaw(d), whole_path=w): done += 1
            if done: break
    else:
        pts = [xy(p) for p in e['geometry']]
        if len(pts) < 4 or pts[0] != pts[-1]: continue
        area = Polygon(pts).buffer(0)
        if area.is_empty or not extent.contains(area): continue
        c = list(area.minimum_rotated_rectangle.exterior.coords); a, b, f = c[:3]
        if math.dist(a, b) < math.dist(b, f): a, b, f = b, f, c[3]
        d, n2, l, depth = unit(a, b), unit(b, f), math.dist(a, b), math.dist(b, f); rows = max(1, int(depth//2))
        for j in range(rows):
            m = depth*(j+.5)/rows; i = .95
            while i < l+.1 or i < 1:
                put('rack', a[0]+d[0]*i+n2[0]*m, a[1]+d[1]*i+n2[1]*m, yaw(n2), path_gap=.6); i += 1.85
record('rack')
for p, t in nodes:
    a = t.get('amenity')
    if a == 'waste_basket' or t.get('emergency') in ('phone', 'fire_hydrant') or t.get('barrier') == 'bollard':
        kind = 'bin' if a else 'bollard' if t.get('barrier') else 'callbox' if t['emergency'] == 'phone' else 'hydrant'
        i = path_tree.nearest(Point(p)); l = paths[i].line; c, d = along(l, l.project(Point(p))); n = right(d)
        if kind == 'bollard':
            # A mapped bollard stands mid-path. Flank the centre line so that people can still walk through.
            for k in (-1, 1): put(kind, c[0]+n[0]*k*.62, c[1]+n[1]*k*.62, 0, path_gap=.5)
            continue
        away = unit(c, p) if math.dist(c, p) > .05 else n
        any(put(kind, p[0]+away[0]*o, p[1]+away[1]*o, yaw((-away[0], -away[1])), whole_path=w) for w in (True, False) for o in (0, .3, .6, .9, 1.2, 1.6))
for k in ('bin', 'bollard', 'callbox', 'hydrant'): record(k)
for p, t in nodes:
    if t.get('highway') != 'stop': continue
    r = min(ground+services, key=lambda r: r.line.distance(Point(p)))
    if r.line.distance(Point(p)) > .5: continue
    s = r.line.project(Point(p)); c, d = along(r.line, s)
    back = t.get('direction') == 'backward' or t.get('direction') not in ('forward', 'both') and s < r.line.length/2
    if back: d = (-d[0], -d[1])
    n = right(d)
    if any(put('stop', c[0]+n[0]*o-d[0]*k, c[1]+n[1]*o-d[1]*k, yaw((-d[0], -d[1])), whole_path=w) for w in (True, False) for o in np.arange(r.w/2+.3, r.w/2+2, .3) for k in (0, .8, 1.6)):
        two = r.t.get('oneway') != 'yes'
        a = 0 if two else -r.w/2
        marks['stop'].append(LineString([(c[0]+n[0]*(a+.15), c[1]+n[1]*(a+.15)), (c[0]+n[0]*(r.w/2-.15), c[1]+n[1]*(r.w/2-.15))]))
record('stop')

# ---------------------------------------------------------------- street name signs
print('street name signs', round(time.process_time(), 1), flush=True)
plates = []; corners = []
for i, r in enumerate(ground):
    if not r.name: continue
    for j in ground_tree.query(r.line, 'intersects'):
        o = ground[j]
        if j <= i or not o.name or name_id(o.name) == name_id(r.name): continue
        for p in parts(r.line.intersection(o.line), Point):
            if all(math.dist((p.x, p.y), c) > 22 for c in corners):
                corners.append((p.x, p.y)); d = along(r.line, r.line.project(p))[1]; e = along(o.line, o.line.project(p))[1]
                for k in range(60):
                    x, z = p.x+math.cos(.785+k*1.5708)*(3+k*.16), p.y+math.sin(.785+k*1.5708)*(3+k*.16)
                    if put('plate', x, z, yaw(right(d)), whole_path=k < 40):
                        plates.append((x, z, yaw(right(d)), name_id(r.name), yaw(right(e)), name_id(o.name))); break

# ---------------------------------------------------------------- estimates along streets and malls
print('estimates along streets and malls', round(time.process_time(), 1), flush=True)
outer = [k for k in kerbs if k.length > 6]
road_of = lambda c: nearest_road(c)[0]
def spaced(kind, gap): 
    """Distance keeper so that estimates fill the holes between mapped objects."""
    def ok(x, z): return all((x-a)**2+(z-b)**2 > gap*gap for a, b, _ in props[kind])
    return ok
def off_median(c, n): return not asphalt.intersects(LineString([(c[0]+n[0]*.5, c[1]+n[1]*.5), (c[0]+n[0]*4, c[1]+n[1]*4)]))
def on_mill(c): return abs(c[0]-452) < 24 and 440 < c[1] < 946
def line_kerbs(kind, step, gap, offsets, test, turn=0, start=4):
    ok = spaced(kind, gap)
    for l in outer:
        s = start
        while s < l.length-1:
            c, n = outward(l, s); s += step
            if not off_median(c, n) or not ok(*c) or not test(c, road_of(c)): continue
            # Local +z looks back at the road.
            for w in (True, False):
                if any(put(kind, c[0]+n[0]*o, c[1]+n[1]*o, yaw((-n[0], -n[1]))+turn, whole_path=w) for o in offsets): break
near = np.arange(.4, 2.4, .25)
line_kerbs('cobra', 7, 27, near, lambda c, r: r.major and not on_mill(c))
line_kerbs('cobra', 7, 34, near, lambda c, r: not r.major)
line_kerbs('lamp', 5, 14, near, lambda c, r: on_mill(c))
line_kerbs('meter', 3.9, 3.7, (.32, .45, .6), lambda c, r: on_mill(c) and 'Mill' in r.name)
line_kerbs('planter', 13, 12, (.8, 1, 1.3), lambda c, r: on_mill(c))
line_kerbs('bin', 26, 24, (.5, .7, .9, 1.2), lambda c, r: on_mill(c) or 'College' in r.name)
line_kerbs('hydrant', 19, 75, (.5, .7, .9, 1.2), lambda c, r: True)
malls = [p for p in paths if p.w >= 3.5 and not p.bridge]
def line_malls(kind, step, gap, out, turn=0):
    ok = spaced(kind, gap); k = 1
    for p in malls:
        s = 3
        while s < p.line.length-1:
            c, d = along(p.line, s); n = right(d); s += step; k = -k
            for side in (k, -k):
                q = (c[0]+n[0]*side*(p.w/2+out), c[1]+n[1]*side*(p.w/2+out))
                if ok(*q) and put(kind, *q, yaw((-n[0]*side, -n[1]*side))+turn, whole_path=True): break
line_malls('lamp', 6, 15, .4)
line_malls('bench', 9, 17, .55)
line_malls('bin', 11, 26, .5)
line_malls('callbox', 20, 105, .6)
line_malls('planter', 12, 24, 1.0)

# ---------------------------------------------------------------- parked cars
print('parked cars', round(time.process_time(), 1), flush=True)
cars = []
lots = [polygon(rs) for k, rs, _ in geo['land'] if k == 'lot']
houses = [polygon(rs) for _, rs, *_ in geo['buildings']]; house_tree = STRtree(houses)
def surface(l):
    cover = sum(houses[i].intersection(l).area for i in house_tree.query(l, 'intersects'))
    return cover < .15*l.area
decks = [LineString([xy(p) for p in e['geometry']]).envelope for e in osm if e['type'] == 'way' and tags(e).get('parking') in ('multi-storey', 'underground') and e.get('geometry')]
lots = [l for l in lots if surface(l) and not any(d.contains(l.centroid) and d.area < l.area*2.2 for d in decks)]
lot_tree = STRtree(lots)
def park(x, z, a, on_street=False, busy=.66):
    if rng.random() > busy: return
    a += rng.normal(0, .018)+(math.pi if rng.random() < .25 else 0)
    x += rng.normal(0, .06); z += rng.normal(0, .06)
    shape = rect(x, z, a, 1.18, 3.0)
    if not on_street and not any(lots[i].contains(shape) for i in lot_tree.query(shape, 'intersects')): return
    if not free(shape, whole_path=True, path_gap=1, road_gap=.02, site_gap=2.6, gap=.12, under_roof=True): return
    if any(paths[i].line.distance(shape) < paths[i].w/2+.35 for i in path_tree.query(shape, 'dwithin', 4)): return
    cars.append((x, z, a)); claim(shape)
for e in osm:
    t = tags(e); street = t.get('parking') == 'street_side' and t.get('amenity') == 'parking'
    if not (t.get('amenity') == 'parking_space' or street) or not e.get('geometry') or e['type'] != 'way': continue
    pts = [xy(p) for p in e['geometry']]
    if len(pts) < 4: continue
    c = list(Polygon(pts).minimum_rotated_rectangle.exterior.coords)
    if len(c) < 5 or not extent.contains(Polygon(pts)): continue
    a, b, f = c[:3]
    if math.dist(a, b) < math.dist(b, f): a, b, f = b, f, c[3]
    d, n, l, depth = unit(a, b), unit(b, f), math.dist(a, b), math.dist(b, f)
    if depth > 8 or depth < 1.1: continue
    single = l < 4.4 and depth < 2.6
    if single or depth < 2.2: k = max(1, int(l//3.7)); face = yaw(d)
    else: k = max(1, round(l/1.72)); face = yaw(n)
    double = depth > 5.4 and not single
    for i in range(k):
        for m in ((.25, .75) if double else (.5,)):
            park(a[0]+d[0]*l*(i+.5)/k+n[0]*depth*m, a[1]+d[1]*l*(i+.5)/k+n[1]*depth*m, face, True)
exact = len(cars)
for s in services:
    if s.t.get('service') != 'parking_aisle' or s.bridge: continue
    for l in parts(s.line, LineString):
        for side in (1, -1):
            x = 1.1; busy = rng.uniform(.45, .85)
            while x < l.length-.6:
                c, d = along(l, x); n = right(d); x += 1.72
                o = s.w/2+.75+1.55
                park(c[0]+n[0]*side*o, c[1]+n[1]*side*o, yaw(n), busy=busy)

# ---------------------------------------------------------------- write
print('write', round(time.process_time(), 1), flush=True)
alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
def pack(rows):
    """Seven characters for each object: x and z in 1/32 unit (16 bits), rotation in 1/1024 turn (10 bits)."""
    out = []
    for x, z, a in rows:
        v = (round(x*32) << 26) | (round(z*32) << 10) | (round(a/math.tau*1024) % 1024)
        out.append(''.join(alphabet[v >> s & 63] for s in range(36, -1, -6)))
    return ''.join(out)
def line(l):
    q = [(round(x*20), round(y*20)) for x, y in l.coords]
    return [*q[0], *(v for a, b in zip(q, q[1:]) if a != b for v in (b[0]-a[0], b[1]-a[1]))]
inside = lambda l: l.intersection(extent)
def facing(l):
    # Kerbs run with the asphalt on their right.
    c, n = outward(l, l.length/2); d = along(l, l.length/2)[1]; r = right(d)
    return l if r[0]*n[0]+r[1]*n[1] < 0 else LineString(list(l.coords)[::-1])
def lines(ls, tol=.05): return [line(p) for l in ls for p in parts(inside(l.simplify(tol)), LineString) if p.length > .8]
num = lambda v, k=2: round(float(v), k)
out = dict(
    names=names,
    mapped={k: v for k, v in mapped.items() if v},
    props={k: pack(v) for k, v in sorted(props.items()) if k != 'plate'},
    plates=[[num(x), num(z), num(a), i, num(b), j] for x, z, a, i, b, j in plates],
    signals=[[num(x), num(z), num(a), num(l), k, i, p] for x, z, a, l, k, i, p in signals],
    kerbs=lines([facing(k) for k in kerbs], .07),
    marks={k: lines(joined(k)) if k in ('white', 'dash', 'yellow', 'yellowdash') else lines(marks[k]) for k in sorted(marks)},
    arrows={k: pack(v) for k, v in sorted(arrows.items())},
    platforms=[[line(p.exterior), name, [[num(v) for v in s] for s in sh], int(tram)] for p, name, sh, tram in platform_data],
    masts=[[num(x), num(z), num(a), num(r[0]), num(r[1])] for x, z, a, r, _ in masts],
    wires=lines(wires, .08),
    cars=pack(cars),
)
text = '// © OpenStreetMap contributors, ODbL 1.0. Regenerate with tools/build_streets.py, which explains the layout.\n'
text += '// Counts in `mapped` are objects surveyed in OSM. Later entries in the same list are estimates.\n'
text += ''.join(f'export const {k}={json.dumps(v, separators=(",", ":"), ensure_ascii=False)}\n' for k, v in out.items())
(root/'client/geo/streets-data.js').write_text(text)
print(len(text), 'bytes')
for k, v in out.items(): print(k, len(json.dumps(v, separators=(',', ':'))))
print({k: (len(v), mapped.get(k, 0)) for k, v in props.items()}, 'signals', len(signals), 'approaches', len(approaches), 'plates', len(plates), 'masts', len(masts), 'cars', len(cars), exact, 'platforms', [(n, len(s)) for _, n, s, _ in platform_data])
