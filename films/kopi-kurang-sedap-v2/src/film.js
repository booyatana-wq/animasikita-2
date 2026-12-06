// "Kopi Kurang Sedap" v2: a recipe card in the Mid-century Cartoon style, 1080x1920. The picture is a function of time.
// Sections follow the voice (vo.js): sip → three signs (split frames: the cup's face above, the causes in call-outs below) → the habit
// → three steps on a tabletop (timbang, giling, tuang) → kopi siap. Poses and jitter on twos; camera, irises and wipes at 24 fps.
import { setClock, shape, plane, ink, rays, ellipse, rect, rrect, spline, move, star, sparkle, text, fit, measure, arrow, dashed,
  paperFinish, clamp, lerp, seg, ss, eo, eio, back, twos, TAU, hash, starPts } from './engine/toon.js';
import { K, cup, steam, bean, beanPile, grounds, dripper, scale, grinder, kettle, timer, bag, hand, arm, drinker } from './props.js';
import { VO, DUR as VDUR } from './vo.js';

export const W = 1080, H = 1920, DUR = VDUR;
const V = Object.fromEntries(VO.map(v => [v.id, v]));
const w = (id, i) => V[id].words[Math.min(i, V[id].words.length - 1)];
const BEAT = 0.5;
const pop = (t, t0, d = 0.28) => back(seg(t, t0, t0 + d), 1.9);

// ── sections: each starts just after its line (J-cut: the voice leads the picture by 0.1 s) ──
const st = id => V[id].t0 + 0.1;
export const S = [
  { k: 'sip', t0: 0 }, { k: 'sign', n: 0, v: 'v2', t0: st('v2') }, { k: 'sign', n: 1, v: 'v3', t0: st('v3') }, { k: 'sign', n: 2, v: 'v4', t0: st('v4') },
  { k: 'habit', v: 'v5', t0: st('v5') }, { k: 'step', i: 0, v: 'v6', t0: st('v6') }, { k: 'step', i: 1, v: 'v7', t0: st('v7') }, { k: 'step', i: 2, v: 'v8', t0: st('v8') },
  { k: 'siap', v: 'v9', t0: st('v9') },
];
S.forEach((s, i) => { s.t1 = S[i + 1] ? S[i + 1].t0 : DUR; s.idx = i; });
const sectionAt = t => S.find(s => t >= s.t0 && t < s.t1) || S[S.length - 1];

const tRof = s => Math.min(w(s.v, SIGN[s.n].wR), w(s.v, SIGN[s.n].wL) + 0.5);
const SIGN = [
  { name: 'Asam', wall: K.coral, floor: K.coralL, coffee: '#A86A3C', face: 'sour', wFace: 1, wL: 3, wR: 7, tagL: 'gilingan kasar', tagR: 'air 80 °C' },
  { name: 'Pahit', wall: K.plum, floor: K.plumL, coffee: '#2A160C', face: 'bitter', wFace: 1, wL: 5, wR: 9, tagL: 'gilingan halus', tagR: 'seduh 6 menit' },
  { name: 'Hambar', wall: K.olive, floor: K.oliveL, coffee: '#B89468', face: 'flat', wFace: 1, wL: 5, wR: 9, tagL: 'kopi cuma 10 g', tagR: 'biji lama' },
];
const STEP = [
  { name: 'Timbang', wall: K.blueL, floor: K.blue, floorD: K.blueD },
  { name: 'Giling', wall: K.sandL, floor: K.sand, floorD: K.sandD },
  { name: 'Tuang', wall: K.coralL, floor: K.coral, floorD: K.coralD },
];

// ── readable text reporting (window.TEXTS for readcheck) ──
let COLLECT = null;
function report(ctx, id, str, x0, y0, x1, y1, pass = false) {
  if (!COLLECT) return;
  const m = ctx.getTransform(), a = m.transformPoint(new DOMPoint(x0, y0)), b = m.transformPoint(new DOMPoint(x1, y1));
  COLLECT.push({ id, text: str, x0: Math.min(a.x, b.x), y0: Math.min(a.y, b.y), x1: Math.max(a.x, b.x), y1: Math.max(a.y, b.y), ...(pass ? { pass: true } : {}) });
}
// text() + its box; px = font size; ready = fully on screen and settled
function say(ctx, id, str, x, y, o, px, ready = true, pass = false) {
  text(ctx, str, x, y, o);
  if (!ready) return;
  const wd = measure(ctx, str, o.font, o.track || 0), x0 = o.align === 'center' ? x - wd / 2 : o.align === 'right' ? x - wd : x;
  report(ctx, id, str, x0, y - px * 0.78, x0 + wd, y + px * 0.22, pass);
}

