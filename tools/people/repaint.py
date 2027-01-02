# Repairs to a packed body where the automatic mask or the source texture is wrong.
#   python repaint.py <dir with b_*.js> [name ...]      needs numpy, pillow
# rocketbox.py runs it on every body it builds, so a rebuild comes out the same. It reads the
# packed file alone: each mask pixel on the head is looked up on the 3D head, so a rule can say
# "eyebrow" or "beard" by where that is. Running it twice changes nothing more.
import sys,re,json,base64,io
import numpy as np
from PIL import Image,ImageDraw,ImageFilter

NONE,SHIRT,TROUSERS,SHOES,SKIN,HAIR=range(6)
CODE=np.array([(0,0,0),(255,0,0),(0,255,0),(255,255,0),(0,0,255),(255,0,255)],np.uint8)

# Polygons are in colour-sheet pixels of the packed atlas (1024 a sheet: body, head, equipment).
def box(x0,y0,x1,y1):return [(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
def flip(poly,middle):return [(2*middle-x,y) for x,y in poly]
# m16's clipped sides and nape, drawn round the ears.
SIDE=[(1032,276),(1178,338),(1195,255),(1275,255),(1377,268),(1357,302),(1265,323),(1229,348),(1213,410),(1178,461),(1085,476),(1032,466)]
RULES={
 # Caps are not hair: a dye must leave them alone.
 'm17':[('paint',NONE,box(1055,18,1320,245)),('paint',NONE,box(1735,18,2015,245)),('paint',NONE,box(1220,728,2047,1023)),
        # The patch that hid a logo sat as a dark block over the stripes: copy the other side of the zip.
        ('mirror',box(527,502,582,537),507)],
 # A white blouse and cuffs under a black jacket have its grey tone, so they took its dye.
 'bf01':[('white',box(0,0,1023,1023))],
 'm12':[('white',box(320,0,680,100))],
 # Fair hair is the colour of skin: put the scalp and the ponytail back among the hair.
 # Black hair over a fair face that was taken for skin: the fringe, the sides and the loose locks.
 'f03':[('dark',box(1331,184,1741,492)),('dark',[(1152,717),(1495,717),(1495,655),(2047,655),(2047,1023),(1367,1023),(1367,881),(1152,881)])],
 'sec':[('paint',NONE,[(1024,694),(1700,694),(1700,600),(2047,600),(2047,1023),(1024,1023)])],
 'f01':[('fair',),('swap',SKIN,HAIR,[(1537,880),(1660,775),(1800,700),(1910,645),(2047,628),(2047,1005),(1537,1005)]),
        # Pink folds of the blouse passed for skin and stayed pink under a dye.
        ('swap',SKIN,SHIRT,box(228,37,800,790)),('swap',SHIRT,SKIN,[(474,462),(552,462),(514,541)])],
 'm16':[('fair',),('swap',SKIN,HAIR,SIDE),('swap',SKIN,HAIR,flip(SIDE,1536))],
 # A magenta print on the hoodie, and shaded knees that passed for trousers.
 'f12':[('unprint',box(528,575,626,655)),('swap',TROUSERS,SKIN,box(56,780,285,1010)),('swap',TROUSERS,SKIN,box(748,780,965,1010))],
}

def read(path):
    text=open(path).read()
    meta=json.loads(text.split('export default {meta:',1)[1].split(',bin:"',1)[0])
    raw=base64.b64decode(re.search(r',bin:"([^"]+)"',text).group(1))
    image=lambda k:Image.open(io.BytesIO(base64.b64decode(re.search(k+r':"data:image/webp;base64,([^"]+)"',text).group(1)))).convert('RGB')
    return text,meta,raw,image
def positions(meta,raw,w,h):
    """Where on the body each mask pixel lies, in metres; NaN where nothing is drawn."""
    p=meta['parts']['body'];get=lambda k,t:np.frombuffer(raw,t,p[k][1],p[k][0])
    pos=get('pos','<i2').reshape(-1,3)/32767*2;uv=get('uv','<u2').reshape(-1,2)/65535*[w,h];ix=get('ix','<u2')[:p['solid']].reshape(-1,3)
    out=np.full((h,w,3),np.nan)
    for t in ix:
        (ax,ay),(bx,by),(cx,cy)=uv[t];d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(d)<1e-9:continue
        x0,x1=max(int(min(ax,bx,cx))-1,0),min(int(max(ax,bx,cx))+2,w);y0,y1=max(int(min(ay,by,cy))-1,0),min(int(max(ay,by,cy))+2,h)
        gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
        a=((by-cy)*(gx-cx)+(cx-bx)*(gy-cy))/d;b=((cy-ay)*(gx-cx)+(ax-cx)*(gy-cy))/d;c=1-a-b
        inside=(a>=-.05)&(b>=-.05)&(c>=-.05)
        v=a[inside,None]*pos[t[0]]+b[inside,None]*pos[t[1]]+c[inside,None]*pos[t[2]]
        out[gy[inside].astype(int),gx[inside].astype(int)]=v
    return out
def pieces(which):
    """Connected patches of a boolean picture, as lists of (row, column)."""
    left=set(zip(*map(list,np.nonzero(which))))
    while left:
        grow=[left.pop()];patch=[]
        while grow:
            y,x=grow.pop();patch.append((y,x))
            for n in((y-1,x),(y+1,x),(y,x-1),(y,x+1),(y-1,x-1),(y+1,x+1),(y-1,x+1),(y+1,x-1)):
                if n in left:left.remove(n);grow.append(n)
        yield patch
def area(size,poly,k):
    m=Image.new('L',size,0);ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in poly],fill=255)
    return np.array(m)>0

