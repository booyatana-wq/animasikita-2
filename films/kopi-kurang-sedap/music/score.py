"""Original score for "Kopi Kurang Sedap": minimal techno on a marimba/vibraphone grid, D dorian, 120 BPM (one bar = 2 s).
The music has its own grid and follows the picture's marks (out/events.json): a glockenspiel note for each module of the map,
a sine that glides (linear, like the coffee dot) while the dot drifts, a vibraphone chord where it lands. Each sign changes the
harmony: asam sits on a bright, open fifth; pahit drops to a dark Bb; hambar loses its bass and kick (flat). Hard stop at the
"stop" mark; the recipe starts again from ticks and rebuilds one layer per rule; the merge resolves on D major.
Run from the library root:  .venv/Scripts/python.exe films/kopi-kurang-sedap/music/score.py   (writes score.wav + stems/)"""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); FILM = os.path.dirname(HERE)
ROOT = os.path.abspath(os.path.join(FILM, '../..')); sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, lp, hp, noise
EV = json.load(open(os.path.join(FILM, 'out', 'events.json')))
DUR = EV['dur']; N = int((DUR + .5) * SR)
MK = {e['name']: e['t'] for e in EV['ev'] if e['type'] == 'mark'}
GLIDES = [(e['t'], e['t'] + e['d']) for e in EV['ev'] if e['type'] == 'glide']
BLOCKS = [e for e in EV['ev'] if e['type'] == 'block' and e['t'] < MK['dot']]
S.seed(7); rng = np.random.default_rng(7)
st = {k: np.zeros((N, 2), np.float32) for k in ['drums', 'bass', 'mallet', 'glock', 'sine', 'vibe']}
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR
BEAT, BAR = .5, 2.0

# ---- drums: synthesized kick, sampled hat and clap
def kick(t0, g=1.0):
    d = .34; t = tt(d); f = 48 + 100 * np.exp(-t / .03); ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t / .13) + .2 * hp(noise(d), 2500) * np.exp(-t / .004) + .1 * np.sin(2 * ph) * np.exp(-t / .05)
    y *= np.minimum(1, t / .0015); add(st['drums'], y.astype(np.float32), t0, .8 * g, 0)
def hat(t0, vel=.4, g=.3): add(st['drums'], S.hit('hihat', 'closed', vel), t0, g, .2)
def clap(t0, vel=.55, g=.4): add(st['drums'], S.hit('claps', 'solo', vel), t0, g, -.1)
def groove(a, b, kicks=True, claps=True, hats=True):
    t0 = np.ceil(a / BEAT - 1e-6) * BEAT
    while t0 < b - 1e-6:
        k = int(round(t0 / BEAT)) % 4
        if kicks: kick(t0, 1.0 if k % 2 == 0 else .8)
        if hats: hat(t0 + .25, .5 if k % 2 else .35)
        if claps and k % 2 == 1: clap(t0)
        t0 += BEAT

# ---- bass: sine with harmonics so it speaks on phone speakers
def bass(t0, m, d, g=1.0):
    f = hz(m); t = tt(d + .12); y = np.sin(2 * np.pi * f * t) + .45 * np.sin(2 * np.pi * 2 * f * t) + .2 * np.sin(2 * np.pi * 3 * f * t)
    env = np.minimum(1, t / .006) * np.where(t < d, 1, np.exp(-(t - d) / .05)) * (.6 + .4 * np.exp(-t / .3)); add(st['bass'], (y * env * .45).astype(np.float32), t0, g, 0)
def bassline(a, b, root):
    t0 = np.ceil(a / .25 - 1e-6) * .25
    while t0 < b - 1e-6:
        i = int(round(t0 / .25)) % 8
        if i not in (2, 6): bass(t0, root + (12 if i == 7 else 0), .2, .8 if i % 2 == 0 else .6)
        t0 += .25

# ---- mallets: a two-bar marimba ostinato; its root follows the sign
def ostinato(a, b, notes, g=.7):
    t0 = np.ceil(a / .25 - 1e-6) * .25; i = 0
    while t0 < b - 1e-6:
        k = int(round(t0 / .25)) % 16
        if k in (0, 3, 6, 8, 10, 13): add(st['mallet'], S.note('marimba', notes[i % len(notes)], .5, .65 + .1 * (k == 0)), t0, g, -.15 + .1 * (i % 3)); i += 1
        t0 += .25
def chord(t0, ms, d=2.5, g=.8, vel=.55):
    for j, m in enumerate(ms): add(st['vibe'], S.note('vibraphone', m, d, vel), t0, g, -.25 + .5 * j / max(1, len(ms) - 1))

# 0 - grid: the pull-out climbs in four steps (ticks + rising marimba), the numeral lands on a kick
for i, t0 in enumerate([1.0, 1.5, 2.0, 2.5]):
    hat(t0, .4 + .08 * i, .4); add(st['mallet'], S.note('marimba', [62, 65, 67, 69][i], .6, .7), t0, .8, -.2 + .13 * i)
kick(3.0); add(st['mallet'], S.note('marimba', 50, 1.4, .75), 3.0, .9, 0)
for t0 in np.arange(3.0, MK['grid'], .25): hat(t0, .3, .2)
# the map: one glockenspiel note per module, centre first, rising outward (D dorian)
for e in BLOCKS:
    ring = [74] if e['t'] == MK['grid'] else ([77, 79, 81, 84] if e['t'] < MK['grid'] + .3 else [86, 88, 89, 91])
    for j, m in enumerate(ring): add(st['glock'], S.note('glockenspiel', m, 1.2, .45), e['t'] + .03 * j, .5, -.3 + .2 * j)
