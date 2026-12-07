// "Kenapa Petani Miskin Padahal Panen Melimpah?" (Doodle Cerita, 60 s): one sack's journey through five sets, cut into wide, medium and close shots.
// S1 warung · S2 sawah (cause 1: harvest glut, the price board flips) · S3 jalan kampung (cause 2: the middlemen chain) · S4 rumah (cause 3: costs take the notes)
// S5 gudang koperasi (the fix: dry, store, pack) · S6 warung (the profit comes back). Every time is keyed to the voice (beats.js).
import * as THREE from 'three';
import { V, squash, beatBounce, yawTo, clamp, lerp, seg, ss, eio, eo, back, hash } from './anim.js';
import { makeDoodle } from './people-doodle.js';
import * as S from './scenes.js';
import { ground } from './world.js';
import { DUR, VO, W, L0, L1, SC, CUT, O, P, sceneAt } from './beats.js';
export { DUR, VO };
export const END = { credit: 1e9 };   // no sign-off in a user's film

const arc = p => 4 * p * (1 - p);
const fwd = yaw => V(Math.sin(yaw), 0, Math.cos(yaw));
const side = yaw => V(Math.cos(yaw), 0, -Math.sin(yaw));
const lerpA = (a, b, u) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * u; };
const pop = (t, t0, d = .35) => t < t0 ? 0 : back(seg(t, t0, t0 + d), 2.4);

// a walking route in set-local metres: [[t, x, z], ...] → { x, z, dist, mv (0..1 walking), dir (yaw while moving) }
function route(keys) {
  const d = [0]; for (let i = 1; i < keys.length; i++) d.push(d[i - 1] + Math.hypot(keys[i][1] - keys[i - 1][1], keys[i][2] - keys[i - 1][2]));
  return t => {
    const n = keys.length;
    if (t <= keys[0][0]) return { x: keys[0][1], z: keys[0][2], dist: 0, mv: 0, dir: null };
    if (t >= keys[n - 1][0]) return { x: keys[n - 1][1], z: keys[n - 1][2], dist: d[n - 1], mv: 0, dir: null };
    let i = 0; while (t > keys[i + 1][0]) i++;
    const a = keys[i], b = keys[i + 1], u = seg(t, a[0], b[0]), e = lerp(u, ss(u), .4), len = d[i + 1] - d[i];
    if (len < .01) return { x: a[1], z: a[2], dist: d[i], mv: 0, dir: null };
    return { x: lerp(a[1], b[1], e), z: lerp(a[2], b[2], e), dist: d[i] + len * e, mv: Math.min(1, u / .12, (1 - u) / .12), dir: Math.atan2(b[1] - a[1], b[2] - a[2]) };
  };
}

