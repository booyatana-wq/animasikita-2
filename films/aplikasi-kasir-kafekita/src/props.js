// Café props for "Aplikasi Kasir KafeKita" on the KafeKita tabletop: rounded, lit, toy-like (RoundedBox + lathe profiles), sized for people 14 × .018 = .252 tall.
// Every builder returns a THREE.Group whose origin is the middle of its foot (it stands on y = 0) and keeps its moving parts in userData.
// Screens (phone, kitchen tablet, owner's phone, receipt) are canvas textures redrawn only when their state changes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as K from './cards.js';
import { hash } from '/core/lib.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rb = (w, h, d, r = .003) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const mat = (col, r = .5, extra = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: r, ...extra });
const shadow = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const C = K.COL;
export const STEEL = '#c9ccd1', CHAR = '#2e3238', WOOD = '#c99a6a', CREAM = '#f4e3b5', COFFEE = '#5a3522', MILK = '#e9d8bf';
const screenMat = tex => new THREE.MeshStandardMaterial({ map: tex, roughness: .35, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .55 });

// ── set pieces ──
// the cashier's counter runs front to back (along z): customers on its -x side, the cashier on its +x side
export const COUNTER = { x: 0, z: -.03, w: .13, d: .38, TOP: .1 };
export function makeCounter() {
  const g = new THREE.Group(), { w, d, TOP } = COUNTER;
  const body = new THREE.Mesh(rb(w, TOP - .008, d, .012), mat('#3f6f7d', .6)); body.position.y = (TOP - .008) / 2; g.add(body);
  const top = new THREE.Mesh(rb(w + .016, .01, d + .016, .004), mat(CREAM, .7)); top.position.y = TOP - .005; g.add(top);
  const kick = new THREE.Mesh(rb(w + .002, .012, d - .02, .003), mat('#2f5662', .7)); kick.position.y = .006; g.add(kick);
  for (let k = 0; k < 8; k++) { const s = new THREE.Mesh(rb(.002, TOP - .035, .0025, .001), mat('#36616e', .6)); s.position.set(-w / 2 - .0002, (TOP - .008) / 2 + .002, -d / 2 + .04 + k * (d - .08) / 7); g.add(s); }
  g.position.set(COUNTER.x, 0, COUNTER.z);
  return shadow(g);
}
// the kitchen bar at the back: warm grey body, cream top
export const KITCHEN = { x: .52, z: -.3, w: .32, d: .12, TOP: .1 };
export function makeKitchen() {
  const g = new THREE.Group(), { w, d, TOP } = KITCHEN;
  const body = new THREE.Mesh(rb(w, TOP - .008, d, .012), mat('#8a7464', .65)); body.position.y = (TOP - .008) / 2; g.add(body);
  const top = new THREE.Mesh(rb(w + .014, .01, d + .014, .004), mat('#e9e2d4', .6)); top.position.y = TOP - .005; g.add(top);
  // an espresso machine at the back right
  const m = new THREE.Group(); m.position.set(.1, TOP, -.025); g.add(m);
  const mb = new THREE.Mesh(rb(.07, .06, .045, .008), mat(STEEL, .3, { metalness: .55 })); mb.position.y = .03; m.add(mb);
  const mt = new THREE.Mesh(rb(.074, .008, .048, .003), mat(CHAR, .5)); mt.position.y = .062; m.add(mt);
  for (const x of [-.018, .018]) { const gh = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .012, 16), mat(CHAR, .4)); gh.position.set(x, .03, .026); gh.rotation.x = Math.PI / 2; m.add(gh); }
  const drip = new THREE.Mesh(rb(.06, .004, .02, .001), mat(CHAR, .5)); drip.position.set(0, .004, .03); m.add(drip);
  g.position.set(KITCHEN.x, 0, KITCHEN.z);
  return shadow(g);
}
// a round standing table (table 7)
export const TABLE = { x: -.42, z: .25, r: .075, TOP: .1 };
export function makeTable() {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(TABLE.r, TABLE.r, .008, 48), mat(WOOD, .55)); top.position.y = TABLE.TOP - .004; g.add(top);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, TABLE.TOP - .008, 16), mat(CHAR, .4, { metalness: .3 })); leg.position.y = (TABLE.TOP - .008) / 2; g.add(leg);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(.03, .034, .005, 32), mat(CHAR, .4, { metalness: .3 })); foot.position.y = .0025; g.add(foot);
  g.position.set(TABLE.x, 0, TABLE.z);
  return shadow(g);
}

