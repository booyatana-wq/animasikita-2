// Props for "Apa yang terjadi jika manusia tidak minum 1 bulan": rounded, lit, toy-like, sized for a person 14 × .018 = .252 tall.
// Every builder returns a THREE.Group whose origin is the middle of its foot (it stands on y = 0) and keeps its moving parts in userData.
// The café table, an empty cup, a desk calendar "1 BULAN" (with a red stamp), four urine-colour cards on a slanted stand,
// an hourglass "3 HARI" nearly run out, a glass of water, the title tent, and the marks over a head (?, dizzy stars, sparkles).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as K from './cards.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rb = (w, h, d, r = .003) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const mat = (col, r = .5, extra = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: r, ...extra });
const shadow = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
export const CERAMIC = '#f6f1e8', WOOD = '#b07a4a', SAND = '#e2b25a', WATER = '#8fc6e4';
// the four urine colours, pale yellow to dark brown, and what each one means
export const SWATCH = [['#f4ecae', 'CUKUP'], ['#efcb45', 'KURANG'], ['#d38a22', 'PEKAT'], ['#7d4a22', 'BAHAYA']];

// the café table: teal body, cream top; top surface at y = TOP, the people stand behind it (z < -D/2)
export const TABLE = { w: .64, d: .2, TOP: .078 };
export function makeTable() {
  const g = new THREE.Group(), { w, d, TOP } = TABLE;
  const body = new THREE.Mesh(rb(w, TOP - .006, d, .012), mat('#3f6f7d', .6)); body.position.y = (TOP - .006) / 2; g.add(body);
  const top = new THREE.Mesh(rb(w + .016, .008, d + .014, .0035), mat('#f4e3b5', .7)); top.position.y = TOP - .004; g.add(top);
  const kick = new THREE.Mesh(rb(w - .02, .01, d + .002, .003), mat('#2f5662', .7)); kick.position.y = .005; g.add(kick);
  for (let k = 0; k < 8; k++) { const s = new THREE.Mesh(rb(.0025, TOP - .03, .002, .001), mat('#36616e', .6)); s.position.set(-w / 2 + .06 + k * (w - .12) / 7, (TOP - .006) / 2 + .002, d / 2 + .0002); g.add(s); }
  return shadow(g);
}

// a ceramic cup, empty: the inside shows its dry bottom; handle towards -x
export function makeCup(r = .017, h = .03, col = CERAMIC) {
  const g = new THREE.Group(), m = mat(col, .32);
  g.add(new THREE.Mesh(lathe([[0, 0], [r * .7, 0], [r * .78, .002], [r * .9, h * .3], [r, h], [r * .9, h], [r * .82, h * .32], [r * .66, .004], [0, .004]], 48), m));
  const stain = new THREE.Mesh(new THREE.RingGeometry(r * .45, r * .62, 32), mat('#e2d6c2', .6)); stain.rotation.x = -Math.PI / 2; stain.position.y = .0045; g.add(stain);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(h * .27, r * .15, 10, 24, Math.PI * 1.15), m); handle.rotation.z = Math.PI / 2 + .25; handle.position.set(-r * .98, h * .52, 0); g.add(handle);
  g.userData = { r, h, handle: V(-r * 1.5, h * .52, 0) };
  return shadow(g);
}

// a glass tumbler of water; userData.level(u) 0..1, grip (local, the side facing -x)
export function makeGlass(r = .0135, h = .04) {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(lathe([[0, 0], [r * .9, 0], [r, .003], [r * 1.08, h], [r * 1.0, h], [r * .92, .004], [0, .004]], 40),
    new THREE.MeshStandardMaterial({ color: '#e8f2f6', roughness: .06, transparent: true, opacity: .38, depthWrite: false }));
  glass.renderOrder = 3; g.add(glass);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(r * .98, r * .9, 1, 32), new THREE.MeshStandardMaterial({ color: WATER, roughness: .08, transparent: true, opacity: .78 }));
  water.renderOrder = 2; g.add(water);
  const top = new THREE.Mesh(new THREE.CircleGeometry(r * .98, 32), mat('#bfe2f3', .05, { emissive: '#2a5a74', emissiveIntensity: .15 })); top.rotation.x = -Math.PI / 2; g.add(top);
  const glint = new THREE.Mesh(rb(.0016, h * .6, .0008, .0006), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7 })); glint.position.set(r * .55, h * .52, r * .82); g.add(glint);
  const level = u => { const hh = Math.max(.0005, (h - .008) * u); water.scale.y = hh; water.position.y = .004 + hh / 2; top.position.y = .004 + hh + .0002; water.visible = top.visible = u > .02; };
  level(1);
  g.userData = { level, r, h, grip: V(-r * 1.6, h * .5, 0) };
  return shadow(g);
}

