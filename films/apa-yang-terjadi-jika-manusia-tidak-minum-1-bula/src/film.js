// "Apa yang terjadi jika manusia tidak minum 1 bulan": one take over the KafeKita desk. Two friends behind a small café table.
// The question is a desk calendar "1 BULAN" beside an empty cup; the friend deals four urine-colour cards (CUKUP → BAHAYA);
// the hero holds his head at the empty cup (pusing, lemas, mulut kering, susah fokus); an hourglass "3 HARI" runs out;
// a red stamp on the calendar and the hero sweeps it off the table; the friend slides a glass of water across; he drinks; the title lands.
// The voice-over clock is in vo.js (tools/timeline.py); every action below is cued to the words.
import * as THREE from 'three';
import { makePerson } from './people.js';
import * as K from './cards.js';
import * as P from './props.js';
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, V, arc, beatBounce, squash, hops } from './anim.js';
import { VO, DUR as VDUR } from './vo.js';

export const DUR = VDUR;
export const END = { credit: 1e9 };       // no sign-off in a user's film
export { VO };
export const MAT = [2.4, 3.0];
const C = K.COL, Y = P.TABLE.TOP;

// ── timeline (film seconds, cued to the words: see vo_el/timeline.json) ──
export const T = {
  // v1 0.15–6.07 "Apa yang terjadi kalau kita tidak minum selama sebulan? Tubuh memberi tanda jauh lebih awal."
  cup1: [.35, .8, 1.5, 1.95], puzzled: [1.2, 4.5], q: [1.45, 4.3], cal: 2.3, finger: [3.35, 5.0],
  // v2 6.67–12.27 "Lihat dulu warna pipis. Kuning muda berarti cukup. Kuning tua sampai cokelat, tanda kurang minum."
  stand: 6.72, deal: [6.75, 11.0], cards: [8.18, 9.72, 10.3, 10.52], cukup: 9.16, wave: 11.12, worried: [10.9, 12.8],
  // v3 12.87–17.83 "Kalau dibiarkan, kepala mulai pusing, badan lemas, mulut kering, dan susah fokus."
  head: [12.95, 15.05], lemas: [15.07, 15.95], cup2: [15.85, 16.15, 16.75, 17.1], dizzy: [16.95, 18.25],
  // v4 18.43–24.01 "Tanpa air sama sekali, orang umumnya hanya bertahan sekitar 3 hari. Jadi bukan sebulan."
  hg: 18.45, run: 21.9, three: 21.62, stamp: 22.38, hop: [22.45, 22.72], sweep: [22.85, 23.3], fall: [23.3, 23.66], calOut: 24.15, back: [23.75, 24.05], hgOut: 24.35,
  // v5 24.61–29.32 "Mulai sekarang, cek warna pipismu, kalau pekat, segera minum segelas air."
  glass: 24.55, push: [24.75, 25.15], slide: [24.95, 25.5], take: [25.62, 25.92], drink: [25.92, 27.25], down: [27.25, 27.6],
  c0: 26.31, c2: 27.3, title: [26.62, 26.92], glad: 27.62, cheer: [27.95, 29.5], thumbs: [27.75, 29.6],
};

// ── places on the table (x across, z towards the camera; the people stand behind the table at z = HZ) ──
const HZ = -.13, HX = -.14, FX = .17;
const AT = {
  cal: V(-.235, Y, -.035), cup: V(-.085, Y, -.04), stand: V(.085, Y, .045), hg: V(-.03, Y, .035),
  glassFrom: V(.112, Y, -.05), glassMid: V(.062, Y, -.05), glassTo: V(-.038, Y, -.05), title: V(-.12, Y, .058), calFloor: V(-.375, 0, -.01),
};
const HERO = { shirt: C.accent, trousers: '#6b4430', hair: '#3a2419', skin: '#f2c29b' };
const FRIEND = { shirt: '#c4533a', trousers: '#4a3226', hair: '#20140e', skin: '#c98d62' };

