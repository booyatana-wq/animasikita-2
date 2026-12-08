#!/bin/sh
# Rebuild "KafeKita" (Tabletop App Flythrough, 1080x1920, 30 fps) from scratch:  sh films/kafekita/build.sh
# Needs the library's Node packages, its .venv with the voice tier, ffmpeg and a network (both voice engines are online services).
#
# Voice engine (TTS):
#   TTS=elevenlabs   ElevenLabs, voice EL_VOICE (default Genesius 2lcxSPWqG78QhJnKPyMX), through audio/vo.py; needs ELEVENLABS_API_KEY
#                    for lines not yet in vo_el/.cache. Without a key (or without the service) those lines get a silent stand-in and
#                    the build goes on into kafekita_el_dummy.mp4 (VO_FALLBACK=off stops instead). 48 kHz stems go to audio/vo/.
#   TTS=edge         Microsoft edge-tts, id-ID-GadisNeural (the voice the film was first made with)
#   unset            elevenlabs when ELEVENLABS_API_KEY is set, otherwise edge
# Each engine writes its own voice folder (vo_el/ or vo/, with its dur.json and timeline.json), mix (out/mix_<engine>.wav) and film
# (kafekita_el.mp4 or kafekita.mp4), so the two versions can be compared. The voice lines themselves are in vo/lines.json for both.
# An ElevenLabs rebuild whose lines are all in vo_el/.cache needs no ELEVENLABS_API_KEY and spends no credits.
# Other knobs: EL_SPEED (ElevenLabs speed 0.7-1.2, default 1.1), EL_MODEL (default eleven_multilingual_v2),
#   VOICE_ONLY=1 (stop after the voice, its check and the timeline: cheap, run this first), ASR_STRICT=0 (report Whisper mismatches
#   but keep building), SUBF (sub-frames per frame, default 10), NARR_STRICT=1 (stop when the narration coverage is below the
#   duration tier, DIRECTOR.md §4; by default it only warns), NARR_MIN (the coverage threshold in %, instead of the tier's).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB PYTHONUTF8=1 HF_HUB_DISABLE_SYMLINKS_WARNING=1 DUR=40
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
if [ -x "$LIB/.venv/Scripts/python.exe" ]; then PY="$LIB/.venv/Scripts/python.exe"; else PY="$LIB/.venv/bin/python"; fi
FPS=30; SIZE=1080x1920; SUBF=${SUBF:-10}
if [ -z "$TTS" ]; then if [ -n "$ELEVENLABS_API_KEY" ]; then TTS=elevenlabs; else TTS=edge; fi; fi
case "$TTS" in
  elevenlabs) VO_DIR=vo_el; OUT=kafekita_el ;;
  edge)       VO_DIR=vo;    OUT=kafekita ;;
  *) echo "TTS must be elevenlabs or edge, got '$TTS'"; exit 1 ;;
esac
export VO_DIR
echo "voice engine: $TTS  (voice files in $VO_DIR/, film $OUT.mp4)"
cd "$LIB"
sh "$HERE/tools/fonts.sh"
"$PY" core/audio/sampler.py --need "$HERE/audio/compose.py"
mkdir -p "$HERE/$VO_DIR" "$HERE/out"
TAG=$TTS
if [ "$TTS" = elevenlabs ]; then
  # audio/vo.py: lines.json -> elevenlabs.py -> vo_el/ (or the dummy voice in vo_dummy/), 48 kHz stems in audio/vo/, out/vo_status.json
  # --voice is passed explicitly: an ELEVENLABS_VOICE_ID already set in the environment would otherwise win
  "$PY" -I "$HERE/audio/vo.py" --voice "${EL_VOICE:-2lcxSPWqG78QhJnKPyMX}" --model "${EL_MODEL:-eleven_multilingual_v2}" --speed "${EL_SPEED:-1.1}"
  VO_DIR=$("$PY" -I -c "import json,sys;print(json.load(open(sys.argv[1],encoding='utf-8'))['vo_dir'])" "$HERE/out/vo_status.json")
  export VO_DIR
else
  "$PY" core/tts/tts_zh.py "$HERE/vo/lines.json" "$HERE/$VO_DIR" --voice id-ID-GadisNeural --rate +18%
fi
if [ "$VO_DIR" = vo_dummy ]; then
  # a placeholder voice: its own mix, film and subtitles, no ASR check (there is nothing to hear), no poster
  TAG=${TTS}_dummy; OUT=${OUT}_dummy
  echo "voice: DUMMY (silent stand-ins, see out/vo_status.json): asr_check skipped; film $OUT.mp4"
else
  "$PY" core/tts/asr_check.py "$HERE/vo/lines.json" "$HERE/$VO_DIR" --lang id --model small || { [ "$ASR_STRICT" = 0 ] && echo "asr_check: mismatches above (ASR_STRICT=0: continuing)"; } || exit 1
fi
"$PY" "$HERE/audio/vo_timeline.py"
[ "$VOICE_ONLY" = 1 ] && { echo "VOICE_ONLY=1: voice, check and timeline done; listen to $HERE/$VO_DIR/*.wav"; exit 0; }
node core/render/events.mjs "$HERE" --size $SIZE --out "$HERE/out/events.json"
node "$HERE/tools/camspeed.mjs" "$HERE/out/camspeed.json"
"$PY" -I "$HERE/audio/compose.py"
"$PY" -I "$HERE/audio/foley.py" "$HERE/out/events.json" "$HERE/out/camspeed.json" "$HERE/music/harmony.json" "$HERE/out/sfx.wav"
"$PY" -I "$HERE/audio/mix.py" "$HERE/music/score.wav" "$HERE/out/sfx.wav" "$HERE/out/mix_$TAG.wav" -4
# narration coverage against the duration tier (DIRECTOR.md §4): reports WARN and goes on; NARR_STRICT=1 stops the build, NARR_MIN=70 sets the threshold
"$PY" -I tools/narration_coverage.py "$HERE" "$VO_DIR"
# paths go in as arguments, not inside the code: Git Bash turns /c/... into C:/... only in arguments, and Windows Python can't open /c/...
"$PY" -c "
import sys,json;c=json.load(open(sys.argv[1],encoding='utf-8'))['lines'];json.dump([{'t0':l['t0'],'t1':l['t1']+.5,'text':l['zh']} for l in c],open(sys.argv[2],'w',encoding='utf-8'),ensure_ascii=False)" \
  "$HERE/$VO_DIR/timeline.json" "$HERE/out/subs.json"
"$PY" core/render/srt.py "$HERE/out/subs.json" "$HERE/${OUT}_id.srt"
node core/render/video.mjs "$HERE" --fps $FPS --size $SIZE --workers 3 --q "n=$SUBF" --out "$HERE/out/video_$TAG.mp4"
sh core/render/mux.sh "$HERE/out/video_$TAG.mp4" "$HERE/out/mix_$TAG.wav" "$HERE/$OUT.mp4" $FPS 0
node core/render/readcheck.mjs "$HERE" --size $SIZE --step 0.2
if [ "$VO_DIR" != vo_dummy ]; then
  node core/render/still.mjs "$HERE" 34.4 --size $SIZE --q nosub=1 --out "$HERE/out/still" --prefix poster_ && cp "$HERE/out/still/poster_34.4.jpg" "$HERE/poster.jpg"
fi
echo "done: $HERE/$OUT.mp4"
