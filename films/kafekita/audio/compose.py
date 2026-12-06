"""Score for KafeKita (Tabletop App Flythrough). 40 s, 120 BPM, G major, a bar = 2 s from 0.0.
0-6.3 a tense bed (shaker, soft kick, a low marimba that hangs); 6.3-7.0 hard stop (silence 1, only the clock ticks);
7.0 the slam: the full marimba theme, kick, claps, bass; light bed under the voice, the theme again where nobody speaks (30.0-32.9);
32.9-33.9 hard stop (silence 2, only the voice); 33.9 the title lands on one chord held to the end.
Instruments: VCSL samples (CC0) and a synthesized kick and bass. Run from the library root with the library's Python."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..')); LIB = os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, t_, env_exp, lp, hp, noise
S.seed(21)
TL = json.load(open(os.path.join(ROOT, os.environ.get('VO_DIR', 'vo'), 'timeline.json'), encoding='utf-8')); DUR = TL['dur']   # VO_DIR: vo (edge-tts) or vo_el (ElevenLabs)
BEAT, BAR = .5, 2.0
CH = ['G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D', 'G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D', 'G', 'C', 'D', 'G']
PAD = {'G': ['G3', 'B3', 'D4'], 'D': ['A3', 'D4', 'F#4'], 'Em': ['G3', 'B3', 'E4'], 'C': ['G3', 'C4', 'E4']}
ROOTM = {'G': 43, 'D': 38, 'Em': 40, 'C': 36}
HEAD = [(0, 'B5', 1), (1, 'D6', .5), (1.5, 'E6', .5), (2, 'G6', 1.5), (3.5, 'F#6', .5)]
ev = []
def E(t, inst, p, d, v, pan=0., **kw): ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
def chord_at(t): return CH[min(len(CH) - 1, int(t // BAR))]

# A: the old way, 0-6.3: nothing moves forward
for t in np.arange(0, 6.3, .25): E(t, 'shaker', 'down' if int(t / .25) % 2 == 0 else 'up', None, .22 + .08 * (int(t / .25) % 2 == 0), .3)
for t, p in [(0, 'G3'), (2.0, 'D3'), (4.0, 'E3'), (5.5, 'D3')]: E(t, 'marimba', p, 1.6, .62, -.1)
# B: the new way, 7.0-32.9
START, STOP = 7.0, 32.9
for t in np.arange(START, STOP, .25):
    E(t, 'shaker', 'down' if int(round((t - START) / .25)) % 2 == 0 else 'up', None, .16 + .06 * (int(round((t - START) / .25)) % 2 == 0), .35)
for bar in range(3, 17):
    t0 = bar * BAR; ch = chord_at(t0)
    if t0 + BAR <= START or t0 >= STOP: continue
    for i, p in enumerate(PAD[ch]): E(max(t0, START), 'vibraphone_bowed', p, BAR + .15, .22, [-.3, 0, .3][i], attack=.3, release=.5)
    ps = sorted(S.midi(p) + 12 for p in PAD[ch])
    if t0 >= START: E(t0, 'marimba', S.name(ps[2]), .4, .38, .1); E(t0 + 1.0, 'marimba', S.name(ps[1]), .4, .34, .1)
    for k in (1, 3):
        if t0 + k * BEAT >= 9.0: E(t0 + k * BEAT, 'claps', 'solo', None, .38, -.2)
# the slam: the theme, a big hit, a chord
for (bt, n, d) in HEAD: E(START + bt * BEAT, 'marimba', n, max(.18, d * BEAT), .78, .05); (d >= 1.5) and E(START + bt * BEAT, 'vibraphone', n, d * BEAT, .32, -.1)
E(START, 'gran_cassa', 'hit', None, .8, 0); E(START, 'sus_cymbal', 'hit', None, .3, .2)
# where nobody speaks, 30.0-32.9: the theme again, brighter, with glockenspiel
for (bt, n, d) in HEAD: E(30.0 + bt * BEAT, 'marimba', n, max(.18, d * BEAT), .8, .05); E(30.0 + bt * BEAT, 'glockenspiel', n, d * BEAT, .34, .2)
for (bt, n, d) in [(0, 'D6', 1), (1, 'B5', .5), (1.5, 'G5', .5), (2, 'D6', 1)]: E(32.0 + bt * BEAT, 'marimba', n, d * BEAT, .7, -.05)
E(16.8, 'glockenspiel', 'D6', .8, .3, .2); E(20.45, 'glockenspiel', 'B5', .8, .3, .2); E(28.2, 'glockenspiel', 'G6', 1.0, .34, .2)
# C: the title lands on one chord, held to the end
TL_ = 33.9; HOLD = DUR - TL_ - .4
for p in ['G4', 'B4', 'D5', 'G5']: E(TL_, 'vibraphone', p, HOLD, .3, 0)
for p in ['G3', 'D4', 'B4']: E(TL_, 'vibraphone_bowed', p, HOLD, .26, 0, attack=.2, release=.6)
E(TL_, 'marimba', 'G5', 1.5, .6, .1); E(TL_, 'marimba', 'D6', 1.5, .55, -.1); E(TL_, 'sus_cymbal', 'hit', None, .28, .2); E(TL_, 'gran_cassa', 'hit', None, .6, 0)
for k, p in enumerate(['D6', 'G6', 'B6', 'D7']): E(TL_ + .85 + k * .14, 'glockenspiel', p, .8, .3, -.3 + .2 * k)
mus = S.render(ev, dur=DUR)
# synthesized kick (a short sine sweep) and a bass with 2nd and 3rd harmonics
def kick(v):
    d = .24; tt = t_(d); f = 58 + 80 * np.exp(-tt / .03)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .08) * v).astype(np.float32)
for t in np.arange(0, 6.3, 1.0): add(mus, kick(.4), t, 1, 0)
for t in np.arange(START, STOP, 1.0):
    if abs(((t - START) % 2.0) - 0) < 1e-6 or abs(((t - START) % 2.0) - 1.0) < 1e-6: add(mus, kick(.42 if t > START else .75), t, 1, 0)
def bass(t, m, d, v):
    f = 440 * 2 ** ((m - 69) / 12); tt = t_(d + .1); y = np.sin(2 * np.pi * f * tt) + .45 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)
    env = np.minimum(1, tt / .006) * np.where(tt < d, 1, np.exp(-(tt - d) / .05)) * (.55 + .45 * np.exp(-tt / .25)); add(mus, (y * env * v * .45).astype(np.float32), t, 1, 0)
for t in np.arange(START, STOP, .5):
    r = ROOTM[chord_at(t)]; k = int(round((t - 0) / .5)) % 4
    if k in (0, 2) or (t - START) < 1e-6: bass(t, r + (12 if k == 3 else 0), .38, .8 if k == 0 else .6)
bass(TL_, 43, HOLD, 1.0)
# hard stops: silence 1 (6.3-7.0) and silence 2 (32.9-33.9)
N = int(DUR * SR); g = np.ones(N, np.float32)
for a, b in [(6.3, 7.0), (STOP, TL_)]:
    i0, i1 = int(a * SR), int(b * SR); f = int(.012 * SR); g[i0:i1] = 0; g[i0 - f:i0] = np.linspace(1, 0, f)
mus = mus[:N] * g[:len(mus[:N]), None]
mus = S.room(mus, size=.3, mix=.1) * g[:, None]
fade = int(.6 * SR); mus[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
mus *= .5 / max(1e-9, np.abs(mus).max())
os.makedirs(os.path.join(ROOT, 'music'), exist_ok=True)
sf.write(os.path.join(ROOT, 'music/score.wav'), mus, SR, subtype='PCM_24')
har = [{'bar': b, 't0': b * BAR, 'chord': ch, 'notes': [S.midi(p) for p in PAD[ch]], 'root': ROOTM[ch]} for b, ch in enumerate(CH)]
json.dump(har, open(os.path.join(ROOT, 'music/harmony.json'), 'w'))
print('score', mus.shape, 'peak', float(np.abs(mus).max()))
print('\n'.join(S.credits(sorted({e['inst'] for e in ev}))))
