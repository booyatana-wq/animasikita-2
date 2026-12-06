// KafeKita: one take over a dotted paper mat on an oak desk, in 1080x1920. One coffee takes the old road (a queue that never moves,
// a waiter who walks past) and then the new one: a QR tent card slams onto table 7, the phone scans, the menu rises, the order runs to the kitchen,
// and the cup comes back. The voice-over clock is in vo.js; every action below is cued to it.
import * as THREE from 'three';
import { card, pill, rbox } from './world.js';
import { makeMonster } from './voxel.js';
import * as K from './cards.js';
import { clamp, lerp, seg, ss, eo, ei, eio, back, hash, V, arc, pop, beatBounce, squash, hops } from './anim.js';
import { VO, DUR as VDUR } from './vo.js';

export const DUR = VDUR;
export const END = { credit: 1e9 };       // no sign-off in a user's film
export const GLYPHS = '';
export { VO };
const C = K.COL, TOP = .005, YAX = V(0, 1, 0);

// ── timeline (film seconds, cued to the voice) ──
export const T = {
  clockFast: [0.0, 2.9], whip1: 3.4, heroPop: 3.55, waiter: [3.75, 6.05], bang: 5.0, slump: 6.2, hush: [6.3, 7.0],
  slam: 7.0, scan: [10.0, 10.9], nfc: [11.7, 12.1, 12.5], menu: 14.0, sel: [15.4, 15.8], pay: 16.6, paid: 16.8,
  route1: [9.6, 10.3], route2: [18.2, 18.9], run: 18.7, bellFly: [19.6, 20.3], taps: [20.35, 20.6], row12: 20.45, cookPop: 20.2,
  cupPop: 22.5, proc: 21.6, ready: 23.4, row13: 24.4, row14: 25.4, cupHop: [26.15, 26.65, 27.15, 27.65, 28.2], cupLand: 28.2, glad: 28.3,
  finale: 30.8, stop: 32.9, title: [33.65, 33.9],
};
// every glyph the page draws is Latin: nothing to preload

// ── the desk (z runs from the front of the desk, +z, towards the kitchen, -z) ──
export const MAT = [2.4, 3.0];
export const CARDS = {
  queue: { c: V(-.5, 0, .74), w: .44, h: .34, yaw: .07 },
  table: { c: V(.14, 0, .74), w: .52, h: .4, yaw: -.03 },
  phone: { c: V(.2, 0, -.22), w: .3, h: .56, yaw: .04 },
  kitchen: { c: V(.14, 0, -.95), w: .56, h: .4, yaw: -.02 },
};
export const at = (n, u, v, y = TOP) => { const d = CARDS[n]; return V(u / 1000 - d.w / 2, y, v / 1000 - d.h / 2).applyAxisAngle(YAX, d.yaw).add(d.c); };

// ── pixel art ──
const toArt = (rows, pal) => { const cells = []; rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') cells.push([i, j, pal[ch]]); })); return { w: rows[0].length, h: rows.length, cells }; };
// a person, 11 x 14 pixels: hair, skin, eyes (pure black), shirt, trousers, shoes. Arms can be up (a wave); a cook gets a hat.
function person(pal, o = {}) {
  const g = [
    '...hhhhh...', '..hhhhhhh..', '..hsssssh..', '..hsksksh..', '..sssssss..', '...sssss...', '....sss....',
    '.ooooooooo.', '.ooooooooo.', '.ooooooooo.', 'sooooooooos', '..ppp.ppp..', '..ppp.ppp..', '..ddd.ddd..',
  ].map(r => [...r]);
  if (o.smile) g[5][5] = 'm';
  if (o.sad) { g[5][4] = 'm'; g[5][5] = 'm'; g[5][6] = 'm'; g[4][4] = 's'; }
  if (o.hat) { g[0] = [...'...wwwww...']; g[1] = [...'..wwwwwww..']; }
  if (o.armUp) { g[10][10] = '.'; g[3][10] = 's'; for (let j = 4; j <= 9; j++) g[j][10] = 'o'; }
  return toArt(g.map(r => r.join('')), { h: pal.h, s: pal.s, k: '#0d0d0d', m: '#c0524a', o: pal.o, p: pal.p, d: '#2b2f36', w: '#f7efe0' });
}
const SKIN = '#f2c29b';
const HERO = { h: '#3b2a20', s: SKIN, o: C.accent, p: '#3b4a63' };
const GREY = { h: '#5b6270', s: '#d9c2b3', o: '#9aa6b8', p: '#6b7587' };
const WAITER = { h: '#1f1f1f', s: '#e6b48d', o: C.teal, p: '#2b2f36' };
const COOK = { h: '#4a3a30', s: '#e6b48d', o: C.plum, p: '#2b2f36' };
const CUP = ['.s..s...', 'wwwwww..', 'wbbbbw..', 'wbbbbwww', 'wbbbbw.w', '.wbbw.ww', '..ww....'];
const BELL = ['....y....', '...YYY...', '..YYYYY..', '..YYYYY..', '.YYYYYYY.', '.YYYYYYY.', 'YYYYYYYYY', '....D....'];
const BANG = ['R', 'R', 'R', 'R', '.', 'R'];

// ── QR (deterministic, decorative) ──
function qr(c, x, y, size, seed = 3, ink = C.ink) {
  const n = 21, s = size / n, fin = (i, j) => (i < 7 && j < 7) || (i > 13 && j < 7) || (i < 7 && j > 13);
  c.fillStyle = ink;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    let on;
    if (fin(i, j)) { const a = i > 13 ? i - 14 : i, b = j > 13 ? j - 14 : j; on = a === 0 || a === 6 || b === 0 || b === 6 || (a >= 2 && a <= 4 && b >= 2 && b <= 4); }
    else on = hash(i * 7.31 + j * 13.17 + seed) > .5 && !(i === 7 || j === 7 || (i === 13 && j < 8) || (j === 13 && i < 8));
    if (on) c.fillRect(x + i * s, y + j * s, s + .5, s + .5);
  }
}
// NFC mark: a small phone and three arcs
function nfc(c, x, y, s, col = C.ink) {
  c.strokeStyle = col; c.lineWidth = s * .08; c.lineCap = 'round';
  for (let k = 1; k <= 3; k++) { c.beginPath(); c.arc(x, y, s * (.18 + k * .17), -.9, .9); c.stroke(); }
  c.fillStyle = col; c.beginPath(); c.arc(x, y, s * .07, 0, 7); c.fill();
}

