// Two curves only: the precise ease cubic-bezier(.7,0,.2,1) and linear.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lin = seg;
function bez(x1, y1, x2, y2) {
  const f = (u, a, b) => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u;
  return t => {
    if (t <= 0) return 0; if (t >= 1) return 1;
    let lo = 0, hi = 1, u = t;
    for (let i = 0; i < 40; i++) { const x = f(u, x1, x2); if (Math.abs(x - t) < 1e-7) break; if (x < t) lo = u; else hi = u; u = (lo + hi) / 2; }
    return f(u, y1, y2);
  };
}
export const E = bez(.7, 0, .2, 1);
export const BPM = 120, BEAT = 60 / BPM, E8 = BEAT / 2, E16 = BEAT / 4;
// stepped rise: n steps, one precise ease per step ("one module at a time")
export function steps(t, a, b, n) {
  const p = seg(t, a, b) * n, i = Math.floor(p);
  if (i >= n) return 1;
  return (i + E(p - i)) / n;
}
