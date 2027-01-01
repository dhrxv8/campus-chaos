"""Measure trailer picture cuts against decoded audio onsets without playback.

Example
  /opt/anaconda3/bin/python3 cinematic/src/sync.py cinematic/exports/CAMPUS-CHAOS-Reveal.mp4 --score test-results/premiere/music.wav
"""
import argparse
import json
import subprocess
from fractions import Fraction
from pathlib import Path

import numpy as np
from scipy import ndimage, signal

ROOT = Path(__file__).resolve().parents[2]
RATE = 24000
HOP = 240
STEP = HOP / RATE
# The original edit deliberately drops the groove for the podium, vista and tag.
QUIET = [(0, 1.5), (12, 18.5), (60, 64), (74, 90)]
SCORE_BREAKS = [(14.6, 18.5), (63, 64), (84, 90)]


def run(*args):
    return subprocess.run(args, check=True, stdout=subprocess.PIPE).stdout


def probe(path):
    return json.loads(run('ffprobe', '-v', 'error', '-show_streams',
                          '-show_format', '-of', 'json', str(path)))


def stream(info, kind):
    return next((s for s in info['streams'] if s['codec_type'] == kind), None)


def decode_audio(path):
    info = probe(path)
    a = stream(info, 'audio')
    if not a:
        raise ValueError(f'No audio stream in {path}')
    data = run('ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:a:0',
               '-ac', '1', '-ar', str(RATE), '-f', 'f32le', 'pipe:1')
    # Express times in the container's timeline, accounting for stream start.
    offset = float(a.get('start_time', 0)) - float(info['format'].get('start_time', 0))
    return np.frombuffer(data, dtype='<f4'), offset


