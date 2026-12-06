"""Foley for KafeKita: every on-screen action gets a sound; pitched sounds take their notes from the score's harmony.json;
camera whips get whooshes sized by the measured camera speed. Usage: foley.py <events.json> <camspeed.json> <harmony.json> <out.wav>"""
import sys, os, json
import numpy as np
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, whoosh, thump, click, step, add

ev = json.load(open(sys.argv[1]))['ev']; cam = json.load(open(sys.argv[2])); HAR = json.load(open(sys.argv[3]))
DUR = float(os.environ.get('DUR', 40)); N = int(DUR * SR); out = np.zeros((N, 2))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def note(t, deg, octv=1):
    b = max(0, min(len(HAR) - 1, int(t // 2))); ns = sorted(n % 12 + 60 for n in HAR[b]['notes']); return ns[deg % len(ns)] + 12 * (octv + deg // len(ns))
def marimba(f, d=.6, v=1.0):
    tt = t_(d); x = np.sin(2 * np.pi * f * tt) * env_exp(d, .26) + .3 * np.sin(2 * np.pi * f * 3.93 * tt) * env_exp(d, .045) + .1 * np.sin(2 * np.pi * f * 9.2 * tt) * env_exp(d, .01)
    return norm(x + hp(noise(d), 3000) * env_exp(d, .002) * .25) * v
def bell(f, d=1.2, v=1.0):
    tt = t_(d); return norm(sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .5), (2.01, .45, .3), (3.0, .25, .18), (4.2, .15, .1)])) * v
def blip(f, d=.1, v=1.0): tt = t_(d); return norm(np.sin(2 * np.pi * f * tt) * env_exp(d, .025) * (1 - np.exp(-tt / .002))) * v
def sweep(f0, f1, d=.14, v=1.0): tt = t_(d); f = f0 + (f1 - f0) * tt / d; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(d, .045)) * v
def rise(d, v=1.0, lo=300, hi=3000):
    n = noise(d); o = np.zeros_like(n)
    for i in range(0, len(n), 480):
        f = lo * (hi / lo) ** (i / len(n)); sg = bp(n[max(0, i - 2000):i + 480], f * .8, f * 1.25); o[i:i + 480] = sg[-len(o[i:i + 480]):]
    return norm(o) * (t_(d) / d) ** 1.5 * v
def fall(d=.3, v=1.0): tt = t_(d); f = 1700 * (1 - .7 * tt / d); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2) * v
def tick(v=1.0): d = .035; tt = t_(d); return norm(np.sin(2 * np.pi * 2400 * tt) * env_exp(d, .004) + hp(noise(d), 4000) * env_exp(d, .0015) * .5) * v
def slam(v=1.0, f=55):
    d = 1.1; tt = t_(d); sub = np.sin(2 * np.pi * f * tt * (1 - .2 * tt)) * env_exp(d, .2)
    return norm(sub + lp(noise(d), 500) * env_exp(d, .06) * .8 + hp(noise(d), 2500) * env_exp(d, .012) * .5 + bp(noise(d), 1500, 7000) * env_exp(d, .25) * .25) * v
def wrong(v=1.0):   # the film's one 'bad' sound: a muted low two-note fall, a semitone clash
    o = np.zeros(int(.6 * SR))
    for k, (f, s0, d) in enumerate([(174.6, 0, .16), (164.8, .14, .42)]):
        tt = t_(d); x = sum(a * np.sin(2 * np.pi * f * h * tt) for h, a in [(1, 1), (2, .5), (3, .32), (4, .18)]); x = lp(x * env_exp(d, .16 if k else .07) * (1 - np.exp(-tt / .006)), 1400)
        i = int(s0 * SR); o[i:i + len(x)] += x[:len(o) - i]
    return norm(o) * v
def whish(d=.3, v=1.0): return norm(bp(noise(d), 2000, 8000) * np.sin(np.pi * t_(d) / d) ** 2) * v
def thock(v=1.0): d = .2; tt = t_(d); return norm(np.sin(2 * np.pi * 180 * tt) * env_exp(d, .035) + lp(noise(d), 1400) * env_exp(d, .01) * .5) * v

R = np.random.default_rng(8); q16 = lambda t: round(t * 8) / 8
used = set()
def onslot(kind, t):
    k = (kind, round(t * 8))
    if k in used: return None
    used.add(k); return q16(t)