// ── QR (a fictional pattern with the three finder squares; deterministic) ──
export function drawQR(c, x, y, s, seed = 7, ink = C.ink) {
  const n = 21, u = s / n;
  c.fillStyle = '#fff'; c.fillRect(x - u, y - u, s + 2 * u, s + 2 * u);
  c.fillStyle = ink;
  const finder = (i, j) => { c.fillRect(x + i * u, y + j * u, 7 * u, 7 * u); c.fillStyle = '#fff'; c.fillRect(x + (i + 1) * u, y + (j + 1) * u, 5 * u, 5 * u); c.fillStyle = ink; c.fillRect(x + (i + 2) * u, y + (j + 2) * u, 3 * u, 3 * u); };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const inF = (i < 8 && j < 8) || (i > 12 && j < 8) || (i < 8 && j > 12); if (inF) continue;
    if (hash(i * 31.7 + j * 7.3 + seed) > .52) c.fillRect(x + i * u, y + j * u, u + .3, u + .3);
  }
  finder(0, 0); finder(14, 0); finder(0, 14);
}
// a small amber cup glyph: the KafeKita mark (drawn, not a third-party logo)
export function drawMark(c, x, y, s, col = C.accent) {
  c.save(); c.translate(x, y); c.scale(s / 100, s / 100);
  c.fillStyle = col; c.beginPath(); c.moveTo(-40, -20); c.lineTo(40, -20); c.lineTo(32, 30); c.quadraticCurveTo(30, 40, 20, 40); c.lineTo(-20, 40); c.quadraticCurveTo(-30, 40, -32, 30); c.closePath(); c.fill();
  c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); c.arc(44, 6, 13, -1.4, 1.4); c.stroke();
  c.lineCap = 'round'; for (const sx of [-15, 5]) { c.beginPath(); c.moveTo(sx, -32); c.bezierCurveTo(sx - 8, -42, sx + 8, -50, sx, -62); c.stroke(); }
  c.restore();
}

// a tent card standing on the table: "MEJA 7", the QR, "scan / tap NFC"; userData.front, w, h
export function makeTent(world, w = .056, h = .07) {
  const g = new THREE.Group(), PW = 240, PH = 300;
  const [cv, c] = K.canvas(PW, PH, 3);
  c.fillStyle = C.card; K.rr(c, 0, 0, PW, PH, 18); c.fill();
  c.fillStyle = C.accent; K.rr(c, 0, 0, PW, 64, 18); c.fill(); c.fillRect(0, 40, PW, 24);
  K.txt(c, 'MEJA 7', PW / 2, 34, { size: 40, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
  drawQR(c, 52, 82, 136, 11);
  K.txt(c, 'scan · tap NFC', PW / 2, 258, { size: 24, wt: 700, font: K.SANS, col: C.ink, align: 'center' });
  drawMark(c, PW / 2, 286, 18);
  const face = new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .8 }), plain = mat(C.card, .85);
  const lean = .2, f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0012), [plain, plain, plain, plain, face, plain]), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0012), plain);
  const dz = Math.sin(lean) * h / 2, hy = Math.cos(lean) * h / 2;
  f.position.set(0, hy, dz); f.rotation.x = -lean; b.position.set(0, hy, -dz); b.rotation.x = lean; g.add(f, b);
  g.userData = { front: f, w, h, qr: V(0, hy + h * .05, dz + .002) };
  return shadow(g);
}
// the NFC sticker lying on the table: a disc with "NFC"
export function makeNfc(world) {
  const [cv, c] = K.canvas(160, 160, 2);
  c.fillStyle = C.ink; c.beginPath(); c.arc(80, 80, 78, 0, 7); c.fill();
  c.strokeStyle = C.accent; c.lineWidth = 7; c.lineCap = 'round'; for (const r of [22, 36, 50]) { c.beginPath(); c.arc(56, 80, r, -.7, .7); c.stroke(); }
  K.txt(c, 'NFC', 92, 82, { size: 34, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
  const g = new THREE.Group();
  const d = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .0016, 40), [mat(C.ink, .6), new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .6 }), mat(C.ink, .6)]);
  d.position.y = .0008; g.add(d);
  return shadow(g);
}
// a small number stand ("7") for the rush, before the tent card arrives
export function makeNumber(world) {
  const g = new THREE.Group(), [cv, c] = K.canvas(120, 120, 2);
  c.fillStyle = C.ink; K.rr(c, 0, 0, 120, 120, 16); c.fill(); K.txt(c, '7', 60, 64, { size: 84, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
  const b = new THREE.Mesh(rb(.022, .024, .008, .002), [mat(C.ink, .6), mat(C.ink, .6), mat(C.ink, .6), mat(C.ink, .6), new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .6 }), mat(C.ink, .6)]);
  b.position.y = .012; g.add(b);
  return shadow(g);
}

