# Build one person with MPFB and dump every part to npz. human.py spec.json outdir
import bpy,sys,addon_utils,importlib,json,os,glob
import numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable('bl_ext.user_default.mpfb',default_set=True)
B='bl_ext.user_default.mpfb.'
I=importlib.import_module
H=I(B+'services.humanservice').HumanService
TS=I(B+'services.targetservice').TargetService
P=os.path.abspath('packs')
spec=json.load(open(sys.argv[1]));out=sys.argv[2];os.makedirs(out,exist_ok=True)
m=dict(gender=.5,age=.5,muscle=.5,weight=.5,proportions=.6,height=.5,cupsize=.5,firmness=.5,race=dict(asian=.33,caucasian=.33,african=.33))
race=spec['macro'].pop('race',None);m.update(spec['macro'])
if race:m['race']=dict(dict(asian=0,caucasian=0,african=0),**race)
h=H.create_human(scale=0.1,macro_detail_dict=m)
troot=os.path.join(os.path.dirname(I(B[:-1]).__file__),'data/targets')
for name,w in spec.get('targets',{}).items():
    f=glob.glob(f'{troot}/*/{name}.target.gz')+glob.glob(f"{troot}/expression/units/{spec.get('folk','caucasian')}/{name}.target.gz")
    if not f:print('NO TARGET',name);continue
    TS.load_target(h,f[0],weight=w,name=name)
rig=H.add_builtin_rig(h,'game_engine')
def find(n):
    f=glob.glob(f'{P}/*/*/{n}/*.mhclo');assert f,n;return f[0]
parts=[('body',h)]
for kind,names in spec['assets'].items():
    for n in names if isinstance(names,list) else [names]:
        o=H.add_mhclo_asset(find(n),h,asset_type=kind,subdiv_levels=0,material_type='MAKESKIN')
        parts.append((n,o))

def coords(me):
    a=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',a);return a.reshape(-1,3)
def shapes():
    import gzip
    if h.data.shape_keys:
        bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=h;h.select_set(True);bpy.ops.object.shape_key_remove(all=True,apply_mix=True)
    co=coords(h.data);folk=spec.get('folk','caucasian');res={}
    for key,use in {**dict(blink=[('eye-left-closure',1),('eye-right-closure',1)],talk=[('mouth-open',.55)],smile=[('mouth-corner-puller',.8),('mouth-elevation',.15)],brow=[('eyebrows-left-up',.9),('eyebrows-right-up',.9)]),**{k:[tuple(q) for q in v] for k,v in spec.get('faces',{}).items()}}.items():
        d=np.zeros_like(co)
        for n,w in use:
            for l in gzip.open(f'{troot}/expression/units/{folk}/{n}.target.gz','rt'):
                if l[0]=='#' or not l.strip():continue
                i,x,y,z=l.split()[:4];d[int(i)]+=np.array([float(x),-float(z),float(y)])*.1*w
        res[key]=d
    np.savez_compressed(out+'/face.npz',co=co,**res);return co
base=shapes()

