# One Microsoft Rocketbox avatar (MIT) into one compact game body.
#   python rocketbox.py <rocketbox repo> <dest dir> [name ...]     needs bpy, numpy, pillow
# The repo is read as data only. Per body: client/three/people/b_<name>.js with
#   three levels of detail, a colour atlas (body left, head right), a half-size normal map,
#   a mask saying which pixels are shirt, trousers, shoes, skin and hair, and the hair cards.
import sys,os,json,base64,io,glob
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import bpy
from repaint import repair

# name: (folder, sex, options). Options repair what the automatic mask gets wrong.
A='Adults/';P='Professions/'
BODIES={
 'm04':(A+'Male_Adult_04','m',{}),'m01':(A+'Male_Adult_01','m',{}),'sm04':(P+'Sports_Male_04','m',{}),
 'f12':(A+'Female_Adult_12','f',{}),
 # The pink jacket's darker folds pass for skin, so its panels are marked as shirt by hand.
 'f05':(A+'Female_Adult_05','f',{'plain':True,'paint':[('SHIRT',[(343,26),(686,26),(686,415),(343,415)]),('SHIRT',[(343,415),(438,415),(438,768),(343,768)]),('SHIRT',[(582,415),(686,415),(686,768),(582,768)]),('SHIRT',[(20,292),(394,292),(394,512),(20,512)]),('SHIRT',[(625,292),(1009,292),(1009,512),(625,512)])]}),
 'm17':(A+'Male_Adult_17','m',{'cover':[([(528,504),(580,504),(580,535),(528,535)],(15,16,19))]}),
 'm03':(A+'Male_Adult_03','m',{}),
 'm06':(A+'Male_Adult_06','m',{}),'m09':(A+'Male_Adult_09','m',{'cover':[([(450,545),(600,545),(600,690),(450,690)],None),([(550,805),(635,805),(635,852),(550,852)],None)]}),'m10':(A+'Male_Adult_10','m',{}),
 'm12':(A+'Male_Adult_12','m',{}),'m16':(A+'Male_Adult_16','m',{}),'m18':(A+'Male_Adult_18','m',{}),
 'm20':(A+'Male_Adult_20','m',{}),
 'f01':(A+'Female_Adult_01','f',{}),'f03':(A+'Female_Adult_03','f',{}),'f06':(A+'Female_Adult_06','f',{'nohair':True,'covered':True}),
 'f08':(A+'Female_Adult_08','f',{}),'bf01':(P+'Business_Female_01','f',{}),'md01':(P+'Medical_Female_01','f',{}),
 'fp02':(A+'Female_Party_02','f',{'quality':48}),'sf02':(P+'Sports_Female_02','f',{}),
 'sec':(P+'Security_Male_01','m',{}),
}
EYE,SOLID,CARD=0,1,2
BASIS=np.array([[1,0,0],[0,0,1],[0,-1,0.]])  # Z up, facing -Y  ->  Y up, facing +Z
unit=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def frame(y,x):
    y=unit(y);x=unit(x-y*(x*y).sum());return np.stack([x,y,np.cross(x,y)],1)
def frame_z(y,z):
    y=unit(y);z=unit(z-y*(z*y).sum());return np.stack([np.cross(y,z),y,z],1)

# ---------------------------------------------------------------- read with Blender
def read(repo,folder):
    d=f'{repo}/Assets/Avatars/{folder}';name=os.path.basename(folder)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=f'{d}/Export/{name}_facial.fbx',use_anim=False)
    rig=next(o for o in bpy.data.objects if o.type=='ARMATURE')
    mesh=next(o for o in bpy.data.objects if o.type=='MESH')
    W=np.array(rig.matrix_world);B={}
    for b in rig.data.bones:
        m=W@np.array(b.matrix_local);B[b.name[6:]]=(BASIS@unit(m[:3,:3].T).T,BASIS@m[:3,3])
    return mesh,B
