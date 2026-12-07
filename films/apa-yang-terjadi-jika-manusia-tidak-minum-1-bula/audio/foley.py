"""Foley for "Apa yang terjadi jika manusia tidak minum 1 bulan": every on-screen action gets a sound (the empty cup, the calendar, the cards,
the headache, the hourglass, the stamp and the sweep, the glass sliding across, the gulps, the title);
pitched sounds take their notes from the score's harmony.json; camera whips get whooshes sized by the measured camera speed.
Usage: foley.py <events.json> <camspeed.json> <harmony.json> <out.wav>"""
import sys, os, json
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
def ceramic(v=1.0, f=2350):   # cup on saucer / glass on wood: a short bright knock with a ring
    d = .35; tt = t_(d); x = sum(a * np.sin(2 * np.pi * f * r * tt) * env_exp(d, tau) for r, a, tau in [(1, 1, .09), (1.53, .5, .06), (2.7, .3, .03)])
    return norm(x + lp(noise(d), 900) * env_exp(d, .006) * .8) * v
def slurp(d=.5, v=1.0):   # a sip: band noise with a rising, bubbling centre
    n = noise(d); tt = t_(d); o = np.zeros_like(n)
    for i in range(0, len(n), 240):
        f = 700 + 900 * (i / len(n)) + 250 * np.sin(i / SR * 70); sg = bp(n[max(0, i - 1200):i + 240], f * .7, f * 1.4); o[i:i + 240] = sg[-len(o[i:i + 240]):]
    return norm(o * np.sin(np.pi * tt / d) ** .7 * (1 + .5 * np.sin(2 * np.pi * 18 * tt))) * v
def beans(d=.3, v=1.0, rng=np.random.default_rng(3)):   # a pour of whole beans: many tiny woody clicks
    o = np.zeros(int((d + .1) * SR))
    for _ in range(int(d * 90)):
        s = int(rng.uniform(0, d) * SR); c = click(rng.uniform(.8, 1.6), rng.uniform(.2, 1)); o[s:s + len(c)] += c[:len(o) - s]
    return norm(bp(o, 900, 9000)) * v
def grind(d, v=1.0):   # hand grinder: gritty crackle at the crank rate (~2.5 turns/s)
    tt = t_(d); n = noise(d); grit = bp(n, 1500, 7000) * (np.abs(bp(noise(d), 20, 80)) * 6).clip(0, 1)
    turn = .55 + .45 * np.abs(np.sin(np.pi * 2.5 * tt)); body = lp(n, 400) * .4
    env = np.minimum(1, tt / .05) * np.minimum(1, (d - tt) / .1).clip(0, 1)
    return norm((grit + body) * turn * env) * v
def sand(d, v=1.0):   # grounds sliding: soft hiss
    tt = t_(d); return norm(bp(noise(d), 2500, 9000) * np.sin(np.pi * tt / d) ** 1.5) * v
def pour(d, v=1.0):   # a thin stream of water into a bed: trickle with bubbles
    tt = t_(d); n = noise(d); x = bp(n, 300, 2500) * .6 + bp(n, 2500, 7000) * .25
    bub = np.zeros_like(tt); rng = np.random.default_rng(11)
    for _ in range(int(d * 22)):
        s = int(rng.uniform(0, d - .05) * SR); f = rng.uniform(500, 1400); dd = .04; tb = t_(dd)
        b = np.sin(2 * np.pi * np.cumsum(f * (1 + 2 * tb / dd)) / SR) * env_exp(dd, .012); bub[s:s + len(b)] += b[:len(bub) - s]
    env = np.minimum(1, tt / .12) * np.minimum(1, (d - tt) / .2).clip(0, 1)
    return norm((x + .5 * bub) * env) * v
def steam(d, v=1.0):   # a soft hiss that breathes
    tt = t_(d); return norm(bp(noise(d), 3000, 10000) * np.sin(np.pi * tt / d) ** 2 * (.7 + .3 * np.sin(2 * np.pi * 1.3 * tt))) * v
def beep(f=2093, v=1.0): d = .09; tt = t_(d); return norm(np.sign(np.sin(2 * np.pi * f * tt)) * .3 * (tt < .07) + np.sin(2 * np.pi * f * tt)) * env_exp(d, .05) * v
def ring(d=1.0, v=1.0):   # kitchen timer: a fast trill of a small bell
    tt = t_(d); f = 2800; x = np.sin(2 * np.pi * f * tt) * (np.sin(2 * np.pi * 16 * tt) > 0) * env_exp(d, .5)
    return norm(lp(x, 6000)) * v
