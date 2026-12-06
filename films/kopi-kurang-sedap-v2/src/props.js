// Coffee props for the KafeKita tabletop: rounded, lit, toy-like (RoundedBox + lathe profiles), sized for a person 14 × .018 = .252 tall.
// Every builder returns a THREE.Group whose origin is the middle of its foot (it stands on y = 0) and keeps its moving parts in userData.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as K from './cards.js';
import { hash } from '/core/lib.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rb = (w, h, d, r = .003) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const mat = (col, r = .5, extra = {}) => new THREE.MeshStandardMaterial({ color: col, roughness: r, ...extra });
const shadow = g => { g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
export const CERAMIC = '#f6f1e8', COFFEE = '#4a2c1d', PALE = '#b48d64', CREMA = '#8a5a36', BEAN = '#5b3825', GROUND = '#6e4a31', FINE = '#3b2417', STEEL = '#c9ccd1', CHAR = '#2e3238', WOOD = '#b07a4a';

// a coffee bean: an ellipsoid with the crease down its flat side
export function beanGeo(r = .0045) {
  const g = new THREE.SphereGeometry(r, 16, 12), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (y > 0) y *= 1 - .55 * Math.exp(-((x / (r * .16)) ** 2));
    p.setXYZ(i, x * 1, y * .62, z * 1.38);
  }
  g.computeVertexNormals(); return g;
}
// n beans as one instanced mesh; place(i) → [pos, rotY, tilt]
export function beans(n, place, r = .0045, col = BEAN) {
  const m = new THREE.InstancedMesh(beanGeo(r), mat(col, .42), n); m.castShadow = true; m.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  m.layout = (count = n, s = 1) => { for (let i = 0; i < n; i++) { const [p, ry, tl] = place(i); e.set(tl, ry, tl * .5); q.setFromEuler(e); m4.compose(p, q, V(1, 1, 1).multiplyScalar(i < count ? s : 1e-4)); m.setMatrixAt(i, m4); } m.instanceMatrix.needsUpdate = true; };
  m.layout(); return m;
}
// a heap of ground coffee: a low mound plus loose grains on it; grain: size of a grain (coarse .0032, medium .0016, fine: none, a smooth mound)
export function grounds(r, h, grain, col = GROUND, n = 0) {
  const g = new THREE.Group();
  const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push([r * u, h * Math.cos(u * Math.PI / 2) ** 1.3]); }
  const mound = new THREE.Mesh(lathe(pts.reverse(), 32), mat(col, .95)); g.add(mound);
  if (grain) {
    const cnt = n || Math.round(160 * (r / .02) ** 2 * (.0016 / grain));
    const im = new THREE.InstancedMesh(rb(grain, grain * .8, grain, grain * .3), mat(col, .9), cnt), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < cnt; i++) {
      const a = hash(i * 3.1) * 6.283, rr = Math.sqrt(hash(i * 7.7)) * r * .97, y = h * Math.cos(rr / r * Math.PI / 2) ** 1.3;
      q.setFromEuler(new THREE.Euler(hash(i) * 3, hash(i * 2) * 3, hash(i * 5) * 3)); m4.compose(V(Math.cos(a) * rr, y, Math.sin(a) * rr), q, V(1, 1, 1).multiplyScalar(.7 + hash(i * 9) * .6));
      im.setMatrixAt(i, m4);
    }
    g.add(im);
  }
  return shadow(g);
}

// a ceramic cup: rim radius r, height h; userData.liquid (its colour changes), handle towards -x
export function makeCup(r = .017, h = .03, col = CERAMIC) {
  const g = new THREE.Group(), m = mat(col, .32);
  const body = new THREE.Mesh(lathe([[0, 0], [r * .7, 0], [r * .78, .002], [r * .9, h * .3], [r, h], [r * .9, h], [r * .82, h * .32], [r * .66, .004], [0, .004]], 48), m); g.add(body);
  const liquid = new THREE.Mesh(new THREE.CircleGeometry(r * .9, 40), mat(COFFEE, .18)); liquid.rotation.x = -Math.PI / 2; liquid.position.y = h * .8; g.add(liquid);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(h * .27, r * .15, 10, 24, Math.PI * 1.15), m); handle.rotation.z = Math.PI / 2 + .25; handle.position.set(-r * .98, h * .52, 0); g.add(handle);
  g.userData = { liquid, r, h, handle: V(-r * 1.5, h * .52, 0) };
  return shadow(g);
}

