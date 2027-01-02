# Retarget recorded movement (Microsoft Rocketbox, MIT) to the game skeleton.
#   python motion.py extract <fbx dir> <cache dir> [most files]  needs Blender's bpy, resumes
#   python motion.py bake <cache dir> <person.js> <motion-data.js>
# Source bones keep fixed axes: X runs along the bone and Z is the elbow or knee hinge. `bake`
# measures that again for every file. The first frame of these files is mid-stride, not a neutral
# stance, so torso and feet take their zero from a recorded standing idle instead.
import sys,os,glob,re,json,base64
import numpy as np
FPS=20

def extract(src,cache,most=99):
    import bpy
    os.makedirs(cache,exist_ok=True);left=int(most)
    keep=re.compile(r'^(Pelvis|Spine\d?|Neck|Head|HeadNub|[LR] (Clavicle|UpperArm|Forearm|Hand|Finger\d+(Nub)?|Thigh|Calf|Foot|Toe0|Toe0Nub))$')
    for f in sorted(glob.glob(src+'/*.fbx')):
        name=os.path.basename(f)[:-4];out=f'{cache}/{name}.npz';tmp=f'{cache}/tmp_{name}.npz'
        if os.path.exists(out):continue
        if not left:break
        left-=1
        bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f,use_anim=True)
        rig=next(o for o in bpy.data.objects if o.type=='ARMATURE');scene=bpy.context.scene
        a,b=rig.animation_data.action.frame_range
        bones=[p for p in rig.pose.bones if keep.match(p.name[6:])];W=[]
        for t in range(int(a),int(b)+1):
            scene.frame_set(t);m=np.array(rig.matrix_world);W.append([m@np.array(p.matrix) for p in bones])
        np.savez_compressed(tmp,names=[p.name[6:] for p in bones],W=np.array(W,np.float32),fps=scene.render.fps)
        os.rename(tmp,out);print(out,len(W),flush=True)

# ---------------------------------------------------------------- maths, quaternions are x y z w
T_=lambda m:np.swapaxes(m,-1,-2)
unit=lambda v:v/np.linalg.norm(v,axis=-1,keepdims=True)
def frame(y,x):  # rotation with the given Y column and X as near as it can be
    y=unit(y);x=unit(x-y*(x*y).sum(-1,keepdims=True));return np.stack([x,y,np.cross(x,y)],-1)
def frame_z(y,z):
    y=unit(y);z=unit(z-y*(z*y).sum(-1,keepdims=True));return np.stack([np.cross(y,z),y,z],-1)
def mat2q(m):
    m=np.asarray(m);t=np.stack([1+m[...,0,0]-m[...,1,1]-m[...,2,2],1-m[...,0,0]+m[...,1,1]-m[...,2,2],1-m[...,0,0]-m[...,1,1]+m[...,2,2],1+m[...,0,0]+m[...,1,1]+m[...,2,2]],-1)
    a,b,c=m[...,2,1]-m[...,1,2],m[...,0,2]-m[...,2,0],m[...,1,0]-m[...,0,1];d,e,f=m[...,0,1]+m[...,1,0],m[...,0,2]+m[...,2,0],m[...,1,2]+m[...,2,1]
    each=np.stack([np.stack([t[...,0],d,e,a],-1),np.stack([d,t[...,1],f,b],-1),np.stack([e,f,t[...,2],c],-1),np.stack([a,b,c,t[...,3]],-1)],-2)
    return unit(np.take_along_axis(each,t.argmax(-1)[...,None,None],-2)[...,0,:])
def q2mat(q):
    x,y,z,w=np.moveaxis(unit(np.asarray(q,float)),-1,0)
    return np.stack([np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],-1),np.stack([2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],-1),np.stack([2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1)],-2)
def average(m,axis=0):
    u,_,v=np.linalg.svd(np.asarray(m).mean(axis));d=np.sign(np.linalg.det(u@v));u=u.copy();u[...,:,2]*=d[...,None];return u@v
