# Doodle Cerita engine

Reusable files for films in the Doodle Cerita style (`../STYLE.md`), copied from `films/kenapa-petani-miskin`. Copy `*.js` into the film's `src/` and `index.html` into the film's folder (change its `<title>`).
They import `three` (the page's import map) and `/core/lib.js` (the library root is the page server's root, as with every film here). Units are metres.

| File | From | What it does |
|---|---|---|
| `people-doodle.js` | new for this style | `makeDoodle(pal, o, H, name)`: the doodle people (round head, face decal, printed shirt, stick limbs) on the KafeKita rig |
| `scenes.js` | new for this style | the village kit: `makeWarung`, `makeSawah`, `makeRumah`, `makeJalan` (road, cooperative barn, market stall) and the props (`makeSack`, `makeNotes`, `makeScale`, `makePriceBoard`, `makeTag`, `makeTruck`, `makePalm`, `makeWall`, `makeRiceBag`, `makeJerrycan`, `makeSlip`, `makeSpanduk`); `PAL`, `mat`, `box`, `rb`, `signCanvas`, `board`, `planeCorners` |
| `world.js` | KafeKita Flat `world.js`, reworked | `makeWorld()` → renderer, scene, camera, sun, `SUNDIR`, `tex`, sky dome with clouds; `ground(world, size, base)`, `sandTile`, `rbox`, `pill`; `SKY` |
| `camera.js` | KafeKita Flat `camera.js`, reworked for cuts | `makeRig(ctx, camera, SHOTS, SHAKES, { voff = 140 })` → `{ apply(t, jx, jy) → { tg, d }, target(t), shotAt(t), shots }` |
| `whatif.js` | new, for the Bagaimana Jika genre | `contohStamp`, `contohSign` (the CONTOH stamp), `makePriceMontage` (escalation: price tags flip to the new price one after another), `makeSplit` (twist: the losing and the gaining side of one set), `makeEndCard` (the CTA: channel name, follow and subscribe) |
| `captions.js` | KafeKita Flat `captions.js` + karaoke | `makeSubs(VO, END, { mode = 'karaoke' \| 'plate', hold = 'next', band = SUBTITLE_BAND, h = 1920, contoh = [] })`, `chunks(text, maxC = 24, maxW = 4)`; `SUBTITLE_BAND = 0.79` (centre of the subtitle block, fraction of the frame height; both modes) |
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

## captions.js

- `'karaoke'` (default): each line in `VO` (`{ id, t0, t1, zh, words }`, `zh` is the displayed text whatever the language) is cut by `chunks()`; the current chunk shows in `#kara`, the current word gets class `on`. `words[i]` is the start of displayed word i on the film clock (from `tools/timeline.py`); without it the words are spread evenly.
- `'plate'`: KafeKita's dark plate, one cue per line in `#sub .zh`, held until the next line.
- `?nosub` hides the subtitles (for the poster still).

## whatif.js (Bagaimana Jika)

A what-if film is imagination, not a statistics report: its numbers are round illustrations, and every one of them is labelled CONTOH on screen (`docs/genre-bagaimana-jika/CONTOH.md`, the script lint's `ilustrasi` check).

- `contohStamp(ctx2d, cx, cy, h, { text, col, tilt })` draws the stamp on any canvas; `contohSign(lines, signOpts, stamp = true)` is `signCanvas` with the stamp in its top-right corner.
- `makePriceMontage([{ name, from, to, fromNote?, toNote? }], { spacing = 1.02, contoh = true })`: a row of price tags on stakes. `userData.set(t, t0, { step = 1, popD = .35, flipD = .45 })`: tag i pops up at `t0 + i·step` and its new-price card flips down over the old one. Every card is stamped CONTOH unless `contoh: false` (only for a sourced fact). `userData.tags[i].head / .card` are world-corner getters for `ctx.read`; `userData.A.cam` frames the whole row.
- `makeSplit({ left: { title, col }, right: { title, col }, w = 6, d = 3.2, contoh = false })`: one set split down the middle by a white divider, each half tinted, a head sign at the back of each (`YANG RUGI` red, `YANG UNTUNG` green by default). `userData.set(u)` 0..1 reveals it; place the people of each side at `userData.A.left` / `.right`; `userData.heads` for `ctx.read`.
- `makeEndCard({ channel = '', follow = 'FOLLOW', subscribe = 'SUBSCRIBE', col })`: the last beat (cta, the last 5 s). A board on two posts with the channel's avatar (its initial) and name, and below it the follow and subscribe buttons. `userData.set(u)` 0..1 over the beat: the board pops, then follow, then subscribe, and subscribe is pressed once near the end. With `channel: ''` the name board is left out. A portrait camera at `userData.A.cam` looking at `userData.A.target` (fov 42°) holds the card in the top half of the frame, above the subtitle band, so the CTA's subtitle reads under it. `userData.read` lists the card's words for `ctx.read`.
- Subtitles: `makeSubs(VO, END, { contoh: ['v1', 'v3'] })` (or `contoh: true` on a VO entry) shows a CONTOH stamp just above the subtitle while those lines are on. Without such lines nothing is added to the page.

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
