// KafeKita Flat engine: flat-vector people. Rounded shapes in flat fills (no light, no texture) with an ink outline (#1c1612), 2-3 warm colours plus skin.
// A drop-in for KafeKita v1's people.js (and voxel.js's makeMonster): the same {root, height, width, set(), blink(), extrude()}, the same o.smile / o.sad /
// o.armUp / o.hat, and the same hierarchy:  root (feet, yaw) → hingeG (lies flat ↔ stands) → squashG (scale at the feet) → spinG (centre: lean) → body
// Added in "Kopi Kurang Sedap?" v2: a head that turns and tilts (headG, pivot at the neck), arms that reach a point in the world (one bone, a little elastic),
// brows, and a set of expressions: eyes dot / wide / squeeze (> <) / happy (∩) / half (heavy lids); mouth smile / grin / flat / o (pucker) / sad / tongue.
// The outline is an inverted hull: each part again, a little larger, in ink, back faces only.
import * as THREE from 'three';
import { clamp } from '/core/lib.js';

export const INK = '#1c1612';
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const mats = new Map(), flat = c => { if (!mats.has(c)) mats.set(c, new THREE.MeshBasicMaterial({ color: c })); return mats.get(c); };
const DOWN = new THREE.Vector3(0, -1, 0);

// pal: {shirt, trousers, hair, skin, hat?}; o: {sad, armUp, hat} (the starting face and right arm; M.face / M.arm change them); height = 14 * cell
export function makePerson(pal, o = {}, cell = .009, name = '') {
  const H = 14 * cell, W = .018 * H;                                 // W: outline width
  const root = new THREE.Group(), hingeG = new THREE.Group(), squashG = new THREE.Group(), spinG = new THREE.Group(), body = new THREE.Group();
  root.add(hingeG); hingeG.add(squashG); squashG.add(spinG); spinG.add(body);
  spinG.position.y = H / 2; body.position.y = -H / 2;
  const part = (mk, col, pos, rot, parent = body, outline = true) => {
    const g = new THREE.Group(); g.position.copy(pos); if (rot) g.rotation.set(...rot); parent.add(g);
    const fill = new THREE.Mesh(mk(0), flat(col)); fill.castShadow = true; g.add(fill);
    if (outline) { const hull = new THREE.Mesh(mk(W), inkMat); g.add(hull); }
    return g;
  };
  const cap = (r, l) => w => new THREE.CapsuleGeometry(r * H + w, l * H, 6, 20);
  const ball = (r, sx = 1, sy = 1, sz = 1) => w => { r *= H; return new THREE.SphereGeometry(r + w, 28, 18).scale((r * sx + w) / (r + w), (r * sy + w) / (r + w), (r * sz + w) / (r + w)); };
  const V = (x, y, z) => new THREE.Vector3(x * H, y * H, z * H);

  for (const s of [-1, 1]) {
    part(ball(.075, 1.15, .62, 1.35), INK, V(s * .1, .04, .02), null, body, false);
    part(cap(.068, .16), pal.trousers, V(s * .1, .17, 0));
  }
  part(cap(.2, .14), pal.shirt, V(0, .45, 0), null).scale.set(1, 1, .78);
  // arms: shoulder → (armG: sleeve, scaled along the bone for reach) + hand at the bone's end
  const ARM = .32 * H, arms = {};
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.copy(V(s * .215, .56, 0)); body.add(sh);
    const armG = new THREE.Group(); sh.add(armG);
    part(cap(.055, .21), pal.shirt, V(0, -.155, 0), null, armG);
    const hand = part(ball(.062), pal.skin, V(0, -.32, 0), null, sh);
    arms[s] = { sh, armG, hand };
  }
  // the head: everything above the neck turns about the neck
  const headG = new THREE.Group(); headG.position.copy(V(0, .62, 0)); body.add(headG);
  const HV = (x, y, z) => V(x, y - .62, z);
  part(ball(.19, 1, .96, .96), pal.skin, HV(0, .78, 0), null, headG);
  if (o.hat) {
    part(w => new THREE.CylinderGeometry(.135 * H + w, .15 * H + w, .1 * H + w * 2, 24), pal.hat, HV(0, .95, -.01), null, headG);
    part(ball(.16, 1.05, .7, 1), pal.hat, HV(0, 1.03, -.01), null, headG);
  } else part(ball(.2, 1.02, .95, .98), pal.hair, HV(0, .815, -.035), null, headG);
  const onHead = (x, y, lift = 0) => { const z = Math.sqrt(Math.max(0, .19 ** 2 * .92 - x * x - y * y)); return HV(x, .78 + y, z + lift); };
  const face = new THREE.Group(); headG.add(face);
  const ink = (geo, pos, rot = [0, 0, 0], col = INK) => { const m = new THREE.Mesh(geo, flat(col)); m.position.copy(pos); m.rotation.set(...rot); return m; };
  const grp = () => { const g = new THREE.Group(); face.add(g); return g; };
  const EY = .01, EX = .072;
  // eyes
  const E = { dot: grp(), wide: grp(), squeeze: grp(), happy: grp(), half: grp() };
  for (const s of [-1, 1]) {
    const d = ink(new THREE.SphereGeometry(.03 * H, 14, 10), onHead(s * EX, EY)); d.scale.z = .5; E.dot.add(d);
    const w = ink(new THREE.SphereGeometry(.04 * H, 14, 10), onHead(s * EX, EY + .005)); w.scale.z = .5; E.wide.add(w);
    for (const k of [-1, 1]) E.squeeze.add(ink(new THREE.CapsuleGeometry(.011 * H, .05 * H, 4, 8), onHead(s * EX, EY + k * .014), [0, 0, Math.PI / 2 + s * k * .55]));
    E.happy.add(ink(new THREE.TorusGeometry(.033 * H, .011 * H, 8, 16, Math.PI), onHead(s * EX, EY - .012), [-.2, 0, 0]));
    const hd = ink(new THREE.SphereGeometry(.03 * H, 14, 10), onHead(s * EX, EY - .008)); hd.scale.set(1, .55, .5); E.half.add(hd);
    E.half.add(ink(new THREE.CapsuleGeometry(.01 * H, .055 * H, 4, 8), onHead(s * EX, EY + .01), [0, 0, Math.PI / 2 - s * .12]));
  }
  // brows: a short stroke over each eye; brow > 0 worried (inner ends up), < 0 cross (inner ends down)
  const brows = [-1, 1].map(s => { const b = ink(new THREE.CapsuleGeometry(.01 * H, .05 * H, 4, 8), onHead(s * EX, .07)); b.userData.s = s; face.add(b); return b; });
  // mouths
  const MY = -.062, Mo = { smile: grp(), grin: grp(), flat: grp(), o: grp(), sad: grp(), tongue: grp() };
  Mo.smile.add(ink(new THREE.TorusGeometry(.045 * H, .011 * H, 8, 20, Math.PI), onHead(0, MY + .008), [-.25, 0, Math.PI]));
  { const r = .058 * H, g = new THREE.Shape(); g.absarc(0, 0, r, Math.PI, 2 * Math.PI, false); g.lineTo(-r, 0);
    Mo.grin.add(ink(new THREE.ShapeGeometry(g, 20), onHead(0, MY + .014, .004), [-.3, 0, 0]));
    const t = new THREE.Shape(); t.absellipse(0, -.034 * H, .03 * H, .015 * H, 0, Math.PI * 2, false);
    Mo.grin.add(ink(new THREE.ShapeGeometry(t, 16), onHead(0, MY + .014, .006), [-.3, 0, 0], '#e0707a')); }
  Mo.flat.add(ink(new THREE.CapsuleGeometry(.01 * H, .07 * H, 4, 8), onHead(0, MY), [0, 0, Math.PI / 2]));
  Mo.o.add(ink(new THREE.TorusGeometry(.021 * H, .01 * H, 8, 16), onHead(0, MY - .004), [-.25, 0, 0]));
  Mo.sad.add(ink(new THREE.TorusGeometry(.045 * H, .011 * H, 8, 20, Math.PI), onHead(0, MY - .022), [-.25, 0, 0]));
  Mo.tongue.add(ink(new THREE.TorusGeometry(.05 * H, .011 * H, 8, 20, Math.PI), onHead(0, MY - .016), [-.25, 0, 0]));
  { const ol = ink(new THREE.SphereGeometry(.037 * H, 14, 10), onHead(0, MY - .034, .006)); ol.scale.set(1, 1.2, .5); Mo.tongue.add(ol);
    const t = ink(new THREE.SphereGeometry(.03 * H, 14, 10), onHead(0, MY - .034, .011), [0, 0, 0], '#e0707a'); t.scale.set(1, 1.25, .6); Mo.tongue.add(t); }
  // cheeks (glad)
  const cheekMat = new THREE.MeshBasicMaterial({ color: '#f09a86', transparent: true, opacity: .85 });
  const cheeks = [-1, 1].map(s => { const c = new THREE.Mesh(new THREE.CircleGeometry(.03 * H, 16), cheekMat); c.position.copy(onHead(s * .112, -.032, .003)); c.rotation.set(0, s * .6, 0); face.add(c); return c; });

  const M = { name, root, height: H, width: .5 * H, main: pal.shirt, e: -1, headG, body, arms, ARM };
  M.extrude = e => { if (Math.abs(e - M.e) < 1e-4) return; M.e = e; body.scale.z = .06 + .94 * clamp(e); };
  M.set = (st = {}) => {
    const { pos, yaw = 0, e = 1, hinge = 1, lean = 0, sq = 1, tiltX = 0, tiltZ = 0, spinX = 0, spinZ = 0, scale = 1, vis = true } = st;
    root.visible = !!vis && scale > .001; if (!root.visible) return;     // a boolean: three.js hides only visible === false (a 0 would show)
    if (pos) root.position.copy(pos);
    root.rotation.y = yaw;
    hingeG.rotation.x = -Math.PI / 2 * (1 - clamp(hinge)) + lean;   // lean > 0: forward, from the feet
    const sxz = 1 / Math.sqrt(Math.max(.2, sq));
    squashG.scale.set(sxz * scale, sq * scale, sxz * scale);
    spinG.rotation.set(tiltX + spinX, 0, tiltZ + spinZ);
    M.extrude(e);
  };
  // expression: {eyes, mouth, brow (angle), browY (lift, fraction of H), cheeks (0..1)}
  M.face = ({ eyes = 'dot', mouth = 'smile', brow = 0, browY = 0, cheeks: ch = 0 } = {}) => {
    for (const k in E) E[k].visible = k === eyes;
    for (const k in Mo) Mo[k].visible = k === mouth;
    brows.forEach(b => { const s = b.userData.s; b.rotation.set(0, 0, Math.PI / 2 - s * brow); b.position.copy(onHead(s * EX, .07 + browY)); });
    cheeks.forEach(c => { c.visible = ch > .01; c.scale.setScalar(Math.max(.01, ch)); });
  };
  M.blink = on => E.dot.children.forEach(e => e.scale.y = on ? .15 : 1);
  // head: yaw (shake), roll (tilt), pitch (nod; + looks down)
  M.head = (yaw = 0, roll = 0, pitch = 0) => headG.rotation.set(pitch, yaw, roll, 'YXZ');
  // an arm at rest ({x, z} rotations), or reaching a world point (the hand's centre goes there; the bone stretches 0.6–1.45×)
  M.arm = (s, st = {}) => {
    const a = arms[s];
    if (st.target) {
      root.updateMatrixWorld(true);
      const p = body.worldToLocal(st.target.clone()).sub(a.sh.position);
      const k = clamp(p.length() / ARM, .6, 1.45);
      a.sh.quaternion.setFromUnitVectors(DOWN, p.normalize());
      a.armG.scale.set(1, k, 1); a.hand.position.set(0, -ARM * k, 0);
      return k;
    }
    a.sh.quaternion.identity(); a.sh.rotation.set(st.x || 0, 0, st.z ?? s * .22);
    a.armG.scale.set(1, 1, 1); a.hand.position.set(0, -ARM, 0);
    return 1;
  };
  M.handPos = s => { root.updateMatrixWorld(true); return arms[s].hand.getWorldPosition(new THREE.Vector3()); };
  M.shoulder = s => { root.updateMatrixWorld(true); return arms[s].sh.getWorldPosition(new THREE.Vector3()); };
  M.mouthPos = () => { root.updateMatrixWorld(true); return face.localToWorld(onHead(0, MY - .005, .03)); };
  M.headPos = (x = 0, y = 0) => { root.updateMatrixWorld(true); return headG.localToWorld(HV(x * .19, .78 + y * .19, 0)); };
  M.face({ mouth: o.sad ? 'sad' : 'smile' }); M.arm(-1); M.arm(1, o.armUp ? { z: 2.55 } : {});
  M.extrude(1); root.visible = false;
  return M;
}
