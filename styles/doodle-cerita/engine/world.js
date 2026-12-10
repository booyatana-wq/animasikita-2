// Doodle Cerita world (adapted from the KafeKita Flat engine's world.js): renderer, soft midday sun, a blue sky dome with painted clouds,
// sandy ground, and the small helpers (tex, rbox, pill). Units are metres: a doodle person is about 1.6 m tall.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as K from './cards.js';
import { makeEnv } from './env.js';
import { hash } from '/core/lib.js';

export const W = 1080, H = 1920;
export const SKY = { top: '#3f8fd8', mid: '#86bfe8', low: '#d9ecf4', haze: '#cfe3ec' };

// makeWorld() is the village daylight every film had (nothing changes for them). makeWorld(domain, opts) adds one of the worlds of env.js
// (langit, angkasa, pantai, hutan, kota, kamar, dapur, halaman, desa) with opts { time, palette, pieces, particles, without }; more
// worlds for other scenes: makeEnv(world, domain, opts).at(origin), and world.show(env) in update(t) picks the one on screen.
export function makeWorld(domain = null, opts = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); document.body.prepend(renderer.domElement);
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const ANISO = renderer.capabilities.getMaxAnisotropy();
  const scene = new THREE.Scene();
  const HAZE = new THREE.Color(SKY.haze);
  scene.fog = new THREE.Fog(HAZE, 40, 160);
  const camera = new THREE.PerspectiveCamera(42, W / H, .05, 400);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .35;
  const hemi = new THREE.HemisphereLight(0xbfdcff, 0xd9a874, 1.05); scene.add(hemi);   // sky blue above, warm sand bounce below
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6);             // soft midday sun, a little from the front-left
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 3;
  scene.add(sun, sun.target);
  const SUNDIR = new THREE.Vector3(-.55, 1.35, .75).normalize();
  const tex = (cv, rep) => { const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = ANISO; if (rep) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(...rep); } return x; };
  const sky = makeSky(tex); scene.add(sky);
  const world = { renderer, scene, camera, sun, hemi, SUNDIR, ANISO, tex, sky, envs: [], cur: null, ending: null };
  world.show = env => { if (world.cur === env) return env; for (const e of world.envs) e.visible(e === env); world.cur = env; env.apply(); return env; };
  world.tick = t => { if (world.cur) world.cur.tick(t); };
  if (domain) world.env = makeEnv(world, domain, opts);
  return world;
}

// the sky: a dome that follows the camera (gradient + painted clouds on a band), never fogged
function makeSky(tex) {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(SKY.top) }, mid: { value: new THREE.Color(SKY.mid) }, low: { value: new THREE.Color(SKY.low) } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec3 vP; uniform vec3 top, mid, low; void main(){ float h = vP.y;
      vec3 c = h > .18 ? mix(mid, top, smoothstep(.18, .75, h)) : mix(low, mid, smoothstep(-.02, .18, h));
      gl_FragColor = vec4(c, 1.); }`,
  }));
  dome.material.toneMapped = false; g.add(dome);
  // clouds: soft white puffs drawn on a canvas strip wrapped round a cylinder band
  const [c, x] = K.canvas(4096, 512, 1);
  for (let i = 0; i < 16; i++) {
    const cx = hash(i * 3.3) * 4096, cy = 210 + hash(i * 7.1) * 200, s = 60 + hash(i * 5.9) * 90;
    for (let k = 0; k < 7; k++) {
      const px = cx + (k - 3) * s * .55 + hash(i * 11 + k) * 30, py = cy - Math.sin((k / 6) * Math.PI) * s * .45, r = s * (.45 + .35 * Math.sin((k / 6) * Math.PI));
      x.fillStyle = 'rgba(255,255,255,.96)'; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    }
    x.fillStyle = 'rgba(214,230,240,.9)'; x.beginPath(); x.ellipse(cx, cy + s * .18, s * 1.9, s * .22, 0, 0, 7); x.fill();
  }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(280, 280, 110, 64, 1, true), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, depthWrite: false, fog: false, side: THREE.BackSide }));
  band.position.y = 62; band.material.toneMapped = false; g.add(band);
  g.renderOrder = -1;
  return g;
}

// sandy ground: warm orange-brown with soft mottling and fine grit (tile repeats every 8 m)
export function sandTile(px = 1024, base = [200, 136, 84]) {
  const [c, x] = K.canvas(px, px, 1);
  x.fillStyle = `rgb(${base})`; x.fillRect(0, 0, px, px);
  for (let i = 0; i < 260; i++) {
    const cx = hash(i * 1.7) * px, cy = hash(i * 2.9) * px, r = 30 + hash(i * 4.1) * 120, d = hash(i * 6.3) < .5 ? -1 : 1;
    const gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, d < 0 ? 'rgba(150,92,48,.16)' : 'rgba(246,206,150,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  K.grain(x, px, px, 3, 90000, 'rgba(110,64,30,.16)', 'rgba(255,230,190,.14)');
  return c;
}
export function ground(world, size = 400, base) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: world.tex(sandTile(1024, base), [size / 8, size / 8]), roughness: .97 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}

export const rbox = (w, h, d, r = .02) => new RoundedBoxGeometry(w, h, d, 2, r);

// a rounded tag that faces the camera (call .face(camera) each frame). h: world height
export function pill(world, text, { bg = '#f2c14e', fg = '#20160e', h = .3, size = 48, font = K.SANS, wt = 800, line = '#20160e' } = {}) {
  const ph = size * 2, pad = size * .8, [, m] = K.canvas(10, 10);
  m.font = `${wt} ${size}px ${font}`; const tw = m.measureText(text).width, pw = Math.ceil(Math.max(tw + pad * 2, ph));
  const [cv, c] = K.canvas(pw + 8, ph + 8, 3);
  if (bg) { c.fillStyle = bg; K.rr(c, 4, 4, pw, ph, ph / 2); c.fill(); }
  if (line) { c.strokeStyle = line; c.lineWidth = 6; K.rr(c, 7, 7, pw - 6, ph - 6, ph / 2); c.stroke(); }
  K.txt(c, text, 4 + pw / 2, 4 + ph / 2 + 2, { size, wt, col: fg, align: 'center', font });
  const w = h * (pw + 8) / (ph + 8);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: world.tex(cv), transparent: true, alphaTest: .2, side: THREE.DoubleSide }));
  mesh.face = cam => mesh.quaternion.copy(cam.quaternion); mesh.w = w; mesh.h = h;
  return mesh;
}
