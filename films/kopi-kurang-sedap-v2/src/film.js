// "Kopi Kurang Sedap?" v2: one take over the KafeKita desk (dotted paper mat on light oak). One person behind a small home coffee bar.
// Three sips, three faces (sour, bitter, flat), each cause arriving as an object on the bar; then the habit as actions on the bar:
// weigh 20 g of fresh beans, grind them by hand, pour 92–96 °C water from a gooseneck kettle to 300 g (1:15), steam, sip, a glad face, the title card.
// The voice-over clock is in vo.js (tools/timeline.py); every action below is cued to the words.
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
  q: 1.0, qOff: 3.05,
  sour: [3.8, 5.9], dishC: 5.3, kettle: 6.4,
  outC: 8.55, bitter: [9.15, 11.0], dishF: 10.95, timer: 12.15, outF: 14.35,
  flat: [14.95, 20.2], shrug: [15.05, 15.75], show: [15.75, 16.55], spoonH: 16.75, oldBag: 17.0, outH: 20.6,
  down: [20.35, 20.75], away: [20.85, 21.3], glad5: 20.75,
  scale: 21.15, grinder: 21.45, fix: 21.9, bag: 23.05, bowl: 23.35, present: [23.0, 24.1],
  tick: 26.25, thumbs: [26.15, 27.0],
  grab: 27.38, scoop: [27.38, 27.62], carry: [27.6, 27.95], tip: [28.0, 28.35], spoonOut: 28.6,
  bowlHop: [30.25, 30.55], bowlTip: [30.5, 30.65], grind: [30.7, 33.15],
  cup2: 33.3, v60: 33.42, toV60: [33.45, 33.85], tare: 33.95,
  lift: [33.95, 34.55], tilt: [34.55, 34.9], pour: [34.9, 37.45], untilt: [37.45, 37.7], back: [37.7, 38.25], ratio: 37.45,
  v60off: [40.35, 40.75], clear: 40.4, title: [40.55, 40.85],
  take: [41.15, 41.45], sip9: [41.45, 41.6, 42.25, 42.5], glad: 42.45, wave: [42.5, 43.7],
};
const SIPS = [[.3, .6, 1.05, 1.35], [3.05, 3.3, 3.75, 4.05], [8.45, 8.7, 9.1, 9.4], [14.25, 14.5, 14.9, 15.2]];

// ── places on the bar (x across, z towards the camera; the person stands behind the bar at z = HZ) ──
const HZ = -.13;
const AT = {
  kettle: V(.045, Y, -.035), scale: V(-.075, Y, -.04), grinder: V(.195, Y, -.055), bag: V(-.21, Y, -.035),
  dishC: V(-.07, Y, .045), dishF: V(.13, Y, .04), timer: V(.215, Y, .02), spoonH: V(-.11, Y, .045), oldBag: V(-.2, Y, .005),
  title: V(-.09, Y, .045), cupDown: V(-.03, Y, -.045), cup2: V(.04, Y, -.045),
};
const HERO = { shirt: C.accent, trousers: '#6b4430', hair: '#3a2419', skin: '#f2c29b' };