// steam: three wavy white strands on billboards; update(t, amount 0..1); the strands scroll upward
export function makeSteam(w = .03, h = .07, n = 3) {
  const [cv, x] = K.canvas(64, 512, 1);
  x.strokeStyle = '#fff'; x.lineWidth = 9; x.lineCap = 'round';
  x.beginPath(); for (let y = -10; y <= 522; y += 4) x.lineTo(32 + 17 * Math.sin(y / 512 * Math.PI * 4), y); x.stroke();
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
  g.update = (t, a, cam) => {
    g.visible = a > .01; if (!g.visible) return;
    if (cam) { const e = new THREE.Euler().setFromQuaternion(cam.quaternion, 'YXZ'); g.rotation.set(0, e.y, 0); }
    strands.forEach((p, i) => { p.material.opacity = a * (.55 + .15 * Math.sin(t * 2 + i)); p.material.map.offset.y = -(t * (.45 + .1 * i)) % 1; p.scale.y = .85 + .3 * a; p.position.y = p.geometry.parameters.height * .5 * p.scale.y; });
  };
  return g;
}

// a round dial (canvas): value in °C, a green band 92–96, the number big under the needle
function drawDial(c, v, s = 256) {
  c.clearRect(0, 0, s, s); const cx = s / 2, cy = s / 2;
  c.fillStyle = '#20252b'; c.beginPath(); c.arc(cx, cy, s / 2, 0, 7); c.fill();
  c.fillStyle = '#fbf8f2'; c.beginPath(); c.arc(cx, cy, s / 2 - 12, 0, 7); c.fill();
  const A0 = Math.PI * .8, A1 = Math.PI * 2.2, ang = v => A0 + (v - 60) / 40 * (A1 - A0);
  c.lineWidth = 20; c.strokeStyle = '#e7e9ec'; c.beginPath(); c.arc(cx, cy, s * .36, A0, A1); c.stroke();
  c.strokeStyle = K.COL.green; c.beginPath(); c.arc(cx, cy, s * .36, ang(92), ang(96)); c.stroke();
  c.strokeStyle = '#20252b'; c.lineWidth = 4; for (let k = 60; k <= 100; k += 10) { const a = ang(k); c.beginPath(); c.moveTo(cx + Math.cos(a) * s * .27, cy + Math.sin(a) * s * .27); c.lineTo(cx + Math.cos(a) * s * .31, cy + Math.sin(a) * s * .31); c.stroke(); }
  const ok = v >= 91.5 && v <= 96.5, a = ang(v);
  c.strokeStyle = ok ? K.COL.green : K.COL.red; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * s * .33, cy + Math.sin(a) * s * .33); c.stroke();
  c.fillStyle = '#20252b'; c.beginPath(); c.arc(cx, cy, 13, 0, 7); c.fill();
  K.txt(c, `${Math.round(v)}°C`, cx, cy + s * .26, { size: 58, wt: 800, font: K.SANS, col: ok ? K.COL.green : K.COL.red, align: 'center' });
}

