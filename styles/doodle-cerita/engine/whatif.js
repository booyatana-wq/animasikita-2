// Bagaimana Jika helpers (genre "bagaimana-jika", app/electron/lib/genre.cjs) in the Doodle Cerita look: painted boards on posts,
// the PAL colours, Manrope; things in the village, never text floating in the air. Units are metres. Nothing here changes scenes.js.
//   contohStamp / contohSign   the CONTOH stamp: every illustrative number on screen carries it (lines.json "contoh": true)
//   makePriceMontage           the escalation: a row of price tags; one after another pops up and flips from the old to the new price
//   makeSplit                  the twist: one set split down the middle, the side that loses and the side that gains
//   makeEndCard                the CTA (the last beat): the channel's name with the follow and subscribe buttons, above the subtitles
// The subtitle side of CONTOH is in captions.js: makeSubs(VO, END, { contoh: [line ids] }).
import * as THREE from 'three';
import * as K from './cards.js';
import { PAL, board, signCanvas, mat, box } from './scenes.js';
import { seg, back, eo, clamp } from '/core/lib.js';

export const CONTOH = 'CONTOH';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const pop = (t, t0, d = .35) => (t <= t0 ? 0 : back(seg(t, t0, t0 + d), 2.2));

// the stamp, drawn on a 2D canvas context: a slightly turned red rubber-stamp frame with CONTOH, centred at (cx, cy), h px tall
export function contohStamp(x, cx, cy, h = 70, { text = CONTOH, col = PAL.red, tilt = -.1, bg = 'rgba(251,243,223,.92)' } = {}) {
  x.save(); x.translate(cx, cy); x.rotate(tilt);
  x.font = `800 ${Math.round(h * .62)}px ${K.SANS}`;
  const w = x.measureText(text).width + h * .7;
  x.fillStyle = bg; K.rr(x, -w / 2, -h / 2, w, h, h * .16); x.fill();
  x.strokeStyle = col; x.lineWidth = Math.max(3, h * .08); K.rr(x, -w / 2, -h / 2, w, h, h * .16); x.stroke();
  x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 0, h * .04);
  x.restore();
  return w;
}
// a sign face (scenes.js signCanvas) with the stamp in its top-right corner; stamp false: the plain sign
export function contohSign(lines, o = {}, stamp = true) {
  const c = signCanvas(lines, o);
  if (stamp) { const w = o.w || 1200, h = o.h || 360, s = Math.round(Math.min(h * .2, 96)), x = c.getContext('2d'); contohStamp(x, w - s * 2.1, s * 1.05, s); }
  return c;
}

// one price tag on a stake: the item's name on a red header, card A with the old price, card B (the new one) hinged above it
function priceTag(it, contoh) {
  const g = new THREE.Group();
  g.add(at(box(.06, 1.5, .06, mat(PAL.post, .8), .015), 0, .75, -.04));
  const hd = board(signCanvas([it.name], { w: 800, h: 220, bg: PAL.red, fg: '#ffffff', border: '#ffffff', sizes: [120] }), .9, .25, .04); at(hd, 0, 1.6, .02); g.add(hd);
  const face = (lines, col) => contohSign(lines, { w: 800, h: 500, bg: '#fbf3df', fg: col, border: PAL.ink, sizes: [180, 70], wts: [800, 700] }, contoh);
  const ca = board(face([it.from, it.fromNote || 'kemarin'], PAL.ink), .9, .56, .04); at(ca, 0, 1.17, .02); g.add(ca);
  const piv = new THREE.Group(); at(piv, 0, 1.45, .07); g.add(piv);
  const cb = board(face([it.to, it.toNote || 'hari ini'], PAL.red), .9, .56, .02); at(cb, 0, -.28, 0); piv.add(cb);
  const flip = u => { piv.visible = u > 0; piv.rotation.x = -Math.PI * (1 - u); };
  flip(0);
  const quad = (x0, x1, y0, y1, z) => () => { g.updateWorldMatrix(true, false); return [V3(x0, y1, z), V3(x1, y1, z), V3(x0, y0, z), V3(x1, y0, z)].map(p => g.localToWorld(p)); };
  return { g, flip, head: quad(-.45, .45, 1.475, 1.725, .05), card: quad(-.45, .45, .89, 1.45, .09) };
}