// ── cards ──
function drawQueue(c, st) {
  K.cardBase(c, 440, 340, 'antrean', '', { headH: 58, tagCol: C.red });
  c.fillStyle = '#eef0f3'; K.rr(c, 24, 74, 100, 244, 10); c.fill(); K.txt(c, 'KASIR', 74, 96, { size: 15, wt: 500, col: C.mute, align: 'center', ls: 3 });
  c.strokeStyle = '#e3d3d3'; c.lineWidth = 3; c.setLineDash([10, 9]); for (const y of [150, 224, 298]) { c.beginPath(); c.moveTo(150, y); c.lineTo(420, y); c.stroke(); } c.setLineDash([]);
}
// the standing clock board over the queue: red digits on dark, readable from a low camera
function drawClock(c, st) {
  c.clearRect(0, 0, 680, 280); c.fillStyle = C.ink; K.rr(c, 0, 0, 680, 280, 26); c.fill();
  K.tag(c, 'antrean', 40, 46, 22, C.red, '#aeb5bb');
  K.txt(c, st.clock, 340, 172, { size: 150, wt: 500, col: '#ff5a4e', align: 'center' });
  c.fillStyle = '#3a4149'; K.rr(c, 40, 236, 600, 12, 6); c.fill(); c.fillStyle = '#ff5a4e'; K.rr(c, 40, 236, 600 * Math.min(1, st.bar), 12, 6); c.fill();
}
function drawTable(c, st) {
  K.cardBase(c, 520, 400, 'meja 7', '', { headH: 58 });
  K.txt(c, '7', 430, 250, { size: 260, wt: 800, font: K.SANS, col: '#eef0f3', align: 'center' });
}
function drawTent(c, w, h) {
  c.fillStyle = C.card; c.fillRect(0, 0, w, h); K.grain(c, w, h, 9, 3000);
  c.fillStyle = C.accent; c.fillRect(0, 0, w, 12);
  K.txt(c, 'Kafe', 34, 80, { size: 78, wt: 800, font: K.SANS }); const kw = c.measureText('Kafe').width; K.txt(c, 'Kita', 34 + kw + 4, 80, { size: 78, wt: 800, font: K.SANS, col: C.accent });
  qr(c, 34, 128, 214, 5); c.strokeStyle = C.ink; c.lineWidth = 5; c.strokeRect(24, 118, 234, 234);
  K.txt(c, 'SCAN QR', 292, 160, { size: 26, wt: 500, ls: 5 });
  nfc(c, 322, 258, 120, C.accent); K.txt(c, 'ATAU TAP NFC', 292, 340, { size: 22, wt: 500, ls: 4, col: C.mute });
}
const MENU = [['Kopi Susu', 'Rp 22.000'], ['Americano', 'Rp 18.000'], ['Matcha Latte', 'Rp 26.000'], ['Roti Bakar', 'Rp 20.000']];
function drawPhone(c, st) {
  const w = 300, h = 560; c.clearRect(0, 0, w, h);
  c.fillStyle = C.ink; K.rr(c, 0, 0, w, h, 36); c.fill();
  c.fillStyle = '#f7f8f9'; K.rr(c, 11, 11, w - 22, h - 22, 27); c.fill();
  c.fillStyle = C.ink; K.rr(c, w / 2 - 36, 20, 72, 14, 7); c.fill();
  K.txt(c, '09:41', 30, 30, { size: 16, wt: 600, font: K.SANS });
  for (let i = 0; i < 4; i++) { c.fillStyle = C.ink; c.fillRect(214 + i * 7, 36 - (i + 1) * 4, 5, (i + 1) * 4); }
  c.strokeStyle = C.ink; c.lineWidth = 2; K.rr(c, 246, 24, 26, 13, 3); c.stroke(); c.fillStyle = C.ink; c.fillRect(249, 27, 18, 7);
  if (st.mode === 'scan') {   // a viewfinder with the QR in it
    c.fillStyle = '#2a3138'; K.rr(c, 22, 60, w - 44, h - 170, 18); c.fill();
    qr(c, 78, 150, 144, 5, '#f4f4f1');
    c.strokeStyle = C.accent; c.lineWidth = 6; c.lineCap = 'round';
    for (const [x, y, dx, dy] of [[64, 136, 1, 1], [236, 136, -1, 1], [64, 308, 1, -1], [236, 308, -1, -1]]) { c.beginPath(); c.moveTo(x, y + dy * 30); c.lineTo(x, y); c.lineTo(x + dx * 30, y); c.stroke(); }
    K.txt(c, st.hit ? 'TERDETEKSI' : 'ARAHKAN KE QR', w / 2, 360, { size: 17, wt: 500, col: st.hit ? '#9be0bd' : '#d9dde0', align: 'center', ls: 3 });
    K.txt(c, 'KafeKita', w / 2, 480, { size: 30, wt: 800, font: K.SANS, col: C.ink, align: 'center' });
    return;
  }
  if (st.mode === 'paid') {
    c.fillStyle = C.green; c.beginPath(); c.arc(w / 2, 190, 62, 0, 7); c.fill(); K.tick(c, w / 2, 190, 74, '#fff', 12);
    K.txt(c, 'LUNAS', w / 2, 300, { size: 46, wt: 800, font: K.SANS, col: C.green, align: 'center', ls: 4 });
    K.txt(c, 'Pesanan #12', w / 2, 360, { size: 24, wt: 700, font: K.SANS, align: 'center' });
    K.txt(c, 'dikirim ke dapur', w / 2, 392, { size: 19, wt: 500, font: K.SANS, col: C.mute, align: 'center' });
    return;
  }
  // menu
  K.txt(c, 'KafeKita', 30, 76, { size: 28, wt: 800, font: K.SANS }); K.tag(c, 'meja 7', 190, 76, 15);
  c.fillStyle = C.line; c.fillRect(20, 100, w - 40, 2);
  for (let i = 0; i < MENU.length; i++) {
    const rise = clamp(st.rows - i), y = 116 + i * 82 + (1 - rise) * 24; if (rise <= 0) continue;
    const sel = st.sel.includes(i);
    c.save(); c.globalAlpha = rise;
    c.fillStyle = sel ? '#fdf0dc' : '#fff'; K.rr(c, 20, y, w - 40, 70, 14); c.fill(); c.strokeStyle = sel ? C.accent : C.line; c.lineWidth = sel ? 3 : 2; K.rr(c, 21, y + 1, w - 42, 68, 13); c.stroke();
    c.fillStyle = ['#c98a5a', '#6b4a32', '#8fb87a', '#e8c079'][i]; K.rr(c, 32, y + 13, 44, 44, 10); c.fill();
    K.txt(c, MENU[i][0], 88, y + 27, { size: 19, wt: 800, font: K.SANS }); K.txt(c, MENU[i][1], 88, y + 51, { size: 15, wt: 500, col: C.mute });
    c.fillStyle = sel ? C.accent : '#eef0f3'; c.beginPath(); c.arc(w - 48, y + 35, 16, 0, 7); c.fill();
    K.txt(c, sel ? '✓' : '+', w - 48, y + 36, { size: 22, wt: 800, font: K.SANS, col: sel ? '#fff' : C.ink, align: 'center' });
    c.restore();
  }
  if (st.cart) {
    c.fillStyle = C.ink; K.rr(c, 20, h - 98, w - 40, 62, 16); c.fill();
    K.txt(c, `${st.sel.length} item`, 36, h - 77, { size: 14, wt: 500, col: '#aeb5bb', ls: 2 }); K.txt(c, 'Rp 42.000', 36, h - 55, { size: 20, wt: 800, font: K.SANS, col: '#fff' });
    c.fillStyle = st.press ? '#c4730a' : C.accent; K.rr(c, w - 128, h - 90, 96, 46, 12); c.fill(); K.txt(c, 'Bayar', w - 80, h - 66, { size: 20, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
  }
}
function drawKitchen(c, st) {
  K.cardBase(c, 560, 400, 'dapur', '', { headH: 58 });
  K.txt(c, 'PESANAN MASUK', 330, 34, { size: 16, wt: 500, col: C.mute, ls: 3 });
  const rows = [['#10', 'MEJA 3', 'Americano', 'SIAP', C.green], ['#11', 'MEJA 5', 'Matcha Latte', 'DIPROSES', C.teal]];
  if (st.r12) rows.push(['#12', 'MEJA 7', 'Kopi Susu, Roti Bakar', st.stat12, st.stat12 === 'SIAP' ? C.green : st.stat12 === 'DIPROSES' ? C.teal : C.accent, 1]);
  if (st.r13) rows.push(['#13', 'MEJA 2', 'Es Teh, Pisang Goreng', 'BARU', C.accent]);
  if (st.r14) rows.push(['#14', 'MEJA 9', 'Kopi Hitam', 'BARU', C.accent]);
  rows.forEach(([id, tb, it, stt, col, hot], k) => {
    const y = 76 + k * 62, slide = k === 2 ? clamp(st.slide12 ?? 1) : k === 3 ? clamp(st.slide13 ?? 1) : k === 4 ? clamp(st.slide14 ?? 1) : 1;
    c.save(); c.translate((1 - slide) * 420, 0);
    c.fillStyle = hot ? '#fdf0dc' : '#f6f7f8'; K.rr(c, 22, y, 516, 54, 12); c.fill(); if (hot) { c.strokeStyle = C.accent; c.lineWidth = 3; K.rr(c, 23, y + 1, 514, 52, 11); c.stroke(); }
    K.txt(c, id, 40, y + 28, { size: 22, wt: 500 }); K.txt(c, tb, 100, y + 20, { size: 18, wt: 800, font: K.SANS }); K.txt(c, it, 100, y + 41, { size: 15, wt: 600, font: K.SANS, col: C.mute });
    c.fillStyle = col; K.rr(c, 410, y + 12, 112, 30, 15); c.fill(); K.txt(c, stt, 466, y + 28, { size: 14, wt: 500, col: '#fff', align: 'center', ls: 2 });
    c.restore();
  });
}
function drawTitle(c, w, h) {
  c.fillStyle = C.card; K.rr(c, 0, 0, w, h, 22); c.fill(); K.grain(c, w, h, 13, 6000); c.fillStyle = C.accent; c.fillRect(0, 0, 18, h);
  K.txt(c, 'Kafe', 58, 140, { size: 118, wt: 800, font: K.SANS, ls: -2 }); const kw = c.measureText('Kafe').width; K.txt(c, 'Kita', 58 + kw + 5, 140, { size: 118, wt: 800, font: K.SANS, col: C.accent, ls: -2 });
  K.txt(c, 'SCAN · PESAN · SANTAI', 62, 236, { size: 29, wt: 500, ls: 5 });
  qr(c, w - 168, 36, 128, 5); nfc(c, w - 104, 218, 70, C.accent);
}

export function build(ctx) {
  const { world, ev } = ctx, scene = world.scene;
  ctx.fx = { flash: 0 };
  const mat = (col, r = .5, extra = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: r, ...extra });

  // cards (canvases at 3.4x so print stays crisp when a card fills the frame)
  const cv = {}, cd = {}, state = {};
  const mk = (n, draw, init, thick = .005) => { const d = CARDS[n], [c, x] = K.canvas(d.w * 1000, d.h * 1000, 3.4); cv[n] = x; draw(x, init); state[n] = JSON.stringify(init); const g = card(world, c, d.w, d.h, thick); g.position.copy(d.c); g.rotation.y = d.yaw; scene.add(g); cd[n] = g; };
  const re = (n, draw, st) => { const k = JSON.stringify(st); if (k === state[n]) return; state[n] = k; draw(cv[n], st); cd[n].userData.redraw(); };
  mk('queue', drawQueue, {}); mk('table', drawTable, {}); mk('phone', drawPhone, { mode: 'scan', hit: 0 }, .009); mk('kitchen', drawKitchen, {});
  const PH = .009;

  // the clock board standing over the queue
  const clockBoard = new THREE.Group(); scene.add(clockBoard);
  const CB = { w: .34, h: .14, y: .2 }; let clockCv, clockTex;
  { const [c, x] = K.canvas(680, 280, 2); clockCv = x; drawClock(x, { clock: '00:00', bar: 0 }); clockTex = world.tex(c);
    const slab = new THREE.Mesh(rbox(CB.w, CB.h, .012, .006), mat(C.ink, .5)); slab.castShadow = true; clockBoard.add(slab);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(CB.w, CB.h), new THREE.MeshStandardMaterial({ map: clockTex, roughness: .6, transparent: true, emissive: 0xffffff, emissiveMap: clockTex, emissiveIntensity: .35 })); face.position.z = .0066; clockBoard.add(face);
    for (const dx of [-.12, .12]) { const post = new THREE.Mesh(rbox(.012, CB.y, .012, .004), mat('#aab2c3', .4)); post.position.set(dx, -CB.y / 2 - CB.h / 2 + CB.h / 2 - .0, 0); post.position.y = -CB.h / 2 - (CB.y - CB.h / 2) / 2; post.scale.y = (CB.y - CB.h / 2) / CB.y; post.castShadow = true; clockBoard.add(post); }
    const p = at('queue', 250, 48, TOP); clockBoard.position.set(p.x, TOP + CB.y, p.z); clockBoard.rotation.y = CARDS.queue.yaw; }
  let clockState = '';

  // the QR tent card
  const tent = new THREE.Group(); scene.add(tent);
  const TENT = { w: .2, h: .15, lean: .2 };
  { const [c, x] = K.canvas(400 * 1.6, 300 * 1.6, 1); x.scale(1.6, 1.6); drawTent(x, 400, 300);
    const face = new THREE.MeshStandardMaterial({ map: world.tex(c), roughness: .8 }), plain = new THREE.MeshStandardMaterial({ color: C.card, roughness: .85 });
    const f = new THREE.Mesh(new THREE.BoxGeometry(TENT.w, TENT.h, .0012), [plain, plain, plain, plain, face, plain]), b = new THREE.Mesh(new THREE.BoxGeometry(TENT.w, TENT.h, .0012), plain);
    const dz = Math.sin(TENT.lean) * TENT.h / 2, hy = Math.cos(TENT.lean) * TENT.h / 2;
    f.position.set(0, hy, dz); f.rotation.x = -TENT.lean; b.position.set(0, hy, -dz); b.rotation.x = TENT.lean; f.castShadow = b.castShadow = f.receiveShadow = true; tent.add(f, b); }
  const TENT_POS = at('table', 330, 140, TOP);
  tent.position.copy(TENT_POS); tent.rotation.y = -.12;

  // closing title card, dropped into the open desk between table and phone
  const BIG = { w: .72, h: .3, c: V(-.04, 0, .3), yaw: .02 };
  const bigTitle = new THREE.Group(); scene.add(bigTitle);
  { const [c, x] = K.canvas(720, 300, 3); drawTitle(x, 720, 300); const g = card(world, c, BIG.w, BIG.h, .007); bigTitle.add(g); bigTitle.position.copy(BIG.c); bigTitle.rotation.y = BIG.yaw; }
  const bigAt = (u, v, y = .0075) => V(u / 1000 - BIG.w / 2, y, v / 1000 - BIG.h / 2).applyAxisAngle(YAX, BIG.yaw).add(BIG.c);

  // kitchen counter (a low pass-through slab) and a KASIR counter on the queue card are printed/primitive props
  { const pass = new THREE.Mesh(rbox(.46, .028, .06, .006), mat('#e9dcc4', .7)); pass.position.copy(at('kitchen', 280, 300, .005 + .014)); pass.rotation.y = CARDS.kitchen.yaw; pass.castShadow = pass.receiveShadow = true; scene.add(pass); }

  // desk props: pen, sticky notes, a mug, coffee beans
  {
    const pen = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .15, 20), mat('#2a3042', .35)); body.rotation.z = Math.PI / 2; pen.add(body);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(.0065, .02, 20), mat('#c9ccd4', .3, { metalness: .6 })); tip.rotation.z = -Math.PI / 2; tip.position.x = .085; pen.add(tip);
    pen.position.set(-.86, .0065, .02); pen.rotation.y = 1.2; pen.traverse(o => o.castShadow = true); scene.add(pen);
    for (let i = 0; i < 4; i++) { const n = new THREE.Mesh(rbox(.11, .0016, .11, .002), mat(i === 3 ? '#f4d27a' : '#f2c14e', .85)); n.position.set(.86, .0008 + i * .0016, .2); n.rotation.y = .25 + i * .03; n.castShadow = n.receiveShadow = true; scene.add(n); }
    const mug = new THREE.Group(); const cup = new THREE.Mesh(new THREE.CylinderGeometry(.052, .048, .1, 40, 1, true), mat('#f3efe7', .45, { side: THREE.DoubleSide })); cup.position.y = .05; mug.add(cup);
    const bottom = new THREE.Mesh(new THREE.CircleGeometry(.048, 40), mat('#f3efe7', .45)); bottom.rotation.x = -Math.PI / 2; bottom.position.y = .002; mug.add(bottom);
    const coffee = new THREE.Mesh(new THREE.CircleGeometry(.049, 40), mat('#6b4a32', .25)); coffee.rotation.x = -Math.PI / 2; coffee.position.y = .085; mug.add(coffee);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(.026, .007, 12, 24, Math.PI), mat('#f3efe7', .45)); handle.rotation.z = -Math.PI / 2; handle.position.set(.052, .05, 0); mug.add(handle);
    mug.position.set(.9, 0, -.55); mug.rotation.y = 2.4; mug.traverse(o => o.castShadow = o.receiveShadow = true); scene.add(mug);
    const beans = new THREE.InstancedMesh(new THREE.SphereGeometry(.0085, 10, 8), mat('#5a3d2b', .45), 22);
    const m4b = new THREE.Matrix4(); for (let i = 0; i < 22; i++) { m4b.compose(V(-.88 + hash(i * 3.1) * .22, .005, -.62 + hash(i * 5.7) * .2), new THREE.Quaternion().setFromEuler(new THREE.Euler(hash(i), hash(i * 2), hash(i * 3))), V(1, .7, 1.3)); beans.setMatrixAt(i, m4b); }
    beans.castShadow = true; scene.add(beans);
  }
  // soft window light patches
  { const [c, x] = K.canvas(512, 512, 1); x.filter = 'blur(26px)'; x.fillStyle = 'rgba(255,236,205,1)'; for (const [a, b] of [[60, 60], [270, 60], [60, 270], [270, 270]]) x.fillRect(a, b, 180, 180); x.filter = 'none';
    const lm = new THREE.MeshBasicMaterial({ map: world.tex(c), transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    for (const [px, pz, s, r] of [[-.35, .1, 1.1, .5], [.7, -.8, .9, .5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s * .8), lm); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(px, .0003, pz); m.renderOrder = 1; scene.add(m); } }

  // ── the route: amber dots table (tent) → phone → kitchen ──
  const under = (x, z, pad = .012) => Object.values(CARDS).some(d => { const q = V(x - d.c.x, 0, z - d.c.z).applyAxisAngle(YAX, -d.yaw); return Math.abs(q.x) < d.w / 2 + pad && Math.abs(q.z) < d.h / 2 + pad; });
  const ROUTE = [V(TENT_POS.x, 0, .5), V(.44, 0, .3), V(.44, 0, .02), at('phone', 150, 40, 0).setY(0), V(.4, 0, -.52), V(.34, 0, -.68), at('kitchen', 280, 200, 0).setY(0)];
  const route = new THREE.CatmullRomCurve3(ROUTE.map(p => V(p.x, .0016, p.z)));
  const NR = 120, rp = [...Array(NR)].map((_, k) => route.getPointAt((k + .5) / NR));
  const routeIdx = rp.map((p, k) => under(p.x, p.z) ? -1 : k).filter(k => k >= 0);
  const midIdx = routeIdx.findIndex(k => rp[k].z < -.02);   // first dot beyond the phone: leg 2 starts here
  const routeMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.0068, .0068, .0026, 18), new THREE.MeshStandardMaterial({ color: C.accent, roughness: .45, emissive: C.accent, emissiveIntensity: 0 }), routeIdx.length); routeMesh.castShadow = true; scene.add(routeMesh);
  const bellTrail = new THREE.InstancedMesh(new THREE.SphereGeometry(.0055, 12, 8), new THREE.MeshStandardMaterial({ color: C.mustard, roughness: .4, emissive: C.mustard, emissiveIntensity: .25 }), 30); scene.add(bellTrail);
  const PK = 14, packets = new THREE.InstancedMesh(rbox(.02, .02, .02, .004), new THREE.MeshStandardMaterial({ color: C.teal, roughness: .4, emissive: C.teal, emissiveIntensity: .25 }), PK); packets.castShadow = true; scene.add(packets);

  // flat rings: slam, scan, pay, bell, cup, title; NFC arcs
  const ringAt = [[T.slam, TENT_POS], [T.paid, at('phone', 150, 280, 0)], [T.row12, at('kitchen', 280, 200, 0)], [T.cupLand, at('table', 200, 300, 0)], [T.title[1], BIG.c]];
  const rings = ringAt.map(([t0, p]) => { const m = new THREE.Mesh(new THREE.RingGeometry(.97, 1, 96), new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, depthWrite: false, fog: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, .0006, p.z); m.renderOrder = 2; scene.add(m); return { m, t0 }; });
  const nfcRings = T.nfc.map(t0 => { const m = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 64, 1, -.6, 1.2), new THREE.MeshBasicMaterial({ color: C.accent, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.rotation.set(-Math.PI / 2, 0, 0); m.position.set(TENT_POS.x, .0007, TENT_POS.z - .06); m.renderOrder = 2; scene.add(m); return { m, t0 }; });
  // the scan beam: a thin amber bar sweeping the QR on the tent card
  const beam = new THREE.Mesh(new THREE.BoxGeometry(.088, .0016, .0022), new THREE.MeshStandardMaterial({ color: C.accent, emissive: C.accent, emissiveIntensity: 1.2, roughness: .4 })); scene.add(beam);

  // ── cast ──
  const mkP = (pal, o, cell = .0088, name = 'p') => makeMonster(person(pal, o), cell, name, .9);
  const hero = mkP(HERO, { smile: 1 }, .0095, 'hero'), heroUp = mkP(HERO, { armUp: 1 }, .0095, 'heroUp'), heroSad = mkP(HERO, { sad: 1 }, .0095, 'heroSad'), heroGlad = mkP(HERO, { smile: 1, armUp: 1 }, .0095, 'heroGlad');
  const waiter = mkP(WAITER, { smile: 1 }, .0092, 'waiter'), cook = mkP(COOK, { hat: 1, smile: 1 }, .0092, 'cook');
  const queueP = [0, 1, 2].map(i => mkP(GREY, { sad: i !== 1 }, .0088, 'q' + i));
  const cup = makeMonster(toArt(CUP, { s: '#e9edf0', w: C.teal, b: '#5a3d2b' }), .0078, 'cup', .9);
  const bell = makeMonster(toArt(BELL, { Y: C.mustard, y: '#e0a93a', D: '#a8744a' }), .0068, 'bell');
  const bang = makeMonster(toArt(BANG, { R: C.red }), .011, 'bang', .8);
  for (const m of [hero, heroUp, heroSad, heroGlad, waiter, cook, ...queueP, cup, bell, bang]) scene.add(m.root);
  // the tray the waiter carries
  const tray = new THREE.Group(); { const pl = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .004, 28), mat('#b8bec6', .35, { metalness: .5 })); tray.add(pl);
    for (const dx of [-.014, .014]) { const cc = new THREE.Mesh(new THREE.CylinderGeometry(.009, .007, .014, 16), mat('#f3efe7', .5)); cc.position.set(dx, .009, 0); tray.add(cc); } tray.traverse(o => o.castShadow = true); scene.add(tray); }

  // places
  const PL = {
    hero: at('table', 120, 250, TOP), cupTable: at('table', 210, 285, TOP), cupKitchen: at('kitchen', 300, 215, .02 + .005), cookSpot: at('kitchen', 190, 300, TOP),
    qSlots: [at('queue', 200, 235, TOP), at('queue', 290, 235, TOP), at('queue', 380, 235, TOP)], bellStart: at('phone', 150, 120, PH + .05), bellEnd: at('kitchen', 470, 90, TOP + .05),
  };
  const wStart = V(.55, 0, .34), wEnd = V(-.18, 0, .34);
  const waiterHops = [...Array(5)].map((_, k) => { const a = T.waiter[0] + k * .46, f0 = k / 5, f1 = (k + 1) / 5; return { t0: a, t1: a + .4, from: wStart.clone().lerp(wEnd, f0), to: wStart.clone().lerp(wEnd, f1), h: .035 }; });
  const cupRoute = [PL.cupKitchen.clone().setY(0), V(.42, 0, -.5), V(.47, 0, -.12), V(.46, 0, .28), PL.cupTable.clone()];
  const cupHops = T.cupHop.slice(0, 4).map((t0, k) => ({ t0, t1: T.cupHop[k + 1] - .05, from: cupRoute[k], to: cupRoute[k + 1], h: k === 3 ? .09 : .07 }));

  // ── text in the world meant to be read: [id, text, t0, t1, corners(), pass?] ──
  const tentBox = (u0, v0, u1, v1) => () => { const f = tent.children[0]; f.updateMatrixWorld(); return [[u0, v0], [u1, v0], [u0, v1], [u1, v1]].map(([x, y]) => V((x - .5) * TENT.w, (.5 - y) * TENT.h, .0007).applyMatrix4(f.matrixWorld)); };
  const uv = (n, u0, v0, u1, v1, y = TOP) => () => [at(n, u0, v0, y), at(n, u1, v0, y), at(n, u0, v1, y), at(n, u1, v1, y)];
  ctx.read = [
    ['tent', 'KafeKita SCAN QR ATAU TAP NFC', T.slam + .3, 13.6, tentBox(.06, .08, .94, .96)],
    ['clock', '20:00', 0, 3.4, () => { clockBoard.updateMatrixWorld(); return [[-.17, .07], [.17, .07], [-.17, -.07], [.17, -.07]].map(([x, y]) => V(x, y, .007).applyMatrix4(clockBoard.matrixWorld)); }, 1],
    ['lunas', 'LUNAS', T.paid + .15, 19.2, uv('phone', 60, 272, 240, 330, PH)],
    ['kitchen', 'PESANAN MASUK #12 MEJA 7', T.row12 + .3, 23.9, uv('kitchen', 22, 76 + 2 * 62, 538, 76 + 3 * 62)],
    ['title', 'KafeKita SCAN · PESAN · SANTAI', T.title[1] + .25, VDUR + 1, () => [bigAt(50, 40), bigAt(520, 40), bigAt(50, 260), bigAt(520, 260)]],
  ];

  // ── sound events ──
  [0.5, 1.0, 1.5, 2.0, 2.5, 6.45, 6.95].forEach((t, i) => ev.push({ t, type: 'tickdown', k: i }));
  ev.push({ t: T.heroPop, type: 'pop', k: 0 }, { t: T.bang, type: 'pop', k: 3, bad: 1 }, { t: T.slump, type: 'wrong' },
    ...waiterHops.flatMap(h => [{ t: h.t0, type: 'hop' }, { t: h.t1, type: 'land', v: .35 }]),
    { t: T.slam - .25, type: 'drop' }, { t: T.slam, type: 'slam' }, { t: T.scan[0], type: 'scan' }, { t: T.scan[1], type: 'badge', k: 1 }, ...T.nfc.map((t, k) => ({ t, type: 'nfc', k })),
    ...[...Array(8)].map((_, k) => ({ t: T.route1[0] + k * .09, type: 'dot', k })),
    { t: T.menu, type: 'pop', k: 1 }, ...[1, 2, 3, 4].map(k => ({ t: T.menu + k * .25, type: 'blip', k })), { t: T.sel[0], type: 'select', k: 0 }, { t: T.sel[1], type: 'select', k: 2 }, { t: T.pay, type: 'tap' }, { t: T.paid, type: 'pay' },
    ...[...Array(8)].map((_, k) => ({ t: T.route2[0] + k * .09, type: 'dot', k: k + 2 })), { t: T.run, type: 'fetch' },
    { t: T.bellFly[0] - .3, type: 'pop', k: 4 }, { t: T.bellFly[0], type: 'fly' }, ...T.taps.map(t => ({ t, type: 'tap' })), { t: T.row12, type: 'banner' }, { t: T.cookPop, type: 'pop', k: 2 },
    { t: T.proc, type: 'blip', k: 2 }, { t: T.cupPop, type: 'pop', k: 5 }, { t: T.ready, type: 'ding' }, { t: T.row13, type: 'banner' }, { t: T.row14, type: 'banner' },
    ...cupHops.flatMap(h => [{ t: h.t0, type: 'hop' }, { t: h.t1, type: 'land', v: .35 }]), { t: T.cupLand, type: 'cupdown' }, { t: T.glad, type: 'pop', k: 6 },
    ...[0, 1, 2, 3].map(k => ({ t: T.finale + .5 + k * .14 + .45, type: 'land', v: .35 })), { t: T.title[0] - .2, type: 'drop' }, { t: T.title[1], type: 'titleLand' });

  // subjects for the camera
  const mid = (m, k = .5) => () => m.root.position.clone().add(V(0, m.height * k, 0));
  Object.assign(ctx.subj, {
    clock: () => clockBoard.position.clone().add(V(0, -.07, .1)),
    duo: () => V(.16, .04, .5), queue: () => at('queue', 230, 190, .04), table: () => at('table', 230, 210, .02), hero: () => PL.hero.clone().add(V(0, .05, 0)), tent: () => TENT_POS.clone().add(V(0, .05, 0)),
    scan: () => V(.24, .04, .36), route2: () => V(.3, .05, -.5), phone: () => at('phone', 150, 280, .02), phoneUp: () => at('phone', 150, 230, .02), kitchen: () => at('kitchen', 280, 150, .02),
    bell: mid(bell), cupS: () => (cup.root.position.clone()).add(V(0, .03, 0)), tableCup: () => at('table', 200, 250, .03),
    wide: () => V(.0, 0, -.1), final: () => V(-.15, 0, -.15), route: () => V(.4, 0, .1),
  });

  // ── per frame ──
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const fmt = s => { s = Math.floor(s); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  return t => {
    // queue clock: runs 00:00 → 20:00 in the hook, then keeps ticking, never finished
    { const p = ss(seg(t, T.clockFast[0], T.clockFast[1])); const secs = t < T.clockFast[1] ? 1200 * p : 1200 + (t - T.clockFast[1]);
      const st = { clock: fmt(Math.round(secs * (t < T.clockFast[1] ? 1 / 5 : 1)) * (t < T.clockFast[1] ? 5 : 1)), bar: Math.round((.1 + .84 * Math.min(1, secs / 1260)) * 100) / 100 }, k = JSON.stringify(st);
      if (k !== clockState) { clockState = k; drawClock(clockCv, st); clockTex.needsUpdate = true; } }
    // phone and kitchen screens
    { const mode = t >= T.paid ? 'paid' : t >= T.menu ? 'menu' : 'scan';
      const rows = Math.min(4, Math.max(0, (t - T.menu) / .25)), qr = Math.round(rows * 8) / 8, sel = [t >= T.sel[0] ? 0 : -1, t >= T.sel[1] ? 3 : -1].filter(i => i >= 0);
      re('phone', drawPhone, mode === 'menu' ? { mode, rows: qr, sel, cart: t >= T.sel[0] ? 1 : 0, press: t >= T.pay && t < T.paid ? 1 : 0 } : { mode, hit: t >= T.scan[1] ? 1 : 0 }); }
    { const s12 = t >= T.ready ? 'SIAP' : t >= T.proc ? 'DIPROSES' : 'BARU';
      re('kitchen', drawKitchen, { r12: t >= T.row12 ? 1 : 0, stat12: s12, slide12: Math.round(eo(seg(t, T.row12, T.row12 + .3)) * 12) / 12, r13: t >= T.row13 ? 1 : 0, slide13: Math.round(eo(seg(t, T.row13, T.row13 + .3)) * 12) / 12, r14: t >= T.row14 ? 1 : 0, slide14: Math.round(eo(seg(t, T.row14, T.row14 + .3)) * 12) / 12 }); }

    // ── hero: sticker pop on the table, waves at the waiter, slumps, jolts at the slam, relaxes, hops for the cup
    {
      const P0 = pop(t, T.heroPop, .4, .05), waving = t > T.heroPop + .5 && t < T.slump, flip = Math.floor((t - T.heroPop) / .25) % 2 === 0;
      const idle = t > T.slam + .5 ? beatBounce(t, T.slam + .5, DUR, .01, .1) : waving ? beatBounce(t, T.heroPop + .5, T.slump, .012) : { y: 0, sq: 1 };
      const jolt = t > T.slam && t < T.slam + .3 ? .03 * Math.sin(Math.PI * seg(t, T.slam, T.slam + .3)) : 0;
      const glad = t >= T.glad && t < T.glad + 2.2, gladHop = t >= T.glad ? { y: .045 * arc(clamp((t - T.glad) / .45)), sq: 1 } : { y: 0, sq: 1 };
      const slumpSq = t > T.slump && t < T.slam ? 1 - .12 * ss(seg(t, T.slump, T.slump + .3)) : 1;
      const base = PL.hero.clone(); base.y += P0.y + idle.y + jolt + (glad ? gladHop.y : 0);
      const sq = P0.sq * idle.sq * slumpSq;
      const stSad = t > T.slump && t < T.slam, stUp = waving && flip, stGlad = glad || t >= T.glad + 2.2 ? 1 : 0;
      const common = { pos: base, e: P0.e, hinge: P0.hinge, sq, yaw: t > T.slam ? -.15 : .1 };
      hero.set({ ...common, vis: t >= T.heroPop && !stSad && !stUp && !stGlad });
      heroUp.set({ ...common, vis: t >= T.heroPop && stUp && !stSad });
      heroSad.set({ ...common, vis: t >= T.heroPop && stSad });
      heroGlad.set({ ...common, vis: t >= T.heroPop && !stSad && stGlad && t < T.glad + 1.2 });
      if (t >= T.glad + 1.2 && t >= T.heroPop) hero.set({ ...common, vis: true });
      hero.blink(t % 2.4 < .12); heroUp.blink(false); heroSad.blink(false);
      // the red "!" over the hero while the waiter walks past
      const pb = back(seg(t, T.bang, T.bang + .22), 2.2); bang.set({ pos: base.clone().add(V(.02, .15, 0)), vis: t >= T.bang && t < T.slam, scale: Math.max(.001, pb) * (1 - ss(seg(t, T.slam - .2, T.slam))), e: 1, hinge: 1, sq: 1 + .05 * Math.sin(t * 14) });
    }
    // ── waiter walks by, carrying a tray, and does not look
    {
      const h = hops(t, waiterHops, wStart); const pos = h.pos.clone();
      waiter.set({ pos, vis: t >= T.waiter[0] - .1 && t < T.waiter[1] + .5, e: 1, hinge: 1, sq: squash(t, h.lands, h.takeoffs, h.air), yaw: -Math.PI / 2 + .25 });
      tray.visible = waiter.root.visible; tray.position.copy(pos).add(V(-.02, .062, .016)); waiter.blink(false);
    }
    // ── queue of three: waiting, a little bounce, blinking, a sigh
    queueP.forEach((m, i) => { const b = beatBounce(t, 0, DUR, .006, i * .23); const pp = pop(t, .02 + i * .12, .3, .03); m.set({ pos: PL.qSlots[i].clone().add(V(0, b.y + pp.y, 0)), e: pp.e, hinge: pp.hinge, sq: pp.sq * b.sq * (t > T.finale + .6 + i * .14 && t < T.finale + .9 + i * .14 ? .85 : 1), yaw: .06 }); m.blink((t + i * .9) % 2.6 < .12); });

    // ── the tent: falls onto the table at the slam, squashes, settles
    { const pd = seg(t, T.slam - .25, T.slam), d = t - T.slam;
      tent.visible = t >= T.slam - .26; tent.position.copy(TENT_POS); tent.position.y = (1 - ei(pd)) * .6 + (d > 0 && d < .35 ? .01 * Math.sin(Math.PI * d / .35) * (1 - d / .35) : 0);
      const sq = d > 0 && d < .2 ? 1 - .2 * Math.sin(Math.PI * d / .2) : 1; tent.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); }
    // the scan beam on the QR; NFC arcs rise from the tent towards the phone
    { const u = seg(t, ...T.scan), on = t >= T.scan[0] && t < T.scan[1] + .3;
      beam.visible = on; if (on) { const f = tent.children[0]; f.updateMatrixWorld(); const p = V((-.5 + .18 + .26 * .5) * TENT.w * .0 + (-.19 * TENT.w) , (.5 - (.33 + .43 * (.5 - .5 * Math.cos(u * Math.PI * 2)))) * TENT.h, .0016).applyMatrix4(f.matrixWorld); beam.position.copy(p); beam.quaternion.copy(f.getWorldQuaternion(new THREE.Quaternion())); } }
    nfcRings.forEach(({ m, t0 }) => { const d = t - t0, on = d > 0 && d < .9; m.visible = on; if (on) { m.scale.setScalar(.05 + d * .22); m.position.z = TENT_POS.z - .06 - d * .1; m.material.opacity = .8 * (1 - d / .9); } });
    // route dots: leg 1 (tent → phone) 9.6–10.3, leg 2 (phone → kitchen) 18.2–18.9; lit while the order runs and at the end
    routeIdx.forEach((k, j) => {
      const leg2 = j >= midIdx, a = leg2 ? T.route2 : T.route1, n = leg2 ? routeIdx.length - midIdx : midIdx, i = leg2 ? j - midIdx : j;
      const s = back(seg(t, a[0] + i / n * (a[1] - a[0]), a[0] + i / n * (a[1] - a[0]) + .15), 2);
      m4.compose(rp[k], q.identity(), V(1, 1, 1).multiplyScalar(Math.max(1e-4, s))); routeMesh.setMatrixAt(j, m4);
    });
    routeMesh.instanceMatrix.needsUpdate = true;
    routeMesh.material.emissiveIntensity = .55 * (Math.max(0, 1 - Math.abs(t - (T.run + .9)) / 1.1) + Math.max(0, 1 - Math.abs(t - (T.finale + 1)) / 1.2));
    // data run: teal cubes from the phone to the kitchen
    { const m4p = new THREE.Matrix4(), qp = new THREE.Quaternion(); const idxs = routeIdx.slice(midIdx - 6);
      for (let k = 0; k < PK; k++) { const b0 = T.run + k * .09; let p = null, s = 0;
        if (t > b0 && t < b0 + 1.5) { const u = seg(t, b0, b0 + 1.35), j = Math.floor(u * (idxs.length - 1)); p = rp[idxs[j]].clone(); p.y += .012 + .02 * Math.abs(Math.sin(u * 24)); s = Math.min(seg(t, b0, b0 + .1), 1 - seg(t, b0 + 1.35, b0 + 1.5)); }
        m4p.compose(p || V(0, -1, 0), qp, V(1, 1, 1).multiplyScalar(Math.max(1e-4, p ? s : 0))); packets.setMatrixAt(k, m4p); }
      packets.instanceMatrix.needsUpdate = true; }
    // the bell flies from the phone to the kitchen, leaving a trail, taps twice
    { const P0 = pop(t, T.bellFly[0] - .3, .35, .04), f = seg(t, ...T.bellFly); let pos = PL.bellStart.clone();
      if (t >= T.bellFly[0]) { pos = PL.bellStart.clone().lerp(PL.bellEnd, eio(f)); pos.y += .2 * arc(f); }
      for (const tp of T.taps) { const d = t - tp; if (d > 0 && d < .2) pos.y -= .03 * Math.sin(Math.PI * d / .2); }
      const gone = ss(seg(t, T.taps[1] + .6, T.taps[1] + .9));
      bell.set({ pos, vis: t >= T.bellFly[0] - .3 && gone < 1, e: P0.e, hinge: P0.hinge, sq: P0.sq, tiltZ: f > 0 && f < 1 ? .3 * Math.sin(f * Math.PI) : 0, scale: 1 - gone });
      for (let k = 0; k < 30; k++) { const u = (k + .5) / 30, p = PL.bellStart.clone().lerp(PL.bellEnd, eio(u)); p.y += .2 * arc(u); const on = t >= T.bellFly[0] + u * .7 && t < T.taps[1] + .8 ? 1 - ss(seg(t, T.taps[1] + .3, T.taps[1] + .8)) : 0; m4.compose(p, q.identity(), V(1, 1, 1).multiplyScalar(Math.max(1e-4, on * (.6 + .4 * u)))); bellTrail.setMatrixAt(k, m4); }
      bellTrail.instanceMatrix.needsUpdate = true; }
    // the cook pops up behind the pass, makes the cup, then watches the new orders arrive
    { const P0 = pop(t, T.cookPop, .4, .05), bb = t > T.cookPop + .5 ? beatBounce(t, T.cookPop + .5, DUR, .01, .2) : { y: 0, sq: 1 };
      const hopA = t > T.cupPop + .3 && t < T.cupPop + .75 ? .03 * Math.sin(Math.PI * seg(t, T.cupPop + .3, T.cupPop + .75)) : 0;
      cook.set({ pos: PL.cookSpot.clone().add(V(0, P0.y + bb.y + hopA, 0)), vis: t >= T.cookPop, e: P0.e, hinge: P0.hinge, sq: P0.sq * bb.sq, yaw: .2 }); cook.blink((t + .4) % 2.2 < .12); }
    // the cup: pops on the pass at 22.5, waits, hops back along the route to table 7, lands beside the tent
    { const P0 = pop(t, T.cupPop, .35, .05), h = hops(t, cupHops, PL.cupKitchen);
      const idle = t > T.cupPop + .6 && t < T.cupHop[0] ? beatBounce(t, T.cupPop + .6, T.cupHop[0] - .05, .01) : { y: 0, sq: 1 };
      const pos = h.pos.clone(); pos.y += P0.y + idle.y; const landed = t >= T.cupLand ? beatBounce(t, T.cupLand + .3, DUR, .006) : { y: 0, sq: 1 };
      pos.y += landed.y;
      cup.set({ pos: t >= T.cupLand ? PL.cupTable.clone().add(V(0, landed.y, 0)) : pos, vis: t >= T.cupPop, e: P0.e, hinge: P0.hinge, sq: squash(t, [...h.lands, T.cupLand], h.takeoffs, h.air) * P0.sq * idle.sq, yaw: .3 }); }
    // the phone card jolts when "Bayar" is pressed, the kitchen card when the bell taps
    { let j = 0; for (const tr of [T.pay, T.taps[0], T.taps[1]]) { const d = t - tr; if (d > 0 && d < .25) j += .002 * Math.sin(d * 70) * (1 - d / .25); } cd.phone.position.x = CARDS.phone.c.x + (t >= T.pay && t < T.pay + .25 ? j : 0); cd.kitchen.position.x = CARDS.kitchen.c.x + (t >= T.taps[0] && t < T.taps[1] + .25 ? j : 0); }
    // impact rings
    rings.forEach(({ m, t0 }) => { const d = t - t0, on = d > 0 && d < 1.1; m.visible = on; if (on) { m.scale.setScalar(.15 + d * .6); m.material.opacity = .6 * (1 - d / 1.1); } });
    // finale: every station hops once, then the title drops into the open desk; the queue stays where it is
    { const F0 = T.finale + .5, st = [cd.queue, cd.table, cd.phone, cd.kitchen];
      st.forEach((g, k) => { const d = t - (F0 + k * .14); g.position.y = d > 0 && d < .45 ? .03 * arc(d / .45) : 0; });
      const td = T.title[0], land = T.title[1], p = seg(t, td, land), d = t - land;
      bigTitle.visible = t >= td; bigTitle.position.y = (1 - ei(p)) * .6 + (d > 0 && d < .35 ? .012 * Math.sin(Math.PI * d / .35) * (1 - d / .35) : 0);
      const sq = d > 0 && d < .2 ? 1 - .25 * Math.sin(Math.PI * d / .2) : 1; bigTitle.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      tent.scale.multiplyScalar(1 - ss(seg(t, land, land + .3)) * .0); }
    ctx.fx.flash = Math.max(0, .1 * (1 - (t - T.slam) / .25)) * (t >= T.slam ? 1 : 0);
  };
}