// gooseneck kettle: body radius .03, the spout points +x; userData: tip (local), dial(v), handle (local grip)
export function makeKettle(world, dir = 1) {   // dir -1: the spout points -x
  const g = new THREE.Group(), body = mat(CHAR, .42, { metalness: .25 }), R = .03, Hh = .046;
  g.add(new THREE.Mesh(lathe([[0, 0], [R * .86, 0], [R * .97, .006], [R, Hh * .45], [R * .9, Hh * .85], [R * .55, Hh], [0, Hh]], 48), body));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(R * .55, R * .6, .004, 32), mat('#3a3f46', .4, { metalness: .3 })); lid.position.y = Hh + .002; g.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.0055, 16, 12), mat(WOOD, .5)); knob.position.y = Hh + .007; g.add(knob);
  const X = (x, y) => V(x * dir, y, 0);
  const curve = new THREE.CatmullRomCurve3([X(R * .82, Hh * .18), X(R * 1.35, Hh * .3), X(R * 1.62, Hh * .9), X(R * 1.85, Hh * 1.35), X(R * 2.3, Hh * 1.42), X(R * 2.62, Hh * 1.3)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .0032, 12), body));
  const hc = new THREE.CatmullRomCurve3([X(-R * .7, Hh * .9), X(-R * 1.45, Hh * .95), X(-R * 1.55, Hh * .45), X(-R * .95, Hh * .2)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(hc, 32, .0045, 12), mat(WOOD, .55)));
  // the thermometer: a dial on the front of the body, facing +z and a little up
  const [cv, c] = K.canvas(256, 256, 2), tex = world.tex(cv); drawDial(c, 80);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(.0175, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: .4, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .25 }));
  dial.position.set(0, Hh * .48, R * 1.0 + .0012); dial.rotation.x = -.12; g.add(dial);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.0178, .0016, 8, 40), mat('#9aa0a8', .3, { metalness: .6 })); rim.position.copy(dial.position); rim.rotation.x = -.12; g.add(rim);
  let shown = -1;
  g.userData = { tip: X(R * 2.66, Hh * 1.27), grip: X(-R * 1.5, Hh * .7), dialMesh: dial, H: Hh, dir,
    dial: v => { v = Math.round(v); if (v === shown) return; shown = v; drawDial(c, v); tex.needsUpdate = true; } };
  return shadow(g);
}

// digital scale: a steel platform at the back, the display on the top surface in front of it, tilted towards the viewer; userData.show(text, sub)
export const SCALE_TOP = V(0, .0185, -.014);
export function makeScale(world) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(rb(.086, .015, .1, .005), mat(CHAR, .45)); base.position.y = .0075; g.add(base);
  const top = new THREE.Mesh(rb(.074, .003, .062, .0012), mat(STEEL, .3, { metalness: .55 })); top.position.set(0, .0165, -.014); g.add(top);
  const panel = new THREE.Group(); panel.position.set(0, .0162, .033); panel.rotation.x = -Math.PI / 2 + .45; g.add(panel);
  const [cv, c] = K.canvas(400, 150, 2), tex = world.tex(cv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.062, .0232), new THREE.MeshStandardMaterial({ map: tex, roughness: .3, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .55 }));
  scr.position.z = .0007; panel.add(scr);
  const bez = new THREE.Mesh(rb(.068, .029, .002, .0008), mat('#1a1d22', .5)); bez.position.z = -.0005; panel.add(bez);
  let st = '';
  const show = (txt, sub = '', subCol = K.COL.accent) => {
    const k = txt + '|' + sub; if (k === st) return; st = k;
    c.fillStyle = '#1c2026'; c.fillRect(0, 0, 400, 150);
    K.txt(c, txt, sub ? 18 : 200, 78, { size: sub ? 84 : 96, wt: 500, col: '#f2efe6', align: sub ? 'left' : 'center' });
    if (sub) { c.fillStyle = subCol; K.rr(c, 268, 38, 116, 76, 14); c.fill(); K.txt(c, sub, 326, 78, { size: 44, wt: 800, font: K.SANS, col: '#fff', align: 'center' }); }
    tex.needsUpdate = true;
  };
  show('0.0 g');
  g.userData = { show, top: .015, screen: scr };
  return shadow(g);
}

