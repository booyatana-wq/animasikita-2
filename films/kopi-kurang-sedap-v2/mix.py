"""Mix for "Kopi Kurang Sedap" v2: score + voice (ducked ~8 dB) + procedural foley by material + warm room tone -> <out.wav>
Run from the library root after events.mjs and the score:  VO_DIR=vo_el .venv/Scripts/python.exe films/kopi-kurang-sedap-v2/mix.py <out.wav>
Foley (STYLE.md §7): ceramic clinks, a slurp, beans on plastic and in a metal hopper, a crank ratchet, a kettle pour and drips, scale beeps,
damped rubber stamps for medallions, paper swishes for wipes, an iris "shhk". Ambience: low-passed brown room tone and a mantel-clock tick;
everything, ambience included, stops for the hush before the pour. Loudness is set to -14 LUFS by core/render/mux.sh."""
import sys, os, json, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, os.path.join(ROOT, 'core/audio'))
import sfx
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, add
rng = np.random.default_rng(52)
VO_DIR = os.path.join(HERE, os.environ.get('VO_DIR', 'vo_el'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out', 'mix.wav')
TL = json.load(open(os.path.join(VO_DIR, 'timeline.json'), encoding='utf-8'))
ev = json.load(open(os.path.join(HERE, 'out', 'events.json')))
DUR = TL['dur']; N = int(DUR * SR)
MK = {e['name']: e['t'] for e in ev['ev'] if e['type'] == 'mark'}

def clink(f0=2600):        # ceramic: a short inharmonic ring
    d = .35; tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f0 * r * tt) * env_exp(d, tau) for r, a, tau in [(1, .6, .08), (2.32, .35, .05), (3.9, .2, .03)]) + hp(noise(d), 4000) * env_exp(d, .003) * .4)
def slurp():
    d = .5; tt = t_(d); f = 600 + 900 * tt / d; return norm(bp(noise(d), 500, 3000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * tt))) * np.sin(np.pi * tt / d) * (1 + .3 * np.sin(2 * np.pi * f * tt)))
def wood(f=900):           # a woodblock knock (the face beat)
    d = .12; tt = t_(d); return norm(np.sin(2 * np.pi * f * tt) * env_exp(d, .02) + bp(noise(d), 800, 3000) * env_exp(d, .004) * .5)
def paper(d=.32):          # a page swish for the colour-block wipe
    tt = t_(d); return norm(bp(noise(d), 900, 6000) * np.sin(np.pi * tt / d) ** 1.4)
def iris():                # "shhk": a short noise sweep that closes on a click
    d = .3; tt = t_(d); out = bp(noise(d), 1500, 9000) * (tt / d) ** 1.5; out[-int(.02 * SR):] *= .3
    c = t_(.03); out[-len(c):] += np.sin(2 * np.pi * 2400 * c) * env_exp(.03, .006) * .6; return norm(out)
def popf():                # the call-out / tag pop: a cork-like blip
    d = .09; tt = t_(d); f = 380 + 900 * tt / d; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .03))
def stamp():               # a damped rubber stamp
    d = .2; tt = t_(d); return norm(np.sin(2 * np.pi * 120 * tt) * env_exp(d, .035) + bp(noise(d), 500, 3500) * env_exp(d, .012) * .7)
def beep(f=2100, n=1):
    d = .09; tt = t_(d); b = np.sin(2 * np.pi * f * tt) * np.minimum(1, (d - tt) / .01) * np.minimum(1, tt / .003)
    return norm(np.concatenate([np.concatenate([b, np.zeros(int(.06 * SR))]) for _ in range(n)]))
def rattle(d, size=1.0):   # beans pouring / grounds: many tiny hard hits
    out = np.zeros(int(d * SR)); k = int(.012 * SR)
    for i in range(int(d * 60 * size)):
        p = rng.integers(0, max(1, len(out) - k)); f = rng.uniform(2500, 6000) / size; tt = t_(.012)
        out[p:p + k] += np.sin(2 * np.pi * f * tt)[:k] * env_exp(.012, .002)[:k] * rng.uniform(.3, 1)
    return norm(out * np.minimum(1, np.arange(len(out)) / (.03 * SR)))
def crank():               # one ratchet of the grinder + beans cracking
    d = .14; tt = t_(d); x = bp(noise(d), 1200, 5000) * env_exp(d, .01)
    for j in range(3): s = int(j * .035 * SR); x[s:] += np.sin(2 * np.pi * 1700 * tt[:len(x) - s]) * env_exp(d, .004)[:len(x) - s] * .5
    return norm(x)
def ring():                # a kitchen timer bell
    d = .9; tt = t_(d); return norm((np.sin(2 * np.pi * 3100 * tt) + .5 * np.sin(2 * np.pi * 4370 * tt)) * env_exp(d, .25) * (np.sin(2 * np.pi * 22 * tt) > 0))
