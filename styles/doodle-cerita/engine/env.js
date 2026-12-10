// Doodle Cerita worlds (the environment kit): nine domains built from small set pieces, so two films never have to share one village.
//   const env = makeEnv(world, 'pantai', { time: 'senja', palette: 'koral', pieces: ['laut', 'payung'], particles: ['kabut'] });
// A world is an atmosphere (sky, sun, fog, particles) plus a set group built from pieces; every piece is optional and the film adds its
// own props next to them. Units are metres. The stage is the clear floor around the group's origin (|x| < 1.6, -1 < z < 2.5); scenery
// stands behind and beside it; the camera is on +z. A portrait frame is narrow (about 4 m wide at 6 m), so sets are stacked upwards.
//   DOMAINS   desa (the village of scenes.js, the default) · langit · angkasa · pantai · hutan · kota · kamar · dapur · halaman
//   TIMES     pagi · siang · senja · malam          PALETTES  desa · laut · kebun · koral · lavender · indigo · bata · mint
//   PARTICLES bintang · hujan · debu · kabut · kunang
// The catalogue Render Studio and the visual lint read (app/electron/lib/visual.cjs) lists the same ids; a unit test keeps them equal.
import * as THREE from 'three';
import * as K from './cards.js';
import { mat, box, rb, board, setTex, signCanvas, makePalm, makeWarung, makeSawah, makeRumah, makeJalan } from './scenes.js';
import { hash, clamp } from '/core/lib.js';

// sky [top, middle, horizon] · sun [colour, intensity, direction] · hemi [sky, ground, intensity] · haze + fog [near, far] · clouds
// [tint, opacity] · stars 0..1 · amb: the room environment's strength · lamp 0..1: how far lamps and windows are lit
export const TIMES = {
  pagi: { sky: ['#5fa9e0', '#ffd7ae', '#fff0d8'], sun: ['#ffdcae', 2.5, [-1.0, .8, .75]], hemi: ['#ffeeda', '#c7a884', 1.0], haze: '#ffe6cb', fog: [26, 130], cloud: ['#fff3e4', .95], stars: 0, amb: .35, lamp: 0 },
  siang: { sky: ['#3f8fd8', '#86bfe8', '#d9ecf4'], sun: ['#fff1dc', 2.6, [-.55, 1.35, .75]], hemi: ['#bfdcff', '#d9a874', 1.05], haze: '#cfe3ec', fog: [40, 160], cloud: ['#ffffff', 1], stars: 0, amb: .35, lamp: 0 },
  senja: { sky: ['#4a3a86', '#e9736a', '#ffbd7d'], sun: ['#ffa968', 2.5, [.95, .75, .7]], hemi: ['#ffc2a8', '#7a5a7a', .85], haze: '#f3a58a', fog: [26, 120], cloud: ['#ffb29a', .85], stars: .25, amb: .28, lamp: .8 },
  malam: { sky: ['#0a1136', '#1d2f6b', '#41619f'], sun: ['#c8d6ff', 1.75, [-.6, 1.25, .75]], hemi: ['#8ea6f4', '#4b4468', .95], haze: '#2b4179', fog: [24, 120], cloud: ['#44588f', .5], stars: 1, amb: .22, lamp: 1 },
};
// ground + ground2, two wall colours (main, main2), two accents, leaves, wood, stone, water + deep; tint pulls the sky a little that way
export const PALETTES = {
  desa: { ground: '#c88854', ground2: '#b97a49', main: '#e9dcc4', main2: '#b5523a', accent: '#c4362b', accent2: '#f3cf4a', leaf: '#3f8f3a', leaf2: '#2b6a2c', wood: '#8a5a32', stone: '#a08d78', water: '#4aa2c6', deep: '#2f7fa8', tint: '#ffffff' },
  laut: { ground: '#f0dcae', ground2: '#dcc28c', main: '#f6f1e4', main2: '#2f93ad', accent: '#ff7657', accent2: '#ffd166', leaf: '#35a083', leaf2: '#22795f', wood: '#a8744a', stone: '#93a5ad', water: '#26b0c9', deep: '#15749f', tint: '#aeeaf2' },
  kebun: { ground: '#86b85c', ground2: '#74a64e', main: '#f6ecd2', main2: '#de9a38', accent: '#e2552f', accent2: '#f8c94c', leaf: '#4a9c46', leaf2: '#2f7539', wood: '#8a5f3c', stone: '#a9a890', water: '#5bb7cc', deep: '#3a8fae', tint: '#e6f6cb' },
  koral: { ground: '#f1c6a6', ground2: '#e3ae8b', main: '#ffe5d6', main2: '#e9765d', accent: '#26958f', accent2: '#ffd27a', leaf: '#58a383', leaf2: '#3b8068', wood: '#b0704a', stone: '#c7a698', water: '#49b3b9', deep: '#2c8c9c', tint: '#ffcdb8' },
  lavender: { ground: '#75699f', ground2: '#665a92', main: '#e8e1f8', main2: '#8e7dd0', accent: '#ffcb57', accent2: '#ff8fa3', leaf: '#4b8590', leaf2: '#356577', wood: '#7c5c80', stone: '#948dbe', water: '#5f86d6', deep: '#4462b4', tint: '#c9b6ff' },
  indigo: { ground: '#35558c', ground2: '#2b477a', main: '#e2eaff', main2: '#4f78c0', accent: '#ffd166', accent2: '#ff9b71', leaf: '#2f7a78', leaf2: '#215a5e', wood: '#6a5464', stone: '#7086b4', water: '#3570c4', deep: '#23509a', tint: '#8fb0ff' },
  bata: { ground: '#8b8583', ground2: '#777170', main: '#dc6b4b', main2: '#f2c77f', accent: '#2d74b5', accent2: '#f7d04a', leaf: '#5d9d5a', leaf2: '#437c45', wood: '#86583a', stone: '#b9b1a7', water: '#4f94b8', deep: '#356f93', tint: '#ffd9b5' },
  mint: { ground: '#c5e2d2', ground2: '#b0d3c2', main: '#f8f4ea', main2: '#79c4ad', accent: '#ee6c69', accent2: '#f6c566', leaf: '#4fa77c', leaf2: '#36835f', wood: '#b98a5e', stone: '#b4c1b9', water: '#5fc0cc', deep: '#3b9cae', tint: '#cff3e4' },
};