export function build(ctx) {
  const { world, ev } = ctx, scene = world.scene;
  ctx.fx = { flash: 0 };
  const add = o => (scene.add(o), o);

  // the table and the desk around it
  add(P.makeTable());
  {
    const pen = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .15, 20), P.mat('#2a3042', .35)); body.rotation.z = Math.PI / 2; pen.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.0065, .02, 20), P.mat('#c9ccd4', .3, { metalness: .6 })); tip.rotation.z = -Math.PI / 2; tip.position.x = .085; pen.add(tip);
    pen.position.set(.5, .0065, .3); pen.rotation.y = -.7; pen.traverse(o => o.castShadow = true); scene.add(pen);
    for (let i = 0; i < 3; i++) { const n = new THREE.Mesh(P.rb(.11, .0016, .11, .002), P.mat(i === 2 ? '#bfe2f3' : '#9fd0ea', .85)); n.position.set(-.55, .0008 + i * .0016, .3); n.rotation.y = -.25 + i * .04; n.castShadow = n.receiveShadow = true; scene.add(n); }
    const jug = new THREE.Group(); jug.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .045, .12, 32), new THREE.MeshStandardMaterial({ color: '#dfe9ee', roughness: .08, transparent: true, opacity: .35, depthWrite: false })));
    const jw = new THREE.Mesh(new THREE.CylinderGeometry(.038, .042, .08, 32), new THREE.MeshStandardMaterial({ color: P.WATER, roughness: .1, transparent: true, opacity: .6 })); jw.position.y = -.018; jug.add(jw);
    jug.position.set(.5, .06, -.36); jug.traverse(o => o.castShadow = true); scene.add(jug);
  }
  // soft window light patches
  { const [c, x] = K.canvas(512, 512, 1); x.filter = 'blur(26px)'; x.fillStyle = 'rgba(255,236,205,1)'; for (const [a, b] of [[60, 60], [270, 60], [60, 270], [270, 270]]) x.fillRect(a, b, 180, 180); x.filter = 'none';
    const lm = new THREE.MeshBasicMaterial({ map: world.tex(c), transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [px, pz, s, r] of [[-.45, .35, 1.1, .5], [.6, -.5, .9, .5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .8), lm); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(px, .0003, pz); m.renderOrder = 1; scene.add(m); } }

  // ── props ──
  const cup = add(P.makeCup()), glass = add(P.makeGlass()), cal = add(P.makeCalendar(world)), stand = add(P.makeStand(4)), hg = add(P.makeHourglass(world)), title = add(P.makeTitle(world));
  const cards = [0, 1, 2, 3].map(k => add(P.makeSwatchCard(world, k)));
  const question = add(P.makeQuestion(.032)), drop = add(P.makeDrop(.011));
  const stars = [0, 1, 2].map(() => add(P.makeSparkle(.01, C.mustard))), sparks = [0, 1, 2, 3].map(() => add(P.makeSparkle(.011)));
  const ringM = (col = C.accent) => { const m = add(new THREE.Mesh(new THREE.RingGeometry(.96, 1, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }))); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
  const rings = [[T.cal, AT.cal, C.accent], [T.stand, AT.stand, C.accent], [T.hg, AT.hg, C.accent], [T.three, AT.hg, C.red], [T.slide[1], AT.glassTo, C.accent], [T.title[1], AT.title, C.accent]].map(([t0, p, col]) => ({ m: ringM(col), t0, p }));
  const cardRings = [[T.cukup, 0, C.green], [T.c0, 0, C.green], [T.c2, 2, C.red]].map(([t0, k, col]) => ({ m: ringM(col), t0, k }));

  // ── the people ──
  const hero = makePerson(HERO, {}, .018, 'hero'); scene.add(hero.root);
  const friend = makePerson(FRIEND, {}, .018, 'friend'); scene.add(friend.root);
  const moves = [[T.hop[0], T.hop[1], HX, HX - .055], [T.back[0], T.back[1], HX - .055, HX]].map(([t0, t1, a, b]) => ({ t0, t1, from: V(a, 0, HZ), to: V(b, 0, HZ), h: .025 }));

  // ── text in the world meant to be read: [id, text, t0, t1, corners(), pass?] ──
  const rect = (mesh, w, h, fx = [-.5, .5], fy = [-.5, .5]) => () => { mesh.updateMatrixWorld(true); return [[fx[0], fy[0]], [fx[1], fy[0]], [fx[0], fy[1]], [fx[1], fy[1]]].map(([x, y]) => V(x * w, y * h, .001).applyMatrix4(mesh.matrixWorld)); };
  const cardRead = (k, t0, t1) => [`card${k}`, P.SWATCH[k][1], t0, t1, rect(cards[k].userData.face, P.CARD.w, P.CARD.h, [-.4, .4], [-.42, -.2])];
  ctx.read = [
    ['calendar', '1 BULAN', T.cal + .3, 4.55, rect(cal.userData.front, cal.userData.w, cal.userData.h, [-.4, .4], [-.4, .3])],
    cardRead(0, T.cards[0] + .1, 12.75), cardRead(1, T.cards[1] + .1, 12.75), cardRead(2, T.cards[2] + .1, 12.75), cardRead(3, T.cards[3] + .1, 12.75),
    ['hourglass', '3 HARI', T.hg + .35, 22.1, rect(hg.userData.sign, hg.userData.sw, hg.userData.sh, [-.42, .42], [-.32, .32])],
    ['title1', 'Tidak Minum 1 Bulan?', T.title[1] + .05, VDUR + 1, rect(title.userData.front, title.userData.w, title.userData.h, [-.44, .3], [-.08, .42])],
    ['title2', 'CEK WARNA PIPISMU', T.title[1] + .05, VDUR + 1, rect(title.userData.front, title.userData.w, title.userData.h, [-.44, .32], [-.4, -.2])],
  ];

  // ── sound events ──
  const E = (t, type, o = {}) => ev.push({ t, type, ...o });
  E(T.cup1[0], 'lift'); E(T.cup1[1] + .1, 'empty'); E(T.cup1[3], 'clink'); E(T.q[0], 'pop', { k: 0 });
  E(T.cal, 'pop', { k: 1, bad: 1 }); E(T.finger[0], 'ding', { soft: 1 });
  E(T.stand, 'pop', { k: 2, good: 1 }); T.cards.forEach((t, k) => { E(t - .3, 'flick'); E(t, 'card', { k }); });
  E(T.cukup, 'ok'); [0, 1, 2].forEach(i => E(T.wave + i * .1, 'hop', { k: i + 1 })); E(T.worried[0] + .2, 'worry');
  E(T.head[0], 'throb', { d: 1.8 }); E(T.lemas[0], 'slump'); E(T.cup2[0], 'lift'); E(T.cup2[1] + .1, 'empty'); E(T.cup2[3], 'clink'); E(T.dizzy[0], 'dizzy', { d: 1.2 });
  E(T.hg, 'pop', { k: 3, bad: 1 }); E(T.hg + .2, 'sand', { d: T.run - T.hg - .2 }); E(T.three, 'wrong'); E(T.run, 'tick');
  E(T.stamp, 'stamp'); E(T.hop[0], 'hop'); E(T.hop[1], 'land', { v: .4 }); E(T.sweep[0] + .05, 'swipe'); E(T.sweep[0] + .1, 'scrape', { d: T.sweep[1] - T.sweep[0] }); E(T.fall[1], 'thud');
  E(T.back[0], 'hop'); E(T.back[1], 'land', { v: .4 }); E(T.calOut, 'out'); E(T.hgOut, 'out');
  E(T.glass, 'pop', { k: 0, good: 1 }); E(T.push[0] + .05, 'slide', { d: T.slide[1] - T.push[0] }); E(T.slide[1], 'clink', { glass: 1 });
  E(T.take[1], 'lift'); E(T.drink[0] + .15, 'gulp', { d: T.drink[1] - T.drink[0] - .3 }); E(T.down[1], 'clink', { glass: 1 });
  E(T.c0, 'pop', { k: 0, good: 1 }); E(T.c2, 'pop', { k: 2, bad: 1 });
  E(T.title[0] - .1, 'drop'); E(T.title[1], 'titleLand'); E(T.glad, 'glad');

  // ── subjects for the camera ──
  const tmpV = new THREE.Vector3();
  Object.assign(ctx.subj, {
    hero: () => hero.root.position.clone().add(V(.02, .165, .03)), face: () => hero.headPos(0, -.1).add(V(0, 0, .02)),
    ff: () => friend.headPos(0, -.1).add(V(0, 0, .02)), heroMid: () => hero.root.position.clone().add(V(.03, .15, .03)),
    cal: () => cal.userData.front.getWorldPosition(tmpV).clone().add(V(0, .002, 0)), calW: () => V(-.27, .12, -.035),
    deal: () => V(.11, .14, -.02), cards: () => AT.stand.clone().add(V(0, .016, -.004)), hg: () => AT.hg.clone().add(V(0, .03, .025)),
    two: () => V(.015, .15, -.06), drink: () => V(-.075, .145, -.03), finale: () => V(-.025, .13, -.02),
  });

  // ── helpers ──
  const popS = (t, t0, t1 = 1e9, dur = .38) => t < t0 || t >= t1 + .26 ? 0 : back(seg(t, t0, t0 + dur), 2.4) * (1 - ss(seg(t, t1, t1 + .25)));
  const BB = [];   // [object, roll] faced to the camera after the rig has moved it
  const billboard = (g, roll = 0) => BB.push([g, roll]);
  const reach = (M, s, target, w = 1, rest = {}) => {
    M.arm(s, { x: rest.x || 0, z: rest.z ?? s * .22 }); if (w <= 0 || !target) return;
    const r = M.handPos(s); const k = M.arm(s, { target: r.lerp(target, clamp(w)) });
    if (window.__reach) window.__reach.push([+(window.__t || 0).toFixed(2), M.name, s, +k.toFixed(2)]);
  };
  const L5 = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
  const win = (t, a, b, fi = .25, fo = .25) => ss(seg(t, a, a + fi)) * (1 - ss(seg(t, b - fo, b)));

  // the cup in the hero's right hand (s = +1, screen right): [x, y, z, tiltX] on the table, at the mouth, tipped up (it is empty)
  const cupPath = (t, [g0, g1, g2, g3], hx) => {
    const onT = [AT.cup.x, Y, AT.cup.z, 0], mouth = [hx + .013, .158, -.066, -.95], tip = [hx + .013, .162, -.066, -1.45];
    if (t < g0 || t >= g3) return onT;
    if (t < g1) { const u = eio(seg(t, g0, g1)), p = L5(onT, mouth, u); p[1] += .012 * arc(u); return p; }
    if (t < g2) return L5(mouth, tip, Math.sin(Math.PI * seg(t, g1, g2)));
    const u = eio(seg(t, g2, g3)), p = L5(mouth, onT, u); p[1] += .01 * arc(u); return p;
  };

  // ── per frame ──
  const update = t => {
    window.__t = t; BB.length = 0;
    // ── the hero: hops (to the calendar and back), lean, sway (headache), slump (lemas), a glad hop
    const hp = hops(t, moves, moves[0].from);
    const ache = t >= T.head[0] && t < T.dizzy[1], sway = ache ? .05 * Math.sin((t - T.head[0]) * 3.2) * win(t, T.head[0], T.dizzy[1], .4, .4) : 0;
    const slump = win(t, T.lemas[0], T.lemas[1] + .3, .3, .35);
    const gladHop = .02 * arc(seg(t, T.glad, T.glad + .4)), idle = t > T.glad + .5 ? beatBounce(t, T.glad + .5, DUR, .005) : { y: 0, sq: 1 };
    const hpos = hp.pos.clone(); hpos.y += gladHop + idle.y;
    let lean = .06 * win(t, T.cup1[0] - .1, T.cup1[3] + .1) + .14 * win(t, T.hop[1], T.sweep[1] + .15, .15, .2) + .06 * win(t, T.take[0] - .15, T.take[1] + .1, .15, .1) - .05 * slump;
    const yaw = -.38 * win(t, T.stamp, T.back[0] + .1, .25, .25);
    hero.set({ pos: hpos, yaw, lean, sq: squash(t, hp.lands, hp.takeoffs, hp.air, .6) * idle.sq * (1 - .07 * slump), tiltZ: sway });
    // head: looks at the cup, the calendar, the friend, the cards, the hourglass
    let hy = 0, hr = 0, hpi = 0;
    if (t < T.cal) hpi = .12 * win(t, .2, 1.2);
    if (t >= T.puzzled[0] && t < T.puzzled[1]) { hr = .18 * win(t, T.puzzled[0], T.puzzled[1], .3, .3); hy = -.35 * win(t, T.cal + .1, 3.5, .3, .3); }
    if (t >= 3.4 && t < 6.7) hy = .38 * win(t, 3.4, 6.9, .3, .3);
    if (t >= 6.7 && t < 12.9) { hy = .3 * win(t, 6.7, 12.9, .3, .3); hpi = .28 * win(t, 7.9, 12.9, .3, .3); }
    if (t >= T.lemas[0] && t < T.lemas[1] + .3) hpi = .22 * slump;
    if (t >= T.dizzy[0] && t < T.dizzy[1]) { hr += .1 * Math.sin((t - T.dizzy[0]) * 9) * win(t, T.dizzy[0], T.dizzy[1]); hy = .12 * Math.sin((t - T.dizzy[0]) * 6) * win(t, T.dizzy[0], T.dizzy[1]); }
    if (t >= 18.4 && t < 22.35) { hpi = .3 * win(t, 18.4, 22.35, .3, .2); hy = .18 * win(t, 18.4, 22.35, .3, .2); }
    if (t >= T.stamp && t < T.back[0]) hpi = .2 * win(t, T.stamp, T.back[0], .2, .2);
    if (t >= T.glass && t < T.take[0]) { hy = .4 * win(t, T.glass, T.take[0] + .2, .25, .25); }
    if (t >= T.glad) hr = .1 * Math.sin(Math.PI * seg(t, T.glad, T.glad + .6));
    hero.head(hy, hr, hpi);
    // face
    let F = { eyes: 'dot', mouth: 'smile' };
    if (t >= T.cup1[1] && t < T.cup1[2]) F = { eyes: 'dot', mouth: 'flat', brow: .1 };
    if (t >= T.puzzled[0] && t < T.puzzled[1]) F = { eyes: 'dot', mouth: 'flat', brow: .3, browY: .015 };
    if (t >= T.finger[0] + .3 && t < 6.7) F = { eyes: 'wide', mouth: 'o', brow: .2, browY: .02 };
    if (t >= 6.7 && t < T.worried[0]) F = { eyes: 'dot', mouth: 'smile', brow: .1 };
    if (t >= T.worried[0] && t < 12.95) F = { eyes: 'dot', mouth: 'sad', brow: .35, browY: .01 };
    if (t >= T.head[0] && t < T.lemas[0]) F = { eyes: 'squeeze', mouth: 'sad', brow: .45, browY: .015 };
    if (t >= T.lemas[0] && t < T.cup2[1]) F = { eyes: 'half', mouth: 'flat', brow: .25, browY: -.01 };
    if (t >= T.cup2[1] && t < T.cup2[2] + .15) F = { eyes: 'half', mouth: 'tongue', brow: .3 };
    if (t >= T.cup2[2] + .15 && t < T.dizzy[1]) F = { eyes: 'squeeze', mouth: 'o', brow: .4, browY: .01 };
    if (t >= T.dizzy[1] && t < T.three) F = { eyes: 'dot', mouth: 'sad', brow: .3 };
    if (t >= T.three && t < T.stamp) F = { eyes: 'wide', mouth: 'o', brow: .45, browY: .025 };
    if (t >= T.stamp && t < T.back[1]) F = { eyes: 'dot', mouth: 'flat', brow: -.35 };
    if (t >= T.back[1] && t < T.glass) F = { eyes: 'dot', mouth: 'smile', brow: 0 };
    if (t >= T.glass && t < T.drink[0]) F = { eyes: 'wide', mouth: 'grin', brow: .15, browY: .02 };
    if (t >= T.drink[0] && t < T.down[0]) F = { eyes: 'happy', mouth: 'flat', brow: .1 };
    if (t >= T.down[0]) F = { eyes: 'happy', mouth: 'grin', cheeks: ss(seg(t, T.glad, T.glad + .3)), brow: .15 };
    hero.face(F); hero.blink(F.eyes === 'dot' && (t + .7) % 2.7 < .12);

    // ── the friend: listens, raises a finger, deals the cards, worries, pushes the glass, thumbs up
    const fIdle = t > T.glad + .5 ? beatBounce(t, T.glad + .75, DUR, .005) : { y: 0, sq: 1 };
    const fpos = V(FX, fIdle.y + .015 * arc(seg(t, T.finger[0], T.finger[0] + .35)), HZ);
    const fLean = .1 * win(t, T.deal[0], T.deal[1], .3, .3) + .15 * win(t, T.push[0] - .2, T.push[1] + .2, .2, .25);
    friend.set({ pos: fpos, yaw: 0, lean: fLean, sq: fIdle.sq });
    {
      let y = -.35, r = 0, p = 0;
      if (t >= T.finger[0] && t < T.finger[1]) y = -.1;
      if (t >= T.deal[0] && t < 12.9) { y = -.3 * win(t, T.deal[0], 12.9, .3, .3); p = .3 * win(t, T.deal[0], 12.9, .3, .3); }
      if (t >= 18.4 && t < 22.35) { y = -.35; p = .28 * win(t, 18.4, 22.35, .3, .2); }
      if (t >= T.glass && t < T.slide[1]) { y = -.25; p = .25 * win(t, T.glass, T.slide[1] + .1); }
      if (t >= T.glad) r = -.08 * Math.sin(Math.PI * seg(t, T.glad + .1, T.glad + .7));
      friend.head(y, r, p);
      let G = { eyes: 'dot', mouth: 'smile' };
      if (t >= T.puzzled[0] + .5 && t < T.finger[0]) G = { eyes: 'dot', mouth: 'smile', brow: -.1 };
      if (t >= T.finger[0] && t < T.finger[1] + .4) G = { eyes: 'dot', mouth: 'grin', brow: -.15, browY: .02 };
      if (t >= T.worried[0] && t < 18.4) G = { eyes: 'dot', mouth: 'sad', brow: .35, browY: .012 };
      if (t >= 18.4 && t < T.stamp) G = { eyes: 'wide', mouth: 'flat', brow: .3 };
      if (t >= T.stamp && t < T.glass) G = { eyes: 'dot', mouth: 'grin', brow: 0 };
      if (t >= T.glad) G = { eyes: 'happy', mouth: 'grin', cheeks: ss(seg(t, T.glad + .2, T.glad + .5)) };
      friend.face(G); friend.blink(G.eyes === 'dot' && (t + 1.9) % 3.1 < .12);
    }

    // ── the cup: on the table; lifted to the mouth (empty) twice
    {
      const seq = t < 8 ? T.cup1 : T.cup2, k = cupPath(t, seq, hpos.x);
      cup.position.set(k[0], k[1], k[2]); cup.rotation.set(k[3], Math.PI, 0);
      cup.visible = true;
    }
    // ── the glass: pops on by the friend, pushed across, taken, drunk, put down
    {
      const s = popS(t, T.glass); glass.visible = s > .002;
      if (glass.visible) {
        let p, rx = 0;
        if (t < T.push[0]) { p = AT.glassFrom.clone(); p.y += .03 * arc(seg(t, T.glass, T.glass + .38)); }
        else if (t < T.slide[1]) {
          const a = eio(seg(t, ...T.push)) * .45, b = eo(seg(t, T.push[1] - .05, T.slide[1]));
          p = AT.glassFrom.clone().lerp(AT.glassTo, t < T.push[1] ? a : .45 + .55 * b); p.y += 0;
        } else p = AT.glassTo.clone();
        const S9 = [hpos.x + .012, .16, -.066], H9 = [hpos.x + .05, .124, -.058];
        if (t >= T.take[0] && t < T.down[1]) {
          const a = eio(seg(t, T.take[1], T.drink[0])), dn = eio(seg(t, ...T.down));
          if (t < T.drink[0]) { p = AT.glassTo.clone().lerp(V(...S9), a); p.y += .012 * arc(a); rx = -.6 * a; }
          else if (t < T.down[0]) { p = V(...S9); rx = -.6 - .5 * Math.sin(Math.PI * .5 * seg(t, T.drink[0], T.drink[1])); }
          else { p = V(...S9).lerp(AT.glassTo, dn); p.y += .01 * arc(dn); rx = -1.1 * (1 - dn); }
        }
        glass.position.copy(p); glass.rotation.set(rx, 0, t > T.push[0] && t < T.slide[1] + .2 ? .04 * Math.sin((t - T.push[0]) * 20) * (1 - seg(t, T.push[0], T.slide[1] + .2)) : 0);
        glass.scale.setScalar(s);
        glass.userData.level(t < T.drink[0] + .1 ? 1 : lerp(1, .25, seg(t, T.drink[0] + .1, T.drink[1])));
      }
    }
    // hero's arms. s = +1 (screen right): the cup, the glass. s = -1 (screen left): the head, the calendar, a cheer.
    {
      let tg = null, w = 0, rest = {};
      for (const g of [T.cup1, T.cup2]) if (t >= g[0] - .25 && t < g[3] + .25) { cup.updateMatrixWorld(true); tg = cup.localToWorld(cup.userData.handle.clone()); w = win(t, g[0] - .25, g[3] + .25); }
      if (t >= T.take[0] - .25 && t < T.down[1] + .25) { glass.updateMatrixWorld(true); tg = glass.localToWorld(glass.userData.grip.clone()); w = win(t, T.take[0] - .25, T.down[1] + .25); }
      if (t >= T.lemas[0] && t < T.cup2[0] - .25) rest = { x: 0, z: .08 };
      reach(hero, 1, tg, w, rest);
    }
    {
      let tg = null, w = 0, rest = {};
      if (t >= T.head[0] - .2 && t < T.lemas[0] + .2) { tg = hero.headPos(-1.0, -.15).add(V(-.006, 0, .02)); w = win(t, T.head[0] - .2, T.lemas[0] + .2, .3, .3); }
      if (t >= T.dizzy[0] && t < T.dizzy[1]) { tg = hero.headPos(-1.0, -.1).add(V(-.006, 0, .02)); w = win(t, T.dizzy[0], T.dizzy[1], .3, .3); }
      if (t >= T.lemas[0] + .2 && t < T.dizzy[0]) rest = { x: 0, z: -.08 };
      if (t >= T.hop[1] - .15 && t < T.sweep[1] + .25) {
        const u = eio(seg(t, ...T.sweep)); tg = V(lerp(-.205, -.29, u), Y + .03, AT.cal.z - .004); w = win(t, T.hop[1] - .15, T.sweep[1] + .25, .25, .25);
      }
      if (t >= T.cheer[0] && t < T.cheer[1] + .3) { const u = win(t, T.cheer[0], T.cheer[1] + .3, .25, .3); rest = { x: 0, z: -(.22 + 2.3 * u - .2 * u * Math.sin((t - T.cheer[0]) * 12)) }; }
      reach(hero, -1, tg, w, rest);
    }
    // friend's arms. s = +1 (screen right): a raised finger, thumbs up. s = -1 (screen left): deals the cards, pushes the glass.
    {
      let rest = {};
      if (t >= T.finger[0] && t < T.finger[1]) { const u = win(t, T.finger[0], T.finger[1], .2, .3); rest = { x: -.3 * u, z: .22 + 2.3 * u }; }
      if (t >= T.thumbs[0] && t < T.thumbs[1]) { const u = win(t, T.thumbs[0], T.thumbs[1], .2, .3); rest = { x: -.4 * u, z: .22 + 2.0 * u }; }
      reach(friend, 1, null, 0, rest);
      let tg = null, w = 0;
      if (t >= T.deal[0] - .2 && t < T.deal[1]) {
        const flick = T.cards.reduce((a, c) => a + .012 * Math.sin(Math.PI * seg(t, c - .36, c - .14)), 0);
        tg = V(.112 - flick * .5, Y + .03 + flick * .4, -.04 + flick); w = win(t, T.deal[0] - .2, T.deal[1], .3, .35);
      }
      if (t >= T.push[0] - .3 && t < T.push[1] + .3) { tg = AT.glassFrom.clone().lerp(AT.glassTo, .45 * eio(seg(Math.min(t, T.push[1]), ...T.push))).add(V(.019, .02, 0)); w = win(t, T.push[0] - .3, T.push[1] + .3, .3, .3); }   // the hand lets go: the glass slides on alone
      reach(friend, -1, tg, w);
    }

    // ── marks over the heads
    { const s = popS(t, T.q[0], T.q[1] - .25); question.visible = s > .002; if (question.visible) { question.position.copy(hero.headPos(1.15, 1.05)); question.scale.setScalar(s); billboard(question, -.15 + .08 * Math.sin(t * 5)); } }
    { const s = popS(t, T.three, T.back[1], .3); drop.visible = s > .002; if (drop.visible) { drop.position.copy(hero.headPos(1.05, .75)); drop.position.y -= .006 * seg(t, T.three, T.back[1]); drop.scale.setScalar(s); billboard(drop, .3); } }
    stars.forEach((st, k) => { const s = popS(t, T.dizzy[0] + k * .08, T.dizzy[1] - .2, .3); st.visible = s > .002; if (st.visible) { const a = (t - T.dizzy[0]) * 5 + k * 2.09; st.position.copy(hero.headPos(Math.cos(a) * 1.25, 1.25)); st.position.z += Math.sin(a) * .02; st.scale.setScalar(s); billboard(st, a); } });
    sparks.forEach((sp, k) => { const t0 = T.glad + .05 + k * .12, s = popS(t, t0, 29.7); sp.visible = s > .002; if (sp.visible) { const a = k * 1.6 + .5; sp.position.copy(hero.headPos(Math.cos(a) * 1.7, .5 + Math.sin(a) * 1.0)); sp.scale.setScalar(s * (1 + .15 * Math.sin(t * 6 + k))); billboard(sp, t * .8 + k); } });

    // ── the calendar: pops on, stamped red, swept off the table, falls to the desk, pops out
    {
      const s = popS(t, T.cal, T.calOut); cal.visible = s > .002;
      if (cal.visible) {
        const p = AT.cal.clone(); let rz = 0, rx = 0, ry = .12;
        p.y += .03 * arc(seg(t, T.cal, T.cal + .38));
        if (t >= T.sweep[0]) { const u = eio(seg(t, T.sweep[0] + .05, T.sweep[1])); p.x = lerp(AT.cal.x, -.34, u); rz = .15 * u; }
        if (t >= T.fall[0]) { const u = seg(t, ...T.fall); p.copy(V(-.34, Y, AT.cal.z).lerp(AT.calFloor, u)); p.y = lerp(Y, 0, ei(u)) + .02 * arc(u); rz = .15 + 1.35 * eio(u); rx = -.2 * u; }
        const land = t - T.fall[1]; if (land > 0 && land < .3) p.y += .006 * Math.sin(Math.PI * land / .3) * (1 - land / .3);
        cal.position.copy(p); cal.rotation.set(rx, ry, rz); cal.scale.setScalar(s);
        cal.userData.stamp(popS(t, T.stamp, 1e9, .3));
      }
    }
    // ── the card stand and the four cards: dealt from the friend's hand, one per word; then they hop "tanda kurang minum"; later two flash again
    place(stand, t, T.stand, 1e9, AT.stand);
    cards.forEach((cd, k) => {
      const tl = T.cards[k], t0 = tl - .34; cd.visible = t >= t0;
      if (!cd.visible) return;
      const slot = AT.stand.clone().add(stand.userData.slot(k)), u = seg(t, t0, tl);
      const from = friend.handPos(-1).add(V(0, .006, .004));
      const p = u < 1 ? from.lerp(slot, eio(u)) : slot.clone(); if (u < 1) p.y += .045 * arc(u);
      let hop = 0; for (const [tw, kk] of [[T.wave + k * .1, k], [T.c0, 0], [T.c2, 2]]) if (kk === k) hop += .008 * arc(seg(t, tw, tw + .25));
      p.y += hop;
      const land = t - tl, sq = land > 0 && land < .2 ? 1 - .15 * Math.sin(Math.PI * land / .2) : 1;
      cd.position.copy(p); cd.rotation.set(-stand.userData.lean * eio(Math.min(1, u * 1.3)), (1 - u) * .8, (1 - u) * 1.2); cd.scale.set(1 / Math.sqrt(sq), sq, 1);
      cd.scale.multiplyScalar(stand.scale.x || 1);
    });
    // ── the hourglass: pops on nearly run out; the last sand falls; pops out
    if (place(hg, t, T.hg, T.hgOut, AT.hg, { ry: -.1 })) {
      const u = lerp(.22, 0, seg(t, T.hg + .2, T.run)); hg.userData.sand(u, t < T.run);
      const d = t - T.three; if (d > 0 && d < .5) hg.rotation.z = .05 * Math.sin(d * 50) * (1 - d / .5);
    }
    // ── the title tent drops onto the table
    {
      const u = seg(t, ...T.title), d = t - T.title[1]; title.visible = t >= T.title[0];
      title.position.copy(AT.title); title.position.y += (1 - ei(u)) * .35 + (d > 0 && d < .35 ? .006 * Math.sin(Math.PI * d / .35) * (1 - d / .35) : 0);
      const sq = d > 0 && d < .2 ? 1 - .2 * Math.sin(Math.PI * d / .2) : 1; title.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); title.rotation.y = .12;
    }
    // rings: landings, the title; green/red rings on the cards
    rings.forEach(({ m, t0, p }) => { const d = t - t0, on = d > 0 && d < 1; m.visible = on; if (on) { m.position.set(p.x, Y + .0006, p.z); m.scale.setScalar(.03 + d * .12); m.material.opacity = .6 * (1 - d); } });
    cardRings.forEach(({ m, t0, k }) => { const d = t - t0, on = d > 0 && d < .8; m.visible = on; if (on) { const cd = cards[k]; m.position.copy(AT.stand).add(stand.userData.slot(k)); m.position.y = Y + .0008; m.position.z += .005; m.scale.setScalar(.02 + d * .05); m.material.opacity = .9 * (1 - d / .8); } });
    ctx.fx.flash = 0;
  };
  function place(g, t, t0, t1, p, extra = {}) {
    const s = popS(t, t0, t1); g.visible = s > .002; if (!g.visible) return false;
    g.position.copy(p); g.position.y += .03 * arc(seg(t, t0, t0 + .38)) + (extra.dy || 0); g.scale.setScalar(Math.max(.002, s)); g.rotation.set(extra.rx || 0, extra.ry || 0, extra.rz || 0);
    return true;
  }
  update.after = cam => { const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
    for (const [g, roll] of BB) { if (roll === null) g.rotation.set(0, e.y, 0); else { g.rotation.set(e.x, e.y, 0, 'YXZ'); g.rotateZ(roll); } } };
  return update;
}