def skeleton(B):
    """The game's bones, resting with straight arms and identity rotations (see people.js)."""
    at=lambda n:B[n][1]
    def limb(a,b,flex):  # game axes (-Y along, X hinge) in the source bone's frame, as motion.py does
        R=B[a][0];along=unit(R.T@(at(b)-at(a)));assert abs(along[0])>.99,(a,along)
        return R@frame(-along,np.array([0,0,-1.])*flex)
    out=[];I=np.eye(3)
    def bone(n,parent,pos,R=I):out.append(dict(n=n,p=parent,pos=np.array(pos,float),R=R))
    bone('hips',None,(at('L Thigh')+at('R Thigh'))/2);bone('spine','hips',at('Spine'));bone('chest','spine',at('Spine2'))
    bone('neck','chest',at('Neck'));bone('head','neck',at('Head'))
    for s,k in(('L ','1'),('R ','-1')):
        bone('clavicle'+k,'chest',at(s+'Clavicle'))
        bone('shoulder'+k,'clavicle'+k,at(s+'UpperArm'),limb(s+'UpperArm',s+'Forearm',-1))
        bone('elbow'+k,'shoulder'+k,at(s+'Forearm'),limb(s+'Forearm',s+'Hand',-1))
        bases=[at(f'{s}Finger{i}') for i in '1234'];mids=[at(f'{s}Finger{i}1') for i in '1234'];ends=[at(f'{s}Finger{i}2') for i in '1234']
        across=at(s+'Finger1')-at(s+'Finger4')
        bone('wrist'+k,'elbow'+k,at(s+'Hand'),frame_z(at(s+'Hand')-(at(s+'Finger2')+at(s+'Finger3'))/2,across))
        bone('fingers'+k,'wrist'+k,np.mean(bases,0),frame_z(np.mean(bases,0)-np.mean(mids,0),across))
        bone('tips'+k,'fingers'+k,np.mean(mids,0),frame_z(np.mean(mids,0)-np.mean(ends,0),across))
        bone('thumb'+k,'wrist'+k,at(s+'Finger0'))
        bone('hip'+k,'hips',at(s+'Thigh'),limb(s+'Thigh',s+'Calf',1))
        bone('knee'+k,'hip'+k,at(s+'Calf'),limb(s+'Calf',s+'Foot',1))
        bone('ankle'+k,'knee'+k,at(s+'Foot'));bone('toe'+k,'ankle'+k,at(s+'Toe0'))
    ix={b['n']:i for i,b in enumerate(out)}
    for b in out:
        q=out[ix[b['p']]] if b['p'] else None
        b['off']=q['R'].T@(b['pos']-q['pos']) if q else b['pos']
    return out,ix
def bone_of(src):
    """Which game bone a Rocketbox bone's skin follows."""
    n=src[6:];s={'L ':'1','R ':'-1'}.get(n[:2])
    if n=='Pelvis':return 'hips'
    if n in('Spine','Spine1'):return 'spine'
    if n=='Spine2':return 'chest'
    if n=='Neck':return 'neck'
    if not s:return 'head'  # the face has its own bones
    n=n[2:]
    plain={'Clavicle':'clavicle','UpperArm':'shoulder','Forearm':'elbow','Hand':'wrist','Thigh':'hip','Calf':'knee','Foot':'ankle','Toe0':'toe'}
    if n in plain:return plain[n]+s
    assert n.startswith('Finger'),n
    if n[6]=='0':return 'thumb'+s
    return ('fingers' if len(n)==7 else 'tips')+s

