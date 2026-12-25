# Turn dumped parts into one compact game model. pack.py outdir spec.json name dest
import numpy as np,json,sys,glob,os,base64,io
from PIL import Image,ImageDraw,ImageFilter,ImageChops
from PIL import ImageFont
src,spec,name,dest=sys.argv[1:5];spec=json.load(open(spec));A=spec['assets'];P='packs/*/*/';HAIR=bool(spec.get('hair'))
bl=json.load(open(src+'/bones.json'))
K=1 if HAIR else spec['tall']/np.load(src+'/body.npz')['co'][:,2].max()  # final height in metres
V=lambda p:np.array([p[0],p[2],-p[1]])*K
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
Zup=lambda a,k=1:np.asarray(a)[:,[0,2,1]]*[k,k,-k]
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
def gather(n,tl,size,slot,tag=''):
    """One part: vertices split at texture seams, atlas coordinates, tint slot per vertex."""
    z=np.load(f'{src}/{tag}{n}.npz');co=Zup(z['co'],K);no=Zup(z['n']);w=np.zeros((len(co),len(B)),np.float32)
    for i,g in enumerate(z['groups']):w[:,ix[G[str(g)]]]+=z['W'][:,i]
    if n in STY+BROW+LASH or n=='low-poly':w[:]=0;w[:,ix['head']]=1
    tri=z['tri'];lv=z['lv'];uv=z['uv'];key={};ids=np.zeros(len(lv),int);vs=[];uu=[];cc=[]
    for t in tri:
        q=[(uv[l][0],1-uv[l][1]) for l in t];r=next((a for a in tl if all(a[0]-.003<=u<=a[2]+.003 and a[1]-.003<=v<=a[3]+.003 for u,v in q)),tl[-1]);c=slot(sum(u for u,_ in q)/3,sum(v for _,v in q)/3)
        for l,(u_,v_) in zip(t,q):
            k=(lv[l],round(float(u_),5),round(float(v_),5),r[4],r[5],c)
            if k not in key:
                key[k]=len(vs);vs.append(lv[l]);cc.append(c);uu.append(((r[4]+(u_-r[0])/(r[2]-r[0])*r[6])/size[0],(r[5]+(v_-r[1])/(r[3]-r[1])*r[7])/size[1]))
            ids[l]=key[k]
    o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=np.maximum(ww.sum(1,keepdims=True),1e-6)
    print(tag+n,len(vs),len(tri));return co[vs],no[vs],np.array(uu),o[vs],ww[vs],np.array(cc),ids[tri].reshape(-1)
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
tiles['body']=[place(skin,(.63,.17,1,.858),(0,0),(760,1408)),place(skin,(.75,.858,.935,1),(768,0),(256,256)),place(skin,(.352,.795,.752,1),(768,260),(640,328)),place(skin,(.225,.03,.535,.2),(768,592),(640,340)),place(skin,(0,0,1,1),(768,936),(320,320))]
cl=A['Clothes'];suit=next(c for c in cl if not c.startswith('shoes'));topn=suit+'_top';hastop=os.path.exists(f'{src}/{topn}.npz');shoe=next(c for c in cl if c.startswith('shoes'))
d=load(f1(f'{suit}/*_diffuse.png'));S_=d.size;ao=np.asarray(load(f1(f'{suit}/*_ao.png'),'L').resize(S_)).astype(np.float32)/255;nm=load(f1(f'{suit}/*_normal.png')).resize(S_)
a=np.asarray(d).astype(np.float32);jacket=spec.get('layout')=='jacket'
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
sd=grey(picture(shoe),(1024,1024),235).convert('RGB')
if 'leather' in spec:sd=load(picture(shoe))
tiles[shoe]=[place(sd,(0,0,1,1),(0,1412),(636,636))]
tiles['low-poly']=[place(load(f1(f"materials/{spec.get('eyes','brown')}_eye.png")),(0,0,1,1),(1412,260),(330,330))]
brow=A['Eyebrows'];lash=A['Eyelashes']
def suitslot(u,v):
    if jacket:return 5 if v>.555 and u<.6 else 6 if inside(u,v) else 1
    return 5 if hastop else 1 if v<.412 or u>.735 else 5