def garment(name,o,g):
    # Cut the top out of the stock outfit, drape a looser one over the body with a cloth solve.
    import bmesh
    me=o.data;uvl=me.uv_layers[0].data;split=1-spec.get('split',.412)
    top=[ (sum(uvl[l].uv[1] for l in p.loop_indices)/len(p.loop_indices)>split) or (sum(uvl[l].uv[0] for l in p.loop_indices)/len(p.loop_indices)>.735) for p in me.polygons]
    if spec.get('toon'):
        # Whole pattern pieces only: faces joined through shared texture points stay together, so no seam is cut in half.
        uvk={};fa=list(range(len(me.loops)))
        def root(i):
            while fa[i]!=i:fa[i]=fa[fa[i]];i=fa[i]
            return i
        for p in me.polygons:
            for l in p.loop_indices:
                k=uvk.setdefault((round(uvl[l].uv[0],4),round(uvl[l].uv[1],4)),l);fa[root(l)]=root(k);fa[root(l)]=root(p.loop_start)
        at=lambda p:(sum(uvl[l].uv[0] for l in p.loop_indices)/len(p.loop_indices),sum(uvl[l].uv[1] for l in p.loop_indices)/len(p.loop_indices))
        vote={}
        for p in me.polygons:
            u,v=at(p);c=vote.setdefault(root(p.loop_start),[0,0,9,-9,9,-9]);c[0]+=1;c[1]+=v>split or (u>.735 and v<.39);c[2]=min(c[2],u);c[3]=max(c[3],u);c[4]=min(c[4],v);c[5]=max(c[5],v)
        for c in vote.values():print('piece',[round(x,3) for x in c])
        top=[vote[root(p.loop_start)][1]*2>vote[root(p.loop_start)][0] for p in me.polygons]
    else:top=[k and not(p.center.z<g.get('cut',.9) and abs(p.center.x)<.17) for k,p in zip(top,me.polygons)]
    bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=o;o.select_set(True)
    t=o.copy();t.data=me.copy();bpy.context.collection.objects.link(t)
    for ob,keep in((o,False),(t,True)):
        bm=bmesh.new();bm.from_mesh(ob.data);bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if top[f.index]!=keep],context='FACES')
        if keep:
            bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
            bmesh.ops.subdivide_edges(bm,edges=bm.edges,cuts=1,use_grid_fill=True,smooth=.6)
        bm.to_mesh(ob.data);bm.free()
    for m_ in list(t.modifiers):t.modifiers.remove(m_)
    me=t.data;n=len(me.vertices);co=np.empty(n*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)
    nr=np.empty(n*3);me.vertices.foreach_get('normal',nr);nr=nr.reshape(-1,3)
    ed=np.array([e.vertices[:] for e in me.edges]);use=np.zeros(len(ed),int);lk={tuple(sorted(e)):i for i,e in enumerate(ed.tolist())}
    for p in me.polygons:
        for k in p.edge_keys:use[lk[tuple(sorted(k))]]+=1
    rim=np.zeros(n,bool);rim[ed[use==1].reshape(-1)]=True
    dist=np.where(rim,0,1e3)
    L=np.linalg.norm(co[ed[:,0]]-co[ed[:,1]],axis=1)
    for _ in range(60):
        np.minimum.at(dist,ed[:,0],dist[ed[:,1]]+L);np.minimum.at(dist,ed[:,1],dist[ed[:,0]]+L)
    ease=np.clip(dist/.06,0,1);ease=ease*ease*(3-2*ease)
    ang=np.arctan2(co[:,0],-co[:,1])
    co+=nr*(g.get('rim',.006)+(g.get('puff',.03)-g.get('rim',.006))*ease)[:,None]
    torso=np.abs(co[:,0])<.2
    drop=g.get('drop',0);low=np.clip((1.25-co[:,2])/.25,0,1)*torso;co[:,2]-=low*drop
    if spec.get('toon'):
        # One even hem line: the stock outfit's lower edge is ragged. Fit a smooth wave around the body.
        mid=(co[torso][:,2].min()+co[:,2].max())/2;hr=np.nonzero(rim&torso&(co[:,2]<mid))[0];F=lambda t:np.stack([np.ones_like(t),np.sin(t),np.cos(t),np.sin(2*t),np.cos(2*t)],1)
        k_,*_=np.linalg.lstsq(F(ang[hr]),co[hr,2],rcond=None);dz=F(ang[hr])@k_-co[hr,2];ri=co[hr].copy();co[hr,2]+=dz
        rr=np.hypot(co[hr,0],co[hr,1]);kr,*_=np.linalg.lstsq(F(ang[hr]),rr,rcond=None);f_=(F(ang[hr])@kr+.004)/rr;co[hr,:2]*=f_[:,None]
        for i in np.nonzero(torso&~rim&(co[:,2]<mid))[0]:
            d_=np.linalg.norm(ri-co[i],axis=1);j_=np.argsort(d_)[:4];co[i,2]+=dz[j_].mean()*np.exp(-d_[j_[0]]/.05)
        print('hem evened',len(hr),np.abs(dz).max().round(3))
    me.vertices.foreach_set('co',co.reshape(-1));me.update()
    body=h.copy();body.data=h.data.copy();bpy.context.collection.objects.link(body)
    for m_ in list(body.modifiers):
        if m_.type!='MASK' or m_.name!='Hide helpers':body.modifiers.remove(m_)
    bpy.context.view_layer.objects.active=body;body.select_set(True)
    if body.data.shape_keys:bpy.ops.object.select_all(action='DESELECT');body.select_set(True);bpy.ops.object.shape_key_remove(all=True,apply_mix=True)
    c=body.modifiers.new('c','COLLISION');body.collision.thickness_outer=.004;body.collision.cloth_friction=8
    pin=t.vertex_groups.new(name='pin')
    for i in range(n):
        neck=co[i,2]>co[:,2].max()-.09 and abs(co[i,0])<.13
        w_=1 if rim[i] else (.9 if neck else max(0,.35*(1-dist[i]/.05)))
        if w_>0:pin.add([i],float(w_),'REPLACE')
    sl=t.vertex_groups.new(name='slack')
    for i in np.nonzero(torso)[0]:sl.add([int(i)],float(np.clip((1.4-co[i,2])/.2,0,1)),'REPLACE')
    cl=t.modifiers.new('cloth','CLOTH');s=cl.settings;s.quality=5;s.mass=.25;s.tension_stiffness=12;s.compression_stiffness=9;s.shear_stiffness=6;s.bending_stiffness=g.get('stiff',.6);s.vertex_group_mass='pin';s.pin_stiffness=1;s.vertex_group_shrink='slack';s.shrink_min=0;s.shrink_max=-g.get('slack',.05);cl.collision_settings.distance_min=.004;cl.collision_settings.use_self_collision=False
    f=g.get('frames',26);cl.point_cache.frame_end=f
    for i in range(1,f+1):bpy.context.scene.frame_set(i)
    dg=bpy.context.evaluated_depsgraph_get();e=t.evaluated_get(dg);q=np.empty(n*3);e.data.vertices.foreach_get('co',q);t.modifiers.remove(cl);t.vertex_groups.remove(pin);t.vertex_groups.remove(sl)
    q=q.reshape(-1,3)
    # Ribbed hem and cuffs pull in a little.
    q-=nr*(np.clip(1-np.abs(dist-.012)/.016,0,1)*.004)[:,None]
    me.vertices.foreach_set('co',q.reshape(-1));me.update();bpy.data.objects.remove(body)
    dm=t.modifiers.new('fewer','DECIMATE');dm.ratio=g.get('keep',.5);bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=t;t.select_set(True);bpy.ops.object.modifier_apply(modifier='fewer')
    for v in me.polygons:v.use_smooth=True
    if spec.get('toon'):
        # Tuck the trousers in under the hem, so they never show through it when the hips move.
        hem=q[torso][:,2].min();u=o.data;m_=len(u.vertices);a=np.empty(m_*3);u.vertices.foreach_get('co',a);a=a.reshape(-1,3);b=np.empty(m_*3);u.vertices.foreach_get('normal',b);b=b.reshape(-1,3)
        a-=b*(np.clip((a[:,2]-hem-.005)/.05,0,1)*.022)[:,None];u.vertices.foreach_set('co',a.reshape(-1));u.update();print('hem',hem.round(3))
    print('garment',n,np.abs(q-co).max().round(3))
    return t

