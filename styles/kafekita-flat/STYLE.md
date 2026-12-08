# KafeKita Flat — Style Prompt

> Personal style of this fork (AnimasiKita 2.0), derived from the library's Tabletop App Flythrough (`styles/desktop-flythrough`). For our own films; not part of the library gallery.
> Flat-vector people with an ink outline stand at a small 3D world on a sunlit desk (a bar, a counter, a workbench made of rounded slabs) and *do* the topic with their hands: every cause and every step is a real object or an action on the table, one unbroken camera follows them, and a narrator speaks over almost the whole film.
> References (grammar only): macro toy photography (low warm sun, long soft shadows); flat editorial illustration of people (round heads, dot eyes, ink outline); product demo films that show a process by doing it. Never copy their characters, layouts, logos or music.

Demo films (read them after your treatment exists, for technique only): `films/kafekita` (KafeKita, QR/NFC café ordering, 40 s) and `films/kopi-kurang-sedap-v2` ("Kopi Kurang Sedap?", home coffee brewing, 45 s). See [DEMO.md](DEMO.md).

## 1. Essence, and what it is not

- **The desk is the world.** A matte paper mat with a regular dot grid on a light oak desk, one low warm sun from the back-left, long soft shadows. The set (a bar, a counter, phone cards, a table) is built on the mat from rounded slabs.
- **People are flat-vector figures in a 3D world.** Rounded shapes in flat fills (no shading, no texture), a dark ink outline `#1c1612`, two or three warm colours plus skin; round head, dot eyes, a simple mouth. They are the only flat-shaded things in the frame: the set and the props around them take the sun and cast shadows, and so do the people.
- **Reactions carry the meaning.** A face (eyes, brows, mouth, cheeks), a head turn and one gesture say "sour", "too slow", "glad" before any word does. Close on the face for every reaction.
- **Causes and recipe steps are objects or actions on the table, never pages of abstract typography.** A wrong temperature is a kettle dial in red; "1:15" is a scale display reading 300 g while water pours; "fresh beans" is a bag label and a grinder turning. A step is shown by a hand doing it. Words in the world are only the keywords and numbers printed on those objects.
- **Props are concrete and rounded**: RoundedBox slabs, lathe-turned cups and kettles, voxel-style ticks and crosses, in satin or matte materials, each one recognisable at a glance in a phone-sized frame.
- **One take**, no cuts. The camera glides, pushes in on faces, tilts down to causes, whips between stops and pulls back to close on the whole set with a title card lying on the table.
- **Everything lands on the beat**, every action has a sound, and the voice explains the topic from start to finish (tier T1).

Not Swiss motion typography (no floating type pages, no abstract lists of rules); not voxel or pixel people (voxels are for props only); not flat 2D motion graphics (the world has depth, light and shadow); not a screen recording.

## 2. Materials & rendering

- three.js (r170), physically based, neutral tone mapping, 1080×1920 vertical, 30 fps. 1 world unit = 1000 canvas px; the mat's top is y = 0.
- **Light and desk**: `engine/world.js` as is: dotted mat (sizes multiples of 0.06), procedural oak, sun about 20° up from the back-left with a 4096 soft shadow map that follows the camera target, cool-sky / warm-ground hemisphere fill, faint room environment, exponential fog thinned as the camera pulls back.
- **People** (`engine/people.js`): flat `MeshBasicMaterial` fills; the outline is an inverted hull of each part in ink, back faces only, 0.018 × the figure's height. Height = 14 × cell (cell 0.0088–0.009, so about 0.12–0.126 units: a cup is about a quarter of a person's height). Proportions: big round head (radius 0.19 H) with a hair cap, bean torso, capsule limbs, ball hands, flat ink shoes. Rig: root (feet, yaw) → hinge (lies flat ↔ stands; `lean` tips it forward from the feet) → squash → spin → body, with a head group pivoting at the neck and one-bone arms that reach world points.
- **Props**: `rbox()` (RoundedBox) slabs and lathe/cylinder solids in `MeshStandardMaterial` (roughness 0.4–0.9), casting and receiving shadows; voxel props (`engine/voxel.js`) for ticks, crosses and small symbols. Labels and displays are canvas textures drawn at 3× on the object's face. Liquids, steam, grounds and beans are real geometry (a disc that rises, billboarded steam ribbons, instanced beans), not icons.
- **Post, per frame** (`engine/post.js`, values from `engine/main.js`): 10–20 sub-frames with Halton jitter and a shutter that shrinks with camera speed (a streak never exceeds about 8 px); depth of field behind a focus plane at 1.25 × the subject distance only (aperture 2, max blur 5 px); bloom 0.12 over threshold 1.1; grade amount 0.12, warmth 0.04, contrast 0.1, saturation 1.1, no lift.