def between(a,b):  # shortest rotation from a to b
    a,b=np.broadcast_arrays(unit(a),unit(b));return q2mat(np.concatenate([np.cross(a,b),1+(a*b).sum(-1,keepdims=True)],-1))
def turn_y(a):
    a=np.asarray(a,float);c,s,o,l=np.cos(a),np.sin(a),np.zeros_like(a),np.ones_like(a);return np.stack([np.stack([c,o,s],-1),np.stack([o,l,o],-1),np.stack([-s,o,c],-1)],-2)
def turn_x(a):
    c,s,o,l=np.cos(a),np.sin(a),np.zeros_like(a),np.ones_like(a);return np.stack([np.stack([l,o,o],-1),np.stack([o,c,-s],-1),np.stack([o,s,c],-1)],-2)
def steady(q):  # one sign per bone through time
    q=q.copy()
    for i in range(1,len(q)):q[i]*=np.where((q[i]*q[i-1]).sum(-1,keepdims=True)<0,-1,1)
    return q
def sample(x,at,q=False):  # linear, on frame indices
    i=np.clip(np.floor(at).astype(int),0,len(x)-2);f=(at-i).reshape(-1,*[1]*(x.ndim-1));r=x[i]*(1-f)+x[i+1]*f
    return unit(r) if q else r

# ---------------------------------------------------------------- target skeleton
class Body:
    def __init__(s,path):
        js=open(path).read();s.meta=json.JSONDecoder().raw_decode(js[js.index('{meta:')+6:])[0]['bones']
        s.names=[b[0] for b in s.meta];s.parent=[b[1] for b in s.meta];s.off=np.array([b[2:5] for b in s.meta])
        s.bind={b[0]:np.array(b[8:17]).reshape(3,3).T for b in s.meta};s.ix={n:i for i,n in enumerate(s.names)}
        g=lambda n:s.off[s.ix[n]]
        s.thigh=np.linalg.norm(g('knee1'));s.shin=np.linalg.norm(g('ankle1'));s.leg=s.thigh+s.shin;s.rest=g('hips');s.sole=s.rest[1]+g('hip1')[1]-s.leg
        # Fingers and thumb were bound in a spread pose. This is how they sit when the wrist rests.
        s.hold={};s.palm={}
        for k in('1','-1'):
            w=s.bind['wrist'+k];f=w.T@s.bind['fingers'+k];s.hold['fingers'+k]=f;s.hold['tips'+k]=s.bind['fingers'+k].T@s.bind['tips'+k];s.hold['thumb'+k]=w.T@s.bind['thumb'+k]
            s.palm[k]=float(np.arctan2(f[0,2],f[2,2]))
    def world(s,L,hips):
        R,P={},{}
        for n,p,o in zip(s.names,s.parent,s.off):
            if p<0:R[n]=L[n];P[n]=hips
            else:
                q=s.names[p];R[n]=R[q]@L[n];P[n]=P[q]+R[q]@o
        return R,P
    def soles(s,R,P,k):  # heel, ball and toe tip, on the ground side of the shoe
        d=s.sole;toe=s.off[s.ix['toe'+k]];at=lambda b,v:P[b+k]+R[b+k]@np.array(v)
        return np.stack([at('ankle',[0,-d,-.06]),at('toe',[0,-d-toe[1],0]),at('toe',[0,-d-toe[1],.07])],-2)

