// "Biji Kopi Tetap Segar": one take over the KafeKita desk. One person behind a small kitchen counter.
// A sniff of a stale cup; the causes on the counter (an open jar by a hot plate in a sunbeam; a fridge whose door keeps opening and beads the bag
// with damp); the fixes done by hand (an airtight tin, sealed; into a dark cupboard that reads cool and dry; a bag roasted 1 DES and a calendar whose
// weeks fill green up to four weeks); a fresh cup, the same sniff, joy, the title on the counter. The voice clock is in vo.js (tools/timeline.py).
import * as THREE from 'three';
import { makePerson } from './people.js';
import * as K from './cards.js';
import * as P from './props.js';
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, V, arc, beatBounce, squash, hops } from './anim.js';
import { track } from '/core/lib.js';
import { VO, DUR as VDUR } from './vo.js';

export const DUR = VDUR;
export const END = { credit: 1e9 };       // no sign-off in a user's film
export { VO };
export const MAT = [2.4, 3.0];
const C = K.COL, Y = P.BAR.TOP;

// ── timeline (film seconds, cued to the words: see vo_el/timeline.json) ──
export const T = {
  sniff1: [.25, .6, 1.25, 1.55], q: .9, qOff: 2.3, flat: 2.2, sniff2: [2.5, 2.8, 3.45, 3.7], apek: 3.8, puff: [3.6, 5.0], cupDown: [4.25, 4.6],
  point: [5.9, 7.0], lidHop: 6.36, hot: 7.2, sun: 8.7, crossJ: 8.95, outJ: 9.6,
  hopF: [9.35, 9.75], grabF: 11.7, doorA: [12.0, 12.3], shutA: [12.6, 12.85], doorB: [13.1, 13.4], wet: [13.2, 13.8], crossF: 13.6, shutB: [13.82, 14.02],
  hopL: [14.05, 14.45], stoveOff: 14.15, can: 14.85, grabJ: 15.0, lift: [15.05, 15.4], tip: [15.4, 15.9], jarBack: [15.9, 16.15], jarOff: 16.2,
  lidShut: [16.15, 16.4], clamp: [16.4, 16.55], sealed: 16.55, board: 17.0, push: [16.95, 17.3], canHop: [17.15, 17.55], doorShut: [17.75, 17.95], disp: 18.05, thumbs: [18.35, 19.3],
  hopR: [19.55, 19.95], bag: 20.15, shrink: [20.6, 20.95], cal: 21.3, fill: [21.95, 22.95], taps: [22.0, 22.35, 22.7], pill: 22.15, outBC: 24.5,
  hopC: [24.45, 24.8], cup2: 24.6, grab2: 25.0, sniff3: [25.15, 25.5, 25.9, 26.3], glad: 25.95, arm: [26.0, 27.3], title: [26.35, 26.65],
};

// ── places (x across, z towards the camera; the person stands behind the counter at z = HZ) ──
const HZ = -.13;
const AT = {
  stove: V(-.28, Y, -.035), jar: V(-.17, Y, -.045), lid: V(-.15, Y, .03), cupDown: V(-.045, Y, -.05),
  fridge: V(.52, 0, -.17), can: V(-.1, Y, -.05), board: V(-.3, Y, -.035), bag: V(.085, Y, -.04), cal: V(.215, Y, -.05),
  cup2: V(.05, Y, -.05), title: V(-.06, Y, .05),
};
const HERO = { shirt: C.accent, trousers: '#6b4430', hair: '#3a2419', skin: '#f2c29b' };

