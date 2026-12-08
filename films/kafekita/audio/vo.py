"""KafeKita's voice-over, automatic: reads vo/lines.json, makes the voice with core/tts/elevenlabs.py, and never stops the build for a
missing key.   python -I audio/vo.py [elevenlabs.py options: --voice ID --model M --speed 1.1 ...]   (build.sh runs it for TTS=elevenlabs)

1. vo/lines.json is checked: a list of {"id", "text", "say"?}, ids unique, nothing empty.
2. ELEVENLABS_API_KEY is checked for being set and well formed (no spaces, no quotes). Only "set / not set" is reported: the value is
   never printed or written, and it reaches elevenlabs.py only as its environment.
3. elevenlabs.py writes vo_el/<id>.wav (24 kHz mono, what asr_check.py and mix.py read) and vo_el/dur.json. Lines already in
   vo_el/.cache need no key and spend no characters.
4. Fallback (VO_FALLBACK=dummy, the default): when there is no key and a line is not in the cache, or the service can't be reached,
   the lines elevenlabs.py did not deliver get a silent stand-in of the estimated length (the voice's measured characters per second
   from vo_el/dur.json, else 15 chars/s). The voice then lives in vo_dummy/, never in vo_el/, and build.sh writes kafekita_el_dummy.mp4
   (no ASR check, no poster), so the real film is never overwritten by a placeholder. VO_FALLBACK=off stops instead, as before.
   A key that is refused, an unknown voice or bad settings always stop: those need fixing, not a stand-in.
5. Every line is exported to audio/vo/<id>.wav as 48 kHz 16-bit PCM mono (ffmpeg), for editing; vo_status.json sits beside them.
Writes out/vo_status.json (mode, vo_dir, which lines are real or dummy); build.sh takes VO_DIR from it.
Exit codes: 0 voice ready (real or dummy); 1 bad lines.json, bad key format, refused key or configuration; 2 ffmpeg missing or failed.
"""
import sys, os, json, re, shutil, subprocess, wave

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); LIB = os.path.abspath(os.path.join(ROOT, '..', '..'))
LINES = os.path.join(ROOT, 'vo', 'lines.json')
EL_DIR, DUMMY_DIR, STEMS = os.path.join(ROOT, 'vo_el'), os.path.join(ROOT, 'vo_dummy'), os.path.join(HERE, 'vo')
STATUS = os.path.join(ROOT, 'out', 'vo_status.json')
PLAN_CPS = 15.0                                     # planning rate (DIRECTOR.md §4) when the voice has never been measured
SR_EL, SR_STEM = 24000, 48000


def say(msg): print('vo.py: ' + msg, flush=True)
def die(msg, code=1): print('vo.py: ERROR: ' + msg, file=sys.stderr, flush=True); sys.exit(code)


def load_lines():
    try: lines = json.load(open(LINES, encoding='utf-8'))
    except (OSError, ValueError) as e: die(f'cannot read {LINES}: {e}')
    if not isinstance(lines, list) or not lines: die('vo/lines.json must be a non-empty list of {"id", "text", "say"?}')
    seen = set()
    for i, L in enumerate(lines):
        if not isinstance(L, dict) or not str(L.get('id', '')).strip() or not str(L.get('text', '')).strip():
            die(f'vo/lines.json entry {i + 1}: needs a non-empty "id" and "text"')
        if not re.fullmatch(r'[A-Za-z0-9_-]+', L['id']): die(f"vo/lines.json: id {L['id']!r} must be letters, digits, - or _ (it names the wav)")
        if L['id'] in seen: die(f"vo/lines.json: id {L['id']!r} appears twice")
        if 'say' in L and not str(L['say']).strip(): die(f"vo/lines.json: line {L['id']} has an empty \"say\"")
        seen.add(L['id'])
    return lines


def key_state():
    """'ok', 'missing' or a reason it is malformed. Never returns or prints the key itself."""
    k = os.environ.get('ELEVENLABS_API_KEY', '')
    if not k.strip(): return 'missing'
    if k != k.strip() or re.search(r'\s', k): return 'it contains spaces or line breaks'
    if re.search('["\'<>]', k): return 'it contains quotes or angle brackets (set the bare key, without "...")'
    if len(k) < 20: return 'it is too short to be an ElevenLabs key'
    return 'ok'


def run_elevenlabs(passthrough):
    """Run elevenlabs.py, echoing its output; returns (exit code, ids it delivered, characters sent)"""
    cmd = [sys.executable, '-I', '-X', 'utf8', os.path.join(LIB, 'core', 'tts', 'elevenlabs.py'), LINES, EL_DIR, *passthrough]
    p = subprocess.Popen(cmd, cwd=LIB, stdout=subprocess.PIPE, text=True, encoding='utf-8', errors='replace')
    done, spent = [], 0
    for line in p.stdout:
        print(line, end='', flush=True)
        m = re.match(r'^([A-Za-z0-9_-]+) (\d+(?:\.\d+)?) ', line)
        if m: done.append(m.group(1))
        m = re.search(r'(\d+) characters sent', line)
        if m: spent = int(m.group(1))
    return p.wait(), done, spent


