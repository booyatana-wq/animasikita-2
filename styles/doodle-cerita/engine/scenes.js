// Doodle Cerita sets (new): a timber warung with a tin roof, a rice field, a farmer's house, a village road with the cooperative barn and the
// market stall, and the props the story is told with. Simple shapes with flat painted textures (planks, zinc, burlap, plaster, tiles), metres.
// Every builder returns a Group placed by the caller, plus named anchors (world points the film and the camera use).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as K from './cards.js';
import { hash, clamp } from '/core/lib.js';

export const PAL = {
  plank: [214, 178, 128], plankDark: [176, 132, 84], post: '#8a5a32', zincTop: '#8d8378', zincUnder: '#4b3a2e', red: '#c4362b', yellow: '#f3cf4a',
  plaster: '#e9dcc4', tile: '#b5523a', rice: '#e3b64a', riceDark: '#b98a2a', leaf: '#3f8f3a', leafDark: '#2b6a2c', trunk: '#8c6239',
  burlap: '#d8c09a', notes: '#e86a6a', notesEdge: '#f4d6d0', ink: '#2a1d14', concrete: '#cbc3b4', green: '#3c9c6e', blue: '#2f6fb0',
};
const MATS = new Map();
export const mat = (col, r = .85, o = {}) => { const k = `${col}|${r}|${JSON.stringify(o)}`; if (!MATS.has(k)) MATS.set(k, new THREE.MeshStandardMaterial({ color: col, roughness: r, ...o })); return MATS.get(k); };
export const rb = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
export const box = (w, h, d, m, r = .01) => sh(new THREE.Mesh(r ? rb(w, h, d, r) : new THREE.BoxGeometry(w, h, d), m));
const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };

// ── painted textures ──
let TEX = null;
export function setTex(f) { TEX = f; }
const T = (cv, rep) => TEX(cv, rep);
function planksCanvas(base = PAL.plank, n = 8, vertical = false) {
  const px = 512, [c, x] = K.canvas(px, px, 1), w = px / n;
  for (let i = 0; i < n; i++) {
    const v = (hash(i * 3.7 + base[0]) - .5) * 26;
    x.fillStyle = `rgb(${base[0] + v},${base[1] + v * .85},${base[2] + v * .7})`;
    if (vertical) x.fillRect(i * w, 0, w, px); else x.fillRect(0, i * w, px, w);
    for (let g = 0; g < 9; g++) {
      x.strokeStyle = `rgba(110,72,38,${.08 + hash(i * 9 + g) * .1})`; x.lineWidth = 1.5; x.beginPath();
      for (let k = 0; k <= px; k += 16) { const o = (g + .5) * w / 9 + Math.sin(k / 70 + g + i) * 2.5; if (vertical) x.lineTo(i * w + o, k); else x.lineTo(k, i * w + o); }
      x.stroke();
    }
    x.fillStyle = 'rgba(80,50,26,.45)'; if (vertical) x.fillRect(i * w, 0, 3, px); else x.fillRect(0, i * w, px, 3);
    if (hash(i * 5.1) > .4) { x.fillStyle = 'rgba(60,40,20,.6)'; for (const k of [.1, .9]) { const p = k * px; if (vertical) { x.beginPath(); x.arc(i * w + w / 2, p, 3, 0, 7); x.fill(); } else { x.beginPath(); x.arc(p, i * w + w / 2, 3, 0, 7); x.fill(); } } }
  }
  K.grain(x, px, px, 2, 9000, 'rgba(60,36,16,.06)', 'rgba(255,240,210,.08)');
  return c;
}
function burlapCanvas(col = PAL.burlap) {
  const px = 256, [c, x] = K.canvas(px, px, 1); x.fillStyle = col; x.fillRect(0, 0, px, px);
  x.strokeStyle = 'rgba(110,80,40,.1)'; x.lineWidth = 2;
  for (let i = 0; i < px; i += 11) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, px); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(px, i); x.stroke(); }
  K.grain(x, px, px, 8, 3000, 'rgba(80,50,20,.1)', 'rgba(255,250,230,.1)');
  return c;
}
function plasterCanvas(col = PAL.plaster) {
  const px = 512, [c, x] = K.canvas(px, px, 1); x.fillStyle = col; x.fillRect(0, 0, px, px);
  for (let i = 0; i < 70; i++) { const cx = hash(i * 2.3) * px, cy = hash(i * 4.9) * px, r = 20 + hash(i) * 70, g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, hash(i * 7) < .5 ? 'rgba(170,140,100,.12)' : 'rgba(255,250,235,.15)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
  K.grain(x, px, px, 5, 14000, 'rgba(90,70,40,.07)', 'rgba(255,255,255,.1)');
  return c;
}
function tileCanvas() {
  const px = 256, [c, x] = K.canvas(px, px, 1); x.fillStyle = PAL.tile; x.fillRect(0, 0, px, px);
  for (let r = 0; r < 4; r++) { x.fillStyle = 'rgba(70,24,14,.35)'; x.fillRect(0, r * 64 + 56, px, 8); for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(70,24,14,.25)'; x.fillRect(k * 64 + (r % 2) * 32, r * 64, 4, 60); x.fillStyle = 'rgba(255,190,150,.14)'; x.fillRect(k * 64 + (r % 2) * 32 + 6, r * 64 + 4, 22, 46); } }
  return c;
}
function riceCanvas() {
  const px = 512, [c, x] = K.canvas(px, px, 1); x.fillStyle = PAL.rice; x.fillRect(0, 0, px, px);
  for (let i = 0; i < 1800; i++) { const cx = hash(i * 1.3) * px, cy = hash(i * 2.7) * px; x.strokeStyle = hash(i * 3.1) < .5 ? 'rgba(160,112,30,.35)' : 'rgba(255,226,130,.4)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + (hash(i) - .5) * 8, cy - 14); x.stroke(); }
  for (let r = 0; r < 8; r++) { x.fillStyle = 'rgba(150,100,30,.18)'; x.fillRect(0, r * 64 + 60, px, 4); }
  return c;
}
// a sign board face: background, border, one or two lines of text
export function signCanvas(lines, { w = 1200, h = 360, bg = PAL.red, fg = PAL.yellow, border = PAL.yellow, sizes = [150, 70], wts = [800, 800] } = {}) {
  const [c, x] = K.canvas(w, h, 1);
  x.fillStyle = bg; K.rr(x, 0, 0, w, h, 26); x.fill();
  x.strokeStyle = border; x.lineWidth = 16; K.rr(x, 18, 18, w - 36, h - 36, 18); x.stroke();
  K.grain(x, w, h, 6, 9000, 'rgba(0,0,0,.08)', 'rgba(255,255,255,.06)');
  const n = lines.length, tot = sizes.slice(0, n).reduce((a, b) => a + b * 1.08, 0); let y = h / 2 - tot / 2;
  lines.forEach((s, i) => { const sz = sizes[i] || sizes[sizes.length - 1]; y += sz * .54; fit(x, s, w / 2, y + sz * .04, w - 90, sz, wts[i] || 800, fg); y += sz * .54; });
  return c;
}
function fit(x, s, cx, cy, maxW, size, wt, col) {
  let sz = size; x.font = `${wt} ${sz}px ${K.SANS}`; while (x.measureText(s).width > maxW && sz > 10) { sz -= 2; x.font = `${wt} ${sz}px ${K.SANS}`; }
  K.txt(x, s, cx, cy, { size: sz, wt, col, align: 'center', font: K.SANS });
}
export function board(cv, w, h, d = .06, edge = PAL.post) {
  const g = new THREE.Group();
  g.add(box(w, h, d, mat(edge, .8), .015));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(w * .985, h * .96), new THREE.MeshStandardMaterial({ map: T(cv), roughness: .75 })); f.position.z = d / 2 + .002; g.add(f);
  g.userData.face = f;
  g.userData.corners = () => { g.updateWorldMatrix(true, false); return [V3(-w / 2, h / 2, d / 2), V3(w / 2, h / 2, d / 2), V3(-w / 2, -h / 2, d / 2), V3(w / 2, -h / 2, d / 2)].map(p => g.localToWorld(p)); };
  return g;
}
function zinc(w, d, under = PAL.zincUnder, top = PAL.zincTop, waves = 24) {
  const g = new THREE.PlaneGeometry(w, d, waves * 4, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) / w * waves * Math.PI * 2) * .025);
  g.computeVertexNormals();
  const grp = new THREE.Group();
  const a = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: top, roughness: .55, metalness: .25, side: THREE.FrontSide })); a.castShadow = true;
  const b = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: under, roughness: .9, side: THREE.BackSide })); b.receiveShadow = true;
  grp.add(a, b); return grp;
}