## 3. Colour logic

- The KafeKita palette is the default (`engine/cards.js` → `COL`, *cool grey and amber*): paper `#e5e9ed`, dot `#c8cfd7`, card `#fdfdfc`, ink `#20252b`, mute `#7f8790`, **accent amber `#e8890c` for what matters now**; support teal `#2f8fb0`, plum `#8a5a9e`, cream `#f4e3b5`, mustard `#f2c14e`; haze `#e6e4e1`.
- **Red `#d23a3a` only for trouble** (a wrong value, an error), **green `#3c9c6e` only for success** (a tick, the right value). A wrong value turns green when it is fixed, on the same object.
- **People**: the hero wears the accent (shirt `#e8890c`, trousers `#6b4430`, hair `#3a2419`, skin `#f2c29b`); others in warm, muted support colours (e.g. `#c2ab95` / `#8a7464`, `#c4533a` / `#4a3226`, `#e3a83c` with a cream hat), varied skin tones. Cheeks `#f09a86`, tongue `#e0707a`. Never neon, never two people in the accent.
- Props in natural material colours (ceramic cream, coffee browns, steel, wood), with one coloured set piece (e.g. a teal bar `#3f6f7d` with a cream top) to hold the frame.
- **Brand use** (marketing films): the brand colour becomes the accent and the hero's shirt; the brand's UI prints on phone cards; the ground stays light.

## 4. Type & subtitles

- **In the world, only keywords and numbers on objects**: a display (`20.0 g`, `300 g 1:15`), a dial (`94°C`), a label (`disangrai 2 MINGGU lalu`), a price, a table number; and the title card lying on the table at the end. No floating type, no lists of rules, no captions in the world.
- Every text meant to be read is in `ctx.read` and passes `core/render/readcheck.mjs`: fully in frame, above the subtitle plate, held for at least characters / 15 + 1.5 s (1.5 s minimum), seen from 25° or more for flat print, or printed on a standing or tilted face (a display tilted towards the camera, a standing bag label).
- Fonts: Manrope (sans, 600–800: titles, pills, subtitles) and DM Mono (labels and numbers), both OFL, fetched by the film's `tools/fonts.sh`. No system faces.
- **Subtitle plate** (`engine/index.html`): one cue per spoken line, one language, a dark rounded plate (`rgba(32,37,43,.78)`, radius 22 px, 960 px wide, centred on the subtitle band below), white Manrope 800 at 46 px, centred, up to two lines. A cue appears with its line and **stays until the next line starts** (`makeSubs(..., { hold: 'next' })`, the default), so it is held at least speech + 0.6 s.
- **Subtitle band** (`SUBTITLE_BAND` in `engine/captions.js`, default **0.79**): the subtitle block is centred at 79 % of the frame height and occupies about **0.75–0.83** of it (the plate with one or two lines). Why: it reads as ordinary subtitles (a lower-third band), it does not stick to the bottom edge, and it stays clear of the social-platform UI (Reels, Shorts, TikTok) that covers roughly the bottom 12–17 % and the right side. To move the subtitles, change only that one constant (or pass `makeSubs(..., { band })`); never move them with CSS in `index.html`, and never change hold, timing or the karaoke highlight to make room.
- Nothing meant to be read sits in the band while a subtitle shows: keep signs, displays, title cards and CTAs above 0.75 of the height (or move them in a pause).
- The camera keeps its subject above centre with a fixed vertical view offset of 170 px (`makeRig(..., { voff: 170 })`, the default), so heads stay in frame in close-ups and nothing that matters sits under the plate or the Reels/Shorts UI.

### Voice-over

- **Tier T1** (DIRECTOR.md §4, `ANIMASIKITA.md`): every scene has narration; coverage ≥ 85 % of the film; no gap without narration longer than 1.5 s. Plan about 15 characters per second (Genesius at 1.1); a 45 s film needs about 39 s of speech, about 580 characters.
- **Voice**: ElevenLabs "Genesius" (`2lcxSPWqG78QhJnKPyMX`), model `eleven_multilingual_v2`, speed 1.1, always passed explicitly with `--voice`. The key comes only from the user's `ELEVENLABS_API_KEY` environment variable, passed to the child process; never written to a file, log or UI.
- **Language**: conversational Bahasa Indonesia by default (avoid colloquial words starting with "ng-"); numbers written as digits in `text` and spelled out in `say`; Whisper's spelling of a correctly spoken line goes in `asr` (spelling and numerals only).
- Short lines, one idea each; the picture shows what the line says at that moment, and the line's keyword or number is visible on an object while it is spoken.

