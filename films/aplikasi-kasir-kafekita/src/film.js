// "Aplikasi Kasir KafeKita": one take over the KafeKita desk. A small café: Rina's standing table (table 7) front left, the cashier's counter
// in the middle (running front to back, so customer and cashier face each other in profile), the kitchen bar at the back right.
// The rush (queue, paper slips, a wrong cup, a shout, the worried owner) → the slips are swept away and the gear pops on →
// one order followed: scan the tent card / tap NFC → menu → "Kopi Susu" → the note "Gula sedikit" typed → QRIS, LUNAS / the table number shown
// at the counter → the order card flies to the kitchen tablet → the barista reads the note and spoons half the sugar → the receipt prints →
// the glass hops to table 7 → a sip, ticks → the owner's sales report → the title on the table → the call to action, Rina points at the viewer.
// The voice-over clock is in vo.js (tools/timeline.py); the times below are cued to its words (vo_el/timeline.json).
import * as THREE from 'three';
import { makePerson } from './people.js';
import * as K from './cards.js';
import * as P from './props.js';
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, V, arc, beatBounce, squash, hops } from './anim.js';
import { VO, DUR as VDUR } from './vo.js';

export const DUR = VDUR;
export const END = { credit: 1e9 };       // no sign-off in a user's film
export { VO };
export const MAT = [2.4, 2.4];
const C = K.COL, TT = P.TABLE.TOP, CT = P.COUNTER.TOP, KT = P.KITCHEN.TOP;

// ── timeline (film seconds) ──
export const T = {
  cupHop: [4.55, 5.0], cross: 5.24, shout: [6.15, 7.75], worry: [8.7, 9.95],
  sweep: [9.95, 10.4], leave: 10.0, tent: 11.55, nfc: 11.72, printer: 12.0, tablet: 12.25,
  phoneIn: 13.55, scanUp: [14.25, 14.65], beam: [14.75, 15.4], scanDown: [15.45, 15.85], nfcDown: [15.95, 16.38], nfcTap: 16.41, nfcUp: [16.55, 16.95],
  menu: 18.9, pick: 21.0, note: 22.55, type: [24.55, 26.15], qris: 26.95, qrisScan: [27.7, 27.98], paid: 28.0,
  toCounter: [29.3, 29.8], showTable: 30.3, nod: [30.7, 31.3],
  fly: [32.25, 34.0], phoneOut: 34.6, toTable: [35.6, 36.1],
  read: [34.1, 35.6], noteHl: [37.45, 38.6], nod2: [38.2, 38.7],
  spoon: 38.55, dip: [38.7, 38.95], lift: [38.95, 39.2], shake: [39.35, 39.85], toGlass: [39.9, 40.15], tip: [40.15, 40.5], spoonOut: 40.6, ready: 40.65,
  print: [41.55, 42.35], glassHop: [43.6, 44.85],
  queueTick: 46.3, take: 46.75, sip: [47.0, 47.15, 47.55, 47.8], orderTick: 47.4, glad: 47.65,
  dash: [48.3, 49.9], ownerGlad: 48.8,
  title: [50.55, 50.85], cta: 54.85, point: [55.6, 59.9],
};

// ── places (x across, z towards the camera) ──
const RINA_T = V(-.42, 0, .14), RINA_C = V(-.15, 0, .06);
const AT = {
  cashier: V(.1, 0, -.05), owner: V(.2, 0, -.25), barista: V(.47, 0, -.385),
  q: [V(-.15, 0, -.05), V(-.27, 0, -.1), V(-.39, 0, -.15)],
  pad: V(.025, CT, -.07), printer: V(.0, CT, .1), cupFrom: V(.0, CT, .12),
  tent: V(-.47, TT, .265), nfc: V(-.43, TT, .205), cupT: V(-.37, TT, .215), number: V(-.47, TT, .265),
  tablet: V(.4, KT, -.27), glassK: V(.48, KT, -.315), sugar: V(.545, KT, -.32),
  queueSpot: V(-.12, .002, -.03), title: V(-.136, 0, .146), cta: V(-.42, TT, .285),
};
const PAL = {
  rina: { shirt: C.accent, trousers: '#6b4430', hair: '#3a2419', skin: '#f2c29b' },
  cashier: { shirt: '#c2ab95', trousers: '#8a7464', hair: '#2a1a12', skin: '#d9a77f' },
  barista: { shirt: '#c4533a', trousers: '#4a3226', hair: '#2a1a12', skin: '#c98b62', hat: C.cream },
  owner: { shirt: '#8a5a9e', trousers: '#3d3346', hair: '#1d1410', skin: '#a86b48' },
  q1: { shirt: '#7f8790', trousers: '#3c4148', hair: '#5a3a22', skin: '#e8b48f' },
  q2: { shirt: '#5f8a8b', trousers: '#384a4c', hair: '#151010', skin: '#8d5a3b' },
  q3: { shirt: '#b9a48c', trousers: '#5b4a3d', hair: '#7a4a26', skin: '#f0c8a8' },
};
const YAW = { rinaT: .25, rinaC: 1.2, cashier: -1.25, owner: -.45, barista: 0, q: 1.25 };