export function build(ctx) {
  const { world, ev } = ctx, scene = world.scene;
  ctx.fx = { flash: 0 };
  const add = o => (scene.add(o), o);

  add(P.makeCounter());
  // the desk around it: a tea towel, a pen, loose beans, soft window light patches
  {
    const towel = new THREE.Mesh(P.rb(.16, .003, .11, .002), P.mat('#e9dcc2', .9)); towel.position.set(.5, .0015, .25); towel.rotation.y = .3; towel.receiveShadow = towel.castShadow = true; scene.add(towel);
    for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(P.rb(.162, .0032, .008, .001), P.mat('#c4533a', .9)); s.position.set(.5 + Math.sin(.3) * (-.04 + k * .02), .0018, .25 + Math.cos(.3) * (-.04 + k * .02)); s.rotation.y = .3; scene.add(s); }
    const loose = P.beans(9, i => [V(-.34 + hash(i * 3.1) * .12, .003, .2 + hash(i * 5.7) * .1), hash(i) * 6, .2], .0045); scene.add(loose);
    const [c, x] = K.canvas(512, 512, 1); x.filter = 'blur(26px)'; x.fillStyle = 'rgba(255,236,205,1)'; for (const [a, b] of [[60, 60], [270, 60], [60, 270], [270, 270]]) x.fillRect(a, b, 180, 180); x.filter = 'none';
    const lm = new THREE.MeshBasicMaterial({ map: world.tex(c), transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [px, pz, s, r] of [[-.5, .35, 1.1, .5], [.65, -.5, .9, .5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .8), lm); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(px, .0003, pz); m.renderOrder = 1; scene.add(m); }
  }

  // ── props ──
  const stove = add(P.makeHotPlate(world)), jar = add(P.makeJar()), lid = add(P.makeLid()), beam = add(P.makeBeam(world.SUNDIR.clone(), .6));
  const fridge = add(P.makeFridge(world)), can = add(P.makeCanister(world)), board = add(P.makeCupboard(world));
  const bag = add(P.makeBag(world)), cal = add(P.makeCalendar(world)), title = add(P.makeTitle(world));
  const cup1 = add(P.makeCup()), cup2 = add(P.makeCup());
  cup1.userData.liquid.material.color.set(P.STALE);
  const steam1 = add(P.makeSteam(.026, .05)), steam2 = add(P.makeSteam(.04, .1, 3, '#fff', 5));
  const shimmer = add(P.makeSteam(.05, .06, 3, '#ff9a6a', 7)), mist = add(P.makeSteam(.09, .05, 4, '#e6f4fb', 3));
  const question = add(P.makeQuestion(.03)), puff = add(P.makePuff(.026)), crossJ = add(P.makeCross(.024)), crossF = add(P.makeCross(.026));
  const sparks = [0, 1, 2, 3].map(() => add(P.makeSparkle(.011)));
  const NF = 16, fly = add(new THREE.InstancedMesh(P.beanGeo(.0042), P.mat(P.BEAN, .42), NF)); fly.castShadow = true;
  const ringM = (col = C.accent) => { const m = add(new THREE.Mesh(new THREE.RingGeometry(.96, 1, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }))); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
  const rings = [[T.can, AT.can, C.accent], [T.sealed, AT.can, C.green], [T.board, AT.board, C.accent], [T.disp, AT.board, C.green], [T.bag, AT.bag, C.accent], [T.cal, AT.cal, C.accent], [T.cup2, AT.cup2, C.accent], [T.title[1], AT.title, C.accent]]
    .map(([t0, p, col]) => ({ m: ringM(col), t0, p }));

  // ── the person ──
  const hero = makePerson(HERO, {}, .018, 'hero'); scene.add(hero.root);
  const mv = (t0, t1, a, b) => ({ t0, t1, from: V(a, 0, HZ), to: V(b, 0, HZ), h: Math.abs(b - a) > .2 ? .045 : .03 });
  const moves = [mv(...T.hopF, 0, .37), mv(...T.hopL, .37, -.12), mv(...T.hopR, -.12, .12), mv(...T.hopC, .12, .1)];
  const leanT = track([[0, [0]], [5.8, [0]], [6.1, [.08]], [6.9, [.08]], [7.1, [0]], [11.5, [0]], [11.7, [.1]], [12.9, [.1]], [13.1, [.12]], [14.0, [0]],
    [14.9, [0]], [15.05, [.12]], [16.5, [.12]], [16.7, [0]], [21.8, [0]], [22.0, [.1]], [22.85, [.1]], [23.0, [0]], [24.9, [0]], [25.05, [.08]], [25.4, [0]]]);

  // the stale cup: [x rel. hero, y, z] — chest, at the nose (beside the cheek), down on the counter
  const R1 = [-.042, .122, -.06], SN = [-.052, .152, -.074];
  const cupT = track([[0, R1], [T.sniff1[0], R1], [T.sniff1[1], SN], [T.sniff1[2], SN], [T.sniff1[3], R1], [T.sniff2[0], R1], [T.sniff2[1], SN], [T.sniff2[2], SN], [T.sniff2[3], R1]]);

  // ── text in the world meant to be read ──
  const rect = (mesh, w, h) => () => { mesh.updateMatrixWorld(true); return [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].map(([x, y]) => V(x, y, 0).applyMatrix4(mesh.matrixWorld)); };
  const tent = (g, x0, x1, y0, y1) => () => { const f = g.userData.front; f.updateMatrixWorld(true); const w = g.userData.w, h = g.userData.h; return [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => V(x * w, y * h, .001).applyMatrix4(f.matrixWorld)); };
  ctx.read = [
    ['panas', 'PANAS', T.hot, T.outJ, rect(stove.userData.screen, .052, .016)],
    ['lembap', 'LEMBAP', 9.85, T.hopL[0], rect(fridge.userData.screen, .072, .022)],
    ['kedap', 'KEDAP UDARA', T.can + .1, T.canHop[0] + .1, rect(can.userData.label, .038, .0268)],
    ['lemari', '22°C KERING', T.disp, 20.35, rect(board.userData.screen, .066, .036)],
    ['sangrai', 'SANGRAI 1 DES', T.shrink[1], T.outBC, rect(bag.userData.label, .04, .0453)],
    ['minggu', '2–4 MINGGU', T.pill, T.outBC, tent(cal, -.33, .33, -.42, -.29)],
    ['title', 'Biji Kopi Tetap Segar', T.title[1] + .05, VDUR + 1, tent(title, -.43, .3, -.32, .42)],
  ];

  // ── sound events ──
  const E = (t, type, o = {}) => ev.push({ t, type, ...o });
  for (const s of [T.sniff1, T.sniff2]) { E(s[1], 'lift'); E(s[1] + .1, 'sniff', { d: s[2] - s[1] }); }
  E(T.q, 'pop', { k: 0, bad: 1 }); E(T.flat, 'shrug'); E(T.apek, 'wrong'); E(T.puff[0] + .1, 'dust'); E(T.cupDown[1], 'clink');
  E(4.6, 'hum', { d: 4.6, kind: 'stove' }); E(T.lidHop, 'lid'); E(T.hot, 'whoomp'); E(T.sun, 'shimmer'); E(T.crossJ, 'pop', { k: 1, bad: 1 }); E(T.crossJ + .12, 'wrong');
  E(9.0, 'hum', { d: 5.1, kind: 'fridge' });
  moves.forEach(m => { E(m.t0, 'hop'); E(m.t1, 'land', { v: .4 }); });
  E(T.doorA[0], 'door'); E(T.shutA[1], 'thunk'); E(T.doorB[0], 'door'); E(T.doorB[0] + .1, 'mist', { d: .8 }); E(T.wet[0] + .1, 'drips', { d: .6 }); E(T.crossF, 'pop', { k: 2, bad: 1 }); E(T.crossF + .12, 'wrong'); E(T.shutB[1], 'thunk');
  E(T.stoveOff, 'out'); E(T.jarOff, 'out');
  E(T.can, 'pop', { k: 0, good: 1 }); E(T.grabJ, 'clink'); E(T.tip[0] + .05, 'beans', { d: .45 }); E(T.jarBack[1], 'clink'); E(T.lidShut[1], 'lidclose'); E(T.clamp[1], 'clamp'); E(T.sealed + .05, 'ok');
  E(T.board, 'pop', { k: 2, good: 1 }); E(T.canHop[0], 'hop'); E(T.canHop[1], 'land', { v: .5 }); E(T.doorShut[1], 'thump'); E(T.disp, 'beep'); E(18.3, 'beep', { lo: 1 }); E(18.94, 'ok');
  E(T.bag, 'pop', { k: 4, good: 1 }); E(T.shrink[0], 'shrink'); E(T.cal, 'pop', { k: 5, good: 1 }); T.taps.forEach(t => E(t, 'tap')); E(T.pill, 'ding');
  E(T.outBC, 'out'); E(T.outBC + .05, 'out');
  E(T.cup2, 'pop', { k: 0, good: 1 }); E(T.cup2 + .1, 'steam', { d: 1.4 }); E(T.sniff3[1], 'lift'); E(T.sniff3[1] + .1, 'sniff', { d: .4 }); E(T.glad, 'glad');
  E(T.title[0] - .1, 'drop'); E(T.title[1], 'titleLand'); E(T.title[1] + .2, 'steam', { d: 3.0, soft: 1 });

  // ── subjects for the camera ──
  Object.assign(ctx.subj, {
    face: () => hero.headPos(0, -.1).add(V(0, 0, .02)),
    jarStove: () => V(-.225, .11, -.03), fridge: () => V(.43, .15, -.13), can: () => V(-.12, .135, -.05),
    label: () => can.userData.label.getWorldPosition(new THREE.Vector3()).add(V(0, .006, 0)),
    board: () => V(-.29, .14, -.03), bagcal: () => V(.15, .12, -.04), finale: () => V(.012, .16, -.04),
  });

  // ── helpers ──
  const popS = (t, t0, t1 = 1e9, dur = .38) => t < t0 || t >= t1 + .26 ? 0 : back(seg(t, t0, t0 + dur), 2.4) * (1 - ss(seg(t, t1, t1 + .25)));
  const place = (g, t, t0, t1, p, extra = {}) => {
    const s = popS(t, t0, t1); g.visible = s > .002; if (!g.visible) return false;
    g.position.copy(p); g.position.y += .03 * arc(seg(t, t0, t0 + .38)); g.scale.setScalar(Math.max(.002, s * (extra.s || 1))); g.rotation.set(0, extra.ry || 0, 0);
    return true;
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ONE = V(1, 1, 1), HID = V(0, -1, 0);
  const BB = [];   // [object, roll] faced to the camera after the rig has moved it (roll null: yaw only)
  const flight = (mesh, n, t, t0, t1, from, to, h) => {
    for (let i = 0; i < n; i++) {
      const a = t0 + (t1 - t0) * .6 * i / n, u = seg(t, a, a + (t1 - t0) * .4), on = t > a && u < 1;
      const p = from.clone().add(V((hash(i * 3.3) - .5) * .008, 0, (hash(i * 7.1) - .5) * .008)).lerp(to.clone().add(V((hash(i * 5.3) - .5) * .014, 0, (hash(i * 2.9) - .5) * .012)), u); p.y += h * arc(u);
      q.setFromEuler(new THREE.Euler(i + u * 6, i * 2, u * 4)); m4.compose(on ? p : HID, q, ONE.clone().multiplyScalar(on ? 1 : 1e-4)); mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  const armRest = (s, x = 0, z = s * .22) => hero.arm(s, { x, z });
  const armTo = (s, target, w = 1, rest = {}) => {
    armRest(s, rest.x, rest.z); if (w <= 0 || !target) return;
    const r = hero.handPos(s); const k = hero.arm(s, { target: r.lerp(target, clamp(w)) });
    if (window.__reach) window.__reach.push([+(window.__t || 0).toFixed(2), s, +k.toFixed(2)]);
  };
  const env = (t, a, b, fi = .2, fo = .2) => ss(seg(t, a - fi, a)) * (1 - ss(seg(t, b, b + fo)));
  const billboard = (g, roll = 0) => BB.push([g, roll]);

  // static places
  fridge.position.copy(AT.fridge);
  beam.position.copy(AT.jar);

  const fdAt = t => t < T.doorA[0] ? 0 : t < T.shutA[0] ? eo(seg(t, ...T.doorA)) * .85 : t < T.doorB[0] ? .85 * (1 - ei(seg(t, ...T.shutA))) : t < T.shutB[0] ? eo(seg(t, ...T.doorB)) * .95 : .95 * (1 - ei(seg(t, ...T.shutB)));

  // ── per frame ──
  const update = t => {
    window.__t = t; BB.length = 0;
    // ── the person
    const hp = hops(t, moves, moves[0].from);
    const apek = t >= T.apek && t < T.cupDown[0], shiv = apek ? .026 * Math.sin(t * 46) * (1 - seg(t, T.cupDown[0] - .2, T.cupDown[0])) : 0;
    const gladHop = .022 * arc(seg(t, T.glad, T.glad + .4)) + .015 * arc(seg(t, T.thumbs[0], T.thumbs[0] + .35));
    const idle = t > T.arm[0] + .6 ? beatBounce(t, T.arm[0] + .6, DUR, .006) : { y: 0, sq: 1 };
    const pos = hp.pos.clone(); pos.y += idle.y + gladHop;
    hero.set({ pos, lean: leanT(t)[0] - (apek ? .05 * Math.sin(Math.PI * seg(t, T.apek, T.cupDown[0])) : 0), sq: squash(t, hp.lands, hp.takeoffs, hp.air, .6) * idle.sq, tiltZ: shiv * .4, yaw: 0 });
    // head: yaw (+ turns to screen right), roll, pitch (+ looks down)
    let hy = 0, hr = 0, hpi = 0;
    const inS = (s, a = .1) => env(t, s[1], s[2], .25, .25);
    hpi += .12 * (inS(T.sniff1) + inS(T.sniff2) + inS(T.sniff3)); hy -= .18 * (inS(T.sniff1) + inS(T.sniff2) + inS(T.sniff3));
    hr += .2 * env(t, T.q, T.qOff - .2, .3, .3);
    hy -= .45 * env(t, 4.9, 9.1, .4, .3); hpi += .25 * env(t, 4.9, 9.1, .4, .3);           // looks at the jar and the stove
    hy += .45 * env(t, 10.5, 13.95, .3, .2); hpi += .05 * env(t, 10.5, 13.95, .3, .2);      // at the fridge
    hpi += .3 * env(t, 14.9, 16.6, .2, .3); hy -= .15 * env(t, 14.9, 16.6, .2, .3);          // at the jar and the tin
    hy -= .5 * env(t, 16.95, 18.25, .3, .3); hpi += .15 * env(t, 16.95, 18.25, .3, .3);     // at the cupboard
    hy -= .25 * env(t, 20.1, 21.5, .2, .3); hpi += .2 * env(t, 20.1, 21.5, .2, .3);          // at the bag
    hy += .35 * env(t, 21.5, 23.3, .3, .3); hpi += .2 * env(t, 21.5, 23.3, .3, .3);          // at the calendar
    if (t > T.glad) hr += .12 * Math.sin(Math.PI * seg(t, T.glad, T.glad + .6));
    hero.head(hy, hr, hpi);
    // face
    let F = { eyes: 'dot', mouth: 'smile' };
    if (t < T.q) F = { eyes: 'dot', mouth: 'smile', brow: .1 };
    if (t >= T.q && t < T.flat) F = { eyes: 'wide', mouth: 'o', brow: .35, browY: .02 };
    if (t >= T.flat && t < T.apek) F = { eyes: 'half', mouth: 'flat', brow: 0, browY: -.012 };
    if (t >= T.apek && t < 4.9) F = { eyes: 'squeeze', mouth: 'sad', brow: .45, browY: .02 };
    if (t >= 4.9 && t < 9.35) F = { eyes: 'dot', mouth: 'sad', brow: .3 };
    if (t >= 7.2 && t < 7.8) F = { eyes: 'wide', mouth: 'o', brow: .35 };
    if (t >= 9.75 && t < 13.2) F = { eyes: 'dot', mouth: 'flat', brow: .2 };
    if (t >= 13.2 && t < 14.1) F = { eyes: 'wide', mouth: 'sad', brow: .4, browY: .015 };
    if (t >= 14.45 && t < 16.5) F = { eyes: 'dot', mouth: 'smile', brow: .1 };
    if (t >= 16.5 && t < 19.5) F = { eyes: 'dot', mouth: 'grin', brow: .15, browY: .01 };
    if (t >= T.thumbs[0] && t < T.thumbs[1]) F = { eyes: 'happy', mouth: 'grin', cheeks: .6 };
    if (t >= 19.95 && t < 24.45) F = { eyes: 'dot', mouth: 'smile', brow: .1 };
    if (t >= T.fill[0] && t < 23.6) F = { eyes: 'dot', mouth: 'grin', brow: .15 };
    if (t >= 24.8 && t < T.sniff3[1] - .1) F = { eyes: 'dot', mouth: 'smile', brow: .15, browY: .01 };
    if ([T.sniff1, T.sniff2].some(s => t >= s[1] - .05 && t < s[2]) && t < T.q) F = { eyes: 'happy', mouth: 'o', brow: .1 };
    if (t >= T.sniff2[1] && t < T.apek) F = { eyes: 'half', mouth: 'o', brow: .2 };
    if (t >= T.sniff3[1] - .05 && t < T.glad) F = { eyes: 'happy', mouth: 'o', brow: .1 };
    if (t >= T.glad) F = { eyes: 'happy', mouth: 'grin', cheeks: ss(seg(t, T.glad, T.glad + .3)), brow: .15 };
    hero.face(F); hero.blink(F.eyes === 'dot' && (t + .7) % 2.7 < .12);

    // ── the stale cup: in the hand (sniffs), down on the counter, gone when the person hops to the fridge
    {
      cup1.visible = t < T.hopF[0] + .3;
      if (cup1.visible) {
        if (t < T.cupDown[0]) { const k = cupT(t); cup1.position.set(pos.x + k[0], k[1], k[2]); cup1.scale.setScalar(1); }
        else { const u = eio(seg(t, ...T.cupDown)); cup1.position.set(pos.x + R1[0], R1[1], R1[2]).lerp(AT.cupDown, u); cup1.position.y += .01 * arc(u); cup1.scale.setScalar(1 - ss(seg(t, T.hopF[0], T.hopF[0] + .25))); }
        cup1.rotation.set(0, 0, 0);
      }
      steam1.position.copy(cup1.position).add(V(0, .03, 0)); steam1.update(t, cup1.visible ? .35 * (1 - ss(seg(t, 4.0, 4.6))) : 0); billboard(steam1, null);
    }
    // arms. s = -1 (screen left), s = +1 (screen right)
    {
      let tg = null, w = 0, rest = {};
      if (t < T.cupDown[1] + .1) { cup1.updateMatrixWorld(true); tg = cup1.localToWorld(cup1.userData.handle.clone()); w = 1 - ss(seg(t, T.cupDown[1], T.cupDown[1] + .15)); }
      else if (t >= T.point[0] && t < T.point[1]) { tg = AT.jar.clone().add(V(.03, .07, .02)); w = .75 * env(t, T.point[0] + .2, T.point[1] - .2); }
      else if (t >= T.grabJ - .15 && t < T.jarBack[1] + .2) { jar.updateMatrixWorld(true); tg = jar.localToWorld(V(0, .03, -.026)); w = ss(seg(t, T.grabJ - .15, T.grabJ)) * (1 - ss(seg(t, T.jarBack[1], T.jarBack[1] + .2))); }
      else if (t >= T.grab2 - .2 && t < T.outBC + 9) { cup2.updateMatrixWorld(true); tg = cup2.localToWorld(cup2.userData.handle.clone()); w = ss(seg(t, T.grab2 - .2, T.grab2)); }
      armTo(-1, tg, w, rest);
    }
    {
      let tg = null, w = 0, rest = {};
      if (t >= T.q && t < T.qOff) { const u = env(t, T.q + .15, T.qOff - .2); rest = { x: -.4 * u, z: .22 + .9 * u }; }   // a puzzled open hand
      else if (t >= T.apek && t < 4.6) { tg = hero.headPos(.6, -.2).add(V(.03, 0, .035 + .008 * Math.sin(t * 30))); w = env(t, T.apek + .1, 4.4, .15, .2); }   // fans the smell away, beside the face
      else if (t >= T.grabF - .2 && t < T.shutB[1] + .2) {
        fridge.userData.open(Math.min(fdAt(t), .2)); fridge.updateMatrixWorld(true); const hd = fridge.userData.door.localToWorld(fridge.userData.handle.clone());
        tg = hd; w = ss(seg(t, T.grabF - .2, T.grabF)) * (1 - ss(seg(t, T.shutB[1], T.shutB[1] + .2))) * (1 - ss(seg(fdAt(t), .18, .4)));   // the hand flings the door and catches it as it comes back
      }
      else if (t >= T.lidShut[0] - .2 && t < T.clamp[1] + .2) { can.updateMatrixWorld(true); tg = t < T.lidShut[1] ? can.localToWorld(V(0, .01 + .035 * (1 - seg(t, ...T.lidShut)), .02 - .02 * (1 - seg(t, ...T.lidShut)))) : can.localToWorld(V(0, can.userData.H + .014, .004)); w = env(t, T.lidShut[0], T.clamp[1], .2, .2); }
      else if (t >= T.push[0] - .1 && t < T.push[1] + .25) { tg = AT.can.clone().add(V(.03, .03, -.01)); w = .9 * env(t, T.push[0], T.push[1], .1, .25); }
      else if (t >= T.thumbs[0] && t < T.thumbs[1]) { const u = env(t, T.thumbs[0] + .2, T.thumbs[1] - .25, .2, .25); rest = { x: -.4 * u, z: .22 + 2.0 * u }; }
      else if (t >= T.fill[0] - .3 && t < T.fill[1] + .3) { const k = T.taps.reduce((a, tt, i) => t >= tt - .15 ? i : a, 0), tap = .006 * Math.sin(Math.PI * seg(t, T.taps[k] - .15, T.taps[k] + .15));
        tg = cal.position.clone().add(V(-.012 + .012 * k, .066 - .014 * k, .02 - tap)); w = env(t, T.fill[0] - .1, T.fill[1], .2, .3); }
      else if (t >= T.arm[0]) { const u = ss(seg(t, T.arm[0], T.arm[0] + .25)) * (1 - ss(seg(t, T.arm[1], T.arm[1] + .4))); rest = { x: 0, z: .22 + 2.3 * u - .25 * u * Math.sin((t - T.arm[0]) * 14) }; }
      armTo(1, tg, w, rest);
    }

    // ── marks over the head
    { const s = popS(t, T.q, T.qOff - .25); question.visible = s > .002; if (question.visible) { question.position.copy(hero.headPos(1.2, 1.05)); question.scale.setScalar(s); billboard(question, -.15 + .08 * Math.sin(t * 5)); } }
    { const s = popS(t, T.puff[0], T.puff[1] - .25); puff.visible = s > .002; if (puff.visible) { puff.position.copy(cup1.position).add(V(-.012, .06 + .015 * seg(t, ...T.puff), 0)); puff.scale.setScalar(s); billboard(puff, .05 * Math.sin(t * 4)); } }
    sparks.forEach((sp, k) => { const t0 = T.glad + .05 + k * .12, s = popS(t, t0, 29.4); sp.visible = s > .002; if (sp.visible) { const a = k * 1.6 + .5; sp.position.copy(hero.headPos(Math.cos(a) * 1.7, .5 + Math.sin(a) * 1.0)); sp.scale.setScalar(s * (1 + .15 * Math.sin(t * 6 + k))); billboard(sp, t * .8 + k); } });
    { const s = popS(t, T.crossJ, T.outJ); crossJ.visible = s > .002; if (crossJ.visible) { crossJ.position.copy(AT.jar).add(V(.0, .095, 0)); crossJ.scale.setScalar(s); billboard(crossJ); } }
    { const s = popS(t, T.crossF, T.shutB[1] + .1); crossF.visible = s > .002; if (crossF.visible) { crossF.position.copy(AT.fridge).add(V(-.03, .29, .05)); crossF.scale.setScalar(s); billboard(crossF); } }

    // ── cause 1: the hot plate, the open jar, the lid, the sunbeam
    {
      if (place(stove, t, -1, T.stoveOff, AT.stove)) {
        const heat = .35 + .65 * ss(seg(t, T.hot - .1, T.hot + .3)) + .05 * Math.sin(t * 9) * (t > T.hot ? 1 : 0);
        stove.userData.heat(t > T.outJ + .4 ? .45 : heat);
        shimmer.position.copy(AT.stove).add(V(0, .03, -.006)); shimmer.update(t, stove.scale.x > .5 ? .6 * heat * (t < T.outJ + .4 ? 1 : .3) : 0); billboard(shimmer, null);
      } else shimmer.update(t, 0);
      // the jar: on the counter → grabbed, lifted over the tin, tipped, put back, gone
      const jv = t < T.jarOff + .26; jar.visible = jv;
      if (jv) {
        let p = AT.jar.clone(), rz = 0;
        const over = AT.can.clone().add(V(-.056, .05, .006));
        if (t >= T.lift[0] && t < T.jarBack[1]) { p = AT.jar.clone().lerp(over, eio(seg(t, ...T.lift))); p.y += .02 * arc(seg(t, ...T.lift)); rz = -1.65 * ss(seg(t, T.tip[0], T.tip[0] + .3)) * (1 - ss(seg(t, T.jarBack[0], T.jarBack[0] + .15))); if (t >= T.jarBack[0]) p = over.clone().lerp(AT.jar, eio(seg(t, ...T.jarBack))); }
        jar.position.copy(p); jar.rotation.set(0, 0, rz); jar.scale.setScalar(1 - ss(seg(t, T.jarOff, T.jarOff + .25)));
        jar.userData.dull(.3 + .7 * ss(seg(t, 6.0, 9.0)));
        jar.userData.level(t < T.tip[0] ? 1 : 1 - .9 * seg(t, T.tip[0] + .05, T.tip[1]));
      }
      { const s = t < T.stoveOff ? 1 : 1 - ss(seg(t, T.stoveOff, T.stoveOff + .25)); lid.visible = s > .002;
        lid.position.copy(AT.lid); lid.position.y += .015 * arc(seg(t, T.lidHop, T.lidHop + .3)); lid.rotation.set(.08 * Math.sin(Math.PI * seg(t, T.lidHop, T.lidHop + .5)) * 3, .4, 0); lid.scale.setScalar(Math.max(.002, s)); }
      beam.visible = t < T.outJ + .6; beam.userData.amount(t < T.outJ ? .25 + .75 * ss(seg(t, T.sun - .2, T.sun + .3)) : .25 * (1 - seg(t, T.outJ, T.outJ + .5)));
    }
    // ── cause 2: the fridge
    {
      fridge.userData.open(fdAt(t)); fridge.userData.wet(seg(t, ...T.wet));
      mist.position.copy(AT.fridge).add(V(-.02, .05, .07)); mist.update(t, env(t, T.doorB[0] + .05, T.shutB[0], .1, .2) * .8); billboard(mist, null);
    }
    // ── fix 1: the tin; beans from the jar; the lid shut and clamped
    {
      const inBoard = AT.board.clone().add(board.userData.inside);
      if (place(can, t, T.can, 1e9, AT.can)) {
        const u = seg(t, ...T.canHop); if (t >= T.canHop[0]) { can.position.copy(AT.can.clone().lerp(inBoard, eio(u))); can.position.y += .06 * arc(u); can.scale.setScalar(1); }
        can.userData.lid(t < T.lidShut[0] ? 1 : 1 - eio(seg(t, ...T.lidShut))); can.userData.clamp(eio(seg(t, ...T.clamp)));
        can.userData.fill(seg(t, T.tip[0] + .15, T.tip[1] + .1)); can.userData.sealed(t >= T.sealed);
      }
      fly.visible = t > T.tip[0] && t < T.tip[1] + .3;
      if (fly.visible) { jar.updateMatrixWorld(true); flight(fly, NF, t, T.tip[0] + .05, T.tip[1], jar.localToWorld(jar.userData.mouth.clone()), AT.can.clone().add(V(0, P.BAR.TOP * 0 + .056, 0)), .0); }
    }
    // ── fix 2: the cupboard
    if (place(board, t, T.board, 1e9, AT.board)) {
      board.userData.open(t < T.doorShut[0] ? 1 : 1 - eio(seg(t, ...T.doorShut)) + .04 * Math.sin(Math.PI * seg(t, T.doorShut[1], T.doorShut[1] + .2)));
      board.userData.show(t >= T.disp);
    }
    // ── fix 3: the bag (too much → just enough) and the calendar
    {
      const big = 1 + .75 * (1 - eio(seg(t, ...T.shrink))) + .06 * Math.sin(Math.PI * seg(t, T.shrink[1], T.shrink[1] + .2));
      place(bag, t, T.bag, T.outBC, AT.bag, { s: big, ry: .12 });
      if (place(cal, t, T.cal, T.outBC, AT.cal, { ry: -.18 })) cal.userData.set(seg(t, ...T.fill), t >= T.pill);
    }
    // ── the fresh cup: pops on steaming, lifted beside the face, sniffed, held at the chest
    {
      const s2 = popS(t, T.cup2); cup2.visible = s2 > .002;
      if (cup2.visible) {
        const hx = pos.x, CH = V(hx - .042, .122, -.06), SN2 = V(hx - .052, .152, -.074);
        let p = AT.cup2.clone(); p.y += .03 * arc(seg(t, T.cup2, T.cup2 + .38));
        if (t >= T.sniff3[0]) { const a = eio(seg(t, T.sniff3[0], T.sniff3[1])), b = eio(seg(t, T.sniff3[2], T.sniff3[3])); p = t < T.sniff3[2] ? AT.cup2.clone().lerp(SN2, a) : SN2.clone().lerp(CH, b); }
        cup2.position.copy(p); cup2.rotation.set(0, 0, 0); cup2.scale.setScalar(s2);
      }
      steam2.position.copy(cup2.position).add(V(0, .03, 0)); steam2.update(t, cup2.visible ? ss(seg(t, T.cup2, T.cup2 + .5)) * (1.1 - .85 * ss(seg(t, T.sniff3[2], T.sniff3[3]))) * (t > T.sniff3[1] - .1 && t < T.sniff3[2] ? .45 : 1) : 0); billboard(steam2, null);
    }
    // ── the title tent drops onto the counter
    {
      const u = seg(t, ...T.title), d = t - T.title[1]; title.visible = t >= T.title[0];
      title.position.copy(AT.title); title.position.y += (1 - ei(u)) * .35 + (d > 0 && d < .35 ? .006 * Math.sin(Math.PI * d / .35) * (1 - d / .35) : 0);
      const sq = d > 0 && d < .2 ? 1 - .2 * Math.sin(Math.PI * d / .2) : 1; title.scale.set(.82 / Math.sqrt(sq), .82 * sq, .82 / Math.sqrt(sq)); title.rotation.y = .15;
    }
    rings.forEach(({ m, t0, p }) => { const d = t - t0, on = d > 0 && d < 1; m.visible = on; if (on) { m.position.set(p.x, p.y + .0006, p.z); m.scale.setScalar(.03 + d * .12); m.material.opacity = .6 * (1 - d); } });
    ctx.fx.flash = 0;
  };
  update.after = cam => { const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
    for (const [g, roll] of BB) { if (roll === null) g.rotation.set(0, e.y, 0); else { g.rotation.set(e.x, e.y, 0, 'YXZ'); g.rotateZ(roll); } } };
  return update;
}