export function build(ctx) {
  const { world, ev } = ctx, scene = world.scene;
  ctx.fx = { flash: 0 };
  const add = o => (scene.add(o), o);

  // the bar and the desk around it
  add(P.makeBar());
  {
    const pen = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .15, 20), P.mat('#2a3042', .35)); body.rotation.z = Math.PI / 2; pen.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.0065, .02, 20), P.mat('#c9ccd4', .3, { metalness: .6 })); tip.rotation.z = -Math.PI / 2; tip.position.x = .085; pen.add(tip);
    pen.position.set(-.5, .0065, .32); pen.rotation.y = .9; pen.traverse(o => o.castShadow = true); scene.add(pen);
    for (let i = 0; i < 4; i++) { const n = new THREE.Mesh(P.rb(.11, .0016, .11, .002), P.mat(i === 3 ? '#f4d27a' : '#f2c14e', .85)); n.position.set(.52, .0008 + i * .0016, .26); n.rotation.y = .25 + i * .03; n.castShadow = n.receiveShadow = true; scene.add(n); }
    const loose = P.beans(9, i => [V(-.3 + hash(i * 3.1) * .12, .003, .2 + hash(i * 5.7) * .1), hash(i) * 6, .2], .0045); scene.add(loose);
    const jar = new THREE.Group(); jar.add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .11, 32), new THREE.MeshStandardMaterial({ color: '#dfe9ee', roughness: .1, transparent: true, opacity: .35, depthWrite: false })));
    const jb = new THREE.Mesh(new THREE.CylinderGeometry(.037, .037, .07, 32), P.mat(P.BEAN, .6)); jb.position.y = -.018; jar.add(jb); const lid = new THREE.Mesh(new THREE.CylinderGeometry(.042, .042, .014, 32), P.mat(P.WOOD, .5)); lid.position.y = .062; jar.add(lid);
    jar.position.set(.48, .055, -.35); jar.traverse(o => o.castShadow = true); scene.add(jar);
  }
  // soft window light patches (as in KafeKita)
  { const [c, x] = K.canvas(512, 512, 1); x.filter = 'blur(26px)'; x.fillStyle = 'rgba(255,236,205,1)'; for (const [a, b] of [[60, 60], [270, 60], [60, 270], [270, 270]]) x.fillRect(a, b, 180, 180); x.filter = 'none';
    const lm = new THREE.MeshBasicMaterial({ map: world.tex(c), transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [px, pz, s, r] of [[-.45, .35, 1.1, .5], [.6, -.5, .9, .5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .8), lm); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(px, .0003, pz); m.renderOrder = 1; scene.add(m); } }

  // ── props ──
  const cup1 = add(P.makeCup()), steam1 = add(P.makeSteam(.03, .07));
  const cup2 = add(P.makeCup()), steam2 = add(P.makeSteam(.036, .09));
  const kettle = add(P.makeKettle(world, -1)), scale = add(P.makeScale(world)), grinder = add(P.makeGrinder()), v60 = add(P.makeV60());
  const bag = add(P.makeBag(world, true)), oldBag = add(P.makeBag(world, false)), spoon = add(P.makeSpoon(8)), spoonH = add(P.makeSpoon(8)), bowl = add(P.makeBowl());
  const dishC = add(P.makeDish('coarse')), dishF = add(P.makeDish('fine')), timer = add(P.makeTimer(world)), title = add(P.makeTitle(world));
  spoonH.userData.fill(.5); spoon.userData.fill(0);
  const spilled = add(P.beans(5, i => [V(.245 + hash(i * 2.2) * .03, Y + .003, -.02 + hash(i * 4.3) * .03), hash(i) * 6, .2], .0045));
  const question = add(P.makeQuestion(.032)), shiver = add(P.makeShiver(.058)), cloud = add(P.makeCloud(.03)), dots = add(P.makeDots(.014));
  const sparks = [0, 1, 2, 3].map(() => add(P.makeSparkle(.011)));
  // the water stream from the spout, and beans / grounds in flight (one instanced mesh each)
  const stream = add(new THREE.Mesh(new THREE.CylinderGeometry(.0014, .0011, 1, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#d6e8ef', roughness: .05, transparent: true, opacity: .8 })));
  const NF = 14, fly = add(new THREE.InstancedMesh(P.beanGeo(.0042), P.mat(P.BEAN, .42), NF)); fly.castShadow = true;
  const NG = 40, flyG = add(new THREE.InstancedMesh(P.rb(.0017, .0014, .0017, .0005), P.mat(P.GROUND, .9), NG)); flyG.castShadow = true;
  const dust = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.004, 10, 8), new THREE.MeshBasicMaterial({ color: '#d8d0c4', transparent: true, opacity: .7, depthWrite: false }), 16));
  const ringM = (col = C.accent) => { const m = add(new THREE.Mesh(new THREE.RingGeometry(.96, 1, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }))); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
  const rings = [[T.scale, AT.scale], [T.grinder, AT.grinder], [T.bag, AT.bag], [T.fix, AT.kettle], [T.title[1], AT.title], [T.cup2, AT.scale], [T.v60off[1] + .4, AT.cup2]].map(([t0, p]) => ({ m: ringM(), t0, p }));
  const tickRing = ringM(C.green);

  // ── the person ──
  const hero = makePerson(HERO, {}, .018, 'hero'); scene.add(hero.root);
  const moves = [[27.0, 27.3, 0, -.15], [27.6, 27.95, -.15, -.04], [29.5, 29.9, -.04, .1]].map(([t0, t1, a, b]) => ({ t0, t1, from: V(a, 0, HZ), to: V(b, 0, HZ), h: Math.abs(b - a) > .2 ? .04 : .025 }));
  const leanT = track([[0, [0]], [27.2, [0]], [27.35, [.1]], [27.6, [.1]], [27.75, [0]], [30.45, [0]], [30.7, [.15]], [33.1, [.15]], [33.4, [0]], [33.75, [0]], [33.95, [.15]], [38.2, [.15]], [38.4, [0]], [40.9, [0]], [41.1, [.1]], [41.35, [0]]]);

  // the first cup: [t, x, y, z, tiltX, tiltZ] — rest at the chest, at the mouth for each sip, held out (shrug), shown to the camera (pale coffee), put down
  const R1 = [-.042, .122, -.06, 0, 0], S = [-.013, .158, -.064, -.95, 0];
  const cupKeys = [[0, R1]];
  for (const [a, b, c, d] of SIPS) cupKeys.push([a, R1], [b, S], [c, S], [d, R1]);
  cupKeys.splice(cupKeys.length - 1, 1);   // the fourth sip ends in the shrug
  cupKeys.push([T.shrug[0] + .3, [-.08, .14, -.045, 0, .25]], [T.shrug[1] - .05, [-.08, .14, -.045, 0, .25]], [T.show[0] + .35, [-.04, .135, -.03, .7, 0]], [T.show[1] - .1, [-.04, .135, -.03, .7, 0]],
    [T.show[1] + .25, R1], [T.down[0], R1], [T.down[1], [AT.cupDown.x, Y, AT.cupDown.z, 0, 0]]);
  const cupT = track(cupKeys);
  const cupAwayTo = V(-.2, Y, .06);

  // spoon path (origin = the bowl of the spoon): sticks in the bag, scooped, carried, tipped over the bowl
  const ON_SCALE = AT.scale.clone().add(P.SCALE_TOP), bagTop = AT.bag.clone().add(V(0, .066, 0)), overBowl = ON_SCALE.clone().add(V(0, .04, 0));
  const spoonT = track([[T.grab, [bagTop.x - .006, bagTop.y + .004, bagTop.z, .9]], [T.scoop[0] + .15, [bagTop.x, bagTop.y - .006, bagTop.z, .3]], [T.scoop[1], [bagTop.x, bagTop.y + .02, bagTop.z, 0]],
    [T.carry[1], [overBowl.x, overBowl.y + .012, overBowl.z, 0]], [T.tip[0], [overBowl.x, overBowl.y + .008, overBowl.z, 0]], [T.tip[1], [overBowl.x, overBowl.y + .008, overBowl.z, 1.3]], [T.spoonOut, [overBowl.x - .01, overBowl.y + .02, overBowl.z, .6]]]);

  // kettle: rest on the bar → lifted → tilted so the spout tip pours on the dripper's centre (a small spiral) → back
  const kTip = kettle.userData.tip, kGrip = kettle.userData.grip, KD = kettle.userData.dir;
  const v60Base = ON_SCALE.clone().add(V(0, .03, 0)), bedTop = v60Base.clone().add(V(0, .02, 0));
  const tipOver = (phi, t) => { const a = (t - T.pour[0]) * 9, r = .0065 * Math.min(1, seg(t, T.pour[0], T.pour[0] + .5)); return bedTop.clone().add(V(Math.cos(a) * r, .035 + phi * .03, Math.sin(a) * r)); };
  const kettlePose = t => {   // → {pos, phi}
    const phi = .5 * ss(seg(t, ...T.tilt)) * (1 - ss(seg(t, ...T.untilt)));
    const tip = tipOver(phi, t), rot = V(kTip.x, kTip.y, 0).applyAxisAngle(V(0, 0, 1), -phi * KD), pourPos = tip.sub(rot);
    const liftPos = pourPos.clone(); if (t < T.tilt[0]) { const p0 = tipOver(0, T.tilt[0]); liftPos.copy(p0.sub(V(kTip.x, kTip.y, 0))); }
    let pos = AT.kettle.clone();
    if (t >= T.lift[0] && t < T.back[1]) {
      const up = eio(seg(t, ...T.lift)), down = eio(seg(t, ...T.back));
      pos = AT.kettle.clone().lerp(t < T.tilt[0] ? liftPos : pourPos, up); pos.y += .03 * arc(seg(t, ...T.lift));
      if (t >= T.back[0]) { const from = (() => { const p0 = tipOver(0, T.untilt[1]); return p0.sub(V(kTip.x, kTip.y, 0)); })(); pos = from.lerp(AT.kettle, down); pos.y += .02 * arc(seg(t, ...T.back)); }
    }
    return { pos, phi };
  };

  // ── text in the world meant to be read: [id, text, t0, t1, corners(), pass?] ──
  const rect = (mesh, w, h) => () => { mesh.updateMatrixWorld(true); return [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].map(([x, y]) => V(x, y, 0).applyMatrix4(mesh.matrixWorld)); };
  ctx.read = [
    ['dial', '80°C', T.kettle + .25, T.outC + .15, rect(kettle.userData.dialMesh, .035, .035)],
    ['timer', '6:00', T.timer + .2, T.outF, rect(timer.userData.screen, .034, .017)],
    ['oldbag', 'disangrai 3 BULAN lalu', T.oldBag + .25, T.outH, rect(oldBag.userData.label, .04, .0453)],
    ['bag', 'disangrai 2 MINGGU lalu', T.bag + .3, T.grab, rect(bag.userData.label, .04, .0453)],
    ['scale20', '20.0 g', T.tip[1], T.bowlHop[0], rect(scale.userData.screen, .062, .0232)],
    ['dial94', '94°C', T.lift[0] + .1, T.back[1], rect(kettle.userData.dialMesh, .035, .035)],
    ['scale300', '300 g 1:15', T.ratio, T.v60off[0], rect(scale.userData.screen, .062, .0232)],
    ['title1', 'Kopi Kurang Sedap?', T.title[1] + .05, VDUR + 1, () => { const f = title.userData.front; f.updateMatrixWorld(true); const w = title.userData.w, h = title.userData.h; return [[-.43, .37], [.3, .37], [-.43, -.1], [.3, -.1]].map(([x, y]) => V(x * w, y * h, .001).applyMatrix4(f.matrixWorld)); }],
    ['title2', '1:15 · 92–96 °C GILING SEGAR', T.title[1] + .05, VDUR + 1, () => { const f = title.userData.front; f.updateMatrixWorld(true); const w = title.userData.w, h = title.userData.h; return [[-.43, -.19], [.12, -.19], [-.43, -.42], [.12, -.42]].map(([x, y]) => V(x * w, y * h, .001).applyMatrix4(f.matrixWorld)); }],
  ];

  // ── sound events ──
  const E = (t, type, o = {}) => ev.push({ t, type, ...o });
  SIPS.forEach(([a, b, c]) => { E(b, 'lift'); E(b + .05, 'sip', { d: c - b }); });
  E(T.q, 'pop', { k: 0 }); E(T.sour[0], 'shiver'); E(T.dishC, 'pop', { k: 1, bad: 1 }); E(T.kettle, 'pop', { k: 2, bad: 1 }); E(T.kettle + .25, 'wrong');
  E(T.outC, 'out'); E(T.outC + .05, 'out'); E(T.bitter[0], 'bleh'); E(T.dishF, 'pop', { k: 3, bad: 1 }); E(T.timer, 'pop', { k: 4, bad: 1 }); E(T.timer + .15, 'ring', { d: 1.0 }); E(T.outF, 'out');
  E(T.shrug[0], 'shrug'); E(T.show[0] + .3, 'slosh'); E(T.spoonH, 'pop', { k: 5, bad: 1 }); E(T.oldBag, 'pop', { k: 6, bad: 1 }); E(T.oldBag + .05, 'dust'); E(T.outH, 'out');
  E(T.down[1], 'clink'); E(T.away[0], 'hop'); E(T.away[1] - .1, 'out');
  [[T.scale, 0], [T.grinder, 1], [T.bag, 3], [T.bowl, 4]].forEach(([t, k]) => E(t, 'pop', { k, good: 1 })); E(T.fix, 'pop', { k: 2, good: 1 }); E(T.fix + .1, 'steam', { d: .8 }); E(T.fix + .6, 'ok');
  E(T.tick, 'ok'); E(T.scoop[0] + .15, 'scoop'); E(T.tip[0] + .05, 'beans', { d: .3 }); E(T.tip[1], 'beep'); E(T.spoonOut, 'out');
  moves.forEach(m => { E(m.t0, 'hop'); E(m.t1, 'land', { v: .4 }); });
  E(T.bowlHop[0], 'hop'); E(T.bowlTip[0], 'beans', { d: .25 }); E(T.bowlHop[0] + .05, 'beep', { lo: 1 }); E(T.grind[0], 'grind', { d: T.grind[1] - T.grind[0] });
  E(T.cup2, 'pop', { k: 0, good: 1 }); E(T.v60, 'clink'); E(T.toV60[0], 'grounds', { d: .4 }); E(T.tare, 'beep');
  E(T.lift[0] + .1, 'lift'); E(T.pour[0], 'pour', { d: T.pour[1] - T.pour[0] }); E(T.ratio, 'ding'); E(T.back[1] - .05, 'clink');
  E(T.v60off[0], 'hop'); E(T.v60off[1], 'land', { v: .3 }); E(T.clear, 'out'); E(T.clear + .1, 'out'); E(T.title[0] - .1, 'drop'); E(T.title[1], 'titleLand'); E(T.title[1] + .2, 'steam', { d: 3.5, soft: 1 });
  E(T.sip9[1] + .05, 'sip', { d: T.sip9[2] - T.sip9[1] }); E(T.glad, 'glad');

  // ── subjects for the camera ──
  Object.assign(ctx.subj, {
    mid: () => hero.root.position.clone().add(V(0, .165, .03)), face: () => hero.headPos(0, -.1).add(V(0, 0, .02)),
    causeC: () => V(-.015, .1, .01), causeR: () => V(.165, .095, .03), causeH: () => V(-.155, .1, .02),
    bar: () => V(-.01, .12, -.04), label: () => AT.bag.clone().add(V(0, .032, .02)), scoop: () => V(-.13, .12, -.04), display: () => AT.scale.clone().add(V(0, .03, .03)),
    grinder: () => AT.grinder.clone().add(V(-.02, .06, 0)), catch: () => AT.grinder.clone().add(V(.02, .025, .02)),
    dial: () => kettle.userData.dialMesh.getWorldPosition(new THREE.Vector3()).add(V(-.02, .005, 0)), pour: () => V(-.03, .15, -.04),
    finale: () => V(-.035, .13, -.01),
  });

  // ── helpers ──
  const popS = (t, t0, t1 = 1e9, dur = .38) => t < t0 || t >= t1 + .26 ? 0 : back(seg(t, t0, t0 + dur), 2.4) * (1 - ss(seg(t, t1, t1 + .25)));
  const place = (g, t, t0, t1, p, extra = {}) => {
    const s = popS(t, t0, t1); g.visible = s > .002; if (!g.visible) return false;
    g.position.copy(p); g.position.y += .03 * arc(seg(t, t0, t0 + .38)) + (extra.dy || 0); g.scale.setScalar(Math.max(.002, s)); g.rotation.set(extra.rx || 0, extra.ry || 0, extra.rz || 0);
    return true;
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ONE = V(1, 1, 1), HID = V(0, -1, 0), Q0 = new THREE.Quaternion();
  const BB = [];   // [object, roll] faced to the camera after the rig has moved it
  const billboard = (g, cam, roll = 0) => BB.push([g, roll]);
  const flight = (mesh, n, t, t0, t1, from, to, h, size = 1, spin = 1) => {   // n pieces fly from → to, staggered over [t0, t1]
    for (let i = 0; i < n; i++) {
      const a = t0 + (t1 - t0) * .6 * i / n, u = seg(t, a, a + (t1 - t0) * .45), on = t > a && u < 1;
      const p = from.clone().add(V((hash(i * 3.3) - .5) * .008, 0, (hash(i * 7.1) - .5) * .008)).lerp(to.clone().add(V((hash(i * 5.3) - .5) * .01, 0, (hash(i * 2.9) - .5) * .01)), u); p.y += h * arc(u) - (h < .001 ? .0 : 0);
      q.setFromEuler(new THREE.Euler(i + u * 6 * spin, i * 2, u * 4 * spin)); m4.compose(on ? p : HID, q, ONE.clone().multiplyScalar(on ? size : 1e-4)); mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  const armRest = (s, x = 0, z = s * .22) => hero.arm(s, { x, z });
  const armTo = (s, target, w = 1, rest = {}) => {
    armRest(s, rest.x, rest.z); if (w <= 0 || !target) return;
    const r = hero.handPos(s); const k = hero.arm(s, { target: r.lerp(target, clamp(w)) });
    if (window.__reach) window.__reach.push([+(window.__t || 0).toFixed(2), s, +k.toFixed(2), +(target.distanceTo(hero.shoulder(s)) / hero.ARM).toFixed(2)]);
  };

  // ── per frame ──
  const update = t => {
    window.__t = t; BB.length = 0;
    // ── the person: position (hops), lean, idle bounce, shiver (sour), squash on landings
    const hp = hops(t, moves, moves[0].from);
    const sour = t >= T.sour[0] && t < T.sour[1], shiv = sour ? .028 * Math.sin(t * 46) * (1 - seg(t, T.sour[1] - .6, T.sour[1])) : 0;
    const gladHop = t >= T.glad ? .02 * arc(seg(t, T.glad, T.glad + .4)) : 0, presentHop = .015 * arc(seg(t, T.present[0], T.present[0] + .35));
    const idle = t > T.glad + .5 ? beatBounce(t, T.glad + .5, DUR, .006) : { y: 0, sq: 1 };
    const shrugSq = t >= T.shrug[0] && t < T.shrug[1] + .3 ? 1 + .05 * Math.sin(Math.PI * seg(t, T.shrug[0], T.shrug[1] + .3)) : 1;
    const sourSq = sour ? 1 - .06 * Math.sin(Math.PI * seg(t, T.sour[0], T.sour[0] + .25)) * (1 - seg(t, T.sour[1] - .5, T.sour[1])) : 1;
    const pos = hp.pos.clone(); pos.y += idle.y + gladHop + presentHop;
    hero.set({ pos, lean: leanT(t)[0], sq: squash(t, hp.lands, hp.takeoffs, hp.air, .6) * idle.sq * shrugSq * sourSq, tiltZ: shiv * .4, yaw: 0 });
    // head: puzzled tilt (hook), shake (bitter), slump (flat), looks at the bag (S6) and down at the work
    let hy = 0, hr = 0, hpi = 0;
    if (t > T.q && t < T.qOff) hr = .2 * ss(seg(t, T.q, T.q + .3)) * (1 - ss(seg(t, T.qOff - .3, T.qOff)));
    if (t > T.bitter[0] + .1 && t < 10.5) hy = .32 * Math.sin((t - T.bitter[0]) * 15) * (1 - seg(t, 10.0, 10.5));
    if (t > T.flat[0] && t < T.flat[1]) { hr = -.12 * ss(seg(t, T.flat[0], T.flat[0] + .4)) * (1 - ss(seg(t, T.flat[1] - .4, T.flat[1]))); hpi = .08 * ss(seg(t, T.flat[0], T.flat[0] + .4)) * (1 - ss(seg(t, T.flat[1] - .4, T.flat[1]))); }
    if (t > 24.4 && t < 27.4) { hy = .35 * ss(seg(t, 24.4, 24.8)) * (1 - ss(seg(t, 27.0, 27.4))); hpi = .2 * ss(seg(t, 24.4, 24.8)) * (1 - ss(seg(t, 27.0, 27.4))); }
    if (t > 27.4 && t < 33.3) hpi = .32 * ss(seg(t, 27.4, 27.7)) * (1 - ss(seg(t, 33.0, 33.3)));
    if (t > 33.9 && t < 38.3) { hpi = .3 * ss(seg(t, 33.9, 34.3)) * (1 - ss(seg(t, 37.9, 38.3))); hy = .25 * ss(seg(t, 33.9, 34.3)) * (1 - ss(seg(t, 37.9, 38.3))); }
    if (t > 38.55 && t < 39.4) hpi += .12 * Math.sin(Math.PI * seg(t, 38.55, 39.0)) + .12 * Math.sin(Math.PI * seg(t, 38.95, 39.4));   // nods: "satu banding lima belas"
    if (t > T.glad) hr = .1 * Math.sin(Math.PI * seg(t, T.glad, T.glad + .6));
    hero.head(hy, hr, hpi);
    // face
    const inSip = SIPS.some(([a, b, c, d]) => t >= b - .1 && t < c + .05) || (t >= T.sip9[1] - .1 && t < T.sip9[2] + .05);
    let F = { eyes: 'dot', mouth: 'smile' };
    if (t >= T.q && t < 3.0) F = { eyes: 'dot', mouth: 'flat', brow: .25, browY: .015 };
    if (t >= T.sour[0] && t < T.sour[1]) F = { eyes: 'squeeze', mouth: 'o', brow: .45, browY: .02 };
    if (t >= T.sour[1] && t < 8.4) F = { eyes: 'dot', mouth: 'sad', brow: .3 };
    if (t >= T.bitter[0] && t < T.bitter[1]) F = { eyes: 'squeeze', mouth: 'tongue', brow: -.4 };
    if (t >= T.bitter[1] && t < 14.2) F = { eyes: 'dot', mouth: 'sad', brow: -.3 };
    if (t >= T.flat[0] && t < T.flat[1]) F = { eyes: 'half', mouth: 'flat', brow: 0, browY: -.012 };
    if (t >= T.glad5 && t < 24.4) F = { eyes: 'dot', mouth: 'grin', brow: .18, browY: .02 };
    if (t >= T.thumbs[0] && t < T.thumbs[1] + .2) F = { eyes: 'happy', mouth: 'grin', cheeks: .7 };
    if (t >= T.ratio && t < 39.6) F = { eyes: 'dot', mouth: 'grin', brow: .15 };
    if (inSip) F = { eyes: t < 1.2 || t > 41 ? 'happy' : 'dot', mouth: 'flat', brow: .1 };
    if (t >= T.glad) F = { eyes: 'happy', mouth: 'grin', cheeks: ss(seg(t, T.glad, T.glad + .3)), brow: .15 };
    hero.face(F); hero.blink(F.eyes === 'dot' && (t + .7) % 2.7 < .12);

    // ── the first cup (S1–S5): in the hand, then down on the bar, then hops off and pops out
    {
      const k = cupT(t); cup1.visible = t < T.away[1];
      if (cup1.visible) {
        if (t < T.away[0]) { cup1.position.set(k[0] + (t < T.down[1] ? pos.x : 0), k[1], k[2]); cup1.rotation.set(k[3], 0, k[4]); cup1.scale.setScalar(1); }
        else { const u = seg(t, ...T.away); cup1.position.copy(V(AT.cupDown.x, Y, AT.cupDown.z).lerp(cupAwayTo, eio(u))); cup1.position.y += .05 * arc(u); cup1.rotation.set(0, 0, .6 * u); cup1.scale.setScalar(1 - ss(seg(t, T.away[1] - .2, T.away[1]))); }
        cup1.userData.liquid.material.color.set(t >= 14.2 ? P.PALE : P.COFFEE);
      }
      steam1.position.copy(cup1.position).add(V(0, .03, 0)); steam1.update(t, cup1.visible ? .85 * (1 - ss(seg(t, 2.9, 3.4))) * (1 - .85 * Math.sin(Math.PI * seg(t, .45, 1.2))) : 0); BB.push([steam1, null]);
    }
    // arms. s = -1 (screen left): the cup, the spoon, the grinder body, the kettle, a wave. s = +1: cheek, fan, shrug, thumbs up, the crank, the second cup.
    {
      let tg = null, w = 0, rest = {};
      if (t < T.down[1] + .1) { cup1.updateMatrixWorld(true); tg = cup1.localToWorld(cup1.userData.handle.clone()); w = 1 - ss(seg(t, T.down[1], T.down[1] + .1)); }
      else if (t >= T.present[0] && t < T.present[1]) rest = { x: -.5 * Math.sin(Math.PI * seg(t, ...T.present)), z: -.22 - .9 * Math.sin(Math.PI * seg(t, ...T.present)) };
      else if (t >= T.grab - .12 && t < T.spoonOut + .2) { spoon.updateMatrixWorld(true); tg = spoon.localToWorld(V(.05, .016, 0)); w = ss(seg(t, T.grab - .12, T.grab)) * (1 - ss(seg(t, T.spoonOut, T.spoonOut + .2))); }
      else if (t >= T.grind[0] - .3 && t < T.grind[1] + .25) { grinder.updateMatrixWorld(true); tg = V(.07, Y + .012, -.05); w = .8 * ss(seg(t, T.grind[0] - .3, T.grind[0])) * (1 - ss(seg(t, T.grind[1], T.grind[1] + .25))); }
      else if (t >= T.lift[0] - .3 && t < T.back[1] + .25) { kettle.updateMatrixWorld(true); tg = kettle.localToWorld(kGrip.clone()); w = ss(seg(t, T.lift[0] - .3, T.lift[0])) * (1 - ss(seg(t, T.back[1], T.back[1] + .25))); }
      else if (t >= T.take[0] - .25) { cup2.updateMatrixWorld(true); tg = cup2.localToWorld(cup2.userData.handle.clone()); w = ss(seg(t, T.take[0] - .25, T.take[0])); }
      armTo(-1, tg, w, rest);
    }
    {
      let tg = null, w = 0, rest = {};
      if (t >= T.sour[0] - .1 && t < T.sour[1]) { tg = hero.headPos(.95, -.35).add(V(.018, 0, .03)); w = ss(seg(t, T.sour[0] - .1, T.sour[0] + .15)) * (1 - ss(seg(t, T.sour[1] - .3, T.sour[1]))); }
      else if (t >= T.bitter[0] + .1 && t < T.bitter[1]) { tg = hero.mouthPos().add(V(.055 + .014 * Math.sin((t - T.bitter[0]) * 26), -.004, .018)); w = ss(seg(t, T.bitter[0] + .1, T.bitter[0] + .35)) * (1 - ss(seg(t, T.bitter[1] - .3, T.bitter[1]))); }
      else if (t >= T.shrug[0] && t < T.shrug[1] + .3) { const u = Math.sin(Math.PI * seg(t, T.shrug[0], T.shrug[1] + .3)); rest = { x: -.5 * u, z: .22 + .95 * u }; }
      else if (t >= T.thumbs[0] && t < T.thumbs[1]) { const u = ss(seg(t, T.thumbs[0], T.thumbs[0] + .2)) * (1 - ss(seg(t, T.thumbs[1] - .25, T.thumbs[1]))); rest = { x: -.4 * u, z: .22 + 2.0 * u }; }
      else if (t >= T.present[0] && t < T.present[1]) rest = { x: -.5 * Math.sin(Math.PI * seg(t, ...T.present)), z: .22 + .9 * Math.sin(Math.PI * seg(t, ...T.present)) };
      else if (t >= T.grind[0] - .3 && t < T.grind[1] + .25) { grinder.updateMatrixWorld(true); const a = grinder.userData.crank.rotation.y; tg = grinder.localToWorld(V(.034 * Math.cos(a), .1, -.034 * Math.sin(a))); w = ss(seg(t, T.grind[0] - .3, T.grind[0])) * (1 - ss(seg(t, T.grind[1], T.grind[1] + .25))); }
      else if (t >= T.wave[0] && t < T.wave[1] + .3) { const u = ss(seg(t, T.wave[0], T.wave[0] + .25)) * (1 - ss(seg(t, T.wave[1], T.wave[1] + .3))); rest = { x: 0, z: .22 + 2.3 * u - .25 * u * Math.sin((t - T.wave[0]) * 14) }; }
      armTo(1, tg, w, rest);
    }

    // ── marks over the head
    { const s = popS(t, T.q, T.qOff - .25); question.visible = s > .002; if (question.visible) { question.position.copy(hero.headPos(1.15, 1.05)); question.scale.setScalar(s); billboard(question, ctx.camera, -.15 + .08 * Math.sin(t * 5)); } }
    { const on = t >= T.sour[0] + .05 && t < T.sour[1] - .2; shiver.visible = on; if (on) { shiver.position.copy(hero.headPos(0, 0)); billboard(shiver, ctx.camera, .05 * Math.sin(t * 31)); shiver.scale.setScalar(1 + .08 * Math.sin(t * 40)); } }
    { const s = popS(t, T.bitter[0] + .1, T.bitter[1] - .25); cloud.visible = s > .002; if (cloud.visible) { cloud.position.copy(hero.headPos(.2, 1.9)); cloud.position.y += .004 * Math.sin(t * 7); cloud.scale.setScalar(s); billboard(cloud, ctx.camera); } }
    { const on = t >= T.flat[0] + .2 && t < T.show[1]; dots.visible = on; if (on) { dots.position.copy(hero.headPos(1.35, .55)); billboard(dots, ctx.camera); dots.children.forEach((d, k) => d.visible = t > T.flat[0] + .3 + k * .35); } }
    sparks.forEach((sp, k) => { const t0 = T.glad + .05 + k * .12, s = popS(t, t0, 44.6); sp.visible = s > .002; if (sp.visible) { const a = k * 1.6 + .5; sp.position.copy(hero.headPos(Math.cos(a) * 1.7, .5 + Math.sin(a) * 1.0)); sp.scale.setScalar(s * (1 + .15 * Math.sin(t * 6 + k))); billboard(sp, ctx.camera, t * .8 + k); } });

    // ── causes (S2–S4)
    place(dishC, t, T.dishC, T.outC, AT.dishC);
    place(dishF, t, T.dishF, T.outF, AT.dishF);
    if (place(timer, t, T.timer, T.outF, AT.timer, { ry: -.25 })) { const d = t - T.timer - .15; if (d > 0 && d < 1) timer.rotation.z = .08 * Math.sin(d * 60) * (1 - d); }
    place(spoonH, t, T.spoonH, T.outH, AT.spoonH, { ry: .5 });
    place(oldBag, t, T.oldBag, T.outH, AT.oldBag, { ry: -.2 });
    { const d = t - T.oldBag; for (let i = 0; i < 16; i++) { const on = d > 0 && d < 1.2, a = i / 16 * 6.283, u = clamp(d / 1.2); m4.compose(on ? AT.oldBag.clone().add(V(Math.cos(a) * .05 * eo(u), .065 + .02 * eo(u) + hash(i) * .02, Math.sin(a) * .03 * eo(u))) : HID, Q0, ONE.clone().multiplyScalar(on ? (1 - u) * (.8 + hash(i * 3) * .8) : 1e-4)); dust.setMatrixAt(i, m4); } dust.instanceMatrix.needsUpdate = true; }

    // ── the kettle: pops in (S2, the cold water), heats up (S5), pours (S8)
    {
      const s = Math.max(popS(t, T.kettle, T.outC), popS(t, T.fix, T.clear)); kettle.visible = s > .002;
      if (kettle.visible) {
        const kp = kettlePose(t); kettle.position.copy(kp.pos); kettle.rotation.set(0, 0, -kp.phi * KD); kettle.scale.setScalar(s);
        if (t < T.lift[0]) kettle.position.y += .03 * arc(seg(t, T.kettle, T.kettle + .38)) + .02 * arc(seg(t, T.fix, T.fix + .35));
        kettle.userData.dial(lerp(80, 94, eio(seg(t, T.fix + .3, T.fix + .9))));
      }
    }
    // ── gear (S5 →)
    place(scale, t, T.scale, 1e9, AT.scale);
    if (place(grinder, t, T.grinder, T.clear, AT.grinder, { ry: .3 })) {
      const u = seg(t, ...T.grind), ang = 2 * Math.PI * 5 * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
      grinder.userData.crank.rotation.y = -ang + Math.PI * .5;
      grinder.userData.fillTo(t < T.toV60[0] ? ss(seg(t, T.grind[0] + .1, T.grind[1])) : 1 - ss(seg(t, T.toV60[0], T.toV60[0] + .25)));
      grinder.userData.beansLeft(t < T.bowlTip[1] ? 0 : 1 - seg(t, T.grind[0], T.grind[1] - .2));
      const sh = t > T.grind[0] && t < T.grind[1] ? .0012 * Math.sin(t * 70) : 0; grinder.position.x += sh;
    }
    spilled.visible = grinder.visible; spilled.scale.setScalar(1);
    place(bag, t, T.bag, T.clear + .1, AT.bag, { ry: .12 });
    // the spoon: in the fresh bag, scooped, carried, tipped, gone
    {
      const vis = t >= T.bag && t < T.spoonOut + .26; spoon.visible = vis;
      if (vis) {
        if (t < T.grab) { spoon.position.copy(bagTop).add(V(-.006, .004, 0)); spoon.rotation.set(0, 0, .9); spoon.scale.setScalar(popS(t, T.bag + .1)); spoon.userData.fill(0); }
        else { const k = spoonT(t); spoon.position.set(k[0], k[1], k[2]); spoon.rotation.set(0, 0, k[3]); spoon.scale.setScalar(1 - ss(seg(t, T.spoonOut, T.spoonOut + .25)));
          spoon.userData.fill(t < T.scoop[0] + .2 ? 0 : t < T.tip[0] ? 1 : 1 - seg(t, T.tip[0] + .05, T.tip[1])); }
      }
    }
    // the dosing bowl: on the scale, filled by the spoon (20.0 g), hops to the grinder and tips the beans in
    {
      const s = popS(t, T.bowl, T.bowlTip[1] + .05); bowl.visible = s > .002;
      if (bowl.visible) {
        const onScale = ON_SCALE.clone(), over = AT.grinder.clone().add(V(-.028, .1, 0));
        const u = seg(t, ...T.bowlHop); bowl.position.copy(onScale.lerp(over, eio(u))); bowl.position.y += .05 * arc(u) + (t < T.bowl + .4 ? .03 * arc(seg(t, T.bowl, T.bowl + .38)) : 0);
        bowl.rotation.set(0, 0, -1.6 * ss(seg(t, ...T.bowlTip))); bowl.scale.setScalar(s);
        bowl.userData.fill(t < T.tip[0] ? 0 : t < T.bowlTip[0] ? seg(t, T.tip[0] + .05, T.tip[1]) : 1 - seg(t, T.bowlTip[0], T.bowlTip[1]));
      }
    }
    // beans in flight: spoon → bowl, bowl → hopper
    if (t > T.tip[0] && t < T.tip[1] + .3) flight(fly, NF, t, T.tip[0] + .05, T.tip[1] + .1, overBowl.clone().add(V(-.004, -.004, 0)), ON_SCALE.clone().add(V(0, .012, 0)), .0, 1, 1);
    else if (t > T.bowlTip[0] && t < T.bowlTip[1] + .3) flight(fly, NF, t, T.bowlTip[0], T.bowlTip[1] + .15, AT.grinder.clone().add(V(-.016, .1, 0)), AT.grinder.clone().add(V(0, .075, 0)), .0, 1, 1);
    fly.visible = (t > T.tip[0] && t < T.tip[1] + .3) || (t > T.bowlTip[0] && t < T.bowlTip[1] + .3);
    // grounds: from the grinder's glass to the dripper
    flyG.visible = t > T.toV60[0] && t < T.toV60[1] + .2;
    if (flyG.visible) flight(flyG, NG, t, T.toV60[0], T.toV60[1], AT.grinder.clone().add(V(0, .03, 0)), v60Base.clone().add(V(0, .02, 0)), .09, 1.2, .5);
    // the scale display
    {
      const g = t < T.tip[0] ? 0 : t < T.bowlHop[0] ? 20 * ss(seg(t, T.tip[0] + .05, T.tip[1])) : t < T.pour[0] ? 0 : 300 * eio(seg(t, T.pour[0] + .1, T.pour[1]));
      const txt = g >= 100 ? `${Math.round(g)} g` : `${g.toFixed(1)} g`;
      scale.userData.show(txt, t >= T.ratio && t < T.v60off[0] + .4 ? '1:15' : '');
    }
    // the second cup and the dripper (S8, S9)
    {
      const s2 = popS(t, T.cup2); cup2.visible = s2 > .002;
      const hopU = seg(t, T.v60off[1] - .05, T.v60off[1] + .4), restPos = ON_SCALE.clone().lerp(AT.cup2, eio(hopU)), S9 = [.088, .158, -.066], H9 = [.062, .125, -.05];
      restPos.y += .05 * arc(hopU);
      if (cup2.visible) {
        cup2.userData.liquid.material.color.set(P.COFFEE); cup2.scale.setScalar(s2);
        let p = restPos.clone(), rx = 0;
        if (t >= T.take[0]) {
          const a = eio(seg(t, T.take[0], T.sip9[1])), b = eio(seg(t, T.sip9[2], T.sip9[3]));
          const at = t < T.sip9[2] ? restPos.clone().lerp(V(...S9), a) : V(...S9).lerp(V(...H9), b);
          p = at; rx = t < T.sip9[2] ? -.95 * a : -.95 * (1 - b);
          if (t < T.sip9[1]) p.y += .015 * arc(seg(t, T.take[0], T.sip9[1]));
        } else p.y += .03 * arc(seg(t, T.cup2, T.cup2 + .38));
        cup2.position.copy(p); cup2.rotation.set(rx, Math.PI, 0);
      }
      steam2.position.copy(cup2.position).add(V(0, .03, 0)); steam2.update(t, cup2.visible ? ss(seg(t, T.v60off[0], T.v60off[0] + .6)) * (t > T.sip9[1] - .1 && t < T.sip9[2] ? .3 : 1) : 0); BB.push([steam2, null]);
      const sv = popS(t, T.v60, T.v60off[1] - .1); v60.visible = sv > .002;
      if (v60.visible) {
        const u = seg(t, ...T.v60off); v60.position.copy(v60Base); v60.position.y += .07 * eo(u) + (t < T.v60 + .4 ? .03 * arc(seg(t, T.v60, T.v60 + .38)) : 0);
        v60.rotation.set(0, 0, .4 * u); v60.scale.setScalar(sv);
        v60.userData.bed.visible = t >= T.toV60[1] - .1; v60.userData.bed.scale.y = 1 + 1.2 * seg(t, T.pour[0], T.pour[0] + .6);
        v60.userData.level(t < T.pour[0] ? 0 : t < T.pour[1] ? .2 + .8 * seg(t, T.pour[0] + .2, T.pour[1]) : 1 - .7 * seg(t, T.pour[1], 40.3));
      }
    }
    // the water stream: spout tip → bed
    {
      const on = t > T.pour[0] && t < T.pour[1] + .05; stream.visible = on;
      if (on) {
        kettle.updateMatrixWorld(true); const a = kettle.localToWorld(kTip.clone()), b = tipOver(0, t).add(V(0, -.035, 0)), d = b.clone().sub(a), L = d.length();
        stream.position.copy(a).addScaledVector(d, .5); stream.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); stream.scale.set(1 + .15 * Math.sin(t * 50), L, 1 + .15 * Math.sin(t * 50));
      }
    }
    // the title tent drops onto the bar
    {
      const u = seg(t, ...T.title), d = t - T.title[1]; title.visible = t >= T.title[0];
      title.position.copy(AT.title); title.position.y += (1 - ei(u)) * .35 + (d > 0 && d < .35 ? .006 * Math.sin(Math.PI * d / .35) * (1 - d / .35) : 0);
      const sq = d > 0 && d < .2 ? 1 - .2 * Math.sin(Math.PI * d / .2) : 1; title.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); title.rotation.y = .2;
    }
    // rings: gear landing, title; the green ring on the fresh label's tick
    rings.forEach(({ m, t0, p }) => { const d = t - t0, on = d > 0 && d < 1; m.visible = on; if (on) { m.position.set(p.x, Y + .0006, p.z); m.scale.setScalar(.03 + d * .12); m.material.opacity = .6 * (1 - d); } });
    { const d = t - T.tick, on = d > 0 && d < .8; tickRing.visible = on; if (on) { bag.userData.label.updateMatrixWorld(true); tickRing.position.copy(bag.userData.label.localToWorld(V(0, -.015, .001))); tickRing.rotation.set(0, .12, 0); tickRing.scale.setScalar(.004 + d * .03); tickRing.material.opacity = .9 * (1 - d / .8); } }
    ctx.fx.flash = 0;
  };
  update.after = cam => { const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
    for (const [g, roll] of BB) { if (roll === null) g.rotation.set(0, e.y, 0); else { g.rotation.set(e.x, e.y, 0, 'YXZ'); g.rotateZ(roll); } } };
  return update;
}