## 5. Motion quality

- 30 fps, one steady tempo (120 BPM by default, `anim.js` `BEAT`/`BAR`); hops, pops and impacts on the 16th grid, big moments on downbeats.
- **People act**: they blink every couple of seconds, lean towards what they handle (`lean` 0.1–0.15), turn their heads to look, and react with a full expression change (`M.face({ eyes, mouth, brow, browY, cheeks })`): sour = squeeze eyes, o-mouth, brows up, a shiver; bitter = tongue out, head shake, a fanning hand; flat = half eyes, flat mouth, a shrug; glad = happy eyes, grin, cheeks, an arm up.
- **Hands do the work**: an arm reaches a world point (`M.arm(s, { target })`), grips, carries and tips a prop along a path; the prop follows the hand, not the other way round. Keep the arm's stretch under about 1.4 (the engine clamps at 0.6–1.45; above 1.4 the sleeve reads as rubber).
- **Props**: pop on with overshoot when they enter, hop with squash when they move, settle with a small land. Liquids rise, steam breathes, beans pour, a grinder's crank turns at a steady rate, display numbers count up on the 16th.
- Idle is a blink, a breath or a small bounce, never a dead hold of more than about 1.5 s.

## 6. Camera grammar

| Move | What it expresses | Typical keys (dist, el) | Can serve |
|---|---|---|---|
| Push in on the face (slight orbit) | the reaction, the feeling | 0.32–0.36, 0.14–0.16 | a sip, a wait, a surprise, a glad moment |
| Tilt down to the cause beside the person | why it happened | 0.33–0.38, 0.42–0.52 | the wrong object: a dial, a timer, a half spoon, an old label |
| Rise to read a display or label | the number that matters | 0.26–0.32, 0.12–0.32 (towards the tilted face) | a scale, a dial, a price, a phone screen |
| Medium on the person at work | the action, hands and prop together | 0.46–0.56, 0.24–0.42 | weighing, grinding, pouring, tapping |
| Whip between stops (0.3–0.5 s, banking) | the next step | — | a process moving on |
| Pull back over the whole set | it all works together; the end | 0.74–0.84, 0.26–0.38 | the turn to the solution; the finale with the title on the table |
| Hold with a small shake | impact | amplitude 0.0012–0.002 | a pop of gear, a title landing |

- One take, no cuts. Targets are live subjects (`ctx.subj[name](t)`); at a key where a whip starts the target rests (`{ ease: 1 }`). Shots are written in `shots.js` as `[t, target, dist, az, el, fov, offset?, { ease }?]`, fov 50.
- The camera reads the face and the cause in turn: face (reaction) → cause (object) → back to the face, or onward to the next step.
- The film closes on a pull-back that frames the person, the finished thing (the cup, the paid order) and the title card lying on the table.

## 7. Sound palette

- **Score** (`audio/compose.py`, VCSL samples, CC0): marimba, vibraphone and bowed vibraphone, glockenspiel accents, shaker, claps, a synthesized kick (short sine sweep) and bass. One key, about one chord per 2 s bar; a tentative loop for the problem, a lift at the turn, a light groove for the solution, one chord held under the title to the end.
- **The voice leads**: under tier T1 the score is a bed. Music ducks about 12 dB while the voice speaks, and the mix asserts that during every line the voice is **at least 6 dB above the music** (`audio/mix.py` fails the build otherwise; lower `MUSIC_GAIN`).
- **Foley** (`audio/foley.py`): every action has a sound, synthesized (no third-party recordings): ceramic clinks, sips, bean clicks, grinder grit, a pouring stream, steam hiss, scale beeps, pops (a marimba note from the current chord plus a sweep; a flattened note for a bad cause), a muted two-note "wrong", bells for a success, whooshes sized by the measured camera speed (`tools/camspeed.mjs`). Pitched foley takes its notes from `music/harmony.json`.
- **Mix**: about −16 LUFS before delivery; `core/render/mux.sh` masters to −14 LUFS, true peak ≤ −1 dBTP.

## 8. Native moves

