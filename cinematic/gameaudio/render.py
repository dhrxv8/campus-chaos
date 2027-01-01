"""Deterministic original Campus Chaos opening score and synthesized game Foley.
Run with /opt/anaconda3/bin/python3 cinematic/gameaudio/render.py from the repo root.
All audio is generated locally; no samples, recordings, or external assets are used.
"""
from pathlib import Path
import wave
import numpy as np
from scipy import signal

SR = 48000
R = np.random.default_rng(9041997)
TAU = 2*np.pi
ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent.parent / 'test-results' / 'premiere' / 'foley'
OUT.mkdir(parents=True, exist_ok=True)

def tm(d):
    return np.arange(round(d*SR), dtype=np.float64)/SR

def hz(n):
    return 440*2**((n-69)/12)

def filt(x, lo=0, hi=0, order=2):
    if lo and hi: sos=signal.butter(order, [lo,hi], fs=SR, btype='bandpass', output='sos')
    elif lo: sos=signal.butter(order, lo, fs=SR, btype='highpass', output='sos')
    else: sos=signal.butter(order, hi, fs=SR, btype='lowpass', output='sos')
    return signal.sosfilt(sos, x, axis=0)

def noise(t, lo=0, hi=0):
    x=R.standard_normal(len(t))
    if lo or hi: x=filt(x,lo,hi)
    return x / max(np.std(x), 1e-9)

def env(t, attack=.02, release=.12):
    return np.minimum(1,t/max(attack,1e-5)) * np.minimum(1, np.maximum(0,(t[-1]-t)/max(release,1e-5)))

def pan(x, p=0):
    a=(np.clip(p,-1,1)+1)*np.pi/4
    return np.column_stack((x*np.cos(a), x*np.sin(a)))

def add(dst, x, at):
    i=round(at*SR)
    if i<0: x=x[-i:];i=0
    n=min(len(x),len(dst)-i)
    if n>0: dst[i:i+n]+=x[:n]

def write(path, x, peak=.92, gain=None):
    x=np.asarray(x)
    x=x * (peak/max(1e-9,np.max(np.abs(x))) if gain is None else gain)
    q=np.clip(np.rint(x*8388607),-8388608,8388607).astype(np.int32)
    b=np.stack((q&255,(q>>8)&255,(q>>16)&255),axis=-1).astype(np.uint8)
    with wave.open(str(path),'wb') as f:
        f.setnchannels(2); f.setsampwidth(3); f.setframerate(SR); f.writeframes(b.tobytes())
    print(f'{path}: {len(x)/SR:.2f}s peak {np.max(np.abs(x)):.3f}',flush=True)

def piano(n, d, v=1):
    t=tm(d); f=hz(n)
    # Stiff-string partials with slightly detuned unison strings and double decay.
    B=0.00010 * 2**((n-60)/20)
    y=np.zeros((len(t),2))
    for k in range(1,22):
        fk=f*k*np.sqrt((1+B*k*k)/(1+B))
        if fk>18000: break
        amp=(np.sin(k*np.pi*.16)**2+.12)/k**1.23
        decay=(.85+.035*(72-n)) * k**.63
        decay=max(.26,decay)
        shape=(.69*np.exp(-t*decay*1.65)+.31*np.exp(-t*decay*.45))
        for j,det in enumerate((-.00075,0,.00068)):
            if n<52 and j==2: continue
            phase=TAU*fk*(1+det)*t + R.uniform(-.17,.17)
            s=amp*shape*np.sin(phase)*(.46 if j==1 else .27)
            y[:,0]+=s*(1 if j!=2 else .76)
            y[:,1]+=s*(1 if j!=0 else .76)
    hammer=noise(t,900,6500)*np.exp(-t*95)*.035
    y+=hammer[:,None]
    return y*env(t,.002,.11)[:,None]*v

def guitar(n,d,v=1,p=0):
    t=tm(d); f=hz(n); y=np.zeros(len(t))
    # Plucked string modes, a moving bridge resonance and pick scrape.
    for k in range(1,19):
        fk=f*k*np.sqrt(1+.00009*k*k)
        if fk>17000: break
        a=np.sin(k*np.pi*.23)*np.sin(k*np.pi*.39)/k**1.13
        y+=a*np.sin(TAU*fk*t)*np.exp(-t*(2.4+.39*k))
    body=filt(noise(t,180,1800),hi=1300)*np.exp(-t*70)*.024
    return pan((y+body)*env(t,.003,.08)*v,p)

