# Doodle Cerita engine

Reusable files for films in the Doodle Cerita style (`../STYLE.md`), copied from `films/kenapa-petani-miskin`. Copy `*.js` into the film's `src/` and `index.html` into the film's folder (change its `<title>`).
They import `three` (the page's import map) and `/core/lib.js` (the library root is the page server's root, as with every film here). Units are metres.

| File | From | What it does |
|---|---|---|
| `people-doodle.js` | new for this style | `makeDoodle(pal, o, H, name)`: the doodle people (round head, face decal, printed shirt, stick limbs) on the KafeKita rig |
| `scenes.js` | new for this style | the village kit: `makeWarung`, `makeSawah`, `makeRumah`, `makeJalan` (road, cooperative barn, market stall) and the props (`makeSack`, `makeNotes`, `makeScale`, `makePriceBoard`, `makeTag`, `makeTruck`, `makePalm`, `makeWall`, `makeRiceBag`, `makeJerrycan`, `makeSlip`, `makeSpanduk`); `PAL`, `mat`, `box`, `rb`, `signCanvas`, `board`, `planeCorners` |
| `world.js` | KafeKita Flat `world.js`, reworked | `makeWorld(domain?, opts?)` → (no arguments: the village daylight, as before; with a domain: that world of `env.js`) renderer, scene, camera, sun, `SUNDIR`, `tex`, sky dome with clouds; `ground(world, size, base)`, `sandTile`, `rbox`, `pill`; `SKY` |
| `env.js` | new | the environment kit: nine worlds built from set pieces, `makeEnv(world, domain, opts)`; `DOMAINS`, `TIMES`, `PALETTES`, `PARTICLE_IDS` |
| `grammar.js` | new | the shot grammar: `establishing`, `pushIn`, `pullOut`, `orbit`, `handheld`, `ctaPush`; `moveOf` (what the visual lint measures) |
| `ending.js` | new | `makeEndScene`: the CTA inside the film's world (replaces `whatif.js` `makeEndCard`) |
| `swell.py` | new | `swell(x, sr, t0, t1, db)`: the music opens up under the CTA; copy it to the film's `audio/` |
| `camera.js` | KafeKita Flat `camera.js`, reworked for cuts | `makeRig(ctx, camera, SHOTS, SHAKES, { voff = 140 })` → `{ apply(t, jx, jy) → { tg, d }, target(t), shotAt(t), shots }` |
| `whatif.js` | new, for the Bagaimana Jika genre | `makePriceMontage` (escalation: price tags flip to the new price one after another), `makeSplit` (twist: the losing and the gaining side of one set), `makeEndCard` (the CTA: channel name, follow and subscribe) |
| `captions.js` | KafeKita Flat `captions.js` + karaoke | `makeSubs(VO, END, { mode = 'karaoke' \| 'plate', hold = 'next', band = SUBTITLE_BAND, h = 1920 })`, `chunks(text, maxC = 24, maxW = 4)`; `SUBTITLE_BAND = 0.79` (centre of the subtitle block, fraction of the frame height; both modes) |
| `post.js` | KafeKita Flat (unchanged) | `makePost(renderer, scene, camera, w, h)`: sub-frame accumulation, depth of field, bloom, grade |
| `anim.js` | KafeKita Flat (unchanged) | easing re-exports, `V`, `arc`, `hops`, `squash`, `pop`, `beatBounce`, `yawTo`; `BEAT`/`BAR` (120 BPM) |
| `cards.js` | KafeKita Flat (unchanged; `world.js` and `scenes.js` need it) | `COL`, font stacks (`SANS` = Manrope as `MN`, `MONO` = DM Mono as `DM`), canvas helpers (`canvas`, `rr`, `txt`, `tag`, `grain`, `tick`, `cross`) |
| `main.js` | KafeKita Flat `main.js`, reworked for cuts | the page: `render(t)`, `DUR`, `EV`, `TEXTS`, `READY`, `DBG`; sub-frames and the adaptive shutter stay inside the current shot; shadow box and focus follow the target |
| `index.html` | new | fonts, the karaoke line `#kara` (white 62 px with outline; the current word in a yellow box), the import map |

## people-doodle.js

`makeDoodle({ shirt, print, printInk, hair, hairStyle, hat, skin, eye }, o = {}, H = 1.6, name)` → `M`.

- `print`: `'batik'` (kawung) | `'polos'` | `'garis'`; `hairStyle`: `'cap'` | `'peci'` | `'scarf'` | `'caping'` | `'topi'`; `hat` colours the peci or caping; `skin` the head (default cream `#f6f1e7`).
- `M.set({ pos, yaw, hinge, lean, sq, tiltX, tiltZ, spinX, spinZ, scale, vis })`: `pos` is the feet; yaw 0 faces +z (towards an az-0 camera).
- `M.expr(name, blink)`: `netral` | `senang` | `sedih` | `kesal` | `kaget` (`EXPR`); `M.blink(on)`; `M.face(f)` is an alias for code written for KafeKita.
- `M.head(yaw, roll, pitch)`; `M.walk(phase, amt)` swings the stick legs (phase in strides, amt 0–1).
- `M.arm(s, { target })` reaches a world point with the hand (s = −1 / +1), `M.arm(s, { x, z })` is a rest pose (x forward swing, z out to the side).
- World points: `M.handPos(s)`, `M.shoulder(s)`, `M.headPos(x, y)`, `M.mouthPos()`, `M.chest()`.