// ── phone: a slab with a screen; userData.show(state, arg) redraws; screen faces +z ──
export const PHONE = { w: .024, h: .046, t: .004 };
const PW = 260, PH = 500;
function phoneHeader(c, title, sub) {
  c.fillStyle = C.accent; c.fillRect(0, 0, PW, 92);
  drawMark(c, 36, 48, 34, '#fff');
  K.txt(c, title, 66, 46, { size: 30, wt: 800, font: K.SANS, col: '#fff' });
  if (sub) { c.fillStyle = 'rgba(255,255,255,.25)'; K.rr(c, PW - 96, 28, 80, 36, 18); c.fill(); K.txt(c, sub, PW - 56, 47, { size: 20, wt: 800, font: K.SANS, col: '#fff', align: 'center' }); }
}
function drawPhone(c, st, a = 0) {
  c.fillStyle = '#fbfaf7'; c.fillRect(0, 0, PW, PH);
  if (st === 'home') { drawMark(c, PW / 2, 210, 120); K.txt(c, 'KafeKita', PW / 2, 320, { size: 40, wt: 800, font: K.SANS, align: 'center' }); return; }
  if (st === 'menu' || st === 'pick') {
    phoneHeader(c, 'Menu', 'MEJA 7');
    const rows = [['Kopi Susu', '22rb', '#8a5a36'], ['Es Teh', '12rb', '#c98a3a'], ['Roti Bakar', '18rb', '#d9a55a'], ['Air Mineral', '6rb', '#8fb8c9']];
    rows.forEach(([n, p, col], i) => {
      const y = 116 + i * 92, sel = st === 'pick' && i === 0;
      c.fillStyle = sel ? C.accent : '#fff'; K.rr(c, 14, y, PW - 28, 80, 16); c.fill();
      if (!sel) { c.strokeStyle = C.line; c.lineWidth = 3; K.rr(c, 14, y, PW - 28, 80, 16); c.stroke(); }
      c.fillStyle = col; c.beginPath(); c.arc(50, y + 40, 22, 0, 7); c.fill();
      K.txt(c, n, 84, y + 32, { size: i === 0 ? 30 : 24, wt: 800, font: K.SANS, col: sel ? '#fff' : C.ink });
      K.txt(c, p, 84, y + 60, { size: 20, wt: 500, col: sel ? '#fff' : C.mute });
      if (sel) { c.fillStyle = '#fff'; c.beginPath(); c.arc(PW - 44, y + 40, 18, 0, 7); c.fill(); K.tick(c, PW - 44, y + 40, 22, C.accent, 5); }
    });
    return;
  }
  if (st === 'note') {   // a = characters typed
    phoneHeader(c, 'Kopi Susu', 'MEJA 7');
    K.txt(c, 'Catatan', 20, 130, { size: 26, wt: 800, font: K.SANS, col: C.mute });
    c.fillStyle = '#fff'; K.rr(c, 14, 152, PW - 28, 96, 16); c.fill(); c.strokeStyle = C.accent; c.lineWidth = 5; K.rr(c, 14, 152, PW - 28, 96, 16); c.stroke();
    const s = 'Gula sedikit'.slice(0, Math.max(0, Math.min(12, a | 0)));
    const tw = K.txt(c, s, 30, 200, { size: 32, wt: 800, font: K.SANS, col: C.ink });
    if ((a | 0) < 12 || Math.floor(a * 2) % 2 === 0) { c.fillStyle = C.accent; c.fillRect(32 + tw, 182, 4, 38); }
    c.fillStyle = C.ink; K.rr(c, 14, 390, PW - 28, 76, 38); c.fill(); K.txt(c, 'Pesan', PW / 2, 428, { size: 30, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
    // a keyboard hint
    c.fillStyle = '#eceae5'; for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { K.rr(c, 16 + k * 39, 272 + r * 50, 34, 42, 8); c.fill(); }
    return;
  }
  if (st === 'qris') {
    phoneHeader(c, 'Bayar', 'MEJA 7');
    K.txt(c, 'QRIS', PW / 2, 136, { size: 40, wt: 800, font: K.SANS, align: 'center' });
    drawQR(c, 40, 168, 180, 23);
    K.txt(c, 'Rp 22.000', PW / 2, 400, { size: 38, wt: 800, font: K.SANS, align: 'center', col: C.ink });
    return;
  }
  if (st === 'paid') {
    phoneHeader(c, 'Bayar', 'MEJA 7');
    c.fillStyle = C.green; c.beginPath(); c.arc(PW / 2, 220, 74, 0, 7); c.fill(); K.tick(c, PW / 2, 222, 80, '#fff', 14);
    K.txt(c, 'LUNAS', PW / 2, 350, { size: 52, wt: 800, font: K.SANS, align: 'center', col: C.green });
    K.txt(c, 'Rp 22.000', PW / 2, 410, { size: 28, wt: 700, font: K.SANS, align: 'center', col: C.mute });
    return;
  }
  if (st === 'table') {
    phoneHeader(c, 'Kasir', '');
    K.txt(c, 'MEJA', PW / 2, 170, { size: 48, wt: 800, font: K.SANS, align: 'center', col: C.ink });
    K.txt(c, '7', PW / 2, 280, { size: 150, wt: 800, font: K.SANS, align: 'center', col: C.accent });
    K.txt(c, 'Rp 22.000', PW / 2, 412, { size: 30, wt: 700, font: K.SANS, align: 'center', col: C.mute });
    return;
  }
  if (st === 'dash') {   // the owner's sales report; a = 0..1 (bars and total count up)
    phoneHeader(c, 'Laporan', 'HARI INI');
    K.txt(c, 'Penjualan', 20, 128, { size: 24, wt: 700, font: K.SANS, col: C.mute });
    const tot = Math.round(4860 * Math.min(1, a)) * 1000;
    K.txt(c, 'Rp ' + tot.toLocaleString('id-ID'), 20, 172, { size: 38, wt: 800, font: K.SANS, col: C.ink });
    K.txt(c, `${Math.round(128 * Math.min(1, a))} pesanan`, 20, 214, { size: 24, wt: 700, font: K.SANS, col: C.green });
    const hs = [.35, .5, .42, .7, .62, .85, 1];
    hs.forEach((h, i) => { const u = Math.max(0, Math.min(1, a * 1.4 - i * .06)); const bh = 170 * h * u; c.fillStyle = i === 6 ? C.accent : '#d9dde2'; K.rr(c, 22 + i * 32, 440 - bh, 24, Math.max(2, bh), 6); c.fill(); });
    c.fillStyle = C.line; c.fillRect(16, 442, PW - 32, 3);
    return;
  }
}
export function makePhone(world, case_ = C.ink) {
  const g = new THREE.Group(), { w, h, t } = PHONE;
  const body = new THREE.Mesh(rb(w, h, t, .0035), mat(case_, .45)); g.add(body);
  const [cv, c] = K.canvas(PW, PH, 2), tex = world.tex(cv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w * .88, w * .88 * PH / PW), screenMat(tex)); scr.position.z = t / 2 + .0003; g.add(scr);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, .001, 16), mat('#111', .2)); lens.rotation.x = Math.PI / 2; lens.position.set(-w * .26, h * .36, -t / 2 - .0004); g.add(lens);
  let st = '';
  g.userData = { screen: scr, sw: w * .88, sh: w * .88 * PH / PW,
    show: (s, a = 0) => { const k = s + '|' + (typeof a === 'number' ? a.toFixed(2) : a); if (k === st) return; st = k; drawPhone(c, s, a); tex.needsUpdate = true; } };
  g.userData.show('home');
  return shadow(g);
}