def face_hair(mask,at,meta,head):
    """Eyebrows, lashes and beards are not dyed: they are hair pixels on the face."""
    _,ey,ez=meta['eye'];x,y,z=at[...,0],at[...,1],at[...,2]
    # A man's brows can run into the scalp's patch and his beard is joined to it in places. Fringes
    # and strands on a woman's face are her hair.
    brow=(np.abs(x)<.061)&(y>ey+.006)&(y<ey+.036)&(z>ez-.035)
    beard=(y<ey-.045)&(z>ez-.1)&(np.abs(x)<.085)
    if meta['sex']=='m':mask[(mask==HAIR)&head&(brow|beard)]=NONE
    # What is left on the face in small patches of its own.
    patches=sorted(pieces((mask==HAIR)&head),key=len,reverse=True)
    for patch in patches[1:]:
        if len(patch)>len(patches[0])*.25:continue
        rows,cols=map(np.array,zip(*patch));points=at[rows,cols];points=points[~np.isnan(points[:,0])]
        if not len(points):continue
        c=points.mean(0)
        if abs(c[0])<.054 and c[1]<ey+.045 and c[2]>ez-.09:mask[rows,cols]=NONE
def scalp(at,meta):
    """Above the hairline, behind the ears and at the temples."""
    _,ey,ez=meta['eye'];x,y,z=at[...,0],at[...,1],at[...,2]
    # The hairline comes down to the temples on a curve; a corner there reads as a cap.
    t=np.clip((np.abs(x)-.018)/.05,0,1)
    return (y>ey+.072-.056*t*t*t)|((z<ez-.125)&(y>ey-.045))
def fair(mask,at,meta,head):
    """Scalp that was taken for skin."""
    mask[(mask==SKIN)&head&scalp(at,meta)]=HAIR

def pad(mask,at,meta,head,steps=6):
    """Where two islands meet on the crown the mask stops short of the edge, which leaves a line of the old
    colour through a dyed parting. Close it, and carry the labels on past the edge."""
    bare=np.isnan(at[...,0])&head;mask[bare&((mask==SKIN)|(mask==HAIR))]=NONE
    def grown(g):
        n=g.copy();n[1:]|=g[:-1];n[:-1]|=g[1:];n[:,1:]|=g[:,:-1];n[:,:-1]|=g[:,1:]
        return n
    # Only the rim of the scalp, as far as it reaches, so that a second run finds it the same.
    gap=head&~bare&grown(grown(grown(bare)))&scalp(at,meta)
    while (new:=gap&(mask==NONE)&grown(mask==HAIR)).any():mask[new]=HAIR
    # Only hair is carried over on the head itself: skin there would be "fair" scalp the next time round.
    for _ in range(steps):
        for label in(HAIR,SKIN):mask[bare&(mask==NONE)&grown(mask==label)]=label
def feather(mask,top,ears,wide=9):
    """Ramp the hair's red into the skin along hairlines and temples, so a dye fades in there.
    Every pixel stays on its own side of the half-way value, so the mask reads as before."""
    def away(which):
        d=np.full(mask.shape,wide);seen=which.copy()
        for i in range(1,wide):
            g=seen.copy();g[1:]|=seen[:-1];g[:-1]|=seen[1:];g[:,1:]|=seen[:,:-1];g[:,:-1]|=seen[:,1:]
            d[g&~seen]=i;seen=g
        # A few steps are enough once the picture is filtered, and they pack far smaller than a smooth ramp.
        return np.ceil(d/wide*4)/4
    out=CODE[mask].copy();hair=mask==HAIR;skin=mask==SKIN
    out[...,0][hair]=np.round(128+(top-128)*away(skin))[hair]
    out[...,0][skin]=np.round(127*(1-away(hair)))[skin]
    out[...,0][skin&ears]=0
    return out
