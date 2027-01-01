"""Confirm the supplied recording remains aligned after AAC encoding. No audio device is used."""
import hashlib
import json
from pathlib import Path
from subprocess import check_output
import sys
import numpy as np
from scipy import signal

root = Path(__file__).resolve().parents[2]
folder = root/'test-results'/'premiere'
sample_rate = 24000
fps = 24
def at(t):
    return round(t*sample_rate)
def stream(path):
    return np.frombuffer(check_output(['ffmpeg','-nostdin','-v','error','-threads','2','-i',str(path),
        '-map','0:a:0','-vn','-ar',str(sample_rate),'-ac','1','-f','f32le','pipe:1']),dtype='<f4')
def load(name):
    return json.loads((folder/(name+'.json')).read_text())

master, audio = map(Path,sys.argv[1:3])
meta = load('student-audio')
assert hashlib.sha256(audio.read_bytes()).hexdigest() == meta['track_sha256']
cuts = load('student')
assert len(cuts) == 43 and sum(c['frames'] for c in cuts)==2160
env=load('student-fx')
assert env['message_frames']==load('messages')
assert env['frames']==2160
# Measure new music placements against the exact input recording. A high pass
# keeps prolonged low notes and rumble from producing ambiguous offsets.
filt=signal.butter(3,160,btype='highpass',output='sos',fs=sample_rate)
x=stream(audio); y=stream(master)
assert abs(len(y)/sample_rate-90)<.05
xx,yy=[signal.sosfilt(filt,w) for w in (x,y)]
measures=[]
for i,p in enumerate(meta['placements']):
    start=p['start']; end=p['end']
    # Multiple probes across every placement test both offset and clock drift.
    for pos in np.linspace(start+.18,end-.84,max(3,round((end-start)/2.6))):
        pts=at(pos)
        src=pts+at(p['source_start']-start)
        length=at(.64);margin=at(.12)
        a=xx[src:src+length]
        b=yy[pts-margin:pts+length+margin]
        c=signal.correlate(b,a,mode='valid',method='fft')
        energy=np.cumsum(np.r_[0,b*b])
        normalized=c/np.sqrt(np.dot(a,a)*(energy[length:]-energy[:-length])+1e-14)
        peak=int(np.argmax(normalized))
        measures.append({'placement':i+1,'time':round(float(pos),3),'correlation':round(float(normalized[peak]),4),
                         'lag_ms':round((peak-margin)*1000/sample_rate,3)})
anchors=[]
for row in cuts:
    if 'anchor' in row:
        target=row['anchor']+row['beat']*60/meta['bpm']
        anchors.append({'clip':row['clip'],'frame':row['frame'],'seconds':row['start'],
                        'frame_error_ms':round(1000*(row['frame']/fps-target),3)})
info={'video':master.name,'matched_audio_checksum':True,
      'grid_cuts':len(anchors),'max_frame_error_ms':max(abs(a['frame_error_ms']) for a in anchors),
      'probes':len(measures),'max_lag_ms':max(abs(m['lag_ms']) for m in measures),
      'min_correlation':min(m['correlation'] for m in measures),
      'music_probes':measures,'picture_grid':anchors}
out=folder/('alignment-'+master.stem.split('CHAOS-')[-1]+'.json')
out.write_text(json.dumps(info,indent=2)+'\n')
print({k:v for k,v in info.items() if not isinstance(v,list)},flush=True)
assert info['max_frame_error_ms']<=1000/fps/2+.001
assert info['max_lag_ms']<2 and info['min_correlation']>.35
