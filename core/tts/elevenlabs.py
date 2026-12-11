"""ElevenLabs voice (online, paid API): python core/tts/elevenlabs.py lines.json out_dir [--voice VOICE_ID] [--model eleven_multilingual_v2]
       [--config voice.json] [--speed 1.0 | --rate +10%] [--stability 0.5] [--similarity 0.75] [--style 0.0] [--lang id] [--seed N]
lines.json = [{"id":..., "text":..., "say":"...", "voice":"<voice id>", "speed":1.05, "rate":"+5%", "lang":"id", "stability":0.4, ...}, ...]
  "say" (optional) = what is spoken when it differs from "text" (numbers and abbreviations written out); subtitles still use "text".
  Per line, "voice", "speed" (or tts_zh's "rate"), "lang", "stability", "similarity", "style" and "seed" override the command line.
  A film's own voice settings live in voice.json beside lines.json (Render Studio writes it; --config names another file): {"voice_id",
  "model", "stability", "similarity_boost", "style", "use_speaker_boost", "speed"}, all optional. A line's own field wins, then the
  command line, then voice.json, then the environment, then the defaults. Without the file nothing changes.
  A per-line Microsoft voice name (zh-CN-XiaoxiaoNeural, id-ID-GadisNeural...) is ignored with a warning, so a lines.json written for
  tts_zh.py works here unchanged.
Output is the same as tts.py and tts_zh.py: out_dir/<id>.wav (24 kHz mono, leading/trailing silence trimmed) and out_dir/dur.json,
  so asr_check.py and every film's mixer read it as they are.

The API key is read from the environment variable ELEVENLABS_API_KEY and from nowhere else: never put it in lines.json, build.sh or
  any file that is committed. It is needed only for lines not yet in the cache (below): a rebuild from the cache runs without it. The voice comes from --voice, else ELEVENLABS_VOICE_ID, else DEFAULT_VOICE below.
  ELEVENLABS_BASE_URL overrides https://api.elevenlabs.io (a regional endpoint, or a local mock for tests).
The mp3s are cached in out_dir/.cache/ (prefix el_); unchanged text, voice, model and settings are not requested again, so a rebuild
  costs no credits. Written to .part first and renamed only on success.
Exit codes: 0 done; 1 bad input or configuration (no key, key refused, unknown voice, bad settings); 2 the service could not be reached
  or failed (network, timeout, rate limit, quota, server error). Needs ffmpeg on PATH to decode the audio.
Every request spends ElevenLabs characters from the account the key belongs to; check its terms for commercial use of the voice.
"""
import sys, io, json, os, re, time, hashlib, subprocess, argparse, urllib.request, urllib.error
import numpy as np, soundfile as sf

SR = 24000
DEFAULT_VOICE = '2lcxSPWqG78QhJnKPyMX'        # "Genesius" (the AnimasiKita voice); override with --voice or ELEVENLABS_VOICE_ID
DEFAULT_MODEL = 'eleven_multilingual_v2'       # multilingual: reads Indonesian, English, Chinese...
FORMAT = 'mp3_44100_128'                       # available on every plan; decoded to 24 kHz mono below
EDGE_NAME = re.compile(r'^[a-z]{2,3}-[A-Z]{2}(-\w+)?-\w+Neural$')   # a Microsoft edge-tts voice name, not an ElevenLabs id


def die(msg, code=1):
    print('elevenlabs.py: ' + msg, file=sys.stderr); sys.exit(code)


def speed_of(L, default):
    """tts.py's "speed" (multiplier) or tts_zh.py's "rate" ("+18%"), mapped to ElevenLabs' speed, which the API accepts from 0.7 to 1.2"""
    if 'speed' in L: s = float(L['speed'])
    elif 'rate' in L:
        m = re.fullmatch(r'([+-]\d+)%', str(L['rate']).strip())
        if not m: die(f"line '{L['id']}': rate must look like '+10%' or '-5%', got {L['rate']!r}")
        s = 1 + int(m.group(1)) / 100
    else: s = default
    if not .7 <= s <= 1.2:
        print(f"elevenlabs.py: warning: line '{L['id']}': speed {s:.2f} is outside ElevenLabs' 0.7-1.2, clamped", file=sys.stderr)
        s = min(1.2, max(.7, s))
    return round(s, 3)


