"""Score for "Aplikasi Kasir KafeKita" (KafeKita Flat sound palette: marimba, vibraphone, bowed vibraphone, glockenspiel, shaker, claps,
a synthesized kick and bass). 60 s, 120 BPM, a bar = 2 s, D major.
0-9.8 the rush: an off-balance marimba loop on Bm G D A, a busy shaker, no kick (tentative);
9.8-10.35 a near-silence before the turn; 10.35 the lift (bowed swell on G, kick), glockenspiel on each gear pop (11.55, 12.0, 12.25);
13.0-50.3 the order flow: a light groove (kick, claps on 2 and 4, shaker, marimba arpeggio, bass) on D A Bm G;
50.3-50.85 a breath; 50.85 the title lands on one D chord held to the end. The voice speaks over all of it (tier T1): the score is a bed,
mixed >= 6 dB under the voice (audio/mix.py). Instruments: VCSL samples (CC0) and a synthesized kick and bass. Run from the library root."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..')); LIB = os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, t_, env_exp
S.seed(47)
TL = json.load(open(os.path.join(ROOT, os.environ.get('VO_DIR', 'vo_el'), 'timeline.json'), encoding='utf-8')); DUR = TL['dur']
BEAT, BAR = .5, 2.0
CH = ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'A'] + ['D', 'A', 'Bm', 'G'] * 4 + ['D', 'A', 'D', 'D', 'D', 'D', 'D']
CH = CH[:30]
PAD = {'D': ['A3', 'D4', 'F#4'], 'A': ['A3', 'C#4', 'E4'], 'Bm': ['B3', 'D4', 'F#4'], 'G': ['G3', 'B3', 'D4']}
ROOTM = {'D': 38, 'A': 45, 'Bm': 47, 'G': 43}
QUIET, TURN, FLOW, STOP, TITLE = 9.8, 10.35, 13.0, 50.3, 50.85
POPS = [11.55, 12.0, 12.25]
ev = []
def E(t, inst, p, d, v, pan=0., **kw): ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
chord_at = lambda t: CH[min(len(CH) - 1, int(t // BAR))]
up = lambda ch: sorted(S.midi(p) + 12 for p in PAD[ch])

# A: the rush (0-9.8): busy shaker, an off-balance marimba figure (accents on the "and"), a thin bowed pad
for t in np.arange(0, QUIET, .25):
    on = int(round(t / .25)) % 2 == 0; E(t, 'shaker', 'down' if on else 'up', None, .13 + .06 * on, .3)
for bar in range(0, 5):
    t0 = bar * BAR; ch = chord_at(t0); ps = up(ch)
    for i, p in enumerate(PAD[ch]): E(t0, 'vibraphone_bowed', p, BAR + .1, .16, [-.3, 0, .3][i], attack=.3, release=.4)
    for k, (dt, idx) in enumerate([(0, 0), (.75, 2), (1.25, 1), (1.75, 2)]):
        if t0 + dt < QUIET: E(t0 + dt, 'marimba', S.name(ps[idx]), .3, .3 + (.06 if k == 1 else 0), .1)
E(5.24, 'vibraphone', 'C#5', 1.2, .3, -.2)   # the wrong cup: a tense note against Bm
# B: the turn (10.35-13.0): a bowed swell on G, glockenspiel on each gear pop, a climbing marimba run into the flow
for i, p in enumerate(['G3', 'B3', 'D4', 'G4']): E(TURN, 'vibraphone_bowed', p, 2.8, .24, [-.3, -.1, .1, .3][i], attack=.5, release=.6)
for t, n in zip(POPS, ['D6', 'F#6', 'A6']): E(t, 'glockenspiel', n, 1.0, .3, .2)
for k, n in enumerate(['A4', 'B4', 'C#5', 'D5', 'E5', 'F#5', 'A5', 'D6']): E(12.0 + k * .125, 'marimba', n, .2, .34 + .03 * k, .05)
E(TURN, 'sus_cymbal', 'hit', None, .14, .2)
# C: the flow (13.0-50.3): a light groove under the voice
for t in np.arange(FLOW, STOP, .25):
    on = int(round((t - FLOW) / .25)) % 2 == 0; E(t, 'shaker', 'down' if on else 'up', None, .13 + .05 * on, .35)
for bar in range(6, 26):
    t0 = bar * BAR; ch = chord_at(t0); ps = up(ch)
    if t0 + BAR <= FLOW or t0 >= STOP: continue
    for i, p in enumerate(PAD[ch]): E(max(t0, FLOW), 'vibraphone_bowed', p, BAR + .15, .15, [-.3, 0, .3][i], attack=.3, release=.5)
    for k, idx in enumerate([0, 1, 2, 1, 0, 2, 1, 2]):
        tk = t0 + k * .25
        if FLOW <= tk < STOP: E(tk, 'marimba', S.name(ps[idx] + (12 if k == 5 else 0)), .2, .2 + (.06 if k % 4 == 0 else 0), .15)
    for k in (1, 3):
        if FLOW + 1.0 <= t0 + k * BEAT < STOP: E(t0 + k * BEAT, 'claps', 'solo', None, .24, -.2)
for t in [28.0, 34.0, 40.65, 47.4]: E(t, 'glockenspiel', 'A6', .9, .26, .25)   # LUNAS, the order lands, sugar done, the right cup
# D: the title (50.85 to the end): one D chord held
HOLD = DUR - TITLE - .3
for p in ['D4', 'F#4', 'A4', 'D5']: E(TITLE, 'vibraphone', p, HOLD, .28, 0)
for p in ['D3', 'A3', 'F#4']: E(TITLE, 'vibraphone_bowed', p, HOLD, .22, 0, attack=.2, release=.6)
E(TITLE, 'marimba', 'D5', 1.5, .48, .1); E(TITLE, 'marimba', 'A5', 1.5, .42, -.1); E(TITLE, 'sus_cymbal', 'hit', None, .2, .2); E(TITLE, 'gran_cassa', 'hit', None, .42, 0)
for k, p in enumerate(['D6', 'F#6', 'A6', 'D7']): E(54.85 + k * .14, 'glockenspiel', p, .8, .24, -.3 + .2 * k)   # the call-to-action card
# a soft marimba pulse under the held chord, so the end never sits dead under the last line
for t in np.arange(52.0, DUR - 1.0, 1.0): E(t, 'marimba', 'D5' if int(t) % 2 == 0 else 'A4', .3, .16, .1)
mus = S.render(ev, dur=DUR)
def kick(v):
    d = .24; tt = t_(d); f = 58 + 80 * np.exp(-tt / .03)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .08) * v).astype(np.float32)
add(mus, kick(.5), TURN, 1, 0)
for t in np.arange(FLOW, STOP, 1.0): add(mus, kick(.55 if t == FLOW else .34), t, 1, 0)
def bass(t, m, d, v):
    f = 440 * 2 ** ((m - 69) / 12); tt = t_(d + .1); y = np.sin(2 * np.pi * f * tt) + .45 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)
    env = np.minimum(1, tt / .006) * np.where(tt < d, 1, np.exp(-(tt - d) / .05)) * (.55 + .45 * np.exp(-tt / .25)); add(mus, (y * env * v * .45).astype(np.float32), t, 1, 0)
for t in np.arange(0, QUIET - .1, 2.0): bass(t, ROOTM[chord_at(t)], 1.4, .36)
bass(TURN, 43, 2.4, .45); bass(12.0, 45, .9, .4)
for t in np.arange(FLOW, STOP, .5):
    k = int(round((t - FLOW) / .5)) % 4
    if k in (0, 3): bass(t, ROOTM[chord_at(t)], .38, .65 if k == 0 else .46)
bass(TITLE, 38, HOLD, .75)
N = int(DUR * SR); mus = mus[:N]
# two near-silences: before the turn (QUIET-TURN) and a breath before the title (STOP-TITLE)
g = np.ones(N, np.float32); f = int(.05 * SR)
for a, b, lvl in [(QUIET, TURN, .12), (STOP, TITLE, .25)]:
    i0, i1 = int(a * SR), int(b * SR); g[i0:i1] = lvl; g[i0 - f:i0] = np.linspace(1, lvl, f); g[i1 - f:i1] = np.linspace(lvl, 1, f)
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