groove(MK['grid'], MK['sign0'], claps=False); bassline(6.0, MK['sign0'], 38)
ostinato(6.0, MK['sign0'], [62, 69, 65, 72, 69, 65])

# the three signs: asam (bright, open D/A), pahit (dark, Bb), hambar (flat: no kick, no bass, one muted note)
SIGNS = [('sign0', 'land0', 'sign1', 38, [62, 69, 74, 76, 69, 74], [62, 69, 76, 81]),
         ('sign1', 'land1', 'sign2', 34, [58, 65, 62, 70, 65, 62], [46, 58, 65, 69]),
         ('sign2', 'land2', 'stop', None, [62], [62, 67, 72])]
for k, (a, land, b, root, ost, ch) in enumerate(SIGNS):
    A, L, B = MK[a], MK[land], MK[b]
    if root is not None:
        groove(A, B, claps=k == 0 or A + 4 < B); bassline(A, B, root); ostinato(L, B, ost)
    else:
        groove(A, B, kicks=False, claps=False)
        for t0 in np.arange(np.ceil(L / BAR) * BAR, B, BAR): add(st['mallet'], S.note('marimba', 62, .3, .45), t0, .55, 0)
    chord(L, ch, 3.0 if root is not None else 2.0, .7 if root is not None else .45)
# the dot glides: a sine whose pitch moves linearly between notes, the exception sings
def glide(a, b, m0, m1, g=.12):
    t = tt(b - a); u = t / (b - a); ph = 2 * np.pi * np.cumsum(hz(m0 + (m1 - m0) * u)) / SR; y = np.sin(ph) + .12 * np.sin(2 * ph)
    env = np.minimum(1, t / .08) * np.minimum(1, (b - a - t) / .04); add(st['sine'], (y * env * g).astype(np.float32), a, 1.0, .15)
for (a, b), (m0, m1) in zip(GLIDES, [(86, 74), (74, 86), (86, 79)]): glide(a, b, m0, m1)

# ---- hard stop, then the recipe rebuilds one layer per rule
R0, R1, R2, MG = MK['rule0'], MK['rule1'], MK['rule2'], MK['merge']
for t0 in np.arange(MK['rec'], R0, .5): hat(t0, .3, .22)
add(st['mallet'], S.note('marimba', 62, 1.0, .7), MK['rec'], .9, 0)
for i, r in enumerate((R0, R1, R2)):     # each rule: a stamp chord that climbs a step towards home (D major)
    chord(r, [[62, 69], [64, 69, 73], [66, 69, 74]][i], 2.0, .75, .6)
    add(st['glock'], S.note('glockenspiel', [81, 85, 86][i], 1.2, .5), r + .1, .55, .2)
for t0 in np.arange(R0, R1, .25): hat(t0, .3 + .1 * ((t0 * 4) % 2), .22)
groove(R1, MG, claps=False); bassline(R1, MG, 38)
groove(R2, MG, kicks=False, hats=False); ostinato(R2, MG, [62, 66, 69, 74, 69, 66])
# the merge: D major, full groove for two bars, the glock arpeggio on the cell cut, a last chord on the word
kick(MG, 1.1); chord(MG, [50, 62, 66, 69, 74], 3.0, .85, .65)
groove(MG, MK['word'], claps=True); bassline(MG, MK['word'], 38); ostinato(MG, MK['word'], [74, 69, 66, 62, 74, 69])
for j, m in enumerate([74, 78, 81, 86]): add(st['glock'], S.note('glockenspiel', m, 1.2, .45), MK['cut'] + .125 * j, .5, -.3 + .2 * j)
kick(MK['word'], 1.0); chord(MK['word'], [50, 57, 62, 66, 69, 74, 78], DUR - MK['word'] + .4, .9, .6)
bass(MK['word'], 38, 1.6, .9)

# ---- gates: everything cuts dead at the stop (a 10 ms fall), comes back with the recipe; the last chord rings out to the end
def gate(spans, fall=.01):
    g = np.zeros(N, np.float32)
    for a, b in spans:
        i0, i1 = int(a * SR), int(b * SR); g[i0:i1] = 1; f = int(fall * SR); g[max(i0, i1 - f):i1] = np.linspace(1, 0, min(f, i1 - i0))
    return g
rg = gate([(0, MK['stop']), (MK['rec'] - .01, DUR - .05)])
for k in st: st[k] *= rg[:, None]
tl = np.arange(N) / SR; fade = np.clip((DUR - .05 - tl) / 1.2, 0, 1).astype(np.float32); fade[tl < DUR - 1.25] = 1
for k in st: st[k] *= fade[:, None]
st['drums'] *= .9; st['mallet'] *= .8; st['glock'] *= .7

mix = sum(st.values()); g = .85 / np.abs(mix).max()
for k in st: st[k] *= g
mix = limit(mix * g, .9)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR, subtype='PCM_24')
for k, v in st.items(): sf.write(os.path.join(HERE, 'stems', k + '.wav'), v, SR, subtype='PCM_24')
rms = lambda a, b: round(float(20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)), 1)
print({f'{a}-{b}': rms(a, b) for a, b in [(0, 4), (4, 9), (9, 17.5), (17.5, 25.4), (25.4, 30.5), (30.6, 31), (31, 34.6), (34.6, 40), (40, 43), (43, 45)]})
print('peak', round(float(20 * np.log10(np.abs(mix).max())), 2))
print('\n'.join(S.credits(['marimba', 'vibraphone', 'glockenspiel', 'hihat', 'claps'])))
