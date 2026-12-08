// Asset timeline (Aset Library, studio/scene.json): when an inserted asset is on screen and how it moves. Pure, no imports: the film page's
// hook (app/preview/studio-hook.js), the Preview panel's strip (app/src/Preview.jsx) and the tests all use this one file.
//
// An asset's optional fields (absent = the default, so an asset saved before the timeline behaves exactly as before: always there, still):
//   t0    seconds, when it appears (default 0)              t1    seconds, when it is gone (default null: to the end of the film)
//   pop   'pop' | 'fade' | 'none': how it enters and leaves (default 'pop': the styles' sticker pop, overshoot in, reverse pop out)
//   to    [x, y, z], position B (default null: no motion); "at" is position A. It moves A → B between its entrance and its exit
//   ease  'inout' | 'linear' (default 'inout')             move  'slide' | 'hop' (default 'slide'; 'hop': small hops on the beat)
// An edge at 0 s (t0 = 0) or at the end (t1 = null) has no pop, so a still asset that is there all film long never animates.

export const DEFAULTS = Object.freeze({ t0: 0, t1: null, pop: 'pop', to: null, ease: 'inout', move: 'slide' });
export const POPS = ['pop', 'fade', 'none'], EASES = ['inout', 'linear'], MOVES = ['slide', 'hop'];
export const POP_MAX = .4, BEAT = .5, MIN_SPAN = .1;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => (b <= a ? (t >= b ? 1 : 0) : clamp((t - a) / (b - a)));
const back = (x, s = 2.2) => { x = clamp(x) - 1; return 1 + x * x * ((s + 1) * x + s); };     // overshoot ease-out, as core/lib.js
const eio = x => x * x * x * (x * (6 * x - 15) + 10);                                          // smootherstep
const arc = p => 4 * p * (1 - p);

export const withDefaults = a => ({ ...DEFAULTS, ...Object.fromEntries(Object.entries(a || {}).filter(([, v]) => v !== undefined)) });

// the asset's window on screen: [t0, end], end = t1 or the film's duration
export function windowOf(a, dur = Infinity) {
  const x = withDefaults(a), t0 = Math.max(0, +x.t0 || 0);
  const end = x.t1 == null ? dur : Math.max(t0 + MIN_SPAN, +x.t1);
  return [t0, Math.min(end, dur)];
}
// the length of the entrance and of the exit (0 at a film edge or with pop 'none'); at most a third of the window each
export function popLengths(a, dur = Infinity) {
  const x = withDefaults(a), [t0, end] = windowOf(a, dur), d = x.pop === 'none' ? 0 : Math.min(POP_MAX, (end - t0) / 3);
  return { in: t0 > 0 ? d : 0, out: x.t1 != null && x.t1 < dur ? d : 0 };
}

// the asset at time t. t null/undefined (a film page that does not pass its time): always there, still, at "at".
// Returns { visible, k (overall scale factor), sx, sy (squash on the scale), opacity, pos [x,y,z], lift (0..1 of a jump height) }
export function stateAt(a, t, dur = Infinity) {
  const x = withDefaults(a), at = Array.isArray(x.at) ? x.at : [0, 0, 0];
  const still = { visible: true, k: 1, sx: 1, sy: 1, opacity: 1, pos: [...at], lift: 0 };
  if (t == null || !Number.isFinite(+t)) return still;
  const [t0, end] = windowOf(x, dur), P = popLengths(x, dur);
  if (t < t0 || (x.t1 != null && t >= end)) return { ...still, visible: false, k: 0 };
  const st = { ...still };
  // entrance and exit
  const pin = P.in ? seg(t, t0, t0 + P.in) : 1, pout = P.out ? seg(t, end - P.out, end) : 0;
  if (x.pop === 'pop') {
    if (pin < 1) { st.k = back(pin); st.lift = .35 * arc(pin); }
    else if (P.in && t - (t0 + P.in) < .22) { const d = (t - (t0 + P.in)) / .22; st.sy = 1 - .18 * Math.sin(Math.PI * d) * (1 - d); st.sx = 1 + .09 * Math.sin(Math.PI * d) * (1 - d); }   // the land
    if (pout > 0) st.k *= back(1 - pout);                                                       // reverse pop: a small swell, then gone
  } else if (x.pop === 'fade') st.opacity = Math.min(pin, 1 - pout);
  // motion A → B between the end of the entrance and the start of the exit
  if (Array.isArray(x.to)) {
    const m0 = t0 + P.in, m1 = Math.max(m0, end - P.out), u = m1 > m0 ? seg(t, m0, m1) : (t >= m1 ? 1 : 0), e = x.ease === 'linear' ? u : eio(u);
    st.pos = at.map((v, i) => v + (x.to[i] - v) * e);
    if (x.move === 'hop' && u > 0 && u < 1) { const n = Math.max(1, Math.round((m1 - m0) / BEAT)), h = (u * n) % 1; st.lift = Math.max(st.lift, .25 * arc(h)); }
  }
  return st;
}

// the strip under the preview: one block per asset, in seconds, with its entrance and exit
export function blocks(assets = [], dur = 1) {
  return assets.map(a => { const [t0, end] = windowOf(a, dur), P = popLengths(a, dur); return { id: a.id, t0, t1: end, in: P.in, out: P.out, moves: Array.isArray(a.to) }; });
}