// ── props ──
export function makeSack(label = '', o = {}) {
  const g = new THREE.Group(), s = o.s || 1;
  const prof = [[0, 0], [.22, .005], [.29, .06], [.31, .24], [.29, .42], [.22, .53], [.11, .6], [.05, .63], [.06, .69], [.1, .73], [0, .74]].map(([r, y]) => new THREE.Vector2(r * s, y * s));
  const tex = T(burlapCanvas(o.col || PAL.burlap)); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 1.4);
  const body = sh(new THREE.Mesh(new THREE.LatheGeometry(prof, 28), new THREE.MeshStandardMaterial({ map: tex, roughness: .95 }))); body.scale.z = .75; g.add(body);
  const tie = sh(new THREE.Mesh(new THREE.TorusGeometry(.055 * s, .012 * s, 8, 16), mat('#7a5a32', .9))); tie.rotation.x = Math.PI / 2; tie.position.y = .66 * s; g.add(tie);
  if (label) {
    const [c, x] = K.canvas(256, 160, 1); x.clearRect(0, 0, 256, 160); x.strokeStyle = o.ink || '#2f6a3a'; x.lineWidth = 8; K.rr(x, 10, 10, 236, 140, 14); x.stroke();
    fit(x, label, 128, 82, 210, 64, 800, o.ink || '#2f6a3a');
    const l = new THREE.Mesh(new THREE.PlaneGeometry(.4 * s, .25 * s), new THREE.MeshStandardMaterial({ map: T(c), transparent: true, roughness: .9 })); l.position.set(0, .28 * s, .31 * s * .75 + .006); g.add(l); g.userData.label = planeCorners(l, .4 * s, .25 * s);
  }
  g.userData.h = .74 * s; return g;
}
// a stack of banknotes: set(n) shows the top n of N (each note .004 thick), with a red band; o.col for the notes
export function makeNotes(N = 40, o = {}) {
  const g = new THREE.Group(), w = .16, d = .075, th = .006;
  const [c, x] = K.canvas(320, 150, 1); x.fillStyle = o.col || PAL.notes; x.fillRect(0, 0, 320, 150); x.strokeStyle = 'rgba(120,20,20,.5)'; x.lineWidth = 6; x.strokeRect(10, 10, 300, 130);
  x.fillStyle = 'rgba(120,20,20,.55)'; x.beginPath(); x.arc(70, 75, 34, 0, 7); x.fill(); K.txt(x, 'Rp', 205, 75, { size: 60, wt: 800, col: 'rgba(110,20,20,.75)', align: 'center', font: K.SANS });
  const top = new THREE.MeshStandardMaterial({ map: T(c), roughness: .8 }), side = mat(PAL.notesEdge, .9);
  const geo = new THREE.BoxGeometry(w, th, d), im = new THREE.InstancedMesh(geo, [side, side, top, side, side, side], N); im.castShadow = true; im.receiveShadow = true; g.add(im);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < N; i++) { e.set(0, (hash(i * 3.3) - .5) * .12, 0); q.setFromEuler(e); v.set((hash(i * 1.7) - .5) * .008, th / 2 + i * th, (hash(i * 2.9) - .5) * .006); m4.compose(v, q, one); im.setMatrixAt(i, m4); }
  g.userData.set = n => { im.count = clamp(Math.round(n), 0, N); };
  g.userData.top = n => th * clamp(n, 0, N);
  g.userData.set(N); return g;
}
// a platform scale with a round dial; setNeedle(0..1)
export function makeScale() {
  const g = new THREE.Group();
  g.add(at(box(.6, .1, .5, mat('#4f7f8c', .6), .02), 0, .05, 0));
  g.add(at(box(.08, .7, .08, mat('#4f7f8c', .6), .02), 0, .45, -.2));
  const dial = new THREE.Group(); dial.position.set(0, .9, -.2); g.add(dial);
  dial.add(sh(new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .06, 32), mat('#4f7f8c', .6))).rotateX(Math.PI / 2));
  const [c, x] = K.canvas(256, 256, 1); x.fillStyle = '#fbf6ea'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill();
  x.strokeStyle = PAL.ink; x.lineWidth = 4; for (let k = 0; k <= 10; k++) { const a = -Math.PI * .75 + k / 10 * Math.PI * 1.5; x.beginPath(); x.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); x.lineTo(128 + Math.sin(a) * 112, 128 - Math.cos(a) * 112); x.stroke(); }
  K.txt(x, 'kg', 128, 190, { size: 34, wt: 800, col: PAL.ink, align: 'center', font: K.SANS });
  const face = new THREE.Mesh(new THREE.CircleGeometry(.15, 32), new THREE.MeshStandardMaterial({ map: T(c), roughness: .6 })); face.position.z = .031; dial.add(face);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(.012, .12, .004), mat(PAL.red, .5)); needle.geometry.translate(0, .05, 0); needle.position.z = .036; dial.add(needle);
  g.userData.setNeedle = u => { needle.rotation.z = Math.PI * .75 - u * Math.PI * 1.5; };
  g.userData.setNeedle(0); g.userData.top = .1; return g;
}
// a roadside price board on a stake: a fixed header, card A, and card B hinged at its top edge (setFlip(0..1) swings B down over A, like a flip chart).
// a, b: [price, small line]; colours per card. userData.head / userData.card: world-corner getters for readcheck.
export function makePriceBoard(a, b, { head = 'HARGA GABAH', colA = PAL.ink, colB = PAL.red } = {}) {
  const g = new THREE.Group();
  g.add(at(box(.08, 2.0, .08, mat(PAL.post, .8), .02), 0, 1.0, -.04));
  const hd = board(signCanvas([head], { w: 900, h: 240, bg: PAL.red, fg: '#ffffff', border: '#ffffff', sizes: [120] }), 1.1, .3, .05); hd.position.set(0, 2.02, .02); g.add(hd);
  const card = (lines, col) => signCanvas(lines, { w: 900, h: 560, bg: '#fbf3df', fg: col, border: PAL.ink, sizes: [210, 74], wts: [800, 700] });
  const ca = board(card(a, colA), 1.1, .68, .04); ca.position.set(0, 1.5, .02); g.add(ca);
  const piv = new THREE.Group(); piv.position.set(0, 1.84, .075); g.add(piv);
  const cb = board(card(b, colB), 1.1, .68, .02); cb.position.set(0, -.34, 0); piv.add(cb);
  g.userData.setFlip = u => { piv.visible = u > 0; piv.rotation.x = -Math.PI * (1 - u); };
  g.userData.setFlip(0);
  const quad = (x0, x1, y0, y1, z) => () => { g.updateWorldMatrix(true, false); return [V3(x0, y1, z), V3(x1, y1, z), V3(x0, y0, z), V3(x1, y0, z)].map(p => g.localToWorld(p)); };
  g.userData.head = quad(-.55, .55, 1.87, 2.17, .05); g.userData.card = quad(-.55, .55, 1.16, 1.84, .09);
  return g;
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
// world corners of a w×h plane mesh (for readcheck boxes)
export const planeCorners = (m, w, h) => () => { m.updateWorldMatrix(true, false); return [V3(-w / 2, h / 2, 0), V3(w / 2, h / 2, 0), V3(-w / 2, -h / 2, 0), V3(w / 2, -h / 2, 0)].map(p => m.localToWorld(p)); };
// a hanging price tag (string + card), text big
export function makeTag(text, col = PAL.yellow) {
  const g = new THREE.Group();
  const [c, x] = K.canvas(420, 220, 1); x.fillStyle = col; K.rr(x, 4, 4, 412, 212, 30); x.fill(); x.strokeStyle = PAL.ink; x.lineWidth = 10; K.rr(x, 8, 8, 404, 204, 26); x.stroke();
  x.fillStyle = PAL.ink; x.beginPath(); x.arc(50, 110, 16, 0, 7); x.fill(); fit(x, text, 235, 114, 300, 110, 800, PAL.ink);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(.42, .22), new THREE.MeshStandardMaterial({ map: T(c), transparent: true, side: THREE.DoubleSide, roughness: .7 })); m.castShadow = true; g.add(m);
  g.userData.w = .42; return g;
}
export function makeTruck(label = 'TENGKULAK', col = '#d0662e') {
  const g = new THREE.Group();
  const body = mat(col, .55), dark = mat('#2a2522', .8), glass = mat('#9fd0e6', .25, { metalness: .1 });
  g.add(at(box(1.9, .45, 4.6, mat('#3b3633', .8), .05), 0, .55, 0));                  // chassis
  g.add(at(box(1.9, 1.15, 1.35, body, .12), 0, 1.33, 1.55));                        // cab
  g.add(at(box(1.7, .5, .05, glass, .02), 0, 1.6, 2.23));                            // windscreen
  for (const s of [-1, 1]) g.add(at(box(.04, .45, .8, glass, .02), s * .95, 1.6, 1.6));
  const bed = new THREE.Group(); bed.position.set(0, .78, -.75); g.add(bed);           // the wooden bed
  const pl = T(planksCanvas(PAL.plankDark, 6)); const pm = new THREE.MeshStandardMaterial({ map: pl, roughness: .85 });
  bed.add(at(box(1.9, .08, 3.0, pm, .02), 0, 0, 0));
  for (const s of [-1, 1]) bed.add(at(box(.06, .6, 3.0, pm, .02), s * .92, .3, 0));
  bed.add(at(box(1.9, .6, .06, pm, .02), 0, .3, -1.47));
  for (const [x, z] of [[-.85, 1.5], [.85, 1.5], [-.85, -1.4], [.85, -1.4]]) { const w = sh(new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .3, 24), dark)); w.rotation.z = Math.PI / 2; w.position.set(x, .42, z); g.add(w); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.18, .18, .31, 16), mat('#c9c2b6', .4)); hub.rotation.z = Math.PI / 2; hub.position.copy(w.position); g.add(hub); }
  const lamp = mat('#fff3c4', .3, { emissive: '#ffe9a0', emissiveIntensity: .3 }); for (const s of [-1, 1]) g.add(at(box(.28, .16, .04, lamp, .03), s * .6, 1.0, 2.24));
  const sign = board(signCanvas([label], { w: 900, h: 220, bg: '#f7ecd2', fg: PAL.ink, border: PAL.ink, sizes: [130] }), 1.4, .34, .03); sign.position.set(0, 1.98, 1.5); g.add(sign); g.userData.sign = sign;
  g.userData.bed = V3(0, .82, -.75); return g;
}
export function makePalm(h = 6, lean = .12, seed = 1) {
  const g = new THREE.Group(), segs = 14, trunk = mat(PAL.trunk, .9), ring = mat('#6e4a2a', .9);
  const pts = []; for (let i = 0; i <= segs; i++) { const u = i / segs; pts.push(V3(Math.sin(u * 1.4) * lean * h * .6, u * h, 0)); }
  for (let i = 0; i < segs; i++) {
    const a = pts[i], b = pts[i + 1], r = .2 - i / segs * .07;
    const m = sh(new THREE.Mesh(new THREE.CylinderGeometry(r * .92, r, a.distanceTo(b) * 1.02, 10), i % 2 ? trunk : ring)); m.position.copy(a.clone().add(b).multiplyScalar(.5));
    m.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m);
  }
  const top = pts[segs], lm = new THREE.MeshStandardMaterial({ color: PAL.leaf, roughness: .8, side: THREE.DoubleSide });
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2 + hash(seed + k) * .4, L = 2.4 + hash(seed * 3 + k) * .8;
    const shp = new THREE.Shape(); shp.moveTo(0, 0); for (let i = 0; i <= 10; i++) shp.lineTo(i / 10 * L, Math.sin(i / 10 * Math.PI) * .32); for (let i = 10; i >= 0; i--) shp.lineTo(i / 10 * L, -Math.sin(i / 10 * Math.PI) * .32);
    const geo = new THREE.ShapeGeometry(shp, 10), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, -Math.pow(x / L, 2) * 1.2 * L * .45); }
    geo.computeVertexNormals();
    const leaf = sh(new THREE.Mesh(geo, k % 2 ? lm : mat(PAL.leafDark, .8, { side: THREE.DoubleSide }))); leaf.rotation.set(-Math.PI / 2 + .25, 0, 0);
    const pivot = new THREE.Group(); pivot.position.copy(top); pivot.rotation.y = a; pivot.add(leaf); leaf.rotation.order = 'YXZ'; g.add(pivot);
  }
  for (let k = 0; k < 4; k++) { const c = sh(new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 10), mat('#6b5a2a', .8))); c.position.copy(top).add(V3(Math.cos(k * 1.6) * .18, -.18, Math.sin(k * 1.6) * .18)); g.add(c); }
  return g;
}
// a plastered wall with a red tile coping
export function makeWall(len, h = 1.8) {
  const g = new THREE.Group(), t = T(plasterCanvas(), [len / 3, h / 3]);
  g.add(at(box(len, h, .22, new THREE.MeshStandardMaterial({ map: t, roughness: .95 }), .02), 0, h / 2, 0));
  const ct = T(tileCanvas(), [len / 1.2, 1]); g.add(at(box(len + .1, .14, .42, new THREE.MeshStandardMaterial({ map: ct, roughness: .8 }), .03), 0, h + .07, 0));
  return g;
}
// a 5 kg bag of packed rice: printed label (the cooperative's own brand)
export function makeRiceBag(brand = 'BERAS TANI MAKMUR') {
  const g = new THREE.Group();
  const [c, x] = K.canvas(300, 400, 1); x.fillStyle = '#f7f2e4'; x.fillRect(0, 0, 300, 400); x.fillStyle = PAL.green; x.fillRect(0, 0, 300, 120);
  fit(x, brand.split(' ').slice(0, 1).join(' '), 150, 60, 260, 70, 800, '#ffffff'); fit(x, brand.split(' ').slice(1).join(' '), 150, 190, 270, 54, 800, PAL.green);
  x.fillStyle = PAL.yellow; x.beginPath(); x.arc(150, 300, 66, 0, 7); x.fill(); K.txt(x, '5 kg', 150, 302, { size: 54, wt: 800, col: PAL.ink, align: 'center', font: K.SANS });
  const face = new THREE.MeshStandardMaterial({ map: T(c), roughness: .6 }), side = mat('#efe8d6', .6);
  g.add(at(sh(new THREE.Mesh(rb(.3, .42, .12, .03), [side, side, side, side, face, side])), 0, .21, 0)); g.userData.h = .42; return g;
}
export function makeJerrycan(col = '#2f6fb0') {
  const g = new THREE.Group(); g.add(at(box(.3, .4, .18, mat(col, .5), .04), 0, .2, 0));
  const h = sh(new THREE.Mesh(new THREE.TorusGeometry(.06, .02, 8, 16, Math.PI), mat(col, .5))); h.position.set(.04, .4, 0); g.add(h);
  g.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .06, 12), mat('#e8c33c', .5))), -.09, .43, 0));
  const [c, x] = K.canvas(256, 128, 1); x.fillStyle = '#ffffff'; K.rr(x, 0, 0, 256, 128, 16); x.fill(); fit(x, 'SOLAR', 128, 66, 220, 70, 800, PAL.ink);
  const l = new THREE.Mesh(new THREE.PlaneGeometry(.2, .1), new THREE.MeshStandardMaterial({ map: T(c), roughness: .7 })); l.position.set(0, .2, .092); g.add(l); g.userData.label = planeCorners(l, .2, .1); return g;
}
// a paper slip (receipt) lying flat with big text
export function makeSlip(lines) {
  const [c, x] = K.canvas(400, 300, 1); x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 400, 300); K.grain(x, 400, 300, 3, 2000);
  lines.forEach((s, i) => fit(x, s, 200, 80 + i * 90, 360, i ? 64 : 60, 800, i ? PAL.red : PAL.ink));
  const m = sh(new THREE.Mesh(new THREE.BoxGeometry(.28, .004, .21), [0, 1, 2, 3, 4, 5].map(i => i === 2 ? new THREE.MeshStandardMaterial({ map: T(c), roughness: .9 }) : mat('#f4efe2', .9))));
  return m;
}
// a cloth banner between two bamboo poles
export function makeSpanduk(lines, w = 5.2, h = 1.6, y = 3.2) {
  const g = new THREE.Group(), pole = mat('#c9a35a', .8), ph = y + h / 2 + .35;
  for (const s of [-1, 1]) g.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, ph, 10), pole)), s * (w / 2 + .1), ph / 2, 0));
  const cv = signCanvas(lines, { w: 1600, h: 1600 * h / w, bg: '#fbf3df', fg: PAL.ink, border: PAL.red, sizes: [118, 118, 70] });
  const geo = new THREE.PlaneGeometry(w, h, 24, 6), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.3) * .05 - (1 - (p.getY(i) / (h / 2)) ** 2) * .02);
  geo.computeVertexNormals();
  const cloth = sh(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: T(cv), roughness: .9, side: THREE.DoubleSide }))); cloth.position.y = y; g.add(cloth);
  g.userData.face = () => { g.updateWorldMatrix(true, false); return [V3(-w / 2, y + h / 2, .05), V3(w / 2, y + h / 2, .05), V3(-w / 2, y - h / 2, .05), V3(w / 2, y - h / 2, .05)].map(p => g.localToWorld(p)); };
  return g;
}
function bottles(n, w) {
  const g = new THREE.Group(), glass = new THREE.MeshStandardMaterial({ color: '#e9e2cf', roughness: .3, transparent: true, opacity: .92 }), cap = mat('#c4362b', .5), oil = mat('#e0b84a', .4);
  for (let i = 0; i < n; i++) {
    const x0 = -w / 2 + (i + .5) * w / n, b = sh(new THREE.Mesh(new THREE.CylinderGeometry(.045, .05, .2, 12), i % 3 ? glass : oil)); b.position.set(x0, .1, 0); g.add(b);
    const nk = new THREE.Mesh(new THREE.CylinderGeometry(.02, .035, .07, 10), i % 3 ? glass : oil); nk.position.set(x0, .235, 0); g.add(nk);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .03, 10), cap); c.position.set(x0, .28, 0); g.add(c);
  }
  return g;
}
function shelf(w, h, rows = 4) {
  const g = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ map: T(planksCanvas(PAL.plankDark, 4, true)), roughness: .85 });
  for (const s of [-1, 1]) g.add(at(box(.05, h, .4, pm, .01), s * w / 2, h / 2, 0));
  for (let r = 0; r < rows; r++) { const y = .25 + r * (h - .3) / (rows - 1); g.add(at(box(w, .04, .4, pm, .01), 0, y, 0)); if (r < rows - 1) { const b = bottles(Math.round(w / .14), w - .15); b.position.y = y + .02; g.add(b); } }
  return g;
}