// a desk calendar (a tent card on a wooden foot): "1 BULAN"; userData.stamp(s): a red cross over the page (0..1)
export function makeCalendar(world) {
  const w = .07, h = .062, g = new THREE.Group(), lean = .32;
  const [cv, c] = K.canvas(350, 310, 2);
  c.fillStyle = K.COL.card; K.rr(c, 0, 0, 350, 310, 22); c.fill(); K.grain(c, 350, 310, 4, 2500);
  c.fillStyle = K.COL.teal; K.rr(c, 0, 0, 350, 74, 22); c.fill(); c.fillRect(0, 40, 350, 34);
  for (const x of [95, 255]) { c.fillStyle = '#20252b'; c.beginPath(); c.arc(x, 22, 13, 0, 7); c.fill(); c.fillStyle = '#c9ccd1'; c.fillRect(x - 4, 0, 8, 26); }
  K.txt(c, 'KALENDER', 175, 54, { size: 26, wt: 500, col: '#ffffff', align: 'center', ls: 6 });
  K.txt(c, '1', 175, 160, { size: 132, wt: 800, font: K.SANS, align: 'center' });
  K.txt(c, 'BULAN', 175, 260, { size: 66, wt: 800, font: K.SANS, align: 'center', col: K.COL.accent, ls: 2 });
  const face = new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .8 }), plain = mat(K.COL.card, .85);
  const dz = Math.sin(lean) * h / 2, hy = Math.cos(lean) * h / 2;
  const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0016), [plain, plain, plain, plain, face, plain]); f.position.set(0, hy + .004, dz); f.rotation.x = -lean;
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0016), plain); b.position.set(0, hy + .004, -dz); b.rotation.x = lean;
  const foot = new THREE.Mesh(rb(w + .006, .006, h * .75, .002), mat(WOOD, .6)); foot.position.y = .003;
  g.add(f, b, foot);
  // the stamp: two red bars across the page (on the front face, in its plane)
  const stamp = new THREE.Group(); stamp.position.set(0, 0, .0016); f.add(stamp);
  for (const a of [.75, -.75]) { const bar = new THREE.Mesh(rb(.075, .009, .002, .0035), new THREE.MeshStandardMaterial({ color: K.COL.red, roughness: .5, emissive: K.COL.red, emissiveIntensity: .25 })); bar.rotation.z = a; stamp.add(bar); }
  stamp.visible = false;
  g.userData = { front: f, w, h, stamp: s => { stamp.visible = s > .002; stamp.scale.setScalar(Math.max(.002, s)); } };
  return shadow(g);
}

// a urine-colour card: a drop in its colour over the word; w × h, faces +z (the stand tilts it)
function drawSwatch(c, col, word, k) {
  const w = 300, h = 420; c.clearRect(0, 0, w, h);
  c.fillStyle = K.COL.card; K.rr(c, 0, 0, w, h, 26); c.fill(); K.grain(c, w, h, 11 + k, 1800);
  c.strokeStyle = '#d9dde2'; c.lineWidth = 6; K.rr(c, 8, 8, w - 16, h - 16, 20); c.stroke();
  c.fillStyle = col; K.rr(c, 26, 26, w - 52, 230, 18); c.fill();
  // a drop on the swatch, outlined in ink
  c.save(); c.translate(w / 2, 150); c.fillStyle = 'rgba(255,255,255,.28)'; c.strokeStyle = '#20252b'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(0, -78); c.bezierCurveTo(30, -30, 56, 4, 56, 30); c.arc(0, 30, 56, 0, Math.PI); c.bezierCurveTo(-56, 4, -30, -30, 0, -78); c.closePath(); c.fill(); c.stroke();
  c.restore();
  const wc = k === 0 ? K.COL.green : k >= 2 ? K.COL.red : K.COL.ink;
  K.txt(c, word, w / 2, 340, { size: word.length > 5 ? 62 : 70, wt: 800, font: K.SANS, align: 'center', col: wc });
}
export const CARD = { w: .036, h: .05, gap: .041, lean: .95 };
export function makeSwatchCard(world, k) {
  const g = new THREE.Group(), [cv, c] = K.canvas(300, 420, 2); drawSwatch(c, SWATCH[k][0], SWATCH[k][1], k);
  const face = new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .75 }), plain = mat('#eceae4', .8);
  const card = new THREE.Mesh(new THREE.BoxGeometry(CARD.w, CARD.h, .0014), [plain, plain, plain, plain, face, plain]);
  card.position.y = CARD.h / 2; g.add(card);
  g.userData = { face: card, word: SWATCH[k][1] };
  return shadow(g);
}
// the slanted stand the cards rest on: n slots along x, the cards lean back by CARD.lean
export function makeStand(n = 4) {
  const g = new THREE.Group(), L = n * CARD.gap + .012, ln = CARD.lean;
  const base = new THREE.Mesh(rb(L, .006, .046, .002), mat(WOOD, .6)); base.position.set(0, .003, -.006); g.add(base);
  // the backing board lies under the cards: same tilt, pushed back along the cards' normal (0, sin ln, cos ln)
  const back = new THREE.Mesh(rb(L, CARD.h * .92, .004, .0015), mat('#c58c58', .6)); back.rotation.x = -ln;
  back.position.set(0, .007 + Math.cos(ln) * CARD.h * .46 - Math.sin(ln) * .0029, .013 - Math.sin(ln) * CARD.h * .46 - Math.cos(ln) * .0029); g.add(back);
  const lip = new THREE.Mesh(rb(L, .006, .005, .002), mat(WOOD, .6)); lip.position.set(0, .008, .016); g.add(lip);
  g.userData = { slot: i => V((i - (n - 1) / 2) * CARD.gap, .007, .013), lean: ln };
  return shadow(g);
}

