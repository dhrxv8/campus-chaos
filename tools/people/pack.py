# Turn dumped parts into one compact game model. pack.py outdir spec.json name dest
import numpy as np,json,sys,glob,os,base64,io
from PIL import Image,ImageDraw,ImageFilter,ImageChops
from PIL import ImageFont
src,spec,name,dest=sys.argv[1:5];spec=json.load(open(spec));A=spec['assets'];P='packs/*/*/';HAIR=bool(spec.get('hair'))
bl=json.load(open(src+'/bones.json'))
K=1 if HAIR else spec['tall']/np.load(src+'/body.npz')['co'][:,2].max()  # final height in metres
TOON=spec.get('toon')
V=lambda p:warp(np.array([[p[0],p[2],-p[1]]])*K)[0]
# ---- The animated-film shape: one smooth bend of space that every part, bone and expression goes through.
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
if TOON:
    g3=lambda p:np.array([p[0],p[2],-p[1]])*K
    f_=np.load(src+'/face.npz')['co'][:13380]@np.array([[1,0,0],[0,0,-1],[0,1,0]])*K
    ey_=np.load(src+'/low-poly.npz')['co']@np.array([[1,0,0],[0,0,-1],[0,1,0]])*K
    side=[ey_[ey_[:,0]*k>0] for k in(1,-1)];EC=[];ER=[]
    for q in side:
        a_=np.c_[2*q,np.ones(len(q))];sol=np.linalg.lstsq(a_,(q**2).sum(1),rcond=None)[0];EC.append(sol[:3]);ER.append(np.sqrt(sol[3]+(sol[:3]**2).sum()))
    EC=np.array(EC);ER=np.mean(ER);piv=g3(bl['head'][0]);fr_=f_[(np.abs(f_[:,0])<.012)&(f_[:,1]>piv[1])&(f_[:,1]<EC[0,1])];tip=fr_[fr_[:,2].argmax()]
    t_=dict(dict(head=1.3,wide=1.04,eye=1.42,apart=.004,nose=.72,jaw=.9,cheek=.004,lift=.012,mouth=1.08,shoulder=.026,limb=.86,tall=1.,chin=.92,long=0),**(TOON if isinstance(TOON,dict) else {}))
    print('eyes',EC.round(4).tolist(),round(ER,4),'nose',tip.round(4),'head bone',piv.round(4))
def warp(p):
    if not TOON:return p
    p=np.array(p,float);t=t_;o=p.copy()
    ec=EC.mean(0);ec[0]=0
    # Features first, in the natural head's own size.
    d=o-tip+[0,0,.012];w=np.exp(-((d/[.017,.02,.02])**2).sum(1))[:,None];p+=d*(t['nose']-1)*w+np.array([0,.0025,-.003])*w
    low=1-sm(ec[1]-.095,ec[1]-.045,o[:,1]);headw=sm(-.03,.02,(o[:,1]-piv[1])+.45*(o[:,2]-piv[2]))
    p[:,0]*=1+(t['jaw']-1)*low*headw
    for k,c in zip((1,-1),EC):
        cz=c+[k*.008,-.036,-.004];e=np.exp(-(((o-cz)/[.022,.017,.03])**2).sum(1))[:,None];p+=e*np.array([k*.8,.1,.6])*t['cheek']
        q=o-c;r=np.linalg.norm(q/[1.15,1,1.2],axis=1);w=(1-sm(ER*1.0,ER*3.1,r))[:,None]*(1-.85*np.exp(-((o-tip+[0,.004,.004])/[.016,.022,.03])**2 @ np.ones(3)))[:,None];p+=w*(q*(np.array([1,t['tall'],1])*t['eye']-1)+np.array([k*t['apart'],0,-.0045]))
    p[:,1]-=t['long']*headw*(1-sm(tip[1]-.004,ec[1]-.006,o[:,1]))
    p[:,1]+=low*headw*(tip[1]-.02-p[:,1])*(1-t['chin'])
    my=tip[1]-.03;w=np.exp(-(((o-[0,my,tip[2]-.012])/[.036,.014,.03])**2).sum(1));p[:,0]*=1+(t['mouth']-1)*w
    # Then the whole head grows from the top of the neck.
    q=p-piv;p=p+headw[:,None]*(q*(np.array([t['head']*t['wide'],t['head'],t['head']])-1)+np.array([0,t['lift'],0]))
    # Softer, narrower shoulders.
    x=np.abs(o[:,0]);p[:,0]-=np.sign(o[:,0])*sm(.06,.17,x)*t['shoulder']
    for k in(1,-1): # slimmer legs around the line from hip to ankle
        a_=[g3(bl[n+('_l' if k>0 else '_r')][0]) for n in('foot','calf','thigh')];y=o[:,1]
        cx=np.interp(y,[a[1] for a in a_],[a[0] for a in a_]);cz=np.interp(y,[a[1] for a in a_],[a[2] for a in a_]);w=(o[:,0]*k>0)*sm(.10,.24,y)*(1-sm(a_[2][1]-.16,a_[2][1]+.02,y))*(1-sm(.11,.15,np.abs(o[:,0]-cx)))
        q=1+(t['limb']-1)*w;p[:,0]=cx+(p[:,0]-cx)*q;p[:,2]=cz+(p[:,2]-cz)*q
    return p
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
# ---- shared helpers
Raw=lambda a,k=1:np.asarray(a)[:,[0,2,1]]*[k,k,-k]
Zup=lambda a,k=1:warp(Raw(a,k))
def f1(pat):
    g=glob.glob(P+pat);assert g,pat;return g[0]
