#!/bin/sh
# Rebuild "Kopi Kurang Sedap" v2 (Mid-century Cartoon, 1080x1920, 24 fps, 45 s) from scratch:  sh films/kopi-kurang-sedap-v2/build.sh
# Needs the library's Node packages, its .venv with the voice tier, ffmpeg, and a network for the voice and the fonts.
#
# Voice engine (TTS):
#   TTS=elevenlabs   ElevenLabs (the default), voice EL_VOICE (default Genesius 2lcxSPWqG78QhJnKPyMX), speed EL_SPEED (default 1.1).
#                    Needs ELEVENLABS_API_KEY only for lines that are not yet in vo_el/.cache: a cached rebuild spends no credits.
#   TTS=edge         Microsoft edge-tts, id-ID-ArdiNeural (writes vo/); the timeline may then refuse lines that run long.
# Other knobs: VOICE_ONLY=1 (stop after the voice, its check and the timeline), ASR_STRICT=0 (report Whisper mismatches and go on),
#   NARR_STRICT=0 (only warn when narration coverage is below tier T1; by default this film stops), NARR_MIN (threshold in %),
#   MUSIC_GAIN (the score's level under the voice, default 0.55).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB PYTHONUTF8=1 HF_HUB_DISABLE_SYMLINKS_WARNING=1
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
if [ -x "$LIB/.venv/Scripts/python.exe" ]; then PY="$LIB/.venv/Scripts/python.exe"; else PY="$LIB/.venv/bin/python"; fi
FPS=24; SIZE=1080x1920; NAME=kopi-kurang-sedap-v2
TTS=${TTS:-elevenlabs}
case "$TTS" in
  elevenlabs) VO_DIR=vo_el ;;
  edge)       VO_DIR=vo ;;
  *) echo "TTS must be elevenlabs or edge, got '$TTS'"; exit 1 ;;
esac
export VO_DIR NARR_STRICT=${NARR_STRICT:-1}
echo "voice engine: $TTS  (voice files in $VO_DIR/)"
cd "$LIB"
sh "$HERE/tools/fonts.sh"                                                       # Oleo Script, Alfa Slab One, Jost (OFL) -> fonts/
"$PY" core/audio/sampler.py --need "$HERE/music/score.py"                       # VCSL / VSCO2 / Karoryfer samples (CC0) before the render
mkdir -p "$HERE/$VO_DIR" "$HERE/out"
if [ "$TTS" = elevenlabs ]; then
  # --voice is passed explicitly: an ELEVENLABS_VOICE_ID already set in the environment would otherwise win
  "$PY" core/tts/elevenlabs.py "$HERE/lines.json" "$HERE/$VO_DIR" --voice "${EL_VOICE:-2lcxSPWqG78QhJnKPyMX}" \
        --model "${EL_MODEL:-eleven_multilingual_v2}" --speed "${EL_SPEED:-1.1}"
else
  "$PY" core/tts/tts_zh.py "$HERE/lines.json" "$HERE/$VO_DIR" --voice id-ID-ArdiNeural
fi
"$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/$VO_DIR" --lang id --model small || { [ "$ASR_STRICT" = 0 ] && echo "asr_check: mismatches above (ASR_STRICT=0: continuing)"; } || exit 1
"$PY" "$HERE/tools/timeline.py"                                                 # voice on the film clock -> $VO_DIR/timeline.json, src/vo.js
[ "$VOICE_ONLY" = 1 ] && { echo "VOICE_ONLY=1: voice, check and timeline done"; exit 0; }
node core/render/events.mjs "$HERE" --size $SIZE --out "$HERE/out/events.json"   # picture cues -> foley and score marks
"$PY" "$HERE/music/score.py"
"$PY" "$HERE/mix.py" "$HERE/out/mix_$TTS.wav"
# narration coverage against the duration tier (DIRECTOR.md §4): this film is T1 and stops below 85 % (NARR_STRICT=0 to only warn)
"$PY" -I tools/narration_coverage.py "$HERE" "$VO_DIR" --dur 45
"$PY" "$HERE/tools/subs.py" "$HERE/out/subs.json" && "$PY" core/render/srt.py "$HERE/out/subs.json" "$HERE/subtitles_id.srt"
node core/render/readcheck.mjs "$HERE" --size $SIZE --step 0.2
node core/render/video.mjs "$HERE" --fps $FPS --size $SIZE --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix_$TTS.wav" "$HERE/$NAME.mp4" $FPS 0
node core/render/still.mjs "$HERE" 29.6 --size $SIZE --q nosub=1 --out "$HERE/out/still" --prefix poster_ && cp "$HERE/out/still/poster_29.6.jpg" "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