# ---------------------------------------------------------------- source skeleton
BASIS=np.array([[1,0,0],[0,0,1],[0,-1,0.]])  # Z up, facing -Y  ->  Y up, facing +Z
SIDES=(('L ','1'),('R ','-1'))
class Clip:
    def __init__(s,path):
        z=np.load(path);W=z['W'].astype(float);R=W[:,:,:3,:3];R=BASIS@(R/np.linalg.norm(R,axis=2,keepdims=True));P=W[:,:,:3,3]@BASIS.T
        s.n=len(W);s.R={str(n):R[:,i] for i,n in enumerate(z['names'])};s.P={str(n):P[:,i] for i,n in enumerate(z['names'])};s.fps=float(z['fps']);s.name=os.path.basename(path)[:-4]
    def along(s,a,b):  # direction of the child in the bone's own axes
        d=np.einsum('tji,tj->ti',s.R[a],s.P[b]-s.P[a]);assert d.std(0).max()<2e-3,(s.name,a,d.std(0));return unit(d.mean(0))
    def hinge(s,a,b):  # axis the joint bends about, in the parent's axes, and the largest bend
        D=T_(s.R[a])@s.R[b];ax=np.stack([D[:,2,1]-D[:,1,2],D[:,0,2]-D[:,2,0],D[:,1,0]-D[:,0,1]],1)/2;m=np.linalg.norm(ax,axis=1);return unit(ax[m.argmax()]),np.degrees(np.arcsin(min(1,m.max())))
def limbs(c):
    # Constant turns from the game's bone axes (-Y along, X hinge) to the source bone's.
    C={}
    for s,k in SIDES:
        for up,lo,end,flex in(('UpperArm','Forearm','Hand',-1),('Thigh','Calf','Foot',1)):
            h,bend=c.hinge(s+up,s+lo)
            assert bend<12 or h[2]<-.99,(c.name,s+up,h)  # A straight limb says nothing about its hinge.
            for a,b in((up,lo),(lo,end)):C[s+a]=frame(-c.along(s+a,s+b),np.array([0,0,-1.])*flex)
    return C
def hand(c,s):  # fingers point down -Y, the thumb side is +Z
    at=lambda n:c.P[s+n];return frame_z(at('Hand')-(at('Finger2')+at('Finger3'))/2,at('Finger1')-at('Finger4'))
def neutral(c,body):
    # Zero of torso, head, feet, clavicles and thumbs, from standing still.
    C={}
    for b in('Pelvis','Spine','Spine1','Spine2','Neck','Head'):
        m=average(c.R[b]);up=unit(m[:,0]*[0,1,1]);z=np.array([np.sign(m[0,2]),0,0.]);C[b]=np.stack([up,np.cross(z,up),z],-1).T
    for s,k in SIDES:
        for a,b in(('Foot','Toe0'),('Toe0','Toe0Nub')):
            d=(c.P[s+b]-c.P[s+a]).mean(0)*[1,0,1];C[s+a]=average(c.R[s+a]).T@frame(np.array([0,1.,0]),np.cross([0,1.,0],unit(d)))
        C[s+'Clavicle']=average(c.R[s+'Clavicle']).T@between(body.off[body.ix['shoulder'+k]],(c.P[s+'UpperArm']-c.P[s+'Clavicle']).mean(0))
        C[s+'thumb']=average(T_(hand(c,s))@c.R[s+'Finger0'])
    C['leg']=np.mean([np.linalg.norm(c.P[s+a]-c.P[s+b],axis=1).mean() for s,_ in SIDES for a,b in(('Calf','Thigh'),('Foot','Calf'))])*2
    C['sole']=np.mean([c.P[s+'Foot'][:,1].mean() for s,_ in SIDES]);C['at']=(c.P['L Thigh']+c.P['R Thigh']).mean(0)/2*[1,0,1]
    return C

