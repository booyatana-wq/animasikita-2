// Shot grammar for Doodle Cerita: each helper returns one entry of SHOTS (camera.js) with the move already in it, so no beat is a still
// frame. Rules (tools/visual_lint.mjs): at least one move in every beat, and a push-in or an orbit in the CTA.
//   establishing(name, t0, t1, target, o)   wide, where are we: a slow drift in from far away and a little above
//   pushIn / pullOut                        closer (a face, an object, the point) / further (the reveal, the size of it)
//   orbit                                   around the subject: near and far slide past each other (parallax)
//   handheld                                a light sway, for unease or closeness (o.hand 0..1)
//   ctaPush                                 the ending: an arc and a slow push-in on the in-world card (ending.js), from ctaCue(VO, DUR).cta on;
//                                           the question before it is a shot of its own (pushIn on the doodle, no buttons)
// target: a Vector3 or the name of a live subject; o: { from, to (distance, m), az, az2, el, el2, fov, off (Vector3) }.
// When the CTA is said: the follow and subscribe buttons belong to the film's last sentence ("Komen di bawah, dan jangan lupa follow."),
// never to the question before it. VO: the voice lines of vo.js → { ask, cta, end }: ask = the question to the viewer starts (or the last
// line, when the film asks none), cta = the first word after the last "?" of the last line (or that line's start), end = the film's end.
export function ctaCue(VO, end) {
  const L = VO[VO.length - 1], P = VO[VO.length - 2], q = L.zh.lastIndexOf('?'), n = s => s.split(/\s+/).filter(Boolean).length;
  if (q >= 0 && L.zh.slice(q + 1).trim()) {
    const k = n(L.zh.slice(0, q + 1)), all = n(L.zh);
    return { ask: L.t0, cta: L.words?.[k] ?? L.t0 + (L.t1 - L.t0) * k / all, end };
  }
  return { ask: P && P.zh.includes('?') ? P.t0 : L.t0, cta: L.t0, end };
}

const shot = (name, t0, t1, tg, a, b, o) => ({ name, t0, ...(o.hand ? { hand: o.hand } : {}), keys: [[t0, tg, ...a, ...(o.off ? [o.off] : [])], [t1, tg, ...b, ...(o.off ? [o.off] : [])]] });
const mk = d => (name, t0, t1, tg, o = {}) => {
  const p = { ...d, ...o }, az2 = p.az2 ?? p.az + (d.turn || 0), el2 = p.el2 ?? p.el;
  return shot(name, t0, t1, tg, [p.from, p.az, p.el, p.fov], [p.to ?? p.from, az2, el2, p.fov2 ?? p.fov], p);
};
export const establishing = mk({ from: 9.5, to: 8.2, az: -.12, turn: .1, el: .12, el2: .07, fov: 48 });
export const pushIn = mk({ from: 4.6, to: 3.5, az: .16, turn: -.06, el: .08, fov: 42 });
export const pullOut = mk({ from: 3.6, to: 5.2, az: -.12, turn: .06, el: .08, fov: 42 });
export const orbit = mk({ from: 5, az: -.34, turn: .62, el: .12, fov: 44 });
export const handheld = mk({ from: 3.4, to: 3.15, az: .1, turn: -.05, el: .04, fov: 42, hand: .6 });
// the CTA: from the side and a little high, round to the front and in. end: makeEndScene(…).userData (cam and target are its own)
export const ctaPush = (name, t0, t1, tg, o = {}) => {
  const p = { from: 5.8, to: 4.3, az: -.42, az2: .07, el: .14, el2: .03, fov: 42, ...o };
  const m = (a, b, u) => a + (b - a) * u;
  return { name, t0, keys: [0, .45, 1].map((k, i) => { const u = [0, .68, 1][i]; return [t0 + (t1 - t0) * k, tg, m(p.from, p.to, u), m(p.az, p.az2, u), m(p.el, p.el2, u), p.fov, ...(p.off ? [p.off] : [])]; }) };
};

// the moves a built shot makes between t0 and t1 (rig.shots[i]: target(t), orbit(t) → [ln dist, az, el, fov], hand)
export function moveOf(s, t0, t1) {
  const a = s.orbit(t0), b = s.orbit(t1 - 1e-3), P = s.target(t0), Q = s.target(t1 - 1e-3), d0 = Math.exp(a[0]), tan = f => Math.tan(f * Math.PI / 360), k = Math.exp(b[0] - a[0]) * tan(b[3]) / tan(a[3]), out = [];
  if (k < .965) out.push('push-in'); if (k > 1.035) out.push('pull-out');
  if (Math.abs(b[1] - a[1]) > .11) out.push('orbit');
  if (Math.abs(b[2] - a[2]) > .05) out.push('tilt');
  if (P.distanceTo(Q) > .06 * d0) out.push('follow');
  if (s.hand) out.push('handheld');
  return out;
}
