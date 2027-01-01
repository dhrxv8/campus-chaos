"""Check each half second of the AAC exports against the supplied recording.
The isolated music is never saved. No device playback is required.
"""
import hashlib
import json
from pathlib import Path
import sys
from subprocess import check_output
import numpy as np
from scipy import signal
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'gameaudio'))
from mix import meter

base = Path(__file__).resolve().parents[2]
work = base / 'test-results' / 'v2'
sr = 24000
def audio(file):
    data = check_output(['ffmpeg','-nostdin','-v','error','-i',str(file),'-map','0:a:0','-vn',
                         '-ar',str(sr),'-ac','1','-f','f32le','pipe:1'])
    return np.frombuffer(data, dtype='<f4')

def correlated(x,y):
    # Suppress steady bass that can conceal a displaced edit.
    band = signal.butter(3,140,btype='highpass',fs=sr,output='sos')
    a,b = (signal.sosfilt(band, v) for v in (x,y))
    size = sr//2
    counts = []
    for i in range(0,len(x)-size+1,size):
        u,v = a[i:i+size],b[i:i+size]
        counts.append(float(np.dot(u,v) / (np.linalg.norm(u)*np.linalg.norm(v)+1e-12)))
    return counts

track = Path(sys.argv[1])
original = audio(track)
for name, label, count in [('first','First-Period',1164), ('long','Student-Continuous',2160)]:
    master = base / 'cinematic' / 'exports' / ('CAMPUS-CHAOS-'+label+'.mp4')
    meta = json.loads((work / (name+'-audio.json')).read_text())
    assert hashlib.sha256(track.read_bytes()).hexdigest() == meta['source_sha256']
    probe = json.loads(check_output(['ffprobe','-v','error','-show_streams','-of','json',str(master)]))
    v,a = probe['streams']
    assert (v['width'], v['height'], v['avg_frame_rate'], int(v['nb_frames'])) == (1920,1080,'24/1',count)
    assert (a['channels'],a['sample_rate'],a['codec_name']) == (2,'48000','aac')
    assert abs(float(v['duration'])-float(a['duration']))<.025
    start = round(sr*meta['source_start'])
    n = round(count*sr/24)
    recording = original[start:start+n]
    mix = audio(master)[:n]
    assert len(mix) == len(recording) == n
    rms = 10*np.log10(np.mean(mix.reshape(-1,sr//2)**2, axis=1)+1e-12)
    matches = correlated(recording,mix)
    report = dict(name=master.name,frames=count,meters=meter(master),windows=len(matches),
                  worst_correlation=round(min(matches),4), worst_at=matches.index(min(matches))*.5,
                  low_windows=[(i*.5,round(v,3)) for i,v in enumerate(matches) if v<.38],
                  former_gap_min=round(min(matches[14:37]),4),min_half_second_rms_db=float(rms.min()))
    (work/(name+'-qc.json')).write_text(json.dumps(report,indent=2)+'\n')
    print(report,flush=True)
    assert not report['low_windows'] and report['meters']['input_tp']<-.5