def retarget(c,N,body):
    L=limbs(c);G={};R=c.R;note=dict(arm=0,leg=0)
    G['hips']=R['Pelvis']@N['Pelvis'];G['spine']=average([R['Spine']@N['Spine'],R['Spine1']@N['Spine1']]);G['chest']=R['Spine2']@N['Spine2'];G['neck']=R['Neck']@N['Neck'];G['head']=R['Head']@N['Head']
    S=body.leg/N['leg'];hips=((c.P['L Thigh']+c.P['R Thigh'])/2-N['at'])*S;hips[:,1]+=body.sole-N['sole']*S-body.off[body.ix['hip1']][1];hips+=body.rest*[1,0,1]
    for s,k in SIDES:
        G['clavicle'+k]=R[s+'Clavicle']@N[s+'Clavicle'];G['shoulder'+k]=R[s+'UpperArm']@L[s+'UpperArm'];elbow=R[s+'Forearm']@L[s+'Forearm']
        flat=hand(c,s);palm=turn_y(body.palm[k]);wrist=flat@palm.T
        # Hands here roll at the wrist alone. Give the forearm half, or the skin wrings.
        rel=mat2q(T_(elbow)@wrist);roll=2*np.arctan2(rel[:,1],rel[:,3]);roll=(roll+np.pi)%(2*np.pi)-np.pi;note['roll'+k]=roll
        G['elbow'+k]=elbow@turn_y(roll*.55);G['wrist'+k]=wrist
        def seg(i,a,b):
            z=R[f'{s}Finger{i}{a}'][:,:,2];z=z*np.sign((z*flat[:,:,2]).sum(-1,keepdims=True));return frame_z(c.P[f'{s}Finger{i}{a}']-c.P[f'{s}Finger{i}{b}'],z)
        G['fingers'+k]=average([seg(i,'','1') for i in'1234']);G['tips'+k]=average([seg(i,a,b) for i in'1234' for a,b in(('1','2'),('2','Nub'))])
        G['thumb'+k]=wrist@palm@(T_(flat)@R[s+'Finger0'])@N[s+'thumb'].T@palm.T@body.hold['thumb'+k]
        # Legs: the same path of the ankle about the hip, scaled, with the knee in the recorded plane.
        thigh=R[s+'Thigh']@L[s+'Thigh'];d=(c.P[s+'Foot']-c.P[s+'Thigh'])*S;far=np.minimum(np.linalg.norm(d,axis=1),body.leg-1e-3)
        a,b=body.thigh,body.shin;knee=np.pi-np.arccos(np.clip((a*a+b*b-far**2)/(2*a*b),-1,1));bend=np.stack([0*knee,-a-b*np.cos(knee),-b*np.sin(knee)],-1)
        G['hip'+k]=between((thigh@bend[...,None])[...,0],d)@thigh;G['knee'+k]=G['hip'+k]@turn_x(knee)
        G['ankle'+k]=R[s+'Foot']@N[s+'Foot'];G['toe'+k]=R[s+'Toe0']@N[s+'Toe0']
        for u,w,t,m in(('UpperArm','Forearm','shoulder','arm'),('Forearm','Hand','elbow','arm'),('Thigh','Calf','hip','leg'),('Calf','Foot','knee','leg')):
            note[m]=max(note[m],np.degrees(np.arccos(np.clip((unit(c.P[s+w]-c.P[s+u])*-G[t+k][:,:,1]).sum(-1),-1,1))).max())
    q=np.stack([mat2q(T_(G[body.names[p]])@G[n] if p>=0 else G[n]) for n,p in zip(body.names,body.parent)],1)
    return steady(q),(hips-body.rest)/body.leg,note

# ---------------------------------------------------------------- clips
def pose(body,q,h):return body.world({b:q2mat(q[:,i]) for b,i in body.ix.items()},body.rest+h*body.leg)
def same(a,b):return a*np.where((a*b).sum(-1,keepdims=True)<0,-1,1)
def gait(c,q,h,body,n):
    N=c.n-1;R,P=pose(body,q,h);travel=(h[-1]-h[0])*[1,0,1];h=h-np.arange(c.n)[:,None]/N*travel;h[:,[0,2]]-=h[:-1,[0,2]].mean(0)
    # Foot falls: the moment the heel is furthest ahead of the hips, refined between frames.
    def strike(k):
        z=(P['ankle'+k]-P['hips'])[:-1,2];i=int(z.argmax());a,b,d=z[i-1],z[i],z[(i+1)%N];return (i+.5*(a-d)/(a-2*b+d))%N
    l,r=strike('1'),strike('-1');half=(r-l)%N;at=np.arange(n)/n;src=(l+np.where(at<.5,at*2*half,half+(at-.5)*2*(N-half)))%N
    q=np.concatenate([q[:-1],same(q[:1],q[-2:-1])]);h=np.concatenate([h[:-1],h[:1]])
    return steady(sample(q,src,True)),sample(h,src),N/c.fps,half/N
