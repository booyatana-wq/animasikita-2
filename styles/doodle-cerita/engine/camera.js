// Doodle Cerita camera (adapted from the KafeKita Flat engine's camera.js): the film is cut into shots, each its own short Hermite move.
// SHOTS: [{ t0, keys: [[t, target (Vector3 | subject name), dist, az, el, fov, target offset?, {ease}?], ...] }], in time order.
// A shot may carry hand: 0..1 (a light handheld sway); grammar.js builds shots (establishing, pushIn, pullOut, orbit, handheld, ctaPush).
// A shot runs from its t0 to the next shot's t0; shotAt(t) gives its index and span, so the renderer never blends sub-frames across a cut.
// Differences from KafeKita: no fog-density override (the world uses linear fog in metres), and the target/orbit tracks are per shot.
import * as THREE from 'three';
import { track, vnoise, clamp } from '/core/lib.js';
import { V } from './anim.js';

const ln = Math.log;
export const VOFF = 140;   // the subject sits a little above centre: the karaoke line owns the lower third
function oneShot(ctx, KEYS) {
  const keys = KEYS.map(k => ({ t: k[0], tg: k[1], off: k[6], ease: k[7]?.ease }));
  const orb = track(KEYS.map(k => [k[0], [ln(k[2]), k[3], k[4], k[5]]]));
  const ev = (k, t) => typeof k.tg === 'string' ? ctx.subj[k.tg](t).clone().add(k.off || V(0, 0, 0)) : k.tg.clone().add(k.off || V(0, 0, 0));
  function target(t) {
    const n = keys.length; if (n === 1 || t <= keys[0].t) return ev(keys[0], t); if (t >= keys[n - 1].t) return ev(keys[n - 1], t);
    let i = 0; while (t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], h = b.t - a.t, u = (t - a.t) / h;
    const pa = ev(a, t), pb = ev(b, t);
    const tan = j => { const p = keys[Math.max(0, j - 1)], q = keys[Math.min(n - 1, j + 1)]; if (p === q || keys[j].ease) return V(0, 0, 0); return ev(q, t).sub(ev(p, t)).multiplyScalar(1 / (q.t - p.t)); };
    const ma = tan(i).multiplyScalar(h * .85), mb = tan(i + 1).multiplyScalar(h * .85);
    const u2 = u * u, u3 = u2 * u;
    return pa.multiplyScalar(2 * u3 - 3 * u2 + 1).add(ma.multiplyScalar(u3 - 2 * u2 + u)).add(pb.multiplyScalar(-2 * u3 + 3 * u2)).add(mb.multiplyScalar(u3 - u2));
  }
  const orbit = t => KEYS.length === 1 ? [ln(KEYS[0][2]), KEYS[0][3], KEYS[0][4], KEYS[0][5]] : orb(t);
  return { target, orbit };
}
export function makeRig(ctx, camera, SHOTS, SHAKES = [], { voff = VOFF, w = 1080, h = 1920 } = {}) {
  const shots = SHOTS.map(s => ({ t0: s.t0, name: s.name, hand: s.hand || 0, ...oneShot(ctx, s.keys) }));
  const shotAt = t => { let i = 0; while (i + 1 < shots.length && t >= shots[i + 1].t0) i++; return { i, t0: shots[i].t0, t1: shots[i + 1] ? shots[i + 1].t0 : 1e9, name: shots[i].name }; };
  const target = t => shots[shotAt(t).i].target(t);
  function apply(t, jx = 0, jy = 0) {
    const S = shots[shotAt(t).i], tg = S.target(t), [ld, az, el, fov] = S.orbit(t), d = Math.exp(ld);
    const n = k => vnoise(t * 1.3 + k * 17.3) - .5;
    const pos = tg.clone().add(V(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(d));
    pos.add(V(n(1), n(2), n(3)).multiplyScalar(d * .005));   // a breath of drift, not a handheld wobble
    if (S.hand) {   // a light handheld: slow sway of the camera and of what it looks at (grammar.js handheld), amp in fractions of the distance
      const w = k => vnoise(t * .9 + k * 31.7) + .4 * vnoise(t * 2.1 + k * 11.3) - .7, a = d * .05 * S.hand;
      pos.add(V(w(1), w(2) * .7, w(3) * .4).multiplyScalar(a)); tg.add(V(w(4), w(5) * .7, 0).multiplyScalar(a * .45));
    }
    let sh = 0; for (const [ts, a, dk] of SHAKES) { const dt = t - ts; if (dt > 0 && dt < 1) sh += a * Math.exp(-dt * dk); }
    if (sh) { pos.add(V(Math.sin(t * 91), Math.sin(t * 77 + 1), Math.sin(t * 83 + 2)).multiplyScalar(sh)); tg.add(V(Math.sin(t * 67), Math.sin(t * 73), 0).multiplyScalar(sh * .5)); }
    camera.position.copy(pos); camera.fov = fov; camera.up.set(0, 1, 0); camera.lookAt(tg);
    camera.rotateZ(n(4) * .008 * (1 + 2 * S.hand));
    camera.setViewOffset(w, h, jx, jy + voff, w, h);
    camera.updateProjectionMatrix();
    return { tg, d };
  }
  return { apply, target, shotAt, shots };
}