def stitch(t,g):
    # Hood, pocket and drawstrings, laid onto the draped cloth by casting rays at it.
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    from mathutils.kdtree import KDTree
    me=t.data;co=coords(me);tree=BVHTree.FromPolygons([Vector(c) for c in co],[tuple(p.vertices) for p in me.polygons])
    kd=KDTree(len(co));[kd.insert(Vector(c),i) for i,c in enumerate(co)];kd.balance()
    use={}
    for p in me.polygons:
        for k in p.edge_keys:use[k]=use.get(k,0)+1
    nb=rig.matrix_world@rig.data.bones['neck_01'].head_local
    ring=np.array([co[i] for i in {i for k,c in use.items() if c==1 for i in k} if co[i][2]>nb.z-.13 and abs(co[i][0])<.14])
    mid=ring.mean(0);an=np.arctan2(ring[:,0]-mid[0],-(ring[:,1]-mid[1]));o_=np.argsort(an);an=an[o_];ring=ring[o_]
    def neck(a):return np.array([np.interp(a,np.r_[an-2*np.pi,an,an+2*np.pi],np.tile(ring[:,k],3)) for k in range(3)])
    V=[];F=[];U=[]
    def sheet(P,uv,close=False):
        b=len(V);r,c=len(P),len(P[0])
        for i in range(r):
            for j in range(c):V.append(P[i][j]);U.append(uv(i/(r-1),j/(c-1)))
        for i in range(r-1):
            for j in range(c-1):F.append((b+i*c+j,b+i*c+j+1,b+(i+1)*c+j+1,b+(i+1)*c+j))
    def down(x,y):
        hit=tree.ray_cast(Vector((x,y,nb.z+.25)),Vector((0,0,-1)))[0];return hit.z if hit else None
    if g.get('hood'):
        P=[]
        for i in range(37):
            a=-np.pi+2*np.pi*i/36;bk=(1-np.cos(a))/2;p=neck(a);d=np.array([np.sin(a),-np.cos(a),0]);w=.032+.085*bk**1.5;hh=.02+.062*bk**1.3
            e=p+d*w;z=down(e[0],e[1]);z=p[2]-.05 if z is None else z
            e[2]=max(min(z,p[2]+.02),p[2]-.16)-.004;row=[]
            if spec.get('toon'):
                hit=tree.find_nearest(Vector(p+d*w*.8+np.array([0,0,-.055-.05*bk])));e=np.array(hit[0])-np.array(hit[1])*.004
            for j in range(10):
                q=j/9;c=p-d*.012+(e-p+d*.012)*((1-np.cos(np.pi*q))/2);c[2]=p[2]*(1-q)+e[2]*q-.012*(1-q)+hh*np.sin(np.pi*q)**.8*(1+.12*np.sin(a*5+q*6)*bk);row.append(c)
            P.append(row)
        sheet(P,lambda i,j:(.05+.25*i,1-(.12+.2*j)))
    front=lambda x,z:tree.ray_cast(Vector((x,-1,z)),Vector((0,1,0)))
    hem=np.median([c[2] for c in co if abs(c[0])<.1 and c[2]<co[np.abs(co[:,0])<.1][:,2].min()+.02])
    if g.get('pocket'):
        P=[]
        for i in range(9):
            v=i/8;row=[]
            for j in range(13):
                x=(j/12-.5)*2*(.125-.04*max(0,v-.35)/.65);z=hem+.045+.15*v;hit=front(x,z)
                if hit[0] is None:row.append(np.array([x,-.12,z]));continue
                row.append(np.array(hit[0]+hit[1]*(-.002 if i in(0,8) or j in(0,12) else .008)))
            P.append(row)
        sheet(P,lambda i,j:(.45+.2*j,1-(.3+.07*(1-i))))
    if g.get('strings'):
        for k in(-1,1):
            P=[]
            for i in range(9):
                z=neck(0)[2]-.035-.021*i;x=k*(.036+.002*i+.004*np.sin(i));hit=front(x,z);c=np.array(hit[0] if hit[0] else (x,-.1,z))+np.array([0,-.005,0]);r=.0036 if i<7 else .005
                P.append([c+np.array([np.cos(a)*r,-np.sin(a)*r,0]) for a in np.linspace(0,2*np.pi,6)])
            sheet(P,lambda i,j:(.995,.5))
    if not V:return t
    m2=bpy.data.meshes.new('extra');m2.from_pydata([tuple(map(float,v)) for v in V],[],F);ul=m2.uv_layers.new(name=me.uv_layers[0].name)
    for l in m2.loops:ul.data[l.index].uv=U[l.vertex_index]
    o2=bpy.data.objects.new('extra',m2);bpy.context.collection.objects.link(o2);o2.matrix_world=t.matrix_world
    for gr in t.vertex_groups:o2.vertex_groups.new(name=gr.name)
    for i,v in enumerate(V):
        near=kd.find(Vector(v))[1]
        for gg in me.vertices[near].groups:o2.vertex_groups[gg.group].add([i],gg.weight,'REPLACE')
    for p in m2.polygons:p.use_smooth=True
    bpy.ops.object.select_all(action='DESELECT');o2.select_set(True);t.select_set(True);bpy.context.view_layer.objects.active=t;bpy.ops.object.join();return t
