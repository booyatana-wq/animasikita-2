# Doodle Cerita — the demo film

One example among many. Don't reuse its story, arc, shots, props or timings.

| Film | Folder | Length | What it shows | Learn from it |
|---|---|---|---|---|
| Kenapa Petani Miskin Padahal Panen Melimpah? | `films/kenapa-petani-miskin` | 60 s | why farmers stay poor after a big harvest: one sack of Pak Darto's gabah goes from the warung to the rice field (everyone harvests the same week, the price board flips down), along the village road (a chain of middlemen, each taking a cut), to his house (fertiliser, seed, tractor rent and diesel take the notes), then to the cooperative's barn (dry, store, sell when the price recovers, pack their own rice) and back to the warung with a thick stack of notes | doodle people with expressions, walking and carrying; five village sets far apart, one shown at a time; cuts keyed to word times (`src/beats.js`); objects that change state (price board flip, scale needle, notes leaving a stack, barn doors); karaoke subtitles from ASR word times; signs and prices that pass readcheck; a score kept under the voice |

1080×1920, 30 fps, Bahasa Indonesia, ElevenLabs Genesius at 1.1, tier T1 (coverage 86.4 %, longest gap 0.86 s), ASR `medium` clean.

Rebuild from the fork's root: `sh tools/with_el_key.sh sh films/kenapa-petani-miskin/build.sh` (the voice is cached; `STUDIO_NO_KEY=1` when nothing needs generating, `SUBF=4` for a draft). Its `TREATMENT.md` holds the story, script, shot list and cue map; `FACTS.md` the sources of the facts; `CREDITS` the fonts, voice, samples and tools.
