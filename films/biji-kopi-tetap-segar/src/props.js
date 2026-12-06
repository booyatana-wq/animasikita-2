// Kitchen props for "Biji Kopi Tetap Segar": rounded, lit, toy-like (RoundedBox + lathe profiles), sized for a person 14 × .018 = .252 tall.
// Every builder returns a THREE.Group whose origin is the middle of its foot (it stands on y = 0) and keeps its moving parts in userData.
// Bean, cup, steam, sparkle and title-tent techniques follow films/kopi-kurang-sedap-v2; the objects themselves are made for this film.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as K from './cards.js';
import { hash } from '/core/lib.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rb = (w, h, d, r = .003) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const mat = (col, r = .5, extra = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: r, ...extra });
const shadow = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const box = (g, geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
export const CERAMIC = '#f6f1e8', COFFEE = '#4a2c1d', STALE = '#8a6b52', BEAN = '#5b3825', DULL = '#857262', STEEL = '#c9ccd1', CHAR = '#2e3238', WOOD = '#b07a4a', GLASS = '#dfe9ee';
const screenMat = tex => new THREE.MeshStandardMaterial({ map: tex, roughness: .3, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .5 });

// ── beans ──
export function beanGeo(r = .0045) {
  const g = new THREE.SphereGeometry(r, 16, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0) y *= 1 - .55 * Math.exp(-((x / (r * .16)) ** 2));
    p.setXYZ(i, x, y * .62, z * 1.38);
  }
  g.computeVertexNormals(); return g;
}
// n beans as one instanced mesh; place(i) → [pos, rotY, tilt]; m.layout(count) shows the first count
export function beans(n, place, r = .0045, col = BEAN) {
  const m = new THREE.InstancedMesh(beanGeo(r), mat(col, .42), n); m.castShadow = true; m.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  m.layout = (count = n, s = 1) => { for (let i = 0; i < n; i++) { const [p, ry, tl] = place(i); e.set(tl, ry, tl * .5); q.setFromEuler(e); m4.compose(p, q, V(1, 1, 1).multiplyScalar(i < count ? s : 1e-4)); m.setMatrixAt(i, m4); } m.instanceMatrix.needsUpdate = true; };
  m.layout(); return m;
}

// ── the kitchen counter: teal body, cream top; top surface at y = TOP ──
export const BAR = { w: .84, d: .17, TOP: .078 };
export function makeCounter() {
  const g = new THREE.Group();
  box(g, rb(BAR.w, BAR.TOP - .006, BAR.d, .012), mat('#3f6f7d', .6), 0, (BAR.TOP - .006) / 2, 0);
  box(g, rb(BAR.w + .016, .008, BAR.d + .014, .0035), mat('#f4e3b5', .7), 0, BAR.TOP - .004, 0);
  box(g, rb(BAR.w - .02, .01, BAR.d + .002, .003), mat('#2f5662', .7), 0, .005, 0);
  for (let k = 0; k < 4; k++) { const x = -BAR.w / 2 + BAR.w * (k + .5) / 4; box(g, rb(.05, .006, .006, .003), mat(STEEL, .3, { metalness: .6 }), x, BAR.TOP - .02, BAR.d / 2 + .003); }   // drawer pulls
  for (let k = 1; k < 4; k++) box(g, rb(.0025, BAR.TOP - .03, .002, .001), mat('#36616e', .6), -BAR.w / 2 + BAR.w * k / 4, (BAR.TOP - .006) / 2 + .002, BAR.d / 2 + .0002);
  return shadow(g);
}

// a small dark display (canvas) on a bezel; draw(c, w, h) paints it; returns {group, screen, redraw}
function display(world, w, h, px, draw) {
  const g = new THREE.Group(), [cv, c] = K.canvas(px, Math.round(px * h / w), 2), tex = world.tex(cv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat(tex)); scr.position.z = .0008; g.add(scr);
  box(g, rb(w + .005, h + .005, .002, .0009), mat('#1a1d22', .5), 0, 0, -.0003);
  let key = '';
  const redraw = (k, ...a) => { if (k === key) return; key = k; draw(c, px, Math.round(px * h / w), ...a); tex.needsUpdate = true; };
  return { group: g, screen: scr, redraw };
}
const screenText = (c, w, h, lines) => {
  c.fillStyle = '#1c2026'; c.fillRect(0, 0, w, h);
  lines.forEach(([s, y, size, col, font]) => K.txt(c, s, w / 2, y, { size, wt: font === K.SANS ? 800 : 500, col, align: 'center', font: font || K.MONO }));
};