// ── style helpers (after the style's film.js: header, tag, call-out, medallion, caption card) ──
function header(ctx, t, t0, small, title, num, id) {
  const k = eo(seg(twos(t), t0 + 0.05, t0 + 0.4)); if (k <= 0) return;
  ctx.save(); ctx.translate(-(1 - k) * 700, 0);
  shape(ctx, ellipse(130, 176, 62, 62, 40), { fill: K.ink, line: 0, seed: 700, grain: 0.1, off: [0, 0] });
  say(ctx, id + 'n', String(num), 130, 202, { font: '74px Slab', fill: K.paper, align: 'center' }, 74, k >= 1);
  say(ctx, id + 's', small, 218, 146, { font: '600 24px Jost', fill: K.ink, track: 5 }, 24, k >= 1, true);
  say(ctx, id + 't', title, 216, 232, { font: '82px Slab', fill: K.ink, plate: K.white, off: [5, 5] }, 82, k >= 1);
  ctx.restore();
}
function tag(ctx, t, t0, str, x, y, o = {}) {
  const k = pop(t, t0); if (k <= 0) return null;
  const f = fit(ctx, str, '600 {px}px Jost', o.px || 38, o.maxW || 520, 1, 26);
  const wd = measure(ctx, f.lines[0], f.font) + 96, h = 30 + f.px * 1.2;
  const X = o.align === 'right' ? x - wd : o.align === 'center' ? x - wd / 2 : x;
  ctx.save(); ctx.translate(X + wd / 2, y + h / 2); ctx.scale(k, k); ctx.translate(-(X + wd / 2), -(y + h / 2));
  shape(ctx, rrect(X, y, wd, h, 14), { fill: K.white, line: 3.8, seed: 710 + (o.seed || 0), grain: 0.15, off: [6, 5] });
  star(ctx, X + 38, y + h / 2, 17, { n: 8, inner: 0.42, fill: K.mustard, off: [0, 0], rot: t * 0.6 });
  say(ctx, o.id || str, f.lines[0], X + 66, y + 15 + f.px * 0.92, { font: f.font, fill: K.ink }, f.px, seg(t, t0, t0 + 0.28) >= 1);
  ctx.restore();
  return { x: X, y, w: wd, h };
}
function callout(ctx, t, t0, cx, cy, r, inner, bgc, leader = null) {
  const k = back(seg(t, t0, t0 + 0.32), 1.5); if (k <= 0) return;
  const R = r * k;
  if (leader) { const a = Math.atan2(leader[1] - cy, leader[0] - cx); dashed(ctx, [[cx + Math.cos(a) * (R + 16), cy + Math.sin(a) * (R + 16)], leader], 4, 14, 10, -t * 40, K.ink, clamp(k)); shape(ctx, ellipse(leader[0], leader[1], 9, 9, 12), { fill: K.ink, line: 0, off: [0, 0], grain: 0 }); }
  shape(ctx, ellipse(cx, cy, R + 16, R + 16, 72), { fill: K.white, line: 4.5, seed: 720, grain: 0.15, breaks: 0.05 });
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.clip();
  ctx.fillStyle = bgc; ctx.fillRect(cx - R, cy - R, 2 * R, 2 * R);
  ctx.translate(cx, cy); ctx.scale(k, k); inner(ctx, seg(t, t0, t0 + 0.32) >= 1); ctx.restore();
  ink(ctx, ellipse(cx, cy, R, R, 72), 4, { closed: true, seed: 721, breaks: 0.1 });
}
function medallion(ctx, t, tStamp, x, y, num, col, r = 96) {
  const k = pop(t, tStamp, 0.24); if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.rotate((1 - k) * 0.4);
  star(ctx, 0, 0, r * 1.2, { n: 16, inner: 0.84, fill: K.white, off: [0, 0], rot: num * 0.2 });
  shape(ctx, ellipse(0, 0, r, r, 64), { fill: col, line: 5, seed: 730 + num, grain: 0.3 });
  text(ctx, String(num), 0, r * 0.38, { font: `${Math.round(r * 1.1)}px Slab`, fill: K.ink, plate: K.white, off: [5, 5], align: 'center' });
  ctx.restore();
}
function kicker(ctx, t, t0, str, x, y, px, col = K.ink, id = 'kick', d = 0.6) {   // Oleo script writes on left → right
  const u = seg(t, t0, t0 + d); if (u <= 0) return;
  const font = `700 ${px}px Oleo`, wd = measure(ctx, str, font);
  ctx.save(); ctx.beginPath(); ctx.rect(x - wd / 2 - 20, y - px * 1.2, (wd + 40) * eo(u), px * 1.8); ctx.clip();
  say(ctx, id, str, x, y, { font, fill: col, plate: K.white, off: [4, 4], align: 'center' }, px, u >= 1);
  ctx.restore();
}
function walls(ctx, wall, floor, fy, edge = K.ink) {
  ctx.fillStyle = wall; ctx.fillRect(-200, -200, W + 400, fy + 200);
  plane(ctx, rect(-200, fy, W + 400, H - fy + 200), floor);
  ink(ctx, [[-20, fy], [380, fy]], 5, { seed: 600, breaks: 0.1 }); ink(ctx, [[460, fy], [W + 20, fy]], 5, { seed: 601, breaks: 0.1 });   // the horizon with a gap
}
function cam(ctx, cx, cy, z) { ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-cx, -cy); }