def shiver(v=1.0): d = .45; tt = t_(d); return norm(np.sin(2 * np.pi * (520 + 60 * np.sin(2 * np.pi * 22 * tt)) * tt) * env_exp(d, .2)) * v
def bleh(v=1.0): d = .4; tt = t_(d); f = 300 * (1 - .4 * tt / d); return norm(lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * env_exp(d, .18), 1200)) * v
def dust(v=1.0): d = .6; tt = t_(d); return norm(bp(noise(d), 600, 4000) * env_exp(d, .25) * (1 - np.exp(-tt / .02))) * v
def slosh(v=1.0): d = .4; tt = t_(d); return norm(lp(noise(d), 900) * np.sin(np.pi * tt / d) * (1 + .7 * np.sin(2 * np.pi * 7 * tt))) * v

def empty(v=1.0):   # nothing in the cup: a hollow ceramic knock and a little air
    d = .3; tt = t_(d); x = np.sin(2 * np.pi * 820 * tt) * env_exp(d, .05) + .5 * np.sin(2 * np.pi * 1310 * tt) * env_exp(d, .03)
    return norm(x + bp(noise(d), 800, 3000) * np.sin(np.pi * tt / d) ** 2 * .6) * v
def paper(d=.12, v=1.0):   # a card slapped down on wood: a soft papery crack with a low knock
    tt = t_(d); return norm(bp(noise(d), 1200, 7000) * env_exp(d, .018) + lp(noise(d), 300) * env_exp(d, .03) * .8) * v
def flick(v=1.0): d = .1; tt = t_(d); return norm(bp(noise(d), 3000, 9000) * np.sin(np.pi * tt / d) ** 2) * v
def throb(d, v=1.0):   # a headache: a slow low pulse, twice a second
    tt = t_(d); return norm(np.sin(2 * np.pi * 62 * tt) * (np.sin(np.pi * 2 * tt) ** 8) * np.minimum(1, (d - tt) / .3).clip(0, 1)) * v
def dizzy(d, v=1.0):   # a warbling, wobbling whistle
    tt = t_(d); f = 900 + 250 * np.sin(2 * np.pi * 3 * tt) + 120 * np.sin(2 * np.pi * 11 * tt)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2) * v
def tick(v=1.0): d = .05; tt = t_(d); return norm(hp(noise(d), 4000) * env_exp(d, .004) + np.sin(2 * np.pi * 3200 * tt) * env_exp(d, .006)) * v
def scrape(d, v=1.0):   # cardboard dragged on the table top
    tt = t_(d); return norm(bp(noise(d), 400, 2500) * (.6 + .4 * np.abs(np.sin(2 * np.pi * 9 * tt))) * np.sin(np.pi * tt / d) ** .6) * v
def slide(d, v=1.0):   # a glass sliding on wood: a soft rub with a faint resonant tone
    tt = t_(d); x = bp(noise(d), 600, 3500) * .7 + .25 * np.sin(2 * np.pi * 1180 * tt) * (.6 + .4 * np.sin(2 * np.pi * 7 * tt))
    return norm(x * np.minimum(1, tt / .05) * np.exp(-tt / max(.2, d * .7))) * v
def gulp(v=1.0):   # one swallow: a low, quick rising blip
    d = .16; tt = t_(d); f = 220 + 380 * tt / d; return norm(lp(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / d) ** 2, 1500)) * v

