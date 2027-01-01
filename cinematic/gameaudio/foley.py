"""Original procedural stereo Foley, 48 kHz / 24-bit. Run with Python 3 + NumPy/SciPy."""
import json
import numpy as np
from scipy import signal
from render import SR, R, TAU, OUT, tm, hz, filt, noise, env, pan, add, write, room

CUES = {}

def stereo(d):
    return np.zeros((round(d*SR), 2))

def export(name, x, onset, peak_time, description):
    write(OUT / (name + '.wav'), x, peak=.88)
    CUES[name] = dict(file=name+'.wav', duration_seconds=round(len(x)/SR, 3),
                      onset_seconds=onset, peak_seconds=peak_time, description=description)

def bird(d, base):
    t=tm(d)
    y=np.zeros(len(t))
    for k in range(3):
        start=k*d/3+R.uniform(0,.015)
        u=np.maximum(t-start,0)
        dur=d*.23*R.uniform(.85,1.1)
        e=np.sin(np.pi*np.clip(u/dur,0,1))**1.6
        f=base*(1+.23*np.sin(np.pi*np.clip(u/dur,0,1))+.11*np.sin(TAU*3.2*u))
        ph=TAU*np.cumsum(f)/SR
        y+=e*(np.sin(ph)+.22*np.sin(2*ph)+.07*np.sin(3*ph))
    return y

def ambience():
    t=tm(20); x=np.zeros((len(t),2))
    for ch in range(2):
        breeze=noise(t,65,620)*.095
        low=noise(t,28,150)*.07
        leaves=noise(t,1300,8500)*.034
        slow=.62+.24*np.sin(TAU*.13*t+ch)+.14*np.sin(TAU*.31*t+1.6)
        gust=.48+.28*np.sin(TAU*.22*t+ch*.8)+.18*np.sin(TAU*.74*t+ch)
        x[:,ch]=(breeze+low)*slow+leaves*gust
        # Palm fronds brushing together in irregular gusts.
        for _ in range(24):
            start=R.uniform(0,19.6); d=R.uniform(.12,.48); u=tm(d)
            rust=noise(u,1100,5800)*np.sin(np.pi*u/d)**2*R.uniform(.014,.037)
            i=int(start*SR); n=min(len(rust),len(t)-i)
            x[i:i+n,ch]+=rust[:n]
    for start,p,base in [(0.8,-.72,2600),(2.4,.68,3400),(4.0,-.5,2900),
                         (6.2,.3,3100),(8.0,-.85,2500),(10.4,.8,3300),
                         (12.0,-.45,2850),(14.7,.55,3650),(17.2,-.7,2800),(18.4,.3,3200)]:
        add(x,pan(bird(.65,base)*.12,p),start)
    # High aircraft, slowly moving across the stereo field.
    phase=TAU*(92*t+2*np.sin(TAU*.041*t))
    plane=(np.sin(phase)+.42*np.sin(2*phase+.5)+.24*np.sin(3*phase))*np.sin(np.pi*t/20)**3
    plane+=noise(t,70,500)*np.sin(np.pi*t/20)**4*.18
    x+=pan(plane*.044, -.85+1.7*t/20)
    x*=env(t,.18,.24)[:,None]
    export('ambience-campus',x,0,10,'20 s wind, palm fronds, scattered birds, distant aircraft')

def step():
    t=tm(.35)
    heel=noise(t,80,1800)*np.exp(-t*31)*.46
    heel+=np.sin(TAU*(105*t+2*(1-np.exp(-t*55))/55))*np.exp(-t*28)*.34
    u=np.maximum(0,t-.075)
    sole=noise(t,260,3800)*np.exp(-u*33)*(t>.075)*.23
    grit=noise(t,1800,9000)*np.exp(-u*21)*(t>.075)*.08
    return (heel+sole+grit)*env(t,.001,.04)

def footsteps():
    x=stereo(3.15)
    starts=[.22,.74,1.25,1.77,2.28,2.81]
    for j,s in enumerate(starts):
        v=(.78,.95,.82,1,.78,.68)[j]
        add(x,pan(step()*v,(-.28 if j%2==0 else .28)),s)
    export('footsteps-concrete',room(x,.12),.22,.74,'Six alternating shoe contacts on gritty concrete')

def scooter():
    t=tm(6.4); u=t-3.25
    dist=np.sqrt(u*u*.95+0.29)
    doppler=1-.11*u/np.sqrt(u*u+.30)
    f=(112+12*np.tanh(-u*1.6)+3*np.sin(TAU*2.1*t))*doppler
    ph=TAU*np.cumsum(f)/SR
    motor=np.zeros(len(t))
    for k in range(1,13):
        motor+=np.sin(k*ph+.21*k)*np.exp(-k/7)/k**.66
    motor+=noise(t,110,1900)*.18
    motor=filt(motor,45,2700)
    level=(1/(.65+dist**1.8))*env(t,.4,.5)
    x=pan(motor*level,-.95+1.9*t/6.4)
    road=noise(t,700,4800)*level*.08
    x+=pan(road,-.95+1.9*t/6.4)
    export('scooter-pass',x,.05,3.25,'Small motor approaches, passes center and recedes')