// ── SIP: the drinker lifts the cup, sips, pulls a face ──
const SIPCUP = (hx, hy, s) => [hx - 180 * s, hy + 140 * s];          // cup foot from the hand gripping its handle
function sceneSip(ctx, t, s) {
  walls(ctx, K.blueL, K.blue, 1420);
  rays(ctx, 540, 760, 30, 900, K.white, { rot: t * 0.05, alpha: 0.25, r0: 120 });
  ctx.save(); cam(ctx, 540, 900, lerp(1, 1.03, ss(t / 3)));
  // cup arm: rest → lift (anticipation dip) → sip → lower; on twos
  const tt = twos(t), lift = eio(seg(tt, 0.55, 0.95)) - eio(seg(tt, 1.65, 2.05)), dip = Math.sin(Math.PI * seg(tt, 0.4, 0.55)) * 0.12;
  const hx = 540 + lerp(170, 146, lift), hy = 940 + lerp(330, -80, lift) + dip * 100;
  const face = tt > 1.75 ? 'sour' : tt > 0.95 && tt < 1.75 ? 'sip' : 'neutral';
  drinker(ctx, 540, 940, { face, blink: (t > 0.25 && t < 0.37) ? 1 : 0 });
  const [cx, cy] = SIPCUP(hx, hy, 0.6);
  arm(ctx, [720, 1040], [hx + 14, hy + 16], 210, 200, 'out', K.shirt, 310);
  cup(ctx, cx, cy, { s: 0.6, steam: tt < 0.95 || tt > 2.0 ? t : null });
  hand(ctx, hx, hy, -2.6, 'grip', 1, 1.15);
  if (tt > 1.8) { const k = pop(t, 1.8); ctx.save(); ctx.translate(800, 620); ctx.scale(k, k); star(ctx, 0, 0, 70, { n: 10, inner: 0.55, fill: K.mustard, line: 4 }); text(ctx, '?!', 0, 22, { font: '64px Slab', fill: K.ink, align: 'center' }); ctx.restore(); }
  ctx.restore();
  kicker(ctx, t, 0.1, 'Kopi kurang sedap?', 540, 250, 100, K.ink, 'kick1');
  return { focus: [540, 900] };
}

// ── SIGNS: the cup's face above, the causes below ──
function sceneSign(ctx, t, s) {
  const G = SIGN[s.n], v = s.v, tF = w(v, G.wFace), tL = w(v, G.wL), tR = tRof(s);
  ctx.fillStyle = G.wall; ctx.fillRect(0, 0, W, 1040);
  plane(ctx, rect(0, 1040, W, H - 1040), G.floor);
  ink(ctx, [[-20, 1040], [W + 20, 1040]], 6, { seed: 610, breaks: 0.05 });
  rays(ctx, 540, 690, 28, 700, K.white, { rot: t * 0.04 + s.n, alpha: 0.18, r0: 140 });
  header(ctx, t, s.t0, `TANDA ${s.n + 1} DARI 3`, G.name, s.n + 1, 'sign' + s.n);
  const z = lerp(1, 1.03, ss((t - s.t0) / (s.t1 - s.t0)));
  ctx.save(); ctx.translate(540, 1000); ctx.scale(z, z); ctx.translate(-540, -1000);
  const face = t >= tF ? G.face : 'neutral';
  // a little shudder on the face beat (on twos)
  const sh = t >= tF && t < tF + 0.4 ? (Math.floor(twos(t) * 12) % 2 ? 6 : -6) : 0;
  cup(ctx, 540 + sh, 990, { s: 1.25, face, coffee: G.coffee, steam: G.face === 'flat' ? null : t, steamK: s.n === 1 ? 1.2 : 0.8, t });
  if (G.face === 'flat' && t >= tF) steam(ctx, 540, 990 - 280 * 1.25, 1.25, t, 0.35);
  ctx.restore();
  // the causes: two call-outs
  const L = [[290, 1290], [790, 1290]], R = 180;
  callout(ctx, t, tL, L[0][0], L[0][1], R, (g, ok) => causeL(g, s.n, t, ok), K.white);
  callout(ctx, t, tR, L[1][0], L[1][1], R, (g, ok) => causeR(g, s.n, t, ok), K.white);
  tag(ctx, t, tL + 0.25, G.tagL, L[0][0], 1470, { align: 'center', px: 34, seed: 1, id: 'tagL' + s.n });
  tag(ctx, t, tR + 0.25, G.tagR, L[1][0], 1470, { align: 'center', px: 34, seed: 2, id: 'tagR' + s.n });
  return { focus: [540, 900] };
}
function causeL(g, n, t) {
  if (n === 0) grounds(g, 0, 70, 140, 80, 'coarse', 31);
  else if (n === 1) grounds(g, 0, 70, 140, 70, 'fine', 32);
  else { scale(g, 0, 110, { s: 0.6, readout: '10 g' }); beanPile(g, 0, 40, 60, 10, 5, 16, 33); }
}
function causeR(g, n, t) {
  if (n === 0) { kettle(g, 150, -40, { s: 0.55, temp: 80 }); }
  else if (n === 1) timer(g, 0, 20, 110, 6 + 0.3 * Math.sin(t * 2));
  else bag(g, 0, 150, { s: 0.75, old: true });
}