export function build(ctx) {
  const { world } = ctx, { scene } = world, ev = ctx.ev;
  ctx.fx = { flash: 0 };
  S.setTex(world.tex);
  const E = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  const g0 = ground(world, 1400); g0.position.set(225, 0, -40); scene.add(g0);

  // ── sets ──
  const sets = { war: S.makeWarung(), saw: S.makeSawah(), jal: S.makeJalan(), rum: S.makeRumah() };
  for (const k in sets) { sets[k].position.copy(O[k]); scene.add(sets[k]); }
  const A = k => sets[k].userData.A;
  const add = (o, set, x, y, z, ry = 0) => { o.position.copy(P(set, x, y, z)); o.rotation.y = ry; scene.add(o); return o; };

  // ── people ──
  const PAL = {
    darto: [{ shirt: '#d39a2c', print: 'batik', printInk: '#6a3a12', hairStyle: 'peci', hat: '#6b4226' }, 1.6],
    ujang: [{ shirt: '#2f9c95', print: 'polos', hair: '#e0b02a', hairStyle: 'cap' }, 1.25],
    sri: [{ shirt: '#c4362b', print: 'polos', hair: '#3f8f4a', hairStyle: 'scarf' }, 1.5],
    tengkulak: [{ shirt: '#7a2a2a', print: 'garis', printInk: '#561818', hair: '#2a2019', hairStyle: 'topi' }, 1.66],
    pengepul: [{ shirt: '#5a6e8c', print: 'polos', hair: '#1f1a16', hairStyle: 'cap' }, 1.6],
    penggiling: [{ shirt: '#e2d7c0', print: 'garis', printInk: '#8a7a5a', hairStyle: 'peci', hat: '#2a2019' }, 1.58],
    pedagang: [{ shirt: '#d0662e', print: 'polos', hair: '#6a4a8a', hairStyle: 'scarf' }, 1.5],
    f1: [{ shirt: '#3c6ea8', print: 'garis', printInk: '#2a4a78', hairStyle: 'caping', hat: '#d9b66a' }, 1.58],
    f2: [{ shirt: '#8a6a3e', print: 'polos', hairStyle: 'caping', hat: '#e0c27a' }, 1.62],
    f3: [{ shirt: '#6f8a3a', print: 'batik', printInk: '#33441a', hair: '#1f1a16', hairStyle: 'cap' }, 1.55],
  };
  const pp = {};
  let seed = 1;
  for (const k in PAL) { const M = makeDoodle(PAL[k][0], {}, PAL[k][1], k); M.seed = seed++; scene.add(M.root); pp[k] = M; }
  const blink = (t, M) => ((t + hash(M.seed * 7.7) * 4) % 3.4) < .11;
  // pose a person: st = { set, x, z, y, yaw, expr, walk (0..1), dist, sq, lean, tiltZ, head: [yaw, roll, pitch], arms: { -1: Vector3 | {x, z}, 1: … } }
  function put(M, st, t) {
    if (!st) { M.set({ vis: false }); return; }
    const ph = (st.dist || 0) / .78, w = st.walk || 0;
    const bob = w ? Math.abs(Math.sin(ph * Math.PI * 2)) * .022 * w : 0;
    M.set({ pos: P(st.set, st.x, (st.y || 0) + bob, st.z), yaw: st.yaw || 0, sq: st.sq ?? 1, lean: st.lean || 0, tiltZ: st.tiltZ || 0 });
    M.walk(ph, w);
    M.head(...(st.head || [0, 0, 0]));
    M.expr(st.expr || 'netral', blink(t, M));
    for (const s of [-1, 1]) {
      const a = st.arms?.[s];
      if (a && a.isVector3) M.arm(s, { target: a });
      else M.arm(s, a || { x: w ? Math.sin(ph * Math.PI * 2) * .55 * w * s : 0 });
    }
  }
  // walking state from a route, with a rest yaw when standing
  const walker = (r, rest) => t => { const q = r(t); return { x: q.x, z: q.z, dist: q.dist, walk: q.mv, yaw: q.dir == null ? rest : lerpA(rest, q.dir, Math.min(1, q.mv * 3)) }; };
  // hold an object in front of the chest with both hands
  function carry(M, obj, yaw, { up = -.2, out = .2, spread = .15, h = .54 } = {}) {
    const c = M.chest().add(fwd(yaw).multiplyScalar(out)).add(V(0, up, 0));
    obj.position.copy(c).add(V(0, -h * .5, 0)); obj.rotation.set(0, yaw, 0); obj.visible = true;
    M.arm(-1, { target: c.clone().addScaledVector(side(yaw), -spread) }); M.arm(1, { target: c.clone().addScaledVector(side(yaw), spread) });
    return c;
  }
  const handNotes = (M, s, obj, yaw, tilt = .4) => { const h = M.handPos(s); obj.position.copy(h).add(V(0, .015, 0)); obj.rotation.set(tilt, yaw, 0); obj.visible = true; };

  // ── props ──
  const SK = .7, SKH = .77 * SK;                  // a rice sack: .54 m tall
  const sack0 = S.makeSack('', { s: SK }); scene.add(sack0);        // the one sack we follow
  const tag = S.makeTag('Rp'); tag.position.set(.0, .42, .2); sack0.add(tag); tag.visible = false;
  const tagCorners = () => { tag.updateWorldMatrix(true, false); return [V(-.21, .11, 0), V(.21, .11, 0), V(-.21, -.11, 0), V(.21, -.11, 0)].map(p => tag.localToWorld(p)); };
  const notesHand = S.makeNotes(8); notesHand.scale.setScalar(1.5); scene.add(notesHand);
  const notesThick = S.makeNotes(34); notesThick.scale.setScalar(1.3); scene.add(notesThick);

  // S1 warung: the title on a spanduk behind the warung; a growing pyramid of sacks out front
  const spanduk = S.makeSpanduk(['KENAPA PETANI MISKIN', 'PADAHAL PANEN MELIMPAH?'], 5.0, 1.35, 5.55); add(spanduk, 'war', -.2, 0, -2.85);
  const PYR = [[-.42, 0, 0], [0, 0, .04], [.42, 0, 0], [-.21, .43, .02], [.21, .43, .02], [0, .86, .02], [-.84, 0, .1], [.84, 0, -.05]];
  const pyr = PYR.map(([x, y, z], i) => { const s = add(S.makeSack('', { s: SK }), 'war', -1.0 + x, y, 1.3 + z, (hash(i * 3.1) - .5) * .6); return { s, x, y, z }; });
  const pyrT = PYR.map((_, i) => W('v1', 1) + i * ((W('v1', 4) + .3 - W('v1', 1)) / PYR.length));
  pyrT.forEach(t => E(t + .3, 'thump', { v: .7 }));
  // S2 sawah: the pile along the dyke path, the price board, the scale
  const PILE = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 7 - r * 2; i++) PILE.push([-6.2 + i * .44 + r * .22, r * .43, 3.0 - r * .02]);
  for (let i = 0; i < 4; i++) PILE.push([-1.9 - i * .46, 0, 2.45]);
  const pile = PILE.map(([x, y, z], i) => ({ s: add(S.makeSack('', { s: SK }), 'saw', x, y, z, (hash(i * 5.3) - .5) * .7), x, y, z }));
  const pileT = PILE.map((_, i) => SC[1] + .5 + i * ((CUT.E - .2 - SC[1] - .5) / PILE.length));
  pileT.forEach((t, i) => i % 2 || E(t + .32, 'thump', { v: .5 }));
  const board = add(S.makePriceBoard(['Rp 6.500', 'per kg · contoh'], ['Rp 5.000', 'per kg · contoh']), 'saw', -1.3, 0, 4.9, .08);
  const FLIP1 = W('v4', 2) - .1; E(FLIP1, 'flip');
  const scale = add(S.makeScale(), 'saw', .2, 0, 4.35, -.25);
  // S3 jalan: the tengkulak's truck with sacks on the bed
  const truck = add(S.makeTruck('TENGKULAK'), 'jal', 1.25, 0, -1.4, 0);
  const bedS = [[-.45, -.6], [.4, -.55], [0, .4], [-.5, .5]].map(([x, z], i) => { const s = S.makeSack('', { s: SK }); s.position.set(x, .04, z); s.rotation.y = hash(i) * 2; const b = new THREE.Group(); b.position.copy(truck.userData.bed); b.add(s); truck.add(b); return s; });
  // S4 rumah: the note stack on the bale-bale and the four costs
  const stack = S.makeNotes(40); stack.scale.setScalar(1.6); add(stack, 'rum', -.45, .56, -.35, .1);
  const pupuk = add(S.makeSack('PUPUK', { s: .8, ink: '#2f6a3a', col: '#e9e4d6' }), 'rum', .08, .55, -.5, 0);
  const benih = add(S.makeSack('BENIH', { s: .66, ink: '#8a4a10', col: '#efdc9a' }), 'rum', .58, .55, -.5, 0);
  const slip = new THREE.Group(); const sl = S.makeSlip(['SEWA', 'TRAKTOR']); sl.rotation.x = Math.PI / 2 - .35; sl.position.y = .12; slip.add(sl); slip.scale.setScalar(1.6); add(slip, 'rum', 1.0, .55, -.3, 0);
  const slipCorners = () => { sl.updateWorldMatrix(true, false); return [V(-.14, .003, -.105), V(.14, .003, -.105), V(-.14, .003, .105), V(.14, .003, .105)].map(p => sl.localToWorld(p)); };
  const jerry = add(S.makeJerrycan(), 'rum', 1.36, .55, -.42, -.1); jerry.userData.k = 1.5;
  const COSTS = [[pupuk, W('v7', 6) - .05], [benih, W('v7', 7) - .05], [slip, W('v7', 8) - .05], [jerry, W('v7', 11) - .05]];
  COSTS.forEach(([, t]) => E(t, 'pop'));
  const flyB = [0, 1, 2, 3].map(() => { const n = S.makeNotes(6); n.scale.setScalar(1.6); scene.add(n); return n; });
  const FLY = [0, 1, 2, 3].map(i => W('v8', 0) + .1 + i * ((W('v8', 7) - W('v8', 0)) / 4));
  const LEFT = [40, 31, 22, 12, 4];
  FLY.forEach(t => E(t, 'notes'));
  // S5 koperasi: the board flips back up, a stack of sacks in the doorway, a rake, a table of packed rice
  const board2 = add(S.makePriceBoard(['Rp 5.000', 'per kg · contoh'], ['Rp 6.500', 'per kg · contoh'], { colB: '#2f7a3a' }), 'jal', 7.7, 0, -18.7, -Math.PI / 2 + .25);
  const FLIP2 = W('v10', 2) - .15; E(FLIP2, 'flip');
  const STORE = [[0, 0, 0], [.44, 0, .05], [-.44, 0, -.04], [.22, .43, 0], [-.22, .43, .02], [.0, .86, 0], [.88, 0, 0], [.66, .43, 0]];
  const store = STORE.map(([x, y, z], i) => ({ s: add(S.makeSack('', { s: SK }), 'jal', 10.75 + y * .02, y, -16.9 + x, -Math.PI / 2 + (hash(i) - .5) * .5), x, y, z }));
  const rake = new THREE.Group(); { const m = S.mat('#9a7448', .8); const st = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, 1.6, 8), m); st.position.y = .8; st.castShadow = true; rake.add(st); const hd = new THREE.Mesh(new THREE.BoxGeometry(.6, .06, .05), m); hd.castShadow = true; rake.add(hd); } scene.add(rake);
  const table = new THREE.Group(); { const m = S.mat('#9a6a3e', .8); const tb = S.box(1.6, .06, .8, m, .01); tb.position.set(0, .78, 0); table.add(tb); for (const [x, z] of [[-.72, -.32], [.72, -.32], [-.72, .32], [.72, .32]]) { const l = S.box(.06, .78, .06, m, .01); l.position.set(x, .39, z); table.add(l); } }
  add(table, 'jal', 6.6, 0, -17.6, -Math.PI / 2);
  const packs = [0, 1, 2, 3, 4].map(i => add(S.makeRiceBag(), 'jal', 6.55, .81, -18.15 + i * .28, -Math.PI / 2));
  const PACKT = packs.map((_, i) => W('v10', 8) + i * .22);
  PACKT.forEach(t => E(t, 'pop'));
  const tableNotes = S.makeNotes(34); tableNotes.scale.setScalar(1.6); add(tableNotes, 'jal', 6.3, .81, -17.75, -Math.PI / 2 + .2);
  const finPacks = [0, 1].map(() => { const b = S.makeRiceBag(); scene.add(b); return b; });
  const fSacks = [0, 1, 2].map(() => { const s = S.makeSack('', { s: SK }); scene.add(s); return s; });   // the farmers' sacks (S2, S5)

  // ── time: walking routes (set-local) ──
  const T1 = SC[1], T2 = SC[2], T3 = SC[3], T4 = SC[4], T5 = SC[5];
  // S1: Darto lifts the one sack at "satu karung" and turns
  const LIFT = W('v2', 8) - .25;
  // S2: three farmers carry sacks to the pile; Darto carries the sack to the scale
  const fR = [
    route([[T1, -4.5, -1.2], [T1 + 3.2, -4.6, 2.2], [T1 + 3.6, -4.6, 2.2], [T1 + 7, -3.6, -1.4]]),
    route([[T1, -2.6, -2.4], [T1 + 3.8, -3.0, 2.0], [T1 + 4.2, -3.0, 2.0], [T1 + 7.6, -2.0, -2.0]]),
    route([[T1, -6.6, -2.0], [T1 + 3.5, -6.0, 2.3], [T1 + 3.9, -6.0, 2.3], [T1 + 7.4, -7.0, -1.6]]),
  ];
  const dR2 = route([[T1, 2.6, .2], [CUT.E - .5, 1.6, 3.6], [CUT.F + .1, .9, 4.35]]);
  const ON_SCALE = CUT.F + .45; E(ON_SCALE, 'clunk');
  const PAY = W('v4', 8) - .2; E(PAY, 'notes', { v: .5 });
  // S3: Darto hands the sack to the tengkulak; it hops down the chain to the market stall
  const dR3 = route([[T2, -.55, 3.3], [CUT.H - .7, -.9, 1.75]]);
  const GIVE = CUT.H - .55; E(GIVE, 'thump', { v: .5 }); E(T2 + .2, 'truck');
  const CH = [['tengkulak', .9], ['pengepul', -3.9], ['penggiling', -8.7], ['pedagang', -13.6]];
  const H0 = CUT.H + .25, H1 = W('v6', 7), HK = (H1 - H0) / 4;
  const hopAt = i => [H0 + i * HK + HK * .35, H0 + (i + 1) * HK];
  [0, 1, 2, 3].forEach(i => E(hopAt(i)[1], 'thump', { v: .55 }));
  const GROW = W('v6', 8); E(GROW, 'pop');
  const COUNTER = V(-1.4, .92, -15.15);
  // the sack's z along the chain (for the tracking camera, smoothed there)
  const sackZ = t => {
    const zs = [.9, -3.9, -8.7, -13.6, -15.15];
    if (t < hopAt(0)[0]) return zs[0];
    for (let i = 0; i < 4; i++) { const [a, b] = hopAt(i); if (t < a) return zs[i]; if (t < b) return lerp(zs[i], zs[i + 1], eio(seg(t, a, b))); }
    return zs[4];
  };
  // S5: farmers carry sacks across the drying floor into the barn
  const kR = [
    route([[T4, -.6, -12.5], [T4 + 2.6, 9.4, -15.4], [T4 + 2.9, 9.4, -15.4], [T4 + 5.4, 3.0, -12.0]]),
    route([[T4 + .4, -.3, -19.5], [T4 + 3.2, 9.4, -16.6], [T4 + 3.5, 9.4, -16.6], [T4 + 6.0, 4.0, -20.0]]),
    route([[T4 + 1.0, -1.0, -16.0], [T4 + 4.0, 9.3, -16.0], [T4 + 4.3, 9.3, -16.0], [T4 + 6.5, 2.0, -15.8]]),
  ];
  const STORET = STORE.map((_, i) => T4 + 2.8 + i * .55);
  STORET.forEach((t, i) => i % 2 || E(t, 'thump', { v: .4 }));
  E(T4 + .4, 'door');
  // S6: Darto brings two packs to the counter, gets a thick stack
  const dR6 = route([[T5, 2.35, 1.35], [T5 + .8, 1.75, .75]]);   // S6 opens with Darto already at the counter's edge (the walk-in no longer crosses the lens)
  const HANDOVER = W('v11', 1) - .1, GOT = W('v11', 3) - .1; E(HANDOVER, 'thump', { v: .35 }); E(GOT, 'notes', { v: .7 }); E(GOT + .3, 'cheer');
  // birds over the field, ambience per scene, a soft whoosh at scene cuts
  E(T1, 'amb', { kind: 'field', t1: T2 }); E(0, 'amb', { kind: 'village', t1: T1 }); E(T2, 'amb', { kind: 'village', t1: T4 + 10.5 }); E(T5, 'amb', { kind: 'village', t1: DUR });
  for (const t of [T1, T2, T3, T4, T5]) E(t, 'cut');

  // ── what is meant to be read ──
  const sgn = A('war').sign, bsg = A('jal').barnSign;
  ctx.read = [
    ['judul', 'KENAPA PETANI MISKIN PADAHAL PANEN MELIMPAH?', 0, CUT.B, spanduk.userData.face],
    ['warung', 'WARUNG BU SRI BERAS · MINYAK · GULA', 0, T1, sgn.userData.corners, true],
    ['harga', 'HARGA GABAH', T1, T2, board.userData.head],
    ['harga-a', 'Rp 6.500 per kg · contoh', T1, FLIP1 + .1, board.userData.card],
    ['harga-b', 'Rp 5.000 per kg · contoh', FLIP1 + .35, T2, board.userData.card],
    ['truk', 'TENGKULAK', T2, CUT.H, truck.userData.sign.userData.corners],
    ['tag', 'Rp', CUT.H, T3, tagCorners],
    ['pasar', 'PASAR', T2, T3, A('jal').stallSign.userData.corners, true],
    ['pupuk', 'PUPUK', COSTS[0][1] + .2, T4, pupuk.userData.label],
    ['benih', 'BENIH', COSTS[1][1] + .2, T4, benih.userData.label],
    ['sewa', 'SEWA TRAKTOR', COSTS[2][1] + .2, T4, slipCorners],
    ['solar', 'SOLAR', COSTS[3][1] + .2, T4, jerry.userData.label],
    ['gudang', 'GUDANG KOPERASI TANI MAKMUR BERSAMA', T4, T5, bsg.userData.corners],
    ['harga2', 'HARGA GABAH', T4, T5, board2.userData.head, true],
    ['harga2-a', 'Rp 5.000 per kg · contoh', T4, FLIP2 + .1, board2.userData.card, true],
    ['harga2-b', 'Rp 6.500 per kg · contoh', FLIP2 + .35, T5, board2.userData.card],
    ['judul-akhir', 'KENAPA PETANI MISKIN PADAHAL PANEN MELIMPAH?', CUT.P, DUR, spanduk.userData.face],
  ];

  // ── subjects for the camera ──
  Object.assign(ctx.subj, {
    darto: () => pp.darto.chest(),
    dartoHead: () => pp.darto.headPos(),
    sack0: () => sack0.getWorldPosition(new THREE.Vector3()).add(V(0, .3, 0)),
    chain: t => { let z = 0; for (let k = -3; k <= 3; k++) z += sackZ(t + k * .04); return P('jal', -1.05, 1.2, z / 7); },
  });

  const hideAll = () => {
    for (const k in pp) pp[k].set({ vis: false });
    sack0.visible = false; sack0.scale.set(1, 1, 1); tag.visible = false; for (const f of fSacks) f.visible = false; notesHand.visible = false; notesThick.visible = false; rake.visible = false;
    for (const b of finPacks) b.visible = false;
    for (const f of flyB) f.visible = false;
  };

  function update(t) {
    const sc = sceneAt(t);
    sets.war.visible = sc === 0 || sc === 5; sets.saw.visible = sc === 1; sets.jal.visible = sc === 2 || sc === 4; sets.rum.visible = sc === 3;
    for (const o of [spanduk, ...pyr.map(p => p.s)]) o.visible = sets.war.visible;
    for (const o of [board, scale, ...pile.map(p => p.s)]) o.visible = sc === 1;
    truck.visible = sc === 2 && t < CUT.H; A('jal').stallG.visible = sc === 2;
    for (const o of [stack, pupuk, benih, slip, jerry]) o.visible = sc === 3;
    for (const o of [board2, table, tableNotes, ...packs, ...store.map(p => p.s)]) o.visible = sc === 4;
    hideAll();
    const D = pp.darto;

    if (sc === 0 || sc === 5) {   // ── warung ──
      pyr.forEach((p, i) => { const tt = sc === 5 ? 1e9 : t, u = seg(tt, pyrT[i], pyrT[i] + .3); p.s.visible = tt >= pyrT[i]; p.s.position.copy(P('war', -1.0 + p.x, p.y + (1 - ei2(u)) * 2.2, 1.3 + p.z)); p.s.scale.set(1, squash(tt, [pyrT[i] + .3], [], null, .6), 1); });
      const front = sc === 0 && t < CUT.B, sx = sc === 5 ? .55 : front ? .15 : -.3;   // S1 opening: Bu Sri stands out front; after the cut she is back behind the counter
      if (!front) put(pp.sri, { set: 'war', x: sx, z: -.85, yaw: sc === 5 ? -.3 : .15, expr: sc === 5 ? 'senang' : 'netral', arms: { [-1]: P('war', sx - .25, 1.08, -.3), 1: P('war', sx + .3, 1.08, -.35) }, head: [Math.sin(t * .7) * .15, 0, 0] }, t);
      else put(pp.sri, { set: 'war', x: sx, z: .75, yaw: .35, expr: t > W('v1', 9) ? 'sedih' : 'netral', arms: { [-1]: { x: -.1, z: -.5 }, 1: { x: -.1, z: .5 } }, head: [Math.sin(t * .7) * .15 + .2, 0, 0] }, t);
      if (sc === 0) {
        const lifted = t >= LIFT;
        const turn = eio(seg(t, LIFT + .5, LIFT + 1.3));
        const yaw = lifted ? lerpA(-.55, .7, turn) : -.55;
        const heran = t >= W('v2', 2) && t < CUT.C;
        put(D, { set: 'war', x: 1.25, z: 2.9, yaw, expr: t > W('v1', 9) ? (heran ? 'kaget' : 'sedih') : 'netral', lean: lifted ? 0 : (t > CUT.C ? .28 * eo(seg(t, CUT.C, LIFT)) : 0), head: [heran ? .25 : 0, heran ? .18 * Math.sin(t * 3) : 0, t < CUT.C ? .18 : 0] }, t);
        if (!lifted && t < CUT.C) {   // counting three thin notes
          D.arm(1, { target: D.chest().add(fwd(yaw).multiplyScalar(.22)).add(V(.05, -.05, 0)) });
          D.arm(-1, { target: D.chest().add(fwd(yaw).multiplyScalar(.24)).add(V(-.05, -.02 + Math.max(0, Math.sin(t * 9)) * .04, 0)) });
          notesHand.userData.set(3); handNotes(D, 1, notesHand, yaw, .9);
        }
        const sp = P('war', 1.55, 0, 3.4);
        if (!lifted) {
          sack0.visible = true; sack0.position.copy(sp); sack0.rotation.set(0, .3, 0);
          if (t > CUT.C) { const k = eo(seg(t, CUT.C + .3, LIFT)); D.arm(-1, { target: sp.clone().add(V(-.14, .45 + .1 * (1 - k), 0)) }); D.arm(1, { target: sp.clone().add(V(.14, .45 + .1 * (1 - k), 0)) }); }
        } else carry(D, sack0, yaw, { h: SKH });
        if (t >= LIFT && t < LIFT + .3) D.set({ pos: P('war', 1.25, 0, 2.9), yaw, sq: squash(t, [LIFT + .15], [], null, .5) });
        const shrug = seg(t, W('v2', 2), W('v2', 2) + .3) * (1 - seg(t, W('v2', 5), W('v2', 5) + .3));
        put(pp.ujang, { set: 'war', x: 2.1, z: 3.15, yaw: -.5, expr: shrug > .2 ? 'kaget' : (t > W('v1', 9) ? 'sedih' : 'netral'), head: [0, shrug * .25, 0], arms: { [-1]: { x: -.6 * shrug, z: -.16 - 1.0 * shrug }, 1: { x: -.6 * shrug, z: .16 + 1.0 * shrug } } }, t);
      } else {
        const r = dR6(t), yaw = r.dir == null ? lerpA(-2.3, .45, eio(seg(t, GOT - .1, GOT + .5))) : r.dir;
        put(D, { set: 'war', x: r.x, z: r.z, dist: r.dist, walk: r.mv, yaw, expr: t >= GOT ? 'senang' : 'netral' }, t);
        if (t < HANDOVER) { carry(D, finPacks[0], yaw, { h: .42, up: -.12 }); finPacks[1].visible = true; finPacks[1].position.copy(finPacks[0].position).add(V(0, .42, 0)); finPacks[1].rotation.copy(finPacks[0].rotation); }
        else {
          const k = eo(seg(t, HANDOVER, HANDOVER + .4));
          finPacks.forEach((b, i) => { b.visible = true; b.position.copy(P('war', 1.05 + i * .34, 1.06, -.25)); b.rotation.set(0, .2, 0); });
          if (t < GOT) { D.arm(-1, { target: P('war', 1.15, 1.2, .05) }); D.arm(1, { target: P('war', 1.45, 1.2, .1) }); }
          else {
            const up = eo(seg(t, GOT, GOT + .4));
            const hand = D.chest().add(V(0, -.02 + .12 * up, 0)).addScaledVector(fwd(yaw), .2).addScaledVector(side(yaw), .26);
            D.arm(1, { target: hand }); notesThick.userData.set(18); notesThick.visible = true; notesThick.position.copy(D.handPos(1)).add(V(0, .02, 0)); notesThick.rotation.set(.2, yaw, 0);
            if (up > .5) D.arm(-1, { x: -.4, z: -1.3 });
            const by = beatBounce(t, GOT + .3, DUR, .03); D.set({ pos: P('war', r.x, by.y, r.z), yaw, sq: by.sq });
          }
        }
        // Sri hands over the stack
        if (t >= HANDOVER && t < GOT) { notesThick.userData.set(18); notesThick.visible = true; const k = eo(seg(t, HANDOVER + .3, GOT)); notesThick.position.copy(P('war', .5, 1.09, -.45).lerp(P('war', 1.35, 1.15, .25), k)); notesThick.rotation.set(0, .3, 0); pp.sri.arm(1, { target: notesThick.position.clone().add(V(0, .04, 0)) }); }
        const j = beatBounce(t, GOT, DUR, .12);
        put(pp.ujang, { set: 'war', x: 2.75, z: 1.1, y: j.y, sq: j.sq, yaw: -.4, expr: t >= GOT ? 'senang' : 'netral', arms: t >= GOT ? { [-1]: { x: -.2, z: -2.4 }, 1: { x: -.2, z: 2.4 } } : null }, t);
        if (t >= CUT.P) {
          put(pp.f1, { set: 'war', x: -2.6, z: 2.3, yaw: .3, expr: 'senang', arms: { 1: { x: -.3, z: 2.2 + Math.sin(t * 8) * .3 } } }, t);
          put(pp.f3, { set: 'war', x: -3.3, z: 1.7, yaw: .5, expr: 'senang' }, t);
        }
      }
    }

    if (sc === 1) {   // ── sawah ──
      pile.forEach((p, i) => { const u = seg(t, pileT[i], pileT[i] + .32); p.s.visible = t >= pileT[i]; p.s.position.copy(P('saw', p.x, p.y + (1 - ei2(u)) * 2.6, p.z)); p.s.scale.set(1, squash(t, [pileT[i] + .32], [], null, .6), 1); });
      ['f1', 'f2', 'f3'].forEach((k, i) => {
        const r = fR[i](t), yaw = r.dir == null ? 0 : r.dir, carrying = t < T1 + 3.4 + i * .3;
        put(pp[k], { set: 'saw', x: r.x, z: r.z, dist: r.dist, walk: r.mv, yaw, expr: 'netral' }, t);
        if (t < [T1 + 3.2, T1 + 3.8, T1 + 3.5][i]) carry(pp[k], fSacks[i], yaw, { h: SKH });
      });
      const r = dR2(t), yaw = r.dir == null ? -Math.PI / 2 : r.dir;
      const sad = t >= W('v4', 9);
      put(D, { set: 'saw', x: r.x, z: r.z, dist: r.dist, walk: r.mv, yaw, expr: sad ? 'sedih' : (t >= FLIP1 ? 'kaget' : 'netral') }, t);
      const sp = P('saw', .2, .1, 4.35);
      if (t < ON_SCALE - .25) carry(D, sack0, yaw, { h: SKH });
      else { const k = eo(seg(t, ON_SCALE - .25, ON_SCALE)); sack0.visible = true; sack0.position.copy(sp); sack0.rotation.set(0, .2, 0); sack0.scale.set(1, squash(t, [ON_SCALE], [], null, .5), 1); if (t < ON_SCALE + .3) { D.arm(-1, { target: sp.clone().add(V(.0, .5, -.14)) }); D.arm(1, { target: sp.clone().add(V(0, .5, .14)) }); } }
      scale.userData.setNeedle(t < ON_SCALE ? 0 : .62 * back(seg(t, ON_SCALE, ON_SCALE + .5), 2));
      // the tengkulak pays two thin notes
      const pay = eo(seg(t, PAY, PAY + .45));
      put(pp.tengkulak, { set: 'saw', x: -.5, z: 3.95, yaw: Math.PI / 2 - .3, expr: 'senang', head: [Math.sin(t * .9) * .1, 0, 0] }, t);
      if (t > CUT.F) {
        const tgt = P('saw', .1, 1.0, 4.05).lerp(P('saw', .55, 1.0, 4.2), pay);
        pp.tengkulak.arm(-1, { target: tgt }); notesHand.userData.set(2); notesHand.visible = true; notesHand.position.copy(pp.tengkulak.handPos(-1)); notesHand.rotation.set(.3, .4, 0);
        if (t > PAY + .45) { D.arm(1, { target: notesHand.position.clone().add(V(.04, .02, 0)) }); }
      }
      board.userData.setFlip(eo(seg(t, FLIP1, FLIP1 + .45)));
    }

    if (sc === 2) {   // ── jalan: the chain ──
      sack0.scale.set(1, 1, 1);
      const r = dR3(t), dy = r.dir == null ? Math.PI : r.dir;
      const sad = t >= CUT.I;
      put(D, { set: 'jal', x: r.x, z: r.z, dist: r.dist, walk: r.mv, yaw: t >= GIVE ? lerpA(Math.PI, .35, eio(seg(t, GIVE + .4, GIVE + 1.2))) : dy, expr: sad ? 'sedih' : 'netral', head: sad ? [0, -.12, .22] : [0, 0, 0] }, t);
      // the chain stands along the left lane, facing the camera side (+x)
      CH.forEach(([k, z], i) => {
        const hold = (i === 0 && t >= GIVE && t < hopAt(0)[0]) || (i > 0 && t >= hopAt(i - 1)[1] && t < (i < 3 ? hopAt(i)[0] : hopAt(3)[0]));
        put(pp[k], { set: 'jal', x: k === 'pedagang' ? -1.4 : -1.0, z: k === 'pedagang' ? -14.2 : z, yaw: k === 'pedagang' ? 0 : (i === 0 ? Math.PI / 2 + .4 : Math.PI / 2), expr: hold || t > (i ? hopAt(i - 1)[1] : GIVE) ? 'senang' : 'netral', head: [hold ? -.2 : 0, 0, 0] }, t);
      });
      // where the sack is
      let sp = null, spin = 0;
      if (t < GIVE) carry(D, sack0, dy, { h: SKH });
      else if (t < hopAt(0)[0]) { carry(pp.tengkulak, sack0, Math.PI / 2 + .4, { h: SKH }); }
      else {
        for (let i = 0; i < 4; i++) {
          const [a, b] = hopAt(i);
          const from = i === 0 ? P('jal', -1.0, .75, .9) : P('jal', -1.0, .75, CH[i][1]);
          const to = i < 3 ? P('jal', i === 2 ? -1.4 : -1.0, .75, CH[i + 1][1]) : COUNTER.clone().add(O.jal);
          if (i === 2) to.z = P('jal', 0, 0, -13.6).z;
          if (t >= a && t < b) { const u = seg(t, a, b); sp = from.clone().lerp(to, eio(u)); sp.y += .55 * arc(u); spin = u * Math.PI * 2; break; }
          if (t >= b && (i === 3 || t < hopAt(i + 1)[0])) {
            if (i < 3) { const M = pp[CH[i + 1][0]]; carry(M, sack0, i + 1 === 3 ? 0 : Math.PI / 2, { h: SKH }); sp = 'held'; }
            else sp = to.clone().add(V(0, -.0, 0));
            break;
          }
        }
        if (sp && sp !== 'held') { sack0.visible = true; sack0.position.copy(sp).add(V(0, sp.y > COUNTER.y + .01 ? -SKH * .5 : 0, 0)); sack0.rotation.set(0, Math.PI / 2, spin * .5); }
      }
      // the tag grows at every catch
      const catches = [0, 1, 2, 3].filter(i => t >= hopAt(i)[1]).length;
      tag.visible = t >= CUT.H;
      const sz = [1, 1.35, 1.75, 2.2, 2.2][catches] * (t >= GROW ? 1 + .45 * back(seg(t, GROW, GROW + .4), 2.5) : 1);
      tag.scale.setScalar(sz * (1 + .15 * Math.exp(-8 * Math.max(0, t - (catches ? hopAt(catches - 1)[1] : 1e9)))));
      tag.position.set(0, .45 + .1 * sz, .0); tag.rotation.set(0, Math.PI / 2 - sack0.rotation.y, -sack0.rotation.z);
      // Darto's hand: the two thin notes
      if (t >= CUT.I - .2) { D.arm(1, { target: D.chest().add(fwd(.35).multiplyScalar(.25)).add(V(0, -.04, 0)) }); notesHand.userData.set(2); handNotes(D, 1, notesHand, .35, 1.1); }
      truck.userData.rumble = t;
      truck.position.y = Math.sin(t * 40) * .004;
    }

    if (sc === 3) {   // ── rumah: the costs take the notes ──
      COSTS.forEach(([o, t0], i) => { const k = pop(t, t0, .38); o.visible = t >= t0; o.scale.setScalar((i === 2 ? 1.6 : i === 3 ? 1.5 : 1) * Math.max(.001, k)); });
      let left = 40; FLY.forEach((f, i) => { if (t >= f) left = LEFT[i + 1]; });
      const pre = t < FLY[0] ? 40 : left; stack.userData.set(pre);
      FLY.forEach((f, i) => {
        const b = flyB[i], u = seg(t, f, f + .55);
        if (t < f || u >= 1) return;
        const from = stack.position.clone().add(V(0, stack.userData.top(LEFT[i]) * 1.6 + .02, 0)), to = COSTS[i][0].position.clone().add(V(0, .3, .15));
        b.visible = true; b.userData.set(6); b.position.copy(from.lerp(to, eio(u))); b.position.y += .45 * arc(u); b.rotation.set(0, u * 3, Math.sin(u * 6) * .3);
      });
      const sadK = seg(t, FLY[1], FLY[3]);
      put(D, { set: 'rum', x: .35, z: -1.45, yaw: .1, expr: t >= FLY[1] ? 'sedih' : (t >= COSTS[0][1] ? 'kesal' : 'netral'), head: [0, 0, .1 + .2 * sadK], lean: .06 * sadK, arms: { [-1]: { x: -.25, z: -.3 }, 1: { x: -.2, z: .3 } } }, t);
      if (t >= CUT.K) { D.arm(1, { target: stack.position.clone().add(V(.12, .1, -.05)) }); }
      put(pp.ujang, { set: 'rum', x: 1.95, z: -.95, yaw: -.7, expr: t >= FLY[0] ? 'kaget' : 'netral', head: [0, .1, .15] }, t);
    }

    if (sc === 4) {   // ── koperasi ──
      A('jal').openDoors(eo(seg(t, T4 + .3, T4 + 1.4)));
      const ks = ['f1', 'f2', 'f3'];
      ks.forEach((k, i) => {
        const r = kR[i](t), yaw = r.dir == null ? -Math.PI / 2 : r.dir;
        put(pp[k], { set: 'jal', x: r.x, z: r.z, dist: r.dist, walk: r.mv, yaw, expr: 'senang' }, t);
        if (t < [T4 + 2.6, T4 + 3.2, T4 + 4.0][i]) carry(pp[k], fSacks[i], yaw, { h: SKH });
      });
      store.forEach((p, i) => { const u = seg(t, STORET[i] - .3, STORET[i]); p.s.visible = t >= STORET[i] - .3; p.s.position.copy(P('jal', 10.75, p.y + (1 - ei2(u)) * 1.2, -16.9 + p.x)); });
      board2.userData.setFlip(eo(seg(t, FLIP2, FLIP2 + .45)));
      // Darto rakes the gabah on the drying floor, then stands at the table with the packs
      const atTable = t >= CUT.N - .6;
      const dx = atTable ? 7.3 : 6.2, dz = atTable ? -17.55 : -19.3;
      put(D, { set: 'jal', x: dx, z: dz, yaw: -Math.PI / 2 + (atTable ? 0 : .35), expr: t >= FLIP2 ? 'senang' : 'netral', head: atTable ? [.25, 0, .15] : [0, 0, .12] }, t);
      if (!atTable) {
        const sw = Math.sin((t - T4) * 4.2) * .28, hp = P('jal', dx - .55 + sw, 0, dz + .05);
        rake.visible = true; rake.position.copy(hp); rake.rotation.set(0, Math.PI / 2, -.95);
        const top = rake.localToWorld(V(0, 1.1, 0)), mid = rake.localToWorld(V(0, .75, 0));
        D.arm(-1, { target: mid }); D.arm(1, { target: top });
      } else {
        D.arm(1, { target: tableNotes.position.clone().add(V(-.05, .25, 0)) });
      }
      packs.forEach((b, i) => { const k = pop(t, PACKT[i], .35); b.visible = t >= PACKT[i]; b.scale.setScalar(Math.max(.001, k)); });
      tableNotes.userData.set(t < PACKT[0] ? 3 : Math.round(lerp(3, 34, eio(seg(t, PACKT[0], PACKT[4] + .5)))));
    }
  }
  return update;
}
const ei2 = u => u * u;