def skateboard():
    t=tm(4.5); u=t-.30
    active=np.clip(u*4,0,1)*np.clip((4.2-t)*2,0,1)
    speed=1-.09*t
    grit=noise(t,130,3200)
    wheel=np.sin(TAU*np.cumsum(89*speed)/SR)+.4*np.sin(TAU*np.cumsum(178*speed)/SR)
    ratt=.50+.23*np.sin(TAU*23*t)+.17*np.sin(TAU*37*t)
    roll=(grit*ratt*.20+wheel*.10)*active
    x=pan(roll,-.75+1.5*t/4.5)
    for s,vol in [(.42,.5),(.49,.25),(1.13,.19),(1.85,.24),(2.32,1.0),(2.55,.70),(2.63,.35),(3.44,.23)]:
        z=tm(.17)
        cl=(noise(z,500,5800)*.30+np.sin(TAU*440*z)*.22)*np.exp(-z*38)*env(z,.001,.03)
        add(x,pan(cl*vol,-.75+1.5*s/4.5),s)
    export('skateboard-roll',x,.30,2.32,'Urethane wheel rattle, deck pop and landing')

def crash():
    t=tm(3.4); u=np.maximum(t-.35,0); a=t>=.35
    th=np.sin(TAU*(60*u+16*(1-np.exp(-u*30))/30))*np.exp(-u*13)
    burst=noise(t,120,9500)*np.exp(-u*18)*a
    x=pan((th*.8+burst*.48)*a,0)
    for _ in range(95):
        s=.39+R.exponential(.42); d=R.uniform(.025,.13); z=tm(d)
        f=R.uniform(1200,8500)
        shard=(np.sin(TAU*f*z)+noise(z,1200,10000)*.3)*np.exp(-z*R.uniform(45,115))*env(z,.001,.012)
        add(x,pan(shard*R.uniform(.015,.11),R.uniform(-.95,.95)),s)
    export('crash-debris',room(x,.30),.35,.35,'Heavy impact followed by bright scattered fragments')

def thunder():
    t=tm(7); u=np.maximum(0,t-.55); a=t>=.55
    crack=noise(t,500,9500)*np.exp(-u*19)*a*.6
    roll=noise(t,25,180)*np.exp(-u*.72)*np.minimum(1,u*12)*a
    roll*=.75+.2*np.sin(TAU*2.3*u)+.15*np.sin(TAU*5.1*u)
    x=np.column_stack((crack+roll*.68,crack+np.roll(roll,round(.017*SR))*.76))
    x*=env(t,.01,.8)[:,None]
    export('thunder-roll',x,.55,.62,'Sharp crack opening into a broad low thunder roll')

def whoosh(name, reverse=False):
    t=tm(1.45); q=np.clip((t-.08)/1.26,0,1)
    e=np.sin(np.pi*q)**(2.5 if reverse else 1.6)
    n=noise(t,130,9500)
    # Doppler-like spectral motion from a sequence of overlapping noise bands.
    y=np.zeros(len(t))
    for f in (230,480,950,1900,3800,7100):
        center=(5.5-4.5*q if reverse else 1+4.5*q)
        w=np.exp(-((np.log2(f/350)-center*.72)/1.28)**2)
        y+=filt(n,max(50,f*.67),min(18000,f*1.4))*w
    y+=np.sin(TAU*np.cumsum(110+260*(1-q if reverse else q))/SR)*.12
    x=pan(y*e,-.8+1.6*q)
    export(name,x,.08,round(.08+1.26*(.5),2),'Air sweep with moving spectral focus and stereo motion')

def impact():
    t=tm(2.25); u=np.maximum(0,t-.22); a=t>=.22
    sub=np.sin(TAU*(43*u+95*(1-np.exp(-u*30))/30))*np.exp(-u*5.6)*a
    click=noise(t,450,4800)*np.exp(-u*55)*a*.25
    tail=noise(t,70,450)*np.exp(-u*9)*a*.18
    x=pan((sub+click+tail)*env(t,.001,.25),0)
    export('sub-impact',x,.22,.23,'Low tuned cinematic impact with short transient')