// ── small builders ──
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const at = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; return o; };
const sh = m => { m.castShadow = true; m.receiveShadow = true; return m; };
const ball = (r, m, sx = 1, sy = 1, sz = 1) => { const o = sh(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m)); o.scale.set(sx, sy, sz); return o; };
const cyl = (r0, r1, h, m, n = 18) => sh(new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), m));
const cone = (r, h, m, n = 18) => sh(new THREE.Mesh(new THREE.ConeGeometry(r, h, n), m));
const G = (...k) => { const g = new THREE.Group(); if (k.length) g.add(...k); return g; };
const plane = (w, h, m) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
const lum = (col, i = 1) => mat(col, .6, { emissive: col, emissiveIntensity: i });
const mix = (a, b, u) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), u).getHexString();
const tex = cv => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const std = (cv, o = {}) => new THREE.MeshStandardMaterial({ map: tex(cv), roughness: .9, ...o });
// a soft round light (additive sprite)
function glow(col, size, op = .8, add = true) {
  const [c, x] = K.canvas(128, 128, 1), k = new THREE.Color(col), rgb = [k.r, k.g, k.b].map(v => Math.round(Math.pow(v, 1 / 2.2) * 255)).join();
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${rgb},.9)`); g.addColorStop(.35, `rgba(${rgb},.3)`); g.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(c), transparent: true, depthWrite: false, fog: false, opacity: op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.material.toneMapped = false; s.scale.setScalar(size); return s;
}
// the mottled floor: a tile in the palette's ground colours; kind 'rumput' adds grass strokes, 'pasir' fine grit, 'polos' neither
function floorMesh(c, kind = 'pasir', { size = 160, base = c.P.ground, alt = c.P.ground2, rep = 8 } = {}) {
  const px = 1024, [cv, x] = K.canvas(px, px, 1), tiled = f => { for (const dx of [-px, 0, px]) for (const dy of [-px, 0, px]) { x.save(); x.translate(dx, dy); f(); x.restore(); } };   // drawn over the edges too: no seam
  x.fillStyle = base; x.fillRect(0, 0, px, px);
  for (let i = 0; i < 90; i++) {
    const cx = hash(i * 1.7) * px, cy = hash(i * 2.9) * px, r = 48 + hash(i * 4.1) * 140, g = x.createRadialGradient(cx, cy, 0, cx, cy, r), col = hash(i * 6.3) < .55 ? alt : mix(base, '#ffffff', .25);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = .28; tiled(() => { x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); });
  }
  x.globalAlpha = 1;
  if (kind === 'rumput') for (let i = 0; i < 2600; i++) { const a = hash(i * 1.3) * px, b = hash(i * 2.3) * px; x.strokeStyle = hash(i * 5.1) < .5 ? mix(base, '#000000', .16) : mix(base, '#ffffff', .18); x.lineWidth = 2.4; x.globalAlpha = .5; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (hash(i) - .5) * 8, b - 12); x.stroke(); }
  x.globalAlpha = 1;
  if (kind === 'pasir') K.grain(x, px, px, 3, 50000, 'rgba(70,40,20,.1)', 'rgba(255,255,255,.12)');
  const t = tex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(size / rep, size / rep);
  const m = plane(size, size, new THREE.MeshStandardMaterial({ map: t, roughness: .97 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return G(m);
}
function hills(c, list) { const g = G(); for (const [x, z, r, h, col] of list) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat(col, 1)); m.scale.y = h / r; m.position.set(x, -.02, z); g.add(m); } return g; }
function tree(c, h = 3.4, s = 1, seed = 1) {     // a round-headed tree
  const g = G(cyl(.09 * s, .15 * s, h * .55, mat(c.P.wood, .9), 10)); g.children[0].position.y = h * .275;
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28 + seed, r = k === 6 ? 0 : .5 * s; g.add(at(ball((.52 + .16 * hash(seed + k)) * s, mat(k % 2 ? c.P.leaf : c.P.leaf2, .9)), Math.cos(a) * r, h * .72 + (k === 6 ? .38 * s : .16 * hash(seed * 3 + k)), Math.sin(a) * r)); }
  return g;
}
function pine(c, h = 3, col = c.P.leaf2) { const g = G(at(cyl(.07, .1, h * .3, mat(c.P.wood, .9), 8), 0, h * .15, 0)); for (let k = 0; k < 3; k++) g.add(at(cone(h * (.28 - k * .06), h * .4, mat(k % 2 ? mix(col, '#ffffff', .08) : col, .9), 12), 0, h * (.38 + k * .22), 0)); return g; }
function bush(c, s = 1, seed = 1, col = null) { const g = G(); for (let k = 0; k < 4; k++) g.add(at(ball(.26 * s * (.8 + .4 * hash(seed + k)), mat(col || (k % 2 ? c.P.leaf : c.P.leaf2), .9)), (k - 1.5) * .22 * s, .16 * s, (hash(seed * 2 + k) - .5) * .2 * s)); return g; }
function flower(col, h = .4) { const g = G(at(cyl(.012, .012, h, mat('#4a8a3f', .8), 6), 0, h / 2, 0)); for (let k = 0; k < 5; k++) g.add(at(ball(.045, mat(col, .7), 1, .6, 1), Math.cos(k * 1.257) * .06, h, Math.sin(k * 1.257) * .06)); g.add(at(ball(.04, mat('#f7c948', .6)), 0, h + .015, 0)); return g; }
function rock(c, s = 1, seed = 1, col = c.P.stone) { const geo = new THREE.IcosahedronGeometry(.4 * s, 1), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = .86 + .24 * hash(Math.round(p.getX(i) * 50) + Math.round(p.getY(i) * 70) * 3 + Math.round(p.getZ(i) * 90) * 7 + seed); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .75, p.getZ(i) * k); } geo.computeVertexNormals(); return sh(new THREE.Mesh(geo, mat(col, .95))); }
function pot(c, s = 1, col = c.P.main2) { const g = G(at(cyl(.17 * s, .12 * s, .26 * s, mat(col, .85), 20), 0, .13 * s, 0)); for (let k = 0; k < 6; k++) { const l = ball(.15 * s, mat(k % 2 ? c.P.leaf : c.P.leaf2, .8), 1, .35, .5); l.position.set(Math.cos(k * 1.05) * .12 * s, (.36 + .06 * (k % 3)) * s, Math.sin(k * 1.05) * .12 * s); l.rotation.set(0, -k * 1.05, .6); g.add(l); } return g; }
function wallCanvas(base, kind, ink) {            // wallpaper: 'garis' stripes, 'titik' dots, 'ubin' tiles, 'polos'
  const [cv, x] = K.canvas(512, 512, 1); x.fillStyle = base; x.fillRect(0, 0, 512, 512); x.fillStyle = ink; x.strokeStyle = ink;
  if (kind === 'garis') for (let i = 0; i < 8; i++) x.fillRect(i * 64, 0, 26, 512);
  else if (kind === 'titik') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.beginPath(); x.arc(i * 64 + (j % 2 ? 48 : 16), j * 64 + 32, 8, 0, 7); x.fill(); }
  else if (kind === 'ubin') { x.lineWidth = 5; for (let i = 0; i <= 8; i++) { x.strokeRect(i * 64, -5, 64, 522); x.strokeRect(-5, i * 64, 522, 64); } }
  K.grain(x, 512, 512, 4, 5000, 'rgba(60,40,20,.05)', 'rgba(255,255,255,.08)'); return cv;
}
function wrap(cv, rx, ry) { const t = tex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: .92 }); }
function planks(c, col) { const [cv, x] = K.canvas(512, 512, 1); for (let i = 0; i < 8; i++) { x.fillStyle = mix(col, i % 2 ? '#000000' : '#ffffff', .05 + .06 * hash(i * 3.1)); x.fillRect(i * 64, 0, 64, 512); x.fillStyle = 'rgba(40,20,10,.35)'; x.fillRect(i * 64, 0, 3, 512); x.fillRect(i * 64, hash(i * 7) * 512, 64, 3); } return cv; }
// the moon (or any cratered ball): unlit, so it reads at night
function moonBall(r, base = '#eef2ff', crater = 'rgba(140,152,190,.45)') {
  const [cv, x] = K.canvas(512, 256, 1); x.fillStyle = base; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 26; i++) { x.fillStyle = crater; x.beginPath(); x.ellipse(hash(i * 2.3) * 512, 30 + hash(i * 4.1) * 196, 8 + hash(i * 7.7) * 22, 6 + hash(i * 7.7) * 18, 0, 0, 7); x.fill(); }
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), new THREE.MeshBasicMaterial({ map: tex(cv), fog: false })); m.material.toneMapped = false; return m;
}
function skyWindow(c, w, h) {                     // a window pane painted with the hour outside
  const [cv, x] = K.canvas(256, 320, 1), s = c.T.sky, g = x.createLinearGradient(0, 0, 0, 320); g.addColorStop(0, s[0]); g.addColorStop(.7, s[1]); g.addColorStop(1, s[2]); x.fillStyle = g; x.fillRect(0, 0, 256, 320);
  if (c.T.stars > .5) { x.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) x.fillRect(hash(i * 3.3) * 256, hash(i * 1.9) * 200, 3, 3); x.fillStyle = '#f4f1dc'; x.beginPath(); x.arc(180, 80, 34, 0, 7); x.fill(); }
  else { x.fillStyle = 'rgba(255,255,255,.85)'; for (const [a, b, r] of [[70, 110, 26], [100, 100, 34], [134, 112, 24]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }
  x.fillStyle = mix(c.P.leaf2, s[1], .25); x.beginPath(); x.arc(60, 350, 110, 0, 7); x.fill(); x.beginPath(); x.arc(220, 360, 100, 0, 7); x.fill();
  const m = plane(w, h, new THREE.MeshBasicMaterial({ map: tex(cv), fog: false })); m.material.toneMapped = false; return m;
}
function window3(c, w = 1.1, h = 1.3) {
  const fr = mat(c.P.wood, .8), g = G(at(skyWindow(c, w, h), 0, 0, .01)); for (const s of [-1, 1]) g.add(at(box(.09, h + .18, .1, fr), s * w / 2, 0, .03), at(box(w + .18, .09, .1, fr), 0, s * h / 2, .03)); g.add(at(box(.05, h, .06, fr), 0, 0, .03), at(box(w, .05, .06, fr), 0, 0, .03), at(box(w + .34, .07, .2, fr), 0, -h / 2 - .07, .08));
  for (const s of [-1, 1]) { const k = sh(plane(.36, h + .3, new THREE.MeshStandardMaterial({ color: c.P.accent, roughness: .9, side: THREE.DoubleSide }))); k.geometry = new THREE.PlaneGeometry(.36, h + .3, 12, 1); const p = k.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 36) * .03); k.geometry.computeVertexNormals(); g.add(at(k, s * (w / 2 + .14), .02, .12)); }
  g.add(at(cyl(.025, .025, w + .8, fr, 10).rotateZ(Math.PI / 2), 0, h / 2 + .2, .14)); return g;
}
function pendant(c, x, y, z, r = .3) { const g = G(at(cyl(.01, .01, 1.6, mat('#3a3030', .8), 6), 0, .95, 0), at(sh(new THREE.Mesh(new THREE.ConeGeometry(r, r * .8, 28, 1, true), mat(c.P.accent, .7, { side: THREE.DoubleSide }))), 0, .1, 0), at(new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), lum('#ffe9b0', .6 + c.T.lamp)), 0, -.02, 0)); if (c.T.lamp) { const l = new THREE.PointLight('#ffcf8a', 9 * c.T.lamp, 8, 1.8); l.position.set(0, -.2, .1); g.add(l, at(glow('#ffcf8a', 1.8, .4 * c.T.lamp), 0, 0, .05)); } return at(g, x, y, z); }
// a room: floor, a papered back wall and two side walls (a cut-away box: open front and top)
function room(c, paper, floorCol, { w = 5, d = 5.2, h = 5.2, back = -2.6, dado = null, check = false } = {}) {
  const ink = mix(c.P.main, c.P.main2, .28), g = G(), wm = wrap(wallCanvas(c.P.main, paper, ink), w / 2, h / 2), sm = wrap(wallCanvas(mix(c.P.main, c.P.main2, .18), paper, mix(ink, c.P.main2, .2)), d / 2, h / 2);
  let fm; if (check) { const [cv, x] = K.canvas(256, 256, 1); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? mix(c.P.main, '#ffffff', .4) : floorCol; x.fillRect(i * 64, j * 64, 64, 64); } fm = wrap(cv, w / 2, d / 2); } else fm = wrap(planks(c, floorCol), w / 2.2, d / 2.2);
  const fl = plane(w, d + 3, fm); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(at(fl, 0, .004, back + (d + 3) / 2)); fl.rotation.x = -Math.PI / 2;
  const out = plane(60, 60, mat(mix(c.P.ground, '#000000', .25), 1)); out.rotation.x = -Math.PI / 2; out.position.y = -.02; g.add(out);
  const bw = plane(w, h, wm); bw.receiveShadow = true; g.add(at(bw, 0, h / 2, back)); bw.rotation.y = 0;
  for (const s of [-1, 1]) { const m = plane(d, h, sm); m.receiveShadow = true; g.add(at(m, s * w / 2, h / 2, back + d / 2, -s * Math.PI / 2)); g.add(at(box(.06, .16, d, mat(c.P.wood, .8)), s * (w / 2 - .03), .08, back + d / 2)); }
  g.add(at(box(w, .16, .06, mat(c.P.wood, .8)), 0, .08, back + .03)); if (dado) g.add(at(box(w, 1.0, .03, mat(dado, .85), .004), 0, .6, back + .02), at(box(w, .07, .07, mat(c.P.wood, .8)), 0, 1.12, back + .03));
  return g;
}
// a street house front: colour, rows of windows (lit after dark), a roof slab, sometimes an awning
function tower(c, w, h, d, col, seed) {
  const [cv, x] = K.canvas(256, 512, 1), [ev, y] = K.canvas(256, 512, 1), nx = Math.max(2, Math.round(w / .8)), ny = Math.max(2, Math.round(h / 1.05)); x.fillStyle = col; x.fillRect(0, 0, 256, 512); y.fillStyle = '#000'; y.fillRect(0, 0, 256, 512); K.grain(x, 256, 512, seed, 2500, 'rgba(0,0,0,.06)', 'rgba(255,255,255,.07)');
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const ww = 256 / nx, hh = 512 / ny, a = i * ww + ww * .22, b = j * hh + hh * .2, lit = c.T.lamp > .3 && hash(seed * 13 + i * 7 + j * 3.7) < .6; x.fillStyle = mix(col, '#ffffff', .5); x.fillRect(a - 4, b - 4, ww * .56 + 8, hh * .6 + 8); x.fillStyle = lit ? '#ffd98c' : c.T.lamp > .3 ? '#33406b' : '#a9d3e6'; x.fillRect(a, b, ww * .56, hh * .6); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(a, b, ww * .16, hh * .6); if (lit) { y.fillStyle = '#e0a84a'; y.fillRect(a, b, ww * .56, hh * .6); } }
  const face = new THREE.MeshStandardMaterial({ map: tex(cv), emissiveMap: tex(ev), emissive: '#ffffff', emissiveIntensity: .9 * c.T.lamp, roughness: .9 }), sideM = mat(mix(col, '#000000', .12), .9);
  const g = G(at(sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [face, face, sideM, sideM, face, sideM])), 0, h / 2, 0), at(box(w + .16, .16, d + .16, mat(mix(col, '#000000', .3), .9)), 0, h + .06, 0));
  if (seed % 3 === 0) g.add(at(cyl(.28, .28, .5, mat(c.P.stone, .8)), w * .2, h + .4, 0)); else if (seed % 3 === 1) g.add(at(box(.5, .4, .5, mat(c.P.stone, .9)), -w * .2, h + .3, 0)); return g;
}
function lampPost(c, h = 3) { const m = mat(mix(c.P.stone, '#000000', .5), .7), g = G(at(cyl(.045, .06, h, m, 10), 0, h / 2, 0), at(box(.5, .05, .05, m), .22, h, 0), at(new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), lum('#ffe3a0', .4 + c.T.lamp)), .44, h - .1, 0)); if (c.T.lamp) g.add(at(glow('#ffc978', 2, .75 * c.T.lamp), .44, h - .12, 0)); return g; }
function ringStripe(cols, n, w, h) { const [cv, x] = K.canvas(512, 64, 1); for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(i * 512 / n, 0, 512 / n + 1, 64); } return std(cv, { side: THREE.DoubleSide }); }

// ── the domains: d.ground(c) and d.pieces[id](c) → Object3D. c = { world, P (palette), T (time), time, A (anchors), tick [(t) => …] } ──
export const DOMAINS = {
  // the village (scenes.js), in any hour and palette tint; its sets are the film's to place, one per makeEnv
  desa: { time: 'siang', palette: 'desa', times: ['siang', 'pagi', 'senja', 'malam'], palettes: ['desa'], def: ['warung'], particles: {}, far: 12,
    ground: c => floorMesh(c, 'pasir'),
    pieces: { warung: () => at(makeWarung(), 0, 0, -3.4), sawah: () => at(makeSawah(), 0, 0, -3.4), rumah: () => at(makeRumah(), 0, 0, -1), jalan: () => makeJalan() } },

  // a hill under the night sky
  langit: { time: 'malam', palette: 'indigo', times: ['malam', 'senja'], palettes: ['indigo', 'lavender'], def: ['bukit', 'bulan', 'rasi', 'teropong', 'pinus', 'galaksi'], particles: { malam: ['bintang', 'kunang'], senja: ['bintang'] }, far: 10,
    ground: c => floorMesh(c, 'rumput'),
    pieces: {
      bukit: c => hills(c, [[-7, -17, 9, 3.4, mix(c.P.ground, c.T.haze, .25)], [7.5, -22, 12, 5.2, mix(c.P.ground, c.T.haze, .45)], [-2, -32, 18, 6.6, mix(c.P.ground2, c.T.haze, .65)], [-18, -30, 16, 9, mix(c.P.ground2, c.T.haze, .7)]]),
      bulan: c => { const m = moonBall(2.5, c.palette === 'lavender' ? '#ffeccd' : '#f1f4ff'); c.A.moon = V3(1.9, 9.4, -24); return at(G(m, at(glow('#cfdcff', 15, .5), 0, 0, -.5)), 1.9, 9.4, -24); },
      rasi: c => { const g = G(), pts = [[-3.6, 8.2], [-2.5, 9.5], [-1.2, 9.0], [-.4, 10.4], [-2.2, 11.4], [-3.4, 10.6]], lm = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .35, fog: false }); const st = pts.map(([x, y], i) => { const s = at(G(glow('#ffffff', 1.3, .95), new THREE.Mesh(new THREE.OctahedronGeometry(.13, 0), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false }))), x, y, -22); g.add(s); return s; }); g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([...pts, pts[0]].map(([x, y]) => V3(x, y, -22))), lm)); c.tick.push(t => st.forEach((s, i) => s.scale.setScalar(.85 + .3 * Math.sin(t * 2.3 + i * 1.9)))); return g; },
      teropong: c => { const m = mat(c.P.main, .5), k = mat(mix(c.P.wood, '#000000', .3), .7), g = G(); for (let i = 0; i < 3; i++) { const l = cyl(.018, .024, .95, k, 8), a = i * 2.09 + .5; l.position.set(Math.cos(a) * .16, .44, Math.sin(a) * .16); l.rotation.set(Math.sin(a) * .34, 0, -Math.cos(a) * .34, 'XYZ'); l.rotation.z = Math.cos(a) * .34; l.rotation.x = -Math.sin(a) * .34; g.add(l); } const tb = G(at(cyl(.1, .085, .8, m, 20), 0, .12, 0), at(cyl(.115, .115, .12, mat(c.P.accent, .5), 20), 0, .5, 0), at(cyl(.045, .045, .16, k, 12), 0, -.36, 0)); tb.position.y = .98; tb.rotation.set(-.7, 0, 0); g.add(tb, at(ball(.07, k), 0, .92, 0)); c.A.prop = V3(-1.15, 0, -.35); return at(g, -1.15, 0, -.35, -.35); },
      pinus: c => { const g = G(); for (const [x, z, h] of [[-2.7, -3.6, 4.2], [-3.4, -5.4, 5.4], [2.9, -4.2, 4.8], [3.9, -6.6, 5.6], [-4.8, -8, 6], [5.6, -10, 6.2]]) g.add(at(pine(c, h, mix(c.P.leaf2, c.T.haze, clamp(-z / 22))), x, 0, z)); return g; },
      galaksi: c => { const [cv, x] = K.canvas(512, 512, 1); x.translate(256, 256); x.rotate(-.95); for (let i = 0; i < 240; i++) { const a = (hash(i * 1.3) - .5) * 620, b = (hash(i * 2.9) + hash(i * 4.7) - 1) * 90, r = 14 + hash(i * 3.1) * 46, g2 = x.createRadialGradient(a, b, 0, a, b, r), f = Math.max(0, 1 - Math.abs(a) / 300); g2.addColorStop(0, `rgba(${hash(i) < .5 ? '190,205,255' : '245,200,255'},${.06 * f})`); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(a - r, b - r, r * 2, r * 2); } for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${.3 + .6 * hash(i * 9)})`; const a = (hash(i * 1.9) - .5) * 600, b = (hash(i * 3.9) + hash(i * 5.7) - 1) * 70; x.fillRect(a, b, 1.6, 1.6); } const m = plane(46, 46, new THREE.MeshBasicMaterial({ map: tex(cv), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.material.toneMapped = false; return at(m, -3, 17, -60); },
      tenda: c => { const s = new THREE.Shape(); s.moveTo(-.95, 0); s.lineTo(0, 1.35); s.lineTo(.95, 0); s.lineTo(-.95, 0); const geo = new THREE.ExtrudeGeometry(s, { depth: 1.5, bevelEnabled: false }), g = G(sh(new THREE.Mesh(geo, mat(c.P.accent2, .85)))); const d = new THREE.Shape(); d.moveTo(-.42, 0); d.lineTo(0, 1); d.lineTo(.42, 0); g.add(at(new THREE.Mesh(new THREE.ShapeGeometry(d), lum('#ffdf95', .5 + .6 * c.T.lamp)), 0, 0, 1.505)); if (c.T.lamp) g.add(at(glow('#ffc46b', 3, .5), 0, .5, 1.8)); return at(g, 2.1, 0, -4.4, -.45); },
    } },

  // the surface of a moon, the Earth overhead
  angkasa: { time: 'malam', palette: 'lavender', times: ['malam'], palettes: ['lavender', 'indigo', 'koral'], def: ['kawah', 'bumi', 'planet', 'roket', 'batu'], particles: { malam: ['bintang'] }, far: 10, sky: ['#04040f', '#0c0b26', '#2b2554'], haze: '#1b1740',
    ground: c => floorMesh(c, 'pasir'),
    pieces: {
      kawah: c => { const g = G(); for (const [x, z, r] of [[-2.3, -2.6, .9], [2.5, -3.8, 1.3], [-.4, -6.2, 1.7], [1.5, -1.5, .35], [-1.5, 1.2, .3], [-4.4, -8, 2.2]]) { const t = sh(new THREE.Mesh(new THREE.TorusGeometry(r, r * .16, 12, 40), mat(mix(c.P.ground, '#ffffff', .12), .98))); t.rotation.x = -Math.PI / 2; t.scale.z = .7; const d = new THREE.Mesh(new THREE.CircleGeometry(r * .95, 36), mat(mix(c.P.ground2, '#000000', .3), 1)); d.rotation.x = -Math.PI / 2; d.receiveShadow = true; g.add(at(t, x, 0, z), at(d, x, .02, z)); d.rotation.x = t.rotation.x = -Math.PI / 2; } return G(g, hills(c, [[-9, -20, 8, 4.2, mix(c.P.ground, '#000000', .25)], [9, -24, 10, 5.6, mix(c.P.ground, '#000000', .4)]])); },
      bumi: c => { const [cv, x] = K.canvas(512, 256, 1); x.fillStyle = '#2f86d8'; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 34; i++) { x.fillStyle = i % 3 ? '#58b368' : '#8fc063'; x.beginPath(); x.ellipse(hash(i * 2.1) * 512, 50 + hash(i * 3.7) * 156, 18 + hash(i * 5) * 42, 10 + hash(i * 6) * 26, hash(i) * 3, 0, 7); x.fill(); } x.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 22; i++) { x.beginPath(); x.ellipse(hash(i * 8.1) * 512, hash(i * 9.3) * 256, 30 + hash(i) * 34, 6, 0, 0, 7); x.fill(); } x.fillRect(0, 0, 512, 16); x.fillRect(0, 240, 512, 16); const m = new THREE.Mesh(new THREE.SphereGeometry(2.6, 48, 32), new THREE.MeshBasicMaterial({ map: tex(cv), fog: false })); m.material.toneMapped = false; m.rotation.z = .4; c.tick.push(t => { m.rotation.y = t * .06; }); c.A.moon = V3(-1.7, 9.2, -23); return at(G(m, at(glow('#7fc4ff', 12, .55), 0, 0, -1)), -1.7, 9.2, -23); },
      planet: c => { const b = ball(1.1, lum(c.P.accent2, .35)); b.castShadow = false; b.material = b.material.clone(); b.material.fog = false; const r = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.2, 56), new THREE.MeshBasicMaterial({ color: c.P.accent, side: THREE.DoubleSide, transparent: true, opacity: .85, fog: false })); r.rotation.set(1.25, .35, 0); return at(G(b, r), 3.9, 13.6, -32); },
      roket: c => { const g = G(), w = mat(c.P.main, .45), a = mat(c.P.accent2, .5), pr = [[0, 0], [.26, 0], [.36, .5], [.36, 1.1], [.24, 1.65], [0, 2.05]].map(([r, y]) => new THREE.Vector2(r, y)); g.add(at(sh(new THREE.Mesh(new THREE.LatheGeometry(pr, 32), w)), 0, .45, 0)); g.add(at(cone(.25, .48, a, 28), 0, 2.36, 0)); for (let k = 0; k < 3; k++) { const f = box(.06, .7, .42, a); const pv = G(at(f, 0, .5, .42)); pv.rotation.y = k * 2.09 + .5; g.add(pv); } g.add(at(cyl(.15, .15, .06, mat(c.P.accent, .4), 24).rotateX(Math.PI / 2), 0, 1.5, .33), at(cyl(.11, .11, .08, lum('#9fe0ff', .5), 24).rotateX(Math.PI / 2), 0, 1.5, .335)); return at(g, 2.2, 0, -3.0, -.3); },
      batu: c => { const g = G(); for (const [x, z, s] of [[-1.9, -.9, .5], [-2.6, .3, .75], [1.9, .5, .4], [3, -2, .8], [-3.4, -4, 1.2]]) g.add(at(rock(c, s, x * 7), x, .12 * s, z)); return g; },
    } },

  // a beach
  pantai: { time: 'siang', palette: 'laut', times: ['siang', 'senja', 'pagi', 'malam'], palettes: ['laut', 'koral', 'mint'], def: ['laut', 'palem', 'payung', 'perahu', 'karang', 'surya'], particles: { malam: ['bintang'], pagi: ['kabut'] }, far: 12,
    ground: c => floorMesh(c, 'pasir'),
    pieces: {
      laut: c => { const g = G(), m = plane(160, 90, new THREE.MeshStandardMaterial({ color: c.P.water, roughness: .25, metalness: .05 })); m.rotation.x = -Math.PI / 2; m.position.set(0, .03, -48.2); m.receiveShadow = true; g.add(m); const deep = plane(160, 60, mat(c.P.deep, .35)); deep.rotation.x = -Math.PI / 2; deep.position.set(0, .04, -46); g.add(deep); const fm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .8, transparent: true, opacity: .92 }); const fo = [0, 1, 2, 3].map(i => { const gg = new THREE.PlaneGeometry(60, .34 - i * .04, 90, 1), p = gg.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k); p.setY(k, p.getY(k) * (.65 + .5 * Math.sin(x * 1.1 + i * 2)) + Math.sin(x * .75 + i * 1.7) * .22 + Math.sin(x * 2.1 + i) * .06); } const f = new THREE.Mesh(gg, fm); f.rotation.x = -Math.PI / 2; g.add(f); return f; }); c.tick.push(t => fo.forEach((f, i) => f.position.set(0, .05 + i * .002, -3.3 - i * 2.3 + .34 * Math.sin(t * .9 + i * 1.4)))); return g; },
      palem: c => G(at(makePalm(5.4, .34, 3), -2.6, 0, -1.9), at(makePalm(6.4, -.22, 5), 3.3, 0, -3.0)),
      payung: c => { const g = G(at(cyl(.03, .03, 2.1, mat(c.P.main, .6), 10), 0, 1.05, 0)), m = ringStripe([c.P.accent, c.P.main], 12); const d = sh(new THREE.Mesh(new THREE.ConeGeometry(1.15, .5, 36, 1, true), m)); g.add(at(d, 0, 2.15, 0)); g.rotation.z = .14; const tw = box(.8, .03, 1.5, mat(c.P.accent2, .9)); return G(at(g, 1.75, 0, -1.2), at(tw, 1.85, .03, -.5, .2)); },
      perahu: c => { const hull = sh(new THREE.Mesh(new THREE.SphereGeometry(1.3, 28, 12, 0, 6.29, Math.PI / 2, Math.PI / 2), mat(c.P.accent, .7))); hull.scale.set(1, .42, .34); const sail = new THREE.Shape(); sail.moveTo(0, 0); sail.lineTo(0, 2.5); sail.lineTo(1.25, .25); sail.lineTo(0, 0); const g = G(at(hull, 0, .45, 0), at(cyl(.04, .05, 3, mat(c.P.wood, .8), 8), 0, 1.9, 0), at(sh(new THREE.Mesh(new THREE.ShapeGeometry(sail), mat(c.P.main, .9, { side: THREE.DoubleSide }))), .06, .7, 0)); c.tick.push(t => { g.rotation.z = .05 * Math.sin(t * 1.1); g.position.y = .06 * Math.sin(t * 1.4); }); return at(g, -2.6, 0, -13, .25); },
      karang: c => { const g = G(); for (const [x, z, s] of [[-3.1, -3.4, 1.3], [-3.9, -4.3, 1.9], [3.8, -9, 2.2], [2.9, -8.4, 1.3]]) g.add(at(rock(c, s, x), x, .2 * s, z)); const tw = G(at(cyl(.42, .62, 3.4, ringStripe([c.P.main, c.P.accent], 1), 24), 0, 1.7, 0)); const [cv, x] = K.canvas(64, 256, 1); for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? c.P.accent : c.P.main; x.fillRect(0, i * 52, 64, 52); } tw.children[0].material = std(cv); tw.add(at(cyl(.5, .5, .1, mat(c.P.stone, .8), 24), 0, 3.45, 0), at(cyl(.3, .3, .5, lum('#fff1b8', .5 + c.T.lamp), 20), 0, 3.75, 0), at(cone(.44, .5, mat(c.P.accent, .7), 24), 0, 4.25, 0)); if (c.T.lamp) tw.add(at(glow('#fff0b0', 5, .7), 0, 3.75, .4)); g.add(at(tw, 4.0, .6, -14)); return g; },
      surya: c => { if (c.time === 'malam') { c.A.moon = V3(1.4, 8, -60); return at(G(moonBall(4.2), glow('#cfe0ff', 24, .5)), 2.6, 17, -62); } const s = new THREE.Mesh(new THREE.CircleGeometry(c.time === 'senja' ? 5 : 3, 48), new THREE.MeshBasicMaterial({ color: c.time === 'senja' ? '#ffdf8f' : '#fff6cf', fog: false })); s.material.toneMapped = false; c.A.moon = V3(1.6, 9, -62); return at(G(s, at(glow('#ffd890', c.time === 'senja' ? 30 : 18, .6), 0, 0, -.5)), c.time === 'senja' ? 1.8 : 4.6, c.time === 'senja' ? 7 : 22, -62); },
      pasirist: c => { const g = G(), m = mat(mix(c.P.ground, '#8a5a2a', .12), .98); g.add(at(cyl(.42, .5, .4, m, 20), 0, .2, 0), at(cyl(.28, .34, .34, m, 20), 0, .55, 0)); for (let k = 0; k < 4; k++) g.add(at(cyl(.1, .13, .6, m, 12), Math.cos(k * 1.57 + .78) * .5, .3, Math.sin(k * 1.57 + .78) * .5), at(cone(.13, .2, m, 12), Math.cos(k * 1.57 + .78) * .5, .7, Math.sin(k * 1.57 + .78) * .5)); g.add(at(cyl(.008, .008, .4, mat(c.P.wood, .8), 6), 0, .9, 0), at(box(.2, .12, .01, mat(c.P.accent, .8), .003), .1, 1.03, 0)); return at(g, -1.3, 0, -.5); },
    } },

  // a forest clearing, or a kitchen garden (pieces bedeng, pagar)
  hutan: { time: 'pagi', palette: 'kebun', times: ['pagi', 'siang', 'malam', 'senja'], palettes: ['kebun', 'mint', 'lavender'], def: ['pohon', 'semak', 'jamur', 'sungai', 'cahaya'], particles: { pagi: ['kabut', 'debu'], siang: ['debu'], malam: ['kunang', 'bintang', 'kabut'], senja: ['kunang'] }, far: 9,
    ground: c => floorMesh(c, 'rumput'),
    pieces: {
      pohon: c => { const g = G(); const big = (x, z, s) => { const t = G(), bark = mat(c.P.wood, .95); t.add(at(cyl(.3 * s, .46 * s, 6.5 * s, bark, 14), 0, 3.2 * s, 0)); for (let k = 0; k < 5; k++) { const r = cone(.2 * s, .9 * s, bark, 8); r.position.set(Math.cos(k * 1.26) * .42 * s, .14 * s, Math.sin(k * 1.26) * .42 * s); r.rotation.set(Math.sin(k * 1.26) * 1.0, 0, -Math.cos(k * 1.26) * 1.0); t.add(r); } for (let k = 0; k < 9; k++) t.add(at(ball((1.1 + .4 * hash(k + x)) * s, mat(mix(k % 3 ? c.P.leaf : c.P.leaf2, c.T.haze, clamp(-z / 34)), .95)), Math.cos(k * .7) * 1.25 * s, (5.4 + (k % 4) * .55) * s, Math.sin(k * .7) * 1.0 * s)); return at(t, x, 0, z, x); }; g.add(big(-2.7, -2.4, .95), big(2.9, -3.4, 1.05), big(-1.5, -7.5, 1.1), big(4.2, -8, 1.2), big(1.4, -11, 1.2), big(-5, -10, 1.3)); g.add(hills(c, [[-8, -26, 12, 6, mix(c.P.leaf, c.T.haze, .55)], [10, -30, 14, 8, mix(c.P.leaf2, c.T.haze, .6)]])); return g; },
      semak: c => { const g = G(); [[-1.9, -1.4, 1.2], [2.0, -1.7, 1.3], [-3, -.2, 1], [2.9, .1, 1], [.9, -4.6, 1.6], [-.9, -5.2, 1.4]].forEach(([x, z, s], i) => g.add(at(bush(c, s, i + 2), x, 0, z))); for (let i = 0; i < 14; i++) { const a = hash(i * 3.7) * 6 - 3, z = -1.2 - hash(i * 5.3) * 4; g.add(at(flower([c.P.accent, c.P.accent2, '#ffffff', c.P.main2][i % 4], .28 + .2 * hash(i)), a, 0, z)); } return g; },
      jamur: c => { const g = G(); for (const [x, z, s] of [[-1.55, -.7, 1], [-1.8, -.45, .65], [1.6, -.8, .8]]) g.add(at(G(at(cyl(.05 * s, .07 * s, .22 * s, mat('#f7eedb', .8), 12), 0, .11 * s, 0), at(ball(.18 * s, mat(c.P.accent, .6), 1, .6, 1), 0, .24 * s, 0), ...[0, 1, 2, 3].map(k => at(ball(.028 * s, mat('#fff7e8', .7)), Math.cos(k * 1.6) * .11 * s, .31 * s, Math.sin(k * 1.6) * .11 * s))), x, 0, z)); return g; },
      sungai: c => { const s = new THREE.Shape(), L = [], R = []; for (let i = 0; i <= 24; i++) { const z = -i * .9, x = 1.0 + Math.sin(i * .4) * .9 - i * .06; L.push([x - .5, z]); R.push([x + .5, z]); } s.moveTo(L[0][0], L[0][1]); L.forEach(([x, z]) => s.lineTo(x, z)); R.reverse().forEach(([x, z]) => s.lineTo(x, z)); const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshStandardMaterial({ color: c.P.water, roughness: .15 })); m.rotation.x = -Math.PI / 2; m.scale.y = -1; m.material.side = THREE.DoubleSide; m.scale.y = 1; const g = G(at(m, .4, .02, -2.4)); m.rotation.x = -Math.PI / 2; for (let i = 0; i < 9; i++) g.add(at(rock(c, .35 + .3 * hash(i), i), 1.2 + Math.sin(i * .9) * 1.2 + (i % 2 ? .7 : -.7), .06, -2.8 - i * .9)); return g; },
      cahaya: c => { const g = G(); if (c.time === 'malam') return g; const [cv, x] = K.canvas(64, 256, 1), gr = x.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(255,244,200,.55)'); gr.addColorStop(1, 'rgba(255,244,200,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 256); const s = x.createLinearGradient(0, 0, 64, 0); s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(.5, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = s; x.fillRect(0, 0, 64, 256); for (const [px, pz, w, r] of [[-1.5, -3, 1.4, .35], [.2, -5, 1.8, .4], [1.7, -4, 1.1, .3]]) { const m = plane(w, 8, new THREE.MeshBasicMaterial({ map: tex(cv), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, opacity: .5 })); m.rotation.z = r; g.add(at(m, px, 3.4, pz)); m.rotation.y = 0; } return g; },
      bedeng: c => { const g = G(), soil = mat('#6d4a30', .98); for (let r = 0; r < 4; r++) { g.add(at(box(4.6, .18, .6, soil, .05), 0, .07, -1.9 - r * 1.15)); for (let k = 0; k < 7; k++) g.add(at(r % 2 ? pot(c, .6, '#6d4a30') : ball(.17, mat(k % 2 ? c.P.leaf : c.P.leaf2, .9), 1.15, .8, 1.15), -1.9 + k * .63, r % 2 ? .06 : .24, -1.9 - r * 1.15)); } return g; },
      pagar: c => { const g = G(), m = mat(c.P.main, .8); for (let i = 0; i < 15; i++) g.add(at(box(.16, .95, .05, m, .02), -3.2 + i * .46, .48, -6.8)); g.add(at(box(6.8, .09, .04, m), 0, .3, -6.83), at(box(6.8, .09, .04, m), 0, .72, -6.83)); return g; },
    } },

  // a city street running away from the camera
  kota: { time: 'senja', palette: 'bata', times: ['senja', 'malam', 'siang', 'pagi'], palettes: ['bata', 'koral', 'indigo'], def: ['jalan', 'gedung', 'lampu', 'kabel', 'mobil', 'kaki'], particles: { malam: ['hujan'] }, far: 10,
    ground: c => floorMesh(c, 'polos', { base: mix(c.P.ground, '#000000', .12), alt: c.P.ground2 }),
    pieces: {
      jalan: c => { const g = G(), as = plane(3.4, 70, mat(mix(c.P.ground, '#1d2233', .62), .95)); as.rotation.x = -Math.PI / 2; as.receiveShadow = true; g.add(at(as, 0, .01, -22)); as.rotation.x = -Math.PI / 2; for (let k = 0; k < 14; k++) { const d = plane(.14, 1.2, mat('#f6efdc', .9)); d.rotation.x = -Math.PI / 2; d.position.set(0, .016, -4.4 - k * 2.4); g.add(d); } for (let k = -3; k <= 3; k++) { const z = plane(.28, 1.5, mat('#f6efdc', .9)); z.rotation.x = -Math.PI / 2; z.position.set(k * .48, .016, -2.4); g.add(z); } for (const s of [-1, 1]) g.add(at(box(1.5, .14, 70, mat(mix(c.P.stone, '#ffffff', .15), .95), .03), s * 2.45, .07, -22)); return g; },
      gedung: c => { const g = G(), cols = [c.P.main, c.P.main2, c.P.accent, mix(c.P.main, '#ffffff', .45), mix(c.P.accent, '#ffffff', .4), c.P.stone, mix(c.P.main2, c.P.main, .5)]; let n = 0; for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const h = 4.2 + hash(n * 3.3 + 1) * 4.6, b = tower(c, 2.5, h, 2.7, mix(cols[n % cols.length], c.T.haze, k * .09), n); g.add(at(b, s * (4.45 + .2 * hash(n)), 0, -2.6 - k * 2.9, s > 0 ? -Math.PI / 2 : Math.PI / 2)); n++; if (k < 3) { const aw = sh(new THREE.Mesh(new THREE.BoxGeometry(.9, .06, 1.7), ringStripe([k % 2 ? c.P.accent : c.P.main2, '#fff7e6'], 10))); aw.rotation.z = -s * -.28; g.add(at(aw, s * 2.95, 2.0, -2.6 - k * 2.9)); aw.rotation.y = 0; } } for (let k = 0; k < 7; k++) g.add(at(tower(c, 2.6, 6 + hash(k * 7.7) * 8, 2, mix(cols[k % cols.length], c.T.haze, .55), k + 20), -8 + k * 2.7, 0, -30)); return g; },
      lampu: c => { const g = G(); for (let k = 0; k < 4; k++) g.add(at(lampPost(c, 3.2), -1.95, .1, -1.6 - k * 5), at(lampPost(c, 3.2), 1.95, .1, -4 - k * 5, Math.PI)); return g; },
      kabel: c => { const g = G(), lm = new THREE.LineBasicMaterial({ color: '#2a2530' }); for (const [y, x] of [[5.0, -1.5], [5.4, -1.1], [4.7, 1.4]]) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([...Array(21).keys()].map(i => V3(-3.2 + i * .32, y - Math.sin(i / 20 * Math.PI) * .5, -4 + x))), lm)); return g; },
      mobil: c => { const car = (col) => { const b = mat(col, .45), g = G(at(box(.95, .42, 1.9, b, .14), 0, .42, 0), at(box(.82, .4, 1.05, mat('#bfe3ee', .25), .12), 0, .78, -.05), at(box(.86, .1, 1.0, b, .05), 0, .98, -.05)); for (const [x, z] of [[-.42, .6], [.42, .6], [-.42, -.6], [.42, -.6]]) { const w = cyl(.2, .2, .16, mat('#231f22', .8), 18); w.rotation.z = Math.PI / 2; g.add(at(w, x, .2, z)); w.rotation.y = 0; } for (const s of [-1, 1]) { g.add(at(box(.2, .12, .04, lum('#fff0b8', .4 + c.T.lamp), .02), s * .3, .46, .95)); } return g; }; const a = car(c.P.accent2), b = car(c.P.main); c.tick.push(t => { a.position.set(-.85, 0, -24 + ((t * 2.2) % 14)); }); return G(a, at(b, .85, 0, -9, Math.PI)); },
      kaki: c => { const g = G(); g.add(at(tree(c, 2.6, .8, 4), -2.55, .1, -3.8), at(tree(c, 2.9, .85, 9), 2.6, .1, -6.6), at(pot(c, 1.3, c.P.accent), 2.0, .14, -1.1), at(pot(c, 1.1, c.P.main2), -2.05, .14, -.5)); const tl = G(at(cyl(.05, .05, 2.5, mat('#3b3a40', .7), 10), 0, 1.25, 0), at(box(.3, .78, .22, mat('#2c2b31', .7), .06), 0, 2.6, 0)); [['#ff5a4a', .25, 1], ['#ffd24a', 0, .15], ['#58d46e', -.25, .15]].forEach(([col, y, i]) => tl.add(at(new THREE.Mesh(new THREE.SphereGeometry(.085, 16, 12), lum(col, i)), 0, 2.6 + y, .1))); g.add(at(tl, 1.78, .1, -2.9)); return g; },
    } },

  // a bedroom
  kamar: { time: 'malam', palette: 'koral', times: ['malam', 'pagi', 'siang', 'senja'], palettes: ['koral', 'lavender', 'mint', 'indigo'], def: ['jendela', 'ranjang', 'meja', 'rak', 'karpet', 'lampu', 'poster'], particles: { malam: ['debu'], pagi: ['debu'], siang: ['debu'], senja: ['debu'] }, far: 6.5,
    ground: c => room(c, 'garis', c.P.wood),
    pieces: {
      jendela: c => at(window3(c, 1.15, 1.35), -.55, 2.35, -2.58),
      ranjang: c => { const w = mat(c.P.wood, .8), g = G(at(box(1.5, .3, 2.1, w, .05), 0, .22, 0), at(box(1.6, 1.0, .12, w, .06), 0, .55, -1.02), at(box(1.42, .22, 1.95, mat('#fbf4ea', .9), .08), 0, .45, .02), at(box(1.48, .16, 1.3, mat(c.P.accent, .9), .07), 0, .55, .36), at(box(1.48, .17, .28, mat(c.P.accent2, .9), .07), 0, .57, -.24), at(box(.95, .18, .42, mat('#ffffff', .9), .08), 0, .64, -.72)); return at(g, -1.55, 0, -1.5); },
      meja: c => { const w = mat(mix(c.P.wood, '#ffffff', .18), .75), g = G(at(box(1.35, .07, .66, w, .02), 0, .76, 0)); for (const [x, z] of [[-.6, -.26], [.6, -.26], [-.6, .26], [.6, .26]]) g.add(at(cyl(.03, .025, .74, w, 8), x, .37, z)); const sc = G(at(box(.56, .03, .38, mat('#cfd4dc', .5), .012), 0, .81, .06)), lid = G(at(box(.56, .37, .02, mat('#cfd4dc', .5), .012), 0, .185, 0), at(plane(.51, .32, lum('#8fd0ff', .75)), 0, .187, .012)); lid.position.set(0, .825, -.12); lid.rotation.x = -.22; sc.add(lid); g.add(sc, at(glow('#8fd0ff', 1.1, .3), 0, 1.02, .1), at(cyl(.05, .04, .11, mat(c.P.accent, .6), 14), .5, .85, .1)); c.A.prop = V3(1.35, .8, -1.95); c.A.screen = lid; return at(g, 1.45, 0, -2.1); },
      rak: c => { const w = mat(c.P.wood, .8), g = G(); for (const y of [0, .62]) { g.add(at(box(1.25, .05, .28, w, .01), 0, y, 0)); for (let i = 0; i < 7; i++) { const h = .24 + .14 * hash(i + y * 9); g.add(at(box(.07 + .04 * hash(i * 3), h, .2, mat([c.P.accent, c.P.main2, c.P.accent2, c.P.leaf, '#f5ecd8'][(i + (y ? 2 : 0)) % 5], .85), .008), -.48 + i * .115, y + .025 + h / 2, 0)); } } g.add(at(pot(c, .55, c.P.accent), .46, .65, 0), at(ball(.1, mat(c.P.accent2, .6)), .46, .13, 0)); return at(g, 1.45, 2.1, -2.44); },
      karpet: c => { const g = G(); [[1.15, c.P.main2], [.9, c.P.accent2], [.6, c.P.main]].forEach(([r, col], i) => { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 48), mat(col, .98)); d.rotation.x = -Math.PI / 2; d.receiveShadow = true; d.position.set(.1, .012 + i * .004, .35); g.add(d); }); return g; },
      lampu: c => pendant(c, .55, 3.55, -.9, .34),
      poster: c => { const [cv, x] = K.canvas(200, 260, 1); x.fillStyle = c.P.accent2; x.fillRect(0, 0, 200, 260); x.fillStyle = c.P.accent; x.beginPath(); x.arc(100, 110, 58, 0, 7); x.fill(); x.fillStyle = c.P.main; x.beginPath(); x.moveTo(0, 260); x.lineTo(70, 150); x.lineTo(120, 210); x.lineTo(160, 170); x.lineTo(200, 260); x.fill(); const p = plane(.62, .8, std(cv)); p.rotation.z = .04; return at(p, -2.0, 2.5, -2.57); },
    } },

  // a kitchen
  dapur: { time: 'pagi', palette: 'mint', times: ['pagi', 'siang', 'malam', 'senja'], palettes: ['mint', 'koral', 'laut'], def: ['jendela', 'konter', 'kompor', 'kulkas', 'rak', 'lampu', 'meja'], particles: { pagi: ['debu'] }, far: 6.5,
    ground: c => room(c, 'ubin', c.P.main2, { check: true }),
    pieces: {
      jendela: c => at(window3(c, 1.2, 1.0), -.75, 2.1, -2.58),
      konter: c => { const b = mat(c.P.main2, .75), t = mat(mix(c.P.wood, '#ffffff', .3), .6), g = G(at(box(3.2, .86, .62, b, .02), 0, .43, 0), at(box(3.26, .07, .68, t, .02), 0, .9, 0)); for (let i = 0; i < 4; i++) g.add(at(box(.7, .64, .03, mat(mix(c.P.main2, '#ffffff', .22), .7), .02), -1.2 + i * .8, .42, .32), at(ball(.03, mat(c.P.accent2, .4)), -.95 + i * .8, .5, .35)); g.add(at(box(.7, .04, .42, mat('#9aa6ad', .35), .015), -.6, .935, 0)); const f = mat('#c5ced3', .25); g.add(at(cyl(.025, .03, .3, f, 10), -.6, 1.08, -.2), at(cyl(.02, .02, .22, f, 10).rotateX(Math.PI / 2), -.6, 1.22, -.1)); g.add(at(pot(c, .7, c.P.accent), .1, .93, -.1), at(cyl(.07, .06, .16, mat(c.P.accent2, .5), 16), .4, 1.01, .05)); c.A.prop = V3(-.1, .94, -2.1); return at(g, -.7, 0, -2.25); },
      kompor: c => { const g = G(at(box(.8, .9, .62, mat('#f2efe8', .5), .03), 0, .45, 0), at(box(.78, .04, .58, mat('#3a3a40', .5), .01), 0, .92, 0), at(box(.56, .4, .03, mat('#4a4f58', .3), .02), 0, .42, .32)); for (const s of [-.2, 0, .2]) g.add(at(ball(.03, mat(c.P.accent, .5)), s, .78, .33)); g.add(at(cyl(.2, .17, .2, mat(c.P.accent, .45), 24), .05, 1.04, 0), at(cyl(.21, .21, .03, mat(mix(c.P.accent, '#ffffff', .2), .45), 24), .05, 1.15, 0), at(ball(.03, mat('#333', .5)), .05, 1.19, 0)); const st = [0, 1, 2].map(i => glow('#ffffff', .4, .25, false)); c.tick.push(t => st.forEach((s, i) => { const u = (t * .35 + i / 3) % 1; s.position.set(.05 + Math.sin(t + i * 2) * .05, 1.2 + u * .8, 0); s.scale.setScalar(.2 + u * .5); s.material.opacity = .35 * Math.sin(u * Math.PI); })); g.add(...st); return at(g, 1.3, 0, -2.25); },
      kulkas: c => { const b = mat(c.P.accent, .5), g = G(at(box(.8, 1.9, .7, b, .08), 0, .97, 0), at(box(.76, .02, .02, mat(mix(c.P.accent, '#000000', .35), .6), .004), 0, 1.32, .355), at(box(.04, .34, .05, mat('#e8e8ea', .3), .015), -.3, 1.56, .38), at(box(.04, .5, .05, mat('#e8e8ea', .3), .015), -.3, .9, .38)); g.add(at(box(.14, .16, .01, mat('#fff6c8', .8), .003), .1, 1.6, .36), at(ball(.03, mat(c.P.accent2, .5)), .1, 1.7, .37)); return at(g, 2.05, 0, -2.0); },
      rak: c => { const w = mat(c.P.wood, .8), g = G(at(box(1.5, .05, .28, w, .01), 0, 0, 0)); for (let i = 0; i < 5; i++) g.add(at(G(at(cyl(.095, .095, .22, mat([c.P.accent2, c.P.main2, '#f4e6cc', c.P.leaf, c.P.accent][i], .5), 18), 0, .12, 0), at(cyl(.1, .1, .05, mat(c.P.wood, .7), 18), 0, .25, 0)), -.56 + i * .28, .02, 0)); return at(g, 1.0, 2.3, -2.44); },
      lampu: c => pendant(c, .45, 3.4, -.9, .36),
      meja: c => { const w = mat(mix(c.P.wood, '#ffffff', .15), .7); c.A.table = V3(1.25, .8, .1); return at(G(at(cyl(.52, .52, .06, w, 36), 0, .76, 0), at(cyl(.06, .08, .74, w, 14), 0, .38, 0), at(cyl(.3, .34, .05, w, 24), 0, .03, 0)), 1.25, 0, .1); },
    } },

  // the yard in front of a house
  halaman: { time: 'senja', palette: 'kebun', times: ['senja', 'pagi', 'siang', 'malam'], palettes: ['kebun', 'koral', 'mint'], def: ['rumah', 'jemuran', 'pagar', 'pohon', 'tanaman', 'setapak', 'gentong'], particles: { senja: ['kunang'], malam: ['kunang', 'bintang'], pagi: ['debu'] }, far: 10,
    ground: c => floorMesh(c, 'rumput'),
    pieces: {
      rumah: c => { const wl = wrap(wallCanvas(c.P.main, 'polos', c.P.main), 3, 1.4), g = G(at(sh(new THREE.Mesh(new THREE.BoxGeometry(6.4, 3, 2.4), wl)), 0, 1.5, 0), at(box(6.5, .5, .06, mat(c.P.main2, .9)), 0, .25, 1.22)); const [cv, x] = K.canvas(256, 256, 1); x.fillStyle = c.P.accent; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) { x.fillStyle = (r + k) % 2 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.1)'; x.beginPath(); x.arc(k * 44 + (r % 2) * 22, r * 44, 24, 0, Math.PI); x.fill(); } const rf = wrap(cv, 4, 1.6); for (const s of [1, -1]) { const p = sh(new THREE.Mesh(new THREE.BoxGeometry(7.2, .12, 2.5), rf)); p.rotation.x = s * .62; g.add(at(p, 0, 3.62, s * .9)); p.rotation.y = 0; } const gb = new THREE.Shape(); gb.moveTo(-1.2, 0); gb.lineTo(1.2, 0); gb.lineTo(0, 1.3); g.add(at(box(1.0, 2.0, .1, mat(c.P.wood, .8), .03), -.9, 1.0, 1.23), at(ball(.04, mat(c.P.accent2, .4)), -.55, 1.0, 1.31), at(box(1.4, .14, .7, mat(c.P.stone, .95), .03), -.9, .07, 1.6)); for (const px of [1.35]) { g.add(at(box(1.35, 1.15, .08, mat(c.P.wood, .8), .02), px, 1.65, 1.22), at(box(1.15, .95, .06, c.T.lamp > .3 ? lum('#ffd68a', .9) : mat('#a8d6e6', .3), .01), px, 1.65, 1.25), at(box(.05, .95, .08, mat(c.P.wood, .8), .01), px, 1.65, 1.27)); for (const s of [-1, 1]) g.add(at(box(.36, 1.1, .05, mat(c.P.main2, .8), .02), px + s * .82, 1.65, 1.25)); } if (c.T.lamp) g.add(at(glow('#ffc46b', 3, .5 * c.T.lamp), 1.35, 1.65, 1.6), at(new THREE.Mesh(new THREE.SphereGeometry(.09, 14, 10), lum('#ffe2a0', 1)), -.15, 2.15, 1.4), at(glow('#ffc46b', 1.8, .6 * c.T.lamp), -.15, 2.15, 1.5)); return at(g, .2, 0, -5.4); },
      jemuran: c => { const g = G(), w = mat(c.P.wood, .85); for (const s of [-1, 1]) g.add(at(cyl(.04, .05, 2.1, w, 8), s * 1.35, 1.05, 0)); g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([...Array(13).keys()].map(i => V3(-1.35 + i * .225, 2.05 - Math.sin(i / 12 * Math.PI) * .1, 0))), new THREE.LineBasicMaterial({ color: '#f4efe2' }))); [[c.P.accent, -.85, .5, .62], ['#fff8ea', -.18, .62, .78], [c.P.main2, .5, .42, .55], [c.P.accent2, .98, .34, .46]].forEach(([col, x, ww, hh], i) => { const m = sh(new THREE.Mesh(new THREE.PlaneGeometry(ww, hh, 6, 6), mat(col, .95, { side: THREE.DoubleSide }))); m.geometry.translate(0, -hh / 2, 0); g.add(at(m, x, 1.97, 0)); c.tick.push(t => { m.rotation.x = .16 * Math.sin(t * 1.7 + i); }); }); return at(g, 1.95, 0, -2.6, -.35); },
      pagar: c => { const g = G(), m = mat(mix(c.P.main, '#ffffff', .3), .8); for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) g.add(at(box(.05, .85, .15, m, .02), s * 3.0, .43, -3.6 + i * .44)); g.add(at(box(.04, .08, 4.8, m), s * 3.03, .3, -1.4), at(box(.04, .08, 4.8, m), s * 3.03, .66, -1.4)); } return g; },
      pohon: c => { const t = tree(c, 5.2, 1.7, 3); const g = G(at(t, -2.9, 0, -3.4)); for (let i = 0; i < 6; i++) g.add(at(ball(.09, mat(c.P.accent, .6)), -2.9 + Math.cos(i) * .9, 3.3 + .3 * Math.sin(i * 2), -3.4 + .9 + Math.sin(i) * .3)); g.add(hills(c, [[-10, -24, 10, 6, mix(c.P.leaf, c.T.haze, .55)], [9, -26, 12, 7.5, mix(c.P.leaf2, c.T.haze, .6)]]), at(tree(c, 4.2, 1.3, 7), 4.2, 0, -5.2)); return g; },
      tanaman: c => { const g = G(); [[-1.55, -2.6, 1.3, c.P.accent], [-2.1, -1.4, 1.0, c.P.main2], [1.15, -3.3, 1.2, c.P.accent2]].forEach(([x, z, s, col]) => g.add(at(pot(c, s, col), x, 0, z))); for (let i = 0; i < 16; i++) g.add(at(flower([c.P.accent, c.P.accent2, '#ffffff'][i % 3], .26 + .2 * hash(i)), (i % 2 ? 1 : -1) * (1.7 + hash(i * 3.3) * 1.1), 0, -2.6 + hash(i * 5.1) * 3)); g.add(at(bush(c, 1.2, 3), 2.5, 0, -1.2), at(bush(c, 1.0, 8), -2.5, 0, -.3)); return g; },
      setapak: c => { const g = G(); for (let i = 0; i < 7; i++) { const s = cyl(.34, .36, .05, mat(mix(c.P.stone, '#ffffff', .2 * hash(i)), .95), 9); s.scale.set(1.15, 1, .85); g.add(at(s, -.55 + Math.sin(i * .8) * .22, .02, 1.4 - i * .78, i)); } return g; },
      gentong: c => { const pr = [[0, 0], [.22, 0], [.36, .3], [.36, .52], [.26, .72], [.29, .78]].map(([r, y]) => new THREE.Vector2(r, y)); const wt = new THREE.Mesh(new THREE.CircleGeometry(.26, 28), mat(c.P.water, .15)); wt.rotation.x = -Math.PI / 2; const g = G(sh(new THREE.Mesh(new THREE.LatheGeometry(pr, 30), mat(mix(c.P.wood, c.P.accent, .4), .85, { side: THREE.DoubleSide }))), at(wt, 0, .7, 0)); wt.rotation.x = -Math.PI / 2; c.A.prop = V3(-1.25, .72, -.55); return at(g, -1.25, 0, -.75); },
    } },
};
export const DOMAIN_IDS = Object.keys(DOMAINS);
export const PARTICLE_IDS = ['bintang', 'hujan', 'debu', 'kabut', 'kunang'];

