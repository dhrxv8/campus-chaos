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
    f=glob.glob(f'{troot}/*/{name}.target.gz')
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
bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
for mod in rig.pose.bones:pass
bones={b.name:(list(rig.matrix_world@b.head_local),list(rig.matrix_world@b.tail_local),b.parent.name if b.parent else None) for b in rig.data.bones}
json.dump(bones,open(out+'/bones.json','w'))
for name,o in parts:
    for mod in o.modifiers:
        if mod.type=='SUBSURF':mod.show_viewport=False
        print(name,mod.type,mod.name,mod.show_viewport)
    dg.update();e=o.evaluated_get(dg);me=e.to_mesh();me.calc_loop_triangles()
    mw=np.array(e.matrix_world)
    co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)@mw[:3,:3].T+mw[:3,3]
    tri=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('loops',tri)
    lv=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',lv)
    uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv)
    nr=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('normal',nr)
    gn=[g.name for g in o.vertex_groups];keep=[g for g in gn if g in bones];kid={gn.index(g):i for i,g in enumerate(keep)}
    W=np.zeros((len(me.vertices),len(keep)),np.float32)
    for v in me.vertices:
        for g in v.groups:
            if g.group in kid:W[v.index,kid[g.group]]=g.weight
    np.savez_compressed(f'{out}/{name}.npz',co=co,tri=tri.reshape(-1,3),lv=lv,uv=uv.reshape(-1,2),n=nr.reshape(-1,3),W=W,groups=np.array(keep))
    print(name,len(co),len(tri)//3,co.min(0).round(3),co.max(0).round(3),(W.sum(1)==0).sum())
    e.to_mesh_clear()