def dump(obj,ix):
    """Corners of a mesh as arrays in game axes: vertex, position, normal, uv, material, weights."""
    m=obj.data;m.calc_loop_triangles();M=np.array(obj.matrix_world)
    co=np.array([v.co for v in m.vertices])@M[:3,:3].T+M[:3,3];co=co@BASIS.T
    w=np.zeros((len(co),len(ix)))
    groups=[ix[bone_of(g.name)] for g in obj.vertex_groups]
    for i,v in enumerate(m.vertices):
        for g in v.groups:w[i,groups[g.group]]+=g.weight
    w/=np.maximum(w.sum(1,keepdims=True),1e-9)
    R=unit(M[:3,:3].T).T
    uv=m.uv_layers[0].data;cn=m.corner_normals
    names=[x.name.split('_')[-1] for x in m.materials]  # body, head, opacity
    loops=np.array([t.loops for t in m.loop_triangles])
    vert=np.array([[m.loops[l].vertex_index for l in t] for t in loops])
    uvs=np.array([[uv[l].uv[:] for l in t] for t in loops])
    nor=np.array([[cn[l].vector[:] for l in t] for t in loops])@R.T@BASIS.T
    mat=np.array([names[t.material_index] for t in m.loop_triangles])
    return dict(co=co,w=w,tri=vert,uv=uvs,nor=unit(nor),mat=mat)
def reduced(obj,keep_cards,target,cards):
    """A lighter copy: the solid mesh and the hair cards are thinned apart, so cards survive."""
    out=[]
    for solid in(True,False):
        c=obj.copy();c.data=obj.data.copy();bpy.context.scene.collection.objects.link(c);c.shape_key_clear()
        import bmesh
        bm=bmesh.new();bm.from_mesh(c.data)
        gone=[f for f in bm.faces if c.data.materials[f.material_index].name.endswith('opacity')==solid]
        bmesh.ops.delete(bm,geom=gone,context='FACES')
        bmesh.ops.triangulate(bm,faces=bm.faces[:]);n=len(bm.faces);bm.to_mesh(c.data);bm.free()
        want=target if solid else cards
        if n>want:
            mod=c.modifiers.new('d','DECIMATE');mod.ratio=want/n;mod.use_collapse_triangulate=True
            for o in bpy.context.selected_objects:o.select_set(False)
            bpy.context.view_layer.objects.active=c;c.select_set(True)
            bpy.ops.object.modifier_apply(modifier=mod.name)
        if len(c.data.polygons):out.append(c)
    return out

# ---------------------------------------------------------------- pictures
def tga(repo,folder,what):
    g=glob.glob(f'{repo}/Assets/Avatars/{folder}/Textures/*_{what}.tga')
    return Image.open(g[0]) if g else None
def raster(size,tris,values):
    """Paint per-corner values over UV triangles. Returns (h,w,n) and the covered pixels."""
    n=values.shape[2];out=np.zeros((size,size,n),np.float32);done=np.zeros((size,size),bool)
    for t,v in zip(tris*size,values):
        lo=np.maximum(np.floor(t.min(0)-1).astype(int),0);hi=np.minimum(np.ceil(t.max(0)+1).astype(int),size-1)
        if (hi<lo).any():continue
        gx,gy=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5)
        (ax,ay),(bx,by),(cx,cy)=t;d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
        if abs(d)<1e-9:continue
        a=((by-cy)*(gx-cx)+(cx-bx)*(gy-cy))/d;b=((cy-ay)*(gx-cx)+(ax-cx)*(gy-cy))/d;c=1-a-b
        inside=(a>=-.02)&(b>=-.02)&(c>=-.02)
        px=gx[inside].astype(int);py=gy[inside].astype(int)
        out[py,px]=a[inside,None]*v[0]+b[inside,None]*v[1]+c[inside,None]*v[2];done[py,px]=True
    return out,done
def bleed(im,done,steps=8):
    """Grow painted pixels outwards so mipmaps never pull in the background, then flatten the rest."""
    a=np.asarray(im).astype(np.float32);done=done.copy()
    for _ in range(steps):
        for ax,d in((0,1),(0,-1),(1,1),(1,-1)):
            s=np.roll(done,d,ax)&~done
            a[s]=np.roll(a,d,ax)[s];done|=s
    a[~done]=a[done].mean(0)
    return Image.fromarray(a.clip(0,255).astype(np.uint8))