// ── kitchen tablet on a stand, tilted back; userData.show(state, a) ──
const TW = 560, TH = 400;
function drawTablet(c, st, a = 0) {
  c.fillStyle = '#f7f6f2'; c.fillRect(0, 0, TW, TH);
  c.fillStyle = C.ink; c.fillRect(0, 0, TW, 70); drawMark(c, 38, 36, 34); K.txt(c, 'Dapur', 72, 37, { size: 32, wt: 800, font: K.SANS, col: '#fff' });
  if (st === 'idle') { K.txt(c, 'menunggu pesanan…', TW / 2, 230, { size: 30, wt: 700, font: K.SANS, col: C.mute, align: 'center' }); return; }
  // the order card
  const done = st === 'done';
  c.fillStyle = '#fff'; K.rr(c, 20, 88, TW - 40, 294, 22); c.fill(); c.strokeStyle = done ? C.green : C.accent; c.lineWidth = 6; K.rr(c, 20, 88, TW - 40, 294, 22); c.stroke();
  c.fillStyle = C.accent; K.rr(c, 40, 104, 230, 84, 18); c.fill(); K.txt(c, 'MEJA 7', 155, 147, { size: 54, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
  if (done) { c.fillStyle = C.green; K.rr(c, TW - 200, 110, 160, 72, 36); c.fill(); K.txt(c, 'SIAP', TW - 138, 147, { size: 34, wt: 800, font: K.SANS, col: '#fff', align: 'center' }); K.tick(c, TW - 70, 147, 28, '#fff', 6); }
  K.txt(c, 'Kopi Susu  ×1', 42, 232, { size: 46, wt: 800, font: K.SANS, col: C.ink });
  const hl = Math.max(0, Math.min(1, a));
  c.fillStyle = `rgba(232,137,12,${.14 + .3 * hl})`; K.rr(c, 40, 272, TW - 80, 92, 18); c.fill();
  c.strokeStyle = C.accent; c.lineWidth = 4 + 4 * hl; K.rr(c, 40, 272, TW - 80, 92, 18); c.stroke();
  K.txt(c, 'Gula sedikit', 64, 320, { size: 50, wt: 800, font: K.SANS, col: '#9a5a06' });
}
export const TABLET = { w: .078, h: .056 };
export function makeTablet(world) {
  const g = new THREE.Group(), { w, h } = TABLET;
  const stand = new THREE.Mesh(rb(.03, .006, .03, .002), mat(CHAR, .5)); stand.position.y = .003; g.add(stand);
  const arm = new THREE.Mesh(rb(.006, .03, .006, .002), mat(CHAR, .5)); arm.position.set(0, .016, -.004); arm.rotation.x = -.35; g.add(arm);
  const panel = new THREE.Group(); panel.position.set(0, .034 + h / 2 * Math.cos(.5) - .006, .0); panel.rotation.x = -.5; g.add(panel);
  const body = new THREE.Mesh(rb(w + .006, h + .006, .004, .003), mat(CHAR, .45)); panel.add(body);
  const [cv, c] = K.canvas(TW, TH, 2), tex = world.tex(cv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat(tex)); scr.position.z = .0022; panel.add(scr);
  let st = '';
  g.userData = { screen: scr, w, h,
    show: (s, a = 0) => { const k = s + '|' + a.toFixed(2); if (k === st) return; st = k; drawTablet(c, s, a); tex.needsUpdate = true; } };
  g.userData.show('idle');
  return shadow(g);
}

// ── the receipt printer at the front end of the counter; the paper comes out of the top and leans towards the viewer ──
const RW = 150, RH = 300;
function drawReceipt(c) {
  c.fillStyle = '#fffefb'; c.fillRect(0, 0, RW, RH);
  K.txt(c, 'KafeKita', RW / 2, 26, { size: 18, wt: 800, font: K.SANS, col: C.mute, align: 'center' });
  K.txt(c, 'MEJA 7', RW / 2, 70, { size: 38, wt: 800, font: K.SANS, col: C.ink, align: 'center' });
  c.fillStyle = C.ink; for (let x = 10; x < RW - 10; x += 10) c.fillRect(x, 100, 6, 2);
  K.txt(c, 'Kopi Susu  1x', 12, 128, { size: 20, wt: 800, font: K.SANS });
  K.txt(c, '· Gula sedikit', 12, 156, { size: 18, wt: 700, font: K.SANS, col: '#9a5a06' });
  for (let x = 10; x < RW - 10; x += 10) c.fillRect(x, 180, 6, 2);
  K.txt(c, 'Rp 22.000', 12, 208, { size: 22, wt: 800, font: K.SANS });
  K.txt(c, 'LUNAS', RW - 12, 240, { size: 18, wt: 800, font: K.SANS, col: C.green, align: 'right' });
  c.fillStyle = '#e9e5dd'; for (let x = 0; x < RW; x += 12) { c.beginPath(); c.moveTo(x, RH); c.lineTo(x + 6, RH - 6); c.lineTo(x + 12, RH); c.fill(); }
}
export const RECEIPT = { w: .034, h: .068 };
export function makePrinter(world) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(rb(.05, .026, .044, .006), mat(CHAR, .45)); b.position.y = .013; g.add(b);
  const lid = new THREE.Mesh(rb(.046, .004, .03, .002), mat('#3a3f46', .4)); lid.position.set(0, .027, -.004); g.add(lid);
  const led = new THREE.Mesh(new THREE.SphereGeometry(.0018, 10, 8), new THREE.MeshBasicMaterial({ color: C.green })); led.position.set(.018, .02, .0222); g.add(led);
  const [cv, c] = K.canvas(RW, RH, 3); drawReceipt(c);
  const tex = world.tex(cv);
  // the paper: a plane whose visible length grows (clip by scaling + uv offset)
  const pg = new THREE.PlaneGeometry(RECEIPT.w, RECEIPT.h); pg.translate(0, RECEIPT.h / 2, 0);
  const paper = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: tex, roughness: .85, side: THREE.DoubleSide }));
  const holder = new THREE.Group(); holder.position.set(0, .028, .008); holder.rotation.x = -.42; g.add(holder); holder.add(paper);
  g.userData = { paper, holder, out: u => { u = Math.max(.001, Math.min(1, u)); paper.scale.y = u; tex.offset.y = 1 - u; tex.repeat.y = u; paper.visible = u > .01; } };
  tex.repeat.set(1, 1); g.userData.out(0);
  return shadow(g);
}