// ── particles (deterministic in t): each → { o, sky?: follows the camera with the sky dome, tick(t) } ──
const PART = {
  bintang: c => {
    const g = G(), mk = (n, size, k) => { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = hash(i * 1.7 + k) * 6.283, e = .04 + hash(i * 3.3 + k) * 1.35; p.set([Math.cos(a) * Math.cos(e) * 270, Math.sin(e) * 270, Math.sin(a) * Math.cos(e) * 270], i * 3); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); const m = new THREE.PointsMaterial({ color: '#ffffff', size, sizeAttenuation: false, fog: false, transparent: true, opacity: .9 * Math.max(.3, c.T.stars), depthWrite: false }); m.toneMapped = false; return new THREE.Points(geo, m); };
    const a = mk(700, 2.2, 1), b = mk(160, 4.2, 5); g.add(a, b); return { o: g, sky: true, tick: t => { b.material.opacity = (.65 + .3 * Math.sin(t * 1.9)) * Math.max(.3, c.T.stars); } };
  },
  hujan: c => {
    const N = 900, H = 9, im = new THREE.InstancedMesh(new THREE.BoxGeometry(.008, .34, .008), new THREE.MeshBasicMaterial({ color: '#cfe2ff', transparent: true, opacity: .5, depthWrite: false }), N), m4 = new THREE.Matrix4();
    for (let i = 0; i < N; i++) { const k = i % (N / 2); m4.makeTranslation((hash(k * 1.3) - .5) * 9, hash(k * 2.7) * H + (i >= N / 2 ? H : 0), 3.5 - hash(k * 4.1) * 11); im.setMatrixAt(i, m4); }
    im.frustumCulled = false; return { o: im, tick: t => { im.position.y = -((t * 8.5) % H); } };
  },
  debu: c => {
    const N = 70, g = G(), gm = glow(c.T.lamp > .5 ? '#ffe0a0' : '#ffffff', 1, .5).material, l = [...Array(N).keys()].map(i => { const s = new THREE.Sprite(gm); s.scale.setScalar(.02 + .035 * hash(i * 9.1)); g.add(s); return s; });
    return { o: g, tick: t => l.forEach((s, i) => s.position.set((hash(i * 1.9) - .5) * 4.6 + .18 * Math.sin(t * .5 + i), .3 + ((hash(i * 2.7) * 3.4 + t * .05) % 3.4), -2.2 + hash(i * 4.3) * 4.4 + .14 * Math.cos(t * .4 + i * 2))) };
  },
  kabut: c => {
    const g = G(), l = [...Array(10).keys()].map(i => { const s = glow(c.T.haze, 1, .4, false); s.scale.set(6 + 3 * hash(i), 1.5 + hash(i * 3), 1); g.add(s); return s; });
    return { o: g, tick: t => l.forEach((s, i) => s.position.set((hash(i * 3.1) - .5) * 9 + .5 * Math.sin(t * .22 + i * 1.7), .35 + .35 * hash(i * 5.7), -2.6 - i * .95)) };
  },
  kunang: c => {
    const g = G(), l = [...Array(26).keys()].map(i => { const s = glow('#ffe27a', 1, .9); g.add(s); return s; });
    return { o: g, tick: t => l.forEach((s, i) => { s.position.set((hash(i * 1.1) - .5) * 5.4 + .4 * Math.sin(t * .7 + i * 2.1), .35 + hash(i * 2.3) * 2.3 + .2 * Math.sin(t * .9 + i), -3.4 + hash(i * 3.7) * 4.4 + .3 * Math.cos(t * .6 + i)); s.scale.setScalar(.06 + .2 * Math.max(0, Math.sin(t * 1.6 + i * 2.4))); }) };
  },
};

