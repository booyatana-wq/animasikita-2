// The table's objects: the glass bowl-sea (live water surface), sand and shells, the gauge with two clips, the Moon ball and its shelf,
// the Sun lamp and its 46 % dial, a cup, the PERAGAAN tag and the title card. 1 unit = 1000 canvas px; everything casts shadows.
import * as THREE from 'three';
import { rbox } from './world.js';
import * as K from './cards.js';
import { hash, V } from './anim.js';

const C = K.COL;
export const mat = (color, roughness = .6, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...o });
const mesh = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const face = (world, cv, w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat('#ffffff', .75, { map: world.tex(cv), transparent: true }));

// ── the sea in a bowl ──  C: centre on the table; R: radius; FLOOR: bowl floor height; H0: rest water height; A: the Moon's swing
export const SEA = { C: V(.015, 0, .02), R: .085, FLOOR: .02, H0: .058, A: .018, RIM: .092, TH: 70 * Math.PI / 180 };

export function makeBowl() {
  const g = new THREE.Group(), R = SEA.R;
  g.add(mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.1, .018, 72), mat('#a8774a', .55), 0, .009, 0));
  g.add(mesh(new THREE.CylinderGeometry(R + .002, R + .002, .004, 72), mat('#e9d9b4', .9), 0, .019, 0));   // sandy floor
  // a sand bank along the back, with shells on it
  const bank = mesh(new THREE.SphereGeometry(.05, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e6cf9c', .95), .022, .02, -.03); bank.scale.set(1, .5, .72); g.add(bank);
  const shell = (x, y, z, ry, s, col) => {   // a scallop: ribs fanning from a hinge
    const sh = new THREE.Group(), m = mat(col, .5);
    for (let i = -3; i <= 3; i++) { const a = i * .3, geo = new THREE.CapsuleGeometry(.0022, .011, 4, 8); geo.rotateX(Math.PI / 2); const rib = mesh(geo, m, Math.sin(a) * .0085, 0, Math.cos(a) * .0085); rib.rotation.y = a; sh.add(rib); }
    sh.add(mesh(new THREE.SphereGeometry(.0034, 12, 8), m));
    sh.position.set(x, y, z); sh.rotation.y = ry; sh.scale.setScalar(s); g.add(sh);
  };
  shell(-.03, .0235, .04, .5, 1.25, '#f08f72'); shell(.04, .044, -.018, -.7, 1.0, '#fdf0dc'); shell(.008, .0235, .05, -.2, .9, '#fdf0dc'); shell(-.05, .0235, -.008, 1.8, 1.0, '#f2a98a');
  for (let i = 0; i < 12; i++) g.add(mesh(new THREE.SphereGeometry(.0025 + hash(i) * .002, 8, 6), mat(i % 2 ? '#c9b48a' : '#b59a72', .9), (hash(i * 3.1) - .5) * .1, .0215, (hash(i * 7.7) - .2) * .08));
  // glass wall and rim
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(R + .004, R + .003, SEA.RIM - .016, 96, 1, true), new THREE.MeshStandardMaterial({ color: '#dcf1fb', roughness: .06, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = (SEA.RIM + .016) / 2; glass.renderOrder = 4; g.add(glass);
  const rim = mesh(new THREE.TorusGeometry(R + .004, .0024, 12, 120), mat('#eef7fb', .15, { metalness: .15 }), 0, SEA.RIM, 0); rim.rotation.x = Math.PI / 2; g.add(rim);
  g.position.copy(SEA.C);
  return g;
}

// water: a disc of rings plus a skirt down to the floor; update(heightFn(r, theta)) moves it. The line where it meets the glass is drawn too.
export function makeWater() {
  const NR = 16, NS = 96, R = SEA.R, g = new THREE.Group();
  const top = new THREE.BufferGeometry(), tp = new Float32Array((NR + 1) * (NS + 1) * 3), ti = [];
  for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; ti.push(a, a + 1, b, a + 1, b + 1, b); }
  top.setAttribute('position', new THREE.BufferAttribute(tp, 3)); top.setIndex(ti);
  const si = []; for (let j = 0; j < NS; j++) { const a = j * 2; si.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const strip = () => { const b = new THREE.BufferGeometry(), p = new Float32Array((NS + 1) * 6); b.setAttribute('position', new THREE.BufferAttribute(p, 3)); b.setIndex(si); return [b, p]; };
  const [side, sp] = strip(), [line, lp] = strip();
  const mt = new THREE.Mesh(top, new THREE.MeshStandardMaterial({ color: '#3fa6d4', roughness: .14, transparent: true, opacity: .68, depthWrite: false, side: THREE.DoubleSide }));
  const ms = new THREE.Mesh(side, new THREE.MeshStandardMaterial({ color: '#2385bb', roughness: .2, transparent: true, opacity: .58, depthWrite: false, side: THREE.DoubleSide }));
  const ml = new THREE.Mesh(line, new THREE.MeshBasicMaterial({ color: '#e8fbff', side: THREE.DoubleSide }));
  ms.renderOrder = 2; mt.renderOrder = 3; ml.renderOrder = 5; mt.receiveShadow = true; for (const m of [mt, ms, ml]) { m.frustumCulled = false; g.add(m); }
  g.update = h => {
    for (let i = 0; i <= NR; i++) for (let j = 0; j <= NS; j++) { const r = R * i / NR, a = j / NS * Math.PI * 2; tp.set([Math.cos(a) * r, h(r, a), Math.sin(a) * r], (i * (NS + 1) + j) * 3); }
    for (let j = 0; j <= NS; j++) {
      const a = j / NS * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R, y = h(R, a);
      sp.set([x, y, z, x, SEA.FLOOR, z], j * 6);
      lp.set([x * 1.025, y + .0011, z * 1.025, x * 1.025, y - .0011, z * 1.025], j * 6);
    }
    for (const b of [top, side, line]) b.attributes.position.needsUpdate = true;
    top.computeVertexNormals(); side.computeVertexNormals();
  };
  g.position.copy(SEA.C);
  return g;
}

// the gauge on the front of the glass: a thin white stick with ticks, two clips (userData.hi / lo, move .position.y), two ghost marks
export function makeGauge(world) {
  const g = new THREE.Group();
  const [cv, c] = K.canvas(40, 340, 3);
  c.fillStyle = 'rgba(253,253,252,.94)'; K.rr(c, 0, 0, 40, 340, 10); c.fill();
  c.fillStyle = C.ink; for (let i = 0; i <= 16; i++) c.fillRect(4, 16 + i * 19, i % 4 ? 10 : 18, 3);
  const stick = face(world, cv, .0085, .072); stick.position.y = SEA.H0 + .002; g.add(stick);
  const clip = (text, col) => {
    const cl = new THREE.Group();
    cl.add(mesh(rbox(.016, .0065, .008, .002), mat(col, .4), -.001, 0, .001));
    cl.add(mesh(rbox(.036, .0135, .004, .002), mat(col, .45), .0255, 0, .001));
    const [lc, x] = K.canvas(180, 66, 3); K.txt(x, text, 90, 35, { size: 38, wt: 800, font: K.SANS, col: '#ffffff', align: 'center' });
    const l = face(world, lc, .036, .0132); l.position.set(.0255, 0, .0032); cl.add(l); cl.userData.label = l;
    g.add(cl); return cl;
  };
  const hi = clip('TINGGI', '#b8650a'), lo = clip('RENDAH', '#20607a');
  const ghost = y => { const m = new THREE.Group(); for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.PlaneGeometry(.0055, .0018), new THREE.MeshBasicMaterial({ color: C.ink })); d.position.set(.0085 + i * .0085, 0, .001); m.add(d); } m.position.y = y; g.add(m); return m; };
  g.userData = { hi, lo, ghostHi: ghost(SEA.H0 + SEA.A), ghostLo: ghost(SEA.H0 - SEA.A) };
  g.position.set(SEA.C.x + Math.cos(SEA.TH) * (SEA.R + .009), 0, SEA.C.z + Math.sin(SEA.TH) * (SEA.R + .009));
  return g;
}

export function makeMoon(r = .023) {
  const g = new THREE.Group();
  const [cv, c] = K.canvas(1024, 512, 1);
  c.fillStyle = '#e4ddca'; c.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 90; i++) {
    const x = hash(i * 1.7) * 1024, y = 60 + hash(i * 4.9) * 390, rr = 8 + hash(i * 8.3) ** 3 * 60;
    c.fillStyle = 'rgba(120,114,104,.42)'; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,253,244,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, rr, .3, 2.6); c.stroke();
  }
  g.add(mesh(new THREE.SphereGeometry(r, 48, 32), mat('#ffffff', .85, { map: world_tex(cv) })));
  return g;
}
const world_tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };

