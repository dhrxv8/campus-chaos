# Turn dumped parts into one compact game model. pack.py outdir spec.json name dest
import numpy as np,json,sys,glob,os,base64,io
from PIL import Image,ImageDraw,ImageFilter,ImageChops
src,spec,name,dest=sys.argv[1:5];spec=json.load(open(spec));A=spec['assets'];P='packs/*/*/'
bl=json.load(open(src+'/bones.json'));V=lambda p:np.array([p[0],p[2],-p[1]])
H={k:V(v[0]) for k,v in bl.items()};T={k:V(v[1]) for k,v in bl.items()}
u=lambda v:v/np.linalg.norm(v)
def frame(d,h):  # rotation taking down->d and -X->h
    d=u(d);h=u(h-d*np.dot(h,d));y=-d;x=-h;z=np.cross(x,y);return np.stack([x,y,z],1)
B=[];I=np.eye(3)
def bone(n,parent,pos,R=I):B.append(dict(n=n,p=parent,pos=np.array(pos,float),R=R));return n
bone('hips',None,(H['thigh_l']+H['thigh_r'])/2);bone('spine','hips',H['spine_01']);bone('chest','spine',H['spine_03'])
bone('neck','chest',H['neck_01']);bone('head','neck',H['head'])
G={'Root':'hips','pelvis':'hips','spine_01':'spine','spine_02':'spine','spine_03':'chest','neck_01':'neck','head':'head'}
for s,k in (('_l','1'),('_r','-1')):
    ua=T['upperarm'+s]-H['upperarm'+s];la=T['lowerarm'+s]-H['lowerarm'+s];h=u(np.cross(ua,la))
    bone('clavicle'+k,'chest',H['clavicle'+s])
    bone('shoulder'+k,'clavicle'+k,H['upperarm'+s],frame(ua,h));bone('elbow'+k,'shoulder'+k,H['lowerarm'+s],frame(la,h))
    hd=T['middle_01'+s]-H['hand'+s];bone('wrist'+k,'elbow'+k,H['hand'+s],frame(hd,h))
    kn=(H['index_01'+s]-H['pinky_01'+s]);sg=1 if s=='_l' else -1
    fd=T['middle_01'+s]-H['middle_01'+s];ax=u(kn)*1
    # fingers curl about the knuckle line: canonical Z
    def fr(d):
        d=u(d);z=u(ax-d*np.dot(ax,d));y=-d;x=np.cross(y,z);return np.stack([x,y,z],1)
    bone('fingers'+k,'wrist'+k,(H['index_01'+s]+H['middle_01'+s]+H['ring_01'+s]+H['pinky_01'+s])/4,fr(fd))
    bone('tips'+k,'fingers'+k,(H['index_02'+s]+H['middle_02'+s]+H['ring_02'+s]+H['pinky_02'+s])/4,fr(T['middle_02'+s]-H['middle_02'+s]))
    bone('thumb'+k,'wrist'+k,H['thumb_01'+s])
    th=T['thigh'+s]-H['thigh'+s];ca=T['calf'+s]-H['calf'+s];X=np.array([-1.,0,0])
    bone('hip'+k,'hips',H['thigh'+s],frame(th,X));bone('knee'+k,'hip'+k,H['calf'+s],frame(ca,X))
    bone('ankle'+k,'knee'+k,H['foot'+s]);bone('toe'+k,'ankle'+k,H['ball'+s])
    G.update({'clavicle'+s:'clavicle'+k,'upperarm'+s:'shoulder'+k,'lowerarm'+s:'elbow'+k,'hand'+s:'wrist'+k,'thigh'+s:'hip'+k,'calf'+s:'knee'+k,'foot'+s:'ankle'+k,'ball'+s:'toe'+k})
    for f in('index','middle','ring','pinky'):G[f+'_01'+s]='fingers'+k;G[f+'_02'+s]=G[f+'_03'+s]='tips'+k
    for j in'123':G[f'thumb_0{j}'+s]='thumb'+k
ix={b['n']:i for i,b in enumerate(B)}
for b in B:
    q=B[ix[b['p']]] if b['p'] else None
    b['off']=q['R'].T@(b['pos']-q['pos']) if q else b['pos']
    b['world']=(B[ix[b['p']]]['world']+b['off']) if q else b['off']