def request(base, key, voice, body, timeout=90):
    """POST the text, return mp3 bytes. Retries timeouts, 429 and 5xx with back-off; raises SystemExit with a clear message otherwise."""
    url = f"{base.rstrip('/')}/v1/text-to-speech/{voice}?output_format={FORMAT}"
    data = json.dumps(body, ensure_ascii=False).encode('utf-8')
    last = ''
    for attempt in range(4):
        req = urllib.request.Request(url, data=data, method='POST', headers={'xi-api-key': key, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                audio = r.read()
            if not audio: raise OSError('the service returned an empty body')
            return audio
        except urllib.error.HTTPError as e:
            detail = e.read().decode('utf-8', 'replace')[:400]
            try:
                j = json.loads(detail).get('detail', detail); detail = j.get('message', j) if isinstance(j, dict) else j
            except Exception: pass
            if e.code == 401: die(f'the API key was refused (401): {detail}\n  check ELEVENLABS_API_KEY (no quotes, no spaces)')
            if e.code == 404: die(f"voice '{voice}' was not found (404): {detail}\n  check the voice id, and that this voice is in the key's account (My Voices)")
            if e.code in (400, 422): die(f'the request was rejected ({e.code}): {detail}\n  check --model, --lang and the voice settings')
            last = f'HTTP {e.code}: {detail}'
            if e.code != 429 and e.code < 500: break                       # 402/403 (quota, plan) won't change by retrying
        except (urllib.error.URLError, TimeoutError, OSError) as e:
            last = f'{type(e).__name__}: {str(getattr(e, "reason", e))[:200]}'
        time.sleep(2 * (attempt + 1))
    die(f'could not get audio from ElevenLabs ({last}).\n  network, firewall, rate limit or quota: check https://elevenlabs.io/app/usage and try again', 2)


def to_wav(mp3):
    """Decode to 24 kHz mono; returns None if the file is damaged (the caller deletes the cache entry and requests again)"""
    try:
        r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mp3, '-ar', str(SR), '-ac', '1', '-f', 'wav', '-'], capture_output=True, check=True)
    except FileNotFoundError: die('ffmpeg is needed to decode the audio (install it and make sure it is on PATH)')
    except subprocess.CalledProcessError: return None
    try: a, sr = sf.read(io.BytesIO(r.stdout), dtype='float32')
    except Exception: return None
    return (a, sr) if len(a) >= .15 * sr and float(np.abs(a).max()) > 1e-3 else None


