#!/bin/sh
# Rebuild "Aplikasi Kasir KafeKita" (KafeKita Flat: flat-vector people at a 3D tabletop café; 1080x1920, 30 fps, 60 s) from scratch:
#   sh tools/with_el_key.sh sh films/aplikasi-kasir-kafekita/build.sh        (from the library root; the wrapper passes the ElevenLabs key)
# Needs the library's Node packages, its .venv with the voice tier, ffmpeg, and a network for the voice (uncached lines only) and the fonts.
#
# Voice: ElevenLabs, voice EL_VOICE (default 2lcxSPWqG78QhJnKPyMX), speed EL_SPEED (default 1.1), model EL_MODEL (default eleven_multilingual_v2).
#   ELEVENLABS_API_KEY is read from the environment, and only for lines not yet in vo_el/.cache: a cached rebuild spends no credits.
# Other knobs: VOICE_ONLY=1 (stop after the voice, its check and the timeline), ASR_STRICT=0 (report Whisper mismatches and go on),
#   NARR_STRICT=0 (only warn when narration coverage is below tier T1; by default this film stops), NARR_MIN (threshold in %),
#   MUSIC_GAIN (the score's level under the voice, default 1.0), SUBF (motion-blur sub-frames per frame: 4 draft, 10 final; default 10).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
export LIB PYTHONUTF8=1 HF_HUB_DISABLE_SYMLINKS_WARNING=1 DUR=60
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
if [ -x "$LIB/.venv/Scripts/python.exe" ]; then PY="$LIB/.venv/Scripts/python.exe"; else PY="$LIB/.venv/bin/python"; fi
FPS=30; SIZE=1080x1920; SUBF=${SUBF:-10}; NAME=aplikasi-kasir-kafekita
TTS=elevenlabs; VO_DIR=vo_el
export VO_DIR NARR_STRICT=${NARR_STRICT:-1}
cd "$LIB"
sh "$HERE/tools/fonts.sh"                                                       # Manrope, DM Mono (OFL) -> fonts/
"$PY" core/audio/sampler.py --need "$HERE/audio/compose.py"                     # VCSL samples (CC0) before the score
mkdir -p "$HERE/$VO_DIR" "$HERE/out"
# --voice and --speed are passed explicitly: an ELEVENLABS_VOICE_ID already set in the environment would otherwise win
"$PY" core/tts/elevenlabs.py "$HERE/lines.json" "$HERE/$VO_DIR" --voice "${EL_VOICE:-2lcxSPWqG78QhJnKPyMX}" \
      --model "${EL_MODEL:-eleven_multilingual_v2}" --speed "${EL_SPEED:-1.1}"
"$PY" core/tts/asr_check.py "$HERE/lines.json" "$HERE/$VO_DIR" --lang id --model small || { [ "$ASR_STRICT" = 0 ] && echo "asr_check: mismatches above (ASR_STRICT=0: continuing)"; } || exit 1
"$PY" "$HERE/tools/timeline.py"                                                 # voice on the film clock -> $VO_DIR/timeline.json, src/vo.js
[ "$VOICE_ONLY" = 1 ] && { echo "VOICE_ONLY=1: voice, check and timeline done"; exit 0; }
node core/render/events.mjs "$HERE" --size $SIZE --out "$HERE/out/events.json"   # picture cues -> foley
node "$HERE/tools/camspeed.mjs" "$HERE/out/camspeed.json"                       # camera speed -> whooshes
"$PY" -I "$HERE/audio/compose.py"
"$PY" -I "$HERE/audio/foley.py" "$HERE/out/events.json" "$HERE/out/camspeed.json" "$HERE/music/harmony.json" "$HERE/out/sfx.wav"
"$PY" -I "$HERE/audio/mix.py" "$HERE/music/score.wav" "$HERE/out/sfx.wav" "$HERE/out/mix_$TTS.wav" -4
# narration coverage against the duration tier (DIRECTOR.md §4): this film is T1 and stops below 85 % (NARR_STRICT=0 to only warn)
"$PY" -I tools/narration_coverage.py "$HERE" "$VO_DIR" --dur 60
"$PY" "$HERE/tools/subs.py" "$HERE/out/subs.json" && "$PY" core/render/srt.py "$HERE/out/subs.json" "$HERE/subtitles_id.srt"
node core/render/readcheck.mjs "$HERE" --size $SIZE --step 0.2
node core/render/video.mjs "$HERE" --fps $FPS --size $SIZE --workers 3 --q "n=$SUBF" --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix_$TTS.wav" "$HERE/$NAME.mp4" $FPS 0
node core/render/still.mjs "$HERE" 53.0 --size $SIZE --q nosub=1 --out "$HERE/out/still" --prefix poster_ && cp "$HERE/out/still/poster_53.0.jpg" "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