def islands(mesh,which):
    """Connected pieces of the unwrapped body: triangles joined by a shared texture point."""
    sel=np.nonzero(mesh['mat']==which)[0];parent={}
    def find(a):
        while parent.setdefault(a,a)!=a:parent[a]=parent[parent[a]];a=parent[a]
        return a
    keys=[[(v,*np.round(u,4)) for v,u in zip(mesh['tri'][t],mesh['uv'][t])] for t in sel]
    for k in keys:
        for x in k[1:]:parent[find(x)]=find(k[0])
    groups={}
    for t,k in zip(sel,keys):groups.setdefault(find(k[0]),[]).append(t)
    return list(groups.values())
NONE,SHIRT,TROUSERS,SHOES,SKIN,HAIR=range(6)
CODE=np.array([(0,0,0),(255,0,0),(0,255,0),(255,255,0),(0,0,255),(255,0,255)],np.uint8)
def chroma(a):
    a=a.astype(np.float32)+4;s=a.sum(-1,keepdims=True);return (a/s)[...,:2],s[...,0]/3
def masks(mesh,ix,skel,body,head,opts,hairref):
    """Which pixels of each half are what. Pieces of cloth are judged whole, skin pixel by pixel."""
    names=[b['n'] for b in skel];pos={b['n']:b['pos'] for b in skel}
    hips=pos['hips'][1];ankle=pos['ankle1'][1]
    co,w,tri=mesh['co'],mesh['w'],mesh['tri']
    part=lambda *p:np.isin(np.arange(len(names)),[i for i,n in enumerate(names) if n.rstrip('-1') in p])
    arm=w[:,part('shoulder','elbow','wrist','fingers','tips','thumb')].sum(1)
    hand=w[:,part('wrist','fingers','tips','thumb')].sum(1)
    foot=w[:,part('ankle','toe')].sum(1)
    legs=w[:,part('hip','knee','ankle','toe')].sum(1)
    uvs=lambda sel:np.c_[mesh['uv'][sel][...,0].reshape(-1),1-mesh['uv'][sel][...,1].reshape(-1)].reshape(-1,3,2)
    size=1024
    # Skin colour, measured on the face: the front of the head around the nose and cheeks.
    ey=pos['head'][1]+.07
    hsel=np.nonzero(mesh['mat']=='head')[0]
    c3=co[tri[hsel]];front=(c3[...,1].mean(1)>ey-.07)&(c3[...,1].mean(1)<ey+.01)&(c3[...,2].mean(1)>co[tri[hsel]][...,2].max()-.045)&(np.abs(c3[...,0].mean(1))<.05)
    px=(uvs(hsel[front]).mean(1)*size).astype(int).clip(0,size-1)
    ref=np.median(np.asarray(head)[px[:,1],px[:,0]],0);rc,rl=chroma(ref)
    def skinlike(im,tol=.046):
        c,l=chroma(np.asarray(im));return (np.linalg.norm(c-rc,axis=-1)<tol)&(l>rl*.45)&(l<rl*1.9)
    # ---- body half
    out=np.zeros((size,size),np.uint8);covered=np.zeros((size,size),bool);skin=skinlike(body)
    for isl in islands(mesh,'body'):
        v=tri[isl].reshape(-1);y=co[v,1]
        if hand[v].mean()>.5:kind=SKIN
        elif foot[v].mean()>.6 and y.max()<ankle+.16:kind=SHOES
        elif arm[v].mean()>.45:kind=SHIRT
        elif y.mean()<hips-.02 and legs[v].mean()>.35:kind=TROUSERS
        elif y.mean()<ankle+.08:kind=SHOES
        else:kind=SHIRT
        m,done=raster(size,uvs(isl),np.ones((len(isl),3,1),np.float32));covered|=done
        out[done]=kind
        if kind in(SHIRT,TROUSERS):
            bare=done&skin&np.asarray(Image.fromarray((skin*255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))).astype(bool)
            if not opts.get('covered'):out[bare]=SKIN  # a garment of skin colour says so itself
    bodymask,bodydone=out,covered
    # ---- head half: hair where the skull's texture is hair coloured, skin elsewhere
    m,done=raster(size,uvs(hsel),co[tri[hsel]].astype(np.float32))
    a=np.asarray(head);c,l=chroma(a);skin=(np.linalg.norm(c-rc,axis=-1)<.05)&(l>rl*.55)
    face=(m[...,2]>m[done][:,2].max()-.07)&(m[...,1]<ey+.035)&(np.abs(m[...,0])<.062)
    hairy=done&~skin&~face&(m[...,1]>pos['head'][1]-.06)
    if hairref is not None:
        # Fair hair is skin coloured: nearer the strands' own colour than the cheeks' also counts.
        f=a.astype(np.float32);near=np.linalg.norm(f-hairref,axis=-1)<np.linalg.norm(f-ref,axis=-1)*.85
        hairy|=done&near&~face&(m[...,1]>ey-.02)
    for isl in islands(mesh,'head'):  # teeth, tongue and the lining of the mouth and eyes are inside
        v=tri[isl].reshape(-1);c3=co[v].mean(0)
        if abs(c3[0])<.04 and c3[1]<ey+.03 and c3[2]>pos['head'][2]+.02:
            inside=raster(size,uvs(isl),np.ones((len(isl),3,1),np.float32))[1]
            if inside.sum()<done.sum()*.15:hairy&=~inside
    if opts.get('nohair'):hairy[:]=False
    head_out=np.where(done,SKIN,NONE).astype(np.uint8);head_out[hairy]=HAIR
    clean=lambda x:np.asarray(Image.fromarray(x).filter(ImageFilter.ModeFilter(5)))
    mask=np.concatenate([clean(bodymask),clean(head_out)],1)
    return mask,bodydone,done,ref
