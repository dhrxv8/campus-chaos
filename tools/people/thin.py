"""The middle and far bodies, as shorter lists of triangles over the near body's own vertices.

    python3 tools/people/thin.py client/three/people [f01 m04 ...]

Edges are collapsed one end onto the other, cheapest first, so a lighter body never invents a point: its
colours, normals and skinning are the near body's, and stepping back from someone changes nothing but
the count. Texture seams only collapse along themselves and open edges (hems, cuffs, collars) along
themselves, and the face keeps more triangles than the rest. Running it again changes nothing."""
import base64,glob,heapq,json,math,os,re,sys
import numpy as np
# Solid triangles and hair cards for each lighter level.
LEVELS=dict(mid=(1700,300),lod=(430,110))
# The share of the solid triangles each part of a body keeps. Error alone would spend them all on folds
# and fingers and leave a head with six corners.
SHARE=dict(head=.34,trunk=.22,arm=.12,hand=.10,leg=.13,foot=.09)
# Far off a hand is a dot and a shoe is not: too few triangles leave it a point on the end of a leg.
FAR_SHARE=dict(SHARE,trunk=.21,hand=.08,leg=.12,foot=.13)
PARTS=dict(head=('head','neck'),trunk=('hips','spine','chest','clavicle'),arm=('shoulder','elbow'),
           hand=('wrist','fingers','tips','thumb'),leg=('hip','knee'),foot=('ankle','toe'))

def sub(a,b):return(a[0]-b[0],a[1]-b[1],a[2]-b[2])
def dot(a,b):return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def size(a):return math.sqrt(dot(a,a))
def unit(a):
    n=size(a);return(a[0]/n,a[1]/n,a[2]/n) if n>1e-12 else(0.,0.,0.)