// V60 dripper with a paper filter; userData.bed (grounds), water (rising), height
export function makeV60() {
  const g = new THREE.Group(), cer = mat('#f3f1ec', .3);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .004, 40), cer); flange.position.y = .002; g.add(flange);
  const H = .034, r0 = .009, r1 = .031;
  const cone = new THREE.Mesh(lathe([[r0, .004], [r1, H], [r1 - .0025, H], [r0 - .002, .006]], 48), cer); g.add(cone);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, rib = new THREE.Mesh(rb(.0016, H * .85, .0016, .0006), cer); const rm = (r0 + r1) / 2 + .0011; rib.position.set(Math.cos(a) * rm, .004 + H * .47, Math.sin(a) * rm); rib.lookAt(V(0, rib.position.y, 0)); rib.rotateX(-Math.atan((r1 - r0) / H)); g.add(rib); }
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.009, .0028, 10, 20, Math.PI * 1.3), cer); handle.rotation.set(Math.PI / 2, 0, .9); handle.position.set(-.031, .004, 0); handle.rotation.set(0, 0, Math.PI / 2 + .3); g.add(handle);
  const paper = new THREE.Mesh(lathe([[r0 * .6, .006], [r1 * .96, H + .003], [r1 * .94, H + .003], [r0 * .55, .007]], 48), mat('#efe4cf', .9, { side: THREE.DoubleSide })); g.add(paper);
  const bed = grounds(.017, .006, .0012, GROUND, 120); bed.position.y = .015; g.add(bed);
  const water = new THREE.Mesh(new THREE.CircleGeometry(.019, 40), mat(CREMA, .2)); water.rotation.x = -Math.PI / 2; water.position.y = .02; g.add(water);
  g.userData = { bed, water, H: H + .003, r0, r1, level: u => { water.visible = u > .01; const y = .016 + u * .012; water.position.y = y; const rr = r0 + (r1 - r0) * (y - .004) / H; water.scale.setScalar(rr / .019 * .93); } };
  g.userData.level(0); bed.visible = false;
  return shadow(g);
}

// hand grinder: glass catch cup (the grounds rise in it), steel body with a wood band, open hopper, crank on top
export function makeGrinder() {
  const g = new THREE.Group(), steel = mat(STEEL, .28, { metalness: .65 });
  const glass = new THREE.Mesh(lathe([[0, 0], [.016, 0], [.0172, .002], [.0172, .026], [.0158, .026], [.0158, .002], [0, .002]], 40), new THREE.MeshStandardMaterial({ color: '#dfe9ee', roughness: .08, transparent: true, opacity: .32, depthWrite: false }));
  glass.renderOrder = 2; g.add(glass);
  const pile = grounds(.0148, .004, .0015, GROUND, 90); pile.position.y = .002; g.add(pile);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(.0175, .0175, .003, 40), steel); foot.position.y = .0275; g.add(foot);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.018, .018, .046, 40), steel); body.position.y = .052; g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(.0186, .0186, .014, 40), mat(WOOD, .55)); band.position.y = .05; g.add(band);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(.0172, .0018, 8, 40), steel); lip.rotation.x = Math.PI / 2; lip.position.y = .075; g.add(lip);
  const fill = new THREE.Mesh(new THREE.CircleGeometry(.0165, 32), mat('#2a2d31', .6)); fill.rotation.x = -Math.PI / 2; fill.position.y = .07; g.add(fill);
  const hop = beans(14, i => [V((hash(i * 2.3) - .5) * .022, .0715 + hash(i * 4.1) * .002, (hash(i * 6.7) - .5) * .022), hash(i) * 6, hash(i * 3) * .6], .0042); g.add(hop);
  const crank = new THREE.Group(); crank.position.y = .077; g.add(crank);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, .012, 12), steel); axle.position.y = .006; crank.add(axle);
  const arm = new THREE.Mesh(rb(.036, .0035, .006, .0015), steel); arm.position.set(.018, .012, 0); crank.add(arm);
  const knobS = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .006, 12), steel); knobS.position.set(.034, .0155, 0); crank.add(knobS);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.006, 16, 12), mat(WOOD, .5)); knob.scale.y = 1.4; knob.position.set(.034, .023, 0); crank.add(knob);
  g.userData = { crank, pile, hop, knob: V(.034, .077 + .023, 0), hopper: V(0, .075, 0), side: V(-.02, .05, 0),
    fillTo: u => { pile.scale.set(1, Math.max(.05, u * 4.2), 1); pile.visible = u > .01; }, beansLeft: u => { hop.layout(Math.round(14 * u)); fill.visible = u > .02; } };
  g.userData.fillTo(0); g.userData.beansLeft(0);
  return shadow(g);
}