// ── HABIT: the recipe card ──
const ICONS = [[230, 1330], [540, 1330], [850, 1330]];
function sceneHabit(ctx, t, s) {
  ctx.fillStyle = K.paper; ctx.fillRect(0, 0, W, H);
  rays(ctx, 540, 700, 30, 1100, K.mustard, { rot: t * 0.06, alpha: 0.22, r0: 200 });
  kicker(ctx, t, s.t0 + 0.1, 'satu kebiasaan', 540, 330, 92, K.ink, 'kick2');
  medallion(ctx, t, w('v5', 2), 540, 650, 1, K.mustard, 170);
  const kt = eo(seg(twos(t), w('v5', 3), w('v5', 3) + 0.35));
  if (kt > 0) { ctx.save(); ctx.translate(0, (1 - kt) * 60); ctx.globalAlpha = kt; say(ctx, 'resep', 'Resep tetap', 540, 1010, { font: '118px Slab', fill: K.ink, plate: K.white, off: [6, 6], align: 'center' }, 118, kt >= 1); ctx.restore(); }
  const names = ['timbang', 'giling', 'tuang'];
  ICONS.forEach(([x, y], i) => {
    const t0 = w('v5', 4) + i * 0.2, k = pop(t, t0); if (k <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    shape(ctx, ellipse(0, 0, 120, 120, 48), { fill: K.white, line: 4.5, seed: 800 + i, grain: 0.2 });
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 116, 0, TAU); ctx.clip();
    if (i === 0) scale(ctx, 0, 60, { s: 0.42, readout: '20 g' });
    if (i === 1) grinder(ctx, 0, 92, { s: 0.36, a: 0.6, fill: 0.5 });
    if (i === 2) kettle(ctx, 60, -50, { s: 0.36, temp: 94 });
    ctx.restore(); ctx.restore();
    say(ctx, 'ic' + i, names[i], x, y + 170, { font: '600 38px Jost', fill: K.ink, align: 'center' }, 38, seg(t, t0, t0 + 0.28) >= 1);
  });
  // the stamp that opens step 1 lands on the scale icon
  medallion(ctx, t, S[5].t0 - 0.6, ICONS[0][0], ICONS[0][1], 1, STEP[0].floor, 70);
  return { focus: ICONS[0] };
}