def slip(F):  # contact speed of the lowest sole point, per side: how far it slides back in a frame
    out=[]
    for k in(0,1):
        z=F[:,k];n=len(z);i=z[:,:,1].argmin(1);nxt=np.roll(z,-1,0);j=np.where(nxt[np.arange(n),i,1]<nxt[np.arange(n),np.roll(i,-1),1]+.004,i,np.roll(i,-1))
        out.append((nxt[np.arange(n),j]-z[np.arange(n),j],np.maximum(z[np.arange(n),i,1],np.roll(z[:,:,1].min(1),-1))))
    return out
def planted(d,y):  # longest unbroken stretch, round the cycle, on the ground and moving back
    n=len(y);on=(y<.02)&(d[:,2]<.4*np.median(d[y<.02,2]));best=(0,0)
    for a in range(n):
        m=0
        while m<n and on[(a+m)%n]:m+=1
        if m>best[0]:best=(m,a)
    out=np.zeros(n,bool);out[(best[1]+np.arange(best[0]))%n]=True;return out
def plant(body,q,h,dur):
    # Recorded feet creep a little against an even body speed. Move each ankle so the contact point
    # keeps exact pace with the ground, and let the error out while the foot swings.
    n=len(q);R,P=pose(body,q,h);F=np.stack([body.soles(R,P,k) for k in('1','-1')],1);sl=slip(F);down=[planted(*x) for x in sl]
    V=-np.median(np.concatenate([d[on,2] for (d,_),on in zip(sl,down)]));q=q.copy()
    for (d,_),on,k in zip(sl,down,('1','-1')):
        run=np.roll(on,-int(np.where(~on)[0][0]));shift=int(np.where(~on)[0][0])  # start inside the swing
        a=int(np.where(run)[0][0]);b=int(np.where(run)[0][-1])+1;dd=np.roll(d,-shift,0);e=np.zeros((n+1,3));step=-dd[a:b]*[1,0,1];step[:,2]-=V
        e[a+1:b+1]=np.cumsum(step,0);e[a:b+1]-=e[a:b+1].mean(0)
        gap=n-(b-a);t=np.arange(1,gap)/gap;t=(t*t*(3-2*t))[:,None];ease=e[b]*(1-t)+e[a]*t;e[0]=e[n] if b==n else e[0];e=e[:n];e[(b+np.arange(1,gap))%n]=ease;e=np.roll(e,shift,0)
        i=body.ix;hip=P['hip'+k];was=P['ankle'+k]-hip;d2=was+e;far=np.minimum(np.linalg.norm(d2,axis=1),body.leg-5e-4);u,l=body.thigh,body.shin
        knee=np.pi-np.arccos(np.clip((u*u+l*l-far**2)/(2*u*l),-1,1));bend=np.stack([0*knee,-u-l*np.cos(knee),-l*np.sin(knee)],-1);G=between((R['hip'+k]@bend[...,None])[...,0],d2)@R['hip'+k];K=G@turn_x(knee)
        for name,m in(('hip',T_(R['hips'])@G),('knee',turn_x(knee)),('ankle',T_(K)@R['ankle'+k])):q[:,i[name+k]]=mat2q(m)
    return steady(q),V*n/dur
