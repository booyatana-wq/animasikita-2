// The ending (the cta beat), played inside the film's last world: no flat card over an empty field. A doodle (the viewer, or any of the
// film's people) brings out the card, follow and subscribe appear on it one after the other, the doodle taps subscribe, and the world,
// its particles and the closing beat's object stay alive behind and beside it while the camera arcs round and pushes in (grammar.js ctaPush).
// The card and its buttons come only with the CTA sentence, the last of the film ("Komen di bawah, dan jangan lupa follow."). While the
// narrator still asks the viewer ("Menurut kamu, …?") the doodle only thinks it over: the world is alive, the camera pushes in, no card.
//   const C = ctaCue(VO, DUR);                       grammar.js: { ask, cta, end }, read from the voice
//   const end = makeEndScene(world, { vo: VO, kind: 'karton', who: pp.kamu, callback: pot, channel }); env.add('penutup', end);
//   in update(t):  end.userData.set(t, C.ask, DUR)   the scene from the question on (call it last: it poses the doodle). vo holds the
//                                                    card back until the CTA sentence, whatever start is given here
//   in SHOTS:      pushIn('ASK', C.ask - .3, C.cta - .12, target), ctaPush('CTA', C.cta - .12, DUR, target)   target = end.userData.A.target, in the world
//   in build:      ctx.read.push(...end.userData.reads(C.ask, DUR))  the words on the card, for readcheck (readable for >= 2.1 s in a 2.8 s CTA)
//   sound:         end.userData.cues(C.ask, DUR) → { from, card, follow, subscribe, tap }, the times of the pops and the click
// kind: 'karton' a cardboard sign held by the doodle · 'papan' a chalkboard on an easel, the buttons drawn in chalk · 'hp' a big phone,
// the buttons on its screen. Origin: the doodle's feet (the stage of env.js); the camera on +z. Everything that is read stays above the
// subtitle band (captions.js SUBTITLE_BAND) when the camera is ctaPush's.
import * as THREE from 'three';
import * as K from './cards.js';
import { PAL, mat, box } from './scenes.js';
import { makeDoodle } from './people-doodle.js';
import { ctaCue } from './grammar.js';
import { seg, back, eo, ss, clamp, hash } from '/core/lib.js';
export { ctaCue };

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const fitFont = (x, s, max, size, wt = 800) => { let z = size; do { x.font = `${wt} ${z}px ${K.SANS}`; z -= 4; } while (x.measureText(s).width > max && z > 20); };
export const END_KINDS = ['karton', 'papan', 'hp'];