// the escalation montage: items [{ name, from, to, fromNote?, toNote? }] in a row along x (spacing m), stamped CONTOH unless contoh
// is false (only for a sourced fact). userData.set(t, t0, { step, popD, flipD }): tag i pops up at t0 + i·step and flips to its new
// price right after; before t0 nothing shows. userData.tags[i] = { head, card } world-corner getters (ctx.read); userData.A anchors.
export function makePriceMontage(items, { spacing = 1.02, contoh = true } = {}) {
  const g = new THREE.Group(), n = items.length, x0 = -(n - 1) * spacing / 2;
  const tags = items.map((it, i) => { const p = priceTag(it, contoh); p.g.position.x = x0 + i * spacing; g.add(p.g); return p; });
  g.userData.tags = tags.map(p => ({ head: p.head, card: p.card }));
  // cam: where a portrait camera (vertical fov about 40°) sees the whole row
  g.userData.A = { centre: V3(0, 1.1, 0), first: V3(x0, 1.1, 0), last: V3(-x0, 1.1, 0), cam: V3(0, 1.1, Math.max(3.4, (n * spacing + .3) * 2.5)) };
  g.userData.set = (t, t0, { step = 1, popD = .35, flipD = .45 } = {}) => {
    tags.forEach((p, i) => {
      const a = t0 + i * step, k = pop(t, a, popD);
      p.g.visible = k > 1e-3; p.g.scale.setScalar(Math.max(1e-3, k));
      p.flip(eo(seg(t, a + popD + .1, a + popD + .1 + flipD)));
    });
  };
  g.userData.set(-1, 0);
  return g;
}

// a painted ground half: a tinted plate with a soft hatch, w×d, growing from the divider outwards (scale.x 0..1)
function half(w, d, col, side) {
  const [c, x] = K.canvas(512, 256, 1);
  x.fillStyle = col; x.fillRect(0, 0, 512, 256);
  x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 10; for (let i = -256; i < 512; i += 36) { x.beginPath(); x.moveTo(i, 256); x.lineTo(i + 256, 0); x.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(w, d); geo.translate(side * w / 2, 0, 0); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: .9, transparent: true, opacity: .85 }));
  m.receiveShadow = true; m.position.y = .012; return m;
}
// the twist's split: left (the side that loses) and right (the side that gains), w×d metres on the ground, a white divider in the middle
// and a head sign on a post at the back of each half. left / right: { title, col }. contoh: stamp the head signs too.
// userData.set(u) 0..1 reveals it (the divider rises, the halves spread out, the signs pop); userData.A = { left, right, cam, divider };
// userData.heads = [left, right] world-corner getters (ctx.read). Put the people and props of each side on userData.A.left / right.
export function makeSplit({ left = { title: 'YANG RUGI', col: PAL.red }, right = { title: 'YANG UNTUNG', col: PAL.green }, w = 6, d = 3.2, contoh = false } = {}) {
  const g = new THREE.Group();
  const L = half(w / 2, d, left.col, -1), R = half(w / 2, d, right.col, 1); g.add(L, R);
  const div = new THREE.Group(); g.add(div);
  div.add(at(box(.08, 1.1, d, mat('#fbf6ea', .7), .02), 0, .55, 0));
  div.add(at(box(.1, .06, d + .04, mat(PAL.ink, .7), .01), 0, 1.12, 0));
  const sign = (s, x) => {
    const p = new THREE.Group(); at(p, x, 0, -d / 2 + .25); g.add(p);
    p.add(at(box(.07, 1.8, .07, mat(PAL.post, .8), .015), 0, .9, -.04));
    const b = board(contohSign([s.title], { w: 1000, h: 300, bg: s.col, fg: '#ffffff', border: '#ffffff', sizes: [120] }, contoh), 1.5, .45, .05); at(b, 0, 1.95, .02); p.add(b);
    return { p, corners: b.userData.corners };
  };
  const sl = sign(left, -w / 4), sr = sign(right, w / 4);
  g.userData.heads = [sl.corners, sr.corners];
  g.userData.A = { left: V3(-w / 4, 0, .2), right: V3(w / 4, 0, .2), divider: V3(0, .55, 0), cam: V3(0, 1.4, d / 2 + 4.2) };
  g.userData.set = u => {
    const r = clamp(u, 0, 1), dv = back(seg(r, 0, .35), 2), sp = eo(seg(r, .15, .6));
    div.scale.y = Math.max(1e-3, dv); div.visible = dv > 1e-3;
    L.scale.x = R.scale.x = Math.max(1e-3, sp); L.visible = R.visible = sp > 1e-3;
    for (const [s, a] of [[sl, .45], [sr, .6]]) { const k = back(seg(r, a, a + .3), 2.2); s.p.scale.setScalar(Math.max(1e-3, k)); s.p.visible = k > 1e-3; }
  };
  g.userData.set(1);
  return g;
}

