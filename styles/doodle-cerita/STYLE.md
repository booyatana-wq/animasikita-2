# Doodle Cerita — Style Prompt

> Personal style of this fork (AnimasiKita 2.0). Its engine grew out of the KafeKita Flat engine (`styles/kafekita-flat/engine`: post, motion helpers, rig), but the people, the village sets, the cut camera and the karaoke subtitles are its own. For our own films; not part of the library gallery.
> Doodle people with big round heads and stick limbs act out a story in a small 3D Indonesian village (a timber warung with a tin roof, rice fields, a village road, a house, the cooperative's barn). Every cause and every step is a real object or an action in that village, the film is cut wide / medium / close on the voice, and a narrator speaks over almost the whole film under bold karaoke subtitles.
> References (grammar only): short explainer cartoons for phones (doodle heads, stick limbs, word-by-word captions); toy-like village dioramas in daylight. Never copy their characters, sets, logos or music.

Demo film (read it after your treatment exists, for technique only): `films/kenapa-petani-miskin` ("Kenapa Petani Miskin Padahal Panen Melimpah?", 60 s). See [DEMO.md](DEMO.md).

## 1. Essence, and what it is not

- **Every film has its own world.** `engine/env.js` holds nine (the night sky, the Moon, a beach, a forest, a city street, a bedroom, a kitchen, a yard, the village), each at several hours and in several palettes; the topic picks the world, and no film repeats the world and palette of the three before it (`tools/visual_lint.mjs`). The village described below is one of them, the world of farming and shop stories; the materials, the doodles and the toy-like simplicity are the same in all.
- **The village** (the default, for stories set there). A sunny midday under a blue sky with painted clouds; warm sandy ground; sets built from simple shapes with flat painted textures (planks, zinc, burlap, plaster, roof tiles). Every scene happens at a place the audience knows from daily life.
- **People are doodles.** A big cream ball for a head with a dark ink rim, a 2D face (two eyes with pupils, line brows, a line mouth, blush cheeks when glad), a short tapered shirt (batik kawung, plain, or stripes), long black stick arms and legs, tiny black feet. They stand in the 3D world, take the sun and cast shadows.
- **Faces carry the feeling.** Five expressions (netral, senang, sedih, kesal, kaget), a blink, a head turn and one gesture say "puzzled", "cheated", "glad" before any word does.
- **Anti-abstract rule: causes and steps are objects or actions, never floating typography or diagrams.** A price drop is a roadside price board whose card flips from Rp 6.500 to Rp 5.000; a chain of middlemen is a sack hopping from hand to hand while a price tag grows; rising costs are fertiliser, seed, tractor rent and diesel taking banknotes off the table; the solution is a barn, a dryer, a stack of packed rice. Words in the world are only signs, labels, prices and the title spanduk.
- **One story, one thread.** Follow one person and one object (Pak Darto and his one sack of gabah) through every set, so each cut has a reason.
- **The ending stays in the world.** The last beat never cuts to a flat card on an empty ground: a doodle shows the follow and subscribe buttons on a cardboard sign, a chalkboard or a phone, with the film's world and the closing object alive around it (`engine/ending.js`), and the camera pushes in slowly. The buttons come up with the call itself ("Komen di bawah …"); while the narrator still asks the viewer, the doodle thinks it over and no button shows.
- **Cut, don't fly.** Wide to set the place, medium for the action, close for the face or the number. Cuts land on the voice.
- **The voice explains from start to finish** (tier T1) and the karaoke subtitles carry every word.

Not KafeKita Flat (no desk, no dotted mat, no one-take flythrough, no flat-vector people); not 2D motion graphics; not an infographic with icons and arrows; not a slideshow of title cards.

## 2. Materials & rendering

- three.js (r170), physically based, neutral tone mapping, 1080×1920 vertical, 30 fps. **Units are metres**: a doodle person is 1.5–1.66 m tall (a child about 1.25 m); a rice sack is about 0.54 m.
- **World** (`engine/world.js`): sun from the front-left (`SUNDIR` (−0.55, 1.35, 0.75)), 4096 soft shadow map whose box follows the camera target and grows with the shot distance; sky-blue / warm-sand hemisphere fill; a faint room environment; linear haze fog 40–160 m; a sky dome with a cloud band that follows the camera; sandy ground tile every 8 m.
- **People** (`engine/people-doodle.js`): head `MeshStandardMaterial` cream `#f6f1e7` with an inverted-hull ink rim; the face is a canvas decal on a slightly larger sphere patch, one cached canvas per expression and blink; shirts are lathe bodies with a printed tile; limbs are thin black cylinders with ball hands. Rig as KafeKita's: root (feet, yaw) → hinge → squash → spin → body, a head group at the neck, one-bone arms that reach world points.
- **Sets and props** (`engine/scenes.js`): RoundedBox slabs and simple solids in matte materials, casting and receiving shadows; painted canvas textures for planks, zinc, burlap, plaster; signs and labels are canvas faces drawn at 3×.
- **Post** (`engine/post.js`, values in `engine/main.js`): sub-frame accumulation with Halton jitter; motion blur sub-frames and the adaptive shutter are clamped inside the current shot so no frame blends two shots; depth of field focused at 1.4 × the target distance (aperture 1.6, max blur 4 px); bloom 0.08 over 1.2; grade amount 0.14, warmth 0.1, contrast 0.08, saturation 1.08.

## 3. Colour logic

- **Earthy village + blue sky.** Sky `#3f8fd8` → `#86bfe8` → `#d9ecf4`; sand ground `rgb(200,136,84)`; planks `rgb(214,178,128)` / `rgb(176,132,84)`, posts `#8a5a32`, zinc `#8d8378`, plaster `#e9dcc4`, roof tiles `#b5523a`, rice gold `#e3b64a`, leaves `#3f8f3a`, burlap `#d8c09a` (`engine/scenes.js` → `PAL`).
- **Signs**: red `#c4362b` with yellow `#f3cf4a` lettering (shop signs), cream boards with ink lettering (titles), green `#3c9c6e` with white (the cooperative, the good outcome).
- **Red only for loss and trouble** (a falling price, money leaving), **green only for the solution** (the cooperative, a price restored).
- **People**: the hero in batik kawung, mustard `#d39a2c` with brown print `#6a3a12`, and a brown peci `#6b4226`; others in plain or striped shirts in muted warm colours (red, teal, blue, ochre), headscarves, caping hats, caps. Never neon, never two people in the hero's shirt.
- Money is pink-red notes `#e86a6a` with a pale edge; a thin stack for a poor sale, a thick stack for the good ending.

## 4. Type & subtitles

- **In the world, only signs, labels, prices and the title**: the warung sign, price boards (`Rp 6.500 per kg`), a truck's side (`TENGKULAK`), cost signs (`PUPUK`, `BENIH`, `SEWA TRAKTOR`, `SOLAR`), the barn's sign, a rice-pack label, and the title spanduk at the start and the end. Illustrative prices carry no `contoh` label or stamp: they are typed "ilustrasi" in the film's FACTS.md, and the narration says they are an example where it matters.
- Every text meant to be read is in `ctx.read` and passes `core/render/readcheck.mjs`: fully in frame, above the karaoke line, held for at least characters / 15 + 1.5 s (1.5 s minimum). Mark only decoration that is not meant to be read as `pass`.
- Fonts: Manrope (sans, 600–800: signs, titles, subtitles) and DM Mono (small labels), both OFL, fetched by the film's `tools/fonts.sh`. No system faces.
- **Karaoke subtitles** (`engine/captions.js` mode `'karaoke'`, `#kara` in `engine/index.html`): each voice line is cut into chunks of at most 4 words and 24 characters; the chunk being spoken shows in white Manrope 800 at 62 px with a 12 px dark outline `#1d140d`, centred on the subtitle band below; **the word being spoken sits in a yellow box** `#f7cf2f` with dark text, an ink ring and a drop shadow. Word times come from the ASR (`words.json`) through `tools/timeline.py`, mapped onto the displayed words by letter position.
- **Subtitle band** (`SUBTITLE_BAND` in `engine/captions.js`, default **0.79**): the subtitle block is centred at 79 % of the frame height and occupies about **0.75–0.83** of it (one karaoke line of a chunk ≤ 24 characters). Why: it reads as ordinary subtitles (a lower-third band), it does not stick to the bottom edge, and it stays clear of the social-platform UI (Reels, Shorts, TikTok) that covers roughly the bottom 12–17 % and the right side. To move the subtitles, change only that one constant (or pass `makeSubs(..., { band })`); never move them with CSS in `index.html`, and never change hold, timing or the karaoke highlight to make room.
- Nothing meant to be read sits in the band while a subtitle shows: keep signs, displays, title cards and CTAs above 0.75 of the height (or move them in a pause).
- The camera keeps its subject a little above centre (`VOFF = 140`): the karaoke band owns the lower third, so nothing that matters sits there.

### Voice-over

- **Tier T1** (DIRECTOR.md §4, `ANIMASIKITA.md`): every scene has narration; coverage ≥ 85 % of the film; no gap without narration longer than 1.5 s. Plan about 15–17 characters per second (Genesius at 1.1); a 60 s film needs about 52 s of speech, about 900 characters.
- **Voice**: ElevenLabs "Genesius" (`2lcxSPWqG78QhJnKPyMX`), model `eleven_multilingual_v2`, speed 1.1, always passed explicitly. The key comes only from the user's environment, passed to the child process; never written to a file, log or UI.
- **Speech check is mandatory, with the `medium` Whisper model** for Bahasa Indonesia (`core/tts/asr_check.py --lang id --model medium`): the small model mishears Indonesian words that are spoken correctly and misses real errors. A line passes with 0 mismatches; fix the text (a word the voice slurs, a comma that should be a full stop) and regenerate, rather than loosening the check. Its `words.json` also drives the karaoke.
- **Language**: conversational Bahasa Indonesia; numbers as digits in `text`, spelled out in `say`; short sentences, one idea each; the line's keyword is visible on an object while it is spoken.

## 5. Motion quality

- 30 fps, 120 BPM grid (`anim.js` `BEAT`/`BAR`); landings, pops and flips on the 16th, big moments on downbeats.
- **People act**: they walk along routes (stick legs swing, a small bob), carry with both hands, hand things over, turn their heads, blink every few seconds, and change expression on the word that motivates it. Arms reach world points (`M.arm(s, { target })`); keep the stretch under about 1.4.
- **Objects tell the cause**: sacks drop and squash onto a pile, price cards flip down, a scale's needle swings, banknotes leave a stack one by one, a truck drives off, barn doors swing open, packs pop on with overshoot.
- Idle is a blink, a breath, a small head sway or a beat bounce; never a dead hold longer than about 1.5 s.

## 6. Camera grammar

| Shot | What it expresses | Typical keys (dist m, el rad, fov) | Can serve |
|---|---|---|---|
| Wide (establishing, slow push-in) | where we are, who is there | 8–13, −0.07–0.1, 50 | the opening, a new set, the final title |
| Medium-wide push-in | the place and the people together | 7.5–9, −0.07, 50 | an opening that must read faces and the sign at once |
| Medium (one or two people) | the action, hands and object | 3–6, 0.08–0.2, 40–42 | a sale, a hand-over, carrying, loading |
| Close (face or object) | the reaction or the number | 1.2–3.5, 0.1–0.3, 40–42 | a face, a price board, a tag, a stack of notes |
| Chain follow | an object moving from hand to hand | 3–4, 0.2–0.55, 42 | a sack passing through middlemen |
| Shake | impact | small | a price drop, a door slam |

- **Cuts follow the voice**: every shot starts on a word time (`beats.js`: `W(id, k)` is the start of word k of line id), usually 0.05–0.1 s before the word. Scene changes sit about 0.35 s before the scene's first line.
- **Hold**: a shot holds at least about 1.2 s, and **at least 2.2 s for the closing medium** before the final wide; the final wide holds the title spanduk until the end (it must pass readcheck).
- Inside a shot the camera makes one small move (a push-in, a drift, a follow); shots are written in `shots.js` as `[t, target, dist, az, el, fov, offset?, { ease }?]`, az 0 = camera on +z looking towards −z.
- Never put a person between the lens and the face or sign the shot is about; check every shot's first and last frame.
- **No still shots** (`engine/grammar.js`): every beat has at least one camera move (establishing, push-in, pull-out, orbit, a light handheld), and the last beat a push-in or an orbit (`ctaPush`).

## 7. Sound palette

- **Score** (`audio/compose.py`, VCSL samples, CC0): marimba, vibraphone, bowed vibraphone, glockenspiel accents, claps, shaker, suspended cymbal, synthesized kick and bass. One key; a tentative loop for the problem scenes, a lift at the turn to the solution, a warm groove to the end; section changes on the scene boundaries (`SC`, the same as `src/beats.js`).
- **The voice leads**: the music ducks under the voice and the mix asserts the voice is at least 6 dB above it during every line.
- **Foley** (`audio/foley.py`), synthesized, no recordings: sack thumps, the scale, the price board flips, a truck, banknotes, barn doors, birds and a breeze; whooshes on cuts that need them.
- **Mix**: about −16 LUFS before delivery; `core/render/mux.sh` masters to −14 LUFS, true peak ≤ −1 dBTP.

- **The CTA swells**: the score opens up under the last beat (`engine/swell.py`), still at least 6 dB under the voice.

## 8. Native moves

- **Follow one object.** One sack (or one product, one letter) goes from set to set; its state changes tell the story (weighed, tagged, carried, sold, packed). *Fits:* supply chains, processes, "where does it go".
- **Price board flip.** A roadside board's card swings down over the old price. *Fits:* a price change, a before/after number.
- **Hand to hand.** The object hops along a line of people, each taking a cut (a tag grows, notes leave). *Fits:* middlemen, bureaucracy, fees.
- **Costs take the notes.** Cost signs pop up around a stack of banknotes and each takes some away. *Fits:* expenses, debts, why little is left.
- **The barn opens.** Doors swing open on the solution: storage, a dryer, packed goods with their own label. *Fits:* the turn to a fix, a cooperative, a shared tool.
- **The money comes back.** The thick stack is handed to the hero at the same place the story began; friends cheer; the final wide reads the title. *Fits:* every happy ending.

## 9. Pitfalls of the medium

- **Figures too small in the wide**: a wide that reads the sign but not the faces loses the audience. Use a medium-wide push-in on the opening so the people read, and keep the sign and title in frame (`readcheck`).
- **A closing shot that flashes by**: keep the closing medium ≥ 2.2 s by moving the scene boundary (to the end of the previous line), not by stretching the voice.
- **Someone walking through the lens** at the start of a shot: start walk routes beside the camera's line of sight, not on it.
- **Headscarf covering the face**: the scarf's opening must be centred on the face decal (+z); check every scarfed character face-on.
- **Camera through walls** on the village road: keep the camera inside the road's walls; tighten the azimuth or the distance.
- **Signs cut by the frame edge** or under the karaoke line; reframe and check with `readcheck`.
- **ASR with the small model**: false mismatches on Indonesian and missed real ones; always `--model medium`.
- **Abstract type creeping back**: if a cause can only be shown with a floating sentence, find the object or action that says it.
- **A scene without narration** fails T1: write the script to 85 % coverage first, then time the picture to the voice.

## 10. Engine

In `engine/` (three.js r170 + Canvas 2D + DOM subtitles). Copy `engine/*.js` into the film's `src/` and `engine/index.html` into the film's folder; the engine files work as they are, the film is yours to write. Details and APIs: [engine/README.md](engine/README.md).

- **Use as is**: `world.js`, `post.js`, `camera.js`, `anim.js`, `captions.js`, `cards.js`, `people-doodle.js`, `main.js`, `index.html` (change the title). `scenes.js` is the village kit: use its sets and props as they are and add your own builders next to them.
- **Write your own** (take the techniques from the demo film, not its story): `src/beats.js` (scene and shot boundaries from the voice), `src/film.js` (sets, people, props, timeline, sound events, `ctx.read`), `src/shots.js` (camera keys), `lines.json`, `tools/timeline.py` (writes `src/vo.js` with word times), `tools/subs.py`, `audio/compose.py`, `audio/foley.py`, `audio/mix.py`, `build.sh`, `CREDITS`, `TREATMENT.md`.
- **Build order** (the template is `films/kenapa-petani-miskin/build.sh`): fonts → sampler → ElevenLabs (cached) → `asr_check --lang id --model medium` → `timeline.py` → `events.mjs` → `compose.py` → `foley.py` → `mix.py` (≥ 6 dB assert) → `narration_coverage.py --dur <s>` → `subs.py` → `readcheck.mjs --step 0.1` → `video.mjs` → `mux.sh` → poster still.

## 11. Variation space

The agent decides for each film: the village sets used (and new ones built the same way: a market, a school, a clinic, a harbour), the cast and their shirts and hats within §3, the object followed, the structure, the tempo within §5, the language of the voice.

- **Structures**: three causes and one solution (an explainer); a day in one person's life; one object followed from start to end; a question asked at the start and answered at the end in the same place; a small fable with a lesson.
- **Openings**: the title spanduk over a busy place with the hero in it; a puzzled face; an everyday scene with one thing wrong.
- **Endings**: back at the place the story began, changed; the hero and friends cheering under the title; a pull-back over the village.
- **Use for**: education, storytelling and entertainment (explainers on social and economic topics, public information, fables). **KafeKita Flat stays the default for marketing films.**