def edits(mask,opts):
    """Hand repairs: {kind: [polygons in atlas pixels of a 2048 x 1024 sheet]}."""
    im=Image.fromarray(mask);d=ImageDraw.Draw(im)
    k=im.height/1024
    for kind,poly in opts.get('paint',[]):
        d.polygon([(x*k,y*k) for x,y in poly],fill=[NONE,SHIRT,TROUSERS,SHOES,SKIN,HAIR].index(globals()[kind]))
    return np.array(im)

# ---------------------------------------------------------------- pack
class Bin:
    def __init__(s):s.b=[];s.n=0
    def add(s,a):
        b=a.tobytes();o=s.n;b+=b'\0'*(-len(b)%4);s.b.append(b);s.n+=len(b);return [o,int(a.size)]
    def text(s):return base64.b64encode(b''.join(s.b)).decode()
def data(im,fmt,**k):
    b=io.BytesIO();im.save(b,fmt,**k);return f'data:image/{fmt.lower()};base64,'+base64.b64encode(b.getvalue()).decode()
def vertices(meshes,eyes):
    """Split at texture seams and hard edges. Returns arrays and the source vertex of each."""
    keys={};src=[];uu=[];nn=[];ww=[];co=[];tint=[];solid=[];cards=[]
    for k,m in enumerate(meshes):
        for t in range(len(m['tri'])):
            mat=m['mat'][t];ids=[]
            for c in range(3):
                v=m['tri'][t,c];u,vv=m['uv'][t,c];n=m['nor'][t,c]
                key=(k,v,round(float(u),4),round(float(vv),4),mat=='head',mat=='opacity',*np.round(n*4).astype(int))
                i=keys.get(key)
                if i is None:
                    i=keys[key]=len(src);src.append(v);co.append(m['co'][v]);nn.append(n);ww.append(m['w'][v])
                    kind=CARD if mat=='opacity' else EYE if eyes(m,v) else SOLID
                    tint.append(kind)
                    u=min(max(float(u),0),1);vv=1-min(max(float(vv),0),1)
                    # Sheets sit side by side: body, head and, for a uniform, its equipment.
                    cols=3 if (m['mat']=='equipment').any() or eyes.cols==3 else 2
                    uu.append((u,vv) if mat=='opacity' else ((u+{'head':1,'equipment':2}.get(mat,0))/cols,vv))
                ids.append(i)
            (cards if mat=='opacity' else solid).append(ids)
    return dict(co=np.array(co),n=np.array(nn),uv=np.array(uu),w=np.array(ww),tint=np.array(tint),src=np.array(src),
                solid=np.array(solid,int).reshape(-1,3),cards=np.array(cards,int).reshape(-1,3))
