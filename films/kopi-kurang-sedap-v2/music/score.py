"""Original score for "Kopi Kurang Sedap" v2: a small West-Coast cool-jazz combo at 120 BPM (bar = 2 s), swung eighths.
Vibraphone comping and one chord per sign and per step, a pizzicato walking bass, brushes and a ride-like hat, flute answers,
a muted trumpet for the bitter sign, celesta-like glockenspiel ticks for the scale. Each sign stumbles: asam a bright #11 cluster,
pahit a dark low minor with muted trumpet, hambar loses its bass and keeps one dry note. Everything stops dead for the beat before
the pour (the "hush" mark to the "pour" mark); the combo comes back a whole step up (F → G) and the ending replays the three step
chords before the last one rings under the iris-out. Marks come from the picture (out/events.json).
Run from the library root:  .venv/Scripts/python.exe films/kopi-kurang-sedap-v2/music/score.py   (writes score.wav + stems/)"""
import sys, os, json
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); FILM = os.path.dirname(HERE)
ROOT = os.path.abspath(os.path.join(FILM, '../..')); sys.path.insert(0, ROOT)
from core.audio import sampler as S
from core.audio.sfx import SR, add, limit, lp, hp, bp, noise
EV = json.load(open(os.path.join(FILM, 'out', 'events.json')))
DUR = EV['dur']; N = int((DUR + .5) * SR)
MK = {e['name']: e['t'] for e in EV['ev'] if e['type'] == 'mark'}
POPS = [e['t'] for e in EV['ev'] if e['type'] == 'pop']
S.seed(11); rng = np.random.default_rng(11)
st = {k: np.zeros((N, 2), np.float32) for k in ['drums', 'bass', 'vibe', 'flute', 'horn', 'glock']}
tt = lambda d: np.arange(int(d * SR)) / SR
BEAT, BAR, SW = .5, 2.0, .62          # swing: the off-beat eighth lands at 62 % of the beat

# ---- harmony: (start, chord tones as midi, bass root) per section; F major, then G for the payoff
F = {'Fmaj7': [53, 57, 60, 64], 'Gm7': [55, 58, 62, 65], 'C7': [48, 52, 55, 58], 'Fmaj7#11': [65, 69, 71, 76], 'Bbm6': [46, 53, 58, 61],
     'Dm9': [50, 53, 57, 60, 64], 'F69': [53, 57, 62, 67], 'Bbmaj7': [46, 50, 53, 57], 'Cmaj7': [48, 52, 55, 59], 'G69': [55, 59, 64, 69],
     'Am7': [57, 60, 64, 67], 'D7': [50, 54, 57, 60], 'Gmaj9': [55, 59, 62, 66, 69]}
PLAN = [(0.0, 'Fmaj7'), (1.0, 'Gm7'), (2.0, 'C7'), (MK['sign0'], 'Fmaj7'), (MK['sign1'], 'Bbm6'), (MK['sign2'], 'Dm9'),
        (MK['habit'], 'F69'), (MK['step0'], 'Bbmaj7'), (MK['step1'], 'Cmaj7'), (MK['pour'], 'G69'), (MK['siap'], 'Gmaj9')]
def chord_at(t):
    c = PLAN[0][1]
    for a, n in PLAN:
        if t >= a: c = n
    return F[c]

# ---- drums: brushes (filtered noise swish on 2 and 4, a soft stir), ride-like closed hat on swung eighths
def brush(t0, g=1.0, d=.22):
    t = tt(d); y = bp(noise(d), 1800, 7000) * np.sin(np.pi * np.minimum(1, t / d)) ** .6 * np.exp(-t / .12)
    add(st['drums'], (y * .5 * g).astype(np.float32), t0, 1.0, .15)
def ride(t0, vel=.35, g=.22): add(st['drums'], S.hit('hihat', 'closed', vel), t0, g, -.25)
def kickj(t0, g=.6):
    d = .25; t = tt(d); f = 55 + 60 * np.exp(-t / .02); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .1)
    add(st['drums'], (y * g).astype(np.float32), t0, .6, 0)
