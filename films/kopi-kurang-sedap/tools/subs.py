"""Subtitle cues from <VO_DIR>/timeline.json, asserted against the readability rule (each held >= max(1.8 s, speech + 0.6 s)).
The picture shows each line until the next one starts (film.js); the .srt uses the same intervals.
Run: VO_DIR=vo_el python tools/subs.py <out/subs.json>"""
import json, os, sys
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(D, os.environ.get('VO_DIR', 'vo_el'), 'timeline.json'), encoding='utf-8'))
L = TL['lines']; cues = []
for i, l in enumerate(L):
    t1 = L[i + 1]['t0'] - .02 if i + 1 < len(L) else TL['dur']
    need = max(1.8, l['t1'] - l['t0'] + .6)
    assert t1 - l['t0'] >= need - 1e-6, f"{l['id']}: held {t1 - l['t0']:.2f} s, needs {need:.2f} s"
    cues.append({'t0': l['t0'], 't1': round(t1, 3), 'text': l['zh']})
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, 'out', 'subs.json')
os.makedirs(os.path.dirname(out), exist_ok=True); json.dump(cues, open(out, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print(len(cues), 'cues ok ->', out)
