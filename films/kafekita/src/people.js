// Flat-vector people: rounded shapes in flat fills (no light, no texture) with an ink outline (#1c1612), 2-3 warm colours each plus skin.
// A drop-in for voxel.js's makeMonster(person(...)): the same {root, height, width, set(), blink(), extrude()} and the same hierarchy
//   root (feet, yaw) → hingeG (lies flat ↔ stands, about the feet) → squashG (scale at the feet) → spinG (centre) → body
// so every pose, hop and squash in film.js drives them unchanged. e: 0 a flat sticker on the paper … 1 a full figure (depth).
// The outline is an inverted hull: each part again, a little larger, in ink, back faces only.
import * as THREE from 'three';
import { clamp } from '/core/lib.js';

export const INK = '#1c1612';
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const mats = new Map(), flat = c => { if (!mats.has(c)) mats.set(c, new THREE.MeshBasicMaterial({ color: c })); return mats.get(c); };

// pal: {shirt, trousers, hair, skin, hat?}; o: {smile, sad, armUp, hat}; height = 14 * cell (the voxel person's height)
export function makePerson(pal, o = {}, cell = .009, name = '') {
  const H = 14 * cell, W = .018 * H;                                 // W: outline width
  const root = new THREE.Group(), hingeG = new THREE.Group(), squashG = new THREE.Group(), spinG = new THREE.Group(), body = new THREE.Group();
  root.add(hingeG); hingeG.add(squashG); squashG.add(spinG); spinG.add(body);
  spinG.position.y = H / 2; body.position.y = -H / 2;
  // a part = a fill and its ink hull; mk(w) builds the geometry grown by w
  const part = (mk, col, pos, rot, parent = body, outline = true) => {
    const g = new THREE.Group(); g.position.copy(pos); if (rot) g.rotation.set(...rot); parent.add(g);
    const fill = new THREE.Mesh(mk(0), flat(col)); fill.castShadow = true; g.add(fill);
    if (outline) { const hull = new THREE.Mesh(mk(W), inkMat); g.add(hull); }
    return g;
  };
  // sizes are fractions of H; w (the outline growth) is absolute
  const cap = (r, l) => w => new THREE.CapsuleGeometry(r * H + w, l * H, 6, 20);
  const ball = (r, sx = 1, sy = 1, sz = 1) => w => { r *= H; return new THREE.SphereGeometry(r + w, 28, 18).scale((r * sx + w) / (r + w), (r * sy + w) / (r + w), (r * sz + w) / (r + w)); };
  const V = (x, y, z) => new THREE.Vector3(x * H, y * H, z * H);

  // shoes, legs, torso (a bean, flatter front to back), arms with hands, head, hair, face
  for (const s of [-1, 1]) {
    part(ball(.075, 1.15, .62, 1.35), INK, V(s * .1, .04, .02), null, body, false);
    part(cap(.068, .16), pal.trousers, V(s * .1, .17, 0));
  }
  part(cap(.2, .14), pal.shirt, V(0, .45, 0), null).scale.set(1, 1, .78);
  const arm = (s, up) => {
    const sh = new THREE.Group(); sh.position.copy(V(s * .215, .56, 0)); body.add(sh);
    sh.rotation.z = up ? s * 2.55 : s * .22;                          // hanging a little out, or raised in a wave
    part(cap(.055, .17), pal.shirt, V(0, -.13, 0), null, sh);
    part(ball(.06), pal.skin, V(0, -.27, 0), null, sh);
    return sh;
  };
  arm(-1, false); arm(1, !!o.armUp);
  part(ball(.19, 1, .96, .96), pal.skin, V(0, .78, 0));
  if (o.hat) {
    part(w => new THREE.CylinderGeometry(.135 * H + w, .15 * H + w, .1 * H + w * 2, 24), pal.hat, V(0, .95, -.01));
    part(ball(.16, 1.05, .7, 1), pal.hat, V(0, 1.03, -.01));
  } else part(ball(.2, 1.02, .95, .98), pal.hair, V(0, .815, -.035));
  // the face sits on the front of the head (radius .19 H, centre .78 H)
  const onHead = (x, y) => V(x, .78 + y, Math.sqrt(Math.max(0, .19 ** 2 * .92 - x * x - y * y)));
  const eyes = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(.027 * H, 14, 10), flat(INK)); e.position.copy(onHead(s * .068, .005)); e.scale.z = .5; body.add(e); return e; });
  { const m = new THREE.Mesh(new THREE.TorusGeometry(.045 * H, .011 * H, 8, 20, Math.PI), flat(INK));
    m.position.copy(onHead(0, o.sad ? -.085 : -.055)); m.rotation.set(-.25, 0, o.sad ? 0 : Math.PI); body.add(m); }   // smile: ∪ ; sad: ∩

  const M = { name, root, height: H, width: .5 * H, main: pal.shirt, e: -1 };
  M.extrude = e => { if (Math.abs(e - M.e) < 1e-4) return; M.e = e; body.scale.z = .06 + .94 * clamp(e); };
  M.set = (st = {}) => {
    const { pos, yaw = 0, e = 1, hinge = 1, sq = 1, tiltX = 0, tiltZ = 0, spinX = 0, spinZ = 0, scale = 1, vis = true } = st;
    root.visible = !!vis && scale > .001; if (!root.visible) return;     // a boolean: three.js hides only visible === false (a 0 would show)
    if (pos) root.position.copy(pos);
    root.rotation.y = yaw;
    hingeG.rotation.x = -Math.PI / 2 * (1 - clamp(hinge));
    const sxz = 1 / Math.sqrt(Math.max(.2, sq));
    squashG.scale.set(sxz * scale, sq * scale, sxz * scale);
    spinG.rotation.set(tiltX + spinX, 0, tiltZ + spinZ);
    M.extrude(e);
  };
  let closed = false;
  M.blink = on => { if (on === closed) return; closed = on; eyes.forEach(e => e.scale.y = on ? .15 : 1); };
  M.extrude(1); root.visible = false;                                // hidden until the first set() places it
  return M;
}
