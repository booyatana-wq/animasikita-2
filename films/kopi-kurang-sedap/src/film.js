// "Kopi Kurang Sedap": Swiss Motion Graphics, 1080x1920. The picture is a pure function of time: draw(g, t).
// The grid means something: a 3x3 taste map, extraction up (bitter) / down (sour), strength left (flat) / right (strong), the centre "sedap".
// Only the coffee dot is orange: it is the exception (linear, unsnapped, off grid) until the recipe's three rules snap it home.
// Every cue is taken from the voice timeline (vo.js: line starts and per-word times), so the picture follows the voice.
import { E, seg, lerp, clamp } from './ease.js';
import { VO, DUR as VDUR } from './vo.js';

export const W = 1080, H = 1920, DUR = VDUR;
const PAGE = '#F2F0EA', PAPER = '#FFFFFF', INK = '#141414', SIG = '#FF5A00', G1 = '#E4E1DA', G2 = '#C4C0B8', G3 = '#8C877E';
const M = 72, colX = i => M + 160 * i;                             // 6 columns of 136 px, 24 px gutters
const MAP = { x: M, y: 1040, s: 816, cell: 264, gut: 12 };          // the artifact: 3 x 3 modules of 264 px
const cell = (c, r) => ({ x: MAP.x + c * (MAP.cell + MAP.gut), y: MAP.y + r * (MAP.cell + MAP.gut), w: MAP.cell, h: MAP.cell });
const cellC = (c, r) => ({ x: MAP.x + c * (MAP.cell + MAP.gut) + MAP.cell / 2, y: MAP.y + r * (MAP.cell + MAP.gut) + MAP.cell / 2 });
const font = (w, s) => `${w} ${s}px Inter`;
const BEAT = .5, E8 = .25;
const NUM = { x: colX(0), base: 500, size: 320 }, TITLE = { x: colX(3), base: 500, maxW: 1008 - colX(3) }, DESC = { base: 566 };
const NOTE_Y = 640, SUB = { x: M, y: 752, w: 936, size: 44, lh: 54 };

const V = Object.fromEntries(VO.map(v => [v.id, v]));
const w = (id, i) => V[id].words[Math.min(i, V[id].words.length - 1)];   // the time a subtitle word appears

// ── the score of the picture: every time in one place ──
const t0 = id => V[id].t0, t1 = id => V[id].t1;
export const T = {
  pull: [0.9, 3.0], hookTitle: 3.0, seed: 3.5, mods: [4.0, 4.25, 4.5],
  lab: { pahit: w('v2', 6), asam: w('v2', 8), hambar: w('v2', 10), rest: 5.25 }, axes: 5.0,
  dotIn: t1('v2') + .12, hookCut: t1('v2') + .06,
  s1: { page: t0('v3') - .1, title: w('v3', 2), glide: [t0('v3'), t0('v3') + 1.4], push: [t0('v3') + 1.15, t0('v3') + 2.65], desc: t0('v4'), notes: [t0('v4') + .25, t0('v4') + .5], cut: t0('v5') - .6 },
  s2: { page: t0('v5') - .1, title: w('v5', 2), glide: [t0('v5'), t0('v5') + 1.6], pause: [t0('v5') + .55, t0('v5') + .85], push: [t0('v5') + 1.6, t0('v5') + 3.35], desc: w('v5', 6), notes: [w('v5', 6) + .25, w('v5', 6) + .5], cut: t0('v6') - .6 },
  s3: { page: t0('v6') - .1, title: w('v6', 2), glide: [t0('v6'), t0('v6') + 1.3], push: [t0('v6') + 1.05, t0('v6') + 2.3], desc: w('v6', 3), notes: [w('v6', 3) + .25, w('v6', 3) + .5], cut: t1('v6') + .1 },
  rec: { page: t0('v7') - .2, title: t0('v7') + .1, desc: w('v7', 2), rules: [w('v8', 0), w('v8', 7), w('v8', 12)] },
  merge: t1('v8') + .1,
};
Object.assign(T, { cutCells: T.merge + .5, push: [T.merge + 1.25, T.merge + 2.25], word: T.merge + 2.25 });
const DOT = [ // [t, col, row]: positions in cell units (0..2), with the glide times between them
  { t: T.dotIn, c: 2.6, r: -.6 }, { t: T.s1.glide[0], c: 2.6, r: -.6 }, { t: T.s1.glide[1], c: 1, r: 2 },
  { t: T.s2.glide[0], c: 1, r: 2 }, { t: T.s2.pause[0], c: 1.05, r: 1.1 }, { t: T.s2.pause[1], c: 1.05, r: 1.1 }, { t: T.s2.glide[1], c: 1, r: 0 },
  { t: T.s3.glide[0], c: 1, r: 0 }, { t: T.s3.glide[1], c: 0, r: 1 },
];
const RULE_STEPS = [{ c: .42, r: 1.32 }, { c: .74, r: .82 }, { c: 1, r: 1 }];   // the recipe snaps the dot home, one rule at a time

