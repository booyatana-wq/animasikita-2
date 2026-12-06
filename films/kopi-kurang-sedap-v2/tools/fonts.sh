#!/bin/sh
# Manrope and DM Mono (SIL OFL 1.1) fetched into fonts/ from google/fonts, pinned to one commit.
set -e
D=$(cd "$(dirname "$0")/.." && pwd)/fonts; mkdir -p "$D"
GF=https://raw.githubusercontent.com/google/fonts/86aced91de05cd4f96a06838124cca45be337b2b/ofl
get() { [ -s "$D/$1" ] && return 0; curl -fsSL -g --retry 2 -o "$D/download.part" "$2" || { rm -f "$D/download.part"; echo "could not fetch $1" >&2; exit 1; }; mv "$D/download.part" "$D/$1"; echo "fonts/$1"; }
get Manrope-VF.ttf "$GF/manrope/Manrope[wght].ttf"
get DMMono-Medium.ttf "$GF/dmmono/DMMono-Medium.ttf"
get OFL-Manrope.txt "$GF/manrope/OFL.txt"
get OFL-DMMono.txt "$GF/dmmono/OFL.txt"
