// "Apa jadinya jika bulan tidak ada": one take at one table. A host brings a Moon ball to a bowl-sized sea and the water swings
// (two clips mark high and low); the Moon is put away and the sea settles; a round lamp as the Sun moves the water line only
// 46 % as far (the clips close up); a cup lands beside the Moon, the title card stands on the table. Cues follow src/vo.js.
import * as THREE from 'three';
import { makePerson } from './people.js';
import * as K from './cards.js';
import * as P from './props.js';
import { clamp, lerp, seg, ss, eo, ei, eio, back, V, arc, squash, hops } from './anim.js';
import { track } from '/core/lib.js';
import { VO, DUR as VDUR } from './vo.js';

export const DUR = VDUR;
export const END = { credit: 1e9 };       // no sign-off in a user's film
export { VO };
export const MAT = [2.4, 3.0];
const C = K.COL, S = P.SEA;

export const T = {
  lift: [.35, 1.15], near: [4.0, 5.0], high: 5.55, clipHi: 5.7, low: [5.8, 6.65], clipLo: 6.7, again: [7.2, 8.2],
  take: [8.65, 9.65], hopR: [12.45, 12.95], lampOn: 13.35, dial: [14.9, 15.9],
  move: [18.9, 19.5], move2: [20.35, 20.95], hopL: [21.95, 22.45],
  cup: 22.8, down: [23.75, 24.35], title: [25.35, 25.7], glad: 25.75, wave: [27.5, 29.4],
};
const A0 = V(-.135, 0, 0), B0 = V(.087, 0, -.108);   // the host's two places: left of the bowl, behind it (next to the lamp)
const HERO = { shirt: C.accent, trousers: '#6b4430', hair: '#3a2419', skin: '#f2c29b' };

// the tide: phi = where the bulge faces (deg), amp = its strength (1 = the Moon, .46 = the Sun alone)
const phiT = track([[0, [205]], [T.near[0], [205]], [T.high, [250]], [T.low[0], [250]], [T.low[1], [160]], [T.again[0], [160]], [T.again[1], [236]], [T.take[0], [236]], [11, [205]],
  [13.6, [205]], [14.9, [250]], [17.6, [250]], [18.9, [160]], [19.6, [160]], [20.35, [250]], [21.5, [250]], [23, [170]], [24.6, [240]], [26.2, [170]], [27.8, [240]], [30, [190]]]);
const ampT = track([[0, [0]], [T.near[0], [0]], [T.near[1] + .3, [1]], [T.take[0] + .2, [1]], [10.9, [0]], [13.5, [0]], [14.8, [.46]], [30, [.46]]]);
const ripT = track([[0, [.0007]], [T.near[1], [.0016]], [T.take[0], [.0018]], [T.take[1] + .3, [.0022]], [11.8, [.00012]], [13.6, [.00012]], [15, [.0005]], [30, [.0005]]]);

