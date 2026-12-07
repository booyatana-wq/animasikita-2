"""Voice-over + music + foley -> one stereo mix, 48 kHz, DUR seconds (60 here), about -16 LUFS before mux.sh lifts it to -14.
The voice leads; the music ducks under it (tier T1: the voice runs over almost all of the film); the foley sits under the voice.
Asserts that during every voice line the voice is at least 6 dB above the music (DIRECTOR.md).
Usage: mix.py <score.wav> <sfx.wav> <out.wav> [sfx_gain_db]   env: VO_DIR (default vo_el), MUSIC_GAIN (default 1.0), DUR (default 60)"""
import sys, os, wave, json, subprocess
import numpy as np, soundfile as sf
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, limit, compress, hp, lp, noise
from scipy.ndimage import maximum_filter1d, uniform_filter1d
def read(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<f4').astype(np.float64).reshape(-1, 2)
m, f = read(sys.argv[1]), read(sys.argv[2]); g = 10 ** (float(sys.argv[4] if len(sys.argv) > 4 else -3) / 20)
N = int(float(os.environ.get("DUR", 60)) * SR); mix = np.zeros((N, 2))
f = f[:N] if len(f) >= N else np.vstack([f, np.zeros((N - len(f), 2))]); f = f * g
for c in range(2): f[:, c] = limit(f[:, c], .35)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VO = os.path.join(ROOT, os.environ.get('VO_DIR', 'vo_el'))
TL = json.load(open(os.path.join(VO, 'timeline.json'), encoding='utf-8'))['lines']; vo = np.zeros((N, 2)); act = np.zeros(N)
for l in TL:
    x, sr = sf.read(os.path.join(VO, l['id'] + '.wav'))
    if x.ndim > 1: x = x.mean(1)
    x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x); x = hp(x, 90)
    x = compress(x / (np.abs(x).max() + 1e-9), thr=.3, ratio=3, att=.003, rel=.1)
    s = int(l['t0'] * SR); n = min(len(x), N - s); vo[s:s + n] += x[:n, None]; act[s:s + n] = 1
a = maximum_filter1d(act, size=int(.5 * SR)); a = uniform_filter1d(a, size=int(.3 * SR)); duck = 1 - a * (1 - 10 ** (-12 / 20))
m = m[:N] if len(m) >= N else np.vstack([m, np.zeros((N - len(m), 2))])
vo *= 10 ** (-20.5 / 20) / max(1e-9, np.sqrt(np.mean(vo[act > 0] ** 2)))
mus = m * duck[:, None] * 1.4 * float(os.environ.get('MUSIC_GAIN', 1.0))
room = lp(noise(N / SR), 500); room = np.stack([room, np.roll(room, 997)], 1) * .004
mix += mus + f * (1 - .45 * a)[:, None] + vo + room
fade = int(.08 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
for c in range(2): mix[:, c] = limit(mix[:, c], .8)
def lufs(x):
    import tempfile, re
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tf: name = tf.name
    with wave.open(name, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
    err = subprocess.run(['ffmpeg', '-nostats', '-i', name, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr; os.remove(name)
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])
k = 1.0
for _ in range(2):
    s_ = 10 ** ((-16.0 - lufs(mix)) / 20); mix *= s_; k *= s_
    for c in range(2): mix[:, c] = limit(limit(mix[:, c], .7, .004), .72, .0015)
print('mix loudness', lufs(mix), 'LUFS')
def db(x): return float(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9))
bad = []
print(' line     t0-t1        voice  music  foley   v-m')
for l in TL:
    s, e = int(l['t0'] * SR), int(l['t1'] * SR); dv, dm, df = db(vo[s:e]), db(mus[s:e]), db(f[s:e])
    print(f" {l['id']:<4} {l['t0']:6.2f}-{l['t1']:<6.2f}  {dv:6.1f} {dm:6.1f} {df:6.1f}  {dv - dm:5.1f}")
    if dv - dm < 6: bad.append(l['id'])
assert not bad, f'music less than 6 dB under the voice in {bad}: lower MUSIC_GAIN'
with wave.open(sys.argv[3], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[3], 'peak', round(float(np.abs(mix).max()), 3))