def film_config(path, lines_path):
    """The film's voice settings: --config, else voice.json beside lines.json when there is one, else nothing"""
    f = path or os.path.join(os.path.dirname(os.path.abspath(lines_path)), 'voice.json')
    if not path and not os.path.exists(f): return {}
    try: c = json.load(open(f, encoding='utf-8'))
    except Exception as e: die(f'cannot read {f}: {e}')
    if not isinstance(c, dict): die(f'{f} must be an object with voice_id, model, stability, similarity_boost, style, use_speaker_boost, speed')
    for k, lo, hi in (('stability', 0, 1), ('similarity_boost', 0, 1), ('style', 0, 1), ('speed', .7, 1.2)):
        if c.get(k) is not None and not (isinstance(c[k], (int, float)) and not isinstance(c[k], bool) and lo <= c[k] <= hi): die(f'{f}: "{k}" must be a number from {lo} to {hi}, got {c[k]!r}')
    return c


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('lines'); ap.add_argument('out_dir')
    ap.add_argument('--config', default=None, help="the film's voice settings (default: voice.json beside lines.json, when there is one)")
    ap.add_argument('--voice', default=None); ap.add_argument('--model', default=None)
    ap.add_argument('--speed', type=float, default=None, help='speech speed multiplier, 0.7-1.2 (default 1.0)')
    ap.add_argument('--rate', default=None, help="tts_zh.py style, e.g. +18%% (same as --speed 1.18)")
    ap.add_argument('--stability', type=float, default=None, help='default 0.5'); ap.add_argument('--similarity', type=float, default=None, help='default 0.75')
    ap.add_argument('--style', type=float, default=None, help='default 0'); ap.add_argument('--no-speaker-boost', action='store_true')
    ap.add_argument('--lang', default=None, help='ISO 639-1 language code sent as language_code (only some models accept it, e.g. eleven_flash_v2_5)')
    ap.add_argument('--seed', type=int, default=None, help='fixed seed for more repeatable takes')
    a = ap.parse_args()
    c = film_config(a.config, a.lines)
    def pick(cli, key, *rest): return next((x for x in (cli, c.get(key), *rest) if x is not None))
    a.voice = pick(a.voice, 'voice_id', os.environ.get('ELEVENLABS_VOICE_ID') or None, DEFAULT_VOICE)
    a.model = pick(a.model, 'model', os.environ.get('ELEVENLABS_MODEL') or None, DEFAULT_MODEL)
    a.stability, a.similarity, a.style = pick(a.stability, 'stability', .5), pick(a.similarity, 'similarity_boost', .75), pick(a.style, 'style', 0.0)
    if a.speed is None and not a.rate: a.speed = c.get('speed')
    if c.get('use_speaker_boost') is False: a.no_speaker_boost = True

    key = os.environ.get('ELEVENLABS_API_KEY', '').strip()     # checked only when a line is not in the cache: a cached rebuild needs no key
    base = os.environ.get('ELEVENLABS_BASE_URL', 'https://api.elevenlabs.io')
    try: lines = json.load(open(a.lines, encoding='utf-8'))
    except Exception as e: die(f'cannot read {a.lines}: {e}')
    if not isinstance(lines, list) or not all(isinstance(L, dict) and 'id' in L and 'text' in L for L in lines): die('lines.json must be a list of {"id", "text", ...}')
    default_speed = a.speed if a.speed is not None else (speed_of({'id': '--rate', 'rate': a.rate}, 1.0) if a.rate else 1.0)

    cache = os.path.join(a.out_dir, '.cache'); os.makedirs(cache, exist_ok=True)
    for n in os.listdir(cache):
        if n.startswith('el_') and n.endswith('.part'): os.remove(os.path.join(cache, n))
    dur, spent, cached = {}, 0, 0
    for L in lines:
        voice = L.get('voice') or a.voice
        if EDGE_NAME.match(voice):
            print(f"elevenlabs.py: warning: line '{L['id']}': '{voice}' is a Microsoft voice name, using {a.voice}", file=sys.stderr); voice = a.voice
        say = L.get('say', L['text']).strip()
        if not say: die(f"line '{L['id']}' has no text")
        settings = {'stability': float(L.get('stability', a.stability)), 'similarity_boost': float(L.get('similarity', a.similarity)),
                    'style': float(L.get('style', a.style)), 'use_speaker_boost': not a.no_speaker_boost, 'speed': speed_of(L, default_speed)}
        body = {'text': say, 'model_id': a.model, 'voice_settings': settings}
        lang = L.get('lang', a.lang); seed = L.get('seed', a.seed)
        if lang: body['language_code'] = lang
        if seed is not None: body['seed'] = int(seed)
        h = hashlib.sha1(json.dumps([base.rstrip('/'), voice, FORMAT, body], ensure_ascii=False, sort_keys=True).encode('utf-8')).hexdigest()[:16]   # the endpoint too: audio from a test server is never reused against the real one
        mp3 = os.path.join(cache, f'el_{h}.mp3')
        decoded = to_wav(mp3) if os.path.exists(mp3) else None
        cached += decoded is not None
        if decoded is None:
            if os.path.exists(mp3): os.remove(mp3); print(f"elevenlabs.py: cached audio for line '{L['id']}' was damaged; requesting it again", file=sys.stderr)
            if not key: die(f"ELEVENLABS_API_KEY is not set, and line '{L['id']}' is not in the cache.\n"
                            '  PowerShell: $env:ELEVENLABS_API_KEY = "<your key>"   Git Bash: export ELEVENLABS_API_KEY=<your key>\n'
                            '  offline alternative: tts.py (Kokoro); free online alternative: tts_zh.py (edge-tts)')
            audio =request(base, key, voice, body); spent += len(say)
            with open(mp3 + '.part', 'wb') as fh: fh.write(audio)
            os.replace(mp3 + '.part', mp3)
            decoded = to_wav(mp3)
            if decoded is None: os.remove(mp3); die(f"the audio returned for line '{L['id']}' could not be decoded (ffmpeg); try again", 2)
        y, sr = decoded
        nz = np.where(np.abs(y) > np.abs(y).max() * .02)[0]
        if len(nz): y = y[max(0, nz[0] - int(.03 * sr)): nz[-1] + int(.10 * sr)]   # same trim as tts_zh.py
        sf.write(os.path.join(a.out_dir, f"{L['id']}.wav"), y, sr); dur[L['id']] = round(len(y) / sr, 3)
        print(L['id'], dur[L['id']], L['text'])
    json.dump(dur, open(os.path.join(a.out_dir, 'dur.json'), 'w', encoding='utf-8'), indent=1)
    print(f'elevenlabs.py: {len(lines)} lines ({cached} from cache), model {a.model}; {spent} characters sent to ElevenLabs')


if __name__ == '__main__':
    main()