slots={'body':lambda u,v:2,'low-poly':lambda u,v:0,suit:suitslot,shoe:lambda u,v:3,topn:lambda u,v:6 if u>.985 else 1}
face=np.load(src+'/face.npz');base=Zup(face['co'],K);turn=lambda k:Zup(face[k],K)
neutral=Zup(N0['co']);hh=np.load(f'work/hair/{STY[0]}.npz');_,far=near(neutral[:13380],Zup(hh['co']))
eyes=Zup(np.load(src+'/low-poly.npz')['co'],K);E=eyes.mean(0)
body13=base[:13380]
# Fit the shared hair to this skull: least squares between matching scalp points.
sel=np.nonzero((neutral[:13380,1]>neutral[:13380][far<.02][:,1].min())&(neutral[:13380,1]>N0['co'][:13380,2].max()-.17))[0]
Q=np.c_[neutral[sel],np.ones(len(sel))];M,*_=np.linalg.lstsq(Q,base[sel],rcond=None);print('hair fit mm',np.abs(Q@M-base[sel]).mean()*1000)
sk_=base[sel];up=body13[(body13[:,1]>E[1]+.03)&(np.abs(body13[:,0])<.12)];ear=body13[(np.abs(body13[:,1]-E[1])<.03)&(body13[:,1]>H['head'][1])&(np.abs(body13[:,2]-H['head'][2])<.12)]
temple=body13[(np.abs(body13[:,1]-E[1]-.045)<.012)&(np.abs(body13[:,0])<.12)]
meta={'bones':[[b['n'],ix[b['p']] if b['p'] else -1,*[round(float(x),5) for x in b['off']],*[round(float(x),5) for x in b['pos']],*[round(float(x),6) for x in b['R'].T.reshape(-1)]] for b in B],
 'skin':[round(float(x),4) for x in lin],'fit':[round(float(x),5) for x in M.T.reshape(-1)],
 'head':dict(eye=[round(float(x),4) for x in(np.abs(eyes[:,0]).mean(),E[1],eyes[:,2].max())],top=round(float(up[:,1].max()),4),wide=round(float(np.abs(temple[:,0]).max()),4),front=round(float(temple[:,2].max()),4),back=round(float(temple[:,2].min()),4),ear=round(float(np.abs(ear[:,0]).max()),4)),'parts':[]}
def full(tag):
    ps=[gather(n,tiles[n],(N,N),slots[n],tag if n!='low-poly' else '') for n in ['body','low-poly',suit,shoe]+([topn] if hastop else [])]
    n=len(ps[0][0]);tot=sum(len(q[0]) for q in ps);j,_=near(ps[0][0],body13);scalp=np.zeros(tot);scalp[:n]=np.clip(1.6-far[j]/.012,0,1)*(ps[0][0][:,1]>H['head'][1]);mo={}
    if not tag:
        for k in('blink','talk','smile','brow'):m=np.zeros((tot,3));m[:n]=turn(k)[:13380][j];mo[k]=m
    meta['parts'].append(store('lod' if tag else 'body',ps,scalp,mo))
full('');full('lod_')
cs=[gather(n,[(0,0,1,1,*sheet[n])],(SW,SH),lambda u,v:4) for n in(brow,lash)];cp=np.concatenate([q[0] for q in cs]);lids=np.nonzero(np.abs(base[:13380,1]-E[1])<.05)[0];j,_=near(cp,base[lids])
# Lashes sit on the lids and brows on the forehead, so they borrow the movement of the skin beneath.
meta['parts'].append(store('cut',cs,None,{k:turn(k)[lids[j]] for k in('blink','brow')}))
im=[web(atlas,80),web(nrm,78)]
print(name,'KB bin',sum(map(len,bins))//1024,'img',[len(i)//1024 for i in im],meta['head']);atlas.resize((1024,1024)).save(f'work/{name}_atlas.jpg',quality=80)
open(f'{dest}/{name}.js','w').write('// Generated by tools/people. MakeHuman core and community assets, CC0.\nexport default {meta:'+json.dumps(meta,separators=(',',':'))+',bin:"'+e(b''.join(bins))+'",color:"data:image/webp;base64,'+e(im[0])+'",normal:"data:image/webp;base64,'+e(im[1])+'"}\n')