// ── text with measured boxes, clip reveals and knife cuts ──
let G = null, COLLECT = null, CAM = { cx: W / 2, cy: H / 2, s: 1 };
let CLIPY = 0;                                                      // the map viewport's top edge while it pushes in (screen px)
function report(id, text, x0, y0, x1, y1, pass = false, screen = false) {
  if (!COLLECT) return;
  const m = G.getTransform(), tp = (x, y) => { const p = m.transformPoint(new DOMPoint(x, y)); return { x: p.x, y: p.y }; };
  const a = screen ? { x: x0, y: y0 } : tp(x0, y0), b = screen ? { x: x1, y: y1 } : tp(x1, y1);
  if (a.y < CLIPY) return;
  COLLECT.push({ id, text, x0: a.x, y0: a.y, x1: b.x, y1: b.y, ...(pass ? { pass: true } : {}) });
}
function setFont(wt, size) { G.font = font(wt, size); G.letterSpacing = size >= 90 ? `${-0.02 * size}px` : '0px'; }
// a word or phrase rising out of a clip rect from below its baseline (in), leaving upward (out); knife: [t0] cut line then collapse
function phrase(id, text, x, base, size, { wt = 700, col = INK, tin, tout = 1e9, knife = null, maxW = 0, pass = false, dur = E8 } = {}, t) {
  if (t < tin - .01) return;
  setFont(wt, size); let s = size;
  if (maxW) { while (G.measureText(text).width > maxW && s > 20) { s -= 2; setFont(wt, s); } }
  const m = G.measureText(text), asc = s * .78, desc = s * .24, x0 = x - (m.actualBoundingBoxLeft || 0) * 0;
  const pin = E(seg(t, tin, tin + dur)), pout = E(seg(t, tout, tout + dur));
  if (pout >= 1) return;
  let sy = 1, knifeP = 0;
  if (knife != null) { if (t >= knife + 2 * E8) return; knifeP = seg(t, knife, knife + E8); sy = 1 - E(seg(t, knife + E8, knife + 2 * E8)); }
  const top = base - asc - 4, h = asc + desc + 8;
  G.save(); G.beginPath(); G.rect(x0 - 4, top, m.width + 12, h); G.clip();
  const mid = base - asc / 2;
  G.translate(0, mid); G.scale(1, Math.max(.001, sy)); G.translate(0, -mid);
  G.fillStyle = col; G.fillText(text, x0, base + (1 - pin) * h - pout * h);
  G.restore();
  if (knife != null && t >= knife && t < knife + 2 * E8) {        // the blade: a thin line across, along the midline
    G.fillStyle = INK; G.fillRect(x0 - 8, mid - 1.5, (m.width + 16) * (knifeP), 3);
  }
  if (pin >= .999 && pout === 0 && (knife == null || t < knife)) report(id, text, x0, top + 4, x0 + m.width, base + desc, pass);
  return { w: m.width, s };
}
// the big numeral: climbs in eased steps, one module at a time
function numeral(id, text, tin, t, { knife = null, x = NUM.x, base = NUM.base, size = NUM.size } = {}) {
  if (t < tin) return;
  setFont(800, size); const m = G.measureText(text), ox = x - m.actualBoundingBoxLeft + (m.actualBoundingBoxLeft > 0 ? 0 : 0);
  const k = 4, p = seg(t, tin, tin + 4 * E8) * k, i = Math.min(k, Math.floor(p)), climb = i >= k ? 1 : (i + E(p - i)) / k;
  let sy = 1, kp = 0;
  if (knife != null) { if (t >= knife + 2 * E8) return; kp = seg(t, knife, knife + E8); sy = 1 - E(seg(t, knife + E8, knife + 2 * E8)); }
  const asc = m.actualBoundingBoxAscent, top = base - asc, mid = base - asc / 2;
  G.save(); G.beginPath(); G.rect(x - 10, top - 6, m.width + 30, asc + 12); G.clip();
  G.translate(0, mid); G.scale(1, Math.max(.001, sy)); G.translate(0, -mid);
  G.fillStyle = INK; G.fillText(text, x - m.actualBoundingBoxLeft, base + (1 - climb) * (asc + 12));
  G.restore();
  if (knife != null && t >= knife && t < knife + 2 * E8) { G.fillStyle = INK; G.fillRect(x - 10, mid - 2, (m.width + 30) * kp, 4); }
  if (climb >= 1 && (knife == null || t < knife)) report(id, text, x, top, x + m.width, base);
  return m;
}
function hairline(x0, y0, x1, y1, t0, t, col = INK, wdt = 1, knife = null) {   // a rule growing along its length (linear)
  if (t < t0) return; const p = seg(t, t0, t0 + 2 * E8); if (knife != null && t >= knife + E8) return;
  G.fillStyle = col;
  if (y0 === y1) G.fillRect(x0, y0 - wdt / 2, (x1 - x0) * p, wdt); else G.fillRect(x0 - wdt / 2, y0, wdt, (y1 - y0) * p);
}