// ── STEPS on a tabletop ──
const TABLE = 1360;
function stepRoom(ctx, i) {
  const P = STEP[i];
  ctx.fillStyle = P.wall; ctx.fillRect(-200, -200, W + 400, TABLE + 200);
  plane(ctx, rect(-200, TABLE, W + 400, 70), P.floor);
  plane(ctx, rect(-200, TABLE + 70, W + 400, H), P.floorD);
  ink(ctx, [[-20, TABLE], [W + 20, TABLE]], 5, { seed: 620, breaks: 0.08 }); ink(ctx, [[-20, TABLE + 70], [W + 20, TABLE + 70]], 4, { seed: 621, breaks: 0.2 });
}
function sceneStep(ctx, t, s) {
  stepRoom(ctx, s.i);
  header(ctx, t, s.t0, `LANGKAH ${s.i + 1} DARI 3`, STEP[s.i].name, s.i + 1, 'step' + s.i);
  const z = lerp(1, 1.025, ss((t - s.t0) / (s.t1 - s.t0)));
  ctx.save(); ctx.translate(540, 1100); ctx.scale(z, z); ctx.translate(-540, -1100);
  let r;
  if (s.i === 0) r = stepTimbang(ctx, t, s); else if (s.i === 1) r = stepGiling(ctx, t, s); else r = stepTuang(ctx, t, s);
  ctx.restore();
  return r;
}
function stepTimbang(ctx, t, s) {
  const tPour = w('v6', 2), tEnd = w('v6', 5), u = seg(t, tPour, tEnd), tt = twos(t);
  scale(ctx, 540, TABLE, { s: 1.0, readout: `${Math.round(20 * eo(u))} g` });
  const top = TABLE - 96;
  cup(ctx, 540, top, { s: 0.9, full: 0 });
  dripper(ctx, 540, top - 250 * 0.9, { s: 0.9, bed: 0.15 + 0.85 * u });
  // the scoop: a glove hand from the right tilts a metal scoop, beans fall on twos
  const tilt = lerp(0, -0.9, eio(seg(tt, tPour - 0.3, tPour + 0.1))) + lerp(0, 0.9, eio(seg(tt, tEnd, tEnd + 0.4)));
  const hx = 780, hy = 640;
  arm(ctx, [1160, 560], [hx + 30, hy], 260, 240, 1, K.shirt, 320);
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(tilt);
  shape(ctx, [[-170, -60], [-40, -60], [-40, 40], [-150, 40]], { fill: K.chrome, line: 4.5, seed: 330, grain: 0.2, shade: [{ pts: rect(-80, -70, 50, 120), color: K.chromeD, alpha: 0.5 }] });
  ink(ctx, [[-40, -10], [10, -10]], 14, { seed: 331, taper: false }); ctx.restore();
  hand(ctx, hx, hy, Math.PI + tilt, 'grip', -1, 1.15);
  if (t > tPour && t < tEnd + 0.2) for (let j = 0; j < 7; j++) {
    const f = ((tt * 2.2 + j / 7) % 1), x = lerp(hx - 150, 540, f) + Math.sin(j * 3) * 10, y = lerp(hy + 20, top - 250 * 0.9 - 170, f) + f * f * 40;
    bean(ctx, x, y, 15, j + tt * 6, 340 + j);
  }
  // the readout, close up, and the ratio
  callout(ctx, t, w('v6', 3), 300, 640, 150, (g, ok) => { g.fillStyle = K.ink; g.fillRect(-150, -60, 300, 120); say(g, 'ro', `${Math.round(20 * eo(u))} g`, 0, 28, { font: '600 84px Jost', fill: K.paper, align: 'center' }, 84, ok && u >= 1, u < 1); }, K.blueL, [520, TABLE - 40]);
  tag(ctx, t, w('v6', 4), '20 g kopi', 300, 820, { align: 'center', px: 36, seed: 3, id: 'g20' });
  tag(ctx, t, w('v6', 7), '300 g air', 300, 910, { align: 'center', px: 36, seed: 4, id: 'g300' });
  const kr = pop(t, w('v6', 10));
  if (kr > 0) { ctx.save(); ctx.translate(800, 980); ctx.scale(kr, kr); star(ctx, 0, 0, 150, { n: 14, inner: 0.78, fill: K.mustard, line: 4.5, rot: 0.1 });
    say(ctx, 'ratio', '1 : 15', 0, 26, { font: '78px Slab', fill: K.ink, plate: K.white, off: [4, 4], align: 'center' }, 78, seg(t, w('v6', 10), w('v6', 10) + 0.28) >= 1); ctx.restore(); }
  // the stamp that opens step 2 lands on the dripper
  medallion(ctx, t, S[6].t0 - 0.6, 540, top - 340, 2, STEP[1].floor, 80);
  return { focus: [540, top - 340] };
}
function stepGiling(ctx, t, s) {
  const t0 = w('v7', 1), t1 = s.t1 - 0.5, u = seg(t, t0, t1), tt = twos(t);
  const turns = Math.max(0, tt - t0) * 2.0, a = -Math.PI / 2 + turns * TAU;      // two turns a second (one per beat), on twos
  const g = grinder(ctx, 470, TABLE, { s: 1.15, a, fill: 0.08 + 0.9 * u, beans: 1 - 0.8 * u });
  const [kx, ky] = g.knob;
  arm(ctx, [1160, 1000], [kx + 28, ky], 330, 320, 1, K.shirt, 350);
  hand(ctx, kx + 4, ky, Math.PI, 'grip', -1, 1.2);
  if (t > t0) arrow(ctx, [470 - 200, TABLE - 640], [470 + 200, TABLE - 640], { u: eo(seg(t, t0, t0 + 0.5)), bend: -0.35, fill: K.coral, w: 6, head: 30, bob: (t * 2) % 1 });
  callout(ctx, t, w('v7', 5) - 0.2, 810, 520, 160, () => {
    for (let j = 0; j < 4; j++) bean(ctx, -84 + (j % 2) * 34, -30 + Math.floor(j / 2) * 40, 22, j * 1.3, 360 + j);
    arrow(ctx, [-40, 60], [40, 60], { u: 1, bend: 0.3, fill: K.mustard, w: 5, head: 22 });
    grounds(ctx, 80, 10, 56, 40, 'medium', 365);
  }, K.sandL, [470, TABLE - 140]);
  tag(ctx, t, w('v7', 2), 'biji segar', 80, 320, { px: 38, seed: 5, id: 'fresh' });
  tag(ctx, t, w('v7', 5), 'sedang, seperti pasir', 80, 410, { px: 36, seed: 6, id: 'medium' });
  medallion(ctx, t, S[7].t0 - 0.6, 470, TABLE - 160, 3, STEP[2].floor, 80);
  return { focus: [470, TABLE - 160] };
}
function stepTuang(ctx, t, s) {
  const tP = w('v8', 1), u = seg(t, tP + 0.3, s.t1 - 0.2), tt = twos(t);
  const cx = 580, top = TABLE;
  cup(ctx, cx, top, { s: 1.0, full: 0 });
  const dy = top - 250;
  dripper(ctx, cx, dy, { s: 1.0, bed: 1, water: clamp(u * 3) * 0.9 });
  const tilt = -0.55 * eio(seg(tt, tP - 0.1, tP + 0.3));
  const kt = kettle(ctx, 920, 560, { s: 0.85, tilt, temp: 94 });
  arm(ctx, [1180, 820], [930, 580], 220, 200, 1, K.shirt, 370);
  hand(ctx, 920, 560, -2.4, 'grip', 1, 1.2);
  if (t > tP + 0.25) {   // the stream: one ink ribbon arcing from the spout into the dripper
    const [sx, sy] = kt.tip, ex = cx + 10, ey = dy - 170;
    const P = []; for (let j = 0; j <= 12; j++) { const f = j / 12; P.push([lerp(sx, ex, f) - Math.sin(f * Math.PI) * 30, lerp(sy, ey, f * f)]); }
    ink(ctx, P, 12, { seed: 380 + Math.floor(tt * 12) % 2, color: K.chrome, taper: false, upto: clamp((t - tP - 0.25) / 0.2) });
    ink(ctx, P, 4, { seed: 382, color: K.white, taper: false, upto: clamp((t - tP - 0.25) / 0.2) });
  }
  // drips below the dripper, on twos
  if (u > 0.05) for (let j = 0; j < 2; j++) { const f = (tt * 2 + j / 2) % 1; shape(ctx, ellipse(cx, dy + 10 + f * 40, 6, 9, 10), { fill: K.coffee, line: 0, off: [0, 0], grain: 0 }); }
  tag(ctx, t, w('v8', 2), '92–96 °C', 990, 330, { align: 'right', px: 40, seed: 7, id: 'temp' });
  tag(ctx, t, w('v8', 3) + 0.1, 'pelan, merata', 980, 420, { align: 'right', px: 34, seed: 8, id: 'slow' });
  // the top view of the cup: it fills, then opens into the ending (circle to circle)
  callout(ctx, t, w('v8', 3), 280, 620, 160, () => {
    shape(ctx, ellipse(0, 0, 120, 120, 48), { fill: K.cup, line: 4.5, seed: 390, grain: 0.2 });
    shape(ctx, ellipse(0, 0, 96, 96, 48), { fill: K.white, line: 3, seed: 391, grain: 0.1 });
    const f = clamp(u * 1.15); if (f > 0) shape(ctx, ellipse(0, 0, 96 * Math.sqrt(f), 96 * Math.sqrt(f), 48), { fill: K.coffee, line: 0, seed: 392, grain: 0.3, off: [0, 0] });
    ink(ctx, ellipse(-20, -16, 40 * f, 26 * f, 20, 3.4, 5.6), 3, { seed: 393, color: K.crema });
  }, K.coralL, [cx - 60, dy - 120]);
  return { focus: [280, 620] };
}

