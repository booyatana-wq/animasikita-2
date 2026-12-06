"""Voice-over + music + foley -> one stereo mix, 48 kHz, the film's length, about -16 LUFS before mux.sh lifts it to -14.
The voice leads; the music ducks 16 dB under it; the foley sits under the voice. Usage: mix.py <score.wav> <sfx.wav> <out.wav> [sfx_gain_db]"""
import sys, os, wave, json, subprocess
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, limit, compress, hp
from scipy.ndimage import maximum_filter1d, uniform_filter1d
def read(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<f4').astype(np.float64).reshape(-1, 2)
m, f = read(sys.argv[1]), read(sys.argv[2]); g = 10 ** (float(sys.argv[4] if len(sys.argv) > 4 else -3) / 20)
N = int(float(os.environ.get('DUR', 40)) * SR); mix = np.zeros((N, 2)); f = f[:N] * g
for c in range(2): f[:, c] = limit(f[:, c], .35)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VO = os.path.join(ROOT, os.environ.get('VO_DIR', 'vo'))   # VO_DIR: vo (edge-tts) or vo_el (ElevenLabs)
TL = json.load(open(os.path.join(VO, 'timeline.json'), encoding='utf-8'))['lines']; vo = np.zeros((N, 2)); act = np.zeros(N)
for l in TL:
    x, sr = sf.read(os.path.join(VO, l['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x); x = hp(x, 90)
    x = compress(x / (np.abs(x).max() + 1e-9), thr=.3, ratio=3, att=.003, rel=.1)
    s = int(l['t0'] * SR); n = min(len(x), N - s); vo[s:s + n] += x[:n, None]; act[s:s + n] = 1
a = maximum_filter1d(act, size=int(.5 * SR)); a = uniform_filter1d(a, size=int(.3 * SR)); duck = 1 - a * (1 - 10 ** (-16 / 20))
m = m[:N] if len(m) >= N else np.vstack([m, np.zeros((N - len(m), 2))])
vo *= 10 ** (-20.5 / 20) / max(1e-9, np.sqrt(np.mean(vo[act > 0] ** 2)))
mix += m * duck[:, None] * 1.75 + f * (1 - .45 * a)[:, None] + vo
fade = int(.08 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
for c in range(2): mix[:, c] = limit(mix[:, c], .8)
def lufs(x):
    import tempfile, re
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tf: name = tf.name
    with wave.open(name, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    err = subprocess.run(['ffmpeg', '-nostats', '-i', name, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; os.remove(name)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])
for _ in range(2):
    mix *= 10 ** ((-16.0 - lufs(mix)) / 20)
    for c in range(2): mix[:, c] = limit(limit(mix[:, c], .7, .004), .72, .0015)
print('mix loudness', lufs(mix), 'LUFS')
def db(x): return round(float(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)), 1)
for a_, b_ in [(0, 3), (3.5, 6.3), (6.3, 7), (7, 13), (13, 19), (19, 23), (23, 30), (30, 32.9), (32.9, 33.5), (33.9, 40)]:
    s, e = int(a_ * SR), int(b_ * SR); print(f'{a_:>5}-{b_:<5} mix {db(mix[s:e]):6.1f}  music {db(m[s:e] * duck[s:e, None]):6.1f}  foley {db(f[s:e]):6.1f}  voice {db(vo[s:e]):6.1f}')
with wave.open(sys.argv[3], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[3], 'peak', round(float(np.abs(mix).max()), 3))