export function build(ctx) {
  const { world, ev } = ctx, scene = world.scene;
  ctx.fx = { flash: 0 };
  const add = o => (scene.add(o), o);

  // ── the set ──
  add(P.makeCounter()); add(P.makeKitchen()); add(P.makeTable());
  // soft window light patches
  { const [c, x] = K.canvas(512, 512, 1); x.filter = 'blur(26px)'; x.fillStyle = 'rgba(255,236,205,1)'; for (const [a, b] of [[60, 60], [270, 60], [60, 270], [270, 270]]) x.fillRect(a, b, 180, 180); x.filter = 'none';
    const lm = new THREE.MeshBasicMaterial({ map: world.tex(c), transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [px, pz, s, r] of [[-.75, .5, 1.1, .5], [.85, -.6, .9, .5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .8), lm); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(px, .0003, pz); m.renderOrder = 1; scene.add(m); } }
  // a plant pot and a stack of cups at the far corners: the café, not the topic
  { const pot = new THREE.Group(); pot.add(new THREE.Mesh(new THREE.CylinderGeometry(.035, .028, .05, 24), P.mat('#c4533a', .7))); pot.children[0].position.y = .025;
    for (let k = 0; k < 7; k++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.022, 14, 10), P.mat(k % 2 ? '#4f7d5a' : '#5d9168', .7)); l.scale.set(.55, 1.4, .3); const a = k / 7 * 6.28; l.position.set(Math.cos(a) * .015, .075 + (k % 3) * .008, Math.sin(a) * .015); l.rotation.set(Math.sin(a) * .5, a, Math.cos(a) * .5); pot.add(l); }
    pot.position.set(-.72, 0, -.32); pot.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(pot); }

  // ── props ──
  const pad = add(P.makePad()), pen = add(P.makePen()), cupW = add(P.makePaperCup(world)), number = add(P.makeNumber(world));
  const tent = add(P.makeTent(world)), nfc = add(P.makeNfc(world)), printer = add(P.makePrinter(world)), tablet = add(P.makeTablet(world));
  const phone = add(P.makePhone(world)), oPhone = add(P.makePhone(world, '#5b3a6b')), card = add(P.makeOrderCard(world));
  const glass = add(P.makeGlass()), sugar = add(P.makeSugar(world)), spoon = add(P.makeSpoon());
  const title = add(P.makeTitle(world)), cta = add(P.makeCta(world));
  const bang = add(P.makeBang(.03)), cloud = add(P.makeCloud(.026)), cross = add(P.makeBadge(false, .012));
  const tickQ = add(P.makeBadge(true, .024)), tickO = add(P.makeBadge(true, .012)), tickS = add(P.makeBadge(true, .01)), tickPay = add(P.makeBadge(true, .01));
  const sparks = [0, 1, 2, 3].map(() => add(P.makeSparkle(.011))), sparksO = [0, 1, 2].map(() => add(P.makeSparkle(.01, C.mustard)));
  // the order slips of the rush: an instanced pile on the counter that grows, then flies off when it is swept
  const NS = 16, slips = add(new THREE.InstancedMesh(P.slipGeo(), P.mat('#fbf6e9', .9), NS)); slips.castShadow = true; slips.receiveShadow = true;
  // sugar grains in flight
  const NG = 18, grains = add(new THREE.InstancedMesh(new THREE.SphereGeometry(.0011, 6, 4), P.mat('#ffffff', .8), NG));
  // the scan beam: a translucent amber wedge from the phone's lens to the tent card
  const beam = add(new THREE.Mesh(new THREE.ConeGeometry(.02, 1, 4, 1, true), new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, opacity: .25, depthWrite: false, side: THREE.DoubleSide, fog: false })));
  beam.renderOrder = 4;
  const ringM = (col = C.accent) => { const m = add(new THREE.Mesh(new THREE.RingGeometry(.94, 1, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }))); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
  const rings = [[T.tent, AT.tent], [T.nfc, AT.nfc], [T.printer, AT.printer], [T.tablet, AT.tablet], [T.nfcTap, AT.nfc], [T.nfcTap + .2, AT.nfc], [T.fly[1], AT.tablet], [T.glassHop[1], AT.cupT], [T.title[1], AT.title], [T.cta + .3, AT.cta]].map(([t0, p]) => ({ m: ringM(), t0, p }));
  const greenRings = [[T.queueTick, AT.queueSpot], [T.ready, AT.glassK]].map(([t0, p]) => ({ m: ringM(C.green), t0, p }));

  // ── the people ──
  const mk = (pal, o, name) => { const m = makePerson(pal, o, .018, name); scene.add(m.root); return m; };
  const rina = mk(PAL.rina, {}, 'rina'), cashier = mk(PAL.cashier, {}, 'cashier'), barista = mk(PAL.barista, { hat: true }, 'barista'), owner = mk(PAL.owner, {}, 'owner');
  const queue = [mk(PAL.q1, {}, 'q1'), mk(PAL.q2, {}, 'q2'), mk(PAL.q3, {}, 'q3')];
  const rinaHops = [{ t0: T.toCounter[0], t1: T.toCounter[1], from: RINA_T, to: RINA_C, h: .04 }, { t0: T.toTable[0], t1: T.toTable[1], from: RINA_C, to: RINA_T, h: .04 }];
  const rot = (p, yaw) => V(p.x * Math.cos(yaw) + p.z * Math.sin(yaw), p.y, -p.x * Math.sin(yaw) + p.z * Math.cos(yaw));
  const at = (M, local) => M.root.position.clone().add(rot(local, M.root.rotation.y));
  const reachLog = (k, s, name) => { if (window.__reach) window.__reach.push([+(window.__t || 0).toFixed(2), name, s, +k.toFixed(2)]); };
  const armTo = (M, s, target, w = 1, rest = {}) => {
    M.arm(s, { x: rest.x || 0, z: rest.z ?? s * .22 }); if (w <= 0 || !target) return;
    const r = M.handPos(s); reachLog(M.arm(s, { target: r.lerp(target, clamp(w)) }), s, M.name);
  };
  const blinkAt = (M, F, t, ph) => M.blink((F.eyes || 'dot') === 'dot' && (t + ph) % 2.7 < .12);

  // ── text in the world meant to be read: [id, text, t0, t1, corners(), pass?] ──
  const rect = (mesh, w, h, sx = 1, sy = 1, ox = 0, oy = 0) => () => { mesh.updateMatrixWorld(true); return [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => V(ox + x * w / 2 * sx, oy + y * h / 2 * sy, .001).applyMatrix4(mesh.matrixWorld)); };
  const tentFace = (g, x0, x1, y0, y1) => () => { const f = g.userData.front; f.updateMatrixWorld(true); const w = g.userData.w, h = g.userData.h; return [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => V(x * w, y * h, .001).applyMatrix4(f.matrixWorld)); };
  const ps = phone.userData.screen, PSW = phone.userData.sw, PSH = phone.userData.sh;   // phone canvas 260 × 500 → screen plane
  const pRect = (x0, y0, x1, y1) => rect(ps, PSW * (x1 - x0) / 260, PSH * (y1 - y0) / 500, 1, 1, PSW * ((x0 + x1) / 2 / 260 - .5), PSH * (.5 - (y0 + y1) / 2 / 500));
  const tsr = tablet.userData.screen, TW = tablet.userData.w, TH = tablet.userData.h;
  const tRect = (x0, y0, x1, y1) => rect(tsr, TW * (x1 - x0) / 560, TH * (y1 - y0) / 400, 1, 1, TW * ((x0 + x1) / 2 / 560 - .5), TH * (.5 - (y0 + y1) / 2 / 400));
  const os = oPhone.userData.screen;
  const oRect = (x0, y0, x1, y1) => rect(os, PSW * (x1 - x0) / 260, PSH * (y1 - y0) / 500, 1, 1, PSW * ((x0 + x1) / 2 / 260 - .5), PSH * (.5 - (y0 + y1) / 2 / 500));
  const paper = printer.userData.paper, RW = P.RECEIPT.w, RH = P.RECEIPT.h;
  ctx.read = [
    ['cup3', 'MEJA 3', 4.95, 7.2, rect(cupW.userData.label, cupW.userData.lw, cupW.userData.lh)],
    ['tent7', 'MEJA 7', 13.85, 16.0, tentFace(tent, -.42, .42, .32, .48)],
    ['menu', 'Kopi Susu', T.menu + .05, 21.6, pRect(80, 116, 250, 196)],
    ['note', 'Gula sedikit', T.type[0], 27.0, pRect(14, 152, 246, 248)],
    ['qris', 'QRIS Rp 22.000', T.qris + .05, T.paid, () => pRect(0, 110, 260, 430)(), true],
    ['paid', 'LUNAS', T.paid + .05, T.showTable - .02, pRect(40, 320, 220, 380)],
    ['meja7', 'MEJA 7', T.showTable + .02, T.fly[0] + .05, pRect(40, 140, 220, 380)],
    ['kmeja', 'MEJA 7', T.fly[1] + .05, 37.0, tRect(40, 104, 270, 188)],
    ['ksusu', 'Kopi Susu', T.fly[1] + .05, 37.0, tRect(40, 205, 420, 260)],
    ['knote', 'Gula sedikit', T.fly[1] + .05, 38.3, tRect(40, 272, 520, 364)],
    ['gula', 'GULA', 38.6, 40.95, rect(sugar.userData.label, sugar.userData.lw, sugar.userData.lh)],
    ['receipt', 'MEJA 7', 41.95, 43.9, rect(paper, RW * .9, RH * .14, 1, 1, 0, RH * (1 - 70 / 300))],
    ['receipt2', 'Kopi Susu · Gula sedikit · Rp 22.000', 42.35, 43.9, rect(paper, RW, RH * .4, 1, 1, 0, RH * .45), true],
    ['dash', 'Rp 4.860.000', 48.3, 50.85, oRect(14, 150, 250, 230)],
    ['title1', 'KafeKita', T.title[1] + .15, 54.75, tentFace(title, -.47, .47, .48, .22)],
    ['title2', 'Kelola Kafe Jadi Lebih Tenang', T.title[1] + .15, 54.75, tentFace(title, -.47, .3, .2, -.42)],
    ['cta1', 'Ketik kafekita di kolom komentar', 55.5, VDUR + 1, tentFace(cta, -.47, .47, .48, .02)],
    ['cta2', 'coba GRATIS 3 minggu', 55.5, VDUR + 1, tentFace(cta, -.47, .3, .0, -.42)],
  ];

  // ── sound events ──
  const E = (t, type, o = {}) => ev.push({ t, type, ...o });
  E(0, 'room', { d: VDUR });
  E(.05, 'scribble', { d: 9.8 });
  for (let i = 0; i < NS; i++) E(.25 + i * .5, 'slip');
  queue.forEach((_, i) => E(1.3 + i * .18, 'tap', { soft: 1 }));
  E(T.cupHop[0], 'hop'); E(T.cupHop[1], 'land', { v: .5 }); E(T.cross, 'pop', { k: 1, bad: 1 }); E(T.cross + .12, 'wrong');
  E(T.shout[0], 'shout'); E(T.shout[0] + .7, 'shout', { lo: 1 }); E(T.worry[0], 'pop', { k: 2, bad: 1 }); E(T.worry[0] + .1, 'groan');
  E(T.sweep[0], 'sweep'); E(T.sweep[0] + .1, 'paper', { d: .5 }); queue.forEach((_, i) => E(T.leave + i * .08, 'hop'));
  E(10.4, 'out'); E(10.45, 'out'); E(11.2, 'out');
  [[T.tent, 0], [T.nfc, 2], [T.printer, 4], [T.tablet, 6]].forEach(([t, k]) => E(t, 'pop', { k, good: 1 }));
  E(T.phoneIn, 'pop', { k: 3, good: 1 }); E(T.scanUp[0], 'lift'); E(T.beam[0], 'scan', { d: T.beam[1] - T.beam[0] }); E(T.beam[1] - .05, 'beep');
  E(T.nfcTap, 'nfc'); E(T.menu, 'ui', { k: 0 }); E(T.pick, 'tap'); E(T.pick + .05, 'ui', { k: 2 }); E(T.note, 'ui', { k: 4 });
  for (let i = 0; i < 12; i++) if ('Gula sedikit'[i] !== ' ') E(T.type[0] + i * (T.type[1] - T.type[0]) / 12, 'type');
  E(T.qris, 'ui', { k: 1 }); E(T.qrisScan[0], 'scan', { d: .3 }); E(T.paid, 'ok');
  rinaHops.forEach(h => { E(h.t0, 'hop'); E(h.t1, 'land', { v: .4 }); });
  E(T.showTable, 'ui', { k: 3 }); E(T.nod[0], 'nod');
  E(T.fly[0], 'whoosh2', { d: T.fly[1] - T.fly[0] }); E(T.fly[1], 'land', { v: .3 }); E(T.fly[1] + .02, 'ding');
  E(T.phoneOut, 'out'); E(T.noteHl[0], 'ui', { k: 5 }); E(T.nod2[0], 'nod');
  E(T.spoon, 'pop', { k: 1, good: 1 }); E(T.dip[0] + .15, 'sugar', { d: .2 }); E(T.shake[0], 'sugar', { d: .4, shake: 1 }); E(T.tip[0] + .05, 'sugar', { d: .3 }); E(T.tip[1], 'clink'); E(T.spoonOut, 'out'); E(T.ready, 'ok');
  E(T.print[0], 'printer', { d: T.print[1] - T.print[0] });
  E(T.glassHop[0], 'hop'); E(T.glassHop[1], 'clink'); E(T.glassHop[1] + .02, 'land', { v: .35 });
  E(T.queueTick, 'ok'); E(T.sip[1] + .05, 'sip', { d: T.sip[2] - T.sip[1] }); E(T.orderTick, 'ok'); E(T.glad, 'glad');
  E(T.dash[0], 'ui', { k: 2 }); for (let i = 0; i < 7; i++) E(T.dash[0] + .1 + i * .17, 'bar', { k: i }); E(T.ownerGlad, 'glad');
  E(T.title[0] - .1, 'drop'); E(T.title[1], 'titleLand'); E(T.cta, 'pop', { k: 4, good: 1 }); E(T.cta + .3, 'land', { v: .3 }); E(T.point[0], 'glad');

  // ── subjects for the camera ──
  const tmp = new THREE.Vector3();
  Object.assign(ctx.subj, {
    rush: () => V(-.08, .13, -.06), queue: () => V(-.25, .16, -.08),
    cashFace: () => cashier.headPos(0, -.2).add(V(-.01, 0, .01)), rinaFace: () => rina.headPos(0, -.25), ownerFace: () => owner.headPos(0, -.2),
    wrongCup: () => V(-.4, .15, .2), set: () => V(-.08, .1, -.03),
    rinaMid: () => rina.root.position.clone().add(V(.02, .15, .06)), tent: () => V(-.44, .16, .23),
    phone: () => phone.getWorldPosition(tmp).clone(), phoneFace: () => phone.getWorldPosition(tmp).clone().lerp(rina.headPos(0, -.3), .45),
    pay: () => rina.headPos(0, -.6).lerp(cashier.headPos(0, -.6), .5), card: () => card.getWorldPosition(tmp).clone(),
    tablet: () => AT.tablet.clone().add(V(.0, .04, .0)), baristaRead: () => barista.headPos(0, -.4).lerp(AT.tablet.clone().add(V(0, .04, 0)), .5),
    sugarGlass: () => V(.51, .165, -.33), printer: () => AT.printer.clone().add(V(0, .055, .01)),
    glass: () => glass.getWorldPosition(tmp).clone().add(V(0, .03, 0)), counterFront: () => V(-.02, .13, -.05),
    ownerPhone: () => oPhone.getWorldPosition(tmp).clone().lerp(owner.headPos(0, -.2), .25),
    finale: () => V(-.044, .12, -.04), cta: () => V(-.42, .16, .24),
  });

  // ── helpers ──
  const popS = (t, t0, t1 = 1e9, dur = .38) => t < t0 || t >= t1 + .26 ? 0 : back(seg(t, t0, t0 + dur), 2.4) * (1 - ss(seg(t, t1, t1 + .25)));
  const place = (g, t, t0, t1, p, extra = {}) => {
    const s = popS(t, t0, t1); g.visible = s > .002; if (!g.visible) return false;
    g.position.copy(p); g.position.y += .03 * arc(seg(t, t0, t0 + .38)) + (extra.dy || 0); g.scale.setScalar(Math.max(.002, s)); g.rotation.set(extra.rx || 0, extra.ry || 0, extra.rz || 0);
    return true;
  };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), ONE = V(1, 1, 1), HID = V(0, -1, 0);
  const BB = [];   // billboards: [object, roll], faced to the camera after the rig has moved it
  const mark = (g, t, t0, t1, p, roll = 0, sc = 1) => { const s = popS(t, t0, t1, .3); g.visible = s > .002; if (g.visible) { g.position.copy(p); g.scale.setScalar(s * sc); BB.push([g, roll]); } };
  const ringAt = ({ m, t0, p }, t) => { const d = t - t0, on = d > 0 && d < 1; m.visible = on; if (on) { m.position.set(p.x, p.y + .0008, p.z); m.scale.setScalar(.02 + d * .1); m.material.opacity = .6 * (1 - d); } };
  const setPhone = (g, pos, yaw, pitch, s = 1) => { g.position.copy(pos); g.rotation.set(pitch, yaw, 0, 'YXZ'); g.scale.setScalar(Math.max(.002, s)); g.visible = s > .002; };
  const env = (t, a, b, fi = .2, fo = .2) => Math.min(ss(seg(t, a, a + fi)), 1 - ss(seg(t, b - fo, b)));

  // two passes per frame: the first places every prop, the second lets the arms read those fresh poses (a frame never depends on the one before)
  const step = t => {
    BB.length = 0;

    // ── Rina: position (two hops), yaw, idle ──
    const hp = hops(t, rinaHops, RINA_T);
    const atCounter = t >= T.toCounter[0] && t < T.toTable[1];
    let ry = YAW.rinaT;
    if (t >= T.toCounter[0]) ry = lerp(YAW.rinaT, YAW.rinaC, eio(seg(t, ...T.toCounter)));
    if (t >= T.toTable[0]) ry = lerp(YAW.rinaC, YAW.rinaT, eio(seg(t, ...T.toTable)));
    if (t >= 50.6) ry = lerp(YAW.rinaT, -.45, eio(seg(t, 50.6, 51.0))) + (.55) * eio(seg(t, T.cta - .2, T.cta + .3));
    const rIdle = t > T.point[0] ? beatBounce(t, T.point[0], DUR, .005) : { y: 0, sq: 1 };
    const shoutHop = .012 * arc(seg(t, T.shout[0], T.shout[0] + .3)) + .012 * arc(seg(t, T.shout[0] + .7, T.shout[0] + 1.0));
    const gladHop = .018 * arc(seg(t, T.glad, T.glad + .4)) + .014 * arc(seg(t, T.paid, T.paid + .35));
    const rp = hp.pos.clone(); rp.y += rIdle.y + shoutHop + gladHop;
    const rLean = t > T.scanUp[0] - .2 && t < T.nfcUp[1] + .2 ? .1 * env(t, T.scanUp[0] - .2, T.nfcUp[1] + .2, .3, .3) : (atCounter && t < T.fly[0] + .3 ? .08 * env(t, T.toCounter[1], T.fly[0] + .3) : 0);
    rina.set({ pos: rp, yaw: ry, lean: rLean, sq: squash(t, hp.lands, hp.takeoffs, hp.air, .6) * rIdle.sq });

    // the phone (Rina's hand s = -1): in her hand from T.phoneIn; scan over the tent card's back, tap the NFC sticker, then held up to read; shown at the counter; put away
    {
      const s = popS(t, T.phoneIn, T.phoneOut, .3);
      let pos = at(rina, V(-.012, .142, .072)), yaw = ry * .5, pitch = -.15;
      if (atCounter) { pos = at(rina, V(-.02, .155, .085)); yaw = ry - .75; pitch = -.12; }
      const qrBack = AT.tent.clone().add(V(.02, .095, -.045)), nfcTop = AT.nfc.clone().add(V(0, .006, 0));
      const up = eio(seg(t, ...T.scanUp)) * (1 - eio(seg(t, ...T.scanDown))), dn = eio(seg(t, ...T.nfcDown)) * (1 - eio(seg(t, ...T.nfcUp)));
      if (up > 0) { pos = pos.lerp(qrBack, up); yaw = lerp(yaw, Math.PI, up); pitch = lerp(pitch, -.35, up); }
      if (dn > 0) { pos = pos.lerp(nfcTop.clone().add(V(0, .003, 0)), dn); pitch = lerp(pitch, -Math.PI / 2, dn); }
      if (t >= T.toCounter[0] && t < T.toCounter[1]) pos.y += .01 * arc(seg(t, ...T.toCounter));
      setPhone(phone, pos, yaw, pitch, s);
      // the screen
      const pu = phone.userData;
      if (t < T.menu) pu.show('home');
      else if (t < T.pick) pu.show('menu');
      else if (t < T.note) pu.show('pick');
      else if (t < T.qris) pu.show('note', t < T.type[0] ? 0 : 12 * seg(t, ...T.type) + (t > T.type[1] ? (t - T.type[1]) : 0));
      else if (t < T.paid) pu.show('qris');
      else if (t < T.showTable) pu.show('paid');
      else if (t < T.fly[0] + .4) pu.show('table');
      else pu.show('home');
    }
    // Rina's arms: s = -1 holds the phone (or reaches the cup / the glass); s = +1 taps, types, waves, sips, points
    {
      let tg = null, w = 0, rest = {};
      if (phone.visible) { phone.updateMatrixWorld(true); tg = phone.localToWorld(V(-.004, -.034, -.008)); w = ss(seg(t, T.phoneIn, T.phoneIn + .2)) * (1 - ss(seg(t, T.phoneOut - .2, T.phoneOut))); }
      armTo(rina, -1, tg, w, rest);
    }
    {
      let tg = null, w = 0, rest = {};
      if (t > T.cross && t < T.shout[0]) { tg = AT.cupT.clone().add(V(-.012, .025, -.004)); w = env(t, T.cross, T.shout[0], .3, .25) * .9; }
      else if (t >= T.shout[0] && t < T.shout[1]) { const u = env(t, T.shout[0], T.shout[1], .2, .3); rest = { x: -.3 * u, z: .22 + 2.3 * u - .3 * u * Math.sin((t - T.shout[0]) * 16) }; }
      else if (t >= T.pick - .3 && t < T.pick + .3) { phone.updateMatrixWorld(true); tg = phone.localToWorld(V(-.003, .006, .008)); w = env(t, T.pick - .3, T.pick + .3, .2, .2); }
      else if (t >= T.type[0] - .3 && t < T.type[1] + .3) { phone.updateMatrixWorld(true); const k = Math.floor((t - T.type[0]) / ((T.type[1] - T.type[0]) / 12)); tg = phone.localToWorld(V((hash(k) - .5) * .012, -.025 - hash(k * 3) * .004, .011 + .003 * Math.abs(Math.sin((t - T.type[0]) * 40)))); w = env(t, T.type[0] - .3, T.type[1] + .3, .25, .25); }
      else if (t >= T.qrisScan[0] - .2 && t < T.paid + .3) { phone.updateMatrixWorld(true); tg = phone.localToWorld(V(.004, -.01, .008)); w = env(t, T.qrisScan[0] - .2, T.paid + .3, .2, .25); }
      else if (t >= T.take - .3 && t < T.sip[3] + .35) { glass.updateMatrixWorld(true); tg = glass.localToWorld(V(.012, .022, 0)); w = env(t, T.take - .3, T.sip[3] + .35, .3, .3); }
      else if (t >= T.glad && t < T.glad + 1.0) { const u = env(t, T.glad, T.glad + 1.0, .2, .3); rest = { x: -.4 * u, z: .22 + 2.0 * u }; }
      else if (t >= T.point[0]) { const u = ss(seg(t, T.point[0], T.point[0] + .3)); const sh = rina.shoulder(1); tg = sh.add(V(.15, .6, .8).normalize().multiplyScalar(rina.ARM * 1.3)); tg.y += .004 * Math.sin((t - T.point[0]) * 6); w = u; }
      armTo(rina, 1, tg, w, rest);
    }
    // Rina's head and face
    {
      let hy = 0, hr = 0, hpi = 0, F = { eyes: 'dot', mouth: 'smile' };
      if (t < T.cupHop[0]) { hy = .45; hr = .08 * Math.sin(t * 2.2); F = { eyes: 'half', mouth: 'flat', brow: .1 }; }
      else if (t < T.shout[0]) { hpi = .25 * ss(seg(t, T.cupHop[0], T.cupHop[1])); hy = .45 * (1 - ss(seg(t, T.cupHop[0], T.cupHop[1]))); F = t < T.cross ? { eyes: 'dot', mouth: 'smile' } : { eyes: 'wide', mouth: 'o', brow: .4, browY: .02 }; hr = t > T.cross ? .15 * ss(seg(t, T.cross, T.cross + .3)) : 0; }
      else if (t < T.shout[1] + .2) { hy = .5; hpi = -.08; F = { eyes: 'squeeze', mouth: 'o', brow: -.3 }; }
      else if (t < T.tent) { hy = .3; F = { eyes: 'half', mouth: 'sad', brow: .3 }; }
      else if (t < T.phoneIn) { hpi = .2; F = { eyes: 'wide', mouth: 'smile', brow: .2, browY: .015 }; }
      else if (t < T.paid) { hpi = .32; hy = -.12; F = { eyes: 'dot', mouth: 'smile' }; if (t > T.menu && t < T.menu + .6) F = { eyes: 'wide', mouth: 'grin', brow: .15 }; }
      else if (t < T.toCounter[0]) { F = { eyes: 'happy', mouth: 'grin', cheeks: .7 }; hpi = .1; }
      else if (t < T.toTable[0]) { hy = .25; F = { eyes: 'dot', mouth: 'smile', brow: .1 }; }
      else if (t < T.glassHop[1]) { hy = .55; F = { eyes: 'dot', mouth: 'smile' }; }
      else if (t < T.sip[1] - .1) { hpi = .2; F = { eyes: 'happy', mouth: 'grin', cheeks: .6 }; }
      else if (t < T.sip[2] + .05) { hpi = .05; F = { eyes: 'happy', mouth: 'flat', brow: .1 }; }
      else { F = { eyes: 'happy', mouth: 'grin', cheeks: ss(seg(t, T.glad, T.glad + .3)), brow: .15 }; if (t > 49.5 && t < T.point[0]) F = { eyes: 'dot', mouth: 'grin', cheeks: .5 }; hr = t < T.glad + .6 ? .1 * Math.sin(Math.PI * seg(t, T.glad, T.glad + .6)) : 0; }
      if (t >= T.shout[0] && t < T.shout[1]) hy += .05 * Math.sin((t - T.shout[0]) * 9);
      rina.head(hy, hr, hpi); rina.face(F); blinkAt(rina, F, t, .3);
    }

    // ── the cashier: scribbles on the pad (rush), sweeps it clear, nods at table 7, smiles ──
    {
      const busy = t < T.sweep[0];
      const bob = busy ? .004 * Math.abs(Math.sin(t * 9)) : beatBounce(t, 50.85, DUR, .004).y;
      cashier.set({ pos: AT.cashier.clone().add(V(0, bob, 0)), yaw: YAW.cashier, lean: busy || (t >= T.sweep[0] && t < T.sweep[1] + .2) ? .12 : (t > T.print[0] && t < T.print[1] + .4 ? .06 : 0), tiltZ: busy ? .03 * Math.sin(t * 13) : 0 });
      let hy = 0, hpi = 0, F;
      if (busy) { hpi = .38; hy = .05 * Math.sin(t * 3); F = { eyes: 'squeeze', mouth: 'sad', brow: .45, browY: .01 }; }
      else if (t < 10.9) F = { eyes: 'dot', mouth: 'flat', brow: -.15 };
      else F = { eyes: 'dot', mouth: 'smile' };
      if (t > 10.9 && t < 13.4) F = { eyes: 'happy', mouth: 'grin', cheeks: .5 };
      if (t >= T.toCounter[1] && t < T.fly[0]) { hy = -.15; F = { eyes: 'dot', mouth: 'smile', brow: .1 }; }
      if (t >= T.nod[0] && t < T.nod[1]) { hpi += .18 * Math.sin(Math.PI * seg(t, ...T.nod) * 2) ** 2; F = { eyes: 'happy', mouth: 'grin', cheeks: .5 }; }
      if (t > T.print[0] && t < 44.0) { hpi = .3; hy = .3; F = { eyes: 'dot', mouth: 'grin' }; }
      if (t > T.title[1]) F = { eyes: 'happy', mouth: 'grin', cheeks: .6 };
      cashier.head(hy, 0, hpi); cashier.face(F); blinkAt(cashier, F, t, 1.1);
      // pen hand (s = -1) scribbles; the other hand holds the pad, then sweeps the counter
      const padP = AT.pad.clone().add(V(0, .006, 0));
      if (busy) { const sc = V(.006 * Math.sin(t * 23), 0, .008 * Math.sin(t * 7.3)); armTo(cashier, -1, padP.clone().add(sc).add(V(0, .012, 0)), 1); }
      else if (t < 13.4 && t > 10.9) armTo(cashier, -1, null, 0, { z: -.3, x: -1.8 * env(t, 10.9, 13.4, .3, .3) });
      else armTo(cashier, -1, null, 0);
      if (t < T.sweep[0]) armTo(cashier, 1, padP.clone().add(V(.012, 0, .02)), .9);
      else if (t < T.sweep[1] + .25) { const u = eio(seg(t, ...T.sweep)); armTo(cashier, 1, V(.045, CT + .012, lerp(-.05, .06, u)), env(t, T.sweep[0] - .05, T.sweep[1] + .25, .08, .2)); }
      else if (t > T.title[1] + .3 && t < T.title[1] + 1.6) { const u = env(t, T.title[1] + .3, T.title[1] + 1.6, .2, .3); armTo(cashier, 1, null, 0, { x: -.3 * u, z: .22 + 2.2 * u - .25 * u * Math.sin((t - T.title[1]) * 14) }); }
      else armTo(cashier, 1, null, 0);
      // the pen in the scribbling hand
      pen.visible = busy || t < T.sweep[1]; if (pen.visible) { pen.position.copy(cashier.handPos(-1)).add(V(0, .008, 0)); pen.rotation.set(.5, 0, .4); }
    }
    // the pad, the slips (a growing pile), swept off at T.sweep
    place(pad, t, -1, T.sweep[1] - .05, AT.pad);
    {
      for (let i = 0; i < NS; i++) {
        const t0 = .25 + i * .5, born = t >= t0, base = AT.pad.clone().add(V(-.035 + (hash(i * 1.7) - .5) * .03, .004 + Math.floor(i / 2) * .0013, (hash(i * 3.1) - .5) * .09));
        let p = base.clone(), s = born ? back(seg(t, t0, t0 + .25), 2) : 1e-4, rx = (hash(i) - .5) * .2, ryy = hash(i * 5) * 3;
        if (born && t < t0 + .25) { const from = AT.pad.clone().add(V(0, .03, 0)); p = from.lerp(base, eo(seg(t, t0, t0 + .25))); p.y += .02 * arc(seg(t, t0, t0 + .25)); }
        const ts = T.sweep[0] + .05 + hash(i * 9) * .2;
        if (born && t >= ts) { const u = seg(t, ts, ts + .55); p = base.clone().add(V(-.15 - hash(i * 2) * .12, .05 * arc(u) - .1 * u * u, .15 + hash(i * 4) * .15).multiplyScalar(eo(u))).add(base.clone().multiplyScalar(0)); p.y = Math.max(.001, p.y); rx += u * 6; s *= 1 - ss(seg(u, .6, 1)); }
        q.setFromEuler(new THREE.Euler(rx, ryy, 0)); m4.compose(born && s > .001 ? p : HID, q, ONE.clone().multiplyScalar(born ? Math.max(1e-4, s) : 1e-4)); slips.setMatrixAt(i, m4);
      }
      slips.instanceMatrix.needsUpdate = true; slips.visible = t < T.sweep[1] + .8;
    }

    // ── the queue (rush): impatient, then they leave at the turn ──
    queue.forEach((M, i) => {
      const lt = T.leave + i * .08, gone = t > lt + .45; if (gone) { M.set({ vis: false }); return; }
      const bb = beatBounce(t, 0, lt, .006, i * .17), u = seg(t, lt, lt + .45);
      const p = AT.q[i].clone().add(V(-.12 * eo(u), bb.y + .03 * arc(u), .05 * eo(u)));
      M.set({ pos: p, yaw: YAW.q - .9 * u, sq: bb.sq, scale: 1 - ss(seg(u, .55, 1)) });
      const F = i === 1 ? { eyes: 'half', mouth: 'sad', brow: .3 } : { eyes: 'half', mouth: 'flat', brow: i ? -.2 : .2 };
      M.face(F); M.head(.15 * Math.sin(t * 1.3 + i), 0, i === 0 ? .1 : -.05);
      M.arm(-1); M.arm(1, i === 2 ? { x: -.2, z: .22 + .9 * Math.abs(Math.sin(t * 2.5)) } : {});   // the last one checks the time, again
      if (i === 0) M.arm(-1, { x: -.9, z: -.5 });
    });

    // ── the owner: worried in the rush (hand on the forehead, a cloud), calm after, reads the sales report and smiles ──
    {
      const ob = t > T.title[1] ? beatBounce(t, T.title[1], DUR, .005, .2) : { y: 0, sq: 1 };
      owner.set({ pos: AT.owner.clone().add(V(0, ob.y + .014 * arc(seg(t, T.ownerGlad, T.ownerGlad + .35)), 0)), yaw: YAW.owner, sq: ob.sq });
      let hy = 0, hr = 0, hpi = 0, F = { eyes: 'dot', mouth: 'smile' };
      if (t < T.worry[0]) { hy = .5; hpi = .2; F = { eyes: 'dot', mouth: 'flat', brow: .35, browY: .01 }; }
      else if (t < T.worry[1]) { hr = -.12; hpi = .1; hy = 0; F = { eyes: 'squeeze', mouth: 'sad', brow: .45 }; }
      else if (t < T.dash[0] - .5) { hy = .3; F = { eyes: 'dot', mouth: 'smile' }; }
      else if (t < T.ownerGlad) { hpi = .3; F = { eyes: 'dot', mouth: 'smile', brow: .1 }; }
      else { hpi = t < T.title[0] ? .2 : 0; F = { eyes: 'happy', mouth: 'grin', cheeks: ss(seg(t, T.ownerGlad, T.ownerGlad + .3)) }; }
      owner.head(hy, hr, hpi); owner.face(F); blinkAt(owner, F, t, 2.1);
      if (t >= T.worry[0] - .2 && t < T.worry[1] + .2) armTo(owner, 1, owner.headPos(1.0, .45), env(t, T.worry[0] - .2, T.worry[1] + .2, .25, .25));
      else armTo(owner, 1, null, 0, t < T.worry[0] ? { x: -.4, z: .5 } : {});
      // her phone (s = -1) from 47.6
      const s = popS(t, 47.6, 1e9, .3); oPhone.visible = s > .002;
      if (oPhone.visible) { setPhone(oPhone, at(owner, V(-.05, .15, .066)), .3, -.15, s); oPhone.userData.show('dash', seg(t, ...T.dash)); oPhone.updateMatrixWorld(true); armTo(owner, -1, oPhone.localToWorld(V(-.002, -.036, -.008)), ss(seg(t, 47.6, 47.85))); }
      else armTo(owner, -1, null, 0, t < T.worry[0] ? { x: -.4, z: -.5 } : {});
    }

    // ── the barista: works the machine, reads the tablet, spoons half the sugar, sends the glass ──
    {
      const bb = t > T.title[1] ? beatBounce(t, T.title[1], DUR, .005, .35) : { y: 0, sq: 1 };
      const leanB = t > T.spoon - .2 && t < T.spoonOut + .2 ? .12 : (t < T.fly[1] ? .06 : 0);
      barista.set({ pos: AT.barista.clone().add(V(0, bb.y, 0)), yaw: YAW.barista, lean: leanB, sq: bb.sq });
      let hy = 0, hpi = 0, F = { eyes: 'dot', mouth: 'flat' };
      if (t < T.fly[1]) { hy = -.6; hpi = .2; }
      else if (t < T.read[1]) { hy = .35 * ss(seg(t, T.fly[1], T.fly[1] + .3)); hpi = .35; F = { eyes: 'wide', mouth: 'o', brow: .2, browY: .015 }; }
      else if (t < T.noteHl[0]) { hy = .3; hpi = .3; F = { eyes: 'dot', mouth: 'smile' }; }
      else if (t < T.spoon) { hy = .35; hpi = .35 + .16 * Math.sin(Math.PI * seg(t, ...T.nod2) * 2) ** 2; F = { eyes: 'wide', mouth: 'smile', brow: .25, browY: .02 }; }
      else if (t < T.ready + .2) { hy = -.2; hpi = .45; F = { eyes: 'dot', mouth: 'smile' }; }
      else F = { eyes: 'happy', mouth: 'grin', cheeks: .5 };
      barista.head(hy, 0, hpi); barista.face(F); blinkAt(barista, F, t, .7);
      // s = -1: the spoon; s = +1: the machine (rush), the glass (sends it), a wave at the end
      armTo(barista, -1, null, 0, t < T.fly[1] - .3 ? { x: -.5, z: -.4 } : {});
      if (t >= T.spoon - .15 && t < T.spoonOut + .15) { spoon.updateMatrixWorld(true); armTo(barista, 1, t < T.spoon ? AT.sugar.clone().add(V(0, .07, -.05)) : spoon.localToWorld(V(.05, .006, 0)), env(t, T.spoon - .15, T.spoonOut + .15, .15, .15)); }
      else if (t < T.fly[1] - .3) armTo(barista, 1, V(.62 + .004 * Math.sin(t * 5), KT + .03, -.32), .9);
      else if (t > T.glassHop[0] - .4 && t < T.glassHop[0] + .1) armTo(barista, 1, AT.glassK.clone().add(V(.01, .02, 0)), env(t, T.glassHop[0] - .4, T.glassHop[0] + .1, .25, .1));
      else if (t > T.title[1] + .5 && t < T.title[1] + 1.8) { const u = env(t, T.title[1] + .5, T.title[1] + 1.8, .2, .3); armTo(barista, 1, null, 0, { x: -.3 * u, z: .22 + 2.2 * u - .25 * u * Math.sin((t - T.title[1]) * 13) }); }
      else armTo(barista, 1, null, 0);
    }

    // ── the rush props: the number stand, the wrong cup and its cross ──
    place(number, t, -1, T.tent - .3, AT.number, { ry: .35 });
    {
      const s = t < T.cupHop[0] ? 0 : 1 - ss(seg(t, 10.45, 10.7)); cupW.visible = s > .002 && t < 10.75;
      if (cupW.visible) { const u = seg(t, ...T.cupHop); const p = AT.cupFrom.clone().lerp(AT.cupT, eio(u)); p.y += .07 * arc(u); cupW.position.copy(p); cupW.rotation.set(0, -.15 + .6 * (1 - u), 0); cupW.scale.setScalar(s * (t < T.cupHop[1] + .2 ? squash(t, [T.cupHop[1]], [], null, .5) : 1)); }
    }
    mark(cross, t, T.cross, 10.4, AT.cupT.clone().add(V(.018, .065, .01)), .05 * Math.sin(t * 6));
    mark(bang, t, T.shout[0] + .05, T.shout[1] - .1, rina.headPos(1.5, 1.0), -.25 + .1 * Math.sin(t * 18), 1 + .1 * Math.sin(t * 20));
    { const s = popS(t, T.worry[0] + .05, T.worry[1] - .1); cloud.visible = s > .002; if (cloud.visible) { cloud.position.copy(owner.headPos(0, 2.1)); cloud.position.y += .003 * Math.sin(t * 7); cloud.scale.setScalar(s); BB.push([cloud, 0]); } }

    // ── the gear ──
    place(tent, t, T.tent, T.cta - .3, AT.tent, { ry: .35 });
    place(nfc, t, T.nfc, 1e9, AT.nfc);
    place(printer, t, T.printer, 1e9, AT.printer, { ry: 0 });
    printer.userData.out(t < T.print[0] ? 0 : ss(seg(t, ...T.print)));
    if (t > T.print[0] && t < T.print[1]) printer.position.x += .0008 * Math.sin(t * 90);
    if (place(tablet, t, T.tablet, 1e9, AT.tablet)) {
      const tu = tablet.userData;
      if (t < T.fly[1]) tu.show('idle'); else if (t < T.ready) tu.show('order', t > T.noteHl[0] ? Math.sin(Math.PI * Math.min(1, seg(t, ...T.noteHl) * 2)) ** 2 : 0); else tu.show('done');
    }
    // the scan beam: lens → the tent card's back (QR)
    {
      const on = t > T.beam[0] && t < T.beam[1]; beam.visible = on;
      if (on) { phone.updateMatrixWorld(true); const a = phone.localToWorld(V(-P.PHONE.w * .26, P.PHONE.h * .36, -.004)), b = AT.tent.clone().add(V(0, .045, -.004)), d = b.clone().sub(a), L = d.length();
        beam.position.copy(a).addScaledVector(d, .5); beam.quaternion.setFromUnitVectors(V(0, -1, 0), d.normalize()); beam.scale.set(1, L, 1); beam.material.opacity = .28 * Math.sin(Math.PI * seg(t, ...T.beam)) * (1 + .3 * Math.sin(t * 40)); }
    }
    // the order card: off the phone at the counter, along an arc to the kitchen tablet
    {
      const on = t >= T.fly[0] && t < T.fly[1] + .2; card.visible = on;
      { const u = seg(t, ...T.fly), e = eio(u); phone.updateMatrixWorld(true); const a = phone.localToWorld(V(0, 0, .006)), b = AT.tablet.clone().add(V(0, .045, .01));
        const p = a.clone().lerp(b, e); p.y += .16 * arc(u); card.position.copy(p); card.rotation.set(-.3 * arc(u), .4 * Math.sin(u * Math.PI) + (YAW.rinaC - .75) * (1 - e), .25 * Math.sin(u * 6.28)); card.scale.setScalar((.8 + .5 * arc(u)) * (1 - ss(seg(t, T.fly[1] - .05, T.fly[1] + .15)))); }
    }
    // the glass at the kitchen (pops on with the order), sugar, spoon; the glass hops to table 7; the sip
    {
      const sg = popS(t, T.fly[1] + .3); glass.visible = sg > .002;
      if (glass.visible) {
        let p = AT.glassK.clone(), rx = 0, rz = 0;
        if (t < T.fly[1] + .7) p.y += .03 * arc(seg(t, T.fly[1] + .3, T.fly[1] + .68));
        if (t >= T.glassHop[0]) { const u = seg(t, ...T.glassHop); p = AT.glassK.clone().lerp(AT.cupT, eio(u)); p.y += .2 * arc(u); rz = .3 * Math.sin(u * Math.PI); }
        if (t >= T.take) {
          const mouth = rina.mouthPos(), S = mouth.clone().add(V(.02, -.058, .012));
          const a = eio(seg(t, T.take, T.sip[1])), b = eio(seg(t, T.sip[2], T.sip[3]));
          p = t < T.sip[2] ? AT.cupT.clone().lerp(S, a) : S.clone().lerp(AT.cupT, b); rz = t < T.sip[2] ? .35 * a : .35 * (1 - b);
        }
        glass.position.copy(p); glass.rotation.set(rx, -.3, rz); glass.scale.setScalar(sg * (t > T.glassHop[1] && t < T.glassHop[1] + .25 ? squash(t, [T.glassHop[1]], [], null, .5) : 1));
      }
    }
    place(sugar, t, T.fly[1] + .45, 1e9, AT.sugar, { ry: -.1 });
    {
      const S0 = AT.sugar.clone().add(V(0, .044, 0)), G0 = AT.glassK.clone().add(V(0, .05, 0));
      const vis = t >= T.spoon && t < T.spoonOut + .26; spoon.visible = vis;
      if (vis) {
        let p = S0.clone().add(V(0, .02, 0)), rz = 0, fill = 0;
        if (t >= T.dip[0]) { const u = seg(t, ...T.dip); p = S0.clone().add(V(0, .02 - .018 * Math.sin(Math.PI * u), 0)); fill = u > .5 ? 1 : 0; }
        if (t >= T.lift[0]) { p = S0.clone().add(V(0, .02 + .006 * eo(seg(t, ...T.lift)), 0)); fill = 1; }
        if (t >= T.shake[0]) { const u = seg(t, ...T.shake); p.x += .003 * Math.sin(u * 40) * (1 - u); fill = 1 - .5 * ss(u); }
        if (t >= T.toGlass[0]) { const u = eio(seg(t, ...T.toGlass)); p = S0.clone().add(V(0, .026, 0)).lerp(G0.clone().add(V(0, .014, 0)), u); p.y += .02 * arc(seg(t, ...T.toGlass)); fill = .5; }
        if (t >= T.tip[0]) { rz = 1.5 * eio(seg(t, ...T.tip)); fill = .5 * (1 - seg(t, T.tip[0] + .05, T.tip[1])); }
        spoon.position.copy(p); spoon.rotation.set(0, Math.PI / 2, rz); spoon.scale.setScalar(popS(t, T.spoon, T.spoonOut, .25)); spoon.userData.fill(fill);
      }
      // grains: half falls back into the canister (shake), the rest into the glass (tip)
      const fall = (t0, t1, from, to) => { for (let i = 0; i < NG; i++) { const a = t0 + (t1 - t0) * .6 * i / NG, u = seg(t, a, a + (t1 - t0) * .45), on = t > a && u < 1; const pp = from.clone().add(V((hash(i * 3) - .5) * .006, 0, (hash(i * 7) - .5) * .006)).lerp(to, u * u); m4.compose(on ? pp : HID, q.identity(), ONE.clone().multiplyScalar(on ? 1 : 1e-4)); grains.setMatrixAt(i, m4); } grains.instanceMatrix.needsUpdate = true; };
      if (t > T.shake[0] && t < T.shake[1] + .2) { spoon.updateMatrixWorld(true); fall(T.shake[0], T.shake[1], spoon.localToWorld(V(0, .008, 0)), S0.clone().add(V(0, -.004, 0))); grains.visible = true; }
      else if (t > T.tip[0] && t < T.tip[1] + .25) { fall(T.tip[0] + .05, T.tip[1] + .1, G0.clone().add(V(-.004, .012, 0)), G0.clone().add(V(0, -.01, 0))); grains.visible = true; }
      else grains.visible = false;
    }

    // ── marks: ticks (paid, sugar done, no queue, right order), sparkles ──
    mark(tickPay, t, T.paid + .05, T.showTable, at(rina, V(-.05, .2, .065)), 0);
    mark(tickS, t, T.ready, T.print[0] - .3, AT.glassK.clone().add(V(.022, .075, 0)), 0);
    mark(tickQ, t, T.queueTick, T.title[0], AT.queueSpot.clone().add(V(0, .1, 0)), 0);
    mark(tickO, t, T.orderTick, T.dash[0] + .4, rina.headPos(1.6, 1.3), 0);
    sparks.forEach((sp, k) => { const t0 = T.glad + .05 + k * .12, s = popS(t, t0, T.dash[0] + .4); sp.visible = s > .002; if (sp.visible) { const a = k * 1.6 + .5; sp.position.copy(rina.headPos(Math.cos(a) * 1.7, .5 + Math.sin(a) * 1.0)); sp.scale.setScalar(s * (1 + .15 * Math.sin(t * 6 + k))); BB.push([sp, t * .8 + k]); } });
    sparksO.forEach((sp, k) => { const t0 = T.ownerGlad + .05 + k * .12, s = popS(t, t0, T.title[0]); sp.visible = s > .002; if (sp.visible) { const a = k * 2.1 + .3; sp.position.copy(owner.headPos(Math.cos(a) * 1.7, .6 + Math.sin(a) * .9)); sp.scale.setScalar(s); BB.push([sp, t + k]); } });

    // ── the title tent drops onto the table space in front of the counter; the CTA tent pops in front of table 7 ──
    {
      const u = seg(t, ...T.title), d = t - T.title[1]; title.visible = t >= T.title[0];
      title.position.copy(AT.title); title.position.y += (1 - ei(u)) * .35 + (d > 0 && d < .35 ? .006 * Math.sin(Math.PI * d / .35) * (1 - d / .35) : 0);
      const sq = d > 0 && d < .2 ? 1 - .2 * Math.sin(Math.PI * d / .2) : 1; title.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); title.rotation.y = -.75;
    }
    place(cta, t, T.cta, 1e9, AT.cta, { ry: .05 });
    rings.forEach(r => ringAt(r, t)); greenRings.forEach(r => ringAt(r, t));
    ctx.fx.flash = 0;
  };
  const update = t => { window.__t = null; const log = window.__reach; window.__reach = null; step(t); window.__reach = log; window.__t = t; step(t); };
  update.after = cam => { const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ');
    for (const [g, roll] of BB) { g.rotation.set(e.x, e.y, 0, 'YXZ'); g.rotateZ(roll); } };
  return update;
}
