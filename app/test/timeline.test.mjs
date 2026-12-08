// app/preview/timeline.js: when an inserted asset is on screen, its pop in and out, its move A → B, and the strip's blocks.
// The rule that keeps old films identical: an asset without timeline fields is always there and still, at every t.
import { describe, it, expect } from 'vitest';
import { stateAt, windowOf, popLengths, blocks, withDefaults, DEFAULTS, POP_MAX } from '../preview/timeline.js';

const A = { id: 'a1', at: [1, 0, 2], yaw: 0, scale: 1 };
const DUR = 30;
const close = (x, y, d = 1e-9) => Math.abs(x - y) < d;

describe('defaults and the old assets', () => {
  it('an asset without timeline fields: visible, unscaled, still at "at", for every t (and without t)', () => {
    const still = { visible: true, k: 1, sx: 1, sy: 1, opacity: 1, pos: [1, 0, 2], lift: 0 };
    for (const t of [undefined, null, 0, .2, 5, 15.5, 29.99, DUR]) expect(stateAt(A, t, DUR)).toEqual(still);
    expect(popLengths(A, DUR)).toEqual({ in: 0, out: 0 });
    expect(windowOf(A, DUR)).toEqual([0, DUR]);
  });
  it('undefined fields take the defaults', () => {
    expect(withDefaults({ t0: undefined, pop: 'fade' })).toEqual({ ...DEFAULTS, pop: 'fade' });
  });
  it('a page that passes no t sees every asset there and still, whatever its timeline', () => {
    expect(stateAt({ ...A, t0: 5, t1: 8, to: [3, 0, 2] }, undefined, DUR)).toMatchObject({ visible: true, k: 1, pos: [1, 0, 2] });
  });
});

describe('t0 and t1', () => {
  const B = { ...A, t0: 4, t1: 10 };
  it('hidden before t0 and from t1 on, shown between', () => {
    expect(stateAt(B, 3.99, DUR).visible).toBe(false);
    expect(stateAt(B, 4.5, DUR).visible).toBe(true);
    expect(stateAt(B, 9.99, DUR).visible).toBe(true);
    expect(stateAt(B, 10, DUR).visible).toBe(false);
    expect(stateAt(B, 20, DUR).visible).toBe(false);
  });
  it('t1 null: to the end of the film, no exit; t1 before t0: a minimal window', () => {
    expect(windowOf({ ...A, t0: 4 }, DUR)).toEqual([4, DUR]);
    expect(popLengths({ ...A, t0: 4 }, DUR)).toEqual({ in: POP_MAX, out: 0 });
    expect(stateAt({ ...A, t0: 4 }, DUR, DUR).visible).toBe(true);
    expect(windowOf({ ...A, t0: 4, t1: 2 }, DUR)).toEqual([4, 4.1]);
  });
  it('the pop is short: at most 0.4 s, and at most a third of a short window', () => {
    expect(popLengths(B, DUR)).toEqual({ in: .4, out: .4 });
    const s = popLengths({ ...A, t0: 1, t1: 1.6 }, DUR);
    expect(close(s.in, .2) && close(s.out, .2)).toBe(true);
    expect(popLengths({ ...B, pop: 'none' }, DUR)).toEqual({ in: 0, out: 0 });
  });
});

describe('pop in and out', () => {
  const B = { ...A, t0: 4, t1: 10 };
  it('pop: grows from nothing with an overshoot and a jump, lands with a squash, then stays at 1', () => {
    expect(stateAt(B, 4, DUR).k).toBe(0);
    const ks = Array.from({ length: 41 }, (_, i) => stateAt(B, 4 + i * .01, DUR).k);
    expect(Math.max(...ks)).toBeGreaterThan(1.05);                       // the overshoot
    expect(stateAt(B, 4.2, DUR).lift).toBeGreaterThan(.3);               // mid-jump
    expect(stateAt(B, 4.5, DUR).sy).toBeLessThan(1);                     // the land squash
    expect(stateAt(B, 4.5, DUR).sx).toBeGreaterThan(1);
    expect(stateAt(B, 6, DUR)).toMatchObject({ k: 1, sx: 1, sy: 1, lift: 0, opacity: 1 });
  });
  it('pop out: a small swell, then gone at t1', () => {
    const ks = Array.from({ length: 40 }, (_, i) => stateAt(B, 9.6 + i * .01, DUR).k);
    expect(Math.max(...ks)).toBeGreaterThan(1);
    expect(stateAt(B, 9.999, DUR).k).toBeLessThan(.05);
  });
  it('fade: opacity 0 → 1 in, 1 → 0 out, scale untouched', () => {
    const F = { ...B, pop: 'fade' };
    expect(stateAt(F, 4.2, DUR)).toMatchObject({ k: 1, opacity: .5 });
    expect(close(stateAt(F, 9.8, DUR).opacity, .5)).toBe(true);
    expect(stateAt(F, 7, DUR).opacity).toBe(1);
  });
  it('none: on and off at once', () => {
    expect(stateAt({ ...B, pop: 'none' }, 4, DUR)).toMatchObject({ visible: true, k: 1, opacity: 1 });
  });
});

describe('motion A → B', () => {
  const M = { ...A, t0: 2, t1: 8, to: [5, 0, 2] };
  it('stays at A through the entrance, reaches B by the exit, eased in between', () => {
    expect(stateAt(M, 2.3, DUR).pos).toEqual([1, 0, 2]);
    expect(stateAt(M, 7.7, DUR).pos).toEqual([5, 0, 2]);
    const mid = stateAt(M, 5, DUR).pos[0];
    expect(close(mid, 3)).toBe(true);                                    // halfway through the move: halfway, by symmetry
    expect(stateAt(M, 3, DUR).pos[0]).toBeLessThan(1 + 4 * (3 - 2.4) / 5.2);   // ease in: slower than linear at the start
  });
  it('linear: proportional to time', () => {
    const p = stateAt({ ...M, ease: 'linear' }, 2.4 + 5.2 / 4, DUR).pos[0];
    expect(close(p, 2, 1e-9)).toBe(true);
  });
  it('hop: small jumps on the beat while moving, none at rest', () => {
    const H = { ...M, move: 'hop' };
    const lifts = Array.from({ length: 50 }, (_, i) => stateAt(H, 2.5 + i * .1, DUR).lift);
    expect(Math.max(...lifts)).toBeGreaterThan(.2);
    expect(lifts.some(l => l < .02)).toBe(true);
    expect(stateAt(H, 7.8, DUR).lift).toBe(0);
  });
  it('motion over the whole film when t0 = 0 and t1 = end', () => {
    const W = { ...A, to: [3, 0, 2] };
    expect(stateAt(W, 0, DUR).pos).toEqual([1, 0, 2]);
    expect(stateAt(W, DUR, DUR).pos).toEqual([3, 0, 2]);
  });
});

describe('the strip', () => {
  it('one block per asset, in seconds, with its pop zones and whether it moves', () => {
    const b = blocks([A, { ...A, id: 'a2', t0: 3, t1: 9, to: [0, 0, 0] }, { ...A, id: 'a3', t0: 12, pop: 'fade' }], DUR);
    expect(b).toEqual([
      { id: 'a1', t0: 0, t1: 30, in: 0, out: 0, moves: false },
      { id: 'a2', t0: 3, t1: 9, in: .4, out: .4, moves: true },
      { id: 'a3', t0: 12, t1: 30, in: .4, out: 0, moves: false },
    ]);
  });
});
