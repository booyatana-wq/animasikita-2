"""Score for "Kenapa Petani Miskin Padahal Panen Melimpah?" (Doodle Cerita): a light, warm village groove under the voice.
60 s, 120 BPM (a bar = 2 s), G major. The sections follow the scenes (read from the voice timeline, so the score moves with the cuts):
  S1 warung, the question: marimba and a bowed-vibraphone pad, a shaker, a soft kick (Em C G D);
  S2-S4 the three causes: the same groove in A minor colours (Am F C G), a dull bass, the kick on 1 and 3;
  S5 the cooperative: brighter (C G Am D), claps on 2 and 4, a glockenspiel; S6 warung: full groove (G C D G), one G chord held to the end.
A glockenspiel accent marks every scene change. The voice speaks over all of it (tier T1): the score is a bed, mixed >= 6 dB under the voice.
Instruments: VCSL samples (CC0) and a synthesized kick and bass. Run from the library root with the library's Python."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HERE, '..')); LIB = os.path.abspath(os.path.join(ROOT, '../..'))
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from core.audio import sampler as S
from core.audio.sfx import SR, add, t_, env_exp
S.seed(61)
TL = json.load(open(os.path.join(ROOT, os.environ.get('VO_DIR', 'vo_el'), 'timeline.json'), encoding='utf-8')); DUR = TL['dur']; LN = TL['lines']
BEAT, BAR = .5, 2.0
first = {}
for l in LN: first.setdefault(l['scene'], l['t0'])
last_end = {k: max(l['t1'] for l in LN if l['scene'] == k) for k in first}
SC = [0.0] + [first[k] - .35 for k in ['sawah', 'jalan', 'rumah', 'koperasi']] + [last_end['koperasi'] + .05, DUR]   # S6 starts as v10 ends (src/beats.js)
PROG = [['Em', 'C', 'G', 'D'], ['Am', 'F', 'C', 'G'], ['Am', 'F', 'C', 'G'], ['Am', 'F', 'Dm', 'E'], ['C', 'G', 'Am', 'D'], ['G', 'C', 'D', 'G']]
PAD = {'G': ['G3', 'B3', 'D4'], 'C': ['G3', 'C4', 'E4'], 'D': ['F#3', 'A3', 'D4'], 'Em': ['G3', 'B3', 'E4'], 'Am': ['A3', 'C4', 'E4'],
       'F': ['A3', 'C4', 'F4'], 'Dm': ['A3', 'D4', 'F4'], 'E': ['G#3', 'B3', 'E4']}
ROOTM = {'G': 43, 'C': 36, 'D': 38, 'Em': 40, 'Am': 45, 'F': 41, 'Dm': 38, 'E': 40}
sec = lambda t: max(i for i in range(6) if t >= SC[i] - 1e-6)
NB = int(np.ceil(DUR / BAR)); CH = []
for b in range(NB):
    t = b * BAR; s = sec(t); k = int((t - SC[s]) // BAR) if s else b; CH.append(PROG[s][k % 4])
chord_at = lambda t: CH[min(NB - 1, int(t // BAR))]
up = lambda ch: sorted(S.midi(p) + 12 for p in PAD[ch])
END = DUR - 1.8   # the final chord
ev = []
def E(t, inst, p, d, v, pan=0., **kw):
    if t < DUR - .05: ev.append(dict(t=t, inst=inst, pitch=p, dur=d, vel=v, pan=pan, **kw))
for b in range(NB):
    t0 = b * BAR
    if t0 >= END: break
    ch = chord_at(t0); ps = up(ch); s = sec(t0); bright = s >= 4
    for i, p in enumerate(PAD[ch]): E(t0, 'vibraphone_bowed', p, min(BAR + .2, END - t0), .15 if s else .17, [-.3, 0, .3][i], attack=.35, release=.4)
    pat = [0, 1, 2, 1, 0, 2, 1, 2] if s else [0, None, 2, None, 1, None, 2, None]
    for k, idx in enumerate(pat):
        tk = t0 + k * .25
        if idx is None or tk >= END: continue
        E(tk, 'marimba', S.name(ps[idx] + (12 if bright and k == 5 else 0)), .22, .17 + (.06 if k % 4 == 0 else 0), .15)
    if bright:
        for k in (1, 3): E(t0 + k * BEAT, 'claps', 'solo', None, .2, -.2)
for t in np.arange(1.0, END, .25):
    on = int(round(t / .25)) % 2 == 0; E(t, 'shaker', 'down' if on else 'up', None, (.1 if sec(t) < 4 else .13) + .04 * on, .35)
for s in range(1, 6): E(SC[s] + .02, 'glockenspiel', ['E6', 'C6', 'A5', 'D6', 'B6'][s - 1], 1.0, .26, .2)
for t, n in [(SC[4] + .5, 'G6'), (SC[4] + 1.0, 'D7'), (SC[5] + .5, 'B6'), (SC[5] + .75, 'D7')]: E(t, 'glockenspiel', n, .9, .22, -.2)
# the end: one G chord held, a soft cymbal
HOLD = DUR - END - .1
for p in ['G4', 'B4', 'D5', 'G5']: E(END, 'vibraphone', p, HOLD, .28, 0)
for p in ['G3', 'D4', 'B4']: E(END, 'vibraphone_bowed', p, HOLD, .2, 0, attack=.2, release=.6)
E(END, 'marimba', 'G5', 1.2, .4, .1); E(END, 'sus_cymbal', 'hit', None, .16, .2)
mus = S.render(ev, dur=DUR)
def kick(v):
    d = .24; tt = t_(d); f = 58 + 80 * np.exp(-tt / .03)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .08) * v).astype(np.float32)
for t in np.arange(0, END, 1.0):
    s = sec(t)
    if s == 0 and t < 2: continue
    add(mus, kick(.36 if s >= 4 else .26), t, 1, 0)
def bass(t, m, d, v):
    f = 440 * 2 ** ((m - 69) / 12); tt = t_(d + .1); y = np.sin(2 * np.pi * f * tt) + .45 * np.sin(4 * np.pi * f * tt) + .2 * np.sin(6 * np.pi * f * tt)
    env = np.minimum(1, tt / .006) * np.where(tt < d, 1, np.exp(-(tt - d) / .05)) * (.55 + .45 * np.exp(-tt / .25)); add(mus, (y * env * v * .45).astype(np.float32), t, 1, 0)
for t in np.arange(0, END, .5):
    k = int(round(t / .5)) % 4
    if k in (0, 3) and (sec(t) > 0 or t >= 2): bass(t, ROOTM[chord_at(t)], .38, .6 if k == 0 else .42)
bass(END, 43, HOLD, .7)
N = int(DUR * SR); mus = mus[:N]
mus = S.room(mus, size=.3, mix=.1)[:N]
fade = int(.8 * SR); mus[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
mus *= .5 / max(1e-9, np.abs(mus).max())
os.makedirs(os.path.join(ROOT, 'music'), exist_ok=True)
sf.write(os.path.join(ROOT, 'music/score.wav'), mus, SR, subtype='PCM_24')
har = [{'bar': b, 't0': b * BAR, 'chord': ch, 'notes': [S.midi(p) for p in PAD[ch]], 'root': ROOTM[ch]} for b, ch in enumerate(CH)]
json.dump(har, open(os.path.join(ROOT, 'music/harmony.json'), 'w'))
print('score', mus.shape, 'peak', float(np.abs(mus).max()), 'sections', [round(x, 2) for x in SC])
print('\n'.join(S.credits(sorted({e['inst'] for e in ev}))))