// the Moon's shelf: a wooden block with a ring for the ball and a BULAN tag on its front
export const SHELF = { C: V(-.222, 0, .055), TOP: .095, W: .105, D: .062 };
export function makeShelf(world) {
  const g = new THREE.Group();
  g.add(mesh(rbox(SHELF.W, SHELF.TOP, SHELF.D, .006), mat('#c08d5c', .55), 0, SHELF.TOP / 2, 0));
  const ring = mesh(new THREE.TorusGeometry(.012, .003, 10, 32), mat('#8a5e3a', .5), -.026, SHELF.TOP + .002, 0); ring.rotation.x = Math.PI / 2; g.add(ring);
  const [cv, c] = K.canvas(220, 84, 3); c.fillStyle = C.card; K.rr(c, 0, 0, 220, 84, 14); c.fill(); K.txt(c, 'BULAN', 110, 44, { size: 52, wt: 800, font: K.SANS, align: 'center' });
  const tag = face(world, cv, .062, .0237); tag.position.set(0, .055, SHELF.D / 2 + .0008); g.add(tag);
  g.userData.tag = tag; g.position.copy(SHELF.C);
  return g;
}

// the Sun: a round lamp on a post (userData.arm swings, userData.light(0..1) switches it on)
export const LAMP = { C: V(.17, 0, -.035), Y: .19, ARM: .016 };
export function makeLamp() {
  const g = new THREE.Group(), steel = mat('#4a525b', .35, { metalness: .5 });
  g.add(mesh(new THREE.CylinderGeometry(.03, .034, .01, 40), steel, 0, .005, 0));
  g.add(mesh(new THREE.CylinderGeometry(.0035, .0035, .15, 16), steel, 0, .085, 0));
  const arm = new THREE.Group(); arm.position.y = LAMP.Y; g.add(arm);
  const bulbM = new THREE.MeshStandardMaterial({ color: '#efe7d6', roughness: .35, emissive: '#ff9d0a', emissiveIntensity: 0 });
  const bulb = mesh(new THREE.SphereGeometry(.033, 48, 32), bulbM, 0, 0, LAMP.ARM); bulb.castShadow = false; arm.add(bulb);
  arm.add(mesh(new THREE.CylinderGeometry(.01, .014, .012, 24), steel, 0, -.036, LAMP.ARM));
  const [cv, c] = K.canvas(256, 256, 1), gr = c.createRadialGradient(128, 128, 30, 128, 128, 128); gr.addColorStop(0, 'rgba(255,180,50,.8)'); gr.addColorStop(1, 'rgba(255,180,50,0)'); c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: world_tex(cv), transparent: true, depthWrite: false })); halo.scale.set(.13, .13, 1); halo.position.z = LAMP.ARM; arm.add(halo);
  const light = new THREE.PointLight('#ffb347', 0, .5, 2); light.position.set(-.03, 0, .04); arm.add(light);
  g.userData = { arm, light: k => { bulbM.emissiveIntensity = .8 * k; halo.material.opacity = .7 * k; halo.visible = k > .01; light.intensity = .006 * k; } };
  g.userData.light(0); g.position.copy(LAMP.C);
  return g;
}

