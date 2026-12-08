"""Narration coverage: how much of a film's runtime the voice-over covers, against the duration tier (DIRECTOR.md §4,
"Narration density & duration"). Python standard library only.

Run from anywhere:  python tools/narration_coverage.py <film_dir> [vo_dir]      (vo_dir default: vo, relative to film_dir)
                    python tools/narration_coverage.py films/kafekita vo_el --dur 40

Reads   <film_dir>/<vo_dir>/timeline.json: {"lines": [{"id", "t0": s, "t1": s, "slot"?: [s, s]}, ...]} (or a bare list of such lines)
        <film_dir>/<vo_dir>/<id>.wav: the voice actually generated for each line (its length from the WAV header)
Film duration, first found: --dur; <film_dir>/out/events.json "dur"; the newest <film_dir>/out/mix*.wav; "dur" in timeline.json.
A line lasts its WAV's length from its t0 (t1 - t0 when there is no WAV); a timeline whose t1 disagrees with the WAV is reported stale.
coverage = length of the union of those intervals / film duration.

Sync (voice vs picture): each line's WAV length against its visual slot. The slot is the line's "slot" in timeline.json (a film's
timeline script writes it from the scene anchors of its shots); without it, from the line's t0 to the next line's t0 (the last line:
to the end of the film). delta = voice - slot.
        delta >  +SYNC_MAX  ERROR: the voice runs past its picture into the next one
        delta <  -SYNC_MAX  WARN:  the picture holds that long with this line already over
        SYNC_MAX defaults to 1.5 s.

Tiers:  T1 <= 60 s   coverage >= 85 %, silent gaps <= 1.5 s, every scene narrated
        T2 <= 120 s  coverage >= 75 %, every scene narrated but one beat scene <= 3 s
        T3 > 120 s   coverage >= 60 %, total silence <= 25 %
Only the coverage decides PASS/WARN; the gaps are reported for the reader (scenes can't be seen from a timeline).

Env:  NARR_MIN=70 (or 0.7)  replaces the tier's threshold (a style whose STYLE.md declares narration: sparse or silent)
      NARR_STRICT=1         exit 1 when the coverage is below the threshold (or can't be measured)
      SYNC_MAX=1.5          the largest |delta| between a line's voice and its visual slot, in seconds
      SYNC_STRICT           unset: exit 1 on a sync ERROR only; 1: also on a sync WARN; 0: never for sync (report only)
Exit 0 otherwise.
"""
import sys, os, json, glob, struct, argparse

TIERS = [(60, 'T1', 85.0, 1.5), (120, 'T2', 75.0, None), (float('inf'), 'T3', 60.0, None)]   # (max dur, name, min coverage %, max gap s)