def thin(o,ratio,spare=None):
    if spare is not None:
        g=o.vertex_groups.new(name='thin')
        for v in o.data.vertices:g.add([v.index],spare(v.co),'REPLACE')
    d=o.modifiers.new('thin','DECIMATE');d.ratio=ratio
    if spare is not None:d.vertex_group='thin'

def settle(deg):
    # Bring the arms down from the stock A-pose and bake that as the new rest, so shoulders keep their shape.
    from mathutils import Matrix
    import math
    bpy.context.view_layer.update()
    for s,sg in(('_l',1),('_r',-1)):
        for b,to in(('clavicle',None),('upperarm',deg)):
            pb=rig.pose.bones[b+s];d=(pb.tail-pb.head).normalized()
            if to is None:a=spec.get('clavicle',11)*sg
            else:a=math.degrees(math.atan2(d.x*sg,-d.z))*sg-to*sg
            c=pb.head.copy();pb.matrix=Matrix.Translation(c)@Matrix.Rotation(math.radians(a),4,'Y')@Matrix.Translation(-c)@pb.matrix
            bpy.context.view_layer.update()
            d=(pb.tail-pb.head).normalized();print('settle',b+s,round(a,1),[round(v,2) for v in d])
    for n,o in parts:
        bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=o;o.select_set(True)
        if o.data.shape_keys:bpy.ops.object.shape_key_remove(all=True,apply_mix=True)
        for m_ in [m_ for m_ in o.modifiers if m_.type=='ARMATURE']:
            m_.use_deform_preserve_volume=True
            while o.modifiers[0]!=m_:bpy.ops.object.modifier_move_up(modifier=m_.name)
            bpy.ops.object.modifier_apply(modifier=m_.name)
    bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=rig;rig.select_set(True)
    bpy.ops.object.mode_set(mode='POSE');bpy.ops.pose.armature_apply(selected=False);bpy.ops.object.mode_set(mode='OBJECT')