def pad(n,d,v=1,p=0,strings=False):
    t=tm(d); f=hz(n); out=np.zeros((len(t),2))
    for j,det in enumerate((-.0028,-.0012,.0004,.0017,.0032)):
        vib=0.0018 if strings else .0008
        phase=TAU*f*((1+det)*t + vib*np.sin(TAU*(4.6+j*.13)*t)/(TAU*(4.6+j*.13)))
        x=np.zeros(len(t))
        for k in range(1,13 if strings else 8):
            if k*f>16000: break
            a=(1/k**(.92 if strings else 1.8))
            if strings: a*=.66+.34*np.cos(k*.72+j*.24)**2
            x+=a*np.sin(k*phase+j*.9+k*.31)
        out+=pan(x/5,np.clip(p+(j-2)*.19,-1,1))
    a=.39 if strings else .55
    e=env(t,a,.6)*(.88+.12*np.sin(TAU*(.41 if strings else .22)*t))
    return out*e[:,None]*v

def bass(n,d,v=1):
    t=tm(d);f=hz(n)
    p=TAU*f*t
    x=np.sin(p)+.27*np.sin(2*p)*np.exp(-t*4)+.1*np.sin(3*p)*np.exp(-t*9)
    return pan(x*env(t,.012,.09)*np.exp(-t*1.4)*v,0)

def synth_pluck(n,d):
    t=tm(d); f=hz(n); ph=TAU*f*t
    x=np.zeros(len(t))
    for k in range(1,10):
        if f*k>16000: break
        x+=np.sin(k*ph+.18*np.sin(TAU*4.1*t)*k)*np.exp(-t*(3.5+k*1.1))/k**1.35
    e=env(t,.008,.12)
    return np.column_stack((x*e, np.roll(x*e,round(.009*SR))*.82))

def drum(kind,v=1,p=0):
    if kind=='kick':
        t=tm(.44)
        ph=TAU*(49*t+95*(1-np.exp(-t*34))/34)
        x=np.sin(ph)*np.exp(-t*12)+noise(t,800,4500)*np.exp(-t*110)*.08
    elif kind=='snare':
        t=tm(.32)
        x=noise(t,800,11500)*np.exp(-t*19)*.38 + np.sin(TAU*(185*t+2*(1-np.exp(-t*50))/50))*np.exp(-t*24)*.37
        x+=noise(t,2200,8000)*np.exp(-np.maximum(t-.014,0)*42)*(t>.014)*.14
    elif kind=='hat':
        t=tm(.115);x=noise(t,6500,16000)*np.exp(-t*50)*.29
    elif kind=='open':
        t=tm(.34);x=noise(t,5600,15000)*np.exp(-t*14)*.2
    elif kind=='shaker':
        t=tm(.16)
        x=noise(t,3400,11000)*np.sin(np.pi*np.clip(t/.115,0,1))**2*.18
    elif kind=='cymbal':
        t=tm(1.35)
        x=noise(t,4400,15500)*np.exp(-t*3.6)*.18
    else:
        t=tm(.2);x=noise(t,1400,9000)*np.exp(-t*30)*.23
    return pan(x*env(t,.0015,.025)*v,p)

def room(x, amount=.20):
    # Stereo diffuse room response with distinct early reflections.
    t=tm(1.65)
    rng=np.random.default_rng(7312)
    ir=np.column_stack([filt(rng.standard_normal(len(t)),180,6700) for _ in range(2)])
    ir*=np.exp(-t[:,None]*4.3)*np.minimum(1,np.maximum(0,t-.018)[:,None]*80)
    for ch in range(2):
        ir[:,ch] *= .32/max(np.sqrt(np.sum(ir[:,ch]**2)),1e-9)
        for sec,a in ((.021,.18),(.038,.12),(.059,.085),(.091,.055)):
            ir[round((sec+ch*.003)*SR),ch]+=a
    wet=np.column_stack([signal.fftconvolve(x[:,c],ir[:,c],mode='full')[:len(x)] for c in range(2)])
    return x+amount*wet

