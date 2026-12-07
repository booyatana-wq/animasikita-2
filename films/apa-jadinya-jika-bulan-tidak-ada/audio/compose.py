"""Score for "Apa jadinya jika bulan tidak ada": 30 s, 120 BPM (a bar = 2 s), C major, VCSL samples (CC0) plus a synthesized kick and bass.
0-4 the question (marimba, shaker); 4-8.6 the tide (a swelling vibraphone, kick joins); 8.6-13 the Moon is gone (near silence: one bowed
chord); 13-18 the Sun (warm, glockenspiel on 46 %); 18-25 a half-strength groove; 25.7 the title: one chord held to the end.
The voice runs over all of it (tier T1): the score is a bed. Run from the library root with the library's Python."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..')); LIB = os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, t_, env_exp
S.seed(29)
TL = json.load(open(os.path.join(ROOT, os.environ.get('VO_DIR', 'vo_el'), 'timeline.json'), encoding='utf-8')); DUR = TL['dur']
BAR = 2.0
#     0    2    4     6    8    10    12    14   16   18    20   22   24   26   28
CH = ['C', 'Am', 'F', 'G', 'Am', 'Am', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C']
PAD = {'C': ['G3', 'C4', 'E4'], 'Am': ['A3', 'C4', 'E4'], 'F': ['A3', 'C4', 'F4'], 'G': ['G3', 'B3', 'D4']}
ROOTM = {'C': 36, 'Am': 45, 'F': 41, 'G': 43}
TIDE, GONE, SUN, SMALL, STOP, TITLE = 4.0, 8.65, 13.35, 18.0, 25.0, 25.7
ev = []
def E(t, inst, p, d, v, pan=0., **kw): ev.append(dict(t=float(t), inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
chord_at = lambda t: CH[min(len(CH) - 1, int(t // BAR))]
up = lambda ch: sorted(S.midi(p) + 12 for p in PAD[ch])
def pad(t, d, ch, v, att=.3):
    for i, p in enumerate(PAD[ch]): E(t, 'vibraphone_bowed', p, d, v, [-.3, 0, .3][i], attack=att, release=.5)

# the question
for t in np.arange(0, TIDE, .25): E(t, 'shaker', 'down' if int(t * 4) % 2 == 0 else 'up', None, .11, .3)
for t, n in [(0, 'E5'), (.5, 'G5'), (1.0, 'C6'), (1.75, 'B5'), (2.0, 'C5'), (2.5, 'E5'), (3.0, 'A5'), (3.75, 'G5')]: E(t, 'marimba', n, .35, .32, .1)
pad(0, 2.2, 'C', .18); pad(2, 2.2, 'Am', .18)
# the tide: an eighth-note swell that grows with the water
for k, t in enumerate(np.arange(TIDE, GONE - .1, .25)):
    ps = up(chord_at(t)); E(t, 'marimba', S.name(ps[[0, 1, 2, 1][k % 4]]), .22, .18 + .012 * k, .15)
pad(4, 2.2, 'F', .22, .6); pad(6, 2.7, 'G', .26, .6)
for t, n in [(5.7, 'C6'), (6.7, 'G5')]: E(t, 'vibraphone', n, 1.2, .3, -.15)
# the Moon is gone: one quiet chord
pad(GONE + .35, SUN - GONE - .6, 'Am', .12, 1.0)
E(11.5, 'vibraphone', 'E5', 1.6, .2, .1)
# the Sun
pad(SUN, 1.9, 'F', .2); pad(16, 2.2, 'G', .2)
for t, n in [(13.5, 'A5'), (14.0, 'C6'), (14.5, 'F6'), (16.5, 'D6'), (17.0, 'B5'), (17.5, 'G5')]: E(t, 'marimba', n, .3, .26, .1)
E(15.9, 'glockenspiel', 'C7', 1.2, .28, .25)
# the small tide: half a groove
for t in np.arange(SMALL, STOP, .25): E(t, 'shaker', 'down' if int(t * 4) % 2 == 0 else 'up', None, .1, .35)
for bar in range(9, 13):
    t0 = bar * BAR; ch = chord_at(t0); ps = up(ch)
    pad(t0, min(BAR + .15, STOP - t0), ch, .17)
    for k, idx in enumerate([0, 2, 1, 2]):
        tk = t0 + k * .5
        if tk < STOP: E(tk, 'marimba', S.name(ps[idx]), .25, .24, .12)
    for k in (1, 3):
        if t0 + k * .5 < STOP: E(t0 + k * .5, 'claps', 'solo', None, .17, -.2)
# the title
HOLD = DUR - TITLE - .2
for p in ['C4', 'E4', 'G4', 'C5']: E(TITLE, 'vibraphone', p, HOLD, .2, 0)
pad(TITLE, HOLD, 'C', .15, .2)
E(TITLE, 'marimba', 'C6', 1.5, .45, .1); E(TITLE, 'sus_cymbal', 'hit', None, .18, .2); E(TITLE, 'gran_cassa', 'hit', None, .4, 0)
for k, p in enumerate(['E6', 'G6', 'C7']): E(28.2 + k * .14, 'glockenspiel', p, .8, .24, -.2 + .2 * k)
mus = S.render(ev, dur=DUR)
def kick(v):
    d = .24; tt = t_(d); f = 58 + 80 * np.exp(-tt / .03)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .08) * v).astype(np.float32)
for t in np.arange(TIDE, GONE - .2, 1.0): add(mus, kick(.34), t, 1, 0)
for t in np.arange(SMALL, STOP, 1.0): add(mus, kick(.28), t, 1, 0)
def bass(t, m, d, v):
    f = 440 * 2 ** ((m - 69) / 12); tt = t_(d + .1); y = np.sin(2 * np.pi * f * tt) + .45 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)
    env = np.minimum(1, tt / .006) * np.where(tt < d, 1, np.exp(-(tt - d) / .05)) * (.55 + .45 * np.exp(-tt / .25)); add(mus, (y * env * v * .45).astype(np.float32), t, 1, 0)
for t in [0, 2, 4, 6]: bass(t, ROOTM[chord_at(t)], 1.6, .4)
bass(SUN, 41, 2.4, .4)
for t in np.arange(SMALL, STOP - .4, 1.0): bass(t, ROOTM[chord_at(t)], .6, .45)
bass(TITLE, 36, HOLD, .45)
N = int(DUR * SR); mus = mus[:N]
# a breath before the title
i0, i1, f = int(STOP * SR), int(TITLE * SR), int(.05 * SR)
g = np.ones(N, np.float32); g[i0:i1] = .2; g[i0 - f:i0] = np.linspace(1, .2, f); g[i1 - f:i1] = np.linspace(.2, 1, f)
mus = mus * g[:, None]
mus = S.room(mus, size=.3, mix=.1)[:N]
fade = int(.6 * SR); mus[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
mus *= .5 / max(1e-9, np.abs(mus).max())
os.makedirs(os.path.join(ROOT, 'music'), exist_ok=True)
sf.write(os.path.join(ROOT, 'music/score.wav'), mus, SR, subtype='PCM_24')
har = [{'bar': b, 't0': b * BAR, 'chord': ch, 'notes': [S.midi(p) for p in PAD[ch]], 'root': ROOTM[ch]} for b, ch in enumerate(CH)]
json.dump(har, open(os.path.join(ROOT, 'music/harmony.json'), 'w'))
print('score', mus.shape, 'peak', float(np.abs(mus).max()))
print('\n'.join(S.credits(sorted({e['inst'] for e in ev}))))