// ── electric hot plate: one coil that glows (heat 0..1) and a red display "PANAS" on its front ──
export function makeHotPlate(world) {
  const g = new THREE.Group();
  box(g, rb(.1, .026, .09, .007), mat(CHAR, .45), 0, .013, 0);
  box(g, rb(.092, .003, .08, .0012), mat('#202328', .15, { metalness: .2 }), 0, .0265, -.002);
  const coilM = new THREE.MeshStandardMaterial({ color: '#4a2a22', roughness: .5, emissive: '#ff3a12', emissiveIntensity: .2 });
  for (const r of [.026, .018, .01]) { const c = new THREE.Mesh(new THREE.TorusGeometry(r, .0021, 8, 48), coilM); c.rotation.x = -Math.PI / 2; c.position.set(0, .029, -.006); g.add(c); }
  const d = display(world, .052, .016, 300, (c, w, h, hot) => screenText(c, w, h, [['PANAS', h / 2 + 2, 62, hot ? '#ff5a4e' : '#8f4a44', K.SANS]]));
  d.group.position.set(0, .013, .0452); d.group.rotation.x = -.35; g.add(d.group); d.redraw('0', false);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .006, 20), mat('#e9e4da', .4)); knob.rotation.x = Math.PI / 2; knob.position.set(.038, .013, .046); g.add(knob);
  g.userData = { screen: d.screen, heat: u => { coilM.emissiveIntensity = .2 + 2.6 * u; d.redraw(u > .5 ? '1' : '0', u > .5); }, coil: V(0, .03, -.006) };
  return shadow(g);
}

// ── glass jar (toples) with beans; the lid is a separate prop lying on the counter ──
export function makeJar() {
  const g = new THREE.Group(), R = .021, H = .052;
  const glass = new THREE.Mesh(lathe([[0, 0], [R * .94, 0], [R, .003], [R, H], [R * .93, H], [R * .93, .003], [0, .003]], 40), new THREE.MeshStandardMaterial({ color: GLASS, roughness: .06, transparent: true, opacity: .3, depthWrite: false }));
  glass.renderOrder = 2; g.add(glass);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R * .97, .0016, 8, 40), mat('#cfd8dc', .2)); rim.rotation.x = Math.PI / 2; rim.position.y = H; g.add(rim);
  const bm = new THREE.InstancedMesh(beanGeo(.0042), mat(BEAN, .42), 46); bm.castShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  const lay = (n = 46) => { for (let i = 0; i < 46; i++) { const a = hash(i * 1.9) * 6.283, rr = Math.sqrt(hash(i * 3.7)) * R * .78, y = .006 + (i / 46) * .03; q.setFromEuler(new THREE.Euler(hash(i) * 3, hash(i * 2) * 3, hash(i * 5) * 3)); m4.compose(V(Math.cos(a) * rr, y, Math.sin(a) * rr), q, V(1, 1, 1).multiplyScalar(i < n ? 1 : 1e-4)); bm.setMatrixAt(i, m4); } bm.instanceMatrix.needsUpdate = true; };
  lay(); g.add(bm);
  const cDull = new THREE.Color(DULL), cBean = new THREE.Color(BEAN);
  g.userData = { R, H, grip: V(0, H * .55, R + .004), mouth: V(0, H, 0), level: u => lay(Math.round(46 * u)), dull: u => bm.material.color.copy(cBean).lerp(cDull, u) };
  shadow(g); glass.castShadow = false; return g;
}
export function makeLid() {
  const g = new THREE.Group();
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(.023, .023, .007, 36), mat(WOOD, .55)); lid.position.y = .0035; g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.0045, 12, 10), mat('#8c5a33', .5)); knob.position.y = .008; g.add(knob);
  return shadow(g);
}

