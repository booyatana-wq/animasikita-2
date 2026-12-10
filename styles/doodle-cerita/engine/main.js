// Doodle Cerita, the page (adapted from the KafeKita Flat engine's main.js): a cut film in a 3D village, voice-over and karaoke subtitles.
// Page contract: render(t), DUR, EV, TEXTS, READY, DBG. Expects ./film.js (DUR, VO, END, build(ctx) -> update(t)) and ./shots.js (SHOTS, SHAKES).
// Cuts: the motion-blur sub-frames of a frame are clamped inside its shot, and the adaptive shutter probes only inside the shot, so no frame
// ever blends two shots. The sun's shadow box follows the camera's target and grows with the shot's distance (metres).
import * as THREE from 'three';
import { makeWorld } from './world.js';
import { makePost } from './post.js';
import { makeRig } from './camera.js';
import { moveOf, ctaCue } from './grammar.js';
import { makeSubs } from './captions.js';
import { SHOTS, SHAKES } from './shots.js';
import * as F from './film.js';

const FPS = 30, SHUTTER = .3;
const Q = new URLSearchParams(location.search);
const OFF = +(Q.get('off') || 0);
window.DUR = F.DUR - OFF;
await Promise.all([document.fonts.load('500 20px DM'), document.fonts.load('600 20px MN'), document.fonts.load('700 40px MN'), document.fonts.load('800 40px MN')]);

// film.js may export WORLD = { domain, time, palette, pieces, … } (env.js); without it the world is the village daylight
const world = makeWorld(F.WORLD?.domain, F.WORLD), { renderer, scene, camera, sun, SUNDIR, sky } = world;
const ev = [];
const ctx = { world, subj: {}, ev, camera, read: [] };
const update = F.build(ctx);
const rig = makeRig(ctx, camera, SHOTS, SHAKES);
ctx.rig = rig;
ctx.shotAt = rig.shotAt;
const caps = makeSubs(F.VO, F.END, { mode: 'karaoke' });
const post = makePost(renderer, scene, camera, 1080, 1920);
post.grade.uniforms.amt.value = .14; post.grade.uniforms.warm.value = .1; post.grade.uniforms.lift.value.set(.004, .003, .002); post.grade.uniforms.contrast.value = .08; post.grade.uniforms.sat.value = 1.08;
post.bloom.strength = .08; post.bloom.threshold = 1.2;

function applyAt(t, jx, jy) {
  update(t);
  const { tg, d } = rig.apply(t, jx, jy);
  camera.updateMatrixWorld(); update.after?.(camera, t);
  sky.position.copy(camera.position); world.tick(t);
  const hs = Math.min(26, Math.max(2.5, d * .9));
  sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(SUNDIR, hs * 2.2);
  Object.assign(sun.shadow.camera, { left: -hs, right: hs, top: hs, bottom: -hs, near: .1, far: hs * 5 }); sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.radius = 2 + hs * .08;
  const fp = tg.clone().applyMatrix4(camera.matrixWorldInverse); post.dof.focus = Math.max(.3, -fp.z) * 1.4; post.dof.aper = 1.6; post.dof.maxCoc = 4;
  renderer.toneMappingExposure = 1 + 1.4 * (ctx.fx?.flash || 0);
}
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
let TC = 0, SPAN = [0, 1e9];
post.accum.N = +(Q.get('n') || 16);
let SH = SHUTTER;
const q0 = new THREE.Quaternion(), p0 = new THREE.Vector3();
const inShot = t => Math.min(SPAN[1] - 1e-4, Math.max(SPAN[0], t));
function shutterAt(t) {
  const h = .02, a = inShot(t - h), b = inShot(t + h); if (b - a < 1e-3) return .02;
  applyAt(a, 0, 0); q0.copy(camera.quaternion); p0.copy(camera.position); const d0 = rig.target(a).distanceTo(p0);
  applyAt(b, 0, 0); const ang = q0.angleTo(camera.quaternion) + camera.position.distanceTo(p0) / Math.max(.05, d0);
  const pxPerSec = ang / (b - a) * 1920 / (camera.fov * Math.PI / 180);
  return Math.max(.02, Math.min(SHUTTER, 8 * FPS / Math.max(1, pxPerSec)));
}
post.accum.setSub = (i, n) => applyAt(inShot(TC + ((i + .5) / n - .5) * SH / FPS), halton(i + 1, 2) - .5, halton(i + 1, 3) - .5);

window.render = t => { t += OFF; TC = t; const s = rig.shotAt(t); SPAN = [s.t0, s.t1]; SH = shutterAt(t); caps.render(t); post.composer.render(); };
const proj = new THREE.Vector3();
window.TEXTS = t => {
  t += OFF; caps.render(t); const out = caps.texts(t);
  applyAt(t, 0, 0); camera.updateMatrixWorld();
  for (const [id, text, t0, t1, corners, pass] of ctx.read) {
    if (t < t0 || t >= t1) continue;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, behind = false;
    for (const p of corners()) { proj.copy(p).project(camera); if (proj.z > 1) behind = true; const x = (proj.x + 1) / 2 * 1080, y = (1 - proj.y) / 2 * 1920; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (!behind) out.push({ id, text, x0, y0, x1, y1, ...(pass ? { pass: true } : {}) });
  }
  return out;
};
window.EV = ev;
// what the visual lint reads (tools/visual_lint.mjs --save): the world and the camera moves of every shot, and the ending
window.VISUAL = () => ({ dur: F.DUR, shots: rig.shots.map((s, i) => { const t1 = Math.min(F.DUR, rig.shots[i + 1]?.t0 ?? F.DUR), m = (s.t0 + t1) / 2; update(m); return { name: s.name || '', t0: s.t0, t1, moves: moveOf(s, s.t0, t1), world: world.cur ? world.cur.sig : null }; }), ending: world.ending, cta: ctaCue(F.VO, F.DUR) });
applyAt(0, 0, 0); renderer.compile(scene, camera);
window.READY = true;
window.DBG = (t, names = []) => { applyAt(t, 0, 0); const r = { shot: rig.shotAt(t), cam: camera.position.toArray().map(v => +v.toFixed(3)), tg: rig.target(t).toArray().map(v => +v.toFixed(3)) }; for (const n of names) r[n] = ctx.subj[n](t).toArray().map(v => +v.toFixed(3)); return r; };
