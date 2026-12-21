"""Rebuild the geographic snapshot, working in simulation units throughout."""
import sys, math, json, re, csv
from pathlib import Path
import numpy as np
import mapbox_earcut as ear
from PIL import Image
from shapely.geometry import Point, LineString, Polygon, box
from shapely.ops import unary_union, linemerge, polygonize, nearest_points
from shapely import STRtree

src = Path(sys.argv[1])
data = json.loads((src/'campus.json').read_text())
assert not data.get('remark'), data.get('remark')
south, west, north, east = 33.4087, -111.9478, 33.4356, -111.9173
lat = math.radians((north+south)/2)
unit = 1.6
k = 1-0.00669437999014*math.sin(lat)**2
scale = 6378137*math.pi/180/unit
dx = scale*math.cos(lat)/math.sqrt(k)
dy = scale*(1-0.00669437999014)/k**1.5
W,H = dx*(east-west),dy*(north-south)
extent = box(0,0,W,H)
def xy(n):
    return (round((n['lon']-west)*dx,3),round((north-n['lat'])*dy,3))
def points(line):
    return [[round(x,2),round(y,2)] for x,y in line.coords]
def rings(poly):
    return [points(r)[:-1] for r in [poly.exterior,*poly.interiors]]
def parts(s,kind=Polygon):
    if s.is_empty: return
    if isinstance(s,kind): yield s
    elif hasattr(s,'geoms'):
        for p in s.geoms: yield from parts(p,kind)
def num(s,default=0):
    m = re.match(r'([-+]?[0-9.]+)',str(s))
    if not m:return default
    try:return float(m[1])*(.3048 if "'" in str(s) or 'ft' in str(s) else 1)
    except ValueError:return default
def line(e):
    return LineString([xy(a) for a in e['geometry']])
def outlines(e):
    if e['type']=='way':
        l=line(e)
        if l.is_closed and len(l.coords)>3:yield from parts(Polygon(l).buffer(0).intersection(extent))
    else:
        def loops(role):
            edges=[line(m) for m in e['members'] if m.get('geometry') and m['role']==role]
            return unary_union(list(polygonize(edges)))
        yield from parts(loops('outer').difference(loops('inner')).intersection(extent))
elements=data['elements']
members={m['ref'] for e in elements if e['type']=='relation' for m in e['members'] if m['role']=='outer'}
structures=[]; land=[]; lines=[]; seats=[]; trees=[]; walls=[]; nav=[]; bridges=[]; water=[]
foot=[]; rail=[]; palms=[]; blocks=[]; targets={}; entries=[]
for e in elements:
    t=e.get('tags',{}); ident=e['id']; name=t.get('name','')
    if e['type']=='node':
        q=xy(e)
        if t.get('natural')=='tree':trees.append([*q, 'palm' in str(t).lower() or 'phoenix' in str(t).lower()])
        if t.get('amenity')=='bench':seats.append(q)
        if t.get('entrance') in ('main','yes'):entries.append(Point(q))
        continue
    if t.get('building') and ident not in members and ident!=28822657 and t['building'] not in ('roof','carport','canopy','bridge','no') and t.get('location')!='underground' and num(t.get('layer'))>=0:
        for poly in outlines(e):
            if poly.area<1:continue
            default=3.6 if poly.area<80 else 7.5 if poly.area<550 else 12
            h=num(t.get('height')) or num(t.get('building:levels'))*3.55 or default
            structures.append([ident,rings(poly.simplify(.05)),round(max(2,h)/unit,2),name,t.get('building:material',''),bool(t.get('height') or t.get('building:levels'))])
            blocks.append(poly)
            targets[ident]=poly
        continue
    if e['type']!='way' or not e.get('geometry'):continue
    l=line(e)
    if l.is_closed:
        kind = ('water' if t.get('natural')=='water' or t.get('amenity')=='fountain' else
                'park' if t.get('leisure') in ('park','garden','pitch','golf_course') or t.get('landuse') in ('grass','recreation_ground','meadow','forest') else
                'lot' if t.get('amenity')=='parking' else
                'walk' if t.get('area')=='yes' and t.get('highway') else '')
        if kind:
            for poly in outlines(e):
                land.append([kind,rings(poly),name])
                if kind=='water': water.append(poly)
                if ident==386274176:fountain=poly
                if kind=='walk':nav.append(poly)
    hw=t.get('highway');rw=t.get('railway')
    if hw in ('construction','proposed','motorway','motorway_link','elevator'): continue
    if t.get('barrier') in ('wall','fence','retaining_wall','city_wall','hedge'):
        for seg in parts(l.intersection(extent),LineString):
            walls.append([points(seg),t['barrier'],round(min(5,num(t.get('height'),1.4))/unit,2)])
            blocks.append(seg.buffer(.09,quad_segs=1))
    if rw in ('rail','light_rail','tram'): kind='rail';width=1.65
    elif hw in ('steps','path','footway','pedestrian','cycleway','bridleway','corridor'):
        if t.get('indoor')=='yes' or t.get('access')=='private':continue
        kind='steps' if hw=='steps' else 'walk'
        width=7.5 if name=='Palm Walk' else 6 if ' Mall' in name or hw=='pedestrian' else 2.3
    elif hw and hw not in ('platform','bus_stop','crossing'):
        kind='road'
        width=max(num(t.get('lanes'))*3.25, 4 if hw=='service' else 7 if hw in ('residential','unclassified') else 10)
    else:continue
    width=round(min(25,max(.9,num(t.get('width'),width)))/unit,2)
    bridge=t.get('bridge','no')!='no'
    for seg in parts(l.intersection(extent),LineString):
        if seg.length<.06:continue
        lines.append([kind,width,name,points(seg),bridge,ident])
        if bridge:bridges.append(seg.buffer(width/2))
        if ident in (30031353,30031799,136566004):rail.append(seg)
        if kind in ('walk','steps'):
            foot.append(seg)
            nav.append(seg.buffer(width/2,quad_segs=2))
            if name=='Palm Walk' and not bridge:palms.append(seg)