function drawLabel(c, fresh) {
  const w = 300, h = 340; c.clearRect(0, 0, w, h);
  c.fillStyle = fresh ? '#fdfbf5' : '#e7e1d6'; K.rr(c, 0, 0, w, h, 22); c.fill();
  c.strokeStyle = fresh ? '#20252b' : '#8c847a'; c.lineWidth = 6; K.rr(c, 10, 10, w - 20, h - 20, 16); c.stroke();
  { const bx = w / 2, by = 50; c.save(); c.translate(bx, by); c.rotate(-.5); c.fillStyle = fresh ? '#5b3825' : '#8c847a'; c.beginPath(); c.ellipse(0, 0, 26, 17, 0, 0, 7); c.fill(); c.strokeStyle = fresh ? '#fdfbf5' : '#e7e1d6'; c.lineWidth = 5; c.beginPath(); c.moveTo(-20, 3); c.bezierCurveTo(-6, -8, 6, 8, 20, -3); c.stroke(); c.restore(); }   // a coffee bean
  K.txt(c, 'disangrai', w / 2, 112, { size: 36, wt: 700, font: K.SANS, align: 'center', col: fresh ? '#5d6670' : '#8c847a' });
  K.txt(c, fresh ? '2 MINGGU' : '3 BULAN', w / 2, 180, { size: 52, wt: 800, font: K.SANS, align: 'center', col: fresh ? K.COL.green : K.COL.red });
  K.txt(c, 'lalu', w / 2, 238, { size: 36, wt: 700, font: K.SANS, align: 'center', col: fresh ? '#5d6670' : '#8c847a' });
  if (fresh) { c.fillStyle = K.COL.green; c.beginPath(); c.arc(w / 2, 292, 28, 0, 7); c.fill(); K.tick(c, w / 2, 292, 30, '#fff', 7); }
  else { c.fillStyle = 'rgba(120,112,100,.35)'; for (let i = 0; i < 260; i++) c.fillRect(hash(i) * w, hash(i * 3.3) * h, 3, 3); }
}
// a kraft bag of beans with a printed label (fresh: "2 MINGGU" + tick; old: "3 BULAN", dusty); open: beans show at the top
export function makeBag(world, fresh = true) {
  const g = new THREE.Group(), W = .052, H = .062, D = .028;
  const kraft = mat(fresh ? '#c9a372' : '#a99d8b', .85);
  const b = new THREE.Mesh(rb(W, H, D, .006), kraft); b.position.y = H / 2; g.add(b);
  if (fresh) {
    const top = new THREE.Mesh(rb(W * .86, .003, D * .7, .001), mat('#3a2418', .8)); top.position.y = H + .0005; g.add(top);
    const bs = beans(10, i => [V((hash(i * 1.7) - .5) * W * .7, H + .003, (hash(i * 5.1) - .5) * D * .5), hash(i * 2) * 6, .3], .0042); g.add(bs);
  } else { const fold = new THREE.Mesh(rb(W * 1.02, .012, D * 1.04, .004), mat('#968a78', .85)); fold.position.y = H - .002; fold.rotation.x = .2; g.add(fold); }
  const [cv, c] = K.canvas(300, 340, 2); drawLabel(c, fresh);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.04, .0453), new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .8 })); lab.position.set(0, H * .5, D / 2 + .0006); g.add(lab);
  g.userData = { label: lab, H, top: V(0, H + .004, 0) };
  return shadow(g);
}

// measuring spoon (bowl at the origin, handle along +x); userData.fill(u): beans in the bowl
export function makeSpoon(n = 8) {
  const g = new THREE.Group(), steel = mat(STEEL, .25, { metalness: .7 });
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.012, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(STEEL, .25, { metalness: .7, side: THREE.DoubleSide })); bowl.position.y = .012; g.add(bowl);
  const handle = new THREE.Mesh(rb(.042, .0025, .007, .001), steel); handle.position.set(.031, .011, 0); handle.rotation.z = .12; g.add(handle);
  const bs = beans(n, i => { const a = i / n * 6.28 + hash(i), rr = .0055 * Math.sqrt(hash(i * 4.4)); return [V(Math.cos(a) * rr, .0075 + hash(i * 7) * .003, Math.sin(a) * rr), hash(i * 3) * 6, hash(i) * .5]; }, .0036); g.add(bs);
  g.userData = { fill: u => bs.layout(Math.round(n * u)), lip: V(0, .012, 0) };
  return shadow(g);
}