# Rule-cut scalps. How much dye their thickest hair takes, of 255: clipped hair lets the skin through.
THICK={'f01':255,'m16':250}
def unprint(atlas,poly):
    """Paint cloth over a bright print, leaving everything else in the box."""
    a=np.array(atlas).astype(np.float32);inside=area(atlas.size,poly,1)
    ink=inside&(a[...,0]>a[...,1]*1.35+12)&(a[...,2]>a[...,1]*1.35+12)
    if ink.sum()<40:return False
    ink=np.array(Image.fromarray(ink.astype(np.uint8)*255).filter(ImageFilter.MaxFilter(5)))>0
    ring=inside&~ink&(a.max(-1)<90)
    a[ink]=np.median(a[ring],0)+np.random.default_rng(1).normal(0,2.5,(ink.sum(),1))
    atlas.paste(Image.fromarray(a.clip(0,255).astype(np.uint8)))
    return True
def mirror(atlas,poly,middle):
    """Replace a patch with its mirror image across a garment's middle line."""
    xs=[x for x,_ in poly];ys=[y for _,y in poly];x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
    src=atlas.crop((2*middle-x1,y0,2*middle-x0,y1)).transpose(Image.FLIP_LEFT_RIGHT)
    diff=np.abs(np.array(src).astype(int)-np.array(atlas.crop((x0,y0,x1,y1))).astype(int))
    if np.percentile(diff,98)<40:return False
    atlas.paste(src,(x0,y0))
    return True

def repair(path,name):
    text,meta,raw,image=read(path)
    colour=image('color');small=image('mask')
    w,h=small.size;cols=colour.width//1024;k=w/colour.width
    mask=np.abs(np.array(small)[:,:,None,:].astype(int)-CODE[None,None].astype(int)).sum(-1).argmin(-1).astype(np.uint8)
    before=mask.copy();texture=retoned=False
    head=np.zeros(mask.shape,bool);head[:,w//cols:2*w//cols]=True
    at=positions(meta,raw,w,h)
    for rule in RULES.get(name,[]):
        kind=rule[0]
        if kind=='paint':mask[area((w,h),rule[2],k)&(mask!=NONE)]=rule[1]
        elif kind=='swap':mask[area((w,h),rule[3],k)&(mask==rule[1])]=rule[2]
        elif kind=='fair':fair(mask,at,meta,head)
        elif kind=='dark':
            c=np.array(colour.resize((w,h),Image.LANCZOS))
            mask[area((w,h),rule[1],k)&(mask==SKIN)&(c.max(-1)<70)]=HAIR
        elif kind=='white':
            c=np.array(colour.resize((w,h),Image.LANCZOS)).astype(int)
            mask[area((w,h),rule[1],k)&((mask==SHIRT)|(mask==SKIN))&(c.max(-1)>135)&(c.max(-1)-c.min(-1)<48)]=NONE
        elif kind=='unprint':texture|=unprint(colour,rule[1])
        elif kind=='mirror':texture|=mirror(colour,rule[1],rule[2])
    face_hair(mask,at,meta,head)
    # A cap is unmarked on purpose, and a headscarf shows no hair.
    if name not in('m17','sec','f06'):pad(mask,at,meta,head)
    data=lambda im,**o:(lambda b:(im.save(b,'WEBP',method=6,**o),'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
    _,ey,_=meta['eye']
    out=feather(mask,THICK.get(name,255),head&(np.abs(at[...,0])>.071)&(at[...,1]>ey-.065)&(at[...,1]<ey+.008))
    changed=int((out!=np.array(small)).any(-1).sum())
    if changed:text=re.sub(r'mask:"data:image/webp;base64,[^"]+"',lambda _:'mask:"'+data(Image.fromarray(out),lossless=True)+'"',text,count=1)
    # A dye is shaded against the hair's own colour, so that has to follow a scalp put back among the hair.
    if name in THICK:
        srgb=np.array(colour.resize((w,h),Image.LANCZOS))/255.;linear=np.where(srgb<=.04045,srgb/12.92,((srgb+.055)/1.055)**2.4)
        tone=[round(float(x),4) for x in np.median(linear[mask==HAIR],0)]
        if tone!=meta['base']['hair']:
            text=re.sub(r'"hair":\[[^\]]*\]',lambda _:'"hair":'+json.dumps(tone,separators=(',',':')),text,count=1);retoned=True
    # A second lossy pass loses a little, so it is a gentle one.
    if texture:text=re.sub(r'color:"data:image/webp;base64,[^"]+"',lambda _:'color:"'+data(colour,quality=88)+'"',text,count=1)
    if changed or texture or retoned:open(path,'w').write(text)
    print(name,'mask pixels changed',changed,'texture repainted' if texture else '','hair colour updated' if retoned else '','KB',len(text)//1024,flush=True)

if __name__=='__main__':
    import glob,os
    for n in sys.argv[2:] or sorted(os.path.basename(p)[2:-3] for p in glob.glob(sys.argv[1]+'/b_*.js')):
        repair(f'{sys.argv[1]}/b_{n}.js',n)