// ── a shaft of sunlight (window light) falling on something: additive, soft at both ends; amount(u) ──
export function makeBeam(dir, len = .55, r0 = .022, r1 = .05) {
  const g = new THREE.Group();
  const [ac, ax] = K.canvas(8, 256, 1); const gr = ax.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#000'); gr.addColorStop(.25, '#777'); gr.addColorStop(.85, '#fff'); gr.addColorStop(1, '#888'); ax.fillStyle = gr; ax.fillRect(0, 0, 8, 256);
  const am = new THREE.CanvasTexture(ac);
  const m = new THREE.MeshBasicMaterial({ color: '#ffd98a', alphaMap: am, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, len, 32, 1, true), m); shaft.position.y = len / 2; shaft.renderOrder = 4;
  const pivot = new THREE.Group(); pivot.add(shaft); pivot.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); g.add(pivot);
  const [pc, px] = K.canvas(256, 256, 1); const rg = px.createRadialGradient(128, 128, 10, 128, 128, 128); rg.addColorStop(0, 'rgba(255,240,200,1)'); rg.addColorStop(1, 'rgba(255,240,200,0)'); px.fillStyle = rg; px.fillRect(0, 0, 256, 256);
  const pm = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(pc), transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(.11, .075), pm); pool.rotation.x = -Math.PI / 2; pool.position.y = .0012; pool.renderOrder = 3; g.add(pool);
  g.userData = { amount: u => { m.opacity = .08 + .26 * u; pm.opacity = .12 + .45 * u; g.visible = u > -1; } };
  return g;
}

// ── a small fridge standing on the mat: hollow body, a door hinged on its right edge (open(u) swings it towards the camera), a shelf with a bag
//    of beans that beads with droplets (wet(u)), a cold light inside, and a red "LEMBAP" display on the band above the door ──
export function makeFridge(world) {
  const g = new THREE.Group(), W = .15, H = .25, D = .13, T = .008, DH = .205, body = mat('#e9ece6', .45), inner = mat('#dfe9ee', .5, { emissive: '#cfe6f2', emissiveIntensity: .35 });
  box(g, rb(W, H, T, .004), body, 0, H / 2, -D / 2 + T / 2);                       // back
  for (const s of [-1, 1]) box(g, rb(T, H, D, .004), body, s * (W / 2 - T / 2), H / 2, 0);
  box(g, rb(W, T, D, .004), body, 0, T / 2 + .012, 0);                               // floor
  box(g, rb(W, H - DH - .012, D, .006), body, 0, DH + .012 + (H - DH - .012) / 2, 0); // the top band (display)
  box(g, rb(W - .004, .012, D - .004, .003), mat('#cfd3cd', .6), 0, .006, 0);        // plinth
  box(g, new THREE.PlaneGeometry(W - 2 * T, DH - .012), inner, 0, .012 + (DH - .012) / 2 + .004, -D / 2 + T + .0006);
  box(g, rb(W - 2 * T - .002, .003, D - T - .01, .001), mat('#f4f8fa', .2, { transparent: true, opacity: .8 }), 0, .1, .002);   // glass shelf
  // the bag of beans on the shelf, with droplets on its front
  const bag = new THREE.Group(); bag.position.set(-.012, .1015, .004); g.add(bag);
  box(bag, rb(.05, .056, .028, .006), mat('#c9a372', .85), 0, .028, 0);
  box(bag, rb(.052, .01, .03, .004), mat('#a8875c', .85), 0, .055, 0);
  const ND = 26, drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.0026, 10, 8), new THREE.MeshStandardMaterial({ color: '#cfeefa', roughness: .05, transparent: true, opacity: .85 }), ND);
  const m4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(); bag.add(drops);
  const wet = u => { for (let i = 0; i < ND; i++) { const on = hash(i * 7.3) < u * 1.05; m4.compose(V((hash(i * 2.1) - .5) * .044, .006 + hash(i * 4.9) * .046, .0145), Q0, V(1, 1.15, .6).multiplyScalar(on ? .7 + hash(i * 3.3) * .6 : 1e-4)); drops.setMatrixAt(i, m4); } drops.instanceMatrix.needsUpdate = true; };
  wet(0);
  // the door: pivot at the right front edge
  const door = new THREE.Group(); door.position.set(W / 2, 0, D / 2); g.add(door);
  box(door, rb(W - .002, DH - .006, .012, .006), body, -(W - .002) / 2, .012 + (DH - .006) / 2, .006);
  box(door, rb(W - .02, .002, .004, .001), mat('#cfd3cd', .5), -(W - .002) / 2, .012 + DH * .7, .0125);   // a trim line
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(.004, .05, 4, 10), mat('#3f6f7d', .4)); handle.position.set(-W + .016, .135, .017); door.add(handle);
  const disp = display(world, .072, .022, 360, (c, w, h) => screenText(c, w, h, [['LEMBAP', h / 2 + 2, 66, '#ff5a4e', K.SANS]]));
  disp.group.position.set(0, DH + .012 + (H - DH - .012) / 2, D / 2 + .0012); disp.group.rotation.x = -.12; g.add(disp.group); disp.redraw('x');
  g.userData = { W, H, D, door, screen: disp.screen, handle: V(-W + .016, .135, .02), open: u => { door.rotation.y = 1.75 * u; }, wet, bag, inside: V(-.012, .13, .01) };
  return shadow(g);
}