train=max(parts(linemerge(rail),LineString),key=lambda a:a.length)
lake=unary_union(water).difference(unary_union(bridges))
blocks.extend(parts(lake))
base=unary_union(blocks)
# Palm rows are decorative estimates along the mapped walkway, excluding crossings.
for seg in parts(linemerge(palms),LineString):
    for d in np.arange(2,seg.length,5.3):
        pt=seg.interpolate(d)
        for side in (-1,1):
            q=Point(pt.x+side*2.85,pt.y)
            if not base.intersects(q.buffer(.5)):trees.append([round(q.x,2),round(q.y,2),True])
for x,y,_ in trees:blocks.append(Point(x,y).buffer(.15,quad_segs=2))
for x,y in seats:blocks.append(box(x-.59,y-.18,x+.59,y+.18))
# Minkowski dilation for a 30 cm student radius, including courtyard holes.
solids=unary_union(blocks).buffer(.19,quad_segs=1)
walking=unary_union(nav).difference(solids.buffer(.07,quad_segs=1)).intersection(extent.buffer(-1)).simplify(.044)
# Split large path networks at a regular grid to bound triangulation cost.
cells=[]; verts=[]; tris=[]
for i in range(0,int(W)+1,80):
    for j in range(0,int(H)+1,80):
        for poly in parts(walking.intersection(box(i,j,i+80,j+80))):
            if poly.area<.18:continue
            r=rings(poly)
            v=np.asarray(sum(r,[]))
            idx=ear.triangulate_float64(v,np.cumsum(list(map(len,r)),dtype=np.uint32))
            if not len(idx):continue
            tris.extend((idx+len(verts)).tolist()); verts.extend(v.tolist());cells.append(poly)
tree=STRtree(cells)
def nearest(q):
    poly=cells[tree.nearest(q)]
    return nearest_points(q,poly)[1]
def coord(q):return [round(q.x,2),round(q.y,2)]
# Keep distinct factual centres and play zones. Snap interaction points to public paths.
sites=[]; used=set()
aliases={'MU':'mu','MAIN':'main','MUR':'hall','LIB':'hayden','NOBLE':'lab','ECA':'eng','MAS':'stadium','TKRHB':'dorm','SDFCT':'gym','GGMA':'gammage','w552414868':'stage','n359252381':'hill','w28751896':'lake','w1084112468':'mill','n1698683404':'bar','n12185288738':'taco','n2391078491':'pizza','n9583875552':'cafe','w909817914':'loft','w1124306332':'plaza'}
for name,code,la,lo,source in list(csv.reader(open('Tempe-Landmarks.csv')))[1:]:
    q=Point(xy(dict(lat=float(la),lon=float(lo))))
    if not extent.contains(q):continue
    key=aliases.get(code,code)
    if key in used:key+=str(len(sites))
    used.add(key)
    c=q
    if key in ('main','hayden','mu','hall'):
        # Prefer surveyed entrance nodes near the corresponding building.
        poly=next((a for a in targets.values() if a.contains(q)),None)
        if poly:
            candidates=[n for n in entries if n.distance(poly.exterior)<.4]
            if candidates:c=min(candidates,key=lambda n:n.distance(q))
            if key=='main':c=Point(poly.centroid.x,poly.bounds[1]-1)
            if key=='hayden':c=Point(poly.centroid.x,poly.bounds[3]+1)
    if key=='lake':
        shore=min(water,key=lambda p:-p.area)
        c=nearest_points(Point(q.x,H*.4),shore)[1]
    if key=='hill' and solids.distance(q)>.35:access=q
    else:access=nearest(c)
    if key=='plaza':spawn=coord(access)
    sites.append([key,name,code,*coord(q),*coord(access)])
other=min(palms,key=lambda a:abs(a.centroid.y-(spawn[1]+40)))
p=nearest(other.interpolate(.5,normalized=True))
sites.append(['palm','Palm Walk','Palm',*coord(p),*coord(p)])
raster=np.asarray(Image.open(src/'tempe.tif'))
assert raster.shape==(598,568) and raster.min()>300 and raster.max()<500
grid=np.rint((raster-355)*10).astype(int).flatten().tolist()
result=dict(time=data['osm3s']['timestamp_osm_base'],W=W,H=H,dx=dx,dy=dy,north=north,west=west,unit=unit,spawn=spawn,
    terrain=grid,buildings=structures,land=land,lines=lines,walls=walls,trees=trees,seats=seats,rail=points(train),
    solids=[rings(a.simplify(.025)) for a in parts(solids)],vertices=verts,triangles=tris,sites=sites,
    fountain=[*coord(fountain.centroid),round(math.sqrt(fountain.area/math.pi),2)])
with open('client/geo/tempe.js','w') as f:
    f.write('// © OpenStreetMap contributors, ODbL 1.0. ASU facility facts. USGS 3DEP. See README.\nexport const geo = ')
    json.dump(result,f,separators=(',',':'))
    f.write('\n')
print([(key,len(val)) for key,val in result.items() if isinstance(val,list)])
print([a for a in sites if a[0] in aliases.values() or a[0]=='palm'])
print('Track length',train.length*unit,'m')

