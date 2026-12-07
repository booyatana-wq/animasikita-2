"""Foley for "Aplikasi Kasir KafeKita": every on-screen action gets a sound, synthesized (no recordings): a pen scribbling and paper slips
(the rush), a cartoon toot for the shout, the sweep, gear pops, phone taps and typing, the scan and the NFC chime, QRIS success bells,
the order card's flight and the tablet's ding, sugar grains and the spoon's clink, the receipt printer, the glass, the sip, the title.
Pitched sounds take their notes from the score's harmony.json; camera whips get whooshes sized by the measured camera speed.
Usage: foley.py <events.json> <camspeed.json> <harmony.json> <out.wav>"""
import sys, os, json
import numpy as np
LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, noise, norm, whoosh, thump, click, step, add

ev = json.load(open(sys.argv[1]))['ev']; cam = json.load(open(sys.argv[2])); HAR = json.load(open(sys.argv[3]))
DUR = float(os.environ.get('DUR', 60)); N = int(DUR * SR); out = np.zeros((N, 2))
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
def fall(d=.3, v=1.0): tt = t_(d); f = 1700 * (1 - .7 * tt / d); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2) * v
def wrong(v=1.0):   # the one 'bad' sound: a muted low two-note fall, a semitone clash
    o = np.zeros(int(.6 * SR))
    for k, (f, s0, d) in enumerate([(174.6, 0, .16), (164.8, .14, .42)]):
        tt = t_(d); x = sum(a * np.sin(2 * np.pi * f * h * tt) for h, a in [(1, 1), (2, .5), (3, .32), (4, .18)]); x = lp(x * env_exp(d, .16 if k else .07) * (1 - np.exp(-tt / .006)), 1400)
        i = int(s0 * SR); o[i:i + len(x)] += x[:len(o) - i]
    return norm(o) * v
def whish(d=.3, v=1.0): return norm(bp(noise(d), 2000, 8000) * np.sin(np.pi * t_(d) / d) ** 2) * v
def ceramic(v=1.0, f=2350):   # glass on wood / spoon on glass: a short bright knock with a ring
    d = .35; tt = t_(d); x = sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .09), (1.53, .5, .06), (2.7, .3, .03)])
    return norm(x + lp(noise(d), 900) * env_exp(d, .006) * .8) * v
def slurp(d=.5, v=1.0):   # a sip through a straw: band noise with a rising, bubbling centre
    n = noise(d); tt = t_(d); o = np.zeros_like(n)
    for i in range(0, len(n), 240):
        f = 700 + 900 * (i / len(n)) + 250 * np.sin(i / SR * 70); sg = bp(n[max(0, i - 1200):i + 240], f * .7, f * 1.4); o[i:i + 240] = sg[-len(o[i:i + 240]):]
    return norm(o * np.sin(np.pi * tt / d) ** .7 * (1 + .5 * np.sin(2 * np.pi * 18 * tt))) * v
def scribble(d, v=1.0):   # a ballpoint on a pad: gritty strokes at ~6 per second
    tt = t_(d); strokes = np.clip(np.sin(2 * np.pi * 5.7 * tt + 1.3 * np.sin(2 * np.pi * .9 * tt)), 0, 1) ** .6
    return norm(bp(noise(d), 2500, 8000) * strokes * (.6 + .4 * np.abs(np.sin(2 * np.pi * 1.7 * tt)))) * v
def flick(v=1.0): d = .07; tt = t_(d); return norm(hp(noise(d), 1800) * env_exp(d, .015)) * v
def rustle(d, v=1.0, rng=np.random.default_rng(5)):
    tt = t_(d); am = np.abs(lp(rng.standard_normal(len(tt)), 25)); am /= am.max() + 1e-9
    return norm(bp(noise(d), 1200, 7000) * am * np.sin(np.pi * tt / d) ** .8) * v
def toot(f0, v=1.0):   # the shout: a short cartoon horn swoop (rising), soft square
    d = .32; tt = t_(d); f = f0 * (1 + .5 * np.minimum(1, tt / .12)); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * env_exp(d, .14) * np.minimum(1, tt / .01)
    return norm(lp(x, 2200)) * v
def groan(v=1.0): d = .5; tt = t_(d); f = 330 * (1 - .35 * tt / d); return norm(lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * env_exp(d, .25), 900)) * v
def scan(d, v=1.0):   # a phone camera scan: a soft rising tone with a tremolo
    tt = t_(d); f = 700 + 1500 * tt / d; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * (.6 + .4 * np.sin(2 * np.pi * 24 * tt)) * np.sin(np.pi * tt / d) ** .5) * v
def beep(f=2093, v=1.0): d = .09; tt = t_(d); return norm(np.sign(np.sin(2 * np.pi * f * tt)) * .3 * (tt < .07) + np.sin(2 * np.pi * f * tt)) * env_exp(d, .05) * v
def tick(v=1.0): d = .03; tt = t_(d); return norm(hp(noise(d), 4000) * env_exp(d, .004) + .5 * np.sin(2 * np.pi * 3200 * tt) * env_exp(d, .006)) * v
def grains(d, v=1.0, rng=np.random.default_rng(9)):   # sugar: many tiny ticks over a fine hiss
    o = np.zeros(int((d + .05) * SR))
    for _ in range(int(d * 140)):
        s = int(rng.uniform(0, d) * SR); c = click(rng.uniform(2, 4), rng.uniform(.1, .5)); o[s:s + len(c)] += c[:len(o) - s]
    tt = t_(len(o) / SR); return norm(hp(o, 3000) + .3 * bp(noise(len(o) / SR), 5000, 11000) * np.sin(np.pi * tt / tt[-1])) * v
