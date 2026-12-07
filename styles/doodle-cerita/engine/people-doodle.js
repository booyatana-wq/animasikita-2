// Doodle people (new for "Doodle Cerita"): a big round white head with a 2D face decal, a short tapered shirt with a printed pattern (batik / plain
// / stripes), long black stick legs and arms, tiny black feet. Units are metres; height H (default 1.6) is the top of the head.
// The rig is the KafeKita one (people.js), so anim.js hops, squashes and reaches drive it unchanged:
//   root (feet, yaw) → hingeG (lies flat ↔ stands) → squashG (scale at the feet) → spinG (centre: lean, tilt) → body
// Additions: M.expr(name) — five expressions (netral, senang, sedih, kesal, kaget) drawn on a canvas decal, each with a blink; M.walk(phase, amt)
// swings the stick legs (and the free arms); hair styles: cap (smooth helmet), peci, scarf, caping (conical), topi (cap with a visor).
import * as THREE from 'three';
import { clamp } from '/core/lib.js';
import * as K from './cards.js';

export const INK = '#2a1d14';
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
const stickMat = new THREE.MeshStandardMaterial({ color: '#1b1612', roughness: .6 });
const DOWN = new THREE.Vector3(0, -1, 0);
export const EXPR = ['netral', 'senang', 'sedih', 'kesal', 'kaget'];

// ── shirt prints (tile 256 px; the lathe wraps u around the body, v up) ──
const PRINTS = new Map();
export function shirtPrint(kind, col, ink) {
  const key = `${kind}|${col}|${ink}`; if (PRINTS.has(key)) return PRINTS.get(key);
  const [c, x] = K.canvas(256, 256, 1);
  x.fillStyle = col; x.fillRect(0, 0, 256, 256);
  if (kind === 'batik') {          // kawung: four petals round a dot, with a small cross between
    x.fillStyle = ink;
    for (const [cx, cy] of [[64, 64], [192, 192], [192, 64], [64, 192]]) {
      for (let k = 0; k < 4; k++) { x.save(); x.translate(cx, cy); x.rotate(k * Math.PI / 2 + Math.PI / 4); x.beginPath(); x.ellipse(0, -22, 11, 19, 0, 0, 7); x.fill(); x.restore(); }
      x.beginPath(); x.arc(cx, cy, 5, 0, 7); x.fillStyle = col; x.fill(); x.fillStyle = ink;
    }
    for (const [cx, cy] of [[0, 0], [128, 128], [256, 0], [0, 256], [256, 256], [128, 0], [0, 128], [256, 128], [128, 256]]) { x.fillRect(cx - 3, cy - 10, 6, 20); x.fillRect(cx - 10, cy - 3, 20, 6); }
  } else if (kind === 'garis') {
    x.fillStyle = ink; for (let i = 0; i < 4; i++) x.fillRect(0, i * 64 + 22, 256, 18);
  } else {                         // polos: soft weave
    K.grain(x, 256, 256, 9, 4000, 'rgba(0,0,0,.07)', 'rgba(255,255,255,.08)');
  }
  K.grain(x, 256, 256, 4, 2500, 'rgba(0,0,0,.05)', 'rgba(255,255,255,.06)');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  PRINTS.set(key, t); return t;
}