// ── subtitles: part of the layout, a museum label; each word clip-revealed at its spoken time ──
let SUBS = [], SHOW = true;
export const hideSubs = () => { SHOW = false; };
export function setup(g) {
  G = g; g.textBaseline = 'alphabetic';
  SUBS = VO.map((v, i) => {
    setFont(600, SUB.size); const words = v.zh.split(' '), lines = []; let cur = [], k = 0;
    for (const wd of words) { const test = [...cur.map(o => o.w), wd].join(' '); if (cur.length && G.measureText(test).width > SUB.w) { lines.push(cur); cur = []; } cur.push({ w: wd, t: v.words[k++] ?? v.t0 }); }
    if (cur.length) lines.push(cur);
    const next = VO[i + 1];
    return { ...v, lines, end: next ? next.t0 - .02 : DUR, lead: { hook: 'NARASI', peta: 'PETA RASA', asam: '01 · ASAM', pahit: '02 · PAHIT', hambar: '03 · HAMBAR', resep: 'RESEP TETAP', akhir: 'SELAMAT MENYEDUH' }[v.scene] };
  });
}
function subtitles(t) {
  if (!SHOW) return;
  const s = SUBS.find(o => t >= o.t0 - .12 && t < o.end); if (!s) return;
  G.save(); G.setTransform(1, 0, 0, 1, 0, 0);
  if (t < T.pull[1] + .1) {   // while the giant numeral sweeps through, the label sits on its own page-coloured plate
    G.fillStyle = PAGE; G.fillRect(SUB.x - 16, SUB.y - 36, SUB.w + 32, 56 + s.lines.length * SUB.lh + 8);
  }
  setFont(600, 19); G.fillStyle = G3; G.letterSpacing = '2px'; G.fillText(s.lead, SUB.x, SUB.y); G.letterSpacing = '0px';
  setFont(600, SUB.size); const out = E(seg(t, s.end - .14, s.end));
  s.lines.forEach((ln, li) => {
    let x = SUB.x; const base = SUB.y + 56 + li * SUB.lh;
    for (const o of ln) {
      const ww = G.measureText(o.w).width, p = E(seg(t, o.t - .06, o.t + .12));
      if (p > 0) { G.save(); G.beginPath(); G.rect(x - 2, base - SUB.size, ww + 6, SUB.lh); G.clip(); G.fillStyle = INK; G.fillText(o.w, x, base + (1 - p) * SUB.lh - out * SUB.lh); G.restore(); }
      x += ww + G.measureText(' ').width;
    }
  });
  G.restore();
}

