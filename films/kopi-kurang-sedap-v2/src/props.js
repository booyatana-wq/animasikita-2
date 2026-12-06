// The cast of this film, drawn with the style engine (engine/toon.js): the cup (the product, always turquoise), beans and grounds,
// a box hand grinder, a gooseneck kettle with a thermometer, a kitchen scale, a dripper, a timer, a bag of beans, and the drinker.
// Every function draws at the current ctx transform; (x, y) is the object's foot (bottom centre) unless noted.
import { PAL, shape, ink, ellipse, spline, xform, move, rrect, rect, TAU, clamp, lerp, text, reg, path, sparkle, hash, twos } from './engine/toon.js';

export const K = {
  paper: '#F2E8D2', ink: '#2B211B', white: '#FBF6EA',
  cup: '#3E9E98', cupD: '#2A746F', cupL: '#8FCBC4',
  mustard: '#E2A43A', mustardD: '#B97F1F',
  coffee: '#6E4128', coffeeD: '#4A2A19', crema: '#B07A4E', bean: '#7B4A2C', beanD: '#4F2E1A', grounds: '#8A5A3A',
  coral: '#E8836A', coralD: '#C4624A', coralL: '#F3B7A6',
  plum: '#8E5B78', plumD: '#6C4159', plumL: '#C6A1B6',
  olive: '#9AA05A', oliveD: '#767C38', oliveL: '#CCD09A',
  blue: '#A9C9D6', blueD: '#7FA6B6', blueL: '#D3E4EA',
  sand: '#E6C79A', sandD: '#C9A472', sandL: '#F2DFC2',
  kraft: '#C9955D', kraftD: '#A2713F', kraftL: '#DDB47F',
  chrome: '#C9CFCB', chromeD: '#8E9894', skin: '#E9B98F', skinD: '#C9946B', hair: '#3A2621', shirt: '#E2A43A', shirtD: '#B97F1F',
};

