"""Generate the English voiceover in a staging folder containing the Kokoro files."""
import json
from pathlib import Path
import sys

import numpy as np
import soundfile as sf

directory = Path(sys.argv[1])
script = json.loads(Path(__file__).with_name('script.json').read_text())
rate = 24000
track = np.zeros(30 * rate)
if '--mix-only' not in sys.argv:
    from kokoro_onnx import Kokoro
    voice = Kokoro(str(directory / 'kokoro-v1.0.onnx'), str(directory / 'voices-v1.0.bin'))

for i, cue in enumerate(script):
    path = directory / f'line{i}.wav'
    if '--mix-only' not in sys.argv:
        text = cue['line'].replace('greywater', 'grey water')
        wav, hz = voice.create(text, voice='af_heart', speed=0.94, lang='en-us')
        sf.write(path, wav, hz)
    wav, hz = sf.read(path)
    assert hz == rate
    sounding = np.flatnonzero(abs(wav) > .005)
    wav = wav[max(0, sounding[0] - 720):sounding[-1] + 2400]
    wav *= min(.114 / np.sqrt(np.mean(wav ** 2)), .95 / np.max(abs(wav)))
    start = cue['frame'] * rate // 24 + int(rate * .31)
    end = start + len(wav)
    limit = script[i+1]['frame'] * rate // 24 if i+1 < len(script) else len(track)
    assert end < limit, f"Shorten narration for {cue['title']}"
    track[start:end] = wav
    print(cue['title'], round(start / rate, 2), round(end / rate, 2))
sf.write(directory / 'track.wav', track, rate)