R = np.random.default_rng(8); q16 = lambda t: round(t * 8) / 8
for e in sorted(ev, key=lambda e: e['t']):
    t, ty = e['t'], e['type']; pan = float(R.uniform(-.3, .3)); k = e.get('k', 0); d = e.get('d', .4)
    if ty == 'lift': add(out, ceramic(.08, 2600), t, 1, -.1)
    elif ty == 'sip': add(out, slurp(max(.3, d), .16), t, 1, 0)
    elif ty == 'pop':
        if e.get('bad'): add(out, marimba(hz(note(t, k % 3, 0) - 1), .45, .2), t, 1, pan); add(out, sweep(700, 380, .12, .08), t, 1, pan)
        else: add(out, marimba(hz(note(q16(t), k % 7, 0)), .5, .24), q16(t), 1, pan); add(out, sweep(400 + 40 * (k % 7), 1300, .12, .1), t, 1, pan)
    elif ty == 'wrong': add(out, wrong(.26), t, 1, 0)
    elif ty == 'shiver': add(out, shiver(.1), t, 1, 0)
    elif ty == 'out': add(out, whish(.18, .05), t, 1, pan)
    elif ty == 'bleh': add(out, bleh(.09), t, 1, 0)
    elif ty == 'ring': add(out, ring(d, .1), t, 1, .35)
    elif ty == 'shrug': add(out, sweep(900, 600, .2, .06), t, 1, 0); add(out, sweep(600, 900, .2, .06), t + .2, 1, 0)
    elif ty == 'slosh': add(out, slosh(.12), t, 1, -.1)
    elif ty == 'dust': add(out, dust(.1), t, 1, -.3)
    elif ty == 'clink': add(out, ceramic(.2, 3100) if e.get('glass') else ceramic(.2), t, 1, pan)
    elif ty == 'empty': add(out, empty(.12), t, 1, .1)
    elif ty == 'flick': add(out, flick(.05), t, 1, .3)
    elif ty == 'card':   # a card lands: paper on wood, and a note that steps down as the colour darkens (the darkest one flattened)
        add(out, paper(.12, .2), t, 1, .2); add(out, marimba(hz(note(t, 3 - k, 1) - (1 if k == 3 else 0)), .5, .2), t, 1, .2)
    elif ty == 'worry': add(out, sweep(800, 560, .3, .05), t, 1, 0)
    elif ty == 'throb': add(out, throb(d, .2), t, 1, 0)
    elif ty == 'slump': add(out, sweep(700, 330, .45, .06), t, 1, 0)
    elif ty == 'dizzy': add(out, dizzy(d, .05), t, 1, -.1)
    elif ty == 'sand': add(out, sand(d, .045), t, 1, -.1)
    elif ty == 'tick': add(out, tick(.12), t, 1, -.1)
    elif ty == 'stamp': add(out, thump(.5, 90), t, 1); add(out, paper(.08, .18), t, 1); add(out, wrong(.24), t + .05, 1, 0)
    elif ty == 'swipe': add(out, whish(.22, .09), t, 1, -.3)
    elif ty == 'scrape': add(out, scrape(d, .12), t, 1, -.3)
    elif ty == 'thud': add(out, thump(.45, 80), t, 1, -.4); add(out, paper(.1, .14), t, 1, -.4)
    elif ty == 'slide': add(out, slide(d, .14), t, 1, .1)
    elif ty == 'gulp':
        for i in range(int(d / .42)): add(out, gulp(.14), t + i * .42, 1, 0)
    elif ty == 'hop': add(out, whish(.12, .05), t, 1, pan); add(out, blip(hz(note(q16(t), k % 3, 1)), .08, .05), q16(t), 1, pan)
    elif ty == 'land': add(out, thump(.28 * e.get('v', 1), 105), t, 1); add(out, step(.1 * e.get('v', 1)), t, 1, pan)
    elif ty == 'steam': add(out, steam(d, .045 if e.get('soft') else .07), t, 1, .1)
    elif ty == 'ok': add(out, bell(hz(note(t, 2, 2)), .7, .12), t, 1, .2); add(out, bell(hz(note(t, 0, 3)), .7, .08), t + .07, 1, .2)
    elif ty == 'scoop': add(out, beans(.18, .16), t, 1, -.2)
    elif ty == 'beans': add(out, beans(d, .22), t, 1, 0)
    elif ty == 'beep': add(out, beep(1568 if e.get('lo') else 2093, .07), t, 1, -.1)
    elif ty == 'grind': add(out, grind(d, .2), t, 1, .25)
    elif ty == 'grounds': add(out, sand(d, .1), t, 1, 0)
    elif ty == 'pour': add(out, pour(d, .17), t, 1, 0)
    elif ty == 'ding': s_ = .5 if e.get('soft') else 1; add(out, bell(hz(note(t, 2, 2)), 1.2, .18 * s_), t, 1, .2); add(out, bell(hz(note(t, 0, 2)), 1.2, .12 * s_), t + .07, 1, .2)
    elif ty == 'drop': add(out, fall(.25, .08), t, 1)
    elif ty == 'titleLand': add(out, thump(.55, 75), t, 1); add(out, step(.16), t, 1); add(out, bell(hz(note(t, 0, 2)), 1.6, .14), t + .02, 1, 0)
    elif ty == 'glad': add(out, sweep(700, 1400, .18, .06), t, 1, 0); add(out, bell(hz(note(t, 2, 3)), .8, .08), t + .1, 1, 0)
    else: print('foley: no sound for', ty)
# camera whips: one whoosh per burst of fast motion, sized by the measured speed
sp = np.array([c[1] + .25 * c[2] for c in cam]); ts = np.array([c[0] for c in cam]); i = 0
while i < len(sp):
    if sp[i] > .9:
        j = i
        while j < len(sp) and sp[j] > .5: j += 1
        a = max(0, i - 4); pk = sp[i:j].max(); d = max(.25, (j - a) / 30 + .1)
        add(out, whoosh(d, min(.5, .14 + pk * .1)), ts[a], 1, float(R.uniform(-.4, .4))); i = j + 3
    else: i += 1
out *= .9
peak = np.abs(out).max(); print('sfx peak', round(float(peak), 3))
if peak > .98: out *= .98 / peak
import wave
with wave.open(sys.argv[4], 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype('<i2').tobytes())
print('wrote', sys.argv[4])