// the dial plate: MATAHARI, a half-round meter whose needle runs 0..100 (the Moon = 100), the number below
export function makeDial(world) {
  const g = new THREE.Group(), W = 300, H = 250, [cv, c] = K.canvas(W, H, 3);
  const m = face(world, cv, .075, .0625);
  let last = -1;
  const draw = v => {
    const n = Math.round(v); if (n === last) return; last = n;
    c.clearRect(0, 0, W, H); c.fillStyle = C.card; K.rr(c, 0, 0, W, H, 20); c.fill();
    K.txt(c, 'MATAHARI', W / 2, 30, { size: 36, wt: 800, font: K.SANS, align: 'center' });
    const cx = W / 2, cy = 152, r = 86, a = q => Math.PI * (1 + q / 100);
    c.lineWidth = 18; c.strokeStyle = C.line; c.beginPath(); c.arc(cx, cy, r, Math.PI, 2 * Math.PI); c.stroke();
    c.strokeStyle = C.accent; c.beginPath(); c.arc(cx, cy, r, Math.PI, a(Math.max(.1, v))); c.stroke();
    c.strokeStyle = C.ink; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a(v)) * 68, cy + Math.sin(a(v)) * 68); c.stroke();
    c.fillStyle = C.ink; c.beginPath(); c.arc(cx, cy, 11, 0, 7); c.fill();
    K.txt(c, n + '%', W / 2, 192, { size: 56, wt: 800, font: K.SANS, align: 'center', col: '#b8650a' });
    K.txt(c, 'dari Bulan', W / 2, 230, { size: 26, wt: 600, align: 'center', col: C.ink });
    m.material.map.needsUpdate = true;
  };
  draw(0);
  g.add(mesh(rbox(.079, .0665, .006, .003), mat('#d9dde2', .6), 0, .0335, -.0035));
  m.position.set(0, .0335, .0002); g.add(m);
  g.userData = { draw, face: m };
  return g;
}