// ── the camera: a 2D matrix (centre, scale), moved only with the precise ease, landing on beats ──
function camera(t) {
  let cx = W / 2, cy = H / 2, s = 1;
  // hook: the giant 3 pulls out in four eased steps to become the numeral of the page
  if (t < T.pull[1]) {
    setFont(800, NUM.size); const m = G.measureText('3'), gx = NUM.x + m.width / 2, gy = NUM.base - m.actualBoundingBoxAscent / 2;
    const k = 4, p = seg(t, T.pull[0], T.pull[1]) * k, i = Math.min(k, Math.floor(p)), u = i >= k ? 1 : (i + E(p - i)) / k;
    s = Math.exp(lerp(Math.log(6.2), 0, u)); cx = lerp(gx, W / 2, u); cy = lerp(gy, H / 2, u);
  }
  // the end: push into the orange module until it fills the width, landing in the lower frame under the label
  const e = E(seg(t, T.push[0], T.push[1]));
  if (e > 0) { const cc = cellC(1, 1), S1 = 3.55; s = Math.exp(lerp(0, Math.log(S1), e)); cx = lerp(cx, cc.x, e); cy = lerp(cy, cc.y - 430 / S1, e); }
  return { cx, cy, s };
}
// each sign: the map alone pushes into the module where the coffee landed (a viewport in the lower half; the page above stays put)
function mapCam(t) {
  for (const [sg, c, r] of [[T.s1, 1, 2], [T.s2, 1, 0], [T.s3, 0, 1]]) {
    const k = E(seg(t, sg.push[0], sg.push[0] + BEAT)) - E(seg(t, sg.push[1], sg.push[1] + BEAT));
    if (k > 0) { const cc = cellC(c, r), s = 1 + .45 * k, tx = lerp(cc.x, 540, .5 * k), ty = lerp(cc.y, 1440, .5 * k); return { k, s, e: tx - cc.x * s, f: ty - cc.y * s }; }
  }
  return null;
}

// ── the coffee dot: linear between positions (the exception), eased snaps once the recipe takes over ──
function dotAt(t) {
  let p = DOT[0];
  for (let i = 0; i < DOT.length - 1; i++) { const a = DOT[i], b = DOT[i + 1]; if (t >= a.t && t < b.t) { const u = seg(t, a.t, b.t); p = { c: lerp(a.c, b.c, u), r: lerp(a.r, b.r, u) }; break; } if (t >= b.t) p = b; }
  let ongrid = false;
  T.rec.rules.forEach((rt, k) => { if (t >= rt) { const from = k ? RULE_STEPS[k - 1] : DOT[DOT.length - 1], to = RULE_STEPS[k], u = E(seg(t, rt + .1, rt + .1 + BEAT)); p = { c: lerp(from.c, to.c, u), r: lerp(from.r, to.r, u) }; if (k === 2 && u >= 1) ongrid = true; } });
  const x = MAP.x + p.c * (MAP.cell + MAP.gut) + MAP.cell / 2, y = MAP.y + p.r * (MAP.cell + MAP.gut) + MAP.cell / 2;
  return { x, y, c: p.c, r: p.r, ongrid };
}
const inCell = (d, c, r) => Math.abs(d.c - c) < .08 && Math.abs(d.r - r) < .08;