// ── sets ──
// the warung: open front facing +z, counter, shelves, sacks, tin roof on posts with a red sign, a palm and a wall beside it
export function makeWarung(name = 'WARUNG BU SRI', sub = 'BERAS · MINYAK · GULA') {
  const g = new THREE.Group(), A = {};
  const plank = new THREE.MeshStandardMaterial({ map: T(planksCanvas(PAL.plank, 8), [2, 1]), roughness: .9 });
  const plankV = new THREE.MeshStandardMaterial({ map: T(planksCanvas(PAL.plank, 8, true), [2, 1]), roughness: .9 });
  g.add(at(box(6.4, 3.0, .12, plank, .01), 0, 1.5, -2.2));                         // back wall
  for (const s of [-1, 1]) g.add(at(box(.12, 3.0, 2.3, plankV, .01), s * 3.2, 1.5, -1.05));
  g.add(at(box(6.4, .12, 2.4, mat('#a87a4c', .9), .01), 0, .06, -1.05));             // floor boards
  const sh1 = shelf(2.2, 2.3); sh1.position.set(-1.6, .12, -1.9); g.add(sh1);
  const sh2 = shelf(1.6, 2.3); sh2.position.set(1.9, .12, -1.9); g.add(sh2);
  const counter = new THREE.Group(); counter.position.set(.3, 0, -.2); g.add(counter);
  counter.add(at(box(2.6, 1.0, .7, plank, .02), 0, .5, 0)); counter.add(at(box(2.8, .06, .85, mat('#8a5a32', .7), .02), 0, 1.03, 0));
  A.counterTop = V3(.3, 1.06, -.2);
  // roof: tin sheets sloping down to the front, on four posts
  const roof = zinc(7.4, 4.2); roof.rotation.x = -Math.PI / 2 + .2; roof.position.set(0, 3.15, -.4); g.add(roof);
  for (const x of [-3.3, 3.3]) g.add(at(box(.16, 2.75, .16, mat(PAL.post, .8), .02), x, 1.38, 1.45));
  g.add(at(box(7, .14, .18, mat(PAL.post, .8), .02), 0, 2.72, 1.5));
  const sign = board(signCanvas([name, sub], { sizes: [150, 74] }), 3.6, 1.05, .1); sign.position.set(-.6, 3.25, 1.76); sign.rotation.x = -.05; g.add(sign);
  A.sign = sign;
  // sacks out front (two as stools), a stack by the post
  for (const [x, z, s, r] of [[-2.4, 1.1, 1, .2], [-1.75, 1.15, 1, -.3], [2.5, .7, 1.05, .1], [2.95, .2, 1.05, .6]]) g.add(at(makeSack('', { s: s * .95 }), x, 0, z, r));
  const stack = new THREE.Group(); stack.position.set(-1.0, 0, 1.3); g.add(stack); A.stack = stack;
  const palm = makePalm(6.5, .14, 3); palm.position.set(4.6, 0, 1.6); g.add(palm);
  const wall = makeWall(9, 2.2); wall.position.set(8.2, 0, -3.2); g.add(wall);
  const wall2 = makeWall(9, 2.2); wall2.position.set(-8.5, 0, -3.4); g.add(wall2);
  g.userData.A = A; return g;
}
// the rice field: golden plots between raised dykes, clumps of rice near the camera, a hut, palms, far hills
export function makeSawah() {
  const g = new THREE.Group(), A = {};
  const rt = T(riceCanvas(), [12, 12]);
  const fld = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ map: rt, roughness: .95 })); fld.rotation.x = -Math.PI / 2; fld.position.set(0, .02, -30); fld.receiveShadow = true; g.add(fld);
  const dyke = mat('#a9764a', .95);
  for (let i = -6; i <= 6; i++) g.add(at(box(.5, .18, 90, dyke, .04), i * 7, .09, -30));
  for (let k = 0; k < 12; k++) g.add(at(box(90, .18, .5, dyke, .04), 0, .09, 4 - k * 7.5));
  // rice clumps: instanced bunches of thin blades, heads bowed with grain
  const blade = new THREE.ConeGeometry(.035, .9, 4); blade.translate(0, .45, 0);
  const N = 2600, im = new THREE.InstancedMesh(blade, mat(PAL.rice, .85), N); im.castShadow = true; im.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let n = 0;
  for (let i = 0; n < N; i++) {
    const x = -13 + (i % 52) * .5 + (hash(i * 3.1) - .5) * .2, z = 1.6 - Math.floor(i / 52) * .5 + (hash(i * 5.3) - .5) * .2;
    if (Math.abs(x % 7) < .45 || z < -24) continue;
    for (let b = 0; b < 3 && n < N; b++) { e.set((hash(i * 7 + b) - .5) * .5, hash(i + b) * 6, (hash(i * 9 + b) - .5) * .5); q.setFromEuler(e); p.set(x + (b - 1) * .05, 0, z); const hh = .8 + hash(i * 11 + b) * .4; s.set(1, hh, 1); m4.compose(p, q, s); im.setMatrixAt(n++, m4); }
  }
  g.add(im);
  // the hut and the dyke path in front, palms, hills
  const hut = new THREE.Group(); hut.position.set(-9, 0, -12); g.add(hut);
  for (const [x, z] of [[-1.2, -1], [1.2, -1], [-1.2, 1], [1.2, 1]]) hut.add(at(box(.12, 2.2, .12, mat(PAL.post, .8), .02), x, 1.1, z));
  hut.add(at(box(2.6, .1, 2.2, mat('#b78a52', .9), .01), 0, .8, 0));
  const hr = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.3, 4), mat('#b48a4a', .95)); hr.rotation.y = Math.PI / 4; hr.position.y = 2.75; hr.castShadow = true; hut.add(hr);
  for (const [x, z, h, sd] of [[9, -8, 7, 1], [12, -14, 6.2, 2], [-14, -20, 7.5, 4], [16, -26, 6.8, 5], [-4, -30, 6, 6]]) { const pm = makePalm(h, .1, sd); pm.position.set(x, 0, z); g.add(pm); }
  for (const [x, z, r, h, c] of [[-30, -75, 28, 9, '#6f9a74'], [10, -85, 34, 12, '#7aa588'], [45, -78, 26, 8, '#6f9a74']]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(c, 1)); m.scale.y = h / r; m.position.set(x, 0, z); g.add(m); }
  // the path along the front dyke (dry, packed)
  const path = new THREE.Mesh(new THREE.PlaneGeometry(40, 3.2), mat('#c99a62', .97)); path.rotation.x = -Math.PI / 2; path.position.set(0, .03, 3.4); path.receiveShadow = true; g.add(path);
  A.front = V3(0, 0, 3.4);
  g.userData.A = A; return g;
}
// the farmer's house: plastered front with a door and window, tiled roof, a porch with a bamboo bale-bale
export function makeRumah() {
  const g = new THREE.Group(), A = {};
  const pt = T(plasterCanvas('#e6d2b0'), [3, 1.2]);
  g.add(at(box(8, 3.0, .2, new THREE.MeshStandardMaterial({ map: pt, roughness: .95 }), .02), 0, 1.5, -2.2));
  const door = board(planksCanvas([150, 100, 62], 5, true), 1.0, 2.0, .06, '#5a3a22'); door.position.set(-1.6, 1.0, -2.08); g.add(door);
  const win = new THREE.Group(); win.position.set(1.6, 1.6, -2.08); g.add(win);
  win.add(box(1.3, 1.0, .06, mat('#5a3a22', .8), .02)); win.add(at(box(1.1, .8, .04, mat('#2a3a44', .4), .01), 0, 0, .02));
  for (const x of [-.28, .28]) win.add(at(box(.5, .78, .03, new THREE.MeshStandardMaterial({ map: T(planksCanvas([130, 160, 120], 4, true)), roughness: .8 }), .01), x * 2.1, 0, .06));
  // porch roof: tiles on a slope, posts
  const rt = T(tileCanvas(), [6, 3]);
  const roof = box(9, .12, 3.6, new THREE.MeshStandardMaterial({ map: rt, roughness: .8 }), .02); roof.rotation.x = .28; roof.position.set(0, 3.05, -.6); g.add(roof);
  for (const x of [-3.8, 3.8]) g.add(at(box(.14, 2.6, .14, mat(PAL.post, .8), .02), x, 1.3, 1.0));
  g.add(at(box(8.6, .12, 4.2, mat('#d8c3a0', .95), .01), 0, .06, -.2));           // porch floor
  // the bale-bale: a slatted bamboo bench
  const bale = new THREE.Group(); bale.position.set(.4, 0, -.4); g.add(bale);
  const bam = mat('#d6b46a', .7);
  for (let i = 0; i < 12; i++) bale.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, 2.2, 8), bam)), 0, .5, -.6 + i * .1).rotateZ(Math.PI / 2));
  for (const [x, z] of [[-1, -.6], [1, -.6], [-1, .5], [1, .5]]) bale.add(at(sh(new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .5, 8), bam)), x, .25, z));
  A.bale = V3(.4, .54, -.4);
  for (const [x, z, h, sd] of [[6.5, -1, 6.4, 7], [-6.8, -3, 5.8, 8]]) { const pm = makePalm(h, .12, sd); pm.position.set(x, 0, z); g.add(pm); }
  const wall = makeWall(6, 1.4); wall.position.set(-8.5, 0, 1.5); wall.rotation.y = Math.PI / 2; g.add(wall);
  g.userData.A = A; return g;
}
// the village road: walls with tile copings, poles, palms; the market stall at one end; the cooperative barn with its drying floor
export function makeJalan() {
  const g = new THREE.Group(), A = {};
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5, 90), mat('#b98654', .97)); road.rotation.x = -Math.PI / 2; road.position.set(0, .015, -20); road.receiveShadow = true; g.add(road);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const w = makeWall(9, 1.7); w.rotation.y = Math.PI / 2; w.position.set(s * 4.2, 0, 6 - k * 11); if (!(s > 0 && k === 2)) g.add(w); }
  for (let k = 0; k < 5; k++) { const p = at(sh(new THREE.Mesh(new THREE.CylinderGeometry(.08, .1, 7, 10), mat('#7d7468', .8))), -3.4, 3.5, 4 - k * 12); g.add(p); }
  for (const [x, z, h, sd] of [[-6, -6, 6.8, 9], [6.2, 2, 6.2, 10], [-6.5, -26, 7, 11], [-6.5, -40, 6.5, 12]]) { const pm = makePalm(h, .12, sd); pm.position.set(x, 0, z); g.add(pm); }
  // the market stall (far end, the price at the market)
  const stall = new THREE.Group(); stall.position.set(-1.4, 0, -15.4); g.add(stall);
  stall.add(at(box(2.6, .9, 1.1, new THREE.MeshStandardMaterial({ map: T(planksCanvas(PAL.plank, 6), [1, 1]), roughness: .9 }), .02), 0, .45, 0));
  for (const x of [-1.2, 1.2]) stall.add(at(box(.08, 2.4, .08, mat(PAL.post, .8), .02), x, 1.2, .5));
  const aw = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.4, 1, 1), new THREE.MeshStandardMaterial({ map: T(stripeCanvas()), roughness: .9, side: THREE.DoubleSide })); aw.rotation.x = -Math.PI / 2 + .35; aw.position.set(0, 2.45, .2); aw.castShadow = true; stall.add(aw);
  const ss = board(signCanvas(['PASAR'], { w: 800, h: 240, sizes: [140] }), 1.3, .4, .05); ss.position.set(0, 2.9, .7); stall.add(ss);
  A.stall = V3(-1.4, 0, -15.4); A.stallG = stall; A.stallSign = ss;
  // the cooperative barn: a long plastered shed with a gable tin roof, big doors, a sign; a drying floor in front
  const barn = new THREE.Group(); barn.position.set(10, 0, -16); barn.rotation.y = -Math.PI / 2; g.add(barn);
  const bt = T(plasterCanvas('#efe5cf'), [4, 1.4]), bm = new THREE.MeshStandardMaterial({ map: bt, roughness: .95 });
  barn.add(at(box(12, 3.6, 6, bm, .03), 0, 1.8, -3.2));
  for (const s of [-1, 1]) { const r = zinc(12.6, 3.7, PAL.zincUnder, '#9aa3a6'); r.rotation.x = -Math.PI / 2 + s * .42; r.position.set(0, 4.25, -3.2 + s * 1.62); if (s < 0) r.rotation.x = -Math.PI / 2 - .42; barn.add(r); }
  const gab = new THREE.Shape(); gab.moveTo(-3, 0); gab.lineTo(3, 0); gab.lineTo(0, 1.45); gab.lineTo(-3, 0);
  for (const x of [-6, 6]) { const m = sh(new THREE.Mesh(new THREE.ShapeGeometry(gab), mat('#efe5cf', .95, { side: THREE.DoubleSide }))); m.position.set(x, 3.6, -3.2); m.rotation.y = Math.PI / 2; barn.add(m); }
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.8), mat('#3a2c22', .95)); doorway.position.set(0, 1.4, -.19); barn.add(doorway);
  const leaves = []; for (const s of [-1, 1]) { const piv = new THREE.Group(); piv.position.set(s * 1.6, 0, -.17); barn.add(piv); const d = board(planksCanvas([126, 150, 120], 6, true), 1.6, 2.8, .06, '#4c6a4a'); d.position.set(-s * .8, 1.4, .03); piv.add(d); leaves.push([piv, s]); }
  A.openDoors = u => leaves.forEach(([p, s]) => { p.rotation.y = s * u * 1.9; });
  const bsign = board(signCanvas(['GUDANG KOPERASI TANI', 'MAKMUR BERSAMA'], { w: 1500, h: 380, bg: PAL.green, fg: '#ffffff', border: '#ffffff', sizes: [130, 80] }), 4.8, 1.2, .08); bsign.position.set(0, 3.25, -.12); barn.add(bsign);
  A.barnSign = bsign;
  // drying floor (concrete pad) with a golden layer of gabah raked into furrows
  const pad = box(7, .08, 5, mat(PAL.concrete, .95), .01); pad.position.set(6, .04, -16); g.add(pad);
  const [c, x] = K.canvas(512, 512, 1); x.fillStyle = PAL.rice; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(170,120,30,.4)' : 'rgba(255,230,140,.35)'; x.fillRect(0, i * 32, 512, 16); } K.grain(x, 512, 512, 4, 30000, 'rgba(140,90,20,.25)', 'rgba(255,240,180,.2)');
  const gabah = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4.2), new THREE.MeshStandardMaterial({ map: T(c), roughness: .95 })); gabah.rotation.x = -Math.PI / 2; gabah.position.set(6, .09, -16); gabah.receiveShadow = true; g.add(gabah);
  A.gabah = gabah; A.barn = V3(10, 0, -16); A.pad = V3(6, .09, -16);
  g.userData.A = A; return g;
}
function stripeCanvas() {
  const [c, x] = K.canvas(512, 256, 1); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f7f0dc' : PAL.red; x.fillRect(i * 64, 0, 64, 256); }
  x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, 230, 512, 26); return c;
}