// ── SIAP: the same drinker, the same cup, a smile; three words land beside the cup; iris-out ──
function sceneSiap(ctx, t, s) {
  ctx.fillStyle = K.paper; ctx.fillRect(0, 0, W, H);
  rays(ctx, 540, 820, 32, 1300, K.mustard, { rot: t * 0.07, alpha: 0.25, r0: 160 });
  plane(ctx, rect(0, 1480, W, H), K.sand); ink(ctx, [[-20, 1480], [W + 20, 1480]], 5, { seed: 630, breaks: 0.1 });
  const lt = twos(t - s.t0), down = eio(seg(lt, 0.7, 1.1));
  const hx = 540 + lerp(146, 170, down), hy = 960 + lerp(-80, 330, down), face = lt < 0.75 ? 'sip' : 'happy';
  ctx.save(); cam(ctx, 540, 960, lerp(1, 1.03, ss((t - s.t0) / (s.t1 - s.t0))));
  drinker(ctx, 540, 960, { face });
  const [cx, cy] = SIPCUP(hx, hy, 0.6);
  arm(ctx, [720, 1060], [hx + 14, hy + 16], 210, 200, 'out', K.shirt, 310);
  cup(ctx, cx, cy, { s: 0.6, steam: lt > 1.0 ? t : null, steamK: 1.1 });
  hand(ctx, hx, hy, -2.6, 'grip', 1, 1.15);
  if (lt > 0.8) for (let i = 0; i < 4; i++) { const k = pop(t, s.t0 + 0.8 + i * 0.12); sparkle(ctx, [300, 820, 260, 860][i], [520, 470, 760, 700][i], 34 * k, { fill: K.white, rot: t }); sparkle(ctx, [300, 820, 260, 860][i] + 3, [520, 470, 760, 700][i] + 3, 30 * k, { fill: K.mustard, rot: t, alpha: 0.6 }); }
  ctx.restore();
  ['hangat', 'harum', 'pas'].forEach((str, i) => tag(ctx, t, w('v9', 2 + i), str, 80, 1130 + i * 110, { px: 38, seed: 10 + i, id: 'sum' + i }));
  kicker(ctx, t, s.t0 + 1.0, 'Selamat menyeduh!', 540, 290, 96, K.ink, 'kick3');
  return { focus: SIPCUP(710, 1290, 0.6).map((v, i) => v + [0, -80][i]) };
}

