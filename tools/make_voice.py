"""Makes the robot voice: clear text-to-speech, then a robotizer that locks it to one buzzing note.
Needs pico2wave (libttspico-utils), numpy, scipy, ffmpeg.  node tools/voice-lines.js | python3 tools/make_voice.py"""
import json, os, pathlib, re, subprocess, sys, tempfile
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.io import wavfile
from scipy.signal import resample_poly, butter, sosfilt
ROOT = pathlib.Path(__file__).parent.parent / 'audio'; OUT = ROOT / 'voice'
SPELL = {'anthropizer': 'anthro pizer', 'Clank': 'Clank', 'Boogie': 'boogey', 'boogie': 'boogey', 'Shh!': 'Shush!', 'Uh oh': 'Uh, oh', 'robo ': 'robo '}
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:70].strip('-')
def robot(x, sr, note=130.8):
    hop = int(round(sr / note)); size = hop * 4; win = np.hanning(size); y = np.zeros(len(x) + size * 2); x = np.pad(x, (size, size))
    for i in range(0, len(x) - size, hop):  # same spectrum, phases lined up: every hop becomes one pulse of the note
        f = np.abs(np.fft.rfft(x[i:i + size] * win)); y[i:i + size] += np.fft.fftshift(np.fft.irfft(f, size))
    return y[size:]
def make(text):
    t = text
    for a, b in SPELL.items(): t = t.replace(a, b)
    with tempfile.TemporaryDirectory() as d:
        w = f'{d}/a.wav'; subprocess.run(['pico2wave', '-l', 'en-US', '-w', w, f'<pitch level="112"><speed level="92">{t}</speed></pitch>'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sr, x = wavfile.read(w)
    x = resample_poly(x.astype(float) / 32768, 2, 1); sr *= 2
    loud = np.flatnonzero(np.abs(x) > .012); x = x[max(0, loud[0] - 400):loud[-1] + 1800]
    n = len(x); r = robot(x, sr)[:n]; r /= np.abs(r).max(); x = x / np.abs(x).max()
    tm = np.arange(n) / sr; dry = x * (.55 + .45 * np.sin(2 * np.pi * 65.4 * tm))  # a little of the original, ring modulated, keeps words crisp
    y = r * .7 + dry * .55; k = int(sr * .0085); y[k:] += .2 * y[:-k]             # short echo, like talking in a tin
    y = sosfilt(butter(2, [90, 7600], 'band', fs=sr, output='sos'), y); y = np.tanh(y / np.abs(y).max() * 1.1)
    name = slug(text); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-i', '-', '-b:a', '40k', OUT / f'{name}.mp3'], input=y.astype('<f4').tobytes(), check=True)
    return name
if __name__ == '__main__':
    lines = sorted(set(json.load(sys.stdin))); OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob('*.mp3'): f.unlink()
    with ThreadPoolExecutor(4) as ex: names = sorted(set(ex.map(make, lines)))
    (ROOT / 'list.json').write_text(json.dumps({'voice': names, 'sfx': sorted(p.stem for p in (ROOT / 'sfx').glob('*.mp3'))}) + '\n'); print(len(names), 'lines', sum(f.stat().st_size for f in OUT.glob('*.mp3')) // 1024, 'KB')
