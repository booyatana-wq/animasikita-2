"""Score for "Biji Kopi Tetap Segar" (the KafeKita Flat sound: marimba, vibraphone, shaker, claps, glockenspiel, a synthesized kick and bass).
30 s, 120 BPM, a bar = 2 s, F major. 0-14.0 the stale cup and its causes: a tentative loop (Dm Bb F C ...), soft marimba, bowed-vibraphone pad,
a dull low bass; 14.0-14.6 a near-silence; 14.6 the turn: the pad opens on F with a glockenspiel, a light groove (kick, claps, shaker, arpeggio, bass)
under the fixes to 24.4; a breath to 25.0; the fresh sniff lifts the groove; 26.65 the title lands on one F chord held to the end.
The voice speaks over all of it (tier T1): the score is a bed, mixed >= 6 dB under the voice.
Instruments: VCSL samples (CC0) and a synthesized kick and bass. Run from the library root with the library's Python."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..')); LIB = os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, t_, env_exp
S.seed(47)
TL = json.load(open(os.path.join(ROOT, os.environ.get('VO_DIR', 'vo_el'), 'timeline.json'), encoding='utf-8')); DUR = TL['dur']
BEAT, BAR = .5, 2.0
#     0     2     4    6    8     10    12    14   16    18    20   22   24   26   28
CH = ['Dm', 'A#', 'F', 'C', 'Dm', 'A#', 'Gm', 'F', 'C', 'Dm', 'A#', 'F', 'C', 'F', 'F']
PAD = {'F': ['F3', 'A3', 'C4'], 'C': ['G3', 'C4', 'E4'], 'Dm': ['A3', 'D4', 'F4'], 'A#': ['A#3', 'D4', 'F4'], 'Gm': ['G3', 'A#3', 'D4']}
ROOTM = {'F': 41, 'C': 36, 'Dm': 38, 'A#': 46, 'Gm': 43}
CAUSES, HUSH, TURN, BREATH, FRESH, TITLE = [4.88, 9.8], 14.0, 14.6, 24.4, 25.0, 26.65
ev = []
def E(t, inst, p, d, v, pan=0., **kw): ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
chord_at = lambda t: CH[min(len(CH) - 1, int(t // BAR))]
up = lambda ch: sorted(S.midi(p) + 12 for p in PAD[ch])

# A: the problem (0-14.0): a tentative bed, no shaker in the first bar (the sniff)
for t in np.arange(2.0, HUSH, .5): E(t, 'shaker', 'down', None, .1, .3)
for bar in range(0, 7):
    t0 = bar * BAR; ch = chord_at(t0); ps = up(ch)
    for i, p in enumerate(PAD[ch]): E(t0, 'vibraphone_bowed', p, min(BAR + .2, HUSH - t0), .19, [-.3, 0, .3][i], attack=.35, release=.4)
    E(t0, 'marimba', S.name(ps[0]), .4, .32, .1); E(t0 + 1.0, 'marimba', S.name(ps[2]), .4, .27, .1)
    if bar % 2: E(t0 + 1.5, 'marimba', S.name(ps[1]), .3, .22, .1)
for t, n in zip(CAUSES, ['D6', 'A5']): E(t, 'vibraphone', n, 1.2, .3, -.15)
# B: the turn (14.6): the pad opens, a glockenspiel, then the groove under the fixes
for i, p in enumerate(['F3', 'A3', 'C4', 'F4']): E(TURN, 'vibraphone_bowed', p, 2.2, .24, [-.3, -.1, .1, .3][i], attack=.25, release=.5)
E(TURN, 'glockenspiel', 'C6', 1.0, .28, .2); E(TURN + .25, 'glockenspiel', 'F6', 1.2, .26, .2)
for t in np.arange(TURN + .5, BREATH, .25):
    on = int(round((t - TURN) / .25)) % 2 == 0; E(t, 'shaker', 'down' if on else 'up', None, .13 + .05 * on, .35)
for bar in range(7, 13):
    t0 = bar * BAR; ch = chord_at(t0); ps = up(ch)
    for i, p in enumerate(PAD[ch]): E(max(t0, TURN + 1.0), 'vibraphone_bowed', p, BAR + .1, .16, [-.3, 0, .3][i], attack=.3, release=.4)
    for k, idx in enumerate([0, 1, 2, 1, 0, 2, 1, 2]):
        tk = t0 + k * .25
        if TURN + .5 <= tk < BREATH: E(tk, 'marimba', S.name(ps[idx] + (12 if k == 5 else 0)), .2, .2 + (.06 if k % 4 == 0 else 0), .15)
    for k in (1, 3):
        if TURN + 1.0 <= t0 + k * BEAT < BREATH: E(t0 + k * BEAT, 'claps', 'solo', None, .24, -.2)
for t in [16.55, 18.05, 22.15]: E(t, 'glockenspiel', 'A6', .9, .24, .25)   # sealed, the display, the pill
# C: the fresh sniff (25.0-26.65): the groove again, brighter
for t in np.arange(FRESH, TITLE, .25):
    on = int(round((t - FRESH) / .25)) % 2 == 0; E(t, 'shaker', 'down' if on else 'up', None, .14 + .05 * on, .35)
for k in range(int((TITLE - FRESH) / .25)):
    tk = FRESH + k * .25; ps = up(chord_at(tk)); E(tk, 'marimba', S.name(ps[[0, 1, 2, 1][k % 4]] + 12 * (k % 8 == 5)), .2, .24, .15)
E(25.95, 'glockenspiel', 'C7', 1.0, .3, -.2)
# D: the title (26.65 to the end): one F chord held
HOLD = DUR - TITLE - .2
for p in ['F4', 'A4', 'C5', 'F5']: E(TITLE, 'vibraphone', p, HOLD, .3, 0)
for p in ['F3', 'C4', 'A4']: E(TITLE, 'vibraphone_bowed', p, HOLD, .22, 0, attack=.2, release=.6)
E(TITLE, 'marimba', 'F5', 1.5, .48, .1); E(TITLE, 'marimba', 'C6', 1.5, .42, -.1); E(TITLE, 'sus_cymbal', 'hit', None, .2, .2); E(TITLE, 'gran_cassa', 'hit', None, .42, 0)
for k, p in enumerate(['C6', 'F6', 'A6', 'C7']): E(28.0 + k * .14, 'glockenspiel', p, .8, .24, -.3 + .2 * k)
mus = S.render(ev, dur=DUR)
def kick(v):
    d = .24; tt = t_(d); f = 58 + 80 * np.exp(-tt / .03)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .08) * v).astype(np.float32)
for t in np.arange(2.0, HUSH - .1, 2.0): add(mus, kick(.22), t, 1, 0)
for t in list(np.arange(TURN, BREATH, 1.0)) + list(np.arange(FRESH, TITLE, 1.0)): add(mus, kick(.5 if t in (TURN, FRESH) else .34), t, 1, 0)
def bass(t, m, d, v):
    f = 440 * 2 ** ((m - 69) / 12); tt = t_(d + .1); y = np.sin(2 * np.pi * f * tt) + .45 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)
    env = np.minimum(1, tt / .006) * np.where(tt < d, 1, np.exp(-(tt - d) / .05)) * (.55 + .45 * np.exp(-tt / .25)); add(mus, (y * env * v * .45).astype(np.float32), t, 1, 0)
for t in np.arange(0, HUSH - .1, 2.0): bass(t, ROOTM[chord_at(t)], 1.6, .38)
for t in list(np.arange(TURN, BREATH, .5)) + list(np.arange(FRESH, TITLE, .5)):
    k = int(round((t - TURN) / .5)) % 4
    if k in (0, 3): bass(t, ROOTM[chord_at(t)], .38, .66 if k == 0 else .48)
bass(TITLE, 41, HOLD, .75)
N = int(DUR * SR); mus = mus[:N]
# the near-silences: before the turn (14.0-14.6) and the breath before the fresh sniff (24.4-25.0)
g = np.ones(N, np.float32); f = int(.06 * SR)
for a, b in [(HUSH, TURN), (BREATH, FRESH)]:
    i0, i1 = int(a * SR), int(b * SR); g[i0:i1] = np.minimum(g[i0:i1], .15); g[i0 - f:i0] = np.minimum(g[i0 - f:i0], np.linspace(1, .15, f)); g[i1 - f:i1] = np.minimum(g[i1 - f:i1], np.linspace(.15, 1, f))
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
