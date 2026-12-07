"""Score for "Apa yang terjadi jika manusia tidak minum 1 bulan" (KafeKita Flat: marimba, vibraphone, bowed vibraphone, glockenspiel, shaker, claps,
a synthesized kick and bass). 30 s, 120 BPM, a bar = 2 s, in F (the problem leans on D minor).
0-12.8 the question and the cards: a tentative loop (Dm Bb F C), soft marimba, a bowed pad, shaker;
12.8-18.4 the headache: the groove drops away, the pad thins, a slow low pulse;
18.4-22.38 the hourglass: near-silence (a held low D, a glockenspiel tick per second), the music stops entirely 21.9-22.38;
22.38 the stamp: the lift (kick and bass), Bb → C; 24.6-26.9 the glass: a light groove (claps, arpeggio, bass);
26.92 the title lands on one F chord held to the end. The voice speaks over all of it (tier T1): the score is a bed, mixed >= 6 dB under the voice.
Instruments: VCSL samples (CC0) and a synthesized kick and bass. Run from the library root with the library's Python."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..')); LIB = os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, t_, env_exp
S.seed(17)
TL = json.load(open(os.path.join(ROOT, os.environ.get('VO_DIR', 'vo_el'), 'timeline.json'), encoding='utf-8')); DUR = TL['dur']
BEAT, BAR = .5, 2.0
#     0     2     4    6    8     10    12    14   16    18    20    22    24   26   28
CH = ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A', 'Dm', 'Dm', 'Dm', 'Bb', 'C', 'F', 'F']
PAD = {'F': ['F3', 'A3', 'C4'], 'Dm': ['F3', 'A3', 'D4'], 'Bb': ['F3', 'Bb3', 'D4'], 'C': ['G3', 'C4', 'E4'], 'Gm': ['G3', 'Bb3', 'D4'], 'A': ['A3', 'C#4', 'E4']}
ROOTM = {'F': 41, 'Dm': 38, 'Bb': 34, 'C': 36, 'Gm': 43, 'A': 45}
ACHE, HG, HUSH, STAMP, GLASS, TITLE = 12.8, 18.4, 21.9, 22.38, 24.6, 26.92
ev = []
def E(t, inst, p, d, v, pan=0., **kw): ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
chord_at = lambda t: CH[min(len(CH) - 1, int(t // BAR))]
up = lambda ch: sorted(S.midi(p) + 12 for p in PAD[ch])

# A: the question and the cards (0-12.8): a light, questioning bed
for t in np.arange(0, ACHE, .25):
    on = int(round(t / .25)) % 2 == 0; E(t, 'shaker', 'down' if on else 'up', None, .11 + .05 * on, .3)
for bar in range(0, 7):
    t0 = bar * BAR; ch = chord_at(t0); ps = up(ch)
    for i, p in enumerate(PAD[ch]): E(t0, 'vibraphone_bowed', p, BAR + .2, .19, [-.3, 0, .3][i], attack=.35, release=.5)
    if t0 + 1.5 < ACHE: E(t0, 'marimba', S.name(ps[0]), .4, .32, .1); E(t0 + 1.0, 'marimba', S.name(ps[2]), .4, .28, .1); E(t0 + 1.5, 'marimba', S.name(ps[1]), .3, .22, .1)
E(2.3, 'vibraphone', 'A5', 1.4, .3, -.15)   # the calendar
# B: the headache (12.8-18.4): pad only, thinner, a slow pulse
for bar in range(6, 9):
    t0 = max(ACHE, bar * BAR); ch = chord_at(bar * BAR)
    for i, p in enumerate(PAD[ch][:2]): E(t0, 'vibraphone_bowed', p, BAR + .3, .16, [-.25, .25][i], attack=.5, release=.6)
for t, n in [(13.0, 'D5'), (15.07, 'C#5'), (16.97, 'A4')]: E(t, 'vibraphone', n, 1.6, .22, .15)
# C: the hourglass (18.4-21.9): near-silence, a held low D and a glockenspiel tick each second
E(HG, 'vibraphone_bowed', 'D3', HUSH - HG, .14, 0, attack=.4, release=.2)
for k, t in enumerate(np.arange(HG + .5, HUSH, 1.0)): E(t, 'glockenspiel', 'A6', .3, .12 + .02 * k, .25)
# D: the lift (22.38-24.6): the pad opens on Bb, then C, a marimba run climbs into the glass
for i, p in enumerate(['F3', 'Bb3', 'D4', 'F4']): E(STAMP, 'vibraphone_bowed', p, 24.0 - STAMP, .22, [-.3, -.1, .1, .3][i], attack=.15, release=.4)
for i, p in enumerate(PAD['C']): E(24.0, 'vibraphone_bowed', p, GLASS + 2 - 24.0, .2, [-.3, 0, .3][i], attack=.3, release=.4)
for k, n in enumerate(['C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'Bb5', 'C6']): E(23.6 + k * .125, 'marimba', n, .2, .36 + .03 * k, .05)
# E: the glass (24.6-26.92): a light groove under the voice
for t in np.arange(GLASS, TITLE - .05, .25):
    on = int(round((t - GLASS) / .25)) % 2 == 0; E(t, 'shaker', 'down' if on else 'up', None, .13 + .05 * on, .35)
for bar in (12, 13):
    t0 = bar * BAR; ch = chord_at(t0); ps = up(ch)
    for k, idx in enumerate([0, 1, 2, 1, 0, 2, 1, 2]):
        tk = t0 + k * .25
        if GLASS <= tk < TITLE - .05: E(tk, 'marimba', S.name(ps[idx] + (12 if k == 5 else 0)), .2, .22 + (.06 if k % 4 == 0 else 0), .15)
    for k in (1, 3):
        if GLASS + .4 <= t0 + k * BEAT < TITLE - .05: E(t0 + k * BEAT, 'claps', 'solo', None, .24, -.2)
# F: the title (26.92 to the end): one F chord held
HOLD = DUR - TITLE - .3
for p in ['F4', 'A4', 'C5', 'F5']: E(TITLE, 'vibraphone', p, HOLD, .3, 0)
for p in ['F3', 'C4', 'A4']: E(TITLE, 'vibraphone_bowed', p, HOLD, .24, 0, attack=.2, release=.6)
E(TITLE, 'marimba', 'F5', 1.5, .5, .1); E(TITLE, 'marimba', 'C6', 1.5, .45, -.1); E(TITLE, 'sus_cymbal', 'hit', None, .2, .2); E(TITLE, 'gran_cassa', 'hit', None, .45, 0)
for k, p in enumerate(['C6', 'F6', 'A6', 'C7']): E(27.62 + k * .14, 'glockenspiel', p, .8, .26, -.3 + .2 * k)
mus = S.render(ev, dur=DUR)
def kick(v):
    d = .24; tt = t_(d); f = 58 + 80 * np.exp(-tt / .03)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .08) * v).astype(np.float32)
for t in np.arange(0, ACHE - .1, 2.0): add(mus, kick(.24), t, 1, 0)
for t in np.arange(14.0, HG - .1, 2.0): add(mus, kick(.16), t, 1, 0)
add(mus, kick(.6), STAMP, 1, 0)
for t in np.arange(23.0, TITLE - .1, 1.0): add(mus, kick(.36), t, 1, 0)
def bass(t, m, d, v):
    f = 440 * 2 ** ((m - 69) / 12); tt = t_(d + .1); y = np.sin(2 * np.pi * f * tt) + .45 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)
    env = np.minimum(1, tt / .006) * np.where(tt < d, 1, np.exp(-(tt - d) / .05)) * (.55 + .45 * np.exp(-tt / .25)); add(mus, (y * env * v * .45).astype(np.float32), t, 1, 0)
for t in np.arange(0, ACHE - .1, 2.0): bass(t, ROOTM[chord_at(t)], 1.6, .4)
bass(STAMP, 34, 24.0 - STAMP - .05, .6); bass(24.0, 36, .5, .55)
for t in np.arange(GLASS, TITLE - .1, .5):
    k = int(round((t - GLASS) / .5)) % 4
    if k in (0, 3): bass(t, ROOTM[chord_at(t)], .38, .65 if k == 0 else .45)
bass(TITLE, 41, HOLD, .75)
N = int(DUR * SR); mus = mus[:N]
# the hush: the sand runs out at 21.9, nothing until the stamp at 22.38
i0, i1, f = int(HUSH * SR), int(STAMP * SR), int(.05 * SR)
g = np.ones(N, np.float32); g[i0:i1] = .08; g[i0 - f:i0] = np.linspace(1, .08, f); g[i1 - f // 5:i1] = np.linspace(.08, 1, f // 5)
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