// ── an airtight tin canister: square body with a hinged lid (lid(u): 1 open), an amber rubber seal, a wire clamp (clamp(u): 1 shut),
//    beans inside (fill(u)) and a front label "KEDAP UDARA" that gains a green tick when sealed (sealed(on)) ──
export function makeCanister(world) {
  const g = new THREE.Group(), W = .05, H = .052, D = .044;
  box(g, rb(W, H, D, .008), mat('#f3ead8', .4), 0, H / 2, 0);
  const bs = beans(22, i => [V((hash(i * 1.7) - .5) * W * .66, H + .001 + hash(i * 2.2) * .003, (hash(i * 5.1) - .5) * D * .6), hash(i * 2) * 6, .3], .0042);
  g.add(bs); bs.layout(0);
  const hinge = new THREE.Group(); hinge.position.set(0, H, -D / 2); g.add(hinge);
  box(hinge, rb(W + .002, .009, D + .002, .004), mat('#e3d6bd', .35), 0, .0045, D / 2);
  const seal = new THREE.Mesh(rb(W + .004, .003, D + .004, .0012), mat('#e8890c', .5)); seal.position.set(0, .0005, D / 2); hinge.add(seal);
  box(hinge, new THREE.CylinderGeometry(.005, .005, .004, 16), mat(WOOD, .5), 0, .011, D / 2);
  const clampG = new THREE.Group(); clampG.position.set(0, H - .006, D / 2 + .002); g.add(clampG);
  const wire = new THREE.Mesh(new THREE.TorusGeometry(.009, .0014, 8, 20, Math.PI), mat(STEEL, .25, { metalness: .7 })); wire.rotation.z = Math.PI; wire.position.y = -.004; clampG.add(wire);
  const [cv, c] = K.canvas(340, 240, 2), tex = world.tex(cv);
  const draw = ok => { c.fillStyle = '#fdfbf5'; K.rr(c, 0, 0, 340, 240, 20); c.fill(); c.strokeStyle = K.COL.ink; c.lineWidth = 6; K.rr(c, 9, 9, 322, 222, 14); c.stroke();
    K.txt(c, 'KEDAP', 170, 70, { size: 66, wt: 800, font: K.SANS, align: 'center' }); K.txt(c, 'UDARA', 170, 140, { size: 66, wt: 800, font: K.SANS, align: 'center' });
    c.fillStyle = ok ? K.COL.green : '#d9d4ca'; c.beginPath(); c.arc(170, 196, 24, 0, 7); c.fill(); if (ok) K.tick(c, 170, 196, 26, '#fff', 6); tex.needsUpdate = true; };
  draw(false);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(.038, .0268), new THREE.MeshStandardMaterial({ map: tex, roughness: .7 })); label.position.set(0, .024, D / 2 + .0007); g.add(label);
  let sealed = null;
  g.userData = { W, H, D, label, lidTop: V(0, H + .01, D / 2), mouth: V(0, H + .004, 0), front: V(0, H - .006, D / 2 + .004),
    lid: u => { hinge.rotation.x = -1.9 * u; }, clamp: u => { clampG.rotation.x = -2.6 * (1 - u); }, fill: u => bs.layout(Math.round(22 * u)),
    sealed: on => { if (on !== sealed) { sealed = on; draw(on); } } };
  return shadow(g);
}

