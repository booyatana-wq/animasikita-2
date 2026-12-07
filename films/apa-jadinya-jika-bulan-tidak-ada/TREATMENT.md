# TREATMENT: "Apa jadinya jika bulan tidak ada" (KafeKita Flat, 30 s, 1080x1920, 30 fps)

Defaults taken (headless run, nobody to ask): language Bahasa Indonesia (voice + burned-in subtitles + .srt); no storyboard review; no own material; draft preset SUBF=4 for checks. Setup report: core and voice packages present, music extra (numba) not needed.

## Three candidate structures

1. **One bowl, Moon in, Moon out** (before / after on the same object): the hand brings a Moon ball to a bowl-sized sea, water rises; the ball is taken away, the sea calms; a round lamp as the Sun moves the water line only a little; two clips mark high and low.
2. **Two bowls side by side** (with Moon / without Moon) compared at once. Clear, but two seas halve the size of each in a vertical frame and the "taking away" moment is lost.
3. **A night on a beach without a Moon** (a walk: dark sky, quiet shore, then the reason). Atmospheric, but the cause becomes narration only, against the style's anti-abstract rule.

**Chosen: 1.** The owner's topic is exactly this action, the change happens on one object the viewer already understands, and the difference is read on two physical clips.

## Logline and arc

A curious host asks what happens without the Moon and tries it on a tabletop sea: with the Moon the water swings, without it the sea settles, and the Sun alone moves the line only a little.
Setup (question, Moon ball at the bowl) → turn (the ball is taken away, silence) → ending (cup set beside the Moon ball, "Malam ini, coba sapa Bulan dulu.").

## Benchmark

- Learn: tabletop science demonstrations on video (one apparatus, one change at a time, a mark left behind to compare); macro toy photography (low warm sun, soft long shadows).
- Don't learn: any presenter's character, set, wording, music or graphics.

## Set and props

Dotted mat on oak. A glass bowl on a low wooden stand holding blue water, a sand shore and shells, labelled PERAGAAN (a demonstration, not to scale). A gauge stick on the front of the bowl with two clips, TINGGI (high) and RENDAH (low). A Moon ball (cratered grey-cream) with a small stand tagged BULAN. A round lamp on a post as the Sun, tagged MATAHARI, with a dial plate "46%". A ceramic cup. A title card. One hero: amber shirt (the style's accent).

## Shot list (one take)

| # | s | Framing, angle, move | Why |
|---|---|---|---|
| 1 | 0–4.5 | medium on hero + bowl + ball, slow push in | the question; hook is the ball lifting beside the water |
| 2 | 4.5–9.5 | tilt down to the bowl and gauge, rise of water, clips snap to high and low | the cause, read on an object |
| 3 | 9.5–14 | follow the ball away to its stand, push on the hero's face, then the calming water | the turn |
| 4 | 14–19.5 | crane up/pan to the lamp, rise to read 46% | the Sun and the one number |
| 5 | 19.5–25 | down to the gauge: new small swing, clips close up (signature shot: the clips slide together) | the answer, "less than half" |
| 6 | 25–30 | pull back over the set: cup lands beside the Moon ball, hero looks up and waves, title card drops | the ending echoes the opening ball |

## Beat sheet

0.2 question · 2 ball lifted · 5 ball at the rim, water climbs both edges · 5.7 and 6.7 clips snap (wide apart) · 10 ball taken away (music drops out) · 12 ripples die down, face relaxed · 14.5 lamp clicks on · 17 dial reads 46% · 20 small swing · 22.5 clips slide closer · 25.5 cup down beside the Moon (clink) · 26.5 title card, hero waves.

## Cue map (120 BPM, bar = 2 s, C major)

| Bars | Section | Music |
|---|---|---|
| 0–5 s | question | marimba question figure, shaker |
| 5–10 | the tide | swelling vibraphone, kick joins, rises with the water |
| 10–14 | Moon gone | thin: one bowed-vibe chord, near-silence |
| 14–20 | Sun | warm glockenspiel + light groove |
| 20–25 | small tide | half-strength groove |
| 25–30 | goodbye | groove ends, one chord held under the title |

Exact line times come from the recorded voice (`tools/timeline.py` → `src/vo.js`); picture and sound read the same cue times.

## Sound design

| Section | Ambience | Foley | Music |
|---|---|---|---|
| question | quiet room | ball lift pop, water slosh | marimba |
| tide | room | water swell, two clip snaps | rising |
| Moon gone | room | whoosh, ball set down (wood knock), drips settling | almost silent |
| Sun | room | lamp switch, dial ticks, bell on 46% | warm |
| small tide | room | small lap, two soft clips | light |
| ending | room | cup clink, card thump, glock | held chord |

## Subtitles and titles

Style's dark plate, Manrope 800, one cue per line held until the next. In-world words only on objects: BULAN, MATAHARI, 46%, TINGGI, RENDAH, PERAGAAN, and the title card.

## Narration (T1)

Planned: six lines, about 400 spoken characters at ~15 chars/s. Measured: this voice reads faster (17.2 chars/s), so a seventh line ("Untungnya, Bulan masih setia di sana...") was added: 7 lines, 25.74 s of 30 s = 85.8 %, 0.6 s between lines. The window is narrow (25.5 to 25.75 s of speech): refit the lines if the voice or speed changes. ElevenLabs voice 2lcxSPWqG78QhJnKPyMX, speed 1.1, eleven_multilingual_v2; 745 characters sent in all.