def printer(d, v=1.0):   # a thermal receipt printer: a stepping buzz and paper hiss
    tt = t_(d); buzz = np.sign(np.sin(2 * np.pi * 140 * tt)) * (np.sin(2 * np.pi * 18 * tt) > -.3)
    env = np.minimum(1, tt / .03) * np.minimum(1, (d - tt) / .05).clip(0, 1)
    return norm((lp(buzz, 1800) * .7 + bp(noise(d), 3000, 9000) * .4) * env) * v

R = np.random.default_rng(8); q16 = lambda t: round(t * 8) / 8
for e in sorted(ev, key=lambda e: e['t']):
    t, ty = e['t'], e['type']; pan = float(R.uniform(-.3, .3)); k = e.get('k', 0); d = e.get('d', .4)
    if ty == 'room': continue   # the room tone is in mix.py
    elif ty == 'scribble': add(out, scribble(d, .05), t, 1, .2)
    elif ty == 'slip': add(out, flick(.06), t, 1, pan)
    elif ty == 'tap': add(out, tick(.05 if e.get('soft') else .09), t, 1, pan)
    elif ty == 'pop':
        if e.get('bad'): add(out, marimba(hz(note(t, k % 3, 0) - 1), .45, .2), t, 1, pan); add(out, sweep(700, 380, .12, .08), t, 1, pan)
        else: add(out, marimba(hz(note(q16(t), k % 7, 0)), .5, .24), q16(t), 1, pan); add(out, sweep(400 + 40 * (k % 7), 1300, .12, .1), t, 1, pan)
    elif ty == 'wrong': add(out, wrong(.26), t, 1, 0)
    elif ty == 'shout': add(out, toot(420 if e.get('lo') else 520, .1), t, 1, -.25)
    elif ty == 'groan': add(out, groan(.08), t, 1, .15)
    elif ty == 'sweep': add(out, whoosh(.45, .3), t, 1, .1)
    elif ty == 'paper': add(out, rustle(d, .12), t, 1, -.1)
    elif ty == 'out': add(out, whish(.18, .05), t, 1, pan)
    elif ty == 'lift': add(out, whish(.2, .04), t, 1, -.1)
    elif ty == 'scan': add(out, scan(d, .07), t, 1, -.2)
    elif ty == 'beep': add(out, beep(2093, .07), t, 1, -.2)
    elif ty == 'nfc': add(out, bell(hz(note(t, 2, 2)), .5, .1), t, 1, -.2); add(out, bell(hz(note(t, 0, 3)), .6, .08), t + .08, 1, -.2)
    elif ty == 'ui': add(out, blip(hz(note(q16(t), k % 5, 2)), .09, .06), t, 1, -.1)
    elif ty == 'type': add(out, tick(.05), t, 1, -.15)
    elif ty == 'nod': add(out, blip(hz(note(t, 1, 1)), .08, .035), t, 1, .2)
    elif ty == 'whoosh2': add(out, whoosh(d, .32), t, 1, .2); add(out, sweep(600, 1500, d * .8, .04), t, 1, .2)
    elif ty == 'ding': add(out, bell(hz(note(t, 2, 2)), 1.0, .16), t, 1, .25); add(out, bell(hz(note(t, 0, 2)), 1.0, .1), t + .07, 1, .25)
    elif ty == 'sugar': add(out, grains(d, .09 if e.get('shake') else .07), t, 1, .25)
    elif ty == 'clink': add(out, ceramic(.16, 2700), t, 1, pan)
    elif ty == 'printer': add(out, printer(d, .07), t, 1, .05)
    elif ty == 'hop': add(out, whish(.12, .05), t, 1, pan); add(out, blip(hz(note(q16(t), k % 3, 1)), .08, .05), q16(t), 1, pan)
    elif ty == 'land': add(out, thump(.28 * e.get('v', 1), 105), t, 1); add(out, step(.1 * e.get('v', 1)), t, 1, pan)
    elif ty == 'ok': add(out, bell(hz(note(t, 2, 2)), .7, .12), t, 1, .2); add(out, bell(hz(note(t, 0, 3)), .7, .08), t + .07, 1, .2)
    elif ty == 'sip': add(out, slurp(max(.3, d), .14), t, 1, 0)
    elif ty == 'glad': add(out, sweep(700, 1400, .18, .06), t, 1, 0); add(out, bell(hz(note(t, 2, 3)), .8, .08), t + .1, 1, 0)
    elif ty == 'bar': add(out, blip(hz(note(t, k % 3, 2) + 12 * (k // 3)), .07, .045), t, 1, .15)
    elif ty == 'drop': add(out, fall(.25, .08), t, 1)
    elif ty == 'titleLand': add(out, thump(.55, 75), t, 1); add(out, step(.16), t, 1); add(out, bell(hz(note(t, 0, 2)), 1.6, .14), t + .02, 1, 0)
    else: print('foley: no sound for', ty)
# camera whips: one whoosh per burst of fast motion, sized by the measured speed
sp = np.array([c[1] + .25 * c[2] for c in cam]); ts = np.array([c[0] for c in cam]); i = 0
while i < len(sp):
    if sp[i] > .9:
        j = i
        while j < len(sp) and sp[j] > .5: j += 1
        a = max(0, i - 4); pk = sp[i:j].max(); d = max(.25, (j - a) / 30 + .1)
        add(out, whoosh(d, min(.45, .12 + pk * .09)), ts[a], 1, float(R.uniform(-.4, .4))); i = j + 3
    else: i += 1
out *= .9
peak = np.abs(out).max(); print('sfx peak', round(float(peak), 3))
if peak > .98: out *= .98 / peak
import wave
with wave.open(sys.argv[4], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[4])