// ── the frame ──
export function draw(g, t, collect = null) {
  G = g; COLLECT = collect; g.textBaseline = 'alphabetic'; CAM = camera(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PAGE; g.fillRect(0, 0, W, H);
  g.setTransform(CAM.s, 0, 0, CAM.s, W / 2 - CAM.cx * CAM.s, H / 2 - CAM.cy * CAM.s);
  const endCut = T.cutCells;

  // secondary voice: column guides in the lightest grey
  if (t < endCut) { g.fillStyle = G1; for (let i = 0; i <= 6; i++) { const x = i < 6 ? colX(i) : 1008; g.fillRect(x, 72, 1, H - 144); } }

  // header: a caption row with a rule above, technical notes on the right
  hairline(M, 72, 1008, 72, 0, t, INK, 2, endCut);
  phrase('hdr', 'kopi kurang sedap', M, 108, 22, { wt: 600, tin: .1, knife: endCut }, t);
  phrase('hdr2', 'peta rasa · 3 × 3 modul', colX(3), 108, 22, { wt: 500, col: G3, tin: .1, knife: endCut }, t);
  if (t < endCut) { const bar = Math.min(23, Math.floor(t / 2) + 1); setFont(500, 22); g.fillStyle = G3; const s = `bar ${String(bar).padStart(2, '0')}/23`; g.fillText(s, 1008 - g.measureText(s).width, 108); report('bar', s, 1008 - g.measureText(s).width, 88, 1008, 112, true); }

  // ── programme page (top) ──
  // hook + map: 3 / tanda kopi kurang sedap
  numeral('n3', '3', 0, t, { knife: T.hookCut });
  phrase('h1', 'tanda kopi', TITLE.x, 404, 80, { tin: T.hookTitle, knife: T.hookCut }, t);
  phrase('h2', 'kurang sedap', TITLE.x, 496, 80, { tin: T.hookTitle + E8, knife: T.hookCut, maxW: TITLE.maxW }, t);
  phrase('h3', 'dan satu kebiasaan', TITLE.x, DESC.base, 30, { wt: 500, col: G3, tin: T.hookTitle + 2 * E8, knife: T.hookCut }, t);
  const SIGNS = [['01', 'asam', 'kurang terseduh', ['gilingan terlalu kasar', 'air kurang panas'], T.s1, 's1'],
    ['02', 'pahit', 'terlalu terseduh', ['seduh terlalu lama', 'gilingan terlalu halus'], T.s2, 's2'],
    ['03', 'hambar', 'terlalu encer', ['kopi terlalu sedikit', 'biji sudah lama'], T.s3, 's3']];
  for (const [n, title, desc, notes, S, id] of SIGNS) {
    numeral(id + 'n', n, S.page, t, { knife: S.cut });
    phrase(id + 't', title, TITLE.x, TITLE.base, 116, { tin: S.title, knife: S.cut, maxW: TITLE.maxW }, t);
    phrase(id + 'd', desc, TITLE.x, DESC.base, 30, { wt: 500, col: G3, tin: S.desc, knife: S.cut }, t);
    hairline(M, NOTE_Y - 34, 1008, NOTE_Y - 34, S.desc, t, INK, 1, S.cut);
    notes.forEach((nt, k) => phrase(id + 'c' + k, nt, colX(k * 3), NOTE_Y, 24, { wt: 600, tin: S.notes[k], knife: S.cut }, t));
  }
  // the habit: 1 / resep tetap, then three rules in a caption row
  const RC = T.rec;
  numeral('rn', '1', RC.page, t);
  phrase('rt', 'resep tetap', TITLE.x, TITLE.base, 116, { tin: RC.title, maxW: TITLE.maxW }, t);
  phrase('rd', 'satu kebiasaan, setiap seduh', TITLE.x, DESC.base, 30, { wt: 500, col: G3, tin: RC.desc, maxW: TITLE.maxW }, t);
  hairline(M, NOTE_Y - 34, 1008, NOTE_Y - 34, RC.rules[0] - E8, t);
  [['1 : 15', 'kopi : air (gram)'], ['92–96 °C', 'air segar, baru mendidih'], ['≤ 4 minggu', 'giling segar']].forEach(([v, l], k) => {
    phrase('rv' + k, v, colX(k * 2), NOTE_Y + 20, 50, { wt: 800, tin: RC.rules[k], maxW: 296 }, t);
    phrase('rl' + k, l, colX(k * 2), NOTE_Y + 56, 21, { wt: 500, col: G3, tin: RC.rules[k] + E8, maxW: 300 }, t);
  });

  // ── the artifact (bottom): the taste map ──
  const dot = t >= T.dotIn ? dotAt(t) : null, mc = mapCam(t);
  g.save();
  if (mc) { const m = g.getTransform(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(0, 940, W, H - 940); g.clip(); g.setTransform(m); g.transform(mc.s, 0, 0, mc.s, mc.e, mc.f); CLIPY = 940; }
  // the seed: one point, then modules wipe in, nearest the centre first
  if (t >= T.seed && t < T.mods[0] + E8) { const c = cellC(1, 1), k = E(seg(t, T.seed, T.seed + E8)); g.fillStyle = INK; g.beginPath(); g.arc(c.x, c.y, 7 * k, 0, 7); g.fill(); }
  const ring = (c, r) => (c === 1 && r === 1 ? 0 : c === 1 || r === 1 ? 1 : 2);
  const order = [0, 1, 2], cellsCut = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const d = ring(c, r), t0 = T.mods[d], q = cell(c, r);
    if (t < t0) continue;
    const kc = c === 1 && r === 1 ? null : endCut + (d - 1) * E8;           // at the end every module but the centre is cut, ripple outward
    if (kc != null && t >= kc + 2 * E8) continue;
    const wp = E(seg(t, t0, t0 + E8)); let sy = 1;
    if (kc != null && t >= kc + E8) sy = 1 - E(seg(t, kc + E8, kc + 2 * E8));
    g.save(); g.translate(0, q.y + q.h / 2); g.scale(1, Math.max(.001, sy)); g.translate(0, -(q.y + q.h / 2));
    g.fillStyle = PAPER; g.fillRect(q.x, q.y, q.w, q.h * wp);                // paper appears by a wipe
    // a trouble module turns to ink while the coffee sits in it (wipe down), and is cut away when it leaves
    const zone = { '1,2': 's1', '1,0': 's2', '0,1': 's3' }[`${c},${r}`];
    if (zone) {
      const S = T[zone], arrive = S.glide[1], leave = zone === 's1' ? T.s2.glide[0] : zone === 's2' ? T.s3.glide[0] : T.rec.rules[0];
      if (t >= arrive && t < leave + 2 * E8) {
        const fin = E(seg(t, arrive, arrive + E8)), cut = seg(t, leave + E8, leave + 2 * E8);
        g.save(); g.translate(0, q.y + q.h / 2); g.scale(1, 1 - E(cut)); g.translate(0, -(q.y + q.h / 2));
        g.fillStyle = INK; g.fillRect(q.x, q.y, q.w, q.h * fin); g.restore();
        if (t >= leave && t < leave + E8) { g.fillStyle = INK; g.fillRect(q.x - 6, q.y + q.h / 2 - 1.5, (q.w + 12) * seg(t, leave, leave + E8), 3); }
      }
      // the zone's name inside the module: white on ink while active, grey otherwise; cut by the recipe's rules
      const name = { s1: 'asam', s2: 'pahit', s3: 'hambar' }[zone], ruleK = { s3: 0, s2: 1, s1: 2 }[zone];
      const act = t >= arrive && t < leave;
      phrase('z' + zone, name, q.x + 20, q.y + q.h - 24, 40, { wt: 700, col: act ? PAPER : G2, tin: T.lab[name], knife: T.rec.rules[ruleK] + E8, pass: true }, t);
    }
    if (c === 1 && r === 1) {   // the centre: "sedap", outlined; at the end the coffee fills it
      const mg = E(seg(t, T.merge, T.merge + 2 * BEAT));
      if (t >= T.lab.rest) { g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(q.x + 1.5, q.y + 1.5, q.w - 3, q.h - 3); }
      if (mg > 0) { g.save(); g.beginPath(); g.rect(q.x, q.y, q.w, q.h); g.clip(); g.fillStyle = SIG; g.beginPath(); g.arc(q.x + q.w / 2, q.y + q.h / 2, lerp(30, q.w * .75, mg), 0, 7); g.fill(); g.restore(); }
      if (t < T.word) phrase('zc', 'sedap', q.x + 20, q.y + q.h - 24, 40, { wt: 700, col: mg > .5 ? INK : G3, tin: T.lab.rest, tout: T.word - E8, pass: true }, t);
      if (t >= T.word) phrase('end', 'sedap.', q.x + 18, q.y + q.h - 22, 62, { wt: 800, col: INK, tin: T.word }, t);
    }
    g.restore();
  }
  // labels: columns above, rows on the right; arrows name the axes
  [['hambar', 0], ['pas', 1], ['pekat', 2]].forEach(([s, c]) => phrase('col' + c, s, cell(c, 0).x, MAP.y - 18, 22, { wt: 600, col: c === 0 ? INK : G3, tin: c === 0 ? T.lab.hambar : T.lab.rest, knife: endCut }, t));
  [['pahit', 0], ['pas', 1], ['asam', 2]].forEach(([s, r]) => phrase('row' + r, s, 912, cell(0, r).y + 32, 22, { wt: 600, col: r === 1 ? G3 : INK, tin: r === 0 ? T.lab.pahit : r === 2 ? T.lab.asam : T.lab.rest, knife: endCut }, t));
  phrase('ax1', '↑ ekstraksi', 912, MAP.y + MAP.s + 2, 19, { wt: 500, col: G3, tin: T.axes, knife: endCut }, t);
  phrase('ax2', 'kekuatan →', colX(3) + 56, MAP.y - 50, 19, { wt: 500, col: G3, tin: T.axes, knife: endCut }, t);
  hairline(MAP.x, MAP.y - 8, MAP.x + MAP.s, MAP.y - 8, T.axes, t, INK, 1, endCut);

  // the coffee: an orange dot, the one thing off the grid, with its coordinate readout
  if (dot && t < T.merge + 2 * BEAT) {
    const drop = seg(t, T.dotIn, T.dotIn + E8), y = lerp(dot.y - 120, dot.y, drop);
    g.fillStyle = SIG; g.beginPath(); g.arc(dot.x, y, 30, 0, 7); g.fill();
    if (t < T.merge) {
      const f = v => { const s = v.toFixed(1); return s === '-0.0' ? '0.0' : s.replace('-', '−'); };
      const s = `${f(dot.c - 1)} / ${f(1 - dot.r)} · ${dot.ongrid ? 'on grid' : 'off grid'}`;
      setFont(600, 17); g.fillStyle = SIG; const rx = dot.x + 30 - g.measureText(s).width;
      g.fillText(s, rx, y - 44); report('readout', s, rx, y - 58, dot.x + 30, y - 40, true);
    }
  }
  g.restore(); CLIPY = 0;
  // the closing caption: the recipe, set once more in the header row (screen space, under the end push)
  if (t >= T.push[0]) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = INK; g.fillRect(M, 72, 936 * E(seg(t, T.push[0], T.push[0] + 2 * E8)), 2);
    phrase('fin', '1 : 15 · air segar · biji segar', M, 108, 22, { wt: 600, tin: T.push[0] }, t);
    phrase('fin2', 'kopi kurang sedap', colX(4), 108, 22, { wt: 500, col: G3, tin: T.push[0] }, t);
    g.restore();
  }

  subtitles(t);
}