// ── the paper pad and the order slips of the rush ──
export function makePad() {
  const g = new THREE.Group();
  const p = new THREE.Mesh(rb(.04, .004, .05, .0015), mat('#fbf6e9', .9)); p.position.y = .002; g.add(p);
  for (let k = 0; k < 5; k++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(.028, .0016), mat('#9aa3ad', .9)); l.rotation.x = -Math.PI / 2; l.position.set(-.002, .0043, -.016 + k * .008); g.add(l); }
  return shadow(g);
}
export function makePen() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0018, .03, 12), mat('#2a3042', .35)); g.add(body);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.0018, .006, 12), mat('#c9ccd4', .3, { metalness: .5 })); tip.position.y = -.018; tip.rotation.x = Math.PI; g.add(tip);
  return shadow(g);
}
export const slipGeo = () => rb(.024, .0012, .03, .0005);

// ── cups, glass, sugar ──
// a paper take-away cup with a sleeve and a label ("MEJA 3") facing +z
export function makePaperCup(world, label = 'MEJA 3') {
  const g = new THREE.Group(), r = .015, h = .04;
  g.add(new THREE.Mesh(lathe([[0, 0], [r * .74, 0], [r, h], [r * .95, h], [0, h]], 40), mat('#f4efe6', .7)));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.04, r * 1.04, .004, 40), mat('#e9e4da', .5)); lid.position.y = h + .002; g.add(lid);
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(r * .93, r * .84, .016, 40, 1, true), mat('#b98a5a', .85, { side: THREE.DoubleSide })); sleeve.position.y = h * .5; g.add(sleeve);
  const [cv, c] = K.canvas(180, 90, 3); c.fillStyle = '#fff'; K.rr(c, 0, 0, 180, 90, 12); c.fill(); c.strokeStyle = C.red; c.lineWidth = 6; K.rr(c, 3, 3, 174, 84, 10); c.stroke();
  K.txt(c, label, 90, 47, { size: 50, wt: 800, font: K.SANS, col: C.red, align: 'center' });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.026, .013), new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .7 }));
  lab.position.set(0, h * .78, r * .98 + .0012); lab.rotation.x = -.18; g.add(lab);
  g.userData = { label: lab, lw: .026, lh: .013, h };
  return shadow(g);
}
// a tall glass of iced kopi susu: coffee over milk, ice; userData.fill(u) raises the coffee
export function makeGlass() {
  const g = new THREE.Group(), r = .014, h = .042;
  const glass = new THREE.Mesh(lathe([[0, 0], [r * .86, 0], [r, h], [r * .93, h], [r * .8, .003], [0, .003]], 40), new THREE.MeshStandardMaterial({ color: '#e2eef2', roughness: .06, transparent: true, opacity: .35, depthWrite: false }));
  glass.renderOrder = 3; g.add(glass);
  const milk = new THREE.Mesh(new THREE.CylinderGeometry(r * .88, r * .8, h * .45, 32), mat(MILK, .3)); milk.position.y = .003 + h * .225; g.add(milk);
  const cof = new THREE.Mesh(new THREE.CylinderGeometry(r * .9, r * .88, h * .35, 32), mat('#9b6a45', .25)); cof.position.y = .003 + h * .45 + h * .175; g.add(cof);
  for (let k = 0; k < 3; k++) { const ice = new THREE.Mesh(rb(.008, .008, .008, .002), new THREE.MeshStandardMaterial({ color: '#f2f8fa', roughness: .1, transparent: true, opacity: .75 })); ice.position.set((k - 1) * .006, h * .82, (k % 2 - .5) * .006); ice.rotation.set(k, k * 2, 0); g.add(ice); }
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, .05, 10), mat(C.accent, .5)); straw.position.set(.004, h * .85, 0); straw.rotation.z = -.2; g.add(straw);
  g.userData = { h, r, top: V(0, h, 0) };
  return shadow(g);
}
// the sugar canister with a standing label "GULA"
export function makeSugar(world) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, .036, 32), mat('#f6f1e8', .35)); body.position.y = .018; g.add(body);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .006, 32), mat(WOOD, .5)); lid.position.y = .039; g.add(lid);
  const [cv, c] = K.canvas(160, 80, 3); c.fillStyle = C.card; K.rr(c, 0, 0, 160, 80, 12); c.fill(); c.strokeStyle = C.ink; c.lineWidth = 5; K.rr(c, 3, 3, 154, 74, 10); c.stroke();
  K.txt(c, 'GULA', 80, 42, { size: 46, wt: 800, font: K.SANS, col: C.ink, align: 'center' });
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.026, .013), new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .7 }));
  lab.position.set(0, .02, .0172); g.add(lab);
  g.userData = { label: lab, lw: .026, lh: .013, top: V(0, .042, 0) };
  return shadow(g);
}
// a long bar spoon with a heap of sugar; userData.fill(u) 0..1 (the heap)
export function makeSpoon() {
  const g = new THREE.Group(), steel = mat(STEEL, .25, { metalness: .7 });
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.0065, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(STEEL, .25, { metalness: .7, side: THREE.DoubleSide })); bowl.position.y = .0065; g.add(bowl);
  const handle = new THREE.Mesh(rb(.05, .0018, .003, .0008), steel); handle.position.set(.028, .0062, 0); g.add(handle);
  const heap = new THREE.Mesh(new THREE.SphereGeometry(.0062, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ffffff', .9)); heap.position.y = .0058; g.add(heap);
  g.userData = { fill: u => { heap.visible = u > .02; heap.scale.set(Math.sqrt(Math.max(.05, u)) , Math.max(.05, u) * 1.1, Math.sqrt(Math.max(.05, u))); } };
  g.userData.fill(0);
  return shadow(g);
}

// ── standing cards: the title and the call to action ──
function tent(world, w, h, draw, PWc, PHc) {
  const g = new THREE.Group(), [cv, c] = K.canvas(PWc, PHc, 2); draw(c);
  const face = new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .8 }), plain = mat(C.card, .85);
  const lean = .16, f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0016), [plain, plain, plain, plain, face, plain]), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0016), plain);
  const dz = Math.sin(lean) * h / 2, hy = Math.cos(lean) * h / 2;
  f.position.set(0, hy, dz); f.rotation.x = -lean; b.position.set(0, hy, -dz); b.rotation.x = lean; g.add(f, b);
  g.userData = { front: f, w, h };
  return shadow(g);
}
export function makeTitle(world) {
  return tent(world, .24, .135, c => {
    c.fillStyle = C.card; K.rr(c, 0, 0, 800, 450, 34); c.fill(); K.grain(c, 800, 450, 13, 7000); c.fillStyle = C.accent; c.fillRect(0, 0, 800, 22);
    drawMark(c, 108, 150, 120);
    K.txt(c, 'Kafe', 196, 150, { size: 112, wt: 800, font: K.SANS, ls: -2 });
    const kw = K.txt(c, 'Kafe', 196, 150, { size: 112, wt: 800, font: K.SANS, ls: -2 }); K.txt(c, 'Kita', 196 + kw, 150, { size: 112, wt: 800, font: K.SANS, ls: -2, col: C.accent });
    c.fillStyle = C.line; c.fillRect(56, 248, 688, 4);
    K.txt(c, 'Kelola Kafe Jadi', 56, 312, { size: 62, wt: 800, font: K.SANS });
    K.txt(c, 'Lebih Tenang', 56, 388, { size: 62, wt: 800, font: K.SANS, col: C.teal });
  }, 800, 450);
}
export function makeCta(world) {
  return tent(world, .124, .0775, c => {
    c.fillStyle = C.ink; K.rr(c, 0, 0, 640, 400, 34); c.fill();
    K.txt(c, 'Ketik', 44, 74, { size: 50, wt: 700, font: K.SANS, col: '#c9ced6' });
    c.fillStyle = C.accent; K.rr(c, 186, 30, 290, 88, 44); c.fill(); K.txt(c, 'kafekita', 331, 76, { size: 56, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
    K.txt(c, 'di kolom komentar', 44, 168, { size: 52, wt: 800, font: K.SANS, col: '#fff' });
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(44, 214, 552, 3);
    K.txt(c, 'coba', 44, 278, { size: 52, wt: 700, font: K.SANS, col: '#c9ced6' });
    K.txt(c, 'GRATIS', 170, 278, { size: 60, wt: 800, font: K.SANS, col: C.mustard });
    K.txt(c, '3 minggu', 44, 350, { size: 60, wt: 800, font: K.SANS, col: '#fff' });
    // a little speech bubble
    c.fillStyle = C.accent; c.beginPath(); c.roundRect(470, 270, 120, 84, 20); c.fill(); c.beginPath(); c.moveTo(500, 350); c.lineTo(490, 380); c.lineTo(530, 352); c.fill();
    for (const x of [500, 530, 560]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, 312, 9, 0, 7); c.fill(); }
  }, 640, 400);
}

// ── marks (billboards): a red "!" (shout), a dark cloud (worry), sparkles (glad), a tick / cross badge ──
const inkHull = new THREE.MeshBasicMaterial({ color: '#1c1612', side: THREE.BackSide });
const flatM = c => new THREE.MeshBasicMaterial({ color: c });
const withHull = (geoF, col, w = .0012) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geoF(0), flatM(col)), new THREE.Mesh(geoF(w), inkHull)); return g; };
export function makeBang(s = .03, col = C.red) {
  const g = new THREE.Group();
  const bar = withHull(w => new THREE.CapsuleGeometry(s * .11 + w, s * .5, 6, 12), col); bar.position.y = s * .55; g.add(bar);
  const dot = withHull(w => new THREE.SphereGeometry(s * .12 + w, 16, 12), col); dot.position.y = 0; g.add(dot);
  return g;
}
export function makeCloud(s = .03) {
  const g = new THREE.Group();
  for (const [x, y, r] of [[-.5, 0, .42], [0, .18, .55], [.5, 0, .42], [0, -.12, .45]]) { const p = withHull(w => new THREE.SphereGeometry(s * r + w, 20, 14), '#5b5550', .0015); p.position.set(x * s, y * s, 0); p.scale.z = .55; g.add(p); }
  for (const x of [-.3, .05, .4]) { const d = new THREE.Mesh(new THREE.CapsuleGeometry(s * .05, s * .22, 4, 8), flatM('#5b5550')); d.position.set(x * s, -.7 * s, 0); d.rotation.z = .3; g.add(d); }
  return g;
}
export function makeSparkle(s = .012, col = C.accent) {
  const star = k => { const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 2, r = (i % 2 ? s * .32 : s) * k; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(sh); };
  const g = new THREE.Group(), back = new THREE.Mesh(star(1.28), flatM('#1c1612')); back.position.z = -.0006; g.add(back, new THREE.Mesh(star(1), flatM(col)));
  return g;
}
// a round badge with a tick (green) or a cross (red), flat with an ink rim
export function makeBadge(ok = true, r = .012) {
  const g = new THREE.Group(), col = ok ? C.green : C.red;
  const rim = new THREE.Mesh(new THREE.CircleGeometry(r * 1.12, 32), flatM('#1c1612')); rim.position.z = -.0005; g.add(rim);
  g.add(new THREE.Mesh(new THREE.CircleGeometry(r, 32), flatM(col)));
  const wm = flatM('#ffffff'), L = (a, b) => { const d = b.clone().sub(a), m = new THREE.Mesh(new THREE.CapsuleGeometry(r * .13, d.length(), 4, 8), wm); m.position.copy(a).add(b).multiplyScalar(.5); m.position.z = .0005; m.rotation.z = Math.atan2(d.y, d.x) - Math.PI / 2; return m; };
  if (ok) { g.add(L(V(-r * .45, 0, 0), V(-r * .1, -r * .35, 0)), L(V(-r * .1, -r * .35, 0), V(r * .5, r * .35, 0))); }
  else { g.add(L(V(-r * .4, -r * .4, 0), V(r * .4, r * .4, 0)), L(V(-r * .4, r * .4, 0), V(r * .4, -r * .4, 0))); }
  return g;
}
// the order card that flies from the phone to the kitchen: a small slab with "MEJA 7 · Kopi Susu · Gula sedikit"
export function makeOrderCard(world) {
  const g = new THREE.Group(), [cv, c] = K.canvas(240, 150, 3);
  c.fillStyle = '#fff'; K.rr(c, 0, 0, 240, 150, 18); c.fill(); c.strokeStyle = C.accent; c.lineWidth = 6; K.rr(c, 3, 3, 234, 144, 16); c.stroke();
  c.fillStyle = C.accent; K.rr(c, 14, 14, 112, 40, 12); c.fill(); K.txt(c, 'MEJA 7', 70, 35, { size: 26, wt: 800, font: K.SANS, col: '#fff', align: 'center' });
  K.txt(c, 'Kopi Susu', 16, 82, { size: 30, wt: 800, font: K.SANS });
  K.txt(c, 'Gula sedikit', 16, 120, { size: 26, wt: 800, font: K.SANS, col: '#9a5a06' });
  const f = new THREE.Mesh(rb(.032, .02, .002, .002), [mat('#fff', .8), mat('#fff', .8), mat('#fff', .8), mat('#fff', .8), new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .7, emissive: 0xffffff, emissiveMap: world.tex(cv), emissiveIntensity: .2 }), mat('#fff', .8)]);
  g.add(f);
  return shadow(g);
}