def comp_drums(a, b, half=False):
    t0 = np.ceil(a / BEAT - 1e-6) * BEAT
    while t0 < b - 1e-6:
        k = int(round(t0 / BEAT)) % 4
        ride(t0, .38 if k % 2 == 0 else .3); ride(t0 + BEAT * SW, .25, .16)
        if (k % 2 == 1) and not (half and k == 1): brush(t0, .9)
        if k == 0 and not half: kickj(t0, .35)
        t0 += BEAT

# ---- walking bass: a chord tone on each beat, chromatic approach into the next bar
def pluck(t0, m, d=.45, vel=.75, g=.9): add(st['bass'], S.note('jazz_bass', m, d, vel), t0, g, 0)
def walk(a, b, half=False):
    t0 = np.ceil(a / BEAT - 1e-6) * BEAT; i = 0
    while t0 < b - 1e-6:
        k = int(round(t0 / BEAT)) % 4
        if half and k % 2: t0 += BEAT; continue
        c = chord_at(t0 + .01); root = c[0] - 12 if c[0] > 45 else c[0]
        nxt = chord_at(t0 + BEAT * (4 - k) + .01); nroot = nxt[0] - 12 if nxt[0] > 45 else nxt[0]
        m = [root, root + (c[1] - c[0]), root + (c[2] - c[0]), nroot - 1][k] if not half else [root, 0, root + 7, 0][k]
        pluck(t0, m, .9 if half else .45, .8 if k == 0 else .65); t0 += BEAT; i += 1

# ---- vibraphone: comping on the "and" of 2 and on 4, a full chord on every section mark
def vchord(t0, ms, d=1.2, vel=.5, g=.8):
    for j, m in enumerate(ms): add(st['vibe'], S.note('vibraphone', m + 12 if m < 55 else m, d, vel), t0 + .012 * j, g, -.3 + .6 * j / max(1, len(ms) - 1))
def comp(a, b):
    t0 = np.ceil(a / BAR - 1e-6) * BAR
    while t0 < b - 1e-6:
        for off in (BEAT + BEAT * SW, 3 * BEAT):
            if a <= t0 + off < b: vchord(t0 + off, chord_at(t0 + off + .01), .4, .38, .55)
        t0 += BAR

# 0 → sign0: a pickup, the bass enters on the sip, a sour cluster on the face
vchord(0.05, [65, 69, 72, 76], 1.0, .45, .7); walk(1.0, MK['sign0']); comp_drums(1.0, MK['sign0'])
vchord(1.8, [66, 67, 71, 72], .7, .55, .8)                                     # the face: a crunched cluster
# the signs: a groove, the face chord on each face beat, a flute answer on each call-out pop
walk(MK['sign0'], MK['sign2']); comp_drums(MK['sign0'], MK['habit']); comp(MK['sign0'], MK['sign2'])
vchord(MK['face0'], F['Fmaj7#11'], 1.4, .6, .9)
vchord(MK['face1'], [46, 53, 58, 61], 1.8, .55, .9)
for j, m in enumerate([58, 61, 60, 58]): add(st['horn'], S.note('trumpet_mute', m, .45, .6), MK['face1'] + .25 + j * .25, .8, .2)
add(st['vibe'], S.note('vibraphone', 62, .3, .4), MK['face2'], .6, 0)           # hambar: one dry note, no bass under it
comp(MK['sign2'], MK['habit'])
MEL = [[72, 74, 77], [70, 68, 65], [69, 69]]
for p in POPS:
    if MK['sign0'] <= p < MK['habit']:
        n = 0 if p < MK['sign1'] else 1 if p < MK['sign2'] else 2
        for j, m in enumerate(MEL[n]): add(st['flute'], S.note('flute', m, .3, .55), p + j * .125, .6, .25)