// ── a small cupboard (lemari) on the counter: hollow and dark inside, a teal door hinged on its left edge (open(u)), a green display on the door ──
export function makeCupboard(world) {
  const g = new THREE.Group(), W = .11, H = .12, D = .09, T = .007, body = mat('#f4e3b5', .6), dark = mat('#3a3330', .9);
  box(g, rb(W, H, T, .003), body, 0, H / 2, -D / 2 + T / 2);
  for (const s of [-1, 1]) box(g, rb(T, H, D, .003), body, s * (W / 2 - T / 2), H / 2, 0);
  box(g, rb(W, T, D, .003), body, 0, T / 2, 0); box(g, rb(W + .006, T, D + .006, .003), body, 0, H - T / 2, 0);
  box(g, new THREE.PlaneGeometry(W - 2 * T, H - 2 * T), dark, 0, H / 2, -D / 2 + T + .0005);
  const door = new THREE.Group(); door.position.set(-W / 2, 0, D / 2); g.add(door);
  box(door, rb(W - .002, H - .004, .008, .004), mat('#2f8fb0', .55), (W - .002) / 2, H / 2, .004);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.0045, 12, 10), mat(STEEL, .3, { metalness: .6 })); knob.position.set(W - .014, H * .45, .0105); door.add(knob);
  const disp = display(world, .066, .036, 300, (c, w, h, on) => screenText(c, w, h, on ? [['22°C', h * .3, 52, '#7fe0a8'], ['KERING', h * .74, 44, '#7fe0a8', K.SANS]] : [['', 0, 10, '#000']]));
  disp.group.position.set((W - .002) / 2, H * .66, .0085); door.add(disp.group); disp.redraw('0', false);
  g.userData = { W, H, D, door, screen: disp.screen, open: u => { door.rotation.y = -1.85 * u; }, show: on => disp.redraw(on ? '1' : '0', on), inside: V(0, T, -.004) };
  return shadow(g);
}

// ── a kraft bag of fresh beans with a label "SANGRAI 1 DES" ──
export function makeBag(world) {
  const g = new THREE.Group(), W = .052, H = .066, D = .028;
  box(g, rb(W, H, D, .006), mat('#c9a372', .85), 0, H / 2, 0);
  box(g, rb(W * 1.02, .012, D * 1.04, .004), mat('#b48f60', .85), 0, H - .002, 0);
  const [cv, c] = K.canvas(300, 340, 2);
  c.fillStyle = '#fdfbf5'; K.rr(c, 0, 0, 300, 340, 22); c.fill(); c.strokeStyle = K.COL.ink; c.lineWidth = 6; K.rr(c, 10, 10, 280, 320, 16); c.stroke();
  { c.save(); c.translate(150, 62); c.rotate(-.5); c.fillStyle = BEAN; c.beginPath(); c.ellipse(0, 0, 28, 18, 0, 0, 7); c.fill(); c.strokeStyle = '#fdfbf5'; c.lineWidth = 5; c.beginPath(); c.moveTo(-21, 3); c.bezierCurveTo(-6, -8, 6, 8, 21, -3); c.stroke(); c.restore(); }
  K.txt(c, 'SANGRAI', 150, 146, { size: 50, wt: 800, font: K.SANS, align: 'center', col: '#5d6670' });
  K.txt(c, '1 DES', 150, 232, { size: 84, wt: 800, font: K.SANS, align: 'center', col: K.COL.accent });
  c.fillStyle = K.COL.line; c.fillRect(40, 290, 220, 4);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.04, .0453), new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .8 })); lab.position.set(0, H * .47, D / 2 + .0006); g.add(lab);
  g.userData = { label: lab, H };
  return shadow(g);
}