# ---- atlases
N=2048;atlas=Image.new('RGB',(N,N),(128,128,128));nrm=Image.new('RGB',(N//2,N//2),(128,128,255));cut=Image.new('RGBA',(1024,1024),(0,0,0,0))
def f1(pat):
    g=glob.glob(P+pat);assert g,pat;return g[0]
def load(p,mode='RGB'):return Image.open(p).convert(mode)
skin=load(f1(spec['skin']+'/*diffuse*.png'))if glob.glob(P+spec['skin']+'/*diffuse*.png') else load([p for p in glob.glob(P+spec['skin']+'/*.png')][0])
tiles={}  # part -> list of (u0,v0top,u1,v1top, x,y,w,h) in atlas px
def place(im,rect,xy,wh,to=atlas):
    W,H_=im.size;c=im.crop([int(rect[0]*W),int(rect[1]*H_),int(rect[2]*W),int(rect[3]*H_)]).resize(wh,Image.LANCZOS);to.paste(c,xy);return (*rect,*xy,*wh)
tiles['body']=[place(skin,(.63,.17,1,.858),(0,0),(760,1408)),place(skin,(.75,.858,.935,1),(768,0),(256,256)),place(skin,(.352,.795,.752,1),(768,260),(640,328)),place(skin,(.225,.03,.535,.2),(768,592),(640,340)),place(skin,(0,0,1,1),(768,936),(320,320))]
def neutral(im,box=None):
    a=np.asarray(im).astype(np.float32);l=a@np.array([.3,.59,.11]);return l
cl=[c for c in(A['Clothes'] if isinstance(A['Clothes'],list) else [A['Clothes']])]
suit=[c for c in cl if not c.startswith('shoes')][0];shoe=[c for c in cl if c.startswith('shoes')][0]
d=load(f1(f'{suit}/*_diffuse.png'));ao=load(f1(f'{suit}/*_ao.png'),'L').resize(d.size)
a=np.asarray(d).astype(np.float32);print('suit',d.size)
top=int(d.size[1]*spec.get('split',.412));shirt=np.zeros(a.shape[:2],bool);shirt[:top]=True;shirt[:,int(d.size[0]*.735):]=True
nm=load(f1(f'{suit}/*_normal.png')).resize(d.size)
# Cloth is repainted: weave, seams from the normal map, own print. Removes the stock logo.
rng=np.random.default_rng(4);weave=rng.normal(0,1,a.shape[:2]).astype(np.float32);weave=np.asarray(Image.fromarray((weave*20+128).clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7))).astype(np.float32)-128
aon=np.asarray(ao).astype(np.float32)/255
sh=(205+weave*.9)*(.45+.55*aon)
a[shirt]=np.repeat(sh[...,None],3,2)[shirt]
pt=~shirt;a[pt]=(a*(.5+.5*aon[...,None])*np.array(spec.get('pants',[1,1,1])))[pt]
d=Image.fromarray(a.clip(0,255).astype(np.uint8))
tiles[suit]=[place(d,(0,0,1,1),(0,1408+0),(640,640))] if False else [place(d,(0,0,1,1),(1024+64,936+0),(960,1112))]
nrm.paste(nm.resize((480,556),Image.LANCZOS),(544,468))
sd=load(f1(f'{shoe}/*_diffuse.png'));tiles[shoe]=[place(sd,(0,0,1,1),(0,1412),(636,636))]
ey=load(f1(f"materials/{spec.get('eyes','brown')}_eye.png"));tiles['low-poly']=[place(ey,(0,0,1,1),(1412,260),(330,330))]
def cutplace(p,xy,wh,tint=None):
    im=load(p,'RGBA');im=im.resize(wh,Image.LANCZOS)
    r=np.asarray(im).astype(np.float32);l=r[...,:3]@np.array([.3,.59,.11]);op=r[...,3]>40;m=np.percentile(l[op],92) if op.any() else 255
    l=(l/m*230).clip(0,255);im=Image.fromarray(np.dstack([l,l,l,r[...,3]]).astype(np.uint8));cut.paste(im,xy);return (0,0,1,1,*xy,*wh)
hair=A['Hair'];hp=[p for p in glob.glob(P+hair+'/*.png')if'normal'not in p and 'ao' not in p][0]
tiles[hair]=[cutplace(hp,(0,0),(1024,768))]
brow=A['Eyebrows'];lash=A['Eyelashes'];tiles[brow]=[cutplace(f1(brow+'/*.png'),(0,772),(512,248))];tiles[lash]=[cutplace(f1(lash+'/*.png'),(516,772),(504,248))]
# ---- merge
out={}
def build(names,size):
    P_,N_,U_,J_,W_,C_,X_=[],[],[],[],[],[],[];base=0
    for n in names:
        z=np.load(f'{src}/{n}.npz');co=z['co'][:,[0,2,1]]*[1,1,-1];no=z['n'][:,[0,2,1]]*[1,1,-1]
        w=np.zeros((len(co),len(B)),np.float32)
        for i,g in enumerate(z['groups']):w[:,ix[G[str(g)]]]+=z['W'][:,i]
        if n in(hair,brow,lash,'low-poly'):w[:]=0;w[:,ix['head']]=1
        tri=z['tri'];lv=z['lv'];uv=z['uv'];key={};ids=np.empty(len(lv),int);vs=[];uu=[];cc=[]
        # tile per triangle
        tl=tiles[n]
        for t in tri:
            c=uv[t].mean(0);cu,cv=c[0]%1.0001,1-c[1]
            r=next((q for q in tl if q[0]<=cu<=q[2] and q[1]<=cv<=q[3] and all(q[0]-.02<=uv[l][0]<=q[2]+.02 and q[1]-.02<=1-uv[l][1]<=q[3]+.02 for l in t)),tl[-1])
            for l in t:
                k=(lv[l],round(float(uv[l][0]),5),round(float(uv[l][1]),5),r[4],r[5])
                if k not in key:
                    key[k]=len(vs);vs.append(lv[l]);uu.append(((r[4]+(uv[l][0]-r[0])/(r[2]-r[0])*r[6])/size,(r[5]+(1-uv[l][1]-r[1])/(r[3]-r[1])*r[7])/size))
                    c=0
                    if n==suit:
                        q=1-uv[l][1];c=1 if (q<spec.get('split',.412) or uv[l][0]>.735) else 5
                    elif n=='body':c=2
                    elif n==shoe:c=3
                    elif n in(hair,brow,lash):c=4
                    cc.append(c)
                ids[l]=key[k]
        P_.append(co[vs]);N_.append(no[vs]);U_.append(np.array(uu));C_.append(np.array(cc));X_.append(ids[tri].reshape(-1)+base);base+=len(vs)
        o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True);J_.append(o[vs]);W_.append(ww[vs])
        print(n,len(vs),len(tri))
    return [np.concatenate(x) for x in(P_,N_,U_,J_,W_,C_,X_)]
