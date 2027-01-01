"""Mix the supplied local recording at native speed. No interior music edits."""
import json
from pathlib import Path
import sys
import numpy as np
from mix import SR, FOLEY, OUT, envelope, place, read_wav, meter, limit_gain, write_pcm
from song import decode, sha256

work = OUT.parent / 'v2'
beat = 60 / 146
edits = json.loads((work / 'first.json').read_text())
length = sum(row['frames'] for row in edits) / 24
source = Path(sys.argv[1])
# Fingerprint of the supplied recording in the first Student Cut session.
if sha256(source) != '09b1db021a7d7998e1414a6fee4b65d8420ec461ea240841bc0851478ffa274c':
    raise ValueError('Use the original recording for this timeline.')
track = decode(source)
def mix(name, start, seconds, effects):
    n = round(SR * seconds)
    first = round(SR * start)
    music = track[first:first+n].copy()
    assert len(music) == n and effects.shape == music.shape
    music *= envelope(n, .022, .39)[:, None]
    # Ride the quieter opening into the bass change without gating the voice or the beat.
    points = [(t - start, v) for t, v in [(0,1.55),(6.85,1.55),(7.14,1.22),(32.7,1.22),(33.42,.80),(59.2,.80),(60,1.12),(72.2,1.12),(73,.80),(98,.80),(99.6,1.20)]]
    gain = np.interp(np.arange(n)/SR,*zip(*points)).astype(np.float32)
    y = music * gain[:,None] + effects
    wav = work / (name+'.wav')
    write_pcm(wav,y*.5)
    level = -14 - meter(wav)['input_i']
    for _ in range(3):
        scale = limit_gain(y,.5*10**(level/20),ceiling_db=-2.0)
        write_pcm(wav,y*scale[:,None])
        result = meter(wav)
        if abs(-14-result['input_i']) < .15: break
        level += -14-result['input_i']
    data = dict(source_start=first/SR, seconds=seconds, source_sha256=sha256(source), cuts_inside_recording=0, meter=result)
    (work/(name+'-audio.json')).write_text(json.dumps(data,indent=2)+'\n')
    print(name, data, flush=True)

def effects():
    bed = np.zeros((round(length*SR),2),dtype=np.float32)
    def cue(name, when, gain, offset=0, pan=0):
        sound=read_wav(FOLEY/(name+'.wav'))
        place(bed,sound,when-offset,gain,pan,.012,.09)
    cue('ambience-campus',0,.26)
    cue('footsteps-concrete',12.9*beat,.58,.22)
    cue('thunder-roll',16*beat,.57,.62)
    cue('scooter-pass',26.7*beat,.55,3.25,-.25)
    cue('skateboard-roll',30.4*beat,.48,2.32,.22)
    cue('whoosh-rise',32*beat,.44,.71)
    cue('scooter-pass',37.4*beat,.39,3.25,.36)
    cue('footsteps-concrete',42*beat,.52,.22)
    cue('students-crowd',46*beat,.19)
    cue('whoosh-fall',49*beat,.46,.71)
    cue('camera-shutter',54*beat,.32)
    cue('aura-bright',70*beat,.38)
    cue('crash-debris',74*beat+.49,.49,.35)
    cue('aura-negative',76*beat,.36)
    cue('crash-debris',78*beat+.08,.31,.35)
    cue('scooter-pass',81*beat,.38,3.25,-.24)
    cue('students-party',84*beat,.29)
    cue('whoosh-rise',90*beat,.34,.71)
    cue('footsteps-concrete',94*beat,.38,.22)
    cue('whoosh-rise',104*beat,.57,.71)
    cue('sub-impact',104*beat+.041,.58,.23)
    return bed
# First strong attack is at 7.139s. Use its original lead-in, starting just past encoder silence.
mix('first',7.139-16*beat,length,effects())
# The long cut keeps its original edit and the same source offset as the chase.
mix('long',33.439-18.5,90,read_wav(OUT/'student-fx.wav')*.76)