def measured_cps(lines):
    """Characters per second of the voice from the last real run (vo_el/dur.json), or the planning rate"""
    try: dur = json.load(open(os.path.join(EL_DIR, 'dur.json'), encoding='utf-8'))
    except (OSError, ValueError): return PLAN_CPS, 'planning rate'
    ch = sum(len(L.get('say', L['text'])) for L in lines if L['id'] in dur); s = sum(float(dur[L['id']]) for L in lines if L['id'] in dur)
    return (round(ch / s, 2), 'measured from vo_el/dur.json') if ch and s > 1 else (PLAN_CPS, 'planning rate')


def write_silence(path, seconds, sr=SR_EL):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(b'\0\0' * int(round(seconds * sr)))


def export_stems(src_dir, lines, status):
    """<src_dir>/<id>.wav -> audio/vo/<id>.wav at 48 kHz, 16-bit PCM, mono"""
    os.makedirs(STEMS, exist_ok=True)
    ids = {L['id'] for L in lines}
    for n in os.listdir(STEMS):                                      # stems of lines no longer in lines.json
        if n.endswith('.wav') and n[:-4] not in ids: os.remove(os.path.join(STEMS, n))
    for L in lines:
        src, dst = os.path.join(src_dir, L['id'] + '.wav'), os.path.join(STEMS, L['id'] + '.wav')
        try:
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ar', str(SR_STEM), '-ac', '1', '-c:a', 'pcm_s16le', dst + '.part.wav'], check=True)
        except FileNotFoundError: die('ffmpeg is needed to export the 48 kHz stems (install it and put it on PATH)', 2)
        except subprocess.CalledProcessError as e: die(f"ffmpeg could not convert {src} (exit {e.returncode})", 2)
        os.replace(dst + '.part.wav', dst)
    json.dump(status, open(os.path.join(STEMS, 'vo_status.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    say(f"stems: {len(lines)} lines -> {os.path.relpath(STEMS, ROOT).replace(os.sep, '/')}/<id>.wav (48 kHz, 16-bit PCM, mono)")


def main():
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')   # -I ignores PYTHONUTF8; elevenlabs.py runs with -X utf8
    passthrough = sys.argv[1:]
    lines = load_lines()
    fallback = os.environ.get('VO_FALLBACK', 'dummy')
    if fallback not in ('dummy', 'off'): die(f"VO_FALLBACK must be dummy or off, got {fallback!r}")
    ks = key_state()
    if ks not in ('ok', 'missing'): die(f'ELEVENLABS_API_KEY is set but looks wrong: {ks}. Fix the variable (its value is not shown here).')
    say(f"{len(lines)} lines in vo/lines.json - ELEVENLABS_API_KEY: {'set' if ks == 'ok' else 'not set (only lines in vo_el/.cache can be voiced)'}")
    os.makedirs(EL_DIR, exist_ok=True); os.makedirs(os.path.dirname(STATUS), exist_ok=True)

    code, done, spent = run_elevenlabs(passthrough)
    status = {'lines': [L['id'] for L in lines], 'key_set': ks == 'ok', 'el_exit': code, 'chars_sent': spent}
    if code == 0:
        status.update(mode='elevenlabs', vo_dir='vo_el', real=[L['id'] for L in lines], dummy=[], reason='')
        src = EL_DIR
        say(f'ElevenLabs voice ready in vo_el/ ({spent} characters sent)')
    else:
        if ks == 'ok' and code == 1: die('elevenlabs.py stopped on a configuration error (message above): fix it; no stand-in is made for a refused key, voice or setting')
        reason = 'no key, and a line is not in the cache' if ks == 'missing' else 'the ElevenLabs service could not be reached'
        if fallback == 'off': die(f'{reason}; VO_FALLBACK=off, so the build stops here')
        cps, cps_src = measured_cps(lines)
        shutil.rmtree(DUMMY_DIR, ignore_errors=True); os.makedirs(DUMMY_DIR)
        dur, dummy = {}, []
        for L in lines:
            dst = os.path.join(DUMMY_DIR, L['id'] + '.wav')
            if L['id'] in done:                                           # delivered by elevenlabs.py in this very run: the real voice
                shutil.copyfile(os.path.join(EL_DIR, L['id'] + '.wav'), dst)
                with wave.open(dst) as w: dur[L['id']] = round(w.getnframes() / w.getframerate(), 3)
            else:
                d = round(max(.6, len(L.get('say', L['text'])) / cps), 3); write_silence(dst, d); dur[L['id']] = d; dummy.append(L['id'])
        json.dump(dur, open(os.path.join(DUMMY_DIR, 'dur.json'), 'w', encoding='utf-8'), indent=1)
        status.update(mode='dummy', vo_dir='vo_dummy', real=[i for i in status['lines'] if i not in dummy], dummy=dummy, reason=reason, cps=cps, cps_source=cps_src)
        src = DUMMY_DIR
        say(f'WARNING: {reason}. DUMMY voice: {len(dummy)} of {len(lines)} lines are silent stand-ins ({cps} chars/s, {cps_src}) in vo_dummy/;')
        say('         the build goes on and writes kafekita_el_dummy.mp4; for the real voice: '
            + ('set ELEVENLABS_API_KEY (or fill the cache)' if ks == 'missing' else 'check the network and try again'))
    json.dump(status, open(STATUS, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    export_stems(src, lines, status)


if __name__ == '__main__':
    main()
