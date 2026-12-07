"""Foley for "Kenapa Petani Miskin Padahal Panen Melimpah?": every on-screen action gets a sound (sacks landing, the scale, the price board,
the truck, notes, the barn doors, items popping in), a bed of birds and breeze per scene, and a soft whoosh at each scene cut.
Pitched sounds take their notes from the score's harmony.json. Usage: foley.py <events.json> <harmony.json> <out.wav>"""
import sys, os, json
import numpy as np
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, whoosh, thump, click, step, add, creak, rumble

ev = json.load(open(sys.argv[1]))['ev']; HAR = json.load(open(sys.argv[2]))
DUR = float(os.environ.get('DUR', 60)); N = int(DUR * SR); out = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def note(t, deg, octv=1):
    b = max(0, min(len(HAR) - 1, int(t // 2))); ns = sorted(n % 12 + 60 for n in HAR[b]['notes']); return ns[deg % len(ns)] + 12 * (octv + deg // len(ns))
def marimba(f, d=.6, v=1.0):
    tt = t_(d); x = np.sin(2 * np.pi * f * tt) * env_exp(d, .26) + .3 * np.sin(2 * np.pi * f * 3.93 * tt) * env_exp(d, .045)
    return norm(x + hp(noise(d), 3000) * env_exp(d, .002) * .25) * v
def bell(f, d=1.0, v=1.0):
    tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .5), (2.01, .45, .3), (3.0, .25, .18)])) * v
def sweep(f0, f1, d=.14, v=1.0): tt = t_(d); f = f0 + (f1 - f0) * tt / d; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .045)) * v
def sackS(v=1.0):   # a full burlap sack landing: a dull low thud with a grainy rustle
    d = .35; tt = t_(d); return norm(lp(noise(d), 380) * env_exp(d, .05) * 1.4 + np.sin(2 * np.pi * (70 + 40 * np.exp(-tt / .03)) * tt) * env_exp(d, .08) + bp(noise(d), 1500, 6000) * env_exp(d, .06) * .25) * v
def clunkS(v=1.0):   # the platform scale: a metal clank and the needle's spring
    d = .5; tt = t_(d); x = sum(a * np.sin(2 * np.pi * f * tt) * env_exp(d, tau) for f, a, tau in [(410, 1, .12), (1130, .5, .06), (2650, .25, .03)])
    sp = np.sin(2 * np.pi * (180 + 60 * np.sin(2 * np.pi * 9 * tt)) * tt) * env_exp(d, .2) * .35
    return norm(x + lp(noise(d), 1200) * env_exp(d, .01) + sp) * v
def flipS(v=1.0):   # a card swings down and slaps the board
    d = .45; o = np.zeros(int(d * SR)); a = bp(noise(.3), 1500, 7000) * np.sin(np.pi * t_(.3) / .3) ** 2 * .5; o[:len(a)] += a
    s = lp(noise(.12), 2500) * env_exp(.12, .012); i = int(.3 * SR); o[i:i + len(s)] += s[:len(o) - i]; return norm(o) * v
def notesS(d=.45, v=1.0, rng=np.random.default_rng(4)):   # banknotes: crisp paper crinkles
    o = np.zeros(int((d + .05) * SR))
    for _ in range(int(d * 40)):
        s = int(rng.uniform(0, d) * SR); dd = rng.uniform(.01, .03); x = bp(noise(dd), 2500, 9000) * env_exp(dd, dd / 3); o[s:s + len(x)] += x[:len(o) - s]
    return norm(o) * v
def truckS(d, v=1.0):   # a diesel idling: low pulses at ~11 Hz with a rattle
    tt = t_(d); f = 46; x = np.sin(2 * np.pi * f * tt) + .6 * np.sin(2 * np.pi * 2 * f * tt) + .4 * lp(noise(d), 250)
    x *= .6 + .4 * np.abs(np.sin(np.pi * 11 * tt)); x += .15 * bp(noise(d), 1500, 4000) * (np.sin(2 * np.pi * 11 * tt) > .6)
    env = np.minimum(1, tt / .3) * np.minimum(1, (d - tt) / .6).clip(0, 1); return norm(x * env) * v
def birds(d, v=1.0, rng=np.random.default_rng(9)):   # far birdsong: short rising chirps in small clusters
    o = np.zeros(int(d * SR)); t = rng.uniform(0, .6)
    while t < d - .5:
        f0 = rng.uniform(2600, 4200)
        for k in range(int(rng.integers(2, 5))):
            dd = rng.uniform(.05, .09); tb = t_(dd); f = f0 * (1 + rng.uniform(.15, .4) * tb / dd)
            x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tb / dd) ** 2; s = int((t + k * .11) * SR); o[s:s + len(x)] += x[:len(o) - s]
        t += rng.uniform(.7, 1.8)
    return o / (np.abs(o).max() + 1e-9) * v
def breeze(d, v=1.0):
    tt = t_(d); x = bp(noise(d), 300, 2200) * (.6 + .4 * np.sin(2 * np.pi * .23 * tt) ** 2)
    env = np.minimum(1, tt / .8) * np.minimum(1, (d - tt) / .8).clip(0, 1); return norm(x * env) * v
def popS(t, k, v=1.0): return marimba(hz(note(t, k % 5, 0)), .5, v)

R = np.random.default_rng(8); kpop = 0
for e in sorted(ev, key=lambda e: e['t']):
    t, ty = e['t'], e['type']; pan = float(R.uniform(-.3, .3)); v = e.get('v', 1)
    if ty == 'thump': add(out, sackS(.42 * v), t, 1, pan); add(out, step(.08 * v), t, 1, pan)
    elif ty == 'clunk': add(out, clunkS(.24), t, 1, -.1)
    elif ty == 'flip': add(out, flipS(.24), t, 1, -.15); add(out, marimba(hz(note(t, 0, 0) - 1), .5, .1), t + .32, 1, 0)
    elif ty == 'notes': add(out, notesS(.5, .12 * v + .04), t, 1, .15)
    elif ty == 'truck': add(out, truckS(e.get('d', 4.0), .14), t, 1, .25)
    elif ty == 'pop': add(out, popS(t, kpop, .22), t, 1, pan); add(out, sweep(420 + 40 * (kpop % 5), 1300, .12, .08), t, 1, pan); kpop += 1
    elif ty == 'door': add(out, creak(.16), t, 1, .3)
    elif ty == 'cheer': add(out, sweep(700, 1400, .18, .07), t, 1, 0); add(out, bell(hz(note(t, 2, 2)), .9, .1), t + .1, 1, .2); add(out, bell(hz(note(t, 0, 3)), .9, .07), t + .18, 1, -.2)
    elif ty == 'cut': add(out, whoosh(.32, .07), t - .16, 1, pan)
    elif ty == 'amb':
        d = e['t1'] - t; kind = e.get('kind')
        add(out, birds(d, .05 if kind == 'field' else .035), t, 1, -.35); add(out, birds(d, .03, np.random.default_rng(int(t * 10))), t, 1, .4)
        add(out, breeze(d, .03 if kind == 'field' else .02), t, 1, 0)
    else: print('foley: no sound for', ty)
out *= .9
peak = np.abs(out).max(); print('sfx peak', round(float(peak), 3))
if peak > .98: out *= .98 / peak
import wave
with wave.open(sys.argv[3], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[3])