// ── a desk calendar (a tent like the title): December 2026 (Monday first), the roast day 1 circled in amber,
//    days 1-29 (up to four weeks) filled green row by row (fill(u)), then a pill "2–4 MINGGU" (pill(on)) ──
export function makeCalendar(world) {
  const w = .082, h = .086, g = new THREE.Group();
  const [cv, c] = K.canvas(400, 420, 2), tex = world.tex(cv);
  const draw = (u, pill) => {
    c.clearRect(0, 0, 400, 420); c.fillStyle = K.COL.card; K.rr(c, 0, 0, 400, 420, 26); c.fill();
    c.fillStyle = K.COL.accent; K.rr(c, 0, 0, 400, 64, 26); c.fill(); c.fillRect(0, 34, 400, 30);
    K.txt(c, 'DESEMBER', 200, 34, { size: 36, wt: 800, font: K.SANS, align: 'center', col: '#fff', ls: 3 });
    const x0 = 34, cw = 47.4, y0 = 96, rh = 40, first = 1;   // 1 Dec 2026 is a Tuesday: column 1 (Monday = 0)
    ['S', 'S', 'R', 'K', 'J', 'S', 'M'].forEach((d, i) => K.txt(c, d, x0 + cw * (i + .5), y0, { size: 22, wt: 700, font: K.SANS, align: 'center', col: K.COL.mute }));
    for (let d = 1; d <= 31; d++) {
      const k = d - 1 + first, col = k % 7, row = Math.floor(k / 7), x = x0 + cw * (col + .5), y = y0 + 40 + row * rh;
      const on = d <= 29 && (row + 1) / 5 <= u + 1e-6;
      if (on) { c.fillStyle = d <= 15 ? '#bfe5cf' : '#dcf1e4'; c.fillRect(x - cw / 2, y - rh / 2 + 3, cw, rh - 6); }
      if (d === 1) { c.strokeStyle = K.COL.accent; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 17, 0, 7); c.stroke(); }
      K.txt(c, String(d), x, y + 1, { size: 22, wt: 600, font: K.SANS, align: 'center', col: d > 29 && u >= 1 ? '#b9bec5' : K.COL.ink });
    }
    if (pill) { c.fillStyle = K.COL.green; K.rr(c, 70, 352, 260, 54, 27); c.fill(); K.txt(c, '2–4 MINGGU', 200, 380, { size: 34, wt: 800, font: K.SANS, align: 'center', col: '#fff' }); }
    tex.needsUpdate = true;
  };
  let key = ''; const set = (u, pill) => { const k = Math.round(u * 5) + '|' + pill; if (k !== key) { key = k; draw(Math.round(u * 5) / 5, pill); } };
  draw(0, false);
  const face = new THREE.MeshStandardMaterial({ map: tex, roughness: .8 }), plain = new THREE.MeshStandardMaterial({ color: '#e7e1d6', roughness: .85 });
  const lean = .2, f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0016), [plain, plain, plain, plain, face, plain]), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0016), plain);
  const dz = Math.sin(lean) * h / 2, hy = Math.cos(lean) * h / 2;
  f.position.set(0, hy, dz); f.rotation.x = -lean; b.position.set(0, hy, -dz); b.rotation.x = lean; g.add(f, b);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.0035, .0012, 6, 12), mat(STEEL, .3, { metalness: .6 })); ring.position.set(0, h * Math.cos(lean), 0); ring.rotation.y = Math.PI / 2; g.add(ring);
  g.userData = { front: f, w, h, set };
  return shadow(g);
}

// ── a ceramic cup: rim radius r, height h; userData.liquid; handle towards -x ──
export function makeCup(r = .017, h = .03, col = CERAMIC) {
  const g = new THREE.Group(), m = mat(col, .32);
  g.add(new THREE.Mesh(lathe([[0, 0], [r * .7, 0], [r * .78, .002], [r * .9, h * .3], [r, h], [r * .9, h], [r * .82, h * .32], [r * .66, .004], [0, .004]], 48), m));
  const liquid = new THREE.Mesh(new THREE.CircleGeometry(r * .9, 40), mat(COFFEE, .18)); liquid.rotation.x = -Math.PI / 2; liquid.position.y = h * .8; g.add(liquid);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(h * .27, r * .15, 10, 24, Math.PI * 1.15), m); handle.rotation.z = Math.PI / 2 + .25; handle.position.set(-r * .98, h * .52, 0); g.add(handle);
  g.userData = { liquid, r, h, handle: V(-r * 1.5, h * .52, 0) };
  return shadow(g);
}

// ── steam (or heat shimmer, or cold mist): wavy strands on billboards; update(t, amount 0..1) ──
export function makeSteam(w = .03, h = .07, n = 3, col = '#fff', curl = 4) {
  const [cv, x] = K.canvas(64, 512, 1);
  x.strokeStyle = col; x.lineWidth = 9; x.lineCap = 'round';
  x.beginPath(); for (let y = -10; y <= 522; y += 4) x.lineTo(32 + 17 * Math.sin(y / 512 * Math.PI * curl), y); x.stroke();
  const map = new THREE.CanvasTexture(cv); map.wrapT = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace;
  const [ac, ax] = K.canvas(8, 256, 1); const gr = ax.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#000'); gr.addColorStop(.35, '#bbb'); gr.addColorStop(.8, '#fff'); gr.addColorStop(1, '#000'); ax.fillStyle = gr; ax.fillRect(0, 0, 8, 256);
  const alphaMap = new THREE.CanvasTexture(ac);
  const g = new THREE.Group(), strands = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.MeshBasicMaterial({ map: map.clone(), alphaMap, transparent: true, depthWrite: false, fog: false, opacity: 0, side: THREE.DoubleSide });
    m.map.wrapT = THREE.RepeatWrapping; m.map.needsUpdate = true;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w * .45, h * (.8 + .25 * (i % 2))), m); p.position.set((i - (n - 1) / 2) * w * .32, h * .5, 0); p.renderOrder = 3; g.add(p); strands.push(p);
  }
  g.update = (t, a) => {
    g.visible = a > .01; if (!g.visible) return;
    strands.forEach((p, i) => { p.material.opacity = Math.min(1, a) * (.55 + .15 * Math.sin(t * 2 + i)); p.material.map.offset.y = -(t * (.45 + .1 * i)) % 1; p.scale.y = .7 + .45 * a; p.position.y = p.geometry.parameters.height * .5 * p.scale.y; });
  };
  return g;
}