def wav_seconds(path):
    """Duration of a RIFF/WAVE file from its fmt and data chunks (PCM or float, which the wave module can't open).
    A data size of 0 or 0xFFFFFFFF (ffmpeg writing to a pipe, an interrupted write) or past the end of the file is replaced by the bytes
    actually there. None when the file is missing or not a WAVE."""
    try:
        with open(path, 'rb') as f:
            total = os.fstat(f.fileno()).st_size
            head = f.read(12)
            if len(head) < 12 or head[:4] != b'RIFF' or head[8:12] != b'WAVE': return None
            rate = data = None
            while True:
                ch = f.read(8)
                if len(ch) < 8: break
                cid, size = ch[:4], struct.unpack('<I', ch[4:])[0]
                if cid == b'fmt ':
                    fmt = f.read(12)
                    if len(fmt) < 12: return None
                    rate = struct.unpack('<HHII', fmt)[3]; f.seek(size - 12 + (size & 1), 1)      # bytes per second
                elif cid == b'data':
                    left = total - f.tell(); data = size if 0 < size <= left else left; break
                else: f.seek(size + (size & 1), 1)
    except OSError: return None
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
    try: sync_max = float(os.environ.get('SYNC_MAX') or 1.5)
    except ValueError: give_up(f"SYNC_MAX must be seconds (1.5), got {os.environ['SYNC_MAX']!r}")
    sync_strict = os.environ.get('SYNC_STRICT', '')
    # each line as voiced: its start on the film clock, and its length from its own WAV (the timeline's t1 - t0 when there is none)
    rows = []
    for l in lines:
        if not (isinstance(l, dict) and 't0' in l and 't1' in l): continue
        t0, t1, lid = float(l['t0']), float(l['t1']), str(l.get('id', ''))
        w = wav_seconds(os.path.join(a.film, a.vo, lid + '.wav')) if lid else None
        rows.append({'id': lid or '?', 't0': t0, 'tl': t1 - t0, 'wav': w, 'len': w if w is not None else t1 - t0, 'slot': l.get('slot')})
    rows.sort(key=lambda r: r['t0'])
    iv = [(r['t0'], r['t0'] + r['len']) for r in rows if r['len'] > 0]
    stale = [r for r in rows if r['wav'] is not None and abs(r['wav'] - r['tl']) > .05]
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
    nwav = sum(r['wav'] is not None for r in rows)
    print(f'  narration       {spoken:6.2f} s   ({len(iv)} lines' + (f', {chars} chars, {chars / spoken:.1f} chars/s spoken)' if spoken and chars else ')')
          + f'; lengths from {nwav} WAV{"s" if nwav != 1 else ""}' + (f', {len(rows) - nwav} from the timeline' if nwav < len(rows) else ''))
    for r in stale: print(f"  stale timeline  {r['id']}: timeline {r['tl']:.2f} s, WAV {r['wav']:.2f} s: the voice changed after the timeline was laid; lay it again")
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

    # sync: the voice of each line against the picture it belongs to
    def slot_of(i, r):
        s = r['slot']
        if isinstance(s, (list, tuple)) and len(s) == 2 and all(isinstance(x, (int, float)) for x in s) and s[1] > s[0]: return float(s[0]), float(s[1]), True
        return r['t0'], (rows[i + 1]['t0'] if i + 1 < len(rows) else dur), False
    errs, warns, worst, explicit = [], [], None, 0
    table = []
    for i, r in enumerate(rows):
        s0, s1, ex = slot_of(i, r); explicit += ex
        if r['wav'] is None:
            table.append(f"    {r['id']:<5} {s0:6.2f}-{s1:6.2f}  {s1 - s0:5.2f} s      –        –          –      no WAV"); continue
        delta, end = r['wav'] - (s1 - s0), r['t0'] + r['wav'] - s1
        st = 'ERROR' if delta > sync_max else 'WARN' if delta < -sync_max else 'ok'
        (errs if st == 'ERROR' else warns if st == 'WARN' else []).append(r['id'])
        if worst is None or abs(delta) > abs(worst[1]): worst = (r['id'], delta)
        table.append(f"    {r['id']:<5} {s0:6.2f}-{s1:6.2f}  {s1 - s0:5.2f} s  {r['wav']:5.2f} s  {delta:+6.2f} s  {end:+6.2f} s  {st}"
                     + (f': the voice is {delta:.2f} s longer than its picture' if st == 'ERROR' else f': the picture holds {-delta:.2f} s longer than the voice' if st == 'WARN' else ''))
    slots_src = 'timeline.json "slot"' + (f' ({tl.get("slots_from")})' if isinstance(tl, dict) and tl.get('slots_from') else '') if explicit == len(rows) and rows else \
        ('next line\'s start (no "slot" in timeline.json)' if not explicit else f'"slot" for {explicit} lines, next line\'s start for the rest')
    print(f'  sync            voice (WAV) vs visual slot, |delta| <= {sync_max:g} s; slots from {slots_src}')
    print('    line  slot               slot     voice    delta    end vs slot end')
    print('\n'.join(table))
    measured = sum(r['wav'] is not None for r in rows)
    sync_st = 'ERROR' if errs else 'WARN' if warns or not measured else 'PASS'
    msg = (f'{measured} of {len(rows)} lines measured' + (f', largest |delta| {abs(worst[1]):.2f} s ({worst[0]}), limit {sync_max:g} s' if worst else ': no WAV found')
           + (f'; over +{sync_max:g} s: {", ".join(errs)}' if errs else '') + (f'; under -{sync_max:g} s: {", ".join(warns)}' if warns else ''))
    print(f'  sync result     {sync_st}: {msg}')
    sync_fail = (bool(errs) and sync_strict != '0') or (sync_strict == '1' and sync_st != 'PASS')
    sys.exit(1 if (strict and not ok) or sync_fail else 0)


if __name__ == '__main__':
    main()