bins=[];meta={'bones':[[b['n'],ix[b['p']] if b['p'] else -1,*[round(float(x),5) for x in b['off']],*[round(float(x),5) for x in b['pos']],*[round(float(x),6) for x in b['R'].T.reshape(-1)]] for b in B],'parts':[]}
def add(a):
    b=a.tobytes();o=sum(map(len,bins));bins.append(b+b'\0'*(-len(b)%4));return [o,len(a.reshape(-1))]
for kind,names,size in(('body',['body','low-poly',suit,shoe],N),('cut',[hair,brow,lash],1024)):
    p,n,uv,j,w,c,x=build(names,size)
    wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1)
    meta['parts'].append(dict(kind=kind,count=len(p),pos=add(np.round(p/2*32767).astype('<i2')),nor=add(np.round(n*127).astype('i1')),uv=add(np.round(uv.clip(0,1)*65535).astype('<u2')),ji=add(j.astype('u1')),jw=add(wq.astype('u1')),tint=add(c.astype('u1')),ix=add(x.astype('<u2'))))
def web(im,q,**k):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6,**k);return b.getvalue()
im=[web(atlas,82),web(nrm,80),web(cut,80,alpha_quality=80)]
print('KB bin',len(b''.join(bins))//1024,'img',[len(i)//1024 for i in im])
atlas.save('work/atlas.jpg',quality=80)
e=lambda b:base64.b64encode(b).decode()
os.makedirs(dest,exist_ok=True)
open(f'{dest}/{name}.js','w').write('// Generated by tools/people. MakeHuman core assets, CC0.\nexport default {meta:'+json.dumps(meta,separators=(',',':'))+',bin:"'+e(b''.join(bins))+'",color:"data:image/webp;base64,'+e(im[0])+'",normal:"data:image/webp;base64,'+e(im[1])+'",cut:"data:image/webp;base64,'+e(im[2])+'"}\n')