def tickf():
    d = .03; tt = t_(d); return norm(np.sin(2 * np.pi * 3400 * tt) * env_exp(d, .005))
def crinkle():             # a paper bag
    d = .45; out = np.zeros(int(d * SR))
    for i in range(40): p = rng.integers(0, len(out) - 400); out[p:p + 400] += hp(noise(400 / SR), 2500) * rng.uniform(.2, 1) * np.hanning(400)
    return norm(out)
def pour(d):               # water from a gooseneck: a bright stream, then drips into the cup
    tt = t_(d); x = bp(noise(d), 600, 4000) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * tt) ** 2) * np.minimum(1, tt / .15) * np.minimum(1, (d - tt) / .2)
    for j in np.arange(.3, d, .5): s = int(j * SR); dd = t_(.08); x[s:s + len(dd)] += np.sin(2 * np.pi * (900 - 2500 * dd) * dd) * env_exp(.08, .02)[:len(dd)] * .5
    return norm(x)
def lift(): d = .25; tt = t_(d); return norm(lp(noise(d), 1200) * np.sin(np.pi * tt / d))
def chime():
    d = .9; out = np.zeros(int(d * SR))
    for j, f in enumerate([2637, 3136, 3520, 4186]): s = int(j * .08 * SR); tt = t_(d - j * .08); out[s:s + len(tt)] += np.sin(2 * np.pi * f * tt) * env_exp(d - j * .08, .2)
    return norm(out)

FOLEY = {'clink': (lambda e: clink(), .30), 'slurp': (lambda e: slurp(), .22), 'boing': (lambda e: wood(700), .25), 'lift': (lambda e: lift(), .08),
         'swish': (lambda e: paper(e.get('d', .32)), .16), 'iris': (lambda e: iris(), .16), 'face': (lambda e: wood([900, 520, 700][e.get('n', 0)]), .25),
         'pop': (lambda e: popf(), .16), 'tag': (lambda e: popf(), .08), 'coarse': (lambda e: rattle(.35, 1.6), .16), 'fine': (lambda e: rattle(.4, .5), .10),
         'beep': (lambda e: beep(2100, 2), .10), 'tick': (lambda e: tickf(), .14), 'ring': (lambda e: ring(), .10), 'crinkle': (lambda e: crinkle(), .14),
         'stamp': (lambda e: stamp(), .32), 'beans': (lambda e: rattle(e.get('d', 1), 1.2), .18), 'crank': (lambda e: crank(), .16),
         'pour': (lambda e: pour(e.get('d', 2)), .22), 'sparkle': (lambda e: chime(), .10)}
fol = np.zeros((N, 2))
for e in ev['ev']:
    if e['type'] not in FOLEY: continue
    fn, gain = FOLEY[e['type']]; x = fn(e).astype(np.float64)
    if e['type'] == 'iris': at = e['t'] - len(x) / SR + .3          # the click lands as the circle settles
    else: at = e['t']
    add(fol, x, max(0, at), gain * e.get('g', 1), pan=float(rng.uniform(-.3, .3)))

# ambience: warm room tone + a mantel-clock tick on the beat; none during the hush
tz = np.arange(N) / SR; roomg = np.where((tz >= MK['hush']) & (tz < MK['pour']), 0.0, 1.0); roomg = uniform_filter1d(roomg, int(.02 * SR))
brown = np.cumsum(noise(DUR)); brown = hp(brown / (np.abs(brown).max() + 1e-9), 30); tone = lp(brown, 500) * .02
room = np.stack([tone[:N], np.roll(tone, 1311)[:N]], 1) * roomg[:, None]
for t0 in np.arange(0, DUR, .5): add(room, tickf() * .02, t0, 1.0, pan=.4)
room *= roomg[:, None]; fol *= np.where((tz >= MK['hush']) & (tz < MK['pour'] - .02), 0.0, 1.0)[:, None]

# voice: each line at its timeline start; the music ducks about 8 dB under it
vo = np.zeros((N, 2)); vad = np.zeros(N)
for L in TL['lines']:
    y, sr = sf.read(os.path.join(VO_DIR, L['id'] + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    y = resample_poly(y, SR, sr); y = hp(y, 90); y = sfx.compress(y / (np.abs(y).max() + 1e-9), thr=.3, ratio=3, att=.003, rel=.1); y = norm(y, .9)
    add(vo, y, L['t0'], .72); s = int(L['t0'] * SR); vad[s:s + len(y)] = 1
vad = maximum_filter1d(vad, size=int(.16 * SR)); vad = uniform_filter1d(vad, size=int(.25 * SR)); duck = 1 - .6 * vad

mus, msr = sf.read(os.path.join(HERE, 'music', 'score.wav')); assert msr == SR
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = mus * duck[:, None] * float(os.environ.get('MUSIC_GAIN', .55))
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