// a face drawn on a canvas (520 px per metre), standing on +z. lit: it glows a little, so it also reads at night; glass: unlit, a screen
function face(w, h, draw, { lit = .22, glass = false, clear = false } = {}) {
  const s = 560, [c, x] = K.canvas(w * s, h * s, 1); draw(x, w * s, h * s); const t = tex(c);
  const m = glass ? new THREE.MeshBasicMaterial({ map: t, transparent: clear }) : new THREE.MeshStandardMaterial({ map: t, roughness: .95, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: lit, transparent: clear });
  if (glass) m.toneMapped = false;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.receiveShadow = !glass; p.map = t;
  p.corners = () => { p.updateWorldMatrix(true, false); return [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => p.localToWorld(V3(a * w / 2, b * h / 2, 0))); };
  return p;
}
const icon = (x, kind, cx, cy, r, col) => {
  x.fillStyle = col;
  if (kind === 'follow') { x.fillRect(cx - r, cy - r * .25, r * 2, r * .5); x.fillRect(cx - r * .25, cy - r, r * .5, r * 2); }
  else { x.beginPath(); x.moveTo(cx - r * .7, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx - r * .7, cy + r); x.closePath(); x.fill(); }
};
const pillFace = (kind, label, bg, fg = '#ffffff', rim = '#ffffff') => (x, w, h) => {
  x.fillStyle = bg; K.rr(x, 2, 2, w - 4, h - 4, h / 2); x.fill(); x.strokeStyle = rim; x.lineWidth = h * .05; K.rr(x, h * .09, h * .09, w - h * .18, h - h * .18, h * .41); x.stroke();
  icon(x, kind, h * .62, h / 2, h * .2, fg); fitFont(x, label, w - h * 1.45, h * .44); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(label, h * 1.0, h / 2 + h * .03);
};
const chalkFace = (kind, label, col) => (x, w, h) => {      // a pill drawn in chalk: a rough double outline, hatching, the word
  x.strokeStyle = col; x.lineCap = 'round';
  x.save(); K.rr(x, h * .1, h * .1, w - h * .2, h - h * .2, h * .4); x.clip(); x.globalAlpha = .35; x.lineWidth = h * .05; for (let i = -h; i < w; i += h * .16) { x.beginPath(); x.moveTo(i, h); x.lineTo(i + h * 1.1, 0); x.stroke(); } x.restore();
  for (let k = 0; k < 2; k++) { x.lineWidth = h * .045; K.rr(x, h * .1 + k * 3, h * .1 - k * 2, w - h * .2, h - h * .2, h * .4); x.stroke(); }
  icon(x, kind, h * .64, h / 2, h * .18, '#ffffff'); fitFont(x, label, w - h * 1.45, h * .44); x.fillStyle = '#ffffff'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(label, h * 1.0, h / 2 + h * .03);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < w * h / 60; i++) { x.globalAlpha = .5 * hash(i * 3.1); x.fillRect(hash(i * 1.7) * w, hash(i * 2.3) * h, 2, 2); } x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
};
function avatar(x, name, cx, cy, r, col, ink) { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.strokeStyle = ink; x.lineWidth = r * .1; x.stroke(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${r * 1.2}px ${K.SANS}`; x.fillText([...name][0]?.toUpperCase() || '?', cx, cy + r * .06); }
const nameFace = (name, col, ink) => (x, w, h) => { const r = h * .4; avatar(x, name, r + h * .1, h / 2, r, col, ink); fitFont(x, name, w - h * 1.2, h * .56); x.fillStyle = ink; x.textAlign = 'left'; x.fillText(name, h * 1.1, h / 2 + h * .03); };

export function makeEndScene(world, { vo = null, kind = 'karton', who = {}, channel = '', follow = 'FOLLOW', subscribe = 'SUBSCRIBE', col = PAL.red, callback = null, front = null } = {}) {
  if (!END_KINDS.includes(kind)) throw new Error(`unknown ending "${kind}": ${END_KINDS.join(', ')}`);
  const g = new THREE.Group(), name = String(channel || '').trim(), card = new THREE.Group(); g.add(card);
  const M = who.root ? who : makeDoodle({ shirt: '#d39a2c', print: 'batik', printInk: '#6a3a12', hair: '#2a2019', hairStyle: 'cap', ...who }, {}, who.H || 1.6, 'penutup');
  if (!M.root.parent) g.add(M.root);
  const inG = M.root.parent === g, toW = v => { g.updateWorldMatrix(true, false); return g.localToWorld(v.clone()); }, H = M.height;
  let nm = null, fb, sb, feet, yaw = 0;                       // the name, the two buttons (each in a pivot), the doodle's place
  const pivot = (o, x, y, z) => { const p = new THREE.Group(); p.add(o); card.add(at(p, x, y, z)); return p; };
  let fp, sp, tip;

  if (kind === 'karton') {
    feet = V3(0, 0, 0); const w = 1.4, h = name ? 1.0 : .8, d = .035; at(card, 0, .7 * H / 1.6 + (name ? 0 : .06), .3 * H / 1.6 + .03);
    const cb = (x, W, Hh) => { x.fillStyle = '#c99d66'; x.fillRect(0, 0, W, Hh); x.fillStyle = 'rgba(110,70,30,.12)'; for (let i = 0; i < W; i += 14) x.fillRect(i, 0, 5, Hh); K.grain(x, W, Hh, 5, 7000, 'rgba(80,45,15,.12)', 'rgba(255,235,200,.14)'); x.strokeStyle = 'rgba(90,55,22,.6)'; x.lineWidth = 8; x.strokeRect(5, 5, W - 10, Hh - 10); };
    card.add(at(box(w, h, d, mat('#b5864f', .95), .012), 0, 0, 0), at(face(w - .01, h - .01, cb), 0, 0, d / 2 + .002));
    for (const [x, y, r] of [[-w / 2, h / 2, .7], [w / 2, h / 2, -.7]]) { const tp = box(.2, .07, .004, mat('#f2e7c4', .8), .001); tp.rotation.z = r; card.add(at(tp, x * .96, y * .94, d / 2 + .006)); tp.rotation.z = r; }
    if (name) { nm = face(w - .3, .3, nameFace(name, col, '#33200f'), { clear: true }); card.add(at(nm, 0, .31, d / 2 + .008)); }
    const bw = w - .22, bh = .28, by = name ? -.02 : .17;
    fb = face(bw, bh, pillFace('follow', follow, '#2a1d14'), { clear: true }); sb = face(bw, bh, pillFace('subscribe', subscribe, col), { clear: true });
    fp = pivot(fb, -.02, by, d / 2 + .014); sp = pivot(sb, .02, by - .315, d / 2 + .02); fb.rotation.z = .025; sb.rotation.z = -.02;
  } else if (kind === 'papan') {
    feet = V3(-.55, 0, .3); yaw = .5; const w = 1.2, h = 1.16, cy = .98, fr = mat('#8a5a32', .8); at(card, .27, cy, 0);
    for (const [x, rz, z, rx] of [[-.5, .08, -.06, 0], [.5, -.08, -.06, 0], [0, 0, -.3, .22]]) { const l = box(.06, 1.95, .05, fr, .012); l.rotation.set(rx, 0, rz); l.position.set(x, -.06, z); card.add(l); }
    const chalk = (x, W, Hh) => { x.fillStyle = '#254238'; x.fillRect(0, 0, W, Hh); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${.02 + .025 * hash(i)})`; x.beginPath(); x.ellipse(hash(i * 2.1) * W, hash(i * 3.3) * Hh, 60 + hash(i * 5) * 120, 12 + hash(i) * 20, -.4, 0, 7); x.fill(); } K.grain(x, W, Hh, 7, 9000, 'rgba(0,0,0,.08)', 'rgba(255,255,255,.06)'); };
    card.add(at(box(w + .12, h + .12, .06, fr, .02), 0, 0, -.02), at(face(w, h, chalk, { lit: .3 }), 0, 0, .014), at(box(w * .8, .03, .1, fr, .008), 0, -h / 2 - .06, .05));
    if (name) { nm = face(w - .14, .36, (x, W, Hh) => nameFace(name, col, '#f5efdf')(x, W, Hh), { clear: true, lit: .5 }); card.add(at(nm, 0, .33, .02)); }
    const bw = w - .2, bh = .34; fb = face(bw, bh, chalkFace('follow', follow, '#ffd76a'), { clear: true, lit: .6 }); sb = face(bw, bh, chalkFace('subscribe', subscribe, '#ff8f80'), { clear: true, lit: .6 });
    fp = pivot(fb, 0, name ? -.04 : .22, .022); sp = pivot(sb, 0, name ? -.4 : -.22, .026);
    tip = V3(-.47, 0, .06);
  } else {
    feet = V3(-.52, 0, .3); yaw = .5; const w = .98, h = 1.72; at(card, .32, h / 2 + .07, 0); card.rotation.x = -.06;
    card.add(at(box(w + .1, h + .1, .09, mat('#1b1d26', .35), .1), 0, 0, -.03));
    const ui = (x, W, Hh) => { K.rr(x, 0, 0, W, Hh, 46); x.clip(); const gr = x.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, '#fff3dc'); gr.addColorStop(1, '#ffd9c9'); x.fillStyle = gr; x.fillRect(0, 0, W, Hh); x.fillStyle = 'rgba(42,29,20,.12)'; K.rr(x, W * .36, 16, W * .28, 20, 10); x.fill(); x.fillStyle = 'rgba(255,255,255,.65)'; for (let k = 0; k < 3; k++) { K.rr(x, W * .07 + k * W * .293, Hh * .84, W * .27, Hh * .24, 16); x.fill(); }
      avatar(x, name || '♥', W / 2, Hh * .23, W * .2, col, '#2a1d14'); if (name) { fitFont(x, name, W * .86, W * .14); x.fillStyle = '#2a1d14'; x.textAlign = 'center'; x.fillText(name, W / 2, Hh * .43); } };
    const sc = face(w, h, ui, { glass: true, clear: true }); card.add(at(sc, 0, 0, .02));
    if (name) { nm = { corners: () => { sc.updateWorldMatrix(true, false); return [[-.43, .18], [.43, .18], [-.43, .04], [.43, .04]].map(([a, b]) => sc.localToWorld(V3(a * w, b * h, 0))); } }; }
    const bw = w - .14, bh = .27; fb = face(bw, bh, pillFace('follow', follow, '#2a1d14'), { glass: true, clear: true }); sb = face(bw, bh, pillFace('subscribe', subscribe, col), { glass: true, clear: true });
    fp = pivot(fb, 0, -.12, .03); sp = pivot(sb, 0, -.43, .034); tip = V3(-.22, 0, .06);
    const l = new THREE.PointLight('#ffe6c4', 2.2, 3, 1.6); l.position.set(-.1, .2, .5); card.add(l);
  }
  if (callback && !callback.parent) g.add(at(callback, kind === 'karton' ? .86 : -.5, 0, kind === 'karton' ? -.5 : 1.0));   // karton: beside the doodle, behind the sign; the others: in the foreground

  if (front && !front.parent) g.add(at(front, kind === 'karton' ? -.85 : .85, 0, 1.15));

  // paper confetti when subscribe is pressed, from behind the card
  const N = 26, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.045, .07), new THREE.MeshStandardMaterial({ roughness: .8, side: THREE.DoubleSide, emissive: '#ffffff', emissiveIntensity: .08 }), N), m4 = new THREE.Matrix4(), eu = new THREE.Euler(), qt = new THREE.Quaternion();
  ['#ff6b57', '#ffd166', '#58b48a', '#4f9bd9', '#f6efe0'].forEach((c, k) => { for (let i = k; i < N; i += 5) conf.setColorAt(i, new THREE.Color(c)); }); conf.frustumCulled = false; g.add(conf);
  const puff = s => { conf.visible = s > 0 && s < 2.6; if (!conf.visible) return; for (let i = 0; i < N; i++) { const a = (hash(i * 1.9) - .5) * 2.4, v = 2.3 + hash(i * 3.1) * 1.5, x = Math.sin(a) * v * .42 * (1 - Math.exp(-s * 1.6)) / 1.6 * 2, y = v * s * .75 - 1.35 * s * s; m4.compose(V3(x, Math.max(.02, 1.15 + y), -.12 + hash(i) * .2), qt.setFromEuler(eu.set(s * 6 + i, s * 4 + i * 2, i)), V3(1, 1, 1).multiplyScalar(clamp(3.2 - s * 1.25))); conf.setMatrixAt(i, m4); } conf.instanceMatrix.needsUpdate = true; };

  const base = card.position.clone(), rx = card.rotation.x, look = { [-1]: { x: -.1, z: -.35 }, 1: { x: -.1, z: .35 } };
  const write = (p, f, u) => { p.visible = u > 1e-3; f.scale.x = Math.max(1e-3, u); f.map.repeat.x = u; f.position.x = -(1 - u) * f.geometry.parameters.width / 2; };   // drawn from left to right
  const slap = (p, u, press = 1) => { p.visible = u > 1e-3; p.scale.setScalar(Math.max(1e-3, kind === 'karton' ? (2 - u) * press : u * press)); p.traverse(o => { if (o.material) o.material.opacity = kind === 'karton' ? clamp(u * 3) : 1; }); };
  const local = (p, x = 0, y = 0) => { card.updateMatrix(); return toW(V3(p.position.x + x, p.position.y + y, p.position.z + .04).applyMatrix4(card.matrix)); };
  // the scene runs t0..t1; the CTA sentence starts at tc (from the voice, else t0). From tc on: the card comes up, then FOLLOW, then
  // SUBSCRIBE, then the tap; a short CTA (2.6 s) plays it faster than a long one (5 s)
  const cue = (t0, t1) => {
    const tc = vo ? Math.max(t0, ctaCue(vo, t1).cta - .12) : t0, k = clamp((t1 - tc - 2.6) / 2.4), m = (a, b) => a + (b - a) * k;
    return { from: t0, tc, up: m(.38, .7), tF: m(.15, .95), tS: m(.3, 1.75), tP: m(1.85, 3.5), pop: m(.28, .42) };
  };
  const cues = (t0, t1) => { const c = cue(t0, t1); return { from: t0, card: c.tc, follow: c.tc + c.tF, subscribe: c.tc + c.tS, tap: c.tc + c.tP }; };
  // before the CTA sentence: the doodle wonders (a hand to the chin, a look at the object and back to us, an idea at the end)
  const wonder = (a, d, t) => {
    card.visible = conf.visible = false;
    const idea = ss(seg(a, d - .95, d - .6)), hold = ss(seg(a, .15, .6)) * (1 - idea), gaze = ss(seg(a, .3, .9)) * (1 - ss(seg(a, d * .5, d * .5 + .4))), hop = Math.max(0, Math.sin(Math.PI * seg(a, d - .85, d - .45))) * .09;
    const pos = V3(feet.x, hop, feet.z);
    M.set({ pos: inG ? pos : toW(pos), yaw: yaw * .35 + g.rotation.y, sq: 1 + Math.sin(t * 2.4) * .006 });
    M.expr(idea > .4 ? 'senang' : a > .4 && a < d * .5 ? 'kaget' : 'netral', (t % 3.1) < .11); M.walk(0, 0);
    M.head((kind === 'karton' ? .5 : -.1) * gaze + Math.sin(t * 1.1) * .07, .13 * hold * Math.sin(a * 1.3), .16 * gaze - .12 * idea);
    M.arm(-1, { x: -.1 - .3 * idea, z: -.35 - .2 * idea }); M.arm(1, { x: -.1, z: .35 });
    const h0 = M.handPos(1).clone(), chin = M.mouthPos().add(V3(.06, -.13, .05).applyAxisAngle(V3(0, 1, 0), g.rotation.y)), sky = M.headPos(1.5, 1.3);
    M.arm(1, { target: h0.lerp(chin, hold).lerp(sky, idea) });
  };
  g.userData.set = (t, t0, t1) => {
    const { tc, up: tU, tF, tS, tP, pop } = cue(t0, t1), s = t - tc, on = t >= t0;
    g.visible = on; M.root.visible = on; if (!on) return;
    world.ending.cues = cues(t0, t1);
    if (s < 0) return wonder(t - t0, tc - t0, t);
    const up = back(seg(s, .04, tU), 1.7), press = 1 - .16 * Math.sin(Math.PI * seg(s, tP, tP + .28)), sway = Math.sin(t * 1.5) * .022;
    card.visible = up > 1e-3; card.scale.setScalar(Math.max(1e-3, kind === 'karton' ? .75 + .25 * up : up));
    card.position.copy(base); card.rotation.set(rx, 0, kind === 'karton' ? sway : 0); if (kind === 'karton') card.position.y += (up - 1) * .35 + Math.sin(t * 2.4) * .008;
    const uF = seg(s, tF, tF + pop), uS = seg(s, tS, tS + pop);
    if (kind === 'papan') { write(fp, fb, ss(uF)); write(sp, sb, ss(uS)); sp.scale.setScalar(press); } else { slap(fp, kind === 'hp' ? back(uF, 2.4) : eo(uF)); slap(sp, kind === 'hp' ? back(uS, 2.4) : eo(uS), press); }
    puff(s - tP - .1);
    const hop = Math.max(0, Math.sin(Math.PI * seg(s, tP + .15, tP + .55))) * .1, pos = V3(feet.x, hop, feet.z);
    M.set({ pos: inG ? pos : toW(pos), yaw: yaw + g.rotation.y, sq: 1 + Math.sin(t * 2.4) * .006 });
    M.expr('senang', (t % 3.1) < .11); M.walk(0, 0);
    M.head((kind === 'karton' ? 0 : s > tP ? -.45 : .25) + Math.sin(t * .9) * .05, Math.sin(t * 1.7) * .05, 0);
    if (kind === 'karton') {
      const w2 = .67, y = name ? .3 : .26; M.arm(-1, { target: local({ position: V3(-w2, y, 0) }) });
      const tap = seg(s, tP - .35, tP) * (1 - seg(s, tP + .3, tP + .6)), a = local({ position: V3(w2, y, 0) }), b = local(sp, .5, .02); M.arm(1, { target: a.lerp(b, ss(tap)) });
    } else {
      const k = s < tF - .05 ? 0 : 1, mv = ss(seg(s, tF + pop, tS + pop)), from = local(fp, tip.x + (kind === 'papan' ? .12 * ss(uF) : 0)), to = local(sp, tip.x + (kind === 'papan' ? .12 * ss(uS) : 0)), p = from.lerp(to, mv);
      M.arm(1, k && s < tP + .7 ? { target: p } : { x: -.1, z: .35 }); M.arm(-1, s > tP + .1 ? { x: -.4, z: -2.5 + .25 * Math.sin(t * 9) } : look[-1]);
    }
  };
  g.userData.read = [...(nm ? [['endcard-name', name, nm.corners]] : []), ['endcard-follow', follow, fb.corners], ['endcard-subscribe', subscribe, sb.corners]];
  g.userData.reads = (t0, t1) => { const { tc, up, tF, tS, pop } = cue(t0, t1); return g.userData.read.map(([id, s, c]) => [id, s, tc + ({ 'endcard-follow': tF + pop * .8, 'endcard-subscribe': tS + pop * .8 }[id] ?? up + .05), t1, c]); };
  g.userData.cues = cues;
  g.userData.A = { target: V3(0, 1.18 * H / 1.6, .1), centre: base.clone(), callback: kind === 'karton' ? V3(.86, 0, -.5) : V3(-.5, 0, 1) };
  g.userData.who = M;
  world.ending = { kind, in_world: true, buttons: [follow, subscribe], callback: !!callback, cues: null };   // cues: the times set() really uses, for the visual lint
  return g;
}