// a small dosing bowl; userData.fill(u)
export function makeBowl() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(lathe([[0, 0], [.012, 0], [.0175, .016], [.0158, .016], [.011, .002], [0, .002]], 40), mat('#e9e4da', .3)));
  const bs = beans(26, i => { const a = hash(i * 1.3) * 6.28, rr = .011 * Math.sqrt(hash(i * 2.9)), y = .004 + (i / 26) * .009; return [V(Math.cos(a) * rr * (.6 + i / 60), y, Math.sin(a) * rr * (.6 + i / 60)), hash(i * 5) * 6, hash(i * 9) * .8]; }, .0042);
  g.add(bs); g.userData = { fill: u => bs.layout(Math.round(26 * u)), mouth: V(0, .016, 0) };
  g.userData.fill(0);
  return shadow(g);
}

// kitchen timer showing "6:00" in red
export function makeTimer(world) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(rb(.042, .032, .02, .006), mat('#f4f1ea', .4)); b.position.y = .016; g.add(b);
  const k = new THREE.Mesh(new THREE.CylinderGeometry(.005, .005, .005, 16), mat(CHAR, .4)); k.position.set(.012, .034, 0); g.add(k);
  const [cv, c] = K.canvas(240, 120, 2); c.fillStyle = '#1c2026'; K.rr(c, 0, 0, 240, 120, 16); c.fill(); K.txt(c, '6:00', 120, 62, { size: 82, wt: 500, col: '#ff5a4e', align: 'center' });
  const tex = world.tex(cv), scr = new THREE.Mesh(new THREE.PlaneGeometry(.034, .017), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .4, roughness: .3 }));
  scr.position.set(0, .017, .0102); g.add(scr);
  g.userData = { screen: scr };
  return shadow(g);
}

// a saucer with grounds: kind 'coarse' (big chunks), 'fine' (powder), 'medium'
export function makeDish(kind) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(lathe([[0, 0], [.019, 0], [.025, .004], [.0235, .0046], [.018, .0015], [0, .0015]], 40), mat(CERAMIC, .3)));
  const p = kind === 'coarse' ? grounds(.016, .007, .0034, GROUND, 70) : kind === 'fine' ? grounds(.016, .008, 0, FINE) : grounds(.016, .007, .0016, GROUND);
  p.position.y = .0015; g.add(p);
  return shadow(g);
}

// the home coffee bar: teal body, cream top; top surface at y = TOP
export const BAR = { w: .72, d: .17, TOP: .078 };
export function makeBar() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(rb(BAR.w, BAR.TOP - .006, BAR.d, .012), mat('#3f6f7d', .6)); body.position.y = (BAR.TOP - .006) / 2; g.add(body);
  const top = new THREE.Mesh(rb(BAR.w + .016, .008, BAR.d + .014, .0035), mat('#f4e3b5', .7)); top.position.y = BAR.TOP - .004; g.add(top);
  const kick = new THREE.Mesh(rb(BAR.w - .02, .01, BAR.d + .002, .003), mat('#2f5662', .7)); kick.position.y = .005; g.add(kick);
  for (let k = 0; k < 7; k++) { const s = new THREE.Mesh(rb(.0025, BAR.TOP - .03, .002, .001), mat('#36616e', .6)); s.position.set(-BAR.w / 2 + .06 + k * (BAR.w - .12) / 6, (BAR.TOP - .006) / 2 + .002, BAR.d / 2 + .0002); g.add(s); }
  return shadow(g);
}