// ── caption card (bottom centre) ──
function caption(ctx, t) {
  const i = VO.findIndex((v, j) => t >= v.t0 && t < (VO[j + 1] ? VO[j + 1].t0 : DUR)); if (i < 0) return;
  const v = VO[i], end = VO[i + 1] ? VO[i + 1].t0 : DUR;
  const a = Math.min(ss(seg(t, v.t0, v.t0 + 0.16)), VO[i + 1] ? 1 - ss(seg(t, end - 0.12, end)) : 1);
  const f = fit(ctx, v.zh, '600 {px}px Jost', 40, 880, 2, 32);
  const lw = Math.max(...f.lines.map(l => measure(ctx, l, f.font))), wd = lw + 130, lh = f.px * 1.22, h = 40 + f.lines.length * lh;
  const x = W / 2 - wd / 2, y = 1800 - h;
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 12);
  shape(ctx, rrect(x, y, wd, h, 16), { fill: K.white, line: 3.4, seed: 901, grain: 0.15, breaks: 0.08, off: [5, 5] });
  star(ctx, x + 32, y + h / 2, 15, { n: 8, inner: 0.4, fill: K.mustard, off: [0, 0], rot: t * 0.8 });
  star(ctx, x + wd - 32, y + h / 2, 15, { n: 8, inner: 0.4, fill: K.mustard, off: [0, 0], rot: -t * 0.8 });
  f.lines.forEach((l, j) => text(ctx, l, W / 2, y + 20 + f.px * 0.95 + j * lh, { font: f.font, fill: K.ink, align: 'center' }));
  ctx.restore();
}

// ── renderer + transitions ──
function drawSection(ctx, t, s) {
  ctx.save(); let r = {};
  if (s.k === 'sip') r = sceneSip(ctx, t, s); else if (s.k === 'sign') r = sceneSign(ctx, t, s); else if (s.k === 'habit') r = sceneHabit(ctx, t, s);
  else if (s.k === 'step') r = sceneStep(ctx, t, s); else r = sceneSiap(ctx, t, s);
  ctx.restore(); return r || {};
}
let SHOWCAP = true;
export const hideCaptions = () => { SHOWCAP = false; };
export function render(ctx, t, collect = null) {
  COLLECT = collect; setClock(t);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.textBaseline = 'alphabetic';
  const s = sectionAt(t), pv = S[s.idx - 1];
  const IRIS = 0.3, WIPE = 0.32;
  if (pv && (s.k === 'step' || s.k === 'siap') && t < s.t0 + IRIS) {
    // iris through the stamp (steps) or circle to circle from the cup's top view (the ending)
    const C0 = COLLECT; COLLECT = null; const f = drawSection(ctx, s.t0 - 1e-3, pv).focus || [W / 2, H / 2]; COLLECT = C0;
    const k = eio(seg(t, s.t0, s.t0 + IRIS)), cx = lerp(f[0], W / 2, k), cy = lerp(f[1], H / 2, k), r = lerp(s.k === 'siap' ? 160 : 80, 1150, k * k);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.clip(); drawSection(ctx, Math.max(t, s.t0 + 1e-3), s); ctx.restore();
    ink(ctx, ellipse(cx, cy, r, r, 90), 7, { closed: true, seed: 960 });
  } else if (pv && t < s.t0 + WIPE) {
    // colour-block wipe: the signs slide in from the right, the habit card rises from the bottom
    const k = eio(seg(t, s.t0, s.t0 + WIPE)), up = s.k === 'habit';
    const C0 = COLLECT; COLLECT = null; drawSection(ctx, s.t0 - 1e-3, pv); COLLECT = C0;
    ctx.save(); ctx.beginPath(); if (up) ctx.rect(0, H * (1 - k), W, H); else ctx.rect(W * (1 - k), 0, W, H); ctx.clip(); drawSection(ctx, t, s); ctx.restore();
    if (up) ink(ctx, [[-10, H * (1 - k)], [W + 10, H * (1 - k)]], 6, { seed: 963 }); else ink(ctx, [[W * (1 - k), -10], [W * (1 - k), H + 10]], 6, { seed: 962 });
  } else drawSection(ctx, t, s);
  // the end: iris-out onto the cup
  const io = seg(t, DUR - 0.75, DUR - 0.1);
  if (io > 0) {
    const f = [SIPCUP(710, 1290, 0.6)[0], SIPCUP(710, 1290, 0.6)[1] - 90], r = lerp(1300, 240, eio(io));
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(f[0], f[1], r, 0, TAU, true); ctx.fillStyle = K.ink; ctx.fill('evenodd'); ctx.restore();
    ink(ctx, ellipse(f[0], f[1], r, r, 90), 7, { closed: true, seed: 964, color: K.ink });
  }
  paperFinish(ctx, W, H, 1);
  if (SHOWCAP) caption(ctx, t);
}