def store(B,q,morph=None):
    assert len(q['co'])<65536
    o=np.argsort(-q['w'],1)[:,:4];w=np.take_along_axis(q['w'],o,1);w/=w.sum(1,keepdims=True)
    wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1)
    part=dict(count=len(q['co']),pos=B.add(np.round(q['co']/2*32767).astype('<i2')),nor=B.add(np.round(q['n']*127).astype('i1')),
              uv=B.add(np.round(q['uv']*65535).astype('<u2')),ji=B.add(o.astype('u1')),jw=B.add(wq.astype('u1')),tint=B.add(q['tint'].astype('u1')),
              # Solid triangles first, then the hair cards, which are drawn two-sided and cut out.
              ix=B.add(np.concatenate([q['solid'],q['cards']]).astype('<u2')),solid=int(q['solid'].size))
    if morph:
        part['morph']={}
        for k,d in morph.items():
            d=d[q['src']];i=np.nonzero(np.abs(d).max(1)>2e-4)[0];sc=float(np.abs(d).max()) or 1
            part['morph'][k]=dict(ids=B.add(i.astype('<u2')),d=B.add(np.round(d[i]/sc*127).astype('i1')),s=round(sc,5))
    return part

def shapes(obj):
    keys=obj.data.shape_keys.key_blocks;M=np.array(obj.matrix_world)[:3,:3]
    def get(n):
        k=np.empty(len(keys[0].data)*3);keys[n].data.foreach_get('co',k);return k.reshape(-1,3)
    base=get('Basis')
    d=lambda n:(get(n)-base)@M.T@BASIS.T
    blink=d('AU_45_Blink');talk=d('AK_25_JawOpen')
    smile=d('AU_12_LipCornerPuller')*.85+d('AU_06_CheekRaiser')*.4
    brow=d('AU_01_InnerBrowRaiser')*.7+d('AU_02_OuterBrowRaiser')*.6
    x=d('AU_61_EyesTurnLeft');y=d('AU_63_EyesUp')
    return dict(blink=blink,talk=talk,smile=smile,brow=brow,lookX=x,lookY=y)