// the title tent: a standing card on the bar, the headline and the recipe line
export function makeTitle(world) {
  const w = .2, h = .118, g = new THREE.Group();
  const [cv, c] = K.canvas(800, 472, 2);
  c.fillStyle = K.COL.card; K.rr(c, 0, 0, 800, 472, 34); c.fill(); K.grain(c, 800, 472, 11, 7000); c.fillStyle = K.COL.accent; c.fillRect(0, 0, 800, 20);
  K.txt(c, 'Kopi Kurang', 56, 120, { size: 92, wt: 800, font: K.SANS, ls: -1 });
  const kw = K.txt(c, 'Sedap', 56, 232, { size: 92, wt: 800, font: K.SANS, ls: -1 }); K.txt(c, '?', 56 + kw + 4, 232, { size: 92, wt: 800, font: K.SANS, col: K.COL.accent });
  c.fillStyle = K.COL.line; c.fillRect(56, 300, 688, 3);
  K.txt(c, '1:15 · 92–96 °C', 56, 352, { size: 40, wt: 500, ls: 2 });
  K.txt(c, 'GILING SEGAR', 56, 410, { size: 40, wt: 500, ls: 4, col: K.COL.accent });
  // a small cup with steam, drawn
  c.strokeStyle = K.COL.ink; c.lineWidth = 10; c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = K.COL.accent; c.beginPath(); c.moveTo(560, 330); c.lineTo(720, 330); c.lineTo(705, 420); c.quadraticCurveTo(700, 440, 680, 440); c.lineTo(600, 440); c.quadraticCurveTo(580, 440, 575, 420); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.arc(730, 372, 22, -1.3, 1.3); c.stroke();
  for (const x of [610, 650, 690]) { c.beginPath(); c.moveTo(x, 312); c.bezierCurveTo(x - 16, 290, x + 16, 270, x, 246); c.stroke(); }
  const face = new THREE.MeshStandardMaterial({ map: world.tex(cv), roughness: .8 }), plain = new THREE.MeshStandardMaterial({ color: K.COL.card, roughness: .85 });
  const lean = .16, f = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0014), [plain, plain, plain, plain, face, plain]), b = new THREE.Mesh(new THREE.BoxGeometry(w, h, .0014), plain);
  const dz = Math.sin(lean) * h / 2, hy = Math.cos(lean) * h / 2;
  f.position.set(0, hy, dz); f.rotation.x = -lean; b.position.set(0, hy, -dz); b.rotation.x = lean; g.add(f, b);
  g.userData = { front: f, w, h };
  return shadow(g);
}

// marks: a red "?" (puzzled), shiver strokes (sour), a dark cloud (bitter), three dots (flat), amber sparkles (glad); flat fill + ink hull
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
export function makeShiver(r = .05) {
  const g = new THREE.Group();
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + .3, m = new THREE.Mesh(new THREE.CapsuleGeometry(r * .035, r * .22, 4, 8), flatM('#1c1612')); m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); m.rotation.z = a; g.add(m); }
  return g;
}
export function makeCloud(s = .03) {
  const g = new THREE.Group();
  for (const [x, y, r] of [[-.5, 0, .42], [0, .18, .55], [.5, 0, .42], [0, -.12, .45]]) { const p = withHull(w => new THREE.SphereGeometry(s * r + w, 20, 14), '#5b5550', .0015); p.position.set(x * s, y * s, 0); p.scale.z = .55; g.add(p); }
  for (const x of [-.3, .05, .4]) { const d = new THREE.Mesh(new THREE.CapsuleGeometry(s * .05, s * .22, 4, 8), flatM('#5b5550')); d.position.set(x * s, -.7 * s, 0); d.rotation.z = .3; g.add(d); }
  return g;
}
export function makeDots(s = .012) {
  const g = new THREE.Group();
  for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(s * .32, 12, 10), flatM('#1c1612')); d.position.x = k * s; d.scale.z = .5; g.add(d); }
  return g;
}
export function makeSparkle(s = .012, col = K.COL.accent) {
  const star = k => { const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 2, r = (i % 2 ? s * .32 : s) * k; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(sh); };
  const g = new THREE.Group(), back = new THREE.Mesh(star(1.28), flatM('#1c1612')); back.position.z = -.0006; g.add(back, new THREE.Mesh(star(1), flatM(col)));
  return g;
}
