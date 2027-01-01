"""Package film sources, original sound design and game code. Exclude local server state."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
import subprocess
import sys
import json

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'cinematic' / 'exports'
MEDIA = ROOT / 'test-results' / 'premiere'
VERSION = '610e575d7308c16e4b2ecdfca7ab1d4f52ed066e'
PREVIEW = ROOT / 'worktrees' / 'game'


def tracked(base, *names):
    stream = subprocess.check_output(['git', 'ls-files', '-z', '--', *names], cwd=base)
    return [base / p.decode('utf-8') for p in stream.split(b'\0') if p]


def package(name, items):
    archive = OUT / ('CAMPUS-CHAOS-' + name + '.zip')
    path = archive.with_suffix('.partial')
    with ZipFile(path, 'w', compression=ZIP_DEFLATED, compresslevel=2) as z:
        for p in sorted(set(items)):
            if not p.is_file() or p.is_symlink():
                raise ValueError(p)
            arc = p.relative_to(ROOT)
            if p.suffix in {'.key','.pem','.p12'} or p.name.startswith('.env') or 'data' in arc.parts[:1]:
                raise ValueError(arc)
            z.write(p, arc, compress_type=ZIP_STORED if p.suffix in {'.png','.jpg','.mp4'} else ZIP_DEFLATED)
    with ZipFile(path) as z:
        corrupt = z.testzip()
        if corrupt: raise IOError(corrupt)
        print(archive.name, len(z.namelist()), 'verified members', flush=True)
    path.replace(archive)


def files(folder):
    return [p for p in folder.rglob('*') if p.is_file() and p.name!='.DS_Store' and '__pycache__' not in p.parts]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    sound = files(MEDIA/'foley') + files(ROOT/'cinematic'/'gameaudio')
    sound += [MEDIA/(k+'.wav') for k in ['music','trailer','opening','teaser','logo']]
    sound += [PREVIEW/'client'/'dialogue-takes.js'] + files(PREVIEW/'client'/'voices')
    sound += [ROOT/'cinematic'/'README.md']
    student = '--student' in sys.argv
    if not student: package('Audio',sound)
    # Package from Git's tracked paths plus the new integration files. Never copy the working directories wholesale.
    version = subprocess.check_output(['git','rev-parse','HEAD'],cwd=PREVIEW,text=True).strip()
    if version!=VERSION:
        raise RuntimeError('Film asset checkout has changed. Check its version before packaging.')
    items = tracked(ROOT,'client','tests','server','tools','README.md','CREDITS.md','LICENSE-THREE.txt',
                    'package.json','package-lock.json','.gitignore','.nvmrc','docs','Tempe-Landmarks.csv')
    items += [ROOT/p for p in ['client/arrival-cues.js','client/arrival.js','client/assets/arrival.mp4','tests/arrival.test.js']]
    items += tracked(PREVIEW,'client','CREDITS.md','LICENSE-THREE.txt','package.json','package-lock.json')
    items += [p for p in files(ROOT/'cinematic') if OUT not in p.parents] + sound
    items += list(OUT.glob('*.srt')) + [OUT/'Dialogue.csv',OUT/'CAMPUS-CHAOS-Thumbnail.png']
    items += [MEDIA/(k+'.json') for k in ['trailer','intro','clean','teaser']]
    items += list(MEDIA.glob('*-verified.json'))
    items += list((MEDIA/'qc').glob('*.jpg'))
    if student:
        items += [MEDIA/f for f in ['student.json','student-fx.wav','student-audio.json','student-fx.json',
                  'student-sync.json','messages.json','student.h','student.csv','student.srt']]
        items += [OUT/'Student-Dialogue.csv'] + list(MEDIA.glob('alignment-*.json'))
        items += [MEDIA/'title-student.mp4']
        package('Student-Source',items)
    else:
        package('Production',items)


if __name__=='__main__':
    main()