def build(repo,name,dest):
    folder,sex,opts=BODIES[name]
    obj,src=read(repo,folder);skel,ix=skeleton(src)
    full=dump(obj,ix)
    morph=shapes(obj)
    # Vertices that belong to the eyeballs: they follow the eye bones in the source.
    ball=np.zeros(len(full['co']),bool)
    eyeg={g.index for g in obj.vertex_groups if g.name[6:] in('LEye','REye')}
    for i,v in enumerate(obj.data.vertices):
        if sum(g.weight for g in v.groups if g.group in eyeg)>.6:ball[i]=True
    assert ball.sum()>20,'no eyeballs'
    # AU eye turns are a full glance. Keep them as unit moves of the iris: 1 = 10 mm.
    for k in('lookX','lookY'):
        top=np.linalg.norm(morph[k][ball],axis=1).max();morph[k]*=.010/max(top,1e-6)
    parts={}
    B=Bin()
    eyes=lambda m,v:m is full and bool(ball[v])
    gear=tga(repo,folder,'equipment_color')
    eyes.cols=3 if gear else 2
    near=vertices([full],eyes)
    # Hair cards are lit as one round head of hair, not as the flat strips they are.
    crown=(src['LEye'][1]+src['REye'][1])/2+[0,.02,-.085]
    def round_off(q):
        c=np.unique(q['cards']);q['n'][c]=unit(unit(q['co'][c]-crown)*.75+q['n'][c]*.25)
        return q
    parts['body']=store(B,round_off(near),morph)
    for kind,solid,cards in(('mid',1700,300),('lod',420,90)):
        lo=[dump(o,ix) for o in reduced(obj,True,solid,cards)]
        parts[kind]=store(B,round_off(vertices(lo,eyes)))
        for o in list(bpy.context.scene.collection.objects):
            if o is not obj and o.type=='MESH':bpy.data.objects.remove(o)
    # ---- pictures
    body=tga(repo,folder,'body_color').convert('RGB').resize((1024,1024),Image.LANCZOS)
    head=tga(repo,folder,'head_color').convert('RGB').resize((1024,1024),Image.LANCZOS)
    cut=tga(repo,folder,'opacity_color');hairref=None
    if cut is not None:
        small=np.asarray(cut.convert('RGBA').resize((256,256))).astype(np.float32);strands=small[...,3]>200
        if strands.sum()>100:hairref=np.median(small[strands][:,:3],0)
    mask,bd,hd,ref=masks(full,ix,skel,body,head,opts,hairref)
    mask=edits(mask,opts)
    body=bleed(body,bd);head=bleed(head,hd)
    sheets=[('body_normal',bd),('head_normal',hd)]
    atlas=Image.new('RGB',(1024*eyes.cols,1024));atlas.paste(body,(0,0));atlas.paste(head,(1024,0))
    if gear:
        eq=full['mat']=='equipment'
        done=raster(1024,np.c_[full['uv'][eq][...,0].reshape(-1),1-full['uv'][eq][...,1].reshape(-1)].reshape(-1,3,2),np.ones((eq.sum(),3,1),np.float32))[1]
        atlas.paste(bleed(gear.convert('RGB').resize((1024,1024),Image.LANCZOS),done),(2048,0))
        mask=np.concatenate([mask,np.zeros((1024,1024),np.uint8)],1);sheets.append(('equipment_normal',done))
    for poly,col in opts.get('cover',[]):  # paint over anything that reads as a brand or flag
        retouch(atlas,poly,col)
    norm=Image.new('RGB',(512*eyes.cols,512))
    for i,(w,done) in enumerate(sheets):
        im=tga(repo,folder,w).convert('RGB').resize((512,512),Image.LANCZOS)
        small=np.asarray(Image.fromarray(done.astype(np.uint8)*255).resize((512,512))).astype(bool)
        norm.paste(bleed(im,small,4),(i*512,0))
    cutdata=None
    if cut is not None and len(near['cards']):
        cut=cut.convert('RGBA').resize((512,512),Image.LANCZOS)
        a=np.asarray(cut).copy();rgb=bleed(Image.fromarray(a[...,:3]),a[...,3]>20,12)
        cutdata=data(Image.fromarray(np.dstack([np.asarray(rgb),a[...,3]])),'WEBP',quality=80,alpha_quality=85,method=6)
    # ---- what shaders and gear need to know
    rgb=np.asarray(atlas.resize((512*eyes.cols,512))).astype(np.float32)/255
    lin=np.where(rgb<=.04045,rgb/12.92,((rgb+.055)/1.055)**2.4)
    base={}
    for k,n in((SHIRT,'shirt'),(TROUSERS,'trousers'),(SHOES,'shoes'),(HAIR,'hair')):
        s=mask[::2,::2]==k
        base[n]=[round(float(x),4) for x in np.median(lin[s],0)] if s.sum()>50 else [.1,.1,.1]
    co=full['co'];pos={b['n']:b['pos'] for b in skel}
    eyec=co[ball&(co[:,0]>0)]
    headv=np.zeros(len(co),bool);headv[np.unique(full['tri'][full['mat']!='body'])]=True
    headv&=full['w'][:,ix['head']]>.5
    meta=dict(name=name,sex=sex,base=base,plain=opts.get('plain',False),
        bones=[[b['n'],ix[b['p']] if b['p'] else -1,*[round(float(x),5) for x in b['off']],*[round(float(x),5) for x in b['pos']],*[round(float(x),6) for x in b['R'].T.reshape(-1)]] for b in skel],
        eye=[round(float(x),4) for x in(eyec[:,0].mean(),eyec[:,1].mean(),eyec[:,2].max())],
        height=round(float(co[:,1].max()),4),
        shell=shell(co[headv],eyec[:,1].mean()),parts=parts)
    mk=Image.fromarray(CODE[mask[::2,::2]])
    text=(f'// Generated by tools/people/rocketbox.py from Microsoft Rocketbox {os.path.basename(folder)}, MIT: see ROCKETBOX-LICENSE.md.\n'
          f'export default {{meta:{json.dumps(meta,separators=(",",":"))},bin:"{B.text()}",'
          f'color:"{data(atlas,"WEBP",quality=opts.get("quality",74),method=6)}",normal:"{data(norm,"WEBP",quality=72,method=6)}",'
          f'mask:"{data(mk,"WEBP",lossless=True,method=6)}",cut:{json.dumps(cutdata)}}}\n')
    open(f'{dest}/b_{name}.js','w').write(text)
    repair(f'{dest}/b_{name}.js',name)
    os.makedirs('review',exist_ok=True);atlas.save(f'review/{name}-atlas.jpg');Image.fromarray(CODE[mask]).save(f'review/{name}-mask.png')
    print(name,'KB',len(text)//1024,'bin',B.n//1024,'tris',[int((parts[k]['ix'][1])//3) for k in('body','mid','lod')],'verts',[parts[k]['count'] for k in('body','mid','lod')],flush=True)

def retouch(atlas,poly,col):
    """Fill a polygon (atlas pixels) with the surrounding cloth's own tone and grain."""
    m=Image.new('L',atlas.size,0);ImageDraw.Draw(m).polygon([tuple(p) for p in poly],fill=255)
    a=np.asarray(atlas).astype(np.float32);inside=np.asarray(m)>0
    ring=np.asarray(m.filter(ImageFilter.MaxFilter(15)))>0;ring&=~inside
    tone=np.array(col if col else np.median(a[ring],0),np.float32)
    rng=np.random.default_rng(1);a[inside]=tone+rng.normal(0,3,(inside.sum(),1))
    soft=m.filter(ImageFilter.GaussianBlur(2))
    atlas.paste(Image.fromarray(a.clip(0,255).astype(np.uint8)),(0,0),soft)

def shell(p,ey):
    """The head's outline for hats and glasses: furthest radius by height and bearing, metres."""
    top=float(p[:,1].max());cz=float((p[:,2].max()+p[:,2].min())/2) if len(p) else 0
    up=p[p[:,1]>ey]
    cz=float((up[:,2].max()+up[:,2].min())/2)
    H,A=8,16;r=np.zeros((H,A))
    h=np.clip(((p[:,1]-(ey-.06))/(top-(ey-.06))*(H-1)),0,H-1)
    a=(np.arctan2(p[:,0],p[:,2]-cz)/(2*np.pi)*A)%A
    rad=np.hypot(p[:,0],p[:,2]-cz)
    for i in range(H):
        for j in range(A):
            s=(np.abs(h-i)<.8)&(np.minimum(np.abs(a-j),A-np.abs(a-j))<.8)
            r[i,j]=rad[s].max() if s.any() else 0
    return dict(y0=round(float(ey-.06),4),y1=round(top,4),z=round(cz,4),r=[int(round(float(x)*1000)) for x in r.reshape(-1)])

if __name__=='__main__':
    repo,dest=sys.argv[1:3]
    for n in sys.argv[3:] or BODIES:build(repo,n,dest)