// an hourglass on wooden plates, with a small tent sign in front: "3 HARI"; userData.sand(u): u = sand left in the top (0..1), flow on/off
function drawHG(c, txt) {
  c.clearRect(0, 0, 400, 180); c.fillStyle = K.COL.card; K.rr(c, 0, 0, 400, 180, 24); c.fill(); K.grain(c, 400, 180, 9, 2000);
  c.strokeStyle = K.COL.red; c.lineWidth = 8; K.rr(c, 10, 10, 380, 160, 18); c.stroke();
  K.txt(c, txt, 200, 94, { size: 92, wt: 800, font: K.SANS, align: 'center', col: K.COL.red, ls: 2 });
}
export function makeHourglass(world) {
  const g = new THREE.Group(), R = .021, H = .066, wood = mat(WOOD, .55);
  for (const y of [.003, H - .003]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .006, 36), wood); p.position.y = y; g.add(p); }
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + .5, post = new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0018, H - .01, 10), wood); post.position.set(Math.cos(a) * R * .82, H / 2, Math.sin(a) * R * .82); g.add(post); }
  const y0 = .006, y1 = H - .006, ym = (y0 + y1) / 2, bulb = .0142;
  const prof = [[.0005, y0], [bulb * .85, y0 + .002], [bulb, y0 + .009], [bulb * .8, ym - .009], [.0024, ym - .0015], [.0024, ym + .0015], [bulb * .8, ym + .009], [bulb, y1 - .009], [bulb * .85, y1 - .002], [.0005, y1]];
  const glass = new THREE.Mesh(lathe(prof, 40), new THREE.MeshStandardMaterial({ color: '#eaf3f6', roughness: .05, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }));
  glass.renderOrder = 3; g.add(glass);
  const sm = mat(SAND, .9);
  const bot = new THREE.Mesh(new THREE.ConeGeometry(bulb * .95, 1, 32), sm); g.add(bot);
  const top = new THREE.Mesh(new THREE.ConeGeometry(bulb * .78, 1, 32), sm); top.rotation.x = Math.PI; g.add(top);
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(.0008, .0008, 1, 8), sm); g.add(stream);
  // the sign: a little tent in front of the hourglass
  const sw = .05, sh = .0225, lean = .5, [cv, c] = K.canvas(400, 180, 2); drawHG(c, '3 HARI');
  const face = new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .8 }), plain = mat(K.COL.card, .85);
  const sign = new THREE.Group(); sign.position.set(0, 0, .038); g.add(sign);
  const dz = Math.sin(lean) * sh / 2, hy = Math.cos(lean) * sh / 2;
  const f = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, .0014), [plain, plain, plain, plain, face, plain]); f.position.set(0, hy, dz); f.rotation.x = -lean; sign.add(f);
  const b = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, .0014), plain); b.position.set(0, hy, -dz); b.rotation.x = lean; sign.add(b);
  const sand = (u, flow = true) => {
    const ht = Math.max(.0004, .017 * Math.cbrt(Math.max(0, u))); top.scale.set(Math.cbrt(Math.max(.02, u)), ht, Math.cbrt(Math.max(.02, u))); top.position.y = ym + .002 + ht / 2; top.visible = u > .01;
    const hb = .004 + .014 * Math.cbrt(1 - u); bot.scale.set(1, hb, 1); bot.position.y = y0 + .001 + hb / 2;
    stream.visible = flow && u > .005; const s0 = ym, s1 = y0 + .001 + hb; stream.scale.y = s0 - s1; stream.position.y = (s0 + s1) / 2;
  };
  sand(.2);
  g.userData = { sand, sign: f, sw, sh, H };
  return shadow(g);
}