// ── build one environment. opts: { time, palette (name or { base, …colours }), pieces (ids), particles (ids), without (ids) } ──
export function makeEnv(world, domain = 'desa', opts = {}) {
  const D = DOMAINS[domain]; if (!D) throw new Error(`unknown world "${domain}": ${DOMAIN_IDS.join(', ')}`);
  const time = opts.time || D.time, T0 = TIMES[time]; if (!T0) throw new Error(`unknown time "${time}": ${Object.keys(TIMES).join(', ')}`);
  const own = opts.palette && typeof opts.palette === 'object' ? opts.palette : null, palette = own ? own.name || `${own.base || D.palette}*` : opts.palette || D.palette;
  const P = own ? { ...PALETTES[own.base || D.palette], ...own } : PALETTES[palette]; if (!P) throw new Error(`unknown palette "${palette}": ${Object.keys(PALETTES).join(', ')}`);
  const T = { ...T0, ...(D.sky ? { sky: D.sky } : {}), ...(D.haze ? { haze: D.haze } : {}) };
  const pieces = (opts.pieces || D.def).filter(id => !(opts.without || []).includes(id)), bad = pieces.filter(id => !D.pieces[id]); if (bad.length) throw new Error(`unknown piece ${bad.join(', ')} in "${domain}": ${Object.keys(D.pieces).join(', ')}`);
  const parts = opts.particles || D.particles[time] || []; const badP = parts.filter(id => !PART[id]); if (badP.length) throw new Error(`unknown particles ${badP.join(', ')}: ${PARTICLE_IDS.join(', ')}`);
  setTex(world.tex);
  const g = G(), skyG = G(), c = { world, P, T, time, palette, A: { stage: V3(0, 0, 0), far: D.far }, tick: [], nodes: {} };
  g.add(D.ground(c));
  for (const id of pieces) { const o = D.pieces[id](c); o.name = id; c.nodes[id] = o; g.add(o); }
  for (const id of parts) { const p = PART[id](c); c.tick.push(p.tick); (p.sky ? skyG : g).add(p.o); }
  world.scene.add(g); world.sky.add(skyG);
  const tint = new THREE.Color(P.tint), sky = T.sky.map((s, i) => new THREE.Color(s).lerp(new THREE.Color(s).multiply(tint), [.35, .5, .4][i]));
  const env = {
    domain, time, palette, pieces, particles: parts, g, A: c.A, nodes: c.nodes, P, T,
    sig: { domain, time, palette, pieces: [...pieces].sort() },
    at(v) { g.position.copy(v); return env; },
    // the film's own set pieces count too: env.add('sarang', obj) puts it in the set and in the signature
    add(id, o) { o.name = id; g.add(o); c.nodes[id] = o; if (!env.sig.pieces.includes(id)) env.sig.pieces = [...env.sig.pieces, id].sort(); return o; },
    visible(v) { g.visible = skyG.visible = v; },
    apply() {
      const { scene, sun, hemi, SUNDIR } = world, u = world.sky.children[0].material.uniforms, band = world.sky.children[1];
      u.top.value.copy(sky[0]); u.mid.value.copy(sky[1]); u.low.value.copy(sky[2]);
      band.visible = T.cloud[1] > 0 && !D.sky; band.material.color.set(T.cloud[0]); band.material.opacity = T.cloud[1];
      sun.color.set(T.sun[0]); sun.intensity = T.sun[1]; SUNDIR.set(...T.sun[2]).normalize();
      hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2];
      scene.fog.color.set(T.haze); scene.fog.near = T.fog[0]; scene.fog.far = T.fog[1]; scene.environmentIntensity = T.amb;
    },
    tick(t) { for (const f of c.tick) f(t); },
  };
  world.envs.push(env); env.visible(false); if (!world.cur) world.show(env);
  return env;
}