export function makeCup() {
  const g = new THREE.Group(), cer = mat('#f6efe2', .3);
  const pts = [[0, 0], [.012, 0], [.016, .006], [.0175, .028], [.0158, .028], [.0145, .008], [0, .006]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(pts, 48), cer));
  g.add(mesh(new THREE.CylinderGeometry(.0154, .0154, .001, 40), mat('#6a3f22', .2), 0, .024, 0));
  g.add(mesh(new THREE.TorusGeometry(.0072, .0022, 10, 24), cer, .019, .015, 0));
  g.add(mesh(new THREE.CylinderGeometry(.0178, .0178, .004, 40), mat(C.teal, .45), 0, .016, 0));
  return g;
}

export function makeSteam() {
  const g = new THREE.Group(), ms = [];
  for (let k = 0; k < 2; k++) {
    const geo = new THREE.PlaneGeometry(.004, .045, 1, 20), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(k ? .006 : -.005, .024, 0); g.add(m); ms.push([m, geo.attributes.position.array.slice()]);
  }
  g.update = (t, a) => { g.visible = a > .01; ms.forEach(([m, base], k) => { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const u = base[i * 3 + 1] / .045 + .5; p.setX(i, base[i * 3] * (1 - u * .8) + Math.sin(u * 7 - t * 3 + k * 2) * .004 * u); } p.needsUpdate = true; m.material.opacity = .4 * a; }); };
  return g;
}

export function makeTag(world) {   // "PERAGAAN": a small tented sign
  const g = new THREE.Group(), [cv, c] = K.canvas(260, 70, 3);
  c.fillStyle = C.card; K.rr(c, 0, 0, 260, 70, 14); c.fill(); K.txt(c, 'PERAGAAN', 130, 37, { size: 38, wt: 600, align: 'center', col: C.ink, ls: 3 });
  const m = face(world, cv, .062, .0167); m.position.set(0, .0095, .0005); m.rotation.x = -.35;
  const back = mesh(rbox(.064, .019, .003, .0012), mat('#d9dde2', .6), 0, .0093, -.0013); back.rotation.x = -.35;
  g.add(back, m); g.userData.face = m;
  return g;
}

export function makeTitle(world) {   // the closing card, standing and leaning back on the table
  const g = new THREE.Group(), W = 520, H = 220, [cv, c] = K.canvas(W, H, 3);
  c.fillStyle = C.card; K.rr(c, 0, 0, W, H, 26); c.fill();
  c.fillStyle = C.accent; c.fillRect(36, 32, 70, 12);
  K.txt(c, 'Apa jadinya jika', 36, 96, { size: 54, wt: 800, font: K.SANS });
  K.txt(c, 'bulan tidak ada', 36, 164, { size: 54, wt: 800, font: K.SANS });
  const w = .2, h = w * H / W;
  const body = new THREE.Group(); body.rotation.x = -.32; g.add(body);
  body.add(mesh(rbox(w + .004, h + .004, .006, .003), mat('#fbfaf6', .7), 0, h / 2, -.0036));
  const m = face(world, cv, w, h); m.position.set(0, h / 2, .0002); body.add(m);
  g.userData = { face: m, w, h };
  return g;
}
