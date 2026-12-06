"""Mix for "Kopi Kurang Sedap": score + voice (ducked) + procedural print foley + room tone -> out/mix_<engine>.wav
Run from the library root after events.mjs and the score:  VO_DIR=vo_el .venv/Scripts/python.exe films/kopi-kurang-sedap/mix.py <out.wav>
Foley follows the materials of print (letterpress sorts, ruling pen, guillotine, felt), dry and close. Only the coffee dot sings (score.py).
The voice sits >= 6 dB over the music, which ducks about 10 dB under every line; loudness is set to -14 LUFS by core/render/mux.sh."""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, os.path.join(ROOT, 'core/audio'))
import sfx
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add
rng = np.random.default_rng(45)
VO_DIR = os.path.join(HERE, os.environ.get('VO_DIR', 'vo_el'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')
TL = json.load(open(os.path.join(VO_DIR, 'timeline.json'), encoding='utf-8'))
ev = json.load(open(os.path.join(HERE, 'out', 'events.json')))
DUR = TL['dur']; N = int(DUR * SR)

def clack(v=1.0):          # letterpress: a metal sort dropped in the tray
    d = .07; tt = t_(d); p = .92 + rng.random() * .16
    x = hp(noise(d), 2500) * env_exp(d, .0012) * .9 + sum(a * np.sin(2 * np.pi * f * p * tt + rng.random() * 6) * env_exp(d, tau) for f, a, tau in [(3300, .45, .010), (5100, .25, .006), (1250, .35, .016)])
    return norm(x) * v
def rule():                # ruling pen: a dry "tss"
    d = .05; n = bp(noise(d), 3000, 9000); return norm(n * np.sin(np.pi * t_(d) / d) ** 2)
def knife(short=False):    # guillotine / utility knife: blade slide + metal snick
    d = .16 if short else .45; n = noise(d); out = np.zeros_like(n); hop = 240
    for i in range(0, len(n), hop):
        f = 1500 + 4500 * (i / len(n)) ** 1.5; sg = bp(n[max(0, i - 1200):i + hop], f * .8, min(f * 1.25, 20000))[-hop:]; out[i:i + len(sg)] = sg
    tt = t_(d); out *= np.minimum(1, tt / (d * .7)) ** 1.5 * np.exp(-np.maximum(0, tt - d * .8) / .02)
    sn = t_(.08); snick = np.sin(2 * np.pi * 4200 * sn) * env_exp(.08, .012) + hp(noise(.08), 4000) * env_exp(.08, .003)
    x = out * .7; x[-len(sn):] += snick[:len(sn)] * .8; return norm(x)
def thunk():               # a numeral: a wooden thud
    d = .12; tt = t_(d); return norm(np.sin(2 * np.pi * 95 * tt) * env_exp(d, .025) + bp(noise(d), 300, 1500) * env_exp(d, .006) * .6)
def block():               # a module snapping in
    d = .05; tt = t_(d); return norm(hp(noise(d), 1500) * env_exp(d, .002) + np.sin(2 * np.pi * 1900 * tt) * env_exp(d, .007) * .6 + np.sin(2 * np.pi * 620 * tt) * env_exp(d, .01) * .4)
def thump(big=False):      # felt landing (the dot arrives)
    d = .8 if big else .45; tt = t_(d); f = 46 if big else 58
    return norm(np.sin(2 * np.pi * f * tt * (1 - .25 * tt)) * env_exp(d, .16 if big else .09) + lp(noise(d), 250) * env_exp(d, .02) * .4)
def tick():
    d = .03; tt = t_(d); return norm(np.sin(2 * np.pi * 3600 * tt) * env_exp(d, .004) + hp(noise(d), 5000) * env_exp(d, .001) * .5)
def stamp():               # a rubber stamp on paper: a thud with a papery slap
    d = .18; tt = t_(d); return norm(np.sin(2 * np.pi * 140 * tt) * env_exp(d, .03) + bp(noise(d), 600, 4000) * env_exp(d, .012) * .8)
def glide(d):              # the dot sliding across paper: soft and low (the sine in the score carries it)
    tt = t_(d); return norm(bp(noise(d), 400, 2200) * np.sin(np.pi * tt / d) ** 2)

FOLEY = {'thunk': (lambda e: thunk(), .22), 'swish': (lambda e: sfx.whoosh(e.get('d', .5)), .09), 'rule': (lambda e: rule(), .08),
         'tick': (lambda e: tick(), .10), 'knife': (lambda e: knife(bool(e.get('short'))), .18), 'thump': (lambda e: thump(bool(e.get('big'))), .42),
         'block': (lambda e: block(), .11), 'clack': (lambda e: clack(), .11), 'stamp': (lambda e: stamp(), .30), 'glide': (lambda e: glide(e.get('d', 1)), .035)}
fol = np.zeros((N, 2))
for e in ev['ev']:
    if e['type'] not in FOLEY: continue
    fn, gain = FOLEY[e['type']]; x = fn(e).astype(np.float64); at = e['t']; g = e.get('g', 1)
    if e['type'] == 'knife' and e.get('short'): at -= len(x) / SR - .02          # the snick lands on the cut
    elif e['type'] == 'knife': at -= .02
    if e['type'] == 'block' and e.get('n', 1) > 1:                               # a ring of modules: a quick ruffle of snaps
        for j in range(e['n']): add(fol, x, at + .02 * j, gain * g * .7, pan=float(rng.uniform(-.4, .4)))
        continue
    add(fol, x, max(0, at), gain * g, pan=float(rng.uniform(-.25, .25)))

# room tone: a quiet paper bed, gone in the hard stop
MK = {e['name']: e['t'] for e in ev['ev'] if e['type'] == 'mark'}
tz = np.arange(N) / SR; roomg = np.where((tz >= MK['stop']) & (tz < MK['rec']), 0.0, 1.0); roomg = uniform_filter1d(roomg, int(.02 * SR))
tone = lp(noise(DUR), 1200, 1) * .010; room = np.stack([tone[:N] * roomg, np.roll(tone, 977)[:N] * roomg], 1)

# voice: each line at its timeline start; the music ducks under it
vo = np.zeros((N, 2)); vad = np.zeros(N)
for L in TL['lines']:
    y, sr = sf.read(os.path.join(VO_DIR, L['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr); y = hp(y, 90); y = sfx.compress(y / (np.abs(y).max() + 1e-9), thr=.3, ratio=3, att=.003, rel=.1); y = norm(y, .9)
    add(vo, y, L['t0'], .72); s = int(L['t0'] * SR); vad[s:s + len(y)] = 1
vad = maximum_filter1d(vad, size=int(.16 * SR)); vad = uniform_filter1d(vad, size=int(.25 * SR)); duck = 1 - .68 * vad   # -10 dB under speech

mus, msr = sf.read(os.path.join(HERE, 'music', 'score.wav')); assert msr == SR
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = mus * duck[:, None] * .60
mix = mus + vo + fol + room
for c in range(2): mix[:, c] = sfx.limit(mix[:, c], .95)
assert np.isfinite(mix).all()
os.makedirs(os.path.dirname(OUT), exist_ok=True)
sf.write(OUT, mix.astype(np.float32), SR, subtype='FLOAT')
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
print('peak %.2f dBFS' % (20 * np.log10(np.abs(mix).max())))
worst = 99
for L in TL['lines']:
    s, e = int(L['t0'] * SR), int(L['t1'] * SR); m = db(vo[s:e]) - db(mus[s:e]); worst = min(worst, m)
    print(f"{L['id']:3s} voice {db(vo[s:e]):6.1f}  music {db(mus[s:e]):6.1f}  foley {db(fol[s:e]):6.1f}  voice over music {m:5.1f} dB")
assert worst >= 6, f'the voice is only {worst:.1f} dB over the music somewhere (needs >= 6 dB)'
print(f'mix ok -> {OUT}')