export function build(ctx) {
  const { world, ev } = ctx, scene = world.scene;
  ctx.fx = { flash: 0 };
  const add = o => (scene.add(o), o);

  // soft window light patches and a few things around the table's edge
  { const [c, x] = K.canvas(512, 512, 1); x.filter = 'blur(26px)'; x.fillStyle = 'rgba(255,236,205,1)'; for (const [a, b] of [[60, 60], [270, 60], [60, 270], [270, 270]]) x.fillRect(a, b, 180, 180); x.filter = 'none';
    const lm = new THREE.MeshBasicMaterial({ map: world.tex(c), transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [px, pz, s, r] of [[-.5, .35, 1.1, .5], [.6, -.5, .9, .5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .8), lm); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(px, .0003, pz); m.renderOrder = 1; scene.add(m); } }
  { const pen = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .15, 20), P.mat('#2a3042', .35)); pen.rotation.set(0, .9, Math.PI / 2, 'YXZ'); pen.position.set(-.42, .0065, .3); pen.castShadow = true; scene.add(pen);
    for (let i = 0; i < 4; i++) { const n = new THREE.Mesh(new THREE.BoxGeometry(.11, .0016, .11), P.mat(i === 3 ? '#f4d27a' : '#f2c14e', .85)); n.position.set(.36, .0008 + i * .0016, .2); n.rotation.y = .25 + i * .03; n.castShadow = n.receiveShadow = true; scene.add(n); } }

  add(P.makeBowl());
  const water = add(P.makeWater()), gauge = add(P.makeGauge(world)), moon = add(P.makeMoon()), shelf = add(P.makeShelf(world));
  const lamp = add(P.makeLamp()), dial = add(P.makeDial(world)), cup = add(P.makeCup()), steam = add(P.makeSteam()), tag = add(P.makeTag(world)), title = add(P.makeTitle(world));
  const AT = { dial: V(.168, 0, .06), tag: V(-.055, 0, .145), title: V(-.085, 0, .235), cup: V(-.2, P.SHELF.TOP, .058), moon: V(-.248, P.SHELF.TOP + .023, .055) };
  const ringM = () => { const m = add(new THREE.Mesh(new THREE.RingGeometry(.94, 1, 64), new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide }))); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
  const rings = [[T.take[1], AT.moon.clone().setY(P.SHELF.TOP + .001)], [T.down[1], AT.cup.clone().setY(P.SHELF.TOP + .001)], [T.title[1], AT.title.clone().setY(.001)]].map(([t0, p]) => ({ m: ringM(), t0, p }));

  const hero = makePerson(HERO, {}, .018, 'hero'); scene.add(hero.root);
  const moves = [{ t0: T.hopR[0], t1: T.hopR[1], from: A0, to: B0, h: .075 }, { t0: T.hopL[0], t1: T.hopL[1], from: B0, to: A0, h: .075 }];

  // the Moon ball: on its shelf → lifted to be shown → carried around the bowl's left side → back on the shelf
  const around = phi => { const a = phi * Math.PI / 180; return V(S.C.x + Math.cos(a) * .102, .128, S.C.z + Math.sin(a) * .102); };
  const SHOW = V(-.056, .15, .06);
  const moonAt = t => {
    if (t < T.lift[0]) return AT.moon.clone();
    if (t < T.lift[1]) { const u = seg(t, ...T.lift), p = AT.moon.clone().lerp(SHOW, eio(u)); p.y += .015 * arc(u); return p; }
    if (t < T.near[0]) return SHOW.clone().add(V(0, .003 * Math.sin((t - T.lift[1]) * 4), 0));
    if (t < T.take[0]) return SHOW.clone().lerp(around(phiT(t)[0]), eio(seg(t, T.near[0], T.near[1])));
    const u = seg(t, ...T.take), p = around(phiT(T.take[0])[0]).lerp(AT.moon, eio(u)); p.y += .07 * arc(u); return p;
  };

  // text in the world meant to be read: [id, text, t0, t1, corners()]
  const rect = (mesh, w, h) => () => { mesh.updateMatrixWorld(true); return [[-w / 2, -h / 2], [w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2]].map(([x, y]) => V(x, y, 0).applyMatrix4(mesh.matrixWorld)); };
  const U = gauge.userData;
  ctx.read = [
    ['peragaan', 'PERAGAAN', .1, 3.0, rect(tag.userData.face, .056, .014)],
    ['tinggi', 'TINGGI', T.clipHi + .1, 8.0, rect(U.hi.userData.label, .03, .01)],
    ['rendah', 'RENDAH', T.clipLo + .1, 9.0, rect(U.lo.userData.label, .03, .01)],
    ['bulan', 'BULAN', 22.8, 25.2, rect(shelf.userData.tag, .05, .019)],
    ['dial', 'MATAHARI 46%', T.dial[1], 18.2, rect(dial.userData.face, .07, .058)],
    ['tinggi2', 'TINGGI', 19.0, 21.8, rect(U.hi.userData.label, .03, .01)],
    ['rendah2', 'RENDAH', 19.0, 21.8, rect(U.lo.userData.label, .03, .01)],
    ['title', 'Apa jadinya jika bulan tidak ada', T.title[1] + .3, VDUR + 1, () => rect(title.userData.face, title.userData.w * .9, title.userData.h * .75)()],
  ];

  // sound events
  const E = (t, type, o = {}) => ev.push({ t, type, ...o });
  E(T.lift[0], 'pop', { k: 0 }); E(T.lift[1], 'glint'); E(T.near[0] + .1, 'water', { d: 1.5, v: 1 }); E(T.clipHi, 'snap', { k: 2 }); E(T.low[0], 'water', { d: 1.1, v: .85 }); E(T.clipLo, 'snap', { k: 0 }); E(T.again[0], 'water', { d: 1.1, v: .9 });
  E(T.take[0], 'swish'); E(T.take[1], 'knock'); E(T.take[1] + .15, 'drip', { v: 1 }); E(10.6, 'drip', { v: .7 }); E(11.3, 'drip', { v: .45 });
  moves.forEach(m => { E(m.t0, 'hop'); E(m.t1, 'land', { v: .5 }); });
  E(T.lampOn, 'switch'); E(T.lampOn + .1, 'glint'); E(14.0, 'water', { d: 1.0, v: .4 });
  for (let i = 0; i < 8; i++) E(T.dial[0] + i * .125, 'tick', { k: i }); E(T.dial[1], 'ding');
  E(17.8, 'water', { d: 1.1, v: .45 }); E(T.move[1], 'snap', { k: 0 }); E(19.7, 'water', { d: .8, v: .4 }); E(T.move2[1], 'snap', { k: 2 });
  E(T.cup, 'pop', { k: 4 }); E(T.down[1], 'clink'); E(T.title[0] - .1, 'drop'); E(T.title[1], 'titleLand'); E(T.glad, 'glad'); E(T.wave[0], 'swish'); E(28.2, 'glint');

  // subjects for the camera
  Object.assign(ctx.subj, {
    start: () => V(-.098, .135, .02), face: () => hero.headPos(0, -.15), sea: () => V(-.005, .105, .03), gauge: () => V(.052, .073, .09),
    shelf: () => V(-.165, .14, .03), lamp: () => V(.11, .14, -.04), dial: () => AT.dial.clone().add(V(0, .042, 0)),
    cups: () => V(-.17, .15, .04), finale: () => V(-.085, .12, .07),
  });

  const armTo = (s, target, w, rest = {}) => {
    hero.arm(s, { x: rest.x, z: rest.z ?? s * .22 }); if (w <= 0 || !target) return;
    const k = hero.arm(s, { target: hero.handPos(s).lerp(target, clamp(w)) });
    if (window.__reach) window.__reach.push([+window.__t.toFixed(2), s, +k.toFixed(2), +(target.distanceTo(hero.shoulder(s)) / hero.ARM).toFixed(2)]);
  };
  const BB = [];

  const update = t => {
    window.__t = t; BB.length = 0;
    // water
    const phi = phiT(t)[0] * Math.PI / 180, amp = ampT(t)[0], rip = ripT(t)[0];
    water.update((r, a) => {
      const u = r / S.R, calm = u > .96 ? .25 : 1;   // the line at the glass stays readable
      return S.H0 + S.A * amp * Math.cos(2 * (a - phi)) * u * u + rip * calm * (Math.sin(r * 190 - t * 9) * .7 + Math.sin(Math.cos(a - 1) * r * 150 + t * 6.5) * .5);
    });
    // clips: each appears when it is set, at the Moon's high and low, then to the Sun's (46 %)
    const at = (snap, mv) => lerp(lerp(.0072, S.A, back(seg(t, snap - .22, snap), 2)), .46 * S.A, eio(seg(t, ...mv)));
    U.hi.position.y = S.H0 + at(T.clipHi, T.move2); U.lo.position.y = S.H0 - at(T.clipLo, T.move);
    U.hi.visible = t >= T.clipHi - .22; U.lo.visible = t >= T.clipLo - .22;
    U.hi.position.x = .003 * arc(seg(t, ...T.move2)); U.lo.position.x = .003 * arc(seg(t, ...T.move));
    U.ghostHi.visible = t >= T.move2[0] + .1; U.ghostLo.visible = t >= T.move[0] + .1;

    // the host
    const hp = hops(t, moves, A0), pos = hp.pos.clone();
    pos.y += .018 * arc(seg(t, T.glad, T.glad + .4)) + (hp.air === null ? .0012 * (1 + Math.sin(t * 3.1)) : 0);
    const atB = t >= T.hopR[1] && t < T.hopL[0];
    const yaw = atB ? .18 : t < T.take[0] ? .22 : t < T.cup ? .05 : lerp(-.2, .05, ss(seg(t, T.title[0] - .4, T.title[1])));
    hero.set({ pos, yaw, lean: .06 * ss(seg(t, 4.2, 4.7)) * (1 - ss(seg(t, 8.3, 8.7))), sq: squash(t, hp.lands, hp.takeoffs, hp.air, .55) });
    let hy = 0, hr = 0, hpi = 0;
    const win = (a, b, d = .3) => ss(seg(t, a, a + d)) * (1 - ss(seg(t, b - d, b)));
    hr += .17 * win(1.2, 2.7);                                    // "what if?"
    hy += .35 * win(2.8, 8.6); hpi += .22 * win(2.8, 8.6);        // looks down at the bowl
    hy += -.35 * win(8.8, 9.9); hpi += .12 * win(8.8, 9.9);       // puts the Moon down
    hy += .32 * win(11.3, 12.4); hpi += .2 * win(11.3, 12.4);     // sees the sea settle
    hy += .4 * win(13.0, 15.0); hy += .3 * win(15.3, 18.3); hpi += .12 * win(15.3, 18.3);
    hy += -.3 * win(18.4, 21.8); hpi += .28 * win(18.4, 21.8);
    hy += -.38 * win(23.4, 24.9); hpi += .15 * win(23.4, 24.9);
    hpi += -.22 * win(27.4, 29.8); hr += -.08 * win(27.4, 29.8);  // looks up to greet the Moon
    hero.head(hy, hr, hpi);
    let F = { eyes: 'dot', mouth: 'smile' };
    if (t >= 1.1 && t < 2.9) F = { eyes: 'wide', mouth: 'o', brow: .3, browY: .02 };
    if (t >= 5.2 && t < 8.6) F = { eyes: 'wide', mouth: 'grin', browY: .022 };
    if (t >= 9.9 && t < 11.3) F = { eyes: 'dot', mouth: 'o', brow: .2, browY: .015 };
    if (t >= 11.3 && t < 12.4) F = { eyes: 'half', mouth: 'smile', browY: -.008 };
    if (t >= T.dial[1] && t < 18.3) F = { eyes: 'wide', mouth: 'o', brow: .25, browY: .02 };
    if (t >= 20.9 && t < 21.9) F = { eyes: 'dot', mouth: 'flat', brow: .15 };
    if (t >= T.cup && t < T.glad) F = { eyes: 'dot', mouth: 'grin', brow: .1 };
    if (t >= T.glad) F = { eyes: 'happy', mouth: 'grin', cheeks: ss(seg(t, T.glad, T.glad + .3)), brow: .12 };
    if (t >= 27.45) F = { eyes: 'happy', mouth: 'grin', cheeks: 1, brow: .2, browY: .015 };
    hero.face(F); hero.blink(F.eyes === 'dot' && (t + .7) % 2.4 < .12);

    // the Moon
    const mp = moonAt(t); moon.position.copy(mp); moon.rotation.y = .5 + phiT(t)[0] * .01;
    // the lamp: switched on, swung by the host's hand as the Sun goes round
    const on = eo(seg(t, T.lampOn, T.lampOn + .35)); lamp.userData.light(on);
    lamp.userData.arm.rotation.y = -.7 * on * ((phiT(t)[0] - 205) / 45);
    // the dial
    { const s = t < 13.2 ? 0 : back(seg(t, 13.2, 13.6), 2.2) * (1 - ss(seg(t, 21.6, 21.9))); dial.visible = s > .002; dial.position.copy(AT.dial); dial.scale.setScalar(Math.max(.002, s)); dial.rotation.set(0, -.12, 0);
      dial.userData.draw(46 * eio(seg(t, ...T.dial))); }
    // the cup: pops into the hand, then goes down beside the Moon
    { const s = t < T.cup ? 0 : back(seg(t, T.cup, T.cup + .35), 2.4); cup.visible = s > .002;
      const u = seg(t, ...T.down), p = V(-.19, .122, .082).lerp(AT.cup, eio(u)); p.y += .018 * arc(u);
      cup.position.copy(p); cup.rotation.set(0, Math.PI, 0); cup.scale.setScalar(Math.max(.002, s));
      steam.position.copy(p).add(V(0, .03, 0)); steam.update(t, cup.visible ? ss(seg(t, T.cup, T.cup + .6)) : 0); BB.push(steam); }
    // arms: s = -1 screen left, s = +1 screen right
    if (t < T.take[1] + .25) {
      // the screen-left hand takes the ball from the shelf and returns it; the other carries it around the bowl
      const near = t < T.lift[1] - .32 || t > T.take[1] - .46, s = near ? -1 : 1;
      armTo(s, mp.clone().add(V(-.012 * s, -.02, -.004)), 1 - ss(seg(t, T.take[1], T.take[1] + .25))); armTo(-s, null, 0);
    } else {
      let l = null, wl = 0, r = null, wr = 0, restR = {}, restL = {};
      if (atB) { lamp.userData.arm.updateMatrixWorld(true); r = lamp.userData.arm.localToWorld(V(-.023, -.035, P.LAMP.ARM)); wr = ss(seg(t, 13.0, T.lampOn)) * (1 - ss(seg(t, 14.7, 15.1))) + ss(seg(t, 17.5, 17.9)) * (1 - ss(seg(t, 21.5, 21.9))); }
      if (t >= T.cup - .2 && t < T.down[1] + .35) { l = cup.position.clone().add(V(.006, .012, -.016)); wl = ss(seg(t, T.cup - .2, T.cup + .1)) * (1 - ss(seg(t, T.down[1], T.down[1] + .35))); }
      if (t >= T.glad && t < 27.2) { const u = win(T.glad, 27.2, .25); restR = { x: -.4 * u, z: .22 + .9 * u }; restL = { x: -.4 * u, z: -.22 - .9 * u }; }
      if (t >= T.wave[0]) { const u = ss(seg(t, T.wave[0], T.wave[0] + .3)) * (1 - ss(seg(t, T.wave[1], T.wave[1] + .35))); restR = { z: .22 + 2.25 * u + .28 * u * Math.sin((t - T.wave[0]) * 11) }; }
      armTo(-1, l, wl, restL); armTo(1, r, wr, restR);
    }
    // signs
    tag.visible = t < T.title[0] - .3; tag.position.copy(AT.tag);
    { const u = seg(t, ...T.title), d = t - T.title[1]; title.visible = t >= T.title[0];
      title.position.copy(AT.title); title.position.y += (1 - ei(u)) * .3;
      const sq = d > 0 && d < .2 ? 1 - .18 * Math.sin(Math.PI * d / .2) : 1; title.scale.set(1 / Math.sqrt(sq), sq, 1); }
    rings.forEach(({ m, t0, p }) => { const d = t - t0, vis = d > 0 && d < .8; m.visible = vis; if (vis) { m.position.copy(p); m.scale.setScalar(.02 + d * .06); m.material.opacity = .6 * (1 - d / .8); } });
  };
  update.after = cam => { const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); for (const g of BB) g.rotation.set(0, e.y, 0); };
  return update;
}