def onsets(x, offset):
    # Compute positive log-spectral flux in blocks to bound peak memory.
    times, values = [], []
    block = RATE * 12
    for start in range(0, len(x), block):
        left = max(0, start - RATE // 10)
        right = min(len(x), start + block + RATE // 10)
        _, t, z = signal.stft(x[left:right], fs=RATE, nperseg=1024,
                               noverlap=1024-HOP, boundary='zeros')
        m = np.abs(z)
        # Log compression retains short attacks under sustained notes.
        m = np.log1p(m / 0.0003)
        flux = np.maximum(np.diff(m, axis=1, prepend=m[:, :1]), 0).sum(axis=0)
        t = t + left / RATE
        keep = (t >= start / RATE) & (t < min(len(x), start+block) / RATE)
        times.append(t[keep])
        values.append(flux[keep])
    t = np.concatenate(times)
    v = np.concatenate(values)
    baseline = ndimage.median_filter(v, size=101, mode='nearest')
    residual = np.maximum(v - baseline, 0)
    # A global noise floor prevents tiny codec/room noise from counting.
    floor = max(float(np.percentile(residual, 90)) * .19, 1e-5)
    peaks, props = signal.find_peaks(residual, height=floor,
                                     prominence=floor*.65, distance=10)
    return t[peaks] + offset, residual[peaks], floor


def picture(path):
    info = probe(path)
    v = stream(info, 'video')
    if not v:
        raise ValueError(f'No video stream in {path}')
    # Packet PTS in presentation order, including B-frame reordering.
    packets = json.loads(run('ffprobe', '-v', 'error', '-select_streams', 'v:0',
                             '-show_packets', '-show_entries', 'packet=pts_time',
                             '-of', 'json', str(path)))['packets']
    origin = float(info['format'].get('start_time', 0))
    pts = np.sort([float(p['pts_time'])-origin for p in packets if 'pts_time' in p])
    raw = run('ffmpeg', '-v', 'error', '-threads', '4', '-i', str(path),
              '-map', '0:v:0', '-an', '-vf', 'scale=160:90,format=gray',
              '-fps_mode', 'passthrough', '-f', 'rawvideo', 'pipe:1')
    frames = np.frombuffer(raw, np.uint8).reshape(-1, 90, 160)
    if len(pts) != len(frames):
        raise ValueError(f'Cannot match {len(pts)} packet timestamps to {len(frames)} decoded frames')
    diffs = np.zeros(len(frames), dtype=np.float32)
    for start in range(1, len(frames), 128):
        end = min(start+128, len(frames))
        diffs[start:end] = np.abs(frames[start:end].astype(np.int16) -
                                   frames[start-1:end-1].astype(np.int16)).mean(axis=(1, 2))
    return v, pts, diffs


def nearest(t, peaks, strength):
    if not len(peaks):
        return None
    i = int(np.argmin(np.abs(peaks-t)))
    return {'time': round(float(peaks[i]), 4),
            'delta_ms': round(float(peaks[i]-t)*1000, 1),
            'flux': round(float(strength[i]), 3)}


def level_windows(x, offset):
    result = []
    for a, b in SCORE_BREAKS:
        lo = max(0, round((a-offset)*RATE))
        hi = min(len(x), round((b-offset)*RATE))
        if hi > lo:
            segment = x[lo:hi]
            rms = float(np.sqrt(np.mean(segment.astype(np.float64)**2)))
            peak = float(np.max(np.abs(segment)))
            result.append({'start_s': a, 'end_s': b,
                           'rms_dbfs': round(20*np.log10(max(rms, 1e-9)), 1),
                           'peak_dbfs': round(20*np.log10(max(peak, 1e-9)), 1)})
    return result


def cut_list(path, fps):
    """Accept the original trailer JSON or a list of seconds/objects."""
    data = json.loads(path.read_text())
    if isinstance(data, dict):
        data = data.get('cuts', data.get('edits'))
    if not isinstance(data, list):
        raise ValueError('Cut list must be an array or an object with cuts/edits')
    result = []
    for i, item in enumerate(data):
        if isinstance(item, (int, float)):
            item = {'start': item}
        if not isinstance(item, dict) or not any(k in item for k in ('frame', 'start', 'time')):
            raise ValueError(f'Cut {i} needs frame, start or time')
        time = float(item.get('start', item.get('time', float(item.get('frame', 0))/fps)))
        frame = int(item.get('frame', round(time*fps)))
        if frame < 0 or time < 0:
            raise ValueError(f'Cut {i} is negative')
        result.append({'clip': item.get('clip', item.get('name', f'cut-{i}')),
                       'frame': frame, 'start': time, 'anchor': item.get('anchor')})
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('video', type=Path)
    parser.add_argument('--audio', type=Path, help='Alternate mixed audio; default is the video soundtrack')
    parser.add_argument('--score', type=Path, help='Optional score-only bus for independent comparison')
    parser.add_argument('--edits', '--cutlist', type=Path, default=ROOT/'test-results/premiere/trailer.json',
                        help='JSON array of seconds or objects with frame/start/time, or original trailer JSON')
    parser.add_argument('--output', type=Path, default=ROOT/'test-results/premiere/sync.json')
    parser.add_argument('--bpm', type=float, default=120)
    parser.add_argument('--beat-offset', type=float, default=0,
                        help='Time in seconds of a beat on the picture timeline')
    parser.add_argument('--audio-offset', type=float, default=0,
                        help='Place alternate mix audio this many seconds later on the picture timeline')
    parser.add_argument('--score-offset', type=float, default=0,
                        help='Place the optional score bus this many seconds later on the picture timeline')
    parser.add_argument('--tolerance-ms', type=float, default=75)
    parser.add_argument('--no-quiet', action='store_true', help='Evaluate all cuts for beat alignment')
    args = parser.parse_args()
    if args.bpm <= 0 or args.tolerance_ms <= 0:
        parser.error('BPM and tolerance must be positive')
    global QUIET, SCORE_BREAKS
    if args.edits.name == 'student.json':
        QUIET = [(0, 0.4), (7.29, 18.4), (23, 23.8333), (57.95, 59.71), (74.49, 77.9), (83.8, 90)]
        SCORE_BREAKS = QUIET[1:]
    if args.no_quiet:
        SCORE_BREAKS = []
    v, pts, diffs = picture(args.video)
    fps = float(Fraction(v['avg_frame_rate']))
    edits = cut_list(args.edits, fps)
    buses = {}
    breaks = {}
    for label, path in [('mix', args.audio or args.video), ('score', args.score)]:
        if path is not None:
            x, offset = decode_audio(path)
            offset += args.audio_offset if label == 'mix' else args.score_offset
            peaks, strength, floor = onsets(x, offset)
            buses[label] = (peaks, strength)
            breaks[label] = level_windows(x, offset)
    rows = []
    beat = 60 / args.bpm
    for edit in edits:
        frame = int(edit['frame'])
        expected = float(edit['start'])
        if frame >= len(pts):
            rows.append({'clip': edit['clip'], 'frame': frame, 'error': 'frame outside video'})
            continue
        actual = float(pts[frame])
        lo, hi = max(1, frame-5), min(len(pts), frame+6)
        local = lo + int(np.argmax(diffs[lo:hi]))
        quiet = not args.no_quiet and any(a <= expected < b for a, b in QUIET)
        evidence = {name: nearest(actual, *bus) for name, bus in buses.items()}
        support = any(e and abs(e['delta_ms']) <= args.tolerance_ms for e in evidence.values())
        beat_time = actual - (edit['anchor'] if edit.get('anchor') is not None else args.beat_offset)
        beat_fraction = (beat_time + beat/2) % beat - beat/2
        subdivision = (beat_time + beat/4) % (beat/2) - beat/4
        row = {'clip': edit['clip'], 'frame': frame, 'expected_s': expected,
               'picture_pts_s': round(actual, 6),
               'timestamp_error_ms': round((actual-expected)*1000, 2),
               'beat_grid_error_ms': round(beat_fraction*1000, 1),
               'half_beat_grid_error_ms': round(subdivision*1000, 1),
               'frame_difference': round(float(diffs[frame]), 2),
               'strongest_local_picture_change_s': round(float(pts[local]), 6),
               'strongest_local_picture_change': round(float(diffs[local]), 2),
               'onsets': evidence,
               'beat_assessment': 'initial frame' if frame == 0 else
                   'intentional quiet' if quiet else
                   'onset nearby' if support else 'no onset within tolerance'}
        rows.append(row)
    evaluated = [r for r in rows if r.get('beat_assessment') in
                 ('onset nearby', 'no onset within tolerance')]
    unsupported = [r['clip'] for r in evaluated if r['beat_assessment'] != 'onset nearby']
    timestamp_errors = [r['clip'] for r in rows if abs(r.get('timestamp_error_ms', 0)) > 1]
    intervals = np.diff(pts)
    expected_frame = float(1 / Fraction(v['avg_frame_rate']))
    # Measure the signed attack offsets at evaluated cuts, separately for each
    # bus. Exclude distant matches so a missed onset cannot bias the estimate.
    phase = {}
    for name in buses:
        deltas = [r['onsets'][name]['delta_ms'] for r in evaluated
                  if r['onsets'][name] and abs(r['onsets'][name]['delta_ms']) <= args.tolerance_ms]
        phase[name] = {'matched': len(deltas),
                       'median_delta_ms': round(float(np.median(deltas)), 1) if deltas else None,
                       'max_abs_delta_ms': round(float(np.max(np.abs(deltas))), 1) if deltas else None}
    displaced = [r['clip'] for r in rows if 'picture_pts_s' in r and r['frame'] > 0
                 and abs(r['strongest_local_picture_change_s']-r['picture_pts_s']) > 1.5*expected_frame
                 and r['strongest_local_picture_change'] > 1.7*r['frame_difference']
                 and r['strongest_local_picture_change'] > 10]
    report = {'file': str(args.video), 'audio': str(args.audio or args.video),
              'score': str(args.score) if args.score else None, 'bpm_assumed': args.bpm,
              'beat_offset_s': args.beat_offset, 'audio_offset_s': args.audio_offset,
              'score_offset_s': args.score_offset,
              'tolerance_ms': args.tolerance_ms,
              'method': 'Decoded mono log-spectral flux peaks; nearest attack may be FX or music. '
                        'Score bus, if supplied, is measured independently. Nearby onset is evidence, '
                        'not proof of a downbeat. Picture change is mean absolute grayscale difference.',
              'video': {'frames': len(pts), 'fps': v['avg_frame_rate'],
                        'first_pts_s': round(float(pts[0]), 6),
                        'max_frame_interval_error_ms': round(float(np.max(np.abs(intervals-expected_frame)))*1000, 3)},
              'summary': {'evaluated': len(evaluated), 'onset_supported': len(evaluated)-len(unsupported),
                          'no_nearby_onset': unsupported, 'timestamp_errors': timestamp_errors,
                          'possible_displaced_picture_changes': displaced,
                          'measured_onset_offsets': phase},
              'planned_score_break_levels': breaks,
              'cuts': rows}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(report, indent=2)+'\n')
    print(f"{len(pts)} frames, {v['avg_frame_rate']} fps; "
          f"{len(evaluated)-len(unsupported)}/{len(evaluated)} cuts near measured onsets")
    print('No nearby onset:', ', '.join(unsupported) or 'none')
    print('Timestamp errors:', ', '.join(timestamp_errors) or 'none')
    print('Possible displaced picture changes:', ', '.join(displaced) or 'none')
    print('Measured onset offsets (positive = audio later):', phase)
    print('Report:', args.output)


if __name__ == '__main__':
    main()