if 'hair' not in spec:settle(spec.get('arms',18))
bpy.context.view_layer.update()
if spec.get('garment'):
    i=next(i for i,(n,_) in enumerate(parts) if 'suit' in n)
    parts.append((parts[i][0]+'_top',stitch(garment(*parts[i],spec['garment']),spec['garment'])))
bones={b.name:(list(rig.matrix_world@b.head_local),list(rig.matrix_world@b.tail_local),b.parent.name if b.parent else None) for b in rig.data.bones}
json.dump(bones,open(out+'/bones.json','w'))
eye=next((np.array(o.matrix_world@__import__('mathutils').Vector(coords(o.data).mean(0))) for n,o in parts if n=='low-poly'),np.zeros(3))
def shade_tree():
    # Everything solid as one tree, for baking soft contact shade.
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    V=[];F=[];dg=bpy.context.evaluated_depsgraph_get()
    for n,o in parts:
        if 'eyelash' in n or 'eyebrow' in n:continue
        e=o.evaluated_get(dg);me=e.to_mesh();mw=np.array(e.matrix_world);b=len(V);V+=[tuple(c) for c in coords(me)@mw[:3,:3].T+mw[:3,3]];F+=[tuple(b+i for i in p.vertices) for p in me.polygons];e.to_mesh_clear()
    return BVHTree.FromPolygons([Vector(v) for v in V],F)
def contact(co,nr,reach=.16,n=40):
    from mathutils import Vector
    rng=np.random.default_rng(2);d=rng.normal(size=(n,3));d/=np.linalg.norm(d,axis=1)[:,None];r=np.empty(len(co))
    for i,(c,m) in enumerate(zip(co,nr)):
        q=d+m*1.02;q/=np.linalg.norm(q,axis=1)[:,None];o=Vector(c+m*.0022);s=0
        for v in q:
            h=TREE.ray_cast(o,Vector(v),reach)[3]
            if h is not None:s+=1-h/reach
        r[i]=1-s/n
    return r
TREE=None
def dump(name,o,tag=''):
    dg=bpy.context.evaluated_depsgraph_get();dg.update();e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles()
    mw=np.array(e.matrix_world)
    co=coords(me)@mw[:3,:3].T+mw[:3,3]
    tri=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('loops',tri)
    lv=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',lv)
    uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv)
    nr=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('normal',nr)
    gn=[g.name for g in o.vertex_groups];keep=[g for g in gn if g in bones];kid={gn.index(g):i for i,g in enumerate(keep)}
    W=np.zeros((len(me.vertices),max(1,len(keep))),np.float32)
    for v in me.vertices:
        for g in v.groups:
            if g.group in kid:W[v.index,kid[g.group]]=g.weight
    np.savez_compressed(f'{out}/{tag}{name}.npz',co=co,tri=tri.reshape(-1,3),lv=lv,uv=uv.reshape(-1,2),n=nr.reshape(-1,3),W=W,groups=np.array(keep),**({'ao':contact(co,nr.reshape(-1,3))} if TREE and not tag else {}))
    print(tag+name,len(co),len(tri)//3,co.min(0).round(3),co.max(0).round(3),(W.sum(1)==0).sum());e.to_mesh_clear()
faceward=(lambda c:0. if c.z>eye[2]-.16 else 1.) if spec.get('toon') else (lambda c:.12 if c.z>eye[2]-.12 and c.y<eye[1]+.06 else 1.)
cuts={'body':(.75 if spec.get('toon') else .62,.24),'culturalibre_hair':(1,.3),'teeth':(.3,.1),'shoes':(.55,.2),'_top':(1,.3),'suit':(1,.4)}
for name,o in parts:
    for m_ in o.modifiers:
        if m_.type=='SUBSURF':m_.show_viewport=False
if spec.get('toon'):TREE=shade_tree()
for name,o in parts:
    hi,lo=next((v for k,v in cuts.items() if k in name),(1,1))
    if hi<1:thin(o,hi,faceward if name=='body' else None)
    dump(name,o)
    if lo<1 and 'hair' not in spec:
        if hi<1:o.modifiers['thin'].ratio=lo
        else:thin(o,lo)
        o.modifiers['thin'].vertex_group='' if spec.get('toon') else o.modifiers['thin'].vertex_group
        dump(name,o,'lod_')
