"""Speak every recorded caption again with Kokoro-82M, an openly licensed model (Apache-2.0).

Nothing here ships with the game or is needed to play it. To rebuild the takes:

    python3 -m venv /tmp/tts && /tmp/tts/bin/pip install kokoro-onnx
    npm pack kokoro-js@1.2.1 kokoro-q8-shards@1.0.0      # unpack both somewhere outside the repo
    cat part*  > model_quantized.onnx                    # the pieces in kokoro-q8-shards
    /tmp/tts/bin/python tools/make-voices.py model_quantized.onnx path/to/kokoro-js/voices

Needs ffmpeg on the path. The captions and the order of the takes come from client/dialogue-takes.js.
"""
import base64
import hashlib
import json
import pathlib
import re
import subprocess
import sys
import tempfile

import numpy as np
from kokoro_onnx import Kokoro

# onnx-community/Kokoro-82M-v1.0-ONNX, model_quantized.onnx
MODEL = 'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478'
# Pack: the voice and how fast it talks. riley is the higher student voice and drew the lower one.
PACKS = {'riley': ('af_heart', 1.0), 'drew': ('am_michael', 1.0), 'casey': ('af_bella', 1.06), 'moonwalk': ('am_eric', 0.9)}
RATE = 24000
LOUD = -20.2  # dB, over the parts that are not silence
ROOT = pathlib.Path(__file__).resolve().parent.parent


def spoken(text):
    """The same spellings client/dialogue.js gives the browser's own voice."""
    text = re.sub(r'\*[^*]*\*|[()]', ' ', text)
    for word, say in (('ASU', 'A S U'), ('MU', 'M U'), ('GPA', 'G P A'), ('Tempe', 'Tem pee')):
        text = re.sub(rf'\b{word}\b', say, text)
    return ' '.join(text.split())


def captions():
    found = {name: {} for name in PACKS}
    for text, pack, index in re.findall(r'takes\.set\(("(?:[^"\\]|\\.)*"), \[(\w+), (\d+)\]\)', (ROOT / 'client/dialogue-takes.js').read_text()):
        found[pack][int(index)] = json.loads(text)
    return {name: [lines[i] for i in range(len(lines))] for name, lines in found.items()}


def mp3(samples):
    voiced = samples[np.abs(samples) > 0.01]
    gain = 10 ** (LOUD / 20) / np.sqrt(np.mean(voiced ** 2))
    samples = np.tanh(samples * gain / 0.8) * 0.8  # rounds off the rare peak
    fade = np.linspace(1, 0, RATE // 50)
    samples[-len(fade):] *= fade
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', 'pipe:0', '-c:a', 'libmp3lame', '-b:a', '56k', '-f', 'mp3', 'pipe:1'],
                          input=samples.astype('<f4').tobytes(), capture_output=True, check=True).stdout


def main(model, voices):
    assert hashlib.sha256(pathlib.Path(model).read_bytes()).hexdigest() == MODEL, 'not the model these takes were made with'
    out = ROOT / 'client/voices/kokoro'
    out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        styles = pathlib.Path(tmp) / 'voices.npz'
        np.savez(styles, **{voice: np.fromfile(pathlib.Path(voices) / f'{voice}.bin', dtype='<f4').reshape(-1, 1, 256) for voice, _ in PACKS.values()})
        tts = Kokoro(model, str(styles))
        for name, lines in captions().items():
            voice, speed = PACKS[name]
            takes = []
            for line in lines:
                samples, rate = tts.create(spoken(line), voice=voice, speed=speed, lang='en-us')
                assert rate == RATE
                takes.append(base64.b64encode(mp3(samples)).decode())
            body = ''.join(f'  "{take}",\n' for take in takes)
            (out / f'{name}.js').write_text(f'// Mono speech takes, MP3 at 24 kHz. Made by tools/make-voices.py: Kokoro-82M (Apache-2.0), voice {voice}.\nexport default [\n{body}]\n')
            print(name, voice, len(takes), 'takes')


if __name__ == '__main__':
    main(*sys.argv[1:3])