// ── the face decal: one canvas per expression and blink state, cached ──
const FACES = new Map();
function faceTex(kind, blink, eyeCol) {
  const key = `${kind}|${blink}|${eyeCol}`; if (FACES.has(key)) return FACES.get(key);
  const S = 512, [c, x] = K.canvas(S, S, 1);   // u: −phiLen/2 … +phiLen/2 across, v: thetaStart … thetaEnd down
  x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = INK; x.fillStyle = INK;
  const EX = 96, EY = 300, ER = 30;              // eye centres at S/2 ± EX
  const eye = (cx, sc = 1) => {
    if (blink) { x.lineWidth = 11; x.beginPath(); x.moveTo(cx - ER, EY + 4); x.quadraticCurveTo(cx, EY + 16, cx + ER, EY + 4); x.stroke(); return; }
    x.fillStyle = '#ffffff'; x.beginPath(); x.ellipse(cx, EY, ER * sc, ER * 1.12 * sc, 0, 0, 7); x.fill();
    x.lineWidth = 6; x.stroke();
    x.fillStyle = eyeCol; x.beginPath(); x.arc(cx + 3, EY + 6, 13 * (sc > 1 ? .8 : 1), 0, 7); x.fill();
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(cx + 8, EY, 4, 0, 7); x.fill(); x.fillStyle = INK;
  };
  const brow = (cx, s, tilt, lift = 0) => {     // tilt > 0: inner end down (cross), < 0: inner end up (worried)
    x.lineWidth = 13; x.beginPath();
    x.moveTo(cx - s * 34, EY - 62 - lift - tilt * 16); x.lineTo(cx + s * 30, EY - 62 - lift + tilt * 16); x.stroke();
  };
  const L = S / 2 - EX, R = S / 2 + EX, MY = 448;
  const sc = kind === 'kaget' ? 1.25 : 1;
  eye(L, sc); eye(R, sc);
  // brows: s = +1 runs from the outer end to the inner end on the left eye, mirrored on the right
  if (kind === 'kesal') { brow(L, 1, 1.1); brow(R, -1, 1.1); }
  else if (kind === 'sedih') { brow(L, 1, -.9, 4); brow(R, -1, -.9, 4); }
  else if (kind === 'kaget') { brow(L, 1, -.2, 26); brow(R, -1, -.2, 26); }
  else if (kind === 'senang') { brow(L, 1, -.25, 10); brow(R, -1, -.25, 10); }
  else { brow(L, 1, .1); brow(R, -1, .1); }
  x.lineWidth = 11; x.beginPath();
  if (kind === 'senang') { x.moveTo(S / 2 - 52, MY - 6); x.quadraticCurveTo(S / 2, MY + 52, S / 2 + 52, MY - 6); x.stroke(); }
  else if (kind === 'sedih') { x.moveTo(S / 2 - 40, MY + 18); x.quadraticCurveTo(S / 2, MY - 18, S / 2 + 40, MY + 18); x.stroke(); }
  else if (kind === 'kesal') { x.moveTo(S / 2 - 34, MY + 8); x.lineTo(S / 2 + 30, MY + 2); x.stroke(); }
  else if (kind === 'kaget') { x.fillStyle = INK; x.beginPath(); x.ellipse(S / 2, MY + 6, 18, 24, 0, 0, 7); x.fill(); }
  else { x.moveTo(S / 2 - 30, MY + 4); x.quadraticCurveTo(S / 2, MY + 16, S / 2 + 30, MY + 4); x.stroke(); }
  if (kind === 'senang') { x.fillStyle = 'rgba(232,120,96,.45)'; for (const cx of [L - 18, R + 18]) { x.beginPath(); x.ellipse(cx, MY - 30, 26, 15, 0, 0, 7); x.fill(); } }
  if (kind === 'kesal') { x.strokeStyle = '#b8402e'; x.lineWidth = 7; x.beginPath(); x.moveTo(L - 66, EY - 112); x.lineTo(L - 40, EY - 92); x.moveTo(L - 58, EY - 86); x.lineTo(L - 34, EY - 104); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  FACES.set(key, t); return t;
}

// pal: { shirt, print ('batik'|'polos'|'garis'), printInk, hair, hairStyle ('cap'|'peci'|'scarf'|'caping'|'topi'), hat?, skin (head colour), eye? }
export function makeDoodle(pal, o = {}, Hh = 1.6, name = '') {
  const H = Hh, OW = .006 * H;
  const root = new THREE.Group(), hingeG = new THREE.Group(), squashG = new THREE.Group(), spinG = new THREE.Group(), body = new THREE.Group();
  root.add(hingeG); hingeG.add(squashG); squashG.add(spinG); spinG.add(body);
  spinG.position.y = H / 2; body.position.y = -H / 2;
  const std = (col, r = .7) => new THREE.MeshStandardMaterial({ color: col, roughness: r });
  const hull = (geo, w) => { geo = geo.clone(); geo.computeVertexNormals(); const p = geo.attributes.position, n = geo.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * w, p.getY(i) + n.getY(i) * w, p.getZ(i) + n.getZ(i) * w); return geo; };
  const withInk = (geo, mat, w = OW) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; const h = new THREE.Mesh(hull(geo, w), inkMat); m.add(h); return m; };

  // feet and legs (pivot at the hip, so M.walk swings them)
  const HIP = .47 * H, legs = {};
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(s * .052 * H, HIP, 0); body.add(hip);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(.0115 * H, .0115 * H, HIP - .02 * H, 8), stickMat); leg.position.y = -(HIP - .02 * H) / 2; leg.castShadow = true; hip.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(.03 * H, 14, 10), stickMat); foot.scale.set(1, .55, 1.6); foot.position.set(0, -HIP + .016 * H, .018 * H); foot.castShadow = true; hip.add(foot);
    legs[s] = hip;
  }
  // the shirt: a lathe, wider at the shoulders, a little narrower at the hem; flattened front to back
  const prof = [[.092, .44], [.098, .47], [.1, .56], [.104, .66], [.104, .72], [.09, .755], [.055, .775], [0, .78]].map(([r, y]) => new THREE.Vector2(r * H, y * H));
  const shirtTex = shirtPrint(pal.print || 'polos', pal.shirt, pal.printInk || '#5a3010').clone(); shirtTex.needsUpdate = true; shirtTex.repeat.set(3, 1.5);
  const shirt = withInk(new THREE.LatheGeometry(prof, 40), new THREE.MeshStandardMaterial({ map: shirtTex, roughness: .85 }));
  shirt.scale.z = .78; body.add(shirt);
  // a collar notch and a placket: a thin dark line down the front
  const placket = new THREE.Mesh(new THREE.PlaneGeometry(.006 * H, .2 * H), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .3 }));
  placket.position.set(0, .64 * H, .104 * H * .78 + .002); body.add(placket);
  // sleeves + stick arms: shoulder → armG (the stick, scaled along the bone for reach) + hand at the bone's end
  const ARM = .3 * H, arms = {};
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * .1 * H, .715 * H, 0); body.add(sh);
    const sleeve = withInk(new THREE.CylinderGeometry(.032 * H, .04 * H, .07 * H, 14), new THREE.MeshStandardMaterial({ map: shirtTex, roughness: .85 }));
    sleeve.position.y = -.03 * H; sh.add(sleeve);
    const armG = new THREE.Group(); sh.add(armG);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(.0105 * H, .0105 * H, ARM, 8), stickMat); stick.position.y = -ARM / 2; stick.castShadow = true; armG.add(stick);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(.02 * H, 12, 8), stickMat); hand.position.y = -ARM; hand.castShadow = true; sh.add(hand);
    arms[s] = { sh, armG, hand, sleeve };
  }
  // the head: a big white ball; everything above the collar turns about the neck
  const NECK = .76 * H, HR = .13 * H, HC = .875 * H;
  const headG = new THREE.Group(); headG.position.set(0, NECK, 0); body.add(headG);
  const head = withInk(new THREE.SphereGeometry(HR, 40, 28), std(pal.skin || '#f6f1e7', .55), OW * .9); head.position.y = HC - NECK; headG.add(head);
  // the face decal: a patch of a slightly larger sphere in front, its canvas swapped per expression
  const PL = 1.9, TS = .58, TL = 1.25;   // phi length (rad) across the front; theta start/length from the top
  const faceMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.004, 40, 24, Math.PI / 2 - PL / 2, PL, TS, TL), faceMat);
  face.position.copy(head.position); face.renderOrder = 2; headG.add(face);
  // hair / hat
  const hs = pal.hairStyle || 'cap', hairMat = std(pal.hair || '#2a1d14', .6);
  if (hs === 'cap' || hs === 'topi') {            // a smooth helmet over the top and back, a fringe line above the brows
    const g = new THREE.SphereGeometry(HR * 1.05, 40, 20, 0, Math.PI * 2, 0, Math.PI * .5);
    const hair = withInk(g, hairMat, OW * .8); hair.position.y = HC - NECK + HR * .06; hair.rotation.x = -.32; headG.add(hair);
    if (hs === 'topi') { const v = withInk(new THREE.CylinderGeometry(HR * .9, HR * .9, HR * .06, 28, 1, false, -Math.PI * .45, Math.PI * .9), hairMat, OW * .6); v.position.set(0, HC - NECK + HR * .5, HR * .5); v.rotation.x = .2; headG.add(v); }
  } else if (hs === 'peci') {                     // a black (or brown) cylinder hat, tilted back a touch
    const p = withInk(new THREE.CylinderGeometry(HR * .78, HR * .82, HR * .5, 32), std(pal.hat || '#2a2019', .5), OW * .7);
    p.position.set(0, HC - NECK + HR * .82, -HR * .08); p.rotation.x = -.12; headG.add(p);
    const top = new THREE.Mesh(new THREE.CircleGeometry(HR * .78, 32), std(pal.hat || '#2a2019', .5)); top.rotation.x = -Math.PI / 2; top.position.y = HR * .25 + .001; p.add(top);
  } else if (hs === 'scarf') {                    // a headscarf: a shell over all but the face, and a drape to the shoulders
    const g = new THREE.SphereGeometry(HR * 1.07, 40, 24, Math.PI * .5 + .95, Math.PI * 2 - 1.9, 0, Math.PI * .78);
    const sc = withInk(g, std(pal.hair, .8), OW * .8); sc.position.y = HC - NECK; headG.add(sc);   // the opening is already centred on +z, where the face decal sits
    const top = withInk(new THREE.SphereGeometry(HR * 1.07, 40, 12, 0, Math.PI * 2, 0, .62), std(pal.hair, .8), OW * .8); top.position.y = HC - NECK; headG.add(top);
    const drape = withInk(new THREE.CylinderGeometry(HR * .7, HR * 1.05, HR * .55, 28, 1, true), std(pal.hair, .8), OW * .8); drape.position.y = HC - NECK - HR * .92; headG.add(drape);
  } else if (hs === 'caping') {                   // the farmer's conical bamboo hat
    const c = withInk(new THREE.ConeGeometry(HR * 2.2, HR * .95, 36, 1, true), new THREE.MeshStandardMaterial({ color: pal.hat || '#d9b66a', roughness: .9, side: THREE.DoubleSide }), OW * .6);
    c.position.y = HC - NECK + HR * 1.05; headG.add(c);
  }

  const M = { name, root, height: H, width: .25 * H, main: pal.shirt, e: -1, headG, body, arms, ARM, legs, expr0: o.expr || 'netral' };
  let curExpr = '', curBlink = false;
  const eyeCol = pal.eye || INK;
  M.expr = (k = 'netral', blink = curBlink) => { if (!EXPR.includes(k)) k = 'netral'; if (k === curExpr && blink === curBlink) return; curExpr = k; curBlink = blink; faceMat.map = faceTex(k, blink, eyeCol); faceMat.needsUpdate = true; };
  M.face = f => M.expr(typeof f === 'string' ? f : (f && f.expr) || 'netral');
  M.blink = on => M.expr(curExpr || 'netral', !!on);
  M.extrude = () => {};
  M.set = (st = {}) => {
    const { pos, yaw = 0, hinge = 1, lean = 0, sq = 1, tiltX = 0, tiltZ = 0, spinX = 0, spinZ = 0, scale = 1, vis = true } = st;
    root.visible = !!vis && scale > .001; if (!root.visible) return;
    if (pos) root.position.copy(pos);
    root.rotation.y = yaw;
    hingeG.rotation.x = -Math.PI / 2 * (1 - clamp(hinge)) + lean;
    const sxz = 1 / Math.sqrt(Math.max(.2, sq));
    squashG.scale.set(sxz * scale, sq * scale, sxz * scale);
    spinG.rotation.set(tiltX + spinX, 0, tiltZ + spinZ);
  };
  M.head = (yaw = 0, roll = 0, pitch = 0) => headG.rotation.set(pitch, yaw, roll, 'YXZ');
  // stick legs swing about the hip: phase in cycles, amt 0..1
  M.walk = (phase = 0, amt = 0) => { const a = Math.sin(phase * Math.PI * 2) * .42 * amt; legs[-1].rotation.x = a; legs[1].rotation.x = -a; return a; };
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
    a.sh.quaternion.identity(); a.sh.rotation.set(st.x || 0, 0, st.z ?? s * .16);
    a.armG.scale.set(1, 1, 1); a.hand.position.set(0, -ARM, 0);
    return 1;
  };
  M.handPos = s => { root.updateMatrixWorld(true); return arms[s].hand.getWorldPosition(new THREE.Vector3()); };
  M.shoulder = s => { root.updateMatrixWorld(true); return arms[s].sh.getWorldPosition(new THREE.Vector3()); };
  M.headPos = (x = 0, y = 0) => { root.updateMatrixWorld(true); return headG.localToWorld(new THREE.Vector3(x * HR, HC - NECK + y * HR, 0)); };
  M.mouthPos = () => { root.updateMatrixWorld(true); return headG.localToWorld(new THREE.Vector3(0, HC - NECK - HR * .38, HR * .95)); };
  M.chest = () => { root.updateMatrixWorld(true); return body.localToWorld(new THREE.Vector3(0, .6 * H, .12 * H)); };
  M.expr(M.expr0); M.arm(-1); M.arm(1);
  root.visible = false;
  return M;
}
