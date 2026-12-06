"""Score for "Kopi Kurang Sedap?" v2 (the KafeKita v2 sound: marimba, vibraphone, shaker, claps, a synthesized kick and bass). 45 s, 120 BPM, a bar = 2 s.
0-20.3 the three signs: a questioning loop (Em C Am D), soft marimba, a bowed-vibraphone pad, a vibraphone bell at each sign;
20.35 "Kabar baiknya": the pad opens on G, a marimba run climbs at 23.0; 24.4-40.3 the recipe: a light groove (kick, claps, shaker, arpeggio, bass);
40.85 the title lands on one G chord held to the end. The voice speaks over all of it (tier T1): the score is a bed, mixed >= 6 dB under the voice.
Instruments: VCSL samples (CC0) and a synthesized kick and bass. Run from the library root with the library's Python."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..')); LIB = os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, t_, env_exp
S.seed(31)
TL = json.load(open(os.path.join(ROOT, os.environ.get('VO_DIR', 'vo_el'), 'timeline.json'), encoding='utf-8')); DUR = TL['dur']
BEAT, BAR = .5, 2.0
#     0     2     4     6    8     10    12    14   16    18    20   22    24   26   28    30   32   34   36   38   40   42   44
CH = ['Em', 'C', 'Am', 'D', 'Em', 'C', 'Am', 'D', 'Em', 'C', 'C', 'D', 'G', 'D', 'Em', 'C', 'G', 'D', 'C', 'D', 'G', 'G', 'G', 'G']
PAD = {'G': ['G3', 'B3', 'D4'], 'D': ['A3', 'D4', 'F#4'], 'Em': ['G3', 'B3', 'E4'], 'C': ['G3', 'C4', 'E4'], 'Am': ['A3', 'C4', 'E4']}
ROOTM = {'G': 43, 'D': 38, 'Em': 40, 'C': 36, 'Am': 45}
SIGNS, TURN, RECIPE, STOP, TITLE = [3.35, 8.85, 14.6], 20.35, 24.4, 40.3, 40.85
ev = []
def E(t, inst, p, d, v, pan=0., **kw): ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
chord_at = lambda t: CH[min(len(CH) - 1, int(t // BAR))]
up = lambda ch: sorted(S.midi(p) + 12 for p in PAD[ch])

# A: the signs (0-20.3): a light, questioning bed
for t in np.arange(0, TURN, .25):
    on = int(round(t / .25)) % 2 == 0; E(t, 'shaker', 'down' if on else 'up', None, .12 + .05 * on, .3)
for bar in range(0, 10):
    t0 = bar * BAR; ch = chord_at(t0); ps = up(ch)
    for i, p in enumerate(PAD[ch]): E(t0, 'vibraphone_bowed', p, BAR + .2, .2, [-.3, 0, .3][i], attack=.35, release=.5)
    E(t0, 'marimba', S.name(ps[0]), .4, .34, .1); E(t0 + 1.0, 'marimba', S.name(ps[2]), .4, .3, .1); E(t0 + 1.5, 'marimba', S.name(ps[1]), .3, .24, .1)
for t, n in zip(SIGNS, ['B5', 'E6', 'A5']): E(t, 'vibraphone', n, 1.4, .36, -.15)
# B: the turn (20.35-24.4): the pad opens, a run climbs into the recipe
for i, p in enumerate(['G3', 'B3', 'D4', 'G4']): E(TURN, 'vibraphone_bowed', p, 4.0, .24, [-.3, -.1, .1, .3][i], attack=.6, release=.6)
for k, n in enumerate(['G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F#6', 'G6']): E(23.0 + k * .125, 'marimba', n, .2, .42 + .03 * k, .05)
E(TURN, 'glockenspiel', 'D6', 1.0, .26, .2); E(24.0, 'glockenspiel', 'G6', 1.2, .3, .2)
# C: the recipe (24.4-40.3): a light groove under the voice
for t in np.arange(RECIPE, STOP, .25):
    on = int(round((t - RECIPE) / .25)) % 2 == 0; E(t, 'shaker', 'down' if on else 'up', None, .14 + .05 * on, .35)
for bar in range(12, 21):
    t0 = bar * BAR; ch = chord_at(t0); ps = up(ch)
    if t0 >= STOP: continue
    for i, p in enumerate(PAD[ch]): E(max(t0, RECIPE), 'vibraphone_bowed', p, BAR + .15, .17, [-.3, 0, .3][i], attack=.3, release=.5)
    for k, idx in enumerate([0, 1, 2, 1, 0, 2, 1, 2]):
        tk = t0 + k * .25
        if RECIPE <= tk < STOP: E(tk, 'marimba', S.name(ps[idx] + (12 if k == 5 else 0)), .2, .22 + (.06 if k % 4 == 0 else 0), .15)
    for k in (1, 3):
        if RECIPE + 1.0 <= t0 + k * BEAT < STOP: E(t0 + k * BEAT, 'claps', 'solo', None, .26, -.2)
for t in [28.4, 33.95, 37.45]: E(t, 'glockenspiel', 'B6', .9, .26, .25)   # 20.0 g, the tare, 300 g
# D: the title (40.85 to the end): one chord held
HOLD = DUR - TITLE - .3
for p in ['G4', 'B4', 'D5', 'G5']: E(TITLE, 'vibraphone', p, HOLD, .3, 0)
for p in ['G3', 'D4', 'B4']: E(TITLE, 'vibraphone_bowed', p, HOLD, .24, 0, attack=.2, release=.6)
E(TITLE, 'marimba', 'G5', 1.5, .5, .1); E(TITLE, 'marimba', 'D6', 1.5, .45, -.1); E(TITLE, 'sus_cymbal', 'hit', None, .22, .2); E(TITLE, 'gran_cassa', 'hit', None, .45, 0)
for k, p in enumerate(['D6', 'G6', 'B6', 'D7']): E(42.5 + k * .14, 'glockenspiel', p, .8, .26, -.3 + .2 * k)
mus = S.render(ev, dur=DUR)
def kick(v):
    d = .24; tt = t_(d); f = 58 + 80 * np.exp(-tt / .03)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .08) * v).astype(np.float32)
for t in np.arange(0, TURN - .1, 2.0): add(mus, kick(.26), t, 1, 0)
for t in np.arange(RECIPE, STOP, 1.0): add(mus, kick(.55 if t == RECIPE else .36), t, 1, 0)
def bass(t, m, d, v):
    f = 440 * 2 ** ((m - 69) / 12); tt = t_(d + .1); y = np.sin(2 * np.pi * f * tt) + .45 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)
    env = np.minimum(1, tt / .006) * np.where(tt < d, 1, np.exp(-(tt - d) / .05)) * (.55 + .45 * np.exp(-tt / .25)); add(mus, (y * env * v * .45).astype(np.float32), t, 1, 0)
for t in np.arange(0, TURN - .1, 2.0): bass(t, ROOTM[chord_at(t)], 1.6, .42)
bass(TURN, 43, 3.6, .5)
for t in np.arange(RECIPE, STOP, .5):
    k = int(round((t - RECIPE) / .5)) % 4
    if k in (0, 3): bass(t, ROOTM[chord_at(t)], .38, .7 if k == 0 else .5)
bass(TITLE, 43, HOLD, .8)
N = int(DUR * SR); mus = mus[:N]
# a breath before the title: the groove stops at 40.3, the chord lands at 40.85
i0, i1, f = int(STOP * SR), int(TITLE * SR), int(.05 * SR)
g = np.ones(N, np.float32); g[i0:i1] = .25; g[i0 - f:i0] = np.linspace(1, .25, f); g[i1 - f:i1] = np.linspace(.25, 1, f)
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
