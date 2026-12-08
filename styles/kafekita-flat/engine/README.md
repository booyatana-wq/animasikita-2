# KafeKita Flat engine

Reusable files for films in the KafeKita Flat style (`../STYLE.md`). Copy `*.js` into the film's `src/` and `index.html` into the film's folder.
They import `three` (the page's import map) and `/core/lib.js` (the library root is the page server's root, as with every film here).

| File | From | What it does |
|---|---|---|
| `world.js` | `films/kafekita` (unchanged) | `makeWorld({ mat, haze })` → renderer, scene, camera, sun, desk, dotted mat; `card()`, `pill()`, `rbox()` (RoundedBox) |
| `post.js` | `films/kafekita` (unchanged) | `makePost(renderer, scene, camera, w, h)`: sub-frame accumulation, depth of field, bloom, grade |
| `anim.js` | `films/kafekita` (unchanged) | easing re-exports, `V`, `arc`, `hops`, `squash`, `pop`, `beatBounce`, `yawTo`; `BEAT`/`BAR` (120 BPM) |
| `cards.js` | `films/kafekita` (unchanged; `world.js` needs it) | `COL` (the palette), font stacks, canvas helpers (`canvas`, `txt`, `tag`, `grain`, `tick`, `cross`) |
| `voxel.js` | `films/kafekita` (unchanged) | `makeMonster()` voxel sprites: **props only** (ticks, crosses, symbols), never people |
| `camera.js` | `films/kafekita` + option | `makeRig(ctx, camera, KEYS, SHAKES, { voff = 170, w, h })`; KafeKita v1 used `voff: 330` |
| `captions.js` | `films/kafekita` + option | `makeSubs(VO, END, { hold = 'next', band = SUBTITLE_BAND, h = 1920 })`: `SUBTITLE_BAND = 0.79` centres the plate in the lower-third band (0.75–0.83 of the height); `'next'` holds each cue until the next line (T1); `'speech'` is KafeKita v1's timing |
| `people.js` | `films/kopi-kurang-sedap-v2` (KafeKita's people + head, arms, expressions; compatible with KafeKita) | `makePerson(pal, o, cell, name)` |
| `main.js` | `films/kopi-kurang-sedap-v2` | the page: render(t), TEXTS, EV, DBG, adaptive shutter, `update.after(camera)` for billboards |
| `index.html` | `films/kopi-kurang-sedap-v2` | fonts (Manrope as `MN`, DM Mono as `DM`), the subtitle plate, the import map |

## people.js

`makePerson({ shirt, trousers, hair, skin, hat? }, { sad, armUp, hat }, cell = .009, name)` → `M`, height `14 × cell`. Same hierarchy and `set()` as
KafeKita v1 and `voxel.js`, so poses, hops and squashes written for either drive it unchanged.

- `M.set({ pos, yaw, e, hinge, lean, sq, tiltX, tiltZ, spinX, spinZ, scale, vis })`: `pos` is the feet; `hinge` 0 lies flat, 1 stands; `lean` tips forward from the feet; `vis` is coerced to a boolean (three.js shows an object whose `visible` is 0).
- `M.face({ eyes, mouth, brow, browY, cheeks })`: eyes `dot | wide | squeeze | happy | half`; mouth `smile | grin | flat | o | sad | tongue`; `brow` > 0 worried, < 0 cross; `browY` lift (fraction of H); `cheeks` 0–1.
- `M.blink(on)`, `M.head(yaw, roll, pitch)` (pitch > 0 looks down).
- `M.arm(s, { target })` reaches a world point with the hand (s = −1 the figure's right, on screen left when it faces the camera; +1 the other); returns the stretch k, clamped 0.6–1.45 (keep it under about 1.4). `M.arm(s, { x, z })` is a rest pose.
- `M.handPos(s)`, `M.shoulder(s)`, `M.mouthPos()`, `M.headPos(x, y)`: world points, for props held in a hand, cups at the mouth, steam and reaction symbols.
- `M.extrude(e)`: 0 a flat sticker … 1 a full figure.

## The film's side

`film.js` exports `DUR`, `MAT`, `VO`, `END` and `build(ctx)` → `update(t)` (optionally `update.after(camera)`, called after the camera moves: billboards). `build` fills `ctx.subj` (live camera targets), pushes sound events `{ t, type, … }` into `ctx.ev`, sets `ctx.fx = { flash }` and `ctx.read = [[id, text, t0, t1, () => corners, pass?]]`. `shots.js` exports `KEYS` and `SHAKES`. `?n=` sets sub-frames, `?nosub` hides subtitles.