// the end card's faces, drawn on 2D canvases: the channel (a round avatar with its initial, then the name) and the two buttons
const fitFont = (x, text, max, size, wt = 800) => { let z = size; do { x.font = `${wt} ${z}px ${K.SANS}`; z -= 4; } while (x.measureText(text).width > max && z > 20); return z + 4; };
function nameCanvas(name, col) {
  const w = 1400, h = 480, [c, x] = K.canvas(w, h, 1);
  x.fillStyle = '#fbf3df'; K.rr(x, 0, 0, w, h, 30); x.fill();
  x.strokeStyle = PAL.ink; x.lineWidth = 16; K.rr(x, 18, 18, w - 36, h - 36, 22); x.stroke();
  K.grain(x, w, h, 6, 9000, 'rgba(0,0,0,.06)', 'rgba(255,255,255,.05)');
  const r = 150, cx = 60 + r, cy = h / 2;
  x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  x.strokeStyle = PAL.ink; x.lineWidth = 12; x.stroke();
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 180px ${K.SANS}`; x.fillText([...name.trim()][0]?.toUpperCase() || '?', cx, cy + 8);
  const left = cx + r + 60, max = w - left - 70;
  fitFont(x, name, max, 170); x.fillStyle = PAL.ink; x.textAlign = 'left'; x.fillText(name, left, cy + 6);
  return c;
}
function buttonCanvas(kind, label, col) {
  const w = 900, h = 320, [c, x] = K.canvas(w, h, 1), bg = kind === 'follow' ? PAL.ink : col;
  x.fillStyle = '#fbf3df'; x.fillRect(0, 0, w, h);                                                              // the board, painted
  x.fillStyle = bg; K.rr(x, 14, 14, w - 28, h - 28, (h - 28) / 2); x.fill();
  x.strokeStyle = '#ffffff'; x.lineWidth = 10; K.rr(x, 30, 30, w - 60, h - 60, (h - 60) / 2); x.stroke();
  const ix = 150, iy = h / 2;
  x.fillStyle = '#ffffff';
  if (kind === 'follow') { x.fillRect(ix - 52, iy - 13, 104, 26); x.fillRect(ix - 13, iy - 52, 26, 104); }                     // a plus
  else { x.beginPath(); x.moveTo(ix - 38, iy - 54); x.lineTo(ix + 56, iy); x.lineTo(ix - 38, iy + 54); x.closePath(); x.fill(); }  // a play triangle
  const left = 250; fitFont(x, label, w - left - 70, 130); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(label, left, iy + 6);
  return c;
}
// the CTA's end card: a painted board on two posts with the channel's avatar and name (channel '': no name board), and below it the
// follow and subscribe buttons, popping in one after the other; subscribe is pressed near the end. userData.set(u) 0..1 over the cta
// beat. userData.A = { centre, target, cam }: a portrait camera (fov 42°) at cam looking at target holds the whole card in the top half
// of the frame, clear of the subtitle band (captions.js SUBTITLE_BAND 0.79), so the CTA's subtitle reads under it. userData.read:
// [[id, text, corners]] for ctx.read (the readcheck of on-screen words).
export function makeEndCard({ channel = '', follow = 'FOLLOW', subscribe = 'SUBSCRIBE', col = PAL.red } = {}) {
  const g = new THREE.Group(), name = String(channel || '').trim(), parts = [];
  const rig = new THREE.Group(); g.add(rig);
  for (const x of [-.8, .8]) rig.add(at(box(.07, 2.5, .07, mat(PAL.post, .8), .015), x, 1.25, -.06));
  rig.add(at(box(1.7, .06, .06, mat(PAL.post, .8), .012), 0, 1.78, -.06));
  let nb = null;
  if (name) { nb = board(nameCanvas(name, col), 1.68, .58, .05); at(nb, 0, 2.17, .0); rig.add(nb); }
  const fb = board(buttonCanvas('follow', follow, col), .8, .284, .05), sb = board(buttonCanvas('subscribe', subscribe, col), .8, .284, .05);
  const fp = new THREE.Group(), sp = new THREE.Group(); at(fp, -.42, 1.56, .02); at(sp, .42, 1.56, .02); fp.add(fb); sp.add(sb); g.add(fp, sp);
  for (const [b, y] of [[fp, 1.75], [sp, 1.75]]) b.add(at(box(.012, .2, .012, mat(PAL.ink, .7), .004), 0, y - 1.56 - .03, -.01));   // the strings
  g.userData.read = [...(nb ? [['endcard-name', name, nb.userData.corners]] : []), ['endcard-follow', follow, fb.userData.corners], ['endcard-subscribe', subscribe, sb.userData.corners]];
  g.userData.A = { centre: V3(0, 1.95, 0), target: V3(0, 1.4, 0), cam: V3(0, 1.55, 5) };
  g.userData.set = u => {
    const r = clamp(u, 0, 1), k0 = back(seg(r, 0, .3), 2), kf = back(seg(r, .3, .48), 2.4), ks = back(seg(r, .42, .6), 2.4);
    rig.scale.setScalar(Math.max(1e-3, k0)); rig.visible = k0 > 1e-3;
    fp.scale.setScalar(Math.max(1e-3, kf)); fp.visible = kf > 1e-3;
    const press = r > .8 ? 1 - .14 * Math.sin(Math.PI * seg(r, .8, .9)) : 1;                                                     // pressed once
    sp.scale.setScalar(Math.max(1e-3, ks * press)); sp.visible = ks > 1e-3;
  };
  g.userData.set(1);
  return g;
}
