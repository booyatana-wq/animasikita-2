#!/bin/sh
# Inter (SIL OFL 1.1), the film's one typeface, fetched into fonts/ from google/fonts pinned to one commit.
set -e
D=$(cd "$(dirname "$0")/.." && pwd)/fonts; mkdir -p "$D"
GF=https://raw.githubusercontent.com/google/fonts/86aced91de05cd4f96a06838124cca45be337b2b
if [ ! -s "$D/Inter-VF.ttf" ]; then
  curl -fsSL -g --retry 2 -o "$D/download.part" "$GF/ofl/inter/Inter[opsz,wght].ttf" || { rm -f "$D/download.part"; echo "could not fetch Inter" >&2; exit 1; }
  mv "$D/download.part" "$D/Inter-VF.ttf"; echo fonts/Inter-VF.ttf
fi
[ -s "$D/OFL-Inter.txt" ] || curl -fsSL -g --retry 2 -o "$D/OFL-Inter.txt" "$GF/ofl/inter/OFL.txt"
[ -s "$D/fonts.css" ] || printf '@font-face{font-family:"Inter";src:url("Inter-VF.ttf") format("truetype");font-weight:100 900;font-display:block}\n' > "$D/fonts.css"