## scenes.js

- Call `setTex(world.tex)` once before building anything (the painted textures need the renderer's anisotropy).
- Every set builder returns a `THREE.Group` to place at its origin, with `userData.A` holding named anchors (local points for people, props and the camera). Signs expose world-corner getters (`userData.corners`, `userData.face`, `userData.head`, `userData.card`, `userData.label`) for `ctx.read`.
- Props with state: `makeNotes(N).userData.set(n)` shows n notes; `makeScale().userData.setNeedle(0..1)`; `makePriceBoard(a, b).userData.setFlip(0..1)` swings card B over card A.

## env.js (the worlds)

Every film picks a world for its topic, and a palette the last films did not use (Render Studio plans it: `beats.json` `visual.plan`; `tools/visual_lint.mjs` checks it).

| World | Hours (first = default) | Palettes | Set pieces (default ones first; the rest after `·`) |
|---|---|---|---|
| `desa` | siang, pagi, senja, malam | desa | warung · sawah, rumah, jalan |
| `langit` | malam, senja | indigo, lavender | bukit, bulan, rasi, teropong, pinus, galaksi · tenda |
| `angkasa` | malam | lavender, indigo, koral | kawah, bumi, planet, roket, batu |
| `pantai` | siang, senja, pagi, malam | laut, koral, mint | laut, palem, payung, perahu, karang, surya · pasirist |
| `hutan` | pagi, siang, malam, senja | kebun, mint, lavender | pohon, semak, jamur, sungai, cahaya · bedeng, pagar |
| `kota` | senja, malam, siang, pagi | bata, koral, indigo | jalan, gedung, lampu, kabel, mobil, kaki |
| `kamar` | malam, pagi, siang, senja | koral, lavender, mint, indigo | jendela, ranjang, meja, rak, karpet, lampu, poster |
| `dapur` | pagi, siang, malam, senja | mint, koral, laut | jendela, konter, kompor, kulkas, rak, lampu, meja |
| `halaman` | senja, pagi, siang, malam | kebun, koral, mint | rumah, jemuran, pagar, pohon, tanaman, setapak, gentong |

- One world: `export const WORLD = { domain: 'pantai', time: 'senja', palette: 'koral', pieces: [...], without: [...], particles: ['kabut'] }` in `film.js`; `main.js` builds it as `ctx.world.env`.
- More worlds: `const hutan = makeEnv(world, 'hutan', { time: 'malam' }).at(new THREE.Vector3(150, 0, 0))`, and `world.show(hutan)` in `update(t)` (sky, sun, fog and particles change with it).
- `palette` is a name or `{ base: 'koral', accent: '#…' }`. Particles: `bintang`, `hujan`, `debu`, `kabut`, `kunang` (fireflies).
- The stage is the clear floor at the world's origin (|x| < 1.6, −1 < z < 2.5); people stand there, scenery is behind. `env.nodes.<piece>` is a set piece to animate (`env.nodes.bulan.scale`).
- **The film's own set pieces** go in with `env.add(id, object)`, so they count in the signature. At least two per film; never a sibling film's `props.js` copied over.

## grammar.js and ending.js

`SHOTS = [establishing('A', t0, t1, target, o), pushIn(…), …]`: each helper is one shot with its move in it (`o`: `from`, `to`, `az`, `az2`, `el`, `el2`, `fov`, `off`, `hand`). At least one move in every beat, and a push-in or an orbit in the CTA.

`makeEndScene(world, { vo: VO, kind: 'karton' | 'papan' | 'hp', who, channel, callback, front })` → a group for the stage of the penutup's world (`env.add('penutup', end)`). `who` is the film's main doodle (or `makeDoodle` options); `callback` the penutup's object. 

**The buttons belong to the CTA sentence only** ("Komen di bawah, dan jangan lupa follow."), never to the question before it. `ctaCue(VO, DUR)` (grammar.js) reads both from the voice → `{ ask, cta, end }`:

- from `ask`: the doodle thinks the question over (hand to the chin, a look at the callback, an idea), the world stays alive, **no card and no button**: `pushIn('ASK', C.ask - .3, C.cta - .12, target)`;
- from `cta`: the card comes up, FOLLOW, SUBSCRIBE, then the tap and the confetti, at a pace that fits the sentence: `ctaPush('CTA', C.cta - .12, DUR, target)` (target: `end.userData.A.target` in the world).

`end.userData.set(t, C.ask, DUR)` in `update(t)`, after the other poses (with `vo` the card waits for the sentence, whatever start is given); `ctx.read.push(...end.userData.reads(C.ask, DUR))` in `build` (the words on the card pass readcheck from a 2.8 s CTA on); the pops and the click at `end.userData.cues(C.ask, DUR)`.

## captions.js

- `'karaoke'` (default): each line in `VO` (`{ id, t0, t1, zh, words }`, `zh` is the displayed text whatever the language) is cut by `chunks()`; the current chunk shows in `#kara`, the current word gets class `on`. `words[i]` is the start of displayed word i on the film clock (from `tools/timeline.py`); without it the words are spread evenly.
- `'plate'`: KafeKita's dark plate, one cue per line in `#sub .zh`, held until the next line.
- `?nosub` hides the subtitles (for the poster still).

## whatif.js (Bagaimana Jika)

A what-if film is imagination, not a statistics report: its numbers are round illustrations. They are typed "ilustrasi" in the film's FACTS.md (an internal record, where they stay honest); the narration needs no disclaimer, **no film shows a CONTOH label or stamp**, and no helper here draws one (`docs/genre-bagaimana-jika/CONTOH.md`, the script lint's `ilustrasi` check).