def score():
    from functools import lru_cache
    # D major, with an original melody. Each bar is two seconds at 120 BPM.
    chords=[
      ([38,45,52,54,57,61],38),  # Dmaj9
      ([42,49,52,57,61],42),     # F#m7
      ([43,50,54,57,59],43),    # Gmaj9
      ([45,52,55,59,62],45),    # A9sus
      ([35,42,49,50,54,57],35), # Bm9
      ([43,50,54,57,59],43),
      ([38,45,52,54,57,61],38),
      ([37,45,52,55,59],37),    # A9/C#
      ([35,42,49,50,54,57],35),
      ([43,50,54,57,59],43),
      ([42,45,50,52,57,61],42),
      ([40,47,50,54,55,59],40),  # Em9
      ([43,50,54,57,59],43),
      ([45,52,55,59,61,66],45),  # A13
      ([38,45,52,54,57,59],38),  # D6/9
    ]
    # (beat, pitch, duration in beats, strength). A short answer phrase returns an octave up.
    melody=[
      [(0.5,66,1.1,.78),(1.75,69,.65,.72),(2.5,73,1.25,.81)],
      [(0,69,1.5,.78),(1.75,66,.5,.61),(2.5,64,1.3,.70)],
      [(0,67,1.5,.78),(1.75,71,.6,.66),(2.5,74,1.2,.8)],
      [(0,73,1.5,.8),(2,71,.7,.68),(3,69,.7,.65)],
      [(0,66,1.25,.8),(1.5,69,.7,.72),(2.5,74,1.2,.82)],
      [(0,71,1.3,.8),(1.75,69,.7,.68),(2.75,66,1,.7)],
      [(0,66,.7,.82),(1,69,.65,.78),(2,73,1.2,.9),(3.5,71,.4,.69)],
      [(0,69,1.1,.82),(1.5,64,.65,.70),(2.5,66,.65,.76),(3.25,69,.6,.73)],
      [(0,71,1.3,.84),(1.75,74,.65,.78),(2.5,78,1.15,.88)],
      [(0,76,1.1,.84),(1.5,74,.65,.76),(2.5,71,1.3,.79)],
      [(0,69,.7,.78),(1,73,.7,.8),(2,76,1.1,.86),(3.5,73,.4,.71)],
      [(0,71,1.3,.83),(1.75,67,.7,.72),(2.75,66,.7,.73),(3.5,67,.4,.66)],
      [(0,71,1.2,.84),(1.5,74,.7,.78),(2.5,78,1.2,.88)],
      [(0,76,1.1,.85),(1.5,73,.7,.79),(2.5,71,.7,.75),(3.25,69,.65,.7)],
      [(0,66,.7,.82),(.85,69,.65,.8),(1.75,74,1.6,.91)]
    ]
    N=round(30*SR)
    buses={k:np.zeros((N,2),dtype=np.float32) for k in ('keys','melody','pads','strings','guitar','synth','bass','drums')}
    @lru_cache(None)
    def pk(n): return piano(n,3.2)
    @lru_cache(None)
    def gt(n): return guitar(n,1.25)
    @lru_cache(None)
    def pd(n): return pad(n,4.2,strings=False)
    @lru_cache(None)
    def st(n): return pad(n,4.2,strings=True)
    @lru_cache(None)
    def bs(n): return bass(n,1.0)
    @lru_cache(None)
    def dr(k): return drum(k)
    @lru_cache(None)
    def sy(n): return synth_pluck(n,.85)
    def note(bus, sample, at, dur, vol, pos=0, release=.08):
        x=sample[:min(len(sample),round((dur+release)*SR))].copy()
        t=np.arange(len(x))/SR
        e=np.minimum(1,np.maximum(0,(dur+release-t)/max(release,1e-5)))
        # Preserve stereo image while placing the instrument in the room.
        p=np.clip(pos,-1,1)
        x[:,0]*=np.sqrt(1-.72*p);x[:,1]*=np.sqrt(1+.72*p)
        add(buses[bus],x*e[:,None]*vol,at)
    for bar,(voicing,root) in enumerate(chords):
        at=bar*2
        # Broken left-hand arpeggio and lightly staggered right-hand voicings.
        if bar<6:
            for i,k in enumerate([0,1,2,1]):
                n=voicing[k]
                note('keys',pk(n),at+i*.5+R.uniform(0,.012),.55,.12 if i else .15,-.35,.32)
            for j,n in enumerate(voicing[2:]):
                note('keys',pk(n),at+.24+j*.019,1.35,.082,-.12,.4)
        elif bar<14:
            for beat in (0,1.5,2.75):
                for j,n in enumerate(voicing[2:]):
                    note('keys',pk(n),at+beat*.5+j*.012,.39,.066 if beat else .085,-.2,.13)
        else:
            for j,n in enumerate(voicing):
                note('keys',pk(n),at+j*.026,1.25,.12,-.2,.48)
        for beat,n,d,v in melody[bar]:
            # In the groove the lead is shared by piano and a quiet plucked synth.
            note('melody',pk(n),at+beat*.5+R.uniform(0,.009),d*.5,.19*v,.12,.22)
            if 6<=bar<14:
                note('synth',sy(n+12),at+beat*.5+.012,d*.5,.031*v,-.28,.16)
        for j,n in enumerate(voicing[1:4]):
            note('pads',pd(n),at-.01,1.55 if bar==14 else 1.72,.042,(-.55+j*.5),.27)
        if 2<=bar<=13:
            for j,n in enumerate([voicing[-2]-12,voicing[-1]]):
                note('strings',st(n),at,1.8,.035 if bar<6 else .048,(-.45+j*.9),.2)
        if bar>=6 and bar<14:
            # Offbeat electric/acoustic guitar chops, alternating up and down.
            guitar_beats=(.5,2.5,3.5) if bar<8 else (.5,1.75,2.5,3.5)
            for beat in guitar_beats:
                ns=voicing[2:][::1 if beat in (.5,2.5) else -1]
                for j,n in enumerate(ns):
                    note('guitar',gt(n+12 if n<57 else n),at+beat*.5+j*.014,.18,.105,.52,.12)
            for beat,shift in ((0,0),(1.5,7),(2,0),(3,12),(3.5,7)):
                note('bass',bs(root+shift),at+beat*.5,.20 if beat==3 else .32,.16,0,.08)
            kick_beats=(0,2) if bar<8 else (0,1.75,2,3.25)
            for beat in kick_beats:
                note('drums',dr('kick'),at+beat*.5,.40,.52,0,.02)
            for beat in (1,3):
                note('drums',dr('snare'),at+beat*.5,.28,.40,-.08,.035)
                if bar>=8: note('drums',dr('clap'),at+beat*.5+.016,.17,.12,.35,.025)
            for j in range(0,8,2 if bar<8 else 1):
                note('drums',dr('open' if j==7 else 'hat'),at+j*.25+(0.009 if j%2 else 0),.10,.21 if j%2 else .29,.35,.03)
            if bar>=10:
                for j in range(8):
                    note('drums',dr('shaker'),at+j*.25+.12,.13,.15 if j%2 else .22,-.48,.025)
            if bar in (6,10):
                note('drums',dr('cymbal'),at,1.1,.23,.50,.25)
            if bar==13:
                for j in range(3):
                    note('drums',dr('snare'),at+1.70+j*.095,.14,.13+j*.055,-.08,.02)
        if bar in (4,5):
            for beat in (0,2,3):
                note('bass',bs(root),at+beat*.5,.4,.052,0,.1)
    # Share the same room response, fade and gain across every stem. Apply the
    # master saturation gain equally to each stem so their sum matches the mix.
    fade=env(tm(30),.12,.73)[:,None]
    for k in buses:
        buses[k]=(room(buses[k],.31)*fade).astype(np.float32)
    raw=sum(buses.values())
    sat=np.tanh(raw*1.22)
    ratio=np.divide(sat,raw,out=np.ones_like(raw)*1.22,where=np.abs(raw)>1e-7)
    for k in buses: buses[k]*=ratio
    mix=sum(buses.values())
    gain=.91/max(1e-9,np.max(np.abs(mix)))
    write(ROOT/'intro-score.wav',mix,gain=gain)
    stems=ROOT/'stems'; stems.mkdir(exist_ok=True)
    for k,x in buses.items(): write(stems/f'{k}.wav',x,gain=gain)
    write(ROOT/'intro-score-no-drums.wav',mix-buses['drums'],gain=gain)
    write(ROOT/'intro-score-rhythm.wav',buses['bass']+buses['drums'],gain=gain)
    write(ROOT/'intro-score-no-lead.wav',mix-buses['melody']-buses['synth'],gain=gain)
    print('Score complete',flush=True)

if __name__ == '__main__':
    score()