// ── sound events (the same times drive the pictures); marks for the score ──
export function events() {
  const ev = [], A = (t, type, o = {}) => ev.push({ t: Math.round(t * 1000) / 1000, type, ...o }), MK = (t, name) => A(t, 'mark', { name });
  A(0.55, 'lift'); A(1.0, 'slurp'); A(1.8, 'boing'); A(2.05, 'clink');
  S.forEach(s => {
    if (s.idx === 0) return;
    MK(s.t0, s.k === 'sign' ? 'sign' + s.n : s.k === 'step' ? 'step' + s.i : s.k);
    if (s.k === 'sign' || s.k === 'habit') A(s.t0, 'swish', { d: 0.32 }); else A(s.t0, 'iris');
  });
  S.filter(s => s.k === 'sign').forEach(s => { const G = SIGN[s.n]; A(w(s.v, G.wFace), 'face', { n: s.n }); MK(w(s.v, G.wFace), 'face' + s.n); A(w(s.v, G.wL), 'pop'); A(tRof(s), 'pop');
    A(w(s.v, G.wL) + 0.1, ['coarse', 'fine', 'beep'][s.n]); A(tRof(s) + 0.1, ['tick', 'ring', 'crinkle'][s.n]); A(w(s.v, G.wL) + 0.25, 'tag'); A(tRof(s) + 0.25, 'tag'); });
  A(w('v5', 2), 'stamp'); A(w('v5', 3), 'tag'); [0, 1, 2].forEach(i => A(w('v5', 4) + i * 0.2, 'pop'));
  [5, 6, 7].forEach(j => A(S[j].t0 - 0.6, 'stamp'));
  // step 1: the beans pour, the scale beeps
  A(w('v6', 2), 'beans', { d: w('v6', 5) - w('v6', 2) }); A(w('v6', 3), 'pop'); A(w('v6', 5), 'beep'); A(w('v6', 4), 'tag'); A(w('v6', 7), 'tag'); A(w('v6', 10), 'stamp'); MK(w('v6', 10), 'ratio');
  // step 2: one ratchet per half turn (on the beat), beans cracking
  for (let t = w('v7', 1); t < S[7].t0 - 0.5; t += 0.25) A(t, 'crank');
  A(w('v7', 5) - 0.2, 'pop'); A(w('v7', 2), 'tag'); A(w('v7', 5), 'tag');
  // step 3: silence before the pour, the pour, drips
  MK(S[7].t0, 'hush'); MK(w('v8', 1) + 0.25, 'pour'); A(w('v8', 1) + 0.25, 'pour', { d: S[8].t0 - w('v8', 1) - 0.3 }); A(w('v8', 3), 'pop'); A(w('v8', 2), 'tag'); A(w('v8', 3) + 0.1, 'tag');
  // ending
  A(S[8].t0 + 0.7, 'clink'); A(S[8].t0 + 0.8, 'sparkle'); [2, 3, 4].forEach(i => A(w('v9', i), 'tag')); MK(S[8].t0 + 1.0, 'kicker'); A(DUR - 0.75, 'iris'); MK(DUR - 0.75, 'end');
  return ev.sort((a, b) => a.t - b.t);
}