for e in sorted(ev, key=lambda e: e['t']):
    t, ty = e['t'], e['type']; pan = float(R.uniform(-.3, .3)); k = e.get('k', 0)
    if ty == 'tickdown': add(out, tick(.5), t, 1, 0)
    elif ty == 'pop': add(out, marimba(hz(note(q16(t), k % 7, 0)), .5, .25), q16(t), 1, pan); add(out, sweep(400 + 40 * (k % 7), 1300, .12, .12), t, 1, pan)
    elif ty == 'wrong': add(out, wrong(.28), t, 1, 0)
    elif ty == 'hop': add(out, whish(.12, .05), t, 1, pan); add(out, blip(hz(note(q16(t), k % 3, 1)), .08, .06), q16(t), 1, pan)
    elif ty == 'land': add(out, thump(.3 * e.get('v', 1), 105), t, 1); add(out, step(.1 * e.get('v', 1)), t, 1, pan)
    elif ty == 'drop': add(out, fall(.25, .1), t, 1)
    elif ty == 'slam': add(out, slam(.65, 52), t, 1)
    elif ty == 'scan': add(out, blip(1760, .09, .1), t, 1, .2); add(out, rise(.5, .05, 800, 5000), t, 1, .2)
    elif ty == 'badge': add(out, sweep(500, 1300, .1, .08), t, 1, .2); add(out, blip(hz(note(t, k % 3, 2)), .1, .06), q16(t), 1, .2)
    elif ty == 'nfc': add(out, blip(hz(note(t, k % 3, 2)), .14, .08), t, 1, -.2 + .2 * k); add(out, bell(hz(note(t, k % 3, 3)), .5, .05), t, 1, -.2 + .2 * k)
    elif ty == 'dot':
        if (tq := onslot('dot', t)) is not None: add(out, blip(hz(note(tq, k % 4, 2)), .08, .045), tq, 1, -.4 + k * .1)
    elif ty == 'blip': add(out, blip(hz(note(t, k % 3, 2)), .08, .07), t, 1, .2)
    elif ty == 'select': add(out, click(1.2, .2), t, 1, .2); add(out, marimba(hz(note(t, k % 3, 1)), .4, .22), t, 1, .2)
    elif ty == 'tap': add(out, click(1.0, .2), t, 1, .3)
    elif ty == 'pay': add(out, bell(hz(note(t, 0, 2)), 1.2, .22), t, 1, .3); add(out, bell(hz(note(t, 2, 2)), 1.2, .16), t + .1, 1, .3); add(out, thump(.3, 80), t, 1)
    elif ty == 'fetch': add(out, rise(.9, .05, 400, 2200), t, 1, -.2)
    elif ty == 'fly': add(out, rise(.7, .06, 600, 2500), t, 1, .3); add(out, whish(.6, .07), t, 1, .3)
    elif ty == 'banner': add(out, sweep(600, 1200, .12, .08), t, 1, .4); add(out, bell(hz(note(t, 1, 2)), .8, .08), t, 1, .3)
    elif ty == 'ding': add(out, bell(hz(note(t, 2, 2)), 1.2, .2), t, 1, .4); add(out, bell(hz(note(t, 0, 2)), 1.2, .14), t + .07, 1, .4)
    elif ty == 'cupdown': add(out, thock(.3), t, 1, 0); add(out, marimba(hz(note(t, 0, 2)), .5, .2), t, 1, 0)
    elif ty == 'titleLand': add(out, thump(.6, 75), t, 1); add(out, step(.18), t, 1); add(out, bell(hz(note(t, 0, 2)), 1.6, .16), t + .02, 1, 0); add(out, bell(hz(note(t, 2, 2)), 1.4, .1), t + .1, 1, 0)
# camera whips: one whoosh per burst of fast motion, sized by the measured speed
sp = np.array([c[1] + .25 * c[2] for c in cam]); ts = np.array([c[0] for c in cam]); i = 0
while i < len(sp):
    if sp[i] > .9:
        j = i
        while j < len(sp) and sp[j] > .5: j += 1
        a = max(0, i - 4); pk = sp[i:j].max(); d = max(.25, (j - a) / 30 + .1)
        add(out, whoosh(d, min(.7, .18 + pk * .14)), ts[a], 1, float(R.uniform(-.4, .4))); i = j + 3
    else: i += 1
out *= .9
peak = np.abs(out).max(); print('sfx peak', round(float(peak), 3))
if peak > .98: out *= .98 / peak
import wave
with wave.open(sys.argv[4], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[4])