// the title tent on the table: the question, and the call to action
export function makeTitle(world) {
  const w = .19, h = .112, g = new THREE.Group();
  const [cv, c] = K.canvas(800, 472, 2);
  c.fillStyle = K.COL.card; K.rr(c, 0, 0, 800, 472, 34); c.fill(); K.grain(c, 800, 472, 11, 7000); c.fillStyle = K.COL.accent; c.fillRect(0, 0, 800, 20);
  K.txt(c, 'Tidak Minum', 52, 118, { size: 90, wt: 800, font: K.SANS, ls: -1 });
  const kw = K.txt(c, '1 Bulan', 52, 226, { size: 90, wt: 800, font: K.SANS, ls: -1 }); K.txt(c, '?', 52 + kw + 4, 226, { size: 90, wt: 800, font: K.SANS, col: K.COL.accent });
  c.fillStyle = K.COL.line; c.fillRect(52, 290, 696, 3);
  K.txt(c, 'CEK WARNA PIPISMU', 52, 372, { size: 60, wt: 800, font: K.SANS, col: K.COL.accent, ls: 0 });
  // a glass of water, drawn (top right, beside the question)
  c.save(); c.translate(300, -6); c.scale(.62, .62);
  c.strokeStyle = K.COL.ink; c.lineWidth = 14; c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = '#bfe2f3'; c.beginPath(); c.moveTo(612, 300); c.lineTo(728, 300); c.lineTo(716, 430); c.lineTo(624, 430); c.closePath(); c.fill();
  c.fillStyle = WATER; c.beginPath(); c.moveTo(616, 340); c.lineTo(724, 340); c.lineTo(716, 430); c.lineTo(624, 430); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(604, 280); c.lineTo(736, 280); c.lineTo(720, 438); c.lineTo(620, 438); c.closePath(); c.stroke();
  c.fillStyle = WATER; c.beginPath(); c.moveTo(670, 168); c.bezierCurveTo(688, 196, 704, 214, 704, 232); c.arc(670, 232, 34, 0, Math.PI); c.bezierCurveTo(636, 214, 652, 196, 670, 168); c.closePath(); c.fill(); c.stroke();
  c.restore();
  const face = new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .8 }), plain = new THREE.MeshStandardMaterial({ color: K.COL.card, roughness: .85 });
  const lean = .2, f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0014), [plain, plain, plain, plain, face, plain]), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0014), plain);
  const dz = Math.sin(lean) * h / 2, hy = Math.cos(lean) * h / 2;
  f.position.set(0, hy, dz); f.rotation.x = -lean; b.position.set(0, hy, -dz); b.rotation.x = lean; g.add(f, b);
  g.userData = { front: f, w, h };
  return shadow(g);
}

// marks: a red "?" (puzzled), sparkles (glad, or dizzy in mustard); flat fill + ink hull
const inkHull = new THREE.MeshBasicMaterial({ color: '#1c1612', side: THREE.BackSide });
const flatM = c => new THREE.MeshBasicMaterial({ color: c });
const withHull = (geoF, col, w = .0012) => { const g = new THREE.Group(); g.add(new THREE.Mesh(geoF(0), flatM(col)), new THREE.Mesh(geoF(w), inkHull)); return g; };
export function makeQuestion(s = .03, col = K.COL.red) {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([V(-.35, .62, 0), V(-.25, .9, 0), V(.12, .98, 0), V(.36, .74, 0), V(.2, .46, 0), V(0, .32, 0), V(0, .16, 0)].map(p => p.multiplyScalar(s)));
  g.add(withHull(w => new THREE.TubeGeometry(curve, 40, s * .1 + w, 10), col));
  const dot = withHull(w => new THREE.SphereGeometry(s * .12 + w, 16, 12), col); dot.position.y = -s * .06; g.add(dot);
  return g;
}
export function makeSparkle(s = .012, col = K.COL.accent) {
  const star = k => { const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 2, r = (i % 2 ? s * .32 : s) * k; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(sh); };
  const g = new THREE.Group(), back = new THREE.Mesh(star(1.28), flatM('#1c1612')); back.position.z = -.0006; g.add(back, new THREE.Mesh(star(1), flatM(col)));
  return g;
}
// a sweat drop (worry), flat with an ink hull
export function makeDrop(s = .012) {
  const sh = new THREE.Shape(); sh.moveTo(0, s); sh.bezierCurveTo(s * .4, s * .3, s * .6, -s * .1, s * .6, -s * .35); sh.absarc(0, -s * .35, s * .6, 0, Math.PI, true); sh.bezierCurveTo(-s * .6, -s * .1, -s * .4, s * .3, 0, s);
  const g = new THREE.Group(), geo = new THREE.ShapeGeometry(sh, 16), back = new THREE.Mesh(geo, flatM('#1c1612')); back.scale.setScalar(1.25); back.position.set(0, -s * .05, -.0006);
  g.add(back, new THREE.Mesh(geo, flatM('#bfe2f3')));
  return g;
}