- `makePriceMontage([{ name, from, to, fromNote?, toNote? }], { spacing = 1.02 })`: a row of price tags on stakes. `userData.set(t, t0, { step = 1, popD = .35, flipD = .45 })`: tag i pops up at `t0 + i·step` and its new-price card flips down over the old one. `userData.tags[i].head / .card` are world-corner getters for `ctx.read`; `userData.A.cam` frames the whole row.
- `makeSplit({ left: { title, col }, right: { title, col }, w = 6, d = 3.2 })`: one set split down the middle by a white divider, each half tinted, a head sign at the back of each (`YANG RUGI` red, `YANG UNTUNG` green by default). `userData.set(u)` 0..1 reveals it; place the people of each side at `userData.A.left` / `.right`; `userData.heads` for `ctx.read`.
- `makeEndCard` (kept for the films that have it; **new films use `ending.js`**): `makeEndCard({ channel = '', follow = 'FOLLOW', subscribe = 'SUBSCRIBE', col })`: the last beat (cta, the last 5 s). A board on two posts with the channel's avatar (its initial) and name, and below it the follow and subscribe buttons. `userData.set(u)` 0..1 over the beat: the board pops, then follow, then subscribe, and subscribe is pressed once near the end. With `channel: ''` the name board is left out. A portrait camera at `userData.A.cam` looking at `userData.A.target` (fov 42°) holds the card in the top half of the frame, above the subtitle band, so the CTA's subtitle reads under it. `userData.read` lists the card's words for `ctx.read`.

## camera.js and the cut list

`SHOTS = [{ name, t0, keys: [[t, target, dist, az, el, fov, offset?, { ease }?], ...] }, ...]` in time order; a shot runs from its `t0` to the next shot's `t0`.
`target` is a `Vector3` or the name of a live subject in `ctx.subj`; az 0 puts the camera on +z looking towards −z; el and fov in radians and degrees (vertical fov). `SHAKES = [[t, amp, decay], ...]` (a shake starting at t, amp × e^(−decay·dt) for 1 s).
`rig.shotAt(t)` → `{ i, name, t0, t1 }`; `main.js` uses it to keep every sub-frame inside its shot.

## The film's side

- `src/vo.js` (written by `tools/timeline.py`): `DUR`, `VO` with word times.
- `src/beats.js`: the film clock keyed to the voice. Pattern from the demo:
  ```js
  export const L0 = id => vo(id).t0, L1 = id => vo(id).t1;
  export const W = (id, k) => /* start of word k of line id */;
  export const SC = [0, L0('v3') - .35, /* … one per scene … */, DUR];   // scene starts
  export const CUT = { A: 0, B: W('v2', 0) - .1, /* … */ };                 // shot starts
  export const P = (set, x, y, z) => /* set origin + local point, metres */;
  ```
  Keep each set at its own origin far apart (the demo uses 150 m steps on x) and show only the current one.
- `src/film.js` exports `DUR`, `VO`, `END` (`{ credit: 1e9 }` for a user's film) and `build(ctx)` → `update(t)` (optionally `update.after(camera, t)` for billboards). `build` fills `ctx.subj` (live camera targets), pushes sound events `{ t, type, … }` into `ctx.ev`, may set `ctx.fx = { flash }`, and fills `ctx.read = [[id, text, t0, t1, () => corners, pass?]]`. The demo's `film.js` has helpers worth copying: `route()` (a walking route → position, distance, walk amount, heading), `put()` (pose a doodle from one object: set, x, z, yaw, expr, walk, head, arms) and `carry()` (hold an object in front of the chest with both hands).
- `src/shots.js` exports `SHOTS` and `SHAKES`.
- Query parameters: `?n=` sub-frames per frame (default 16; drafts use 4), `?nosub`, `?off=` start offset.