// ── sound and cue events (events.mjs exports them for the foley) ──
export function events() {
  const ev = [], A = (t, type, o = {}) => ev.push({ t: Math.round(t * 1000) / 1000, type, ...o });
  [1.0, 1.5, 2.0, 2.5].forEach(t => A(t, 'swish', { d: .3, g: .5 })); A(T.pull[1], 'thunk');
  A(T.hookTitle, 'clack'); A(T.hookTitle + E8, 'clack');
  A(T.seed, 'tick'); T.mods.forEach((t, i) => A(t, 'block', { n: [1, 4, 4][i] }));
  Object.values(T.lab).forEach(t => A(t, 'clack', { g: .7 })); A(T.axes, 'rule');
  A(T.hookCut, 'knife', { short: 1 }); A(T.dotIn + E8, 'thump');
  for (const S of [T.s1, T.s2, T.s3]) {
    A(S.page, 'thunk'); A(S.title, 'clack'); A(S.glide[0], 'glide', { d: S.glide[1] - S.glide[0] }); A(S.glide[1], 'thump');
    A(S.push[0], 'swish', { d: .5 }); A(S.push[1], 'swish', { d: .5, g: .6 }); A(S.desc, 'rule'); S.notes.forEach(t => A(t, 'clack', { g: .7 })); A(S.cut, 'knife', { short: 1 });
  }
  A(T.rec.page, 'thunk'); A(T.rec.title, 'clack');
  T.rec.rules.forEach(t => { A(t, 'stamp'); A(t + .1, 'block'); A(t + E8, 'knife', { short: 1, g: .7 }); });
  A(T.merge, 'thump', { big: 1 }); A(T.cutCells, 'knife'); A(T.cutCells + E8, 'knife', { short: 1 });
  A(T.push[0], 'swish', { d: 1.0 }); A(T.word, 'stamp');
  // marks for the score (the mix ignores them): where the music cuts, returns and resolves
  const MK = (t, name) => A(t, 'mark', { name });
  MK(T.mods[0], 'grid'); MK(T.dotIn, 'dot'); [T.s1, T.s2, T.s3].forEach((S, i) => { MK(S.page, 'sign' + i); MK(S.glide[1], 'land' + i); });
  MK(T.s3.cut, 'stop'); MK(T.rec.page, 'rec'); T.rec.rules.forEach((t, i) => MK(t, 'rule' + i)); MK(T.merge, 'merge'); MK(T.cutCells, 'cut'); MK(T.word, 'word');
  return ev.sort((a, b) => a.t - b.t);
}