- **Sip and react.** The person lifts the cup, sips, and the face changes; the camera is already on the face. *Fits:* a taste, a first impression, a moment of doubt or delight.
- **Cause pops beside the cup.** After a reaction, the object that explains it pops onto the table next to the person in its "wrong" state (red on a dial, a long timer, half a spoon, an old date). *Fits:* a symptom and its cause; a bad habit and its result.
- **Clear the bar, gear pops on.** The old thing is pushed aside, and the tools of the solution pop onto the table one by one on the beat while the camera pulls back. *Fits:* the turn from problem to fix; a product arriving.
- **Recipe as action.** Each step is one action by the hands with its number on an object: weigh (display counts to 20.0 g), grind (crank turns, beans become grounds), pour (water spirals, the scale reads 300 g · 1:15), tap (a phone card confirms). *Fits:* a how-to, onboarding, a process, an order flow.
- **Wrong to right on the same object.** A red value on a dial or display turns green when the person fixes it. *Fits:* a setting, a measurement, a status.
- **Hand-off.** A prop hops from one place (or person) to another along an arc and lands with a thump. *Fits:* an order to the kitchen, a delivery, a hand-over.
- **Title on the table.** The finale's title card drops onto open table space with a small shake, steam or sparkles around the satisfied person. *Fits:* every ending.
- From the base style, still native: sticker pop and reverse pop of phone cards and props, the impact ring, a messenger arc between cards, UI that rises out of a printed screen.

## 9. Pitfalls of the medium

- **Something in front of the face**: a held cup, a kettle, a grinder, a fanning hand or steam crossing the face kills the reaction. Place tall props beside the person, not between them and the camera; thin the steam during a sip; check every reaction frame.
- **Heads cropped** in vertical close-ups: keep the view offset at 170 px (330 crops heads at face distance 0.32–0.36).
- **Rubber arms**: a reach beyond about 1.4 × the arm looks wrong. Move the person or the prop instead (a small hop), and check the largest stretch over the film.
- **`visible = 0`**: three.js hides an object only when `visible === false`; a numeric 0 shows it. `set()` coerces with `!!vis`; do the same in your own code.
- **Text on objects that cannot be read**: a label too long for its face (shorten it, drop the header, enlarge the font), a display hidden by its own platform or by a cup, flat print seen from too low. Tilt displays towards the camera and run `readcheck.mjs` until every entry is OK.
- **Props in the foreground of later shots**: a prop that belongs to one beat and is still there two shots later blocks the frame. Pop it on for its beat and pop it off after.
- **Title card cropped or under the plate**: reframe the finale or move the card; check it with `readcheck`.
- **Wrong scale**: a cup or a phone too large next to a 0.12-unit person reads as a toy for giants; keep everyday objects at their real ratio to the person.
- **A scene without narration** fails T1: write the script to the 85 % coverage first, then time the picture to the voice (`tools/timeline.py` writes `src/vo.js`).
- **Abstract type creeping back**: if a step can only be shown with a floating sentence, find the object or action that says it instead.

## 10. Engine

In `engine/` (three.js r170 + Canvas 2D). Copy `engine/*.js` into the film's `src/` and `engine/index.html` to the film's folder; the engine files work as they are, the film is yours to write. Details and APIs: [engine/README.md](engine/README.md).

- **Use as is**: `world.js`, `post.js`, `camera.js`, `anim.js`, `captions.js`, `people.js`, `cards.js` (change only `COL`), `voxel.js` (props only), `main.js`, `index.html` (change the title).
- **Write your own** (take the techniques from the demo films, not their stories): `src/film.js` (set, props, people, timeline, sound events, `ctx.read`), `src/shots.js` (camera keys), `src/props.js` (the topic's objects), `lines.json` (script), `tools/timeline.py` (voice on the film clock, writes `src/vo.js`), `tools/subs.py`, `audio/compose.py`, `audio/foley.py` (event types), `audio/mix.py`, `build.sh`, `CREDITS`, `TREATMENT.md`.
- **Build order** (the template is `films/kopi-kurang-sedap-v2/build.sh`): fonts → sampler `--need` → ElevenLabs (cached) → `asr_check` → `timeline.py` → `events.mjs` → `camspeed.mjs` → `compose.py` → `foley.py` → `mix.py` (≥ 6 dB assert) → `narration_coverage.py --dur <s>` (`NARR_STRICT=1`) → `subs.py` + `srt.py` → `readcheck.mjs` → `video.mjs` → `mux.sh` → poster still with `?nosub`.

## 11. Variation space

The agent decides for each film: the set (a bar, a counter, a shop shelf, a desk with phone cards), the people (one hero or a small cast) and their palette within §3, the props and their wrong/right states, the structure, the tempo within §5, the language of the voice.

- **Structures**: three symptoms, one fix (a how-to); the old way against the new way on the same table (a product); one order followed from phone to kitchen to table (a service flow); a day in the life at one counter.
- **Openings**: a sip and a puzzled face; a long queue and a sigh; a phone card lighting up beside the hero.
- **Endings**: the satisfied person with the finished thing and the title on the table; a pull-back over every station of the flow; the brand card dropping beside the cup.
- **Default for marketing films** in this fork: product explainers, service flows, how-tos and promotions for small businesses (cafés, shops, apps) start from this style unless the brief calls for something else.