def loop(q,h,fps,lo,hi,start=0,end=None,fade=.4):
    # Best place to cut: pose, height and movement agree at both ends. Then ease the end into the lead-in.
    end=len(q) if end is None else min(end,len(q));f=int(fade*fps);best=(1e9,0,0);v=np.gradient(q,axis=0)*fps*.15
    for a in range(start+f,end-int(lo*fps),2):
        for b in range(a+int(lo*fps),min(end-1,a+int(hi*fps)),2):
            s=np.sign((q[a]*q[b]).sum(-1,keepdims=True));d=((q[a]-s*q[b])**2).sum()+((v[a]-s*v[b])**2).sum()+40*((h[a]-h[b])**2).sum()
            if d<best[0]:best=(d,a,b)
    _,a,b=best;q1,h1=q[a:b].copy(),h[a:b].copy()
    for i in range(f):
        t=(i+1)/(f+1);t=t*t*(3-2*t);j=b-a-f+i;q1[j]=unit(q1[j]*(1-t)+same(q[a-f+i],q1[j])*t);h1[j]=h1[j]*(1-t)+h[a-f+i]*t
    return q1,h1,best
def resample(q,h,fps,closed):
    n=len(q);dur=n/fps if closed else (n-1)/fps;m=max(2,round(dur*FPS)+(not closed));at=np.arange(m)*(n/m if closed else (n-1)/(m-1))
    if closed:q=np.concatenate([q,same(q[:1],q[-1:])]);h=np.concatenate([h,h[:1]])
    return steady(sample(q,at,True)),sample(h,at),dur
# name: file, kind, option (frames in a cycle, or shortest and longest loop in seconds).
# m idles, looks, sits, waves and shrugs end in 0, f in 1.
CLIPS={
 'idle0':('m_idle_neutral_01','loop',(5,8)),'idle1':('f_idle_neutral_01','loop',(5,8)),
 'look0':('m_idle_look_around_01','once',None),'look1':('f_idle_look_around_01','once',None),
 'shift0':('m_idle_waiting_01','loop',(4,6)),'shift1':('f_idle_waiting_01','loop',(4,6)),
 'phone0':('m_cell_phone_textmessage','loop',(3,5)),'phone1':('f_cell_phone_textmessage','loop',(3,5)),
 'talk0':('m_gestic_talk_neutral_01','loop',(4,6)),'talk1':('f_gestic_talk_neutral_01','loop',(4,6)),
 'laugh0':('m_gestic_laugh_loud','once',None),'laugh1':('f_gestic_laugh_low','once',None),
 'walkm0':('m_walk_neutral_01','gait',28),'walkm1':('m_walk_cool_01','gait',28),'walkm2':('m_walk_stroll_01','gait',32),'walkm3':('m_walk_fast_01','gait',28),
 'walkf0':('f_walk_neutral_01','gait',28),'walkf1':('f_walk_self-assured','gait',28),'walkf2':('f_walk_cool_01','gait',28),
 'jog0':('m_run_slow_01','gait',24),'jog1':('f_run_slow_01','gait',24),'run0':('m_run_fast_01','gait',24),'run1':('f_run_fast_01','gait',24),
 'sit0':('m_sit_chair_breathe_01','loop',(4,6)),'sit1':('f_sit_chair_breathe_01','loop',(4,6)),
 'down0':('m_sit_down_chair_01','once',None),'down1':('f_sit_down_chair_01','once',None),
 'up0':('m_sit_stand_up_chair_01','once',None),'up1':('f_sit_stand_up_chair_01','once',None),
 'wave0':('m_wave_01','raised',None),'wave1':('f_wave_01','raised',None),
 'shrug0':('m_gestic_shrug_01','once',None),'shrug1':('f_gestic_shrug_01','once',None),
 'cheer':('m_cheer_01','loop',(4,7)),
 'dance0':('m_dancing_cool','loop',(4.5,8)),'dance1':('m_dancing_neutral','loop',(4.5,8)),'dance2':('m_dancing_silly','loop',(4.5,8)),'dance3':('f_dancing_cool','loop',(4.5,8)),
}
def pack(q):
    # Three int16 each: the largest part is dropped and its index sits in the low bits of the first two.
    i=np.abs(q).argmax(-1);q=q*np.where(np.take_along_axis(q,i[...,None],-1)<0,-1,1)
    v=np.round(np.take_along_axis(q,np.array([[1,2,3],[0,2,3],[0,1,3],[0,1,2]])[i],-1)*np.sqrt(2)*16383).astype(np.int32)*2
    v[...,0]|=i&1;v[...,1]|=i>>1;return v.astype('<i2')