// ---------------------------------------------------------------- beans and grounds
export function bean(ctx, x, y, r, rot = 0, seed = 1, col = K.bean) {
  shape(ctx, ellipse(x, y, r, r * 0.68, 20, 0, TAU, rot), { fill: col, line: Math.max(1.6, r * 0.16), seed, grain: 0.25, breaks: 0.1, regK: 0.5 });
  const c = Math.cos(rot), s = Math.sin(rot), P = [[-0.7, 0.1], [-0.25, -0.12], [0.25, 0.12], [0.7, -0.1]].map(([u, v]) => [x + (u * c - v * s) * r, y + (u * s + v * c) * r]);
  ink(ctx, spline(P, false, 4), Math.max(1.4, r * 0.13), { seed: seed + 3, color: K.beanD, taper: true });
}
// a pile of beans in an ellipse (top of a mound), deterministic
export function beanPile(ctx, cx, cy, rx, ry, n, r, seed = 10, col = K.bean) {
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed, 1) * TAU, d = Math.sqrt(hash(i, seed, 2));
    bean(ctx, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d - (1 - d) * ry * 0.6, r * (0.85 + hash(i, seed, 3) * 0.3), hash(i, seed, 4) * TAU, seed + i, col);
  }
}
// grounds: 'coarse' chunks, 'medium' sand, 'fine' powder
export function grounds(ctx, cx, cy, rx, ry, kind = 'medium', seed = 20, k = 1) {
  const n = { coarse: 26, medium: 160, fine: 520 }[kind], r = { coarse: 13, medium: 4.2, fine: 1.6 }[kind];
  shape(ctx, spline([[cx - rx, cy + ry * 0.4], [cx - rx * 0.6, cy - ry * 0.5 * k], [cx, cy - ry * k], [cx + rx * 0.6, cy - ry * 0.5 * k], [cx + rx, cy + ry * 0.4]], true, 6),
    { fill: kind === 'fine' ? K.coffeeD : K.grounds, line: kind === 'coarse' ? 0 : 3, seed, grain: 0.4, breaks: 0.3 });
  ctx.save();
  for (let i = 0; i < n * k; i++) {
    const u = hash(i, seed, 5) * 2 - 1, h = 1 - u * u, x = cx + u * rx * 0.95, y = cy + ry * 0.35 - hash(i, seed, 6) * (ry * 0.35 + ry * k * h * 0.95);
    if (kind === 'coarse') shape(ctx, xform([[-1, -0.6], [0.7, -1], [1, 0.4], [-0.3, 0.9]], x, y, hash(i, seed, 7) * TAU, r * (0.7 + hash(i, seed, 8) * 0.6)), { fill: hash(i, seed, 9) < 0.5 ? K.bean : K.crema, line: 2.2, seed: seed + i, grain: 0.2, breaks: 0.1, regK: 0.4 });
    else { ctx.fillStyle = hash(i, seed, 9) < 0.5 ? K.beanD : K.crema; ctx.beginPath(); ctx.arc(x, y, r * (0.6 + hash(i, seed, 8) * 0.8), 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- the cup (the product)
// o: { coffee colour, full 0..1 (surface shown), face, steam (time or null), s }
export function cup(ctx, x, y, o = {}) {
  const s = o.s ?? 1, col = o.fill || K.cup;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // drop shadow
  ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = K.ink; ctx.beginPath(); ctx.ellipse(14, 2, 150, 16, 0, 0, TAU); ctx.fill(); ctx.restore();
  // handle (behind the body's right edge)
  const hdl = spline([[108, -196], [176, -206], [196, -146], [170, -84], [112, -70]], false, 8);
  ink(ctx, hdl, 34, { seed: 81, taper: false, wob: 0.05 });
  const o2 = reg(82, 0.8); ink(ctx, move(hdl, o2[0] * 0.6, o2[1] * 0.6), 22, { seed: 82, taper: false, wob: 0.05, color: col });
  // body
  const body = spline([[-130, -250], [130, -250], [122, -60], [104, -14], [60, 0], [-60, 0], [-104, -14], [-122, -60]], true, 6);
  shape(ctx, body, { fill: col, line: 4.5, seed: 83, grain: 0.3, breaks: 0.15, shade: [{ pts: [[52, -260], [140, -260], [140, 10], [40, 10]], color: K.cupD, alpha: 0.55 }] });
  ink(ctx, [[-118, -214], [118, -214]], 3, { seed: 84, color: K.cupD, breaks: 0.3 });
  // rim and coffee
  shape(ctx, ellipse(0, -250, 130, 26, 40), { fill: K.cupL, line: 4, seed: 85, grain: 0.15, breaks: 0.2 });
  const full = o.full ?? 1;
  if (full > 0.02) {
    const ry = 20 * full, rx = 114 * Math.sqrt(full) + 8 * (1 - full);
    shape(ctx, ellipse(0, -247 + (1 - full) * 4, rx, ry, 36), { fill: o.coffee || K.coffee, line: 0, seed: 86, grain: 0.25, off: [0, 0] });
    if (o.crema !== false) ink(ctx, ellipse(-18, -249, rx * 0.5, ry * 0.4, 20, 3.4, 5.6), 3, { seed: 87, color: K.crema, taper: true });
  }
  if (o.face) cupFace(ctx, o.face, o.t || 0);
  ctx.restore();
  if (o.steam != null) steam(ctx, x, y - 280 * s, s, o.steam, o.steamK ?? 1);
}
function cupFace(ctx, face, t) {
  const E = (x, y) => shape(ctx, ellipse(x, y, 13, 17, 16), { fill: K.ink, line: 0, off: [0, 0], grain: 0 });
  ctx.save();
  if (face === 'happy') {
    for (const x of [-46, 46]) ink(ctx, ellipse(x, -146, 18, 14, 14, Math.PI * 1.1, Math.PI * 1.9), 6, { seed: 91 + x });
    shape(ctx, ellipse(0, -100, 44, 30, 24, 0, Math.PI), { fill: K.coralD, line: 4, seed: 93, grain: 0.1 });
    for (const x of [-80, 80]) { ctx.globalAlpha = 0.5; shape(ctx, ellipse(x, -112, 18, 10, 14), { fill: K.coral, line: 0, off: [0, 0], grain: 0 }); ctx.globalAlpha = 1; }
  } else if (face === 'sour') {          // eyes squeezed shut, a tiny puckered mouth, a wince line
    for (const [x, d] of [[-46, 1], [46, -1]]) ink(ctx, [[x - 18 * d, -160], [x + 14 * d, -148], [x - 18 * d, -136]], 6, { seed: 95 + x, taper: false });
    shape(ctx, ellipse(0, -100, 12, 10, 14), { fill: K.coffeeD, line: 4, seed: 97, grain: 0 });
    for (const x of [-92, 92]) ink(ctx, [[x, -190], [x + Math.sign(x) * 18, -206]], 4, { seed: 98 + x });
  } else if (face === 'bitter') {       // heavy brows, eyes wide, a dry tongue out
    for (const x of [-46, 46]) { E(x, -144); ink(ctx, [[x - 22, -178 + (x < 0 ? -6 : 6)], [x + 22, -178 + (x < 0 ? 6 : -6)]], 7, { seed: 101 + x, taper: false }); }
    ink(ctx, spline([[-40, -96], [-20, -104], [0, -96], [20, -104], [40, -96]], false, 4), 5, { seed: 103 });
    shape(ctx, spline([[-14, -98], [14, -98], [16, -76], [0, -66], [-16, -76]], true, 4), { fill: K.coral, line: 3.6, seed: 104, grain: 0.1 });
  } else if (face === 'flat') {         // half-lidded eyes, a straight mouth
    for (const x of [-46, 46]) { E(x, -140); shape(ctx, rect(x - 18, -166, 36, 22), { fill: K.cup, line: 0, off: [0, 0], grain: 0 }); ink(ctx, [[x - 18, -144], [x + 18, -144]], 5, { seed: 105 + x, taper: false }); }
    ink(ctx, [[-30, -96], [30, -96]], 6, { seed: 107, taper: false });
  } else { for (const x of [-46, 46]) E(x, -146); ink(ctx, ellipse(0, -106, 22, 12, 14, 0.2, Math.PI - 0.2), 5, { seed: 108 }); }
  ctx.restore();
}
// steam: three ink ribbons that curl up; re-drawn on twos
export function steam(ctx, x, y, s, t, k = 1) {
  if (k <= 0) return;
  const tt = twos(t);
  for (let i = 0; i < 3; i++) {
    const ox = (i - 1) * 44 * s, P = [];
    for (let j = 0; j <= 10; j++) { const u = j / 10; P.push([x + ox + Math.sin(u * 5 + tt * 3 + i * 2) * 16 * s * (0.4 + u), y - u * 170 * s * k]); }
    ink(ctx, P, 6 * s, { seed: 120 + i + Math.floor(tt * 12) % 3, color: K.white, alpha: 0.9, breaks: 0.2, taper: true });
    ink(ctx, move(P, -3, -2), 2.6 * s, { seed: 130 + i, color: K.ink, alpha: 0.55, breaks: 0.45, taper: true });
  }
}

// ---------------------------------------------------------------- the dripper (cone on the cup) with its paper filter
export function dripper(ctx, x, y, o = {}) {      // (x, y) = where it sits on the cup rim
  const s = o.s ?? 1; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, ellipse(0, 0, 112, 20, 30), { fill: K.white, line: 4, seed: 140, grain: 0.15 });
  const cone = [[-118, -170], [118, -170], [46, -14], [-46, -14]];
  shape(ctx, cone, { fill: K.white, line: 4.5, seed: 141, grain: 0.25, shade: [{ pts: [[40, -180], [130, -180], [50, 0], [20, 0]], color: K.paper, alpha: 0.9 }] });
  for (const u of [-0.5, 0, 0.5]) ink(ctx, [[u * 150, -150], [u * 60, -26]], 2.4, { seed: 142 + u * 4, color: K.chromeD, breaks: 0.3 });
  shape(ctx, [[-128, -186], [128, -186], [118, -168], [-118, -168]], { fill: K.white, line: 3.6, seed: 143, grain: 0.1 });
  if (o.bed) grounds(ctx, 0, -176, 96, 26 * o.bed, 'medium', 150, Math.min(1, o.bed));
  if (o.water) shape(ctx, ellipse(0, -178, 100, 14, 30), { fill: K.coffee, line: 0, seed: 144, grain: 0.3, alpha: o.water, off: [0, 0] });
  ctx.restore();
}

// ---------------------------------------------------------------- the kitchen scale; readout text drawn by the caller
export function scale(ctx, x, y, o = {}) {
  const s = o.s ?? 1; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = K.ink; ctx.beginPath(); ctx.ellipse(16, 2, 230, 14, 0, 0, TAU); ctx.fill(); ctx.restore();
  shape(ctx, rrect(-220, -74, 440, 74, 18), { fill: K.white, line: 4.5, seed: 160, grain: 0.25, shade: [{ pts: rect(-230, -24, 470, 40), color: K.chrome, alpha: 0.6 }] });
  shape(ctx, rrect(-240, -96, 480, 26, 10), { fill: K.chrome, line: 4, seed: 161, grain: 0.2 });
  shape(ctx, rrect(-110, -60, 220, 46, 8), { fill: K.ink, line: 0, seed: 162, grain: 0.1, off: [3, 3] });
  shape(ctx, ellipse(160, -38, 16, 16, 18), { fill: K.coral, line: 3, seed: 163, grain: 0.1 });
  if (o.readout != null) text(ctx, o.readout, 96, -24, { font: '600 36px Jost', fill: K.paper, align: 'right' });
  ctx.restore();
}

// ---------------------------------------------------------------- the box hand grinder; crank angle a (radians), drawer fill 0..1
export function grinder(ctx, x, y, o = {}) {
  const s = o.s ?? 1, a = o.a ?? 0; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.globalAlpha = 0.18; ctx.fillStyle = K.ink; ctx.beginPath(); ctx.ellipse(18, 2, 190, 14, 0, 0, TAU); ctx.fill(); ctx.restore();
  // the wooden box with its drawer
  shape(ctx, rect(-160, -300, 320, 300), { fill: K.kraft, line: 4.5, seed: 170, grain: 0.45, shade: [{ pts: rect(96, -310, 80, 320), color: K.kraftD, alpha: 0.6 }] });
  shape(ctx, rect(-130, -150, 260, 120), { fill: K.kraftL, line: 4, seed: 171, grain: 0.35 });
  shape(ctx, ellipse(0, -90, 16, 16, 18), { fill: K.mustard, line: 3.4, seed: 172, grain: 0.1 });
  // the window into the drawer: the grounds rise in it
  ctx.save(); ctx.beginPath(); ctx.rect(-112, -138, 80, 92); ctx.clip();
  ctx.fillStyle = K.white; ctx.fillRect(-112, -138, 80, 92);
  if (o.fill > 0) grounds(ctx, -72, -46, 46, 80 * o.fill, 'medium', 175, 1);
  ctx.restore(); ink(ctx, rect(-112, -138, 80, 92), 3.4, { closed: true, seed: 176 });
  // the metal hopper with beans
  shape(ctx, [[-150, -380], [150, -380], [118, -300], [-118, -300]], { fill: K.chrome, line: 4.5, seed: 177, grain: 0.2, shade: [{ pts: [[70, -390], [160, -390], [130, -290], [50, -290]], color: K.chromeD, alpha: 0.5 }] });
  if ((o.beans ?? 1) > 0) beanPile(ctx, 0, -386, 120, 22, Math.round(16 * (o.beans ?? 1)), 20, 180);
  shape(ctx, ellipse(0, -380, 150, 20, 30), { fill: null, line: 4, seed: 179 });
  // shaft and crank: the arm turns in perspective (a flat ellipse), the knob stands up from its end
  shape(ctx, rect(-9, -470, 18, 90), { fill: K.chromeD, line: 3.4, seed: 181, grain: 0.1 });
  const ex = Math.cos(a) * 170, ey = -470 + Math.sin(a) * 34;
  const behind = Math.sin(a) < 0;
  const knob = () => { shape(ctx, rect(ex - 8, ey - 70, 16, 70), { fill: K.chromeD, line: 3, seed: 183, grain: 0.1 }); shape(ctx, ellipse(ex, ey - 86, 26, 30, 20), { fill: K.coral, line: 4, seed: 184, grain: 0.25 }); };
  if (behind) knob();
  ink(ctx, [[0, -470], [ex, ey]], 16, { seed: 185, taper: false, wob: 0.05 }); ink(ctx, [[0, -470], [ex, ey]], 8, { seed: 186, taper: false, color: K.chrome, wob: 0.05 });
  shape(ctx, ellipse(0, -474, 22, 14, 18), { fill: K.mustard, line: 3.4, seed: 187, grain: 0.1 });
  if (!behind) knob();
  ctx.restore();
  return { knob: [x + ex * s, y + (ey - 86) * s] };
}

// ---------------------------------------------------------------- the gooseneck kettle; tilt (radians) about its handle; returns the spout tip
export function kettle(ctx, x, y, o = {}) {
  const s = o.s ?? 1, tilt = o.tilt ?? 0; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(tilt);
  // local origin = where the hand holds the handle; body sits to the left and below
  const BX = -230, BY = 150;
  const spout = spline([[BX - 110, BY - 40], [BX - 190, BY - 70], [BX - 220, BY - 170], [BX - 260, BY - 210], [BX - 310, BY - 214]], false, 8);
  ink(ctx, spout, 30, { seed: 200, taper: false, wob: 0.04 }); ink(ctx, move(spout, 2, 2), 18, { seed: 201, taper: false, wob: 0.04, color: K.chrome });
  const body = spline([[BX - 150, BY + 120], [BX - 158, BY - 30], [BX - 90, BY - 110], [BX + 90, BY - 110], [BX + 158, BY - 30], [BX + 150, BY + 120]], true, 8);
  shape(ctx, body, { fill: K.chrome, line: 4.5, seed: 202, grain: 0.25, shade: [{ pts: [[BX + 60, BY - 130], [BX + 190, BY - 130], [BX + 190, BY + 140], [BX + 70, BY + 140]], color: K.chromeD, alpha: 0.55 }] });
  shape(ctx, rrect(BX - 158, BY + 100, 316, 30, 10), { fill: K.ink, line: 0, seed: 203, grain: 0.1 });
  shape(ctx, ellipse(BX, BY - 112, 70, 16, 24), { fill: K.chromeD, line: 3.6, seed: 204, grain: 0.15 });
  shape(ctx, ellipse(BX, BY - 138, 22, 22, 18), { fill: K.mustard, line: 3.6, seed: 205, grain: 0.15 });
  // handle: a loop from the body's top right to its side; the hand holds its top
  const hdl = spline([[BX + 110, BY - 90], [-40, -10], [10, 40], [0, 120], [BX + 156, BY + 60]], false, 8);
  ink(ctx, hdl, 30, { seed: 206, taper: false, wob: 0.05 }); ink(ctx, move(hdl, 2, 2), 18, { seed: 207, taper: false, color: K.ink, wob: 0.05 });
  // the thermometer: a round dial clipped to the lid, needle at temp
  if (o.temp != null) {
    const tx = BX - 70, ty = BY - 170;
    ink(ctx, [[tx, ty + 30], [tx + 10, ty + 80]], 6, { seed: 208, taper: false, color: K.chromeD });
    shape(ctx, ellipse(tx, ty, 42, 42, 30), { fill: K.white, line: 4, seed: 209, grain: 0.1 });
    for (let i = 0; i <= 6; i++) { const aa = Math.PI * (0.8 + 1.4 * i / 6); ink(ctx, [[tx + Math.cos(aa) * 30, ty + Math.sin(aa) * 30], [tx + Math.cos(aa) * 38, ty + Math.sin(aa) * 38]], 2.4, { seed: 210 + i, taper: false }); }
    const na = Math.PI * (0.8 + 1.4 * clamp((o.temp - 40) / 60)) - tilt;
    ink(ctx, [[tx, ty], [tx + Math.cos(na) * 32, ty + Math.sin(na) * 32]], 4, { seed: 218, color: K.coralD, taper: false });
  }
  ctx.restore();
  const tip = [BX - 310, BY - 214], c = Math.cos(tilt), si = Math.sin(tilt);
  return { tip: [x + (tip[0] * c - tip[1] * si) * s, y + (tip[0] * si + tip[1] * c) * s] };
}

// ---------------------------------------------------------------- a kitchen timer (round dial, minutes)
export function timer(ctx, x, y, r, minutes, o = {}) {
  ink(ctx, [[x, y - r - 30], [x, y - r]], 14, { seed: 230, taper: false, color: K.chromeD });
  shape(ctx, ellipse(x, y - r - 36, 22, 12, 16), { fill: K.coral, line: 3.4, seed: 231, grain: 0.1 });
  shape(ctx, ellipse(x, y, r + 14, r + 14, 40), { fill: K.coral, line: 4.5, seed: 232, grain: 0.3 });
  shape(ctx, ellipse(x, y, r, r, 40), { fill: K.white, line: 3.6, seed: 233, grain: 0.1 });
  for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + i * TAU / 12; ink(ctx, [[x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78], [x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92]], i % 3 ? 2.4 : 4, { seed: 234 + i, taper: false }); }
  // the overrun: the minutes past the usual swept in coral
  const a1 = -Math.PI / 2 + TAU * (minutes / 10), a0 = -Math.PI / 2 + TAU * 0.4;
  if (minutes > 4) { ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = K.coral; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r * 0.74, a0, a1); ctx.closePath(); ctx.fill(); ctx.restore(); }
  ink(ctx, [[x, y], [x + Math.cos(a1) * r * 0.7, y + Math.sin(a1) * r * 0.7]], 6, { seed: 250, taper: true });
  shape(ctx, ellipse(x, y, 9, 9, 12), { fill: K.ink, line: 0, off: [0, 0], grain: 0 });
}

// ---------------------------------------------------------------- an old bag of beans: kraft, folded top, a cobweb and dust
export function bag(ctx, x, y, o = {}) {
  const s = o.s ?? 1; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shape(ctx, [[-110, -300], [110, -300], [124, 0], [-124, 0]], { fill: K.kraft, line: 4.5, seed: 260, grain: 0.5, shade: [{ pts: [[50, -310], [140, -310], [140, 10], [60, 10]], color: K.kraftD, alpha: 0.5 }] });
  shape(ctx, rect(-110, -340, 220, 44), { fill: K.kraftL, line: 4, seed: 261, grain: 0.4 });
  shape(ctx, rrect(-80, -230, 160, 110, 10), { fill: K.white, line: 3.6, seed: 262, grain: 0.2 });
  bean(ctx, 0, -176, 30, 0.5, 263);
  if (o.old) {
    ink(ctx, [[60, -340], [124, -300]], 2, { seed: 264, color: K.white }); ink(ctx, [[80, -340], [124, -270]], 2, { seed: 265, color: K.white });
    ink(ctx, spline([[70, -340], [100, -312], [124, -286]], false, 4), 2, { seed: 266, color: K.white }); ink(ctx, spline([[96, -340], [110, -320], [124, -312]], false, 4), 2, { seed: 267, color: K.white });
    for (let i = 0; i < 14; i++) { ctx.fillStyle = 'rgba(251,246,234,0.7)'; ctx.beginPath(); ctx.arc(-90 + hash(i, 3) * 180, -280 + hash(i, 4) * 270, 2 + hash(i, 5) * 3, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- glove hand (four fingers, one union outline: stroke all, then fill all)
export function hand(ctx, x, y, a, kind = 'grip', side = 1, k = 1) {
  const parts = [], seps = [];
  const E = (cx, cy, rx, ry, rot = 0) => parts.push(ellipse(cx, cy, rx, ry, 18, 0, TAU, rot));
  E(12, 0, 16, 14.5);
  if (kind === 'open') { [-0.62, 0, 0.62].forEach(r => E(12 + Math.cos(r) * 26, Math.sin(r) * 26, 12.5, 5.2, r)); E(4, -16 * side, 10, 5, -1.35 * side); }
  else if (kind === 'point') { E(40, -5 * side, 20, 5); E(26, 5 * side, 7.5, 6.5); E(20, 12 * side, 6.5, 5.5); E(8, -15 * side, 9, 5, -1.0 * side); }
  else { E(27, -8, 7, 7); E(29, 1, 7, 7); E(26, 10, 6.5, 6.5); E(12, -15 * side, 9.5, 5.5, -0.4 * side); seps.push([[22, -3.5], [31, -3.5]], [[22, 5.5], [30, 5.5]]); }
  const P = parts.map(p => xform(p, x, y, a, k));
  ctx.save(); ctx.strokeStyle = K.ink; ctx.lineWidth = 6.5 * k; ctx.lineJoin = 'round';
  for (const p of P) { path(ctx, p); ctx.stroke(); }
  const o = reg(77, 0.6); ctx.fillStyle = K.white;
  for (const p of P) { path(ctx, move(p, o[0] * 0.5, o[1] * 0.5)); ctx.fill(); }
  ctx.lineWidth = 2.4 * k; ctx.lineCap = 'round';
  for (const s2 of seps) { const q = xform(s2, x, y, a, k); ctx.beginPath(); ctx.moveTo(...q[0]); ctx.lineTo(...q[1]); ctx.stroke(); }
  ctx.restore();
}
// an arm from a shoulder (or a frame edge) to a hand position: 2-bone IK, thick ink sleeve with a colour ribbon on top
export function arm(ctx, sh, hd, L1, L2, bend = 1, col = K.shirt, seed = 300) {
  const dx = hd[0] - sh[0], dy = hd[1] - sh[1], d = Math.min(Math.hypot(dx, dy), L1 + L2 - 1), a = Math.atan2(dy, dx);
  const c = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  // bend: +1 / -1 picks a side; 'out' keeps the elbow on the right (away from the body), whatever the hand does
  const E = sg => { const a1 = a - sg * Math.acos(c); return [sh[0] + Math.cos(a1) * L1, sh[1] + Math.sin(a1) * L1]; };
  const el = bend === 'out' ? [E(1), E(-1)].sort((p, q) => q[0] - p[0])[0] : E(bend);
  const P = spline([sh, el, hd], false, 8);
  ink(ctx, P, 40, { seed, taper: false, wob: 0.06 });
  const o = reg(seed, 1); ink(ctx, move(P, o[0] * 0.6, o[1] * 0.6), 28, { seed: seed + 1, taper: false, wob: 0.05, color: col });
  return { el, a2: Math.atan2(hd[1] - el[1], hd[0] - el[0]) };
}

// ---------------------------------------------------------------- the drinker: a held bust; only the eyes, mouth and the cup arm move
// (x, y) = the base of the neck. face: 'neutral' | 'sour' | 'happy' | 'sip'
export function drinker(ctx, x, y, o = {}) {
  const face = o.face || 'neutral', blink = o.blink ?? 0;
  ctx.save(); ctx.translate(x, y);
  // shirt: a trapezoid torso with a collar; the shade is one flat plane
  const torso = spline([[-80, 0], [80, 0], [180, 50], [206, 140], [222, 1000], [-222, 1000], [-206, 140], [-180, 50]], true, 6);
  shape(ctx, torso, { fill: K.shirt, line: 4.5, seed: 400, grain: 0.35, breaks: 0.2, shade: [{ pts: [[110, -20], [300, -20], [300, 1020], [130, 1020]], color: K.shirtD, alpha: 0.45 }] });
  shape(ctx, [[-70, -6], [0, 70], [-40, 100], [-104, 20]], { fill: K.white, line: 3.8, seed: 401, grain: 0.2 });
  shape(ctx, [[70, -6], [0, 70], [40, 100], [104, 20]], { fill: K.white, line: 3.8, seed: 402, grain: 0.2 });
  for (let i = 0; i < 3; i++) shape(ctx, ellipse(0, 160 + i * 110, 9, 9, 12), { fill: K.white, line: 2.6, seed: 403 + i, grain: 0 });
  ctx.save(); ctx.scale(1.22, 1.22);
  // neck and head: one egg; the nose is part of the outline (a hook on the right side of the face)
  shape(ctx, rect(-30, -100, 60, 110), { fill: K.skin, line: 4, seed: 410, grain: 0.15, shade: [{ pts: rect(-34, -100, 68, 50), color: K.skinD, alpha: 0.6 }] });
  const head = [...spline([[16, -112], [6, -170], [-30, -230], [-100, -236], [-150, -180], [-150, -80], [-110, -30], [-40, -10], [20, -20], [52, -56], [58, -84]], false, 6), [86, -100], [44, -116]];
  ctx.save(); ctx.translate(40, -60); shape(ctx, head, { fill: K.skin, line: 4.5, seed: 411, grain: 0.15, breaks: 0.15 }); ctx.restore();
  // hair: a flat-top with a forelock
  shape(ctx, spline([[-120, -290], [-60, -320], [40, -316], [74, -284], [56, -240], [10, -238], [-40, -250], [-96, -236], [-122, -200]], true, 6), { fill: K.hair, line: 0, seed: 412, grain: 0.3 });
  shape(ctx, ellipse(-104, -156, 20, 28, 16), { fill: K.skin, line: 4, seed: 413, grain: 0.1 });
  // eyes, brows, mouth
  const ey = -184, ex = [-34, 40];
  if (face === 'sour') {
    for (const [x0, d] of [[ex[0], 1], [ex[1], -1]]) ink(ctx, [[x0 - 16 * d, ey - 12], [x0 + 12 * d, ey], [x0 - 16 * d, ey + 12]], 5.5, { seed: 420 + x0, taper: false });
    ink(ctx, [[-56, -224], [-14, -212]], 5, { seed: 424 }); ink(ctx, [[20, -212], [62, -224]], 5, { seed: 425 });
    shape(ctx, ellipse(16, -112, 13, 11, 14), { fill: K.coffeeD, line: 4, seed: 426, grain: 0 });
    for (const [x0, y0] of [[-118, -260], [96, -258]]) ink(ctx, [[x0, y0], [x0 + Math.sign(x0) * 20, y0 - 22]], 4.5, { seed: 427 + x0 });
  } else if (face === 'happy') {
    for (const x0 of ex) ink(ctx, ellipse(x0, ey + 6, 16, 12, 14, Math.PI * 1.1, Math.PI * 1.9), 5.5, { seed: 430 + x0 });
    shape(ctx, ellipse(16, -122, 40, 26, 24, 0, Math.PI), { fill: K.coralD, line: 4, seed: 432, grain: 0.1 });
    for (const x0 of [-66, 84]) { ctx.save(); ctx.globalAlpha = 0.5; shape(ctx, ellipse(x0, -140, 18, 10, 14), { fill: K.coral, line: 0, off: [0, 0], grain: 0 }); ctx.restore(); }
  } else {
    for (const x0 of ex) { if (blink > 0.5) ink(ctx, [[x0 - 12, ey], [x0 + 12, ey]], 5, { seed: 440 + x0, taper: false }); else shape(ctx, ellipse(x0 + 4, ey, 10, 14, 14), { fill: K.ink, line: 0, off: [0, 0], grain: 0 }); }
    ink(ctx, [[-50, -216], [-16, -218]], 4.5, { seed: 444 }); ink(ctx, [[24, -218], [58, -214]], 4.5, { seed: 445 });
    if (face === 'sip') shape(ctx, ellipse(16, -116, 10, 8, 12), { fill: K.coffeeD, line: 3.6, seed: 446, grain: 0 });
    else ink(ctx, ellipse(16, -128, 22, 10, 14, 0.2, Math.PI - 0.2), 4.5, { seed: 447 });
  }
  ctx.restore();
  ctx.restore();
}
