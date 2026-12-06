"""Narration coverage: how much of a film's runtime the voice-over covers, against the duration tier (DIRECTOR.md §4,
"Narration density & duration"). Python standard library only.

Run from anywhere:  python tools/narration_coverage.py <film_dir> [vo_dir]      (vo_dir default: vo, relative to film_dir)
                    python tools/narration_coverage.py films/kafekita vo_el --dur 40

Reads   <film_dir>/<vo_dir>/timeline.json: {"lines": [{"t0": s, "t1": s, ...}, ...]} (or a bare list of such lines)
Film duration, first found: --dur; <film_dir>/out/events.json "dur"; the newest <film_dir>/out/mix*.wav; "dur" in timeline.json.
coverage = length of the union of the [t0, t1] intervals / film duration.

Tiers:  T1 <= 60 s   coverage >= 85 %, silent gaps <= 1.5 s, every scene narrated
        T2 <= 120 s  coverage >= 75 %, every scene narrated but one beat scene <= 3 s
        T3 > 120 s   coverage >= 60 %, total silence <= 25 %
Only the coverage decides PASS/WARN; the gaps are reported for the reader (scenes can't be seen from a timeline).

Env:  NARR_MIN=70 (or 0.7)  replaces the tier's threshold (a style whose STYLE.md declares narration: sparse or silent)
      NARR_STRICT=1         exit 1 when the coverage is below the threshold (or can't be measured); otherwise always exit 0
"""
import sys, os, json, glob, struct, argparse

TIERS = [(60, 'T1', 85.0, 1.5), (120, 'T2', 75.0, None), (float('inf'), 'T3', 60.0, None)]   # (max dur, name, min coverage %, max gap s)


def wav_seconds(path):
    """Duration of a RIFF/WAVE file from its fmt and data chunks (PCM or float, which the wave module can't open)"""
    with open(path, 'rb') as f:
        head = f.read(12)
        if len(head) < 12 or head[:4] != b'RIFF' or head[8:12] != b'WAVE': return None
        rate = data = None
        while True:
            ch = f.read(8)
            if len(ch) < 8: break
            cid, size = ch[:4], struct.unpack('<I', ch[4:])[0]
            if cid == b'fmt ': rate = struct.unpack('<HHII', f.read(12))[3]; f.seek(size - 12 + (size & 1), 1)      # bytes per second
            elif cid == b'data': data = size; break
            else: f.seek(size + (size & 1), 1)
    return data / rate if rate and data else None


def film_duration(film, tl, given):
    if given: return given, '--dur'
    ev = os.path.join(film, 'out', 'events.json')
    if os.path.exists(ev):
        try:
            d = json.load(open(ev, encoding='utf-8')).get('dur')
            if d: return float(d), 'out/events.json'
        except (ValueError, AttributeError): pass
    mixes = sorted(glob.glob(os.path.join(film, 'out', 'mix*.wav')), key=os.path.getmtime)
    for m in reversed(mixes):
        d = wav_seconds(m)
        if d: return d, os.path.relpath(m, film).replace('\\', '/')
    if isinstance(tl, dict) and tl.get('dur'): return float(tl['dur']), 'timeline.json'
    return None, None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('film'); ap.add_argument('vo', nargs='?', default='vo')
    ap.add_argument('--dur', type=float, default=None, help='film duration in seconds (otherwise read from the film)')
    a = ap.parse_args()
    strict = os.environ.get('NARR_STRICT') == '1'

    def give_up(msg):
        print(f'narration_coverage: {"FAIL" if strict else "WARN"}: {msg}')
        sys.exit(1 if strict else 0)

    tlp = os.path.join(a.film, a.vo, 'timeline.json')
    try: tl = json.load(open(tlp, encoding='utf-8'))
    except (OSError, ValueError) as e: give_up(f'cannot read {tlp}: {e}')
    lines = tl.get('lines', []) if isinstance(tl, dict) else tl
    iv = sorted((float(l['t0']), float(l['t1'])) for l in lines if isinstance(l, dict) and 't0' in l and 't1' in l and float(l['t1']) > float(l['t0']))
    dur, src = film_duration(a.film, tl, a.dur)
    if not dur: give_up('film duration unknown: no out/events.json, out/mix*.wav or "dur" in timeline.json; pass --dur')

    merged = []                                                    # union of the speech intervals, clipped to the film
    for t0, t1 in iv:
        t0, t1 = max(0.0, t0), min(dur, t1)
        if t1 <= t0: continue
        if merged and t0 <= merged[-1][1]: merged[-1][1] = max(merged[-1][1], t1)
        else: merged.append([t0, t1])
    spoken = sum(t1 - t0 for t0, t1 in merged); cov = 100 * spoken / dur
    _, tier, need, gap_max = next(t for t in TIERS if dur <= t[0])
    src_need = f'tier {tier}'
    if os.environ.get('NARR_MIN'):
        try: v = float(os.environ['NARR_MIN']); need = v * 100 if v <= 1 else v; src_need = 'NARR_MIN'
        except ValueError: give_up(f"NARR_MIN must be a percentage (70) or a fraction (0.7), got {os.environ['NARR_MIN']!r}")
    ok = cov >= need

    gaps = [(b[0] - a_[1], a_[1], b[0]) for a_, b in zip(merged, merged[1:])]
    head = merged[0][0] if merged else dur; tail = dur - merged[-1][1] if merged else dur
    chars = sum(len(str(l.get('zh', l.get('text', '')))) for l in lines if isinstance(l, dict))
    print(f'narration_coverage: {os.path.normpath(a.film)} ({a.vo}/timeline.json)')
    print(f'  film duration   {dur:6.2f} s   (from {src})')
    print(f'  narration       {spoken:6.2f} s   ({len(iv)} lines' + (f', {chars} chars, {chars / spoken:.1f} chars/s spoken)' if spoken and chars else ')'))
    print(f'  coverage        {cov:6.1f} %   tier {tier} ({dur:.0f} s), threshold {need:.0f} % ({src_need})')
    if gaps:
        g, g0, g1 = max(gaps)
        lim = f', tier {tier} limit {gap_max} s: {"over" if g > gap_max else "ok"}' if gap_max else ''
        print(f'  longest gap     {g:6.2f} s   between lines, {g0:.2f}-{g1:.2f} s{lim}')
        over = [x for x in gaps if gap_max and x[0] > gap_max]
        if over: print('  gaps over limit ' + ', '.join(f'{x[1]:.1f}-{x[2]:.1f} s ({x[0]:.1f})' for x in over))
    print(f'  no narration    {head:6.2f} s before the first line, {tail:.2f} s after the last')
    print(f'  result          {"PASS" if ok else ("FAIL" if strict else "WARN")}: coverage {cov:.1f} % ' + ('>=' if ok else '<') + f' {need:.0f} %'
          + ('' if ok else f'; needs about {(need / 100 * dur - spoken):.1f} s more narration'))
    sys.exit(1 if strict and not ok else 0)


if __name__ == '__main__':
    main()
