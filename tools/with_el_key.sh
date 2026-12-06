#!/bin/sh
# Run one command with ELEVENLABS_API_KEY in its environment, and only in its environment:  sh tools/with_el_key.sh <command> [args...]
# The key comes from this environment, else from the Windows user environment (HKCU\Environment). It is never printed or written.
# Render Studio's headless agent runs voice steps and builds through this, so the key is not in the agent's own environment.
# STUDIO_NO_KEY=1 runs the command without a key (a line missing from the voice cache then fails instead of spending credits).
if [ "$STUDIO_NO_KEY" = 1 ]; then
  unset ELEVENLABS_API_KEY
elif [ -z "$ELEVENLABS_API_KEY" ] && command -v reg.exe >/dev/null 2>&1; then
  ELEVENLABS_API_KEY=$(MSYS_NO_PATHCONV=1 reg.exe query 'HKCU\Environment' /v ELEVENLABS_API_KEY 2>/dev/null | tr -d '\r' \
    | sed -n 's/^[[:space:]]*ELEVENLABS_API_KEY[[:space:]]\{1,\}REG_[A-Z_]*SZ[[:space:]]\{1,\}//p')
  [ -n "$ELEVENLABS_API_KEY" ] && export ELEVENLABS_API_KEY
fi
[ $# -gt 0 ] || { echo "usage: sh tools/with_el_key.sh <command> [args...]" >&2; exit 2; }
exec "$@"