def shutter():
    x=stereo(.85)
    for s,v in [(.20,1),(.258,.62),(.31,.30)]:
        t=tm(.12)
        z=(noise(t,1100,9500)*.48+np.sin(TAU*1250*t)*.09)*np.exp(-t*66)*env(t,.0005,.018)
        add(x,pan(z*v,-.10),s)
    t=tm(.25)
    motor=noise(t,800,3100)*np.exp(-t*21)*env(t,.002,.05)*.11
    add(x,pan(motor,.10),.34)
    export('camera-shutter',x,.20,.20,'Mechanical shutter snaps and brief winding motion')

def crowd():
    t=tm(20); x=np.zeros((len(t),2))
    # Nonverbal, synthesized vowel-like crowd murmur, with no words or recordings.
    for j in range(52):
        d=R.uniform(1.1,3.6); z=tm(d); f=R.uniform(105,245)
        jitter=.004*np.sin(TAU*R.uniform(3,6)*z)+.016*np.sin(TAU*R.uniform(.7,1.8)*z)
        ph=TAU*f*np.cumsum(1+jitter)/SR
        v=np.zeros(len(z))
        form=[(R.uniform(420,700),110),(R.uniform(950,1550),180),(R.uniform(2100,2800),240)]
        for k in range(1,28):
            kf=k*f
            a=sum(np.exp(-((kf-c)/bw)**2) for c,bw in form)
            v+=np.sin(k*ph+R.uniform(0,TAU))*a/(k**.55)
        mod=np.maximum(0,np.sin(TAU*R.uniform(2,4)*z+R.uniform(0,TAU)))**.65
        v*=env(z,.20,.35)*mod*R.uniform(.014,.038)
        add(x,pan(v,R.uniform(-.92,.92)),R.uniform(0,19))
    for ch in range(2):
        x[:,ch]+=noise(t,350,3000)*.012
    x*=env(t,.35,.45)[:,None]
    export('students-crowd',room(x,.5),0,9,'20 s diffuse nonverbal student gathering, no intelligible speech')

def party():
    t=tm(7); x=stereo(7)
    # A brief group cheer and loose handclaps, without spoken words.
    for j in range(23):
        s=R.uniform(.45,4.5); d=R.uniform(.35,1.45); z=tm(d)
        f=R.uniform(220,510); q=z/d
        ph=TAU*np.cumsum(f*(1+.24*np.sin(np.pi*q)-.08*q))/SR
        voice=np.sin(ph)+.32*np.sin(2*ph)+.12*np.sin(3*ph)
        voice=filt(voice,350,3200)*np.sin(np.pi*q)**1.4
        add(x,pan(voice*R.uniform(.012,.038),R.uniform(-.92,.92)),s)
    for j in range(72):
        s=R.uniform(1.0,5.5); z=tm(.17)
        clap=(noise(z,750,8000)*np.exp(-z*33)+noise(z,1600,7000)*np.exp(-np.maximum(0,z-.014)*50)*(z>.014)*.4)
        add(x,pan(clap*env(z,.001,.025)*R.uniform(.014,.045),R.uniform(-.95,.95)),s)
    x*=env(t,.3,.6)[:,None]
    export('students-party',room(x,.4),.45,3,'Nonverbal group cheers and loosely timed handclaps')

def aura(positive):
    t=tm(1.9); q=np.maximum(0,t-.15); a=t>=.15
    x=stereo(1.9)
    if positive:
        for j,n in enumerate([74,78,81,86,90]):
            s=.15+j*.068; z=tm(1.9-s); f=hz(n)
            ph=TAU*(f*z+.001*f*np.sin(TAU*5*z)/(TAU*5))
            tone=(np.sin(ph)+.32*np.sin(2*ph)*np.exp(-z*5)+.13*np.sin(3*ph)*np.exp(-z*9))
            tone*=np.exp(-z*3.1)*env(z,.009,.12)
            add(x,pan(tone,(-.65+j*.32)),s)
        x=room(x,.38)
        export('aura-bright',x,.15,.22,'Ascending crystalline shimmer with a soft tail')
    else:
        ph=TAU*(122*q-35*q*q/2)
        tone=(np.sin(ph)+.4*np.sin(1.47*ph)+.23*np.sin(2.1*ph))*np.exp(-q*3)*a
        grit=noise(t,350,2600)*np.exp(-q*9)*a*.18
        x=pan((tone+grit)*env(t,.018,.22),0)
        export('aura-negative',room(x,.22),.15,.17,'Descending dissonant warning pulse')

def main():
    ambience(); footsteps(); scooter(); skateboard(); crash(); thunder()
    whoosh('whoosh-rise'); whoosh('whoosh-fall',True)
    impact(); shutter(); crowd(); aura(True); aura(False); party()
    (OUT/'cues.json').write_text(json.dumps(CUES,indent=2)+'\n')

if __name__ == '__main__':
    main()