def bake(cache,person,dest,only=None):
    body=Body(person);load=lambda n:Clip(f'{cache}/{n}.npz');N={g:neutral(load(g+'_idle_breathe_01'),body) for g in'mf'};out={};blob=[];size=0
    print('palm deg',np.degrees([body.palm['1'],body.palm['-1']]).round(1),'legs m',[round(N[g]['leg'],3) for g in'mf'],round(body.leg,3))
    for name,(file,kind,opt) in CLIPS.items():
        if only and name not in only:continue
        c=load(file);q,h,note=retarget(c,N[file[0]],body);extra={};closed=kind!='once'
        if kind=='gait':q,h,dur,half=gait(c,q,h,body,opt)
        elif kind=='loop':
            q,h,cut=loop(q,h,c.fps,*opt);extra['cut']=(round(cut[1]/c.fps,1),round(cut[2]/c.fps,1),round(cut[0],3));q,h,dur=resample(q,h,c.fps,True)
        elif kind=='raised':  # only the part with the hand up, repeated
            up=np.where(c.P['R Hand'][:,1]>c.P['R UpperArm'][:,1]+.08)[0];q,h,cut=loop(q,h,c.fps,.6,1.9,max(0,up[0]-4),up[-1]+1,.13);extra['cut']=(round(cut[1]/c.fps,1),round(cut[2]/c.fps,1),round(cut[0],3));q,h,dur=resample(q,h,c.fps,True)
        else:q,h,dur=resample(q,h,c.fps,False)
        def feet():
            R,P=pose(body,q,h);return np.stack([body.soles(R,P,k) for k in('1','-1')],1)  # time, side, point, xyz
        low=feet()[...,1].min((1,2));h[:,1]-=(np.percentile(low,8) if kind=='gait' else np.median(low))/body.leg
        F=feet();info=dict(n=len(q),dur=round(dur,4),loop=int(closed),at=size)
        if kind=='gait':
            was=F
            for _ in range(3):q,speed=plant(body,q,h,dur)
            F=feet();v=np.concatenate([-d[planted(d,y),2] for d,y in slip(F)])*len(q)/dur;info.update(speed=round(float(speed),4),stride=round(float(speed*dur/body.leg),5));extra.update(half=round(float(half),3),spread=np.round(np.percentile(v,[5,95]),2),samples=len(v))
        b=np.concatenate([pack(q).reshape(len(q),-1),np.round(h*16000).astype('<i2')],1).tobytes();blob.append(b);size+=len(b);out[name]=info
        r=np.degrees([note['roll1'].min(),note['roll1'].max(),note['roll-1'].min(),note['roll-1'].max()]).round()
        print(name,file,{k:v for k,v in info.items() if k!='at'},'arm %.2f leg %.2f deg'%(note['arm'],note['leg']),'roll',r,'low',F[...,1].min().round(3),extra,flush=True)
    hold={k:np.round(mat2q(v),5).tolist() for k,v in body.hold.items()};j=lambda x:json.dumps(x,separators=(',',':'))
    text=f'// Generated by tools/people/motion.py from Microsoft Rocketbox recordings, MIT licence: see ROCKETBOX-LICENSE.md.\nexport const bones={j(body.names)}\nexport const hold={j(hold)}\nexport const palm={j({k:round(v,4) for k,v in body.palm.items()})}\nexport const clips={j(out)}\nexport const data="{base64.b64encode(b"".join(blob)).decode()}"\n'
    open(dest,'w').write(text);print('frames',sum(c['n'] for c in out.values()),'KB',len(text)//1024)
if __name__=='__main__':
    a=sys.argv[2:]
    if sys.argv[1]=='extract':extract(*a)
    else:bake(*a[:3],a[3].split(',') if len(a)>3 else None)