# the habit: a glissando up on the page, the stamp on a chord, half-time feel
for j, m in enumerate(range(65, 89, 2)): add(st['vibe'], S.note('vibraphone', m, .4, .35), MK['habit'] + j * .03, .45, -.4 + j * .07)
vchord(MK['habit'] + .55, F['F69'], 2.0, .6, .9); walk(MK['habit'], MK['step0'], half=True); comp_drums(MK['habit'], MK['step0'], half=True)
# step 1 and 2: the groove back, one chord per step, glock ticks while the scale counts, snaps under the crank
for k in ('step0', 'step1'): vchord(MK[k], F['Bbmaj7' if k == 'step0' else 'Cmaj7'], 1.8, .6, .9)
walk(MK['step0'], MK['hush']); comp_drums(MK['step0'], MK['hush']); comp(MK['step0'], MK['hush'])
for e in EV['ev']:
    if e['type'] == 'beans':
        for j, t0 in enumerate(np.arange(e['t'], e['t'] + e['d'], .25)): add(st['glock'], S.note('glockenspiel', 84 + (j % 4) * 2, .5, .35), t0, .4, .3)
    if e['type'] == 'crank': add(st['drums'], S.hit('claps', 'solo', .3), e['t'], .18, .3)
add(st['flute'], S.note('flute', 77, .8, .55), MK['ratio'], .6, .2)
# the hush: nothing; then the pour, a step up (G)
P = MK['pour']
vchord(P, F['G69'], 2.0, .6, .9); walk(P, MK['siap']); comp_drums(P, MK['siap']); comp(P, MK['siap'])
for j, m in enumerate([74, 76, 79, 81, 79, 76, 74]): add(st['flute'], S.note('flute', m, .45, .6), P + .5 + j * .375, .6, .2)
# the ending: the three step chords in a row, then the last chord with a tremolo under the iris
for j, c in enumerate(['Bbmaj7', 'Cmaj7', 'G69']): vchord(MK['siap'] + .25 + j * .5, F[c], .6, .5, .75)
walk(MK['siap'], MK['end'] - .5); comp_drums(MK['siap'], MK['end'] - .5)
E0 = MK['kicker']
for j in range(int((DUR - E0) / .125)): vchord(E0 + j * .125, F['Gmaj9'], .2, .32 + .1 * (j % 2), .45)
pluck(E0, 43, 1.8, .8, 1.0); brush(DUR - .9, 1.2, .6)

# ---- the hush: every stem cut (10 ms) from the hush mark to the pour; a soft fade on the last 0.4 s
g = np.ones(N, np.float32); i0, i1 = int(MK['hush'] * SR), int(P * SR); f = int(.01 * SR)
g[i0:i1] = 0; g[max(0, i0 - f):i0] = np.linspace(1, 0, f)
tl = np.arange(N) / SR; g *= np.clip((DUR - tl) / .4, 0, 1).astype(np.float32)
for k in st: st[k] *= g[:, None]
st['drums'] *= .85; st['glock'] *= .6; st['flute'] *= .75; st['horn'] *= .8

mix = sum(st.values()); gg = .85 / np.abs(mix).max()
for k in st: st[k] *= gg
mix = limit(mix * gg, .9)
os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'score.wav'), mix, SR, subtype='PCM_24')
for k, v in st.items(): sf.write(os.path.join(HERE, 'stems', k + '.wav'), v, SR, subtype='PCM_24')
rms = lambda a, b: round(float(20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)), 1)
marks = [0, MK['sign0'], MK['sign1'], MK['sign2'], MK['habit'], MK['step0'], MK['step1'], MK['hush'], P, MK['siap'], DUR]
print({f'{a:.1f}-{b:.1f}': rms(a, b) for a, b in zip(marks, marks[1:])})
print('peak', round(float(20 * np.log10(np.abs(mix).max())), 2))
print('\n'.join(S.credits(['vibraphone', 'jazz_bass', 'flute', 'trumpet_mute', 'glockenspiel', 'hihat', 'claps'])))