// ── the title tent: a standing card on the counter ──
export function makeTitle(world) {
  const w = .2, h = .118, g = new THREE.Group();
  const [cv, c] = K.canvas(800, 472, 2);
  c.fillStyle = K.COL.card; K.rr(c, 0, 0, 800, 472, 34); c.fill(); K.grain(c, 800, 472, 13, 7000); c.fillStyle = K.COL.accent; c.fillRect(0, 0, 800, 20);
  K.txt(c, 'Biji Kopi', 56, 150, { size: 104, wt: 800, font: K.SANS, ls: -1 });
  K.txt(c, 'Tetap Segar', 56, 290, { size: 104, wt: 800, font: K.SANS, ls: -1, col: K.COL.green });
  c.fillStyle = K.COL.line; c.fillRect(56, 362, 688, 3);
  // a small tin with its amber seal and a tick, drawn
  c.strokeStyle = K.COL.ink; c.lineWidth = 9; c.lineJoin = 'round';
  c.fillStyle = '#f3ead8'; K.rr(c, 600, 392, 110, 66, 12); c.fill(); c.stroke();
  c.fillStyle = K.COL.accent; K.rr(c, 592, 380, 126, 16, 6); c.fill(); c.stroke();
  for (let i = 0; i < 3; i++) { c.fillStyle = BEAN; c.beginPath(); c.ellipse(80 + i * 50, 420, 18, 12, -.5, 0, 7); c.fill(); }
  const face = new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .8 }), plain = new THREE.MeshStandardMaterial({ color: K.COL.card, roughness: .85 });
  const lean = .16, f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0014), [plain, plain, plain, plain, face, plain]), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0014), plain);
  const dz = Math.sin(lean) * h / 2, hy = Math.cos(lean) * h / 2;
  f.position.set(0, hy, dz); f.rotation.x = -lean; b.position.set(0, hy, -dz); b.rotation.x = lean; g.add(f, b);
  g.userData = { front: f, w, h };
  return shadow(g);
}

// ── marks: a red "?", a grey musty puff, a red cross, amber sparkles; flat fill + ink hull ──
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
export function makePuff(s = .03, col = '#9a9184') {   // a musty grey puff with wavy smell lines under it
  const g = new THREE.Group();
  for (const [x, y, r] of [[-.5, 0, .42], [0, .18, .55], [.5, 0, .42], [0, -.12, .45]]) { const p = withHull(w => new THREE.SphereGeometry(s * r + w, 20, 14), col, .0015); p.position.set(x * s, y * s, 0); p.scale.z = .55; g.add(p); }
  for (const x of [-.35, .05, .45]) { const c = new THREE.CatmullRomCurve3([V(x, -.55, 0), V(x - .12, -.75, 0), V(x + .1, -.95, 0), V(x - .05, -1.15, 0)].map(p => p.multiplyScalar(s))); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, s * .05, 6), flatM('#6d665c'))); }
  return g;
}
export function makeCross(s = .022, col = K.COL.red) {
  const g = new THREE.Group();
  for (const a of [Math.PI / 4, -Math.PI / 4]) { const b = withHull(w => new THREE.CapsuleGeometry(s * .16 + w, s * 1.1, 4, 10), col, .0013); b.rotation.z = a; b.scale.z = .5; g.add(b); }
  return g;
}
export function makeSparkle(s = .012, col = K.COL.accent) {
  const star = k => { const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 2, r = (i % 2 ? s * .32 : s) * k; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(sh); };
  const g = new THREE.Group(), back = new THREE.Mesh(star(1.28), flatM('#1c1612')); back.position.z = -.0006; g.add(back, new THREE.Mesh(star(1), flatM(col)));
  return g;
}