def load(p,mode='RGB'):return Image.open(p).convert(mode)
def picture(n):
    d=os.path.dirname(f1(n+'/*.mhmat'))
    for l in open(glob.glob(d+'/*.mhmat')[0],errors='ignore'):
        if l.lower().startswith('diffusetexture'):return os.path.join(d,os.path.basename(l.split(None,1)[1].strip()))
def grey(p,wh,hi=230):
    im=load(p,'RGBA').resize(wh,Image.LANCZOS);r=np.asarray(im).astype(np.float32);l=r[...,:3]@np.array([.3,.59,.11]);op=r[...,3]>40;m=np.percentile(l[op],92) if op.any() else 255
    l=(l/max(m,1)*hi).clip(0,255);return Image.fromarray(np.dstack([l,l,l,r[...,3]]).astype(np.uint8))
STY=['short01','culturalibre_hair_02','culturalibre_hair_01','afro01','rehmanpolanski_hair_bun_brown','ponytail01','toigo_blunt_bob','long01']
BROW=['eyebrow001','eyebrow002','eyebrow006','eyebrow009','eyebrow010','eyebrow011'];LASH=['eyelashes01','eyelashes02','eyelashes03','eyelashes04']
SW,SH=2048,1024
sheet={n:(i%4*512,i//4*384,512,384) for i,n in enumerate(STY)};sheet.update({n:(i*204,768,204,256) for i,n in enumerate(BROW+LASH)})
bins=[]
def add(a):
    b=a.tobytes();o=sum(map(len,bins));bins.append(b+b'\0'*(-len(b)%4));return [o,len(a.reshape(-1))]
def web(im,q,**k):
    b=io.BytesIO();im.save(b,'WEBP',quality=q,method=6,**k);return b.getvalue()
e=lambda b:base64.b64encode(b).decode()
def normals(co,t):
    n=np.zeros_like(co);f=np.cross(co[t[:,1]]-co[t[:,0]],co[t[:,2]]-co[t[:,0]])
    # Vertices that only differ by a texture seam share one smooth normal.
    _,same=np.unique(co.round(5),axis=0,return_inverse=True);same=same.reshape(-1);m=np.zeros((same.max()+1,3))
    for i in range(3):np.add.at(m,same[t[:,i]],f)
    n=m[same];return n/np.maximum(np.linalg.norm(n,axis=1),1e-9)[:,None]
def gather(n,tl,size,slot,tag=''):
    """One part: vertices split at texture seams, atlas coordinates, tint slot per vertex."""
    tag=tag if os.path.exists(f'{src}/{tag}{n}.npz') else '';z=np.load(f'{src}/{tag}{n}.npz');co=Zup(z['co'],K);no=normals(co,z['lv'][z['tri']]) if TOON else Raw(z['n']);w=np.zeros((len(co),len(B)),np.float32)
    for i,g in enumerate(z['groups']):w[:,ix[G[str(g)]]]+=z['W'][:,i]
    if n in STY+BROW+LASH or n=='low-poly' or 'hair' in n or 'teeth' in n:w[:]=0;w[:,ix['head']]=1
    if TOON and (n in(suit,topn) or n==shoe):
        # Spread each joint's bend over more cloth, so sleeves and knees fold in curves.
        t=z['lv'][z['tri']];_,same=np.unique(co.round(4),axis=0,return_inverse=True);same=same.reshape(-1);m=same.max()+1;e_=np.unique(np.sort(np.r_[same[t[:,:2]],same[t[:,1:]],same[t[:,[0,2]]]],1),axis=0)
        X=np.zeros((m,w.shape[1]));X[same]=w;d_=np.bincount(e_.reshape(-1),minlength=m)[:,None]
        for _ in range({suit:5,topn:9,shoe:0}[n] if not tag else {suit:2,topn:3,shoe:0}[n]):
            S=np.zeros_like(X);np.add.at(S,e_[:,0],X[e_[:,1]]);np.add.at(S,e_[:,1],X[e_[:,0]]);X=X*.4+.6*S/np.maximum(d_,1)
        w=X[same].astype(np.float32)
    tri=z['tri'];lv=z['lv'];uv=z['uv'];key={};ids=np.zeros(len(lv),int);vs=[];uu=[];cc=[]
    if n==suit and spec.get('layout')=='suit': # its own shoes give way to the modelled pair
        c_=uv[tri].mean(1);tri=tri[~((c_[:,0]>.725)&(1-c_[:,1]>.462)&(1-c_[:,1]<.725))]
    for t in tri:
        q=[(uv[l][0],1-uv[l][1]) for l in t];r=next((a for a in tl if all(a[0]-.003<=u<=a[2]+.003 and a[1]-.003<=v<=a[3]+.003 for u,v in q)),tl[-1]);c=slot(sum(u for u,_ in q)/3,sum(v for _,v in q)/3)
        for l,(u_,v_) in zip(t,q):
            k=(lv[l],round(float(u_),5),round(float(v_),5),r[4],r[5],c)
            if k not in key:
                key[k]=len(vs);vs.append(lv[l]);cc.append(c);uu.append(((r[4]+(u_-r[0])/(r[2]-r[0])*r[6])/size[0],(r[5]+(v_-r[1])/(r[3]-r[1])*r[7])/size[1]))
            ids[l]=key[k]
    o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=np.maximum(ww.sum(1,keepdims=True),1e-6)
    print(tag+n,len(vs),len(tri));return co[vs],no[vs],np.array(uu),o[vs],ww[vs],np.array(cc),ids[tri].reshape(-1),(z['ao'][vs] if 'ao' in z else np.full(len(vs),-1.))
def near(a,b,k=1):
    # Nearest row of b for each row of a, in slices so memory stays small.
    out=[];ds=[]
    for i in range(0,len(a),400):
        d=((a[i:i+400,None]-b[None])**2).sum(2);j=d.argmin(1);out.append(j);ds.append(np.sqrt(d[np.arange(len(j)),j]))
    return np.concatenate(out),np.concatenate(ds)
def store(kind,ps,scalp=None,morph=None):
    base=0;X=[]
    for q in ps:X.append(q[6]+base);base+=len(q[0])
    p,n,uv,j,w,c=[np.concatenate([q[i] for q in ps]) for i in range(6)];x=np.concatenate(X);assert base<65536
    wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1)
    m=dict(kind=kind,count=len(p),pos=add(np.round(p/2*32767).astype('<i2')),nor=add(np.round(n*127).clip(-127,127).astype('i1')),uv=add(np.round(uv.clip(0,1)*65535).astype('<u2')),ji=add(j.astype('u1')),jw=add(wq.astype('u1')),tint=add(c.astype('u1')),ix=add(x.astype('<u2')))
    if TOON:
        s_=np.concatenate([q[7] for q in ps])
        if s_.min()<0:s_=SHADE[near(p,SHADE[:,:3])[0],3]
        else:globals()['SHADE']=np.c_[p,s_]
        m['shade']=add(np.round(s_.clip(0,1)*255).astype('u1'))
    if scalp is not None:m['scalp']=add(np.round(scalp*255).astype('u1'))
    if morph:
        m['morph']={}
        for k,d in morph.items():
            i=np.nonzero(np.abs(d).max(1)>1e-4)[0];sc=float(np.abs(d).max()) or 1;m['morph'][k]=dict(ids=add(i.astype('<u2')),d=add(np.round(d[i]/sc*127).astype('i1')),s=round(sc,5))
    return m
N0=np.load('work/hair/face.npz') if os.path.exists('work/hair/face.npz') else None
def crown(co):  # scalp and temples of the base mesh, in game axes
    return co
if HAIR:
    img=Image.new('RGBA',(SW,SH),(60,60,60,0));meta=dict(styles=[])
    base=Zup(np.load(src+'/face.npz')['co'])
    for n in STY:
        x,y,w,h=sheet[n];img.paste(grey(picture(n),(w,h)),(x,y));q=gather(n,[(0,0,1,1,x+1,y+1,w-2,h-2)],(SW,SH),lambda u,v:4)
        p=q[0];d=np.zeros_like(q[4]);jj=np.zeros_like(q[3])
        # Hair that hangs below the jaw follows the neck and chest so turning the head does not swing it through them.
        yy=p[:,1]-H['head'][1];fall=np.clip((.02-yy)/.16,0,1);d[:,0]=1-fall;d[:,1]=fall;jj[:,0]=ix['head'];jj[:,1]=ix['chest']
        meta['styles'].append(dict(name=n,**store('hair',[(*q[:3],jj,d,*q[5:])])))
    for n in BROW+LASH:
        x,y,w,h=sheet[n];img.paste(grey(f1(n+'/*.png'),(w,h)),(x,y))
    pic=web(img,72,alpha_quality=75);print('hair KB',sum(map(len,bins))//1024,len(pic)//1024);img.convert('RGB').save('work/hair.jpg')
    open(f'{dest}/{name}.js','w').write('// Generated by tools/people. MakeHuman community hair, CC0.\nexport default {meta:'+json.dumps(meta,separators=(',',':'))+',bin:"'+e(b''.join(bins))+'",cut:"data:image/webp;base64,'+e(pic)+'"}\n');sys.exit()
# ---- one person: atlases
N=2048;atlas=Image.new('RGB',(N,N),(128,128,128));nrm=Image.new('RGB',(N//2,N//2),(128,128,255));tiles={}
def place(im,rect,xy,wh,bump=None):
    W,H_=im.size;cr=lambda i,s:i.crop([int(rect[0]*i.size[0]),int(rect[1]*i.size[1]),int(rect[2]*i.size[0]),int(rect[3]*i.size[1])]).resize(s,Image.LANCZOS)
    atlas.paste(cr(im,wh),xy)
    if bump:nrm.paste(cr(bump,(wh[0]//2,wh[1]//2)),(xy[0]//2,xy[1]//2))
    return (*rect,*xy,*wh)
skin=load(picture(spec['skin']));sk=np.asarray(skin).astype(np.float32)/255
sz=sk.shape[0];patch=sk[int(.2*sz):int(.8*sz):8,int(.68*sz):int(.95*sz):8].reshape(-1,3);lin=np.median(np.where(patch<=.04045,patch/12.92,((patch+.055)/1.055)**2.4),0)
def paint():
    # Smooth painted skin: an even tone, crisp lips taken from the photo's mask, blush placed on the modelled face.
    from scipy.interpolate import LinearNDInterpolator as Lin
    n=1024;im=np.asarray(skin.resize((n,n),Image.LANCZOS)).astype(np.float32)/255;soft=np.asarray(skin.resize((n,n),Image.LANCZOS).filter(ImageFilter.GaussianBlur(26))).astype(np.float32)/255
    tone_=np.median(patch,0);out=np.broadcast_to(tone_,im.shape).copy()
    z=np.load(src+'/body.npz');P_=Raw(z['co'],K);uv=z['uv'];lv=z['lv'];q=P_[lv];keep=q[:,1]>piv[1]-.03
    u,i=np.unique(uv[keep].round(5),axis=0,return_index=True);at=Lin(np.c_[u[:,0],1-u[:,1]],q[keep][i])
    gx,gy=np.meshgrid((np.arange(n)+.5)/n,(np.arange(n)+.5)/n);pos=at(gx,gy);ok=~np.isnan(pos[...,0]);pos=np.nan_to_num(pos,nan=9)
    blob=lambda c,r:np.exp(-(((pos-c)/r)**2).sum(2))*ok
    e=EC.mean(0);red=np.array([1.0,.72,.70]);deep=np.array([.86,.70,.68]);mix=lambda o,c,a:o*(1-a[...,None]*(1-c))
    for k,c in zip((1,-1),EC):
        out=mix(out,red,.42*blob(c+[k*.018,-.029,0],[.02,.015,.04]));out=mix(out,red,.5*blob([k*.07,c[1]-.012,piv[2]+.0],[.02,.035,.03]))
        out=mix(out,deep,.5*blob(c+[0,.012,.008],[.022,.008,.03]))
    out=mix(out,red,.45*blob(tip,[.012,.01,.014]))
    hue=im[...,0]/(im[...,1]+.02);base_=np.median(patch[:,0])/(np.median(patch[:,1])+.02);lip=np.clip((hue/base_-1.07)/.12,0,1)*(np.abs(pos[...,0])<.034)*(np.abs(pos[...,1]-(tip[1]-.032))<.022)*(pos[...,2]>tip[2]-.045)*ok
    lip=np.asarray(Image.fromarray((lip*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32)/255
    out=out*(1-lip[...,None])+lip[...,None]*(tone_*np.array([.94,.55,.56]))
    print('lip share',lip.mean()*1e3);Image.fromarray((out.clip(0,1)*255).astype(np.uint8)).save('work/skin.png');return Image.open('work/skin.png').convert('RGB').resize(skin.size,Image.BICUBIC)
if TOON:skin=paint()
tiles['body']=[place(skin,(.63,.17,1,.858),(0,0),(760,1408)),place(skin,(.75,.858,.935,1),(768,0),(256,256)),place(skin,(.352,.795,.752,1),(768,260),(640,328)),place(skin,(.225,.03,.535,.2),(768,592),(640,340)),place(skin,(0,0,1,1),(768,936),(320,320))]
cl=A['Clothes'];suit=next(c for c in cl if not c.startswith('shoes'));topn=suit+'_top';hastop=os.path.exists(f'{src}/{topn}.npz');shoe=next(c for c in cl if c.startswith('shoes'))
d=load(f1(f'{suit}/*_diffuse.png'));S_=d.size;ao=np.asarray(load(glob.glob(P+f'{suit}/*_ao.png')[0],'L').resize(S_)).astype(np.float32)/255 if glob.glob(P+f'{suit}/*_ao.png') else np.ones(S_[::-1],np.float32);nm=load(f1(f'{suit}/*_normal.png')).resize(S_) if glob.glob(P+f'{suit}/*_normal.png') else Image.new('RGB',S_,(128,128,255))
a=np.asarray(d).astype(np.float32);jacket=spec.get('layout') in('jacket','suit')
rng=np.random.default_rng(4);weave=np.asarray(Image.fromarray((rng.normal(0,20,a.shape[:2])+128).clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.7))).astype(np.float32)-128
uu,vv=np.meshgrid(np.arange(S_[0])/S_[0],np.arange(S_[1])/S_[1])
INNER=[(0,.115,.175,.215),(.575,0,.71,.31),(.775,.24,.96,.565),(.6,.54,.82,.635)]
inside=lambda u,v:any(q[0]<=u<=q[2] and q[1]<=v<=q[3] for q in INNER)
if jacket:pant=(vv>.555)&(uu<.6);inner=np.zeros_like(pant)
else:pant=(vv>.412)&(uu<.735)
lum=a@np.array([.3,.59,.11]);shade=.45+.55*ao
if jacket:
    for q in INNER:inner|=(uu>=q[0])&(uu<=q[2])&(vv>=q[1])&(vv<=q[3])
    j=lum.copy();j[~inner&~pant]*=205/np.percentile(lum[(~inner&~pant)&(lum>25)],60);cloth=(j+weave*.6).clip(0,240);cloth[inner]=((228+weave*.5)*shade)[inner]
else:cloth=(205+weave*.9)*shade
out=np.repeat(cloth[...,None],3,2)
pc=spec['pants'];pl=lum/np.percentile(lum[pant&(lum>25)],70);pl=pl*(1-pc['flat'])+pc['flat']*(1+(lum-np.asarray(Image.fromarray(lum.clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))))/255*1.2)
out[pant]=((pl*shade)[...,None]*np.array(pc['color'])+weave[...,None]*.35)[pant]
if spec.get('layout')=='suit':
    # A formal suit: cloth in one colour, white shirt, and a maroon tie with gold stripes.
    soft_=np.asarray(Image.fromarray(lum.clip(0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32);out=np.array(pc['color'])*(1+(lum-soft_)[...,None]/60)*shade[...,None]+weave[...,None]*.12
    wh=(lum>95);tie=(uu>.35)&(uu<.43)&(vv>.075)&(vv<.19)&(a[...,2]>a[...,0]+6);col=(uu>.32)&(uu<.5)&(vv<.19)&(lum>60);out[wh|col]=(np.array([238,234,224])*shade[...,None])[wh|col]
    out[tie]=np.array([125,21,50]);out[tie&(lum>118)]=np.array([255,192,46])
d=Image.fromarray(out.clip(0,255).astype(np.uint8))
# Original shirt prints. Coloured ink keeps its own colour; only grey cloth takes the outfit tint.
def ink(kind):
    im=Image.new('RGBA',(400,400),(0,0,0,0));g=ImageDraw.Draw(im);F=lambda s:ImageFont.truetype('/System/Library/Fonts/Supplemental/Impact.ttf',s);C=(255,226,160,255);O=(255,170,40,255);T=(90,225,205,255);R=(240,80,60,255)
    t=lambda y,s,x,c:g.text((200,y),s,font=F(x),fill=c,anchor='mm')
    if kind=='moon':g.ellipse((95,40,305,250),fill=C);g.ellipse((150,20,340,210),fill=(0,0,0,0));[g.line((60,y,150-i*14,y),fill=O,width=9) for i,y in enumerate((130,160,190))];t(310,'LUNAR SLIDE',66,O)
    if kind=='social':t(90,'UNDEFEATED',72,(120,20,45,255));t(180,'NAPS',128,(120,20,45,255));t(272,'SINCE FRESHMAN YEAR',38,(120,20,45,255))
    if kind=='rest':t(100,'REST DAY',98,O);g.rectangle((110,190,290,206),fill=C);[g.rounded_rectangle((x,150,x+26,246),6,fill=C) for x in(90,122,252,284)];t(300,'(DAY 41)',58,C)
    if kind=='brain':g.rounded_rectangle((60,60,340,250),16,outline=T,width=9);g.rectangle((60,60,340,100),fill=T);t(150,'BRAIN',56,C);t(210,'NOT RESPONDING',34,C);t(305,'[ WAIT ]',52,T)
    if kind=='brakes':t(100,'NO',120,C);t(215,'BRAKES',112,C);g.line((70,290,330,290),fill=O,width=10);t(325,'(SERIOUSLY)',38,O)
    return im
if spec.get('print'):
    p=ink(spec['print']);wd=int(S_[0]*.125);p=p.resize((wd,wd),Image.LANCZOS);x=int(S_[0]*.557-wd/2);d.paste(p,(x,int(S_[1]*.115)),p)
if jacket:tiles[suit]=[place(d,(0,0,1,1),(1088,936),(960,1112),nm)]
else:
    tiles[suit]=[place(d,(0,.4,.76,1),(1088,1500),(664,548),nm),place(d,(0,0,.735,.42),(1088,936),(960,560),nm),place(d,(.705,0,1,1),(1760,1500),(288,548),nm)]
tiles[topn]=[tiles[suit][1],tiles[suit][2]] if not jacket else tiles[suit]
if TOON and not jacket: # no shirt colour may bleed into the trousers at the edge of their patch
    leg=np.asarray(d).astype(np.float32).copy();leg[~pant]=np.array(pc['color'])*.9;tiles[suit]=[place(Image.fromarray(leg.clip(0,255).astype(np.uint8)),(0,.4,.76,1),(1088,1500),(664,548),nm),*tiles[suit][1:]]
sd=grey(picture(shoe),(1024,1024),235).convert('RGB')
if 'leather' in spec:sd=load(picture(shoe))
tiles[shoe]=[place(sd,(0,0,1,1),(0,1412),(636,636))]
if TOON:
    hn=A['Hair'];tiles[hn]=[place(grey(picture(hn),(1024,1024),225).convert('RGB'),(0,0,1,1),(1416,0),(630,630))]
    white=place(Image.new('RGB',(8,8),(236,232,224)),(0,0,1,1),(1416,640),(64,64));tiles['teeth_base']=[white]
else:tiles['low-poly']=[place(load(f1(f"materials/{spec.get('eyes','brown')}_eye.png")),(0,0,1,1),(1412,260),(330,330))]
brow=A['Eyebrows'];lash=A['Eyelashes']
def suitslot(u,v):
    if spec.get('layout')=='suit':return 5
    if TOON and (v<.412 or u>.735):return 8
    if jacket:return 5 if v>.555 and u<.6 else 6 if inside(u,v) else 1
    return 5 if hastop else 1 if v<.412 or u>.735 else 5
slots={'body':lambda u,v:2,'low-poly':lambda u,v:0,suit:suitslot,shoe:lambda u,v:3,topn:lambda u,v:6 if u>.985 else 1}
if TOON:slots.update({hn:lambda u,v:4,'teeth_base':lambda u,v:7})
face=np.load(src+'/face.npz');base=Zup(face['co'],K);turn=(lambda k:warp(Raw(face['co']+face[k],K))-base) if TOON else (lambda k:Raw(face[k],K))
neutral=Raw(N0['co']);hh=np.load(f'work/hair/{STY[0]}.npz');_,far=near(neutral[:13380],Raw(hh['co']))
eyes=Zup(np.load(src+'/low-poly.npz')['co'],K);E=eyes.mean(0)
def grid(P,ring=True):
    # Triangles over a rows x columns sheet of points.
    r,c=P.shape[:2];t=[]
    for i in range(r-1):
        for j in range(c-(0 if ring else 1)):a,b=i*c+j,i*c+(j+1)%c;t+=[(a,b,a+c),(b,b+c,a+c)]
    return P.reshape(-1,3),np.array(t)
def solid(P,T,slot,uv=(1448/2048,672/2048),shade=1.):
    n=len(P);w=np.zeros((n,4));w[:,0]=1;j=np.zeros((n,4),int);j[:,0]=ix['head'];return P,normals(P,T),np.tile(uv,(n,1)),j,w,np.full(n,slot),T.reshape(-1),np.full(n,shade)
if TOON:
    balls=[];EW=warp(EC);ERW=ER*t_['eye']*t_['head']
    for c in EW:
        th=np.linspace(.0001,2.0,15);ph=np.linspace(0,2*np.pi,26,endpoint=False)
        P=np.array([[c+ERW*np.array([np.sin(a)*np.cos(b),np.sin(a)*np.sin(b),np.cos(a)]) for b in ph] for a in th]);p_,t3=grid(P);t3=t3[:,::1];q=solid(p_,t3,0)
        if (q[1]*(p_-c)).sum()<0:q=solid(p_,t3[:,::-1],0)
        balls.append(q)
body13=base[:13380]
if TOON:
    q_=Raw(face['co'][:13380],K);q_=q_[q_[:,2]>piv[2]];h_=1e-4;J=np.stack([(warp(q_+np.eye(3)[i]*h_)-warp(q_-np.eye(3)[i]*h_))/(2*h_) for i in range(3)],2);dt=np.linalg.det(J);print('least stretch',dt.min().round(3),'at',(q_[dt.argmin()]-tip).round(3),'folded',int((dt<0).sum()))
    meta_cloth=[round(float((c/255)**2.2/.6),4) for c in spec['pants']['color']]
# Fit the shared hair to this skull: least squares between matching scalp points.
sel=np.nonzero((neutral[:13380,1]>neutral[:13380][far<.02][:,1].min())&(neutral[:13380,1]>N0['co'][:13380,2].max()-.17))[0]
Q=np.c_[neutral[sel],np.ones(len(sel))];M,*_=np.linalg.lstsq(Q,base[sel],rcond=None);TOON or print('hair fit mm',np.abs(Q@M-base[sel]).mean()*1000)
sk_=base[sel];up=body13[(body13[:,1]>E[1]+.03)&(np.abs(body13[:,0])<.12)];ear=body13[(np.abs(body13[:,1]-E[1])<.03)&(body13[:,1]>H['head'][1])&(np.abs(body13[:,2]-H['head'][2])<.12)]
temple=body13[(np.abs(body13[:,1]-E[1]-.045)<.012)&(np.abs(body13[:,0])<.12)]
meta={'bones':[[b['n'],ix[b['p']] if b['p'] else -1,*[round(float(x),5) for x in b['off']],*[round(float(x),5) for x in b['pos']],*[round(float(x),6) for x in b['R'].T.reshape(-1)]] for b in B],
 'skin':[round(float(x),4) for x in lin],'fit':[round(float(x),5) for x in M.T.reshape(-1)],
 'head':dict(eye=[round(float(x),4) for x in(np.abs(eyes[:,0]).mean(),E[1],eyes[:,2].max())],top=round(float(up[:,1].max()),4),wide=round(float(np.abs(temple[:,0]).max()),4),front=round(float(temple[:,2].max()),4),back=round(float(temple[:,2].min()),4),ear=round(float(np.abs(ear[:,0]).max()),4)),'parts':[]}
def locks(q):
    # Keep loose strands clear of the eyes.
    p=q[0].copy();y=p[:,1];f=(1-sm(E[1]+.02,E[1]+.075,y))*sm(E[2]-.045,E[2]-.01,p[:,2]);p[:,0]+=np.sign(p[:,0])*f*.03;p[:,2]-=f*.012;return (p,*q[1:])
def bun():
    c=np.array([0,TOP-.004,BACK+.055]);n=np.array([0,.78,-.62]);x=np.array([1.,0,0]);z=np.cross(x,n);R=.05
    th=np.linspace(.02,np.pi*.86,26);ph=np.linspace(0,2*np.pi,60,endpoint=False);rows=[]
    for a in th:
        row=[]
        for b in ph:
            g=(b*5+a*5.2)/(2*np.pi)%1;rg=R*(1+.17*np.sin(np.pi*g)**.7-.06+.03*np.sin(b*2+a*3));row.append(c+rg*(np.sin(a)*(np.cos(b)*x*1.08+np.sin(b)*z)+np.cos(a)*n*.86))
        rows.append(row)
    p_,t3=grid(np.array(rows));q=solid(p_,t3,4)
    if (q[1]*(p_-c)).sum()<0:q=solid(p_,t3[:,::-1],4)
    g=np.array([[(b*5+a*5.2)/(2*np.pi)%1 for b in ph] for a in th]).reshape(-1);q=list(q);q[7]=.35+.65*np.sin(np.pi*g)**.5;q[2]=np.c_[(1416+40+g*120)/2048,np.repeat(np.linspace(.05,.25,26),60)];return tuple(q)
def skull(grow,low=0.):
    # The hairline area of the head itself, for sculpted hair built on top of it.
    y0=E[1]+.028;q=body13[(body13[:,1]>E[1]-.045)&(np.abs(body13[:,0])<.2)];c=np.array([0,(E[1]+body13[:,1].max())/2-.01,(q[:,2].min()+E[2])/2]);return c,q
def curls(k=0,size=1.):
    # Springy curls: overlapping soft balls on a rounded cap (k=0) or a puff at each side (k=1,-1).
    c,q=skull(0);top=body13[:,1].max();wide=np.abs(q[:,0]).max();back=q[:,2].min();out=[]
    if k==0:cen=np.array([0,(E[1]+top)/2+.012,(back+E[2])/2-.022]);rad=np.array([wide*1.06,(top-E[1])*.74,(E[2]-back)*.56]);n=150;ball_=.031*size
    else:cen=np.array([k*(wide*.98),top-.018,cen_z(back)]);rad=np.array([.05,.05,.05])*size;n=46;ball_=.024*size
    i=np.arange(n)+.5;a=np.pi*(1+5**.5)*i;y=1-2*i/n;r=np.sqrt(1-y*y);D=np.c_[r*np.cos(a),y,r*np.sin(a)];rng=np.random.default_rng(3)
    for d in D:
        p0=cen+d*rad
        if k==0 and (d[1]<-.62 or (d[2]>.3 and p0[1]<E[1]+.062) or (p0[2]>E[2]-.05 and p0[1]<E[1]+.05)):continue
        s_=ball_*(.85+.35*rng.random());th=np.linspace(.001,np.pi-.001,8);ph=np.linspace(0,2*np.pi,10,endpoint=False)
        P=np.array([[p0+s_*np.array([np.sin(x)*np.cos(b),np.cos(x),np.sin(x)*np.sin(b)]) for b in ph] for x in th]);p_,t3=grid(P);u_=solid(p_,t3,4)
        if (u_[1]*(p_-p0)).sum()<0:u_=solid(p_,t3[:,::-1],4)
        u_=list(u_);u_[7]=np.clip(.45+.6*((p_-p0)/s_@d),.3,1);u_[2]=np.c_[(1456+rng.random()*300+(p_-p0)[:,0]*600)/2048,np.full(len(p_),.1)+(p_-p0)[:,1]*2];out.append(tuple(u_))
    return out
def cen_z(back):return (back+E[2])/2-.03
def crop(thick=.007):
    # A close, clean haircut: the scalp lifted a little, ending in a soft edge at the hairline.
    t=ix_body;P=Zup(zb['co'],K);f=np.clip(1.6-far[near(P,body13)[0]]/.012,0,1);keep=(f>.02)&(P[:,1]>H['head'][1]);ok=keep[t].all(1)
    use=np.unique(t[ok]);re=np.full(len(P),-1);re[use]=np.arange(len(use));nn=normals(P,t);p_=P[use]+nn[use]*(thick*f[use]**.6-.0015)[:,None]
    u_=list(solid(p_,re[t[ok]],4));u_[2]=np.c_[(1500+(p_[:,2]*900)%400)/2048,np.clip(.05+(TOP_-p_[:,1])*.8,.02,.28)];return tuple(u_)
def upper():
    q=gather('teeth_base',tiles['teeth_base'],(N,N),slots['teeth_base']);y=q[0][:,1];t=q[6].reshape(-1,3);top=np.median(y);t=t[(y[t]>top).all(1)];use=np.unique(t);re=np.full(len(y),-1);re[use]=np.arange(len(use));print('upper teeth',len(use),len(t));u_=np.tile((1448/2048,672/2048),(len(use),1))
    return (q[0][use],q[1][use],u_,q[3][use],q[4][use],q[5][use],re[t].reshape(-1),np.clip(q[7][use],.55,1))
if TOON:
    zb=np.load(src+'/body.npz');lvb=zb['lv'][zb['tri']];ix_body=lvb;TOP_=body13[:,1].max()
    hz=Zup(np.load(f'{src}/{hn}.npz')['co'],K);TOP=hz[:,1].max();BACK=hz[:,2].min()
def hairdo(tag):
    k=t_.get('do','own')
    if k=='curls':return [crop()]+curls()
    if k=='puffs':return [crop()]+curls(1)+curls(-1)
    if k=='crop':return [crop(t_.get('thick',.007))]
    return [locks(gather(hn,tiles[hn],(N,N),slots[hn],tag))]+([bun()] if t_.get('bun') else [])
def full(tag):
    ps=[gather(n,tiles[n],(N,N),slots[n],tag if n!='low-poly' else '') for n in ['body']+([] if TOON else ['low-poly'])+[suit,shoe]+([topn] if hastop else [])]
    if TOON:ps+=balls+hairdo(tag)+([] if tag else [upper()])
    n=len(ps[0][0]);tot=sum(len(q[0]) for q in ps);j,_=near(ps[0][0],body13);scalp=np.zeros(tot);scalp[:n]=np.clip(1.6-far[j]/.012,0,1)*(ps[0][0][:,1]>H['head'][1]);mo={}
    if tag and TOON: # far faces keep the resting smile
        q=ps[0];p_=q[0].copy();p_+=turn('grin')[:13380][j]*.85;ps[0]=(p_,*q[1:])
    if not tag:
        for k in('blink','talk','smile','brow')+(('grin','sad') if TOON else ()):m=np.zeros((tot,3));m[:n]=turn(k)[:13380][j];mo[k]=m
    meta['parts'].append(store('lod' if tag else 'body',ps,scalp,mo))
full('');full('lod_')
def brows():
    z=np.load(f'{src}/{brow}.npz');P0=Raw(z['co'],K);out=[]
    for k in(1,-1):
        q=P0[P0[:,0]*k>0];x=q[:,0]*k;e=np.linspace(x.min(),x.max(),12);m=np.array([q[np.argsort(np.abs(x-v))[:10]].mean(0) for v in e]);m[:,0]=k*e
        for _ in range(2):m[1:-1]=(m[:-2]+m[1:-1]*2+m[2:])/4
        m=warp(m);u01=np.linspace(0,1,12);m[:,1]+=.005+t_.get('kind',.013)*(1-u01)**1.2-.003*u01+.004*np.sin(np.pi*u01);m[:,0]+=k*.004*(1-u01);fat=(.0082*np.sin(np.pi*(u01*.86+.1))**.75*(1-.45*u01)).clip(.0008);rows=[]
        for c,f,u_ in zip(m,fat,u01):
            out_=c-np.array([0,c[1]-.02,m[:,2].min()-.075]);out_[1]=0;out_/=np.linalg.norm(out_)
            rows.append([c+out_*(.0012+.0042*np.cos(a))*min(1,f/.004)+np.array([0,f*(1+.1*np.sin(a*3+u_*20))*np.sin(a)+.004,0]) for a in np.linspace(0,2*np.pi,12,endpoint=False)])
        p_,t3=grid(np.array(rows));q=solid(p_,t3,4)
        if (q[1]*np.repeat(np.array([[k*.3,0,1]]),len(p_),0)*(np.tile(np.cos(np.linspace(0,2*np.pi,12,endpoint=False)),12)[:,None])).sum()<0:q=solid(p_,t3[:,::-1],4)
        out.append(q)
    # Upper lash line: the edge of the open lid, thickening into a small flick at the outer corner.
    f=Raw(face['co'][:13380],K)
    for k,c in zip((1,-1),EC):
        q=f-c;r=np.linalg.norm(q,axis=1);q=q[(r<ER*1.22)&(q[:,2]>ER*.15)];an=np.arctan2(q[:,1],q[:,0]*k);rr=np.hypot(q[:,0],q[:,1]);L=[]
        for a in np.linspace(2.75,.02,13):
            near_=np.nonzero(np.abs(an-a)<.17)[0]
            if len(near_):b=near_[np.argsort(rr[near_])[:3]];L.append(q[b].mean(0)+c)
        L=np.array(L)
        for _ in range(2):L[1:-1]=(L[:-2]+2*L[1:-1]+L[2:])/4
        L=warp(L);ew=warp(c[None])[0];d=L-ew;L=ew+d*1.06;L=np.vstack([L,L[-1]+[k*.006,.005,-.003]]);u01=np.linspace(0,1,len(L));fat=.0011+.0021*u01**1.3;fat[-1]=.0002;rows=[]
        for p0,f_w in zip(L,fat):
            d=p0-ew;d/=np.linalg.norm(d);up=np.array([0,1,0])-d*d[1];up/=np.linalg.norm(up);rows.append([p0+up*f_w*(np.sin(a)+.7)+d*.0016*np.cos(a) for a in np.linspace(0,2*np.pi,8,endpoint=False)])
        p_,t3=grid(np.array(rows));q=solid(p_,t3,4,shade=.3);out.append(q if (q[1]*(p_-p_.reshape(len(L),8,3).mean(1).repeat(8,0))).sum()>0 else solid(p_,t3[:,::-1],4,shade=.3))
    return out
cs=[gather(n,[(0,0,1,1,*sheet[n])],(SW,SH),lambda u,v:4) for n in((lash,) if TOON else (brow,lash))];cs=[(*q[:7],np.ones(len(q[0]))) for q in cs];cp=np.concatenate([q[0] for q in cs]);lids=np.nonzero((np.abs(base[:13380,1]-E[1])<.075)&(base[:13380,2]>E[2]-.05))[0];j,_=near(cp,base[lids])
# Lashes sit on the lids and brows on the forehead, so they borrow the movement of the skin beneath.
TOON or meta['parts'].append(store('cut',cs,None,{k:turn(k)[lids[j]] for k in('blink','brow')}))
if TOON:
    bs=brows();bp=np.concatenate([q[0] for q in bs]);j,_=near(bp,base[lids]);meta['parts'].append(store('brow',bs,None,{k:turn(k)[lids[j]] for k in('blink','brow','sad')}))
    for i_,p_ in enumerate(meta['parts']):p_['toon']=1
    meta['toon']=dict(legs=meta_cloth,eyes=[[round(float(v),5) for v in c] for c in EW],r=round(float(ERW),5),toe=round(float(Zup(np.load(f'{src}/{shoe}.npz')['co'],K)[:,2].max()-.045),4))
im=[web(atlas,80),web(nrm,78)]
print(name,'KB bin',sum(map(len,bins))//1024,'img',[len(i)//1024 for i in im],meta['head']);atlas.resize((1024,1024)).save(f'work/{name}_atlas.jpg',quality=80)
open(f'{dest}/{name}.js','w').write('// Generated by tools/people. MakeHuman core and community assets, CC0.\nexport default {meta:'+json.dumps(meta,separators=(',',':'))+',bin:"'+e(b''.join(bins))+'",color:"data:image/webp;base64,'+e(im[0])+'",normal:"data:image/webp;base64,'+e(im[1])+'"}\n')
