"""Foley: every on-screen action gets a synthesized sound (water, clips, the ball on wood, the lamp switch, the dial, the cup, the card);
pitched sounds take their notes from the score's harmony.json; camera moves get whooshes sized by the measured camera speed.
Usage: foley.py <events.json> <camspeed.json> <harmony.json> <out.wav>"""
import sys, os, json, wave
import numpy as np
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, whoosh, thump, click, step, add

ev = json.load(open(sys.argv[1]))['ev']; cam = json.load(open(sys.argv[2])); HAR = json.load(open(sys.argv[3]))
DUR = float(os.environ.get('DUR', 30)); N = int(DUR * SR); out = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def note(t, deg, octv=1):
    b = max(0, min(len(HAR) - 1, int(t // 2))); ns = sorted(n % 12 + 60 for n in HAR[b]['notes']); return ns[deg % len(ns)] + 12 * (octv + deg // len(ns))
def marimba(f, d=.6, v=1.0):
    tt = t_(d); x = np.sin(2 * np.pi * f * tt) * env_exp(d, .26) + .3 * np.sin(2 * np.pi * f * 3.93 * tt) * env_exp(d, .045)
    return norm(x + hp(noise(d), 3000) * env_exp(d, .002) * .25) * v
def bell(f, d=1.2, v=1.0):
    tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .5), (2.01, .45, .3), (3.0, .25, .18)])) * v
def sweep(f0, f1, d=.14, v=1.0): tt = t_(d); f = f0 + (f1 - f0) * tt / d; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .045)) * v
def fall(d=.3, v=1.0): tt = t_(d); f = 1700 * (1 - .7 * tt / d); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2) * v
def whish(d=.3, v=1.0): return norm(bp(noise(d), 2000, 8000) * np.sin(np.pi * t_(d) / d) ** 2) * v
def ceramic(v=1.0, f=2350):
    d = .35; tt = t_(d); x = sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .09), (1.53, .5, .06), (2.7, .3, .03)])
    return norm(x + lp(noise(d), 900) * env_exp(d, .006) * .8) * v
def bubble(f, d=.06):
    tt = t_(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.5 * tt / d)) / SR) * env_exp(d, .016)
def water(d, v, rng):   # a swell in a bowl: low slosh with a few bubbles
    tt = t_(d); x = lp(noise(d), 700) * (1 + .6 * np.sin(2 * np.pi * 3.2 * tt)) + .2 * bp(noise(d), 1500, 4000)
    for _ in range(int(d * 8)):
        s = int(rng.uniform(0, d - .07) * SR); b = bubble(rng.uniform(350, 900)) * 1.2; x[s:s + len(b)] += b[:len(x) - s]
    return norm(x * np.sin(np.pi * tt / d) ** 1.3) * v

R = np.random.default_rng(8)
for e in sorted(ev, key=lambda e: e['t']):
    t, ty = e['t'], e['type']; k = e.get('k', 0); d = e.get('d', .4); pan = float(R.uniform(-.25, .25))
    if ty == 'pop': add(out, marimba(hz(note(t, k % 3, 1)), .5, .2), t, 1, pan); add(out, sweep(400 + 40 * k, 1300, .12, .09), t, 1, pan)
    elif ty == 'glint': add(out, bell(hz(note(t, 2, 3)), .7, .05), t, 1, .2)
    elif ty == 'water': add(out, water(d, .17 * e.get('v', 1), R), t, 1, 0)
    elif ty == 'snap': add(out, norm(click(1.3, 1.0)) * .22, t, 1, .25); add(out, marimba(hz(note(t, k, 2)), .3, .12), t + .01, 1, .25)
    elif ty == 'swish': add(out, whish(.35, .07), t, 1, -.2)
    elif ty == 'knock': add(out, thump(.25, 190), t, 1, -.3); add(out, step(.14), t, 1, -.3)
    elif ty == 'drip': add(out, norm(bubble(720, .09)) * .14 * e.get('v', 1), t, 1, .15)
    elif ty == 'hop': add(out, whish(.14, .06), t, 1, pan); add(out, sweep(500, 900, .12, .05), t, 1, pan)
    elif ty == 'land': add(out, thump(.28 * e.get('v', 1), 105), t, 1); add(out, step(.1 * e.get('v', 1)), t, 1, pan)
    elif ty == 'switch': add(out, norm(click(.7, 1.0)) * .3, t, 1, .35); add(out, norm(click(1.1, 1.0)) * .18, t + .05, 1, .35)
    elif ty == 'tick': add(out, norm(click(1.5 + .08 * k, 1.0)) * .1, t, 1, .25)
    elif ty == 'ding': add(out, bell(hz(note(t, 2, 2)), 1.2, .17), t, 1, .2); add(out, bell(hz(note(t, 0, 2)), 1.2, .11), t + .07, 1, .2)
    elif ty == 'clink': add(out, ceramic(.22), t, 1, -.25)
    elif ty == 'drop': add(out, fall(.25, .08), t, 1)
    elif ty == 'titleLand': add(out, thump(.55, 75), t, 1); add(out, step(.16), t, 1); add(out, bell(hz(note(t, 0, 2)), 1.6, .14), t + .02, 1, 0)
    elif ty == 'glad': add(out, sweep(700, 1400, .18, .06), t, 1, 0); add(out, bell(hz(note(t, 2, 2)), .8, .07), t + .1, 1, 0)
    else: print('foley: no sound for', ty)
# camera moves: one whoosh per burst of fast motion, sized by the measured speed
sp = np.array([c[1] + .25 * c[2] for c in cam]); ts = np.array([c[0] for c in cam]); i = 0
while i < len(sp):
    if sp[i] > .9:
        j = i
        while j < len(sp) and sp[j] > .5: j += 1
        a = max(0, i - 4); pk = sp[i:j].max(); d = max(.25, (j - a) / 30 + .1)
        add(out, whoosh(d, min(.4, .1 + pk * .08)), ts[a], 1, float(R.uniform(-.4, .4))); i = j + 3
    else: i += 1
out *= .9
peak = np.abs(out).max(); print('sfx peak', round(float(peak), 3))
if peak > .98: out *= .98 / peak
with wave.open(sys.argv[4], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[4])