def gap(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
def add(q,n,at,weight):
    """Add to a point's error measure the squared distance from a plane, times a weight."""
    v=(n[0],n[1],n[2],-dot(n,at));k=0
    for i in range(4):
        for j in range(i,4):q[k]+=v[i]*v[j]*weight;k+=1
def error(q,p):
    x,y,z=p
    return(q[0]*x*x+q[4]*y*y+q[7]*z*z+q[9]+2*(q[1]*x*y+q[2]*x*z+q[3]*x+q[5]*y*z+q[6]*y+q[8]*z))

class Mesh:
    def __init__(s,at,uv,skin,weigh,tris,part):
        # Vertices are split along texture seams; points are the places they share.
        _,point=np.unique(at,axis=0,return_inverse=True);point=point.reshape(-1)
        s.point=point.tolist();n=max(s.point)+1
        s.P=[None]*n;s.S=[None]*n;s.W=[1.]*n
        for w,p in enumerate(s.point):
            s.P[p]=tuple(at[w].tolist());s.S[p]=skin[w];s.W[p]=max(s.W[p],float(weigh[w]))
        s.uv=[tuple(v) for v in uv.tolist()];s.T=[list(map(int,t)) for t in tris];s.of=[set() for _ in range(n)];s.alive=0
        s.Q=[[0.]*10 for _ in range(n)];edges={}
        for i,t in enumerate(s.T):
            p=[s.point[w] for w in t]
            if len(set(p))<3:s.T[i]=None;continue
            s.alive+=1
            c=cross(sub(s.P[p[1]],s.P[p[0]]),sub(s.P[p[2]],s.P[p[0]]));area=size(c)/2;normal=unit(c)
            for a in range(3):
                s.of[p[a]].add(i);add(s.Q[p[a]],normal,s.P[p[0]],area)
                edges.setdefault(tuple(sorted((p[a],p[(a+1)%3]))),[]).append(normal)
        # An upright plane along every open edge holds hems and cuffs where they are.
        for (a,b),faces in edges.items():
            if len(faces)!=1:continue
            along=sub(s.P[b],s.P[a]);normal=unit(cross(along,faces[0]))
            for p in(a,b):add(s.Q[p],normal,s.P[a],dot(along,along)*10)
        s.version=[0]*n;s.relax=0;s.apart={}
        s.part=[None]*n
        for w,p in enumerate(s.point):s.part[p]=part[w]
        s.held={}
        for t in s.T:
            if t:k=s.of_part(t);s.held[k]=s.held.get(k,0)+1
    def sheet(s,t):
        """The area of a triangle on the texture sheet."""
        (a,b),(c,d),(e,f)=s.uv[t[0]],s.uv[t[1]],s.uv[t[2]]
        return abs((c-a)*(f-b)-(e-a)*(d-b))/2
    def of_part(s,t):
        a,b,c=(s.part[s.point[w]] for w in t);return b if b==c else a
    def near(s,p):
        return {s.point[w] for i in s.of[p] for w in s.T[i]}-{p}
    def open_edges(s,p):
        count={}
        for i in s.of[p]:
            for w in s.T[i]:
                q=s.point[w]
                if q!=p:count[q]=count.get(q,0)+1
        return {q for q,c in count.items() if c==1}
    def differ(s,u,v):
        if(u,v) not in s.apart:s.apart[u,v]=float(np.abs(s.S[u]-s.S[v]).sum())
        return s.apart[u,v]
    def collapse(s,u,v):
        """What moving u onto v would cost and change, or None if it may not."""
        shared=s.of[u]&s.of[v]
        if not shared:return None
        relax=s.relax;point=s.point;T=s.T;P=s.P;uv=s.uv
        if relax<2:
            rim=s.open_edges(u)
            if rim:
                # An open edge slides along itself, and its corners stay: the bottom of a zip, a hem's end.
                if v not in rim or len(rim)!=2:return None
                a,b=sorted(rim)
                if dot(unit(sub(P[u],P[a])),unit(sub(P[b],P[u])))<.3:return None
            opposite={point[w] for i in shared for w in T[i]}-{u,v}
            if s.near(u)&s.near(v)!=opposite:return None
        # Which vertex at v takes over from each vertex at u: its neighbour on the same side of a seam.
        swap={}
        for i in shared:
            ends={point[w]:w for w in T[i]};swap[ends[u]]=ends[v]
        faces=[];cost=0.;area_u=0.
        # How much of the sheet each side of u covers, by the vertex it uses, before and after.
        grown={}
        for i in s.of[u]:
            w=next(w for w in T[i] if point[w]==u);grown[w]=grown.get(w,0.)-s.sheet(T[i])
        for i in sorted(s.of[u]):
            t=T[i];p=[P[point[w]] for w in t];old=cross(sub(p[1],p[0]),sub(p[2],p[0]));area=size(old)/2;area_u+=area
            if i in shared:continue
            k=0 if point[t[0]]==u else 1 if point[t[1]]==u else 2;wu=t[k]
            if wu not in swap:
                same=[b for a,b in swap.items() if gap(uv[a],uv[wu])<.002]
                if same:swap[wu]=same[0]
                elif relax:
                    there={w for j in s.of[v] for w in T[j] if point[w]==v}
                    best=min(there,key=lambda w:(gap(uv[w],uv[wu]),w))
                    if relax<2 and gap(uv[best],uv[wu])>.03:return None
                    swap[wu]=best
                else:return None
            p[k]=P[v];new=cross(sub(p[1],p[0]),sub(p[2],p[0]));turn=dot(unit(old),unit(new))
            if relax<3 and(size(new)<1e-9 or turn<(.2 if relax<2 else -.2)):return None
            cost+=area*(1-turn)*1e-4
            faces.append((i,k,wu))
            moved=list(t);moved[k]=swap[wu];grown[wu]+=s.sheet(moved)
        # How far the texture that was at u slides once the faces around it no longer pass through there.
        best=None;here=P[u]
        for i,k,wu in faces:
            t=list(T[i]);t[k]=swap[wu]
            a,b,c=(P[point[w]] for w in t);e1,e2,d=sub(b,a),sub(c,a),sub(here,a)
            g11,g12,g22=dot(e1,e1),dot(e1,e2),dot(e2,e2);det=g11*g22-g12*g12
            if det<1e-20:continue
            r1,r2=dot(d,e1),dot(d,e2);x=max((g22*r1-g12*r2)/det,0);y=max((g11*r2-g12*r1)/det,0)
            if x+y>1:x,y=x/(x+y),y/(x+y)
            away=size((a[0]+e1[0]*x+e2[0]*y-here[0],a[1]+e1[1]*x+e2[1]*y-here[1],a[2]+e1[2]*x+e2[2]*y-here[2]))
            if best is None or away<best[0]:
                ua,ub,uc=(uv[w] for w in t);spread=gap(ub,ua)+gap(uc,ua)
                metres=(size(e1)+size(e2))/max(spread,1e-6)
                slide=gap((ua[0]+(ub[0]-ua[0])*x+(uc[0]-ua[0])*y,ua[1]+(ub[1]-ua[1])*x+(uc[1]-ua[1])*y),uv[wu])*metres
                best=(away,min(slide,.3))
        d=sub(P[u],P[v]);long=dot(d,d)
        cost+=max(error(s.Q[u],P[v])+error(s.Q[v],P[v]),0)+long*1e-7
        if best:cost+=area_u*best[1]**2*.05
        # Inside one piece of the sheet the faces on one side of u cover the same patch before and after. More means
        # a face now reaches past the piece's edge, as across the top of a V-neck, and shows what lies there.
        for w,g in grown.items():
            if g<1e-4 or relax:continue
            rim={}
            for i in s.of[u]:
                if w in T[i]:
                    for q in T[i]:
                        if q!=w:rim[q]=rim.get(q,0)+1
            ends=[q for q,c in rim.items() if c==1]
            if len(ends)==2 and g>.08*gap(uv[ends[0]],uv[ends[1]])**2:return None
        # Joints must still bend, so points that move differently stay apart.
        cost+=long*area_u*s.differ(u,v)*.003
        return cost*s.W[u],shared,faces,swap
    def offer(s,heap,u):
        for v in s.near(u):
            c=s.collapse(u,v)
            if c:heapq.heappush(heap,(c[0],u,v,s.version[u]))
    def drop(s,which):
        """Take these triangles out."""
        for i in which:
            s.held[s.of_part(s.T[i])]-=1
            for w in s.T[i]:s.of[s.point[w]].discard(i)
            s.T[i]=None;s.alive-=1
    def drop_small(s,smallest):
        """Take out whole separate pieces under this many square metres: buttons, pouches, eyeballs."""
        seen=set()
        for first,t in enumerate(s.T):
            if not t or first in seen:continue
            piece=[first];seen.add(first);area=0.
            for i in piece:
                p=[s.P[s.point[w]] for w in s.T[i]];area+=size(cross(sub(p[1],p[0]),sub(p[2],p[0])))/2
                for w in s.T[i]:
                    for j in s.of[s.point[w]]:
                        if j not in seen:seen.add(j);piece.append(j)
            if area<smallest:s.drop(piece)
    def down_to(s,target,share=None):
        """Collapse until no more than `target` triangles are left, each part of the body down to its share;
        the shares give way first when stuck, and then the rules."""
        keep={k:v*target for k,v in (share or {}).items()}
        while s.alive>target and s.relax<4:
            heap=[]
            for u in range(len(s.of)):
                if s.of[u]:s.offer(heap,u)
            while heap and s.alive>target:
                cost,u,v,version=heapq.heappop(heap)
                if version!=s.version[u] or not s.of[v] or s.held.get(s.part[u],0)<=keep.get(s.part[u],0):continue
                c=s.collapse(u,v)
                if not c:continue
                # Costs go stale as the mesh around changes: one that has risen waits its turn again.
                if heap and c[0]>cost*1.001 and c[0]>heap[0][0]:
                    heapq.heappush(heap,(c[0],u,v,version));continue
                _,shared,faces,swap=c
                for i in shared:
                    s.held[s.of_part(s.T[i])]-=1
                    for w in s.T[i]:s.of[s.point[w]].discard(i)
                    s.T[i]=None;s.alive-=1
                for i,k,wu in faces:
                    s.held[s.of_part(s.T[i])]-=1
                    s.T[i][k]=swap[wu];s.of[v].add(i)
                    s.held[s.of_part(s.T[i])]=s.held.get(s.of_part(s.T[i]),0)+1
                s.of[u]=set()
                s.Q[v]=[a+b for a,b in zip(s.Q[v],s.Q[u])]
                around=s.near(v)|{v}
                for p in around:s.version[p]+=1
                for p in sorted(around):s.offer(heap,p)
            if s.alive>target:
                if keep:keep={}
                else:s.relax+=1
        return np.array([t for t in s.T if t],np.uint16).reshape(-1,3)

def pack(raw,meta):
    """The packed binary again, with the near body's data and the two lighter triangle lists."""
    out=[];size=[0]
    def add(data,count):
        at=size[0];data+=b'\0'*(-len(data)%4);out.append(data);size[0]+=len(data);return [at,count]
    widths=dict(pos=2,nor=1,uv=2,ji=1,jw=1,tint=1,ix=2,ids=2,d=1)
    def copy(entry,key):
        start,count=entry[key];entry[key]=add(raw[start:start+count*widths[key]],count)
    body=meta['parts']['body']
    for k in('pos','nor','uv','ji','jw','tint','ix'):copy(body,k)
    for m in body.get('morph',{}).values():
        copy(m,'ids');copy(m,'d')
    return out,add

def linings(meta,at,skin,tris,where=None):
    """Which triangles of trunk and limbs face inwards with another layer just outside them: linings and
    turned hems. Nobody sees them, and very coarse cloth lets them poke through as dark patches."""
    bones=meta['bones'];joint=np.array([b[5:8] for b in bones]);name=[b[0] for b in bones];up=[b[1] for b in bones];child={}
    for i,parent in enumerate(up):
        if parent>=0:child.setdefault(parent,i)
    end=np.array([joint[child.get(i,i)] for i in range(len(bones))])
    side=np.array([-1 if n.endswith('-1') else 1 if n.endswith('1') else 0 for n in name])
    # Faces, fingers and feet stay whole. Elsewhere a layer only covers one of its own or the next bone.
    trunk=np.array([re.sub(r'-?1$','',n) in('hips','spine','chest','clavicle','shoulder','elbow','hip','knee','ankle') for n in name])
    one=np.array([[i==j or up[i]==j or up[j]==i for j in range(len(bones))] for i in range(len(bones))])
    # A long tunic's hem follows the legs and its lining does not quite follow it, so two bones apart counts.
    next_to=((one.astype(int)@one.astype(int))>0)&(side[:,None]*side[None]>=0)
    a,b,c=(at[tris[:,k]] for k in range(3));mid=(a+b+c)/3;e1,e2=b-a,c-a
    normal=np.cross(e1,e2);normal/=np.maximum(np.linalg.norm(normal,axis=1),1e-12)[:,None]
    bone=(skin[tris].sum(1)).argmax(1);along=end[bone]-joint[bone]
    t=np.clip(((mid-joint[bone])*along).sum(1)/np.maximum((along*along).sum(1),1e-9),0,1)
    out=mid-joint[bone]-along*t[:,None];out/=np.maximum(np.linalg.norm(out,axis=1),1e-9)[:,None]
    gone=np.zeros(len(tris),bool)
    if where:trunk&=np.array([re.sub(r'-?1$','',n) in where for n in name])
    for i in np.nonzero(trunk[bone]&((normal*out).sum(1)<-.2))[0]:
        close=np.nonzero((((mid-mid[i])**2).sum(1)<.07**2)&next_to[bone[i]][bone])[0];close=close[close!=i]
        d=-normal[i];p=np.cross(d,e2[close]);det=(e1[close]*p).sum(1);ok=np.abs(det)>1e-12
        close,p,det=close[ok],p[ok],det[ok]
        # From the middle and from near each corner (Moller and Trumbore): all four must be under something.
        for weights in((1/3,1/3,1/3),(.8,.1,.1),(.1,.8,.1),(.1,.1,.8)):
            s=weights[0]*a[i]+weights[1]*b[i]+weights[2]*c[i]-a[close];u=(s*p).sum(1)/det;q=np.cross(s,e1[close]);v=(q@d)/det;far=(e2[close]*q).sum(1)/det
            if not((u>=-.05)&(v>=-.05)&(u+v<=1.05)&(far>.0004)&(far<.04)).any():break
        else:gone[i]=True
    return gone

def normals(at,near,tris,keep):
    """Normals for one lighter level: the near body's where they agree with the coarse faces to within `keep`
    (a cosine), and otherwise the faces' own. At a fold of hem or cuff the near normal bends round to the
    inside, which only a few millimetres should show, and under a chin it can shade a whole face grey."""
    _,point=np.unique(at,axis=0,return_inverse=True);point=point.reshape(-1)
    tris=tris.astype(int);a,b,c=(at[tris[:,k]] for k in range(3));face=np.cross(b-a,c-a)
    # Which way each vertex faces as this level uses it, going by how its triangles are wound.
    own=np.zeros((len(at),3))
    for k in range(3):np.add.at(own,tris[:,k],face)
    here={}
    for w in np.nonzero(own.any(1))[0]:here.setdefault(int(point[w]),[]).append(w)
    out=near.copy()
    for w in np.nonzero(own.any(1))[0]:
        # Neighbours across a texture seam count too, but not the other side of a tie or a collar.
        total=sum((own[v] for v in here[int(point[w])] if own[v]@own[w]>0),np.zeros(3));size=np.linalg.norm(total)
        if size>1e-12 and total@near[w]<keep*size*np.linalg.norm(near[w]):out[w]=np.round(total/size*127)
    return out.astype('i1')

def lighten(meta,raw):
    body=meta['parts']['body']
    def get(key,kind,size):
        start,count=body[key];return np.frombuffer(raw,kind,count,start).reshape(-1,size)
    at=get('pos','<i2',3).astype(float)/32767*2;uv=get('uv','<u2',2)/65535
    ji=get('ji','u1',4);jw=get('jw','u1',4)/255;tint=get('tint','u1',1)[:,0]
    skin=np.zeros((len(at),len(meta['bones'])));np.add.at(skin,(np.arange(len(at))[:,None],ji),jw)
    head=next(i for i,b in enumerate(meta['bones']) if b[0]=='head')
    # Faces are what people look at, and a head with few corners looks pointed.
    weigh=np.where((skin[:,head]>.5)&(tint==1),np.where(at[:,2]>-.01,5.,1.5),np.where(tint==0,8.,1.))
    part_of={i:k for k,names in PARTS.items() for i,b in enumerate(meta['bones']) if re.sub(r'-?1$','',b[0]) in names}
    part=[part_of.get(int(i),'trunk') for i in skin.argmax(1)]
    # The ends of a shoe give it its size: without them a foot far off is a point on a stick.
    shoe=np.array([p=='foot' for p in part])&(tint==1)
    for side in(at[:,0]>0,at[:,0]<0):
        ids=np.nonzero(shoe&side)[0]
        if len(ids):
            ways=at[ids][:,[0,2]];weigh[ids[np.concatenate([ways.argmin(0),ways.argmax(0)])]]=60
    ix=get('ix','<u2',1)[:,0].astype(int);solid=body['solid']
    parts={}
    for which,tris in enumerate((ix[:solid].reshape(-1,3),ix[solid:].reshape(-1,3))):
        mesh=Mesh(at,uv,skin,weigh,tris,part)
        for name,targets in LEVELS.items():
            # Far off, a button, a pouch or an eyeball is under a dot, and the corners are needed elsewhere.
            if not which:
                # A hem's lining shows through as soon as someone walks or sits. Further up, ties and collars
                # are two thin layers that need each other, so their linings stay until the far body.
                if name=='lod':mesh.drop_small(.05)
                left=[i for i,t in enumerate(mesh.T) if t]
                hidden=linings(meta,at,skin,np.array([mesh.T[i] for i in left]),None if name=='lod' else('hips','hip','knee'))
                mesh.drop([i for i,gone in zip(left,hidden) if gone])
            parts.setdefault(name,[]).append(mesh.down_to(targets[which],None if which else SHARE if name=='mid' else FAR_SHARE))
    # The far body's faces are too big to borrow directions from anywhere else.
    near=get('nor','i1',3).astype(float)
    return parts,{name:normals(at,near,parts[name][0],.85 if name=='mid' else 2) for name in parts}

def thin(path):
    text=open(path).read()
    start=text.index('meta:')+5
    meta,end=json.JSONDecoder().raw_decode(text[start:]);end+=start
    b64=re.search(r',bin:"([^"]+)"',text)
    raw=base64.b64decode(b64[1])
    parts,far=lighten(meta,raw)
    out,add=pack(raw,meta)
    for name,(solid,cards) in parts.items():
        nor=add(far[name].tobytes(),int(far[name].size))
        both=np.concatenate([solid,cards]).astype('<u2')
        meta['parts'][name]=dict(ix=add(both.tobytes(),int(both.size)),solid=int(solid.size),nor=nor)
    new=base64.b64encode(b''.join(out)).decode()
    text=text[:start]+json.dumps(meta,separators=(',',':'))+text[end:]
    text=re.sub(r',bin:"[^"]+"',lambda _:',bin:"'+new+'"',text,count=1)
    open(path,'w').write(text)
    return {k:(len(s),len(c)) for k,(s,c) in parts.items()},len(text)

if __name__=='__main__':
    folder=sys.argv[1]
    names=sys.argv[2:] or sorted(os.path.basename(p)[2:-3] for p in glob.glob(f'{folder}/b_*.js'))
    for name in names:
        counts,chars=thin(f'{folder}/b_{name}.js')
        print(name,counts,'KB',chars//1024,flush=True)
