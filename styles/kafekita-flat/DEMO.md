# KafeKita Flat — the demo films

One example among many. Don't reuse its story, arc, shots, props or timings.

Two films in this fork show the style; both are built from source with one command and are 1080×1920, 30 fps, Bahasa Indonesia, ElevenLabs Genesius at 1.1, tier T1.

| Film | Folder | Length | What it shows | Learn from it |
|---|---|---|---|---|
| KafeKita | `films/kafekita` | 40 s | ordering at a café table by QR code or NFC tap: the old way (waiting, a waiter who walks past) against the new way (menu on the phone, pay, the order hops to the kitchen and back to the table) | people on phone cards, a hand-off between stations, the brand as accent, a pull-back over the whole flow |
| Kopi Kurang Sedap? | `films/kopi-kurang-sedap-v2` | 45 s | three signs of a bad home brew (sour, bitter, flat) shown by one person's sips and faces, each cause popping onto the bar as an object; then one habit done at the bar: weigh 20 g of beans ≤ 4 weeks from roast, grind fresh, pour 92–96 °C to 300 g (1:15) | expressions, hands that reach, grip and pour, props with wrong/right states, displays and labels that pass readcheck, a score kept ≥ 6 dB under the voice |

Rebuild: `sh films/kafekita/build.sh` (with `TTS=elevenlabs`) or `sh films/kopi-kurang-sedap-v2/build.sh`, from the fork's root. Each film's `TREATMENT.md` holds its story, script, shot list and cue map; its `CREDITS` lists fonts, voice, samples and tools.
