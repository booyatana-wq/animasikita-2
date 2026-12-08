// Slider input → preview (app/src/debounce.js): a 50 ms debounce and a latest-only runner.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { debounce, latestOnly } from '../src/debounce.js';

describe('debounce', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('defaults to 50 ms and calls once with the last value after the quiet', () => {
    const fn = vi.fn(), d = debounce(fn);
    for (let i = 0; i < 30; i++) { d(i); vi.advanceTimersByTime(5); }       // a fast drag: 30 inputs, 5 ms apart
    expect(fn).not.toHaveBeenCalled();
    expect(d.pending()).toBe(true);
    vi.advanceTimersByTime(44);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(29);
    expect(d.pending()).toBe(false);
  });
  it('a pause longer than ms gives one call per pause', () => {
    const fn = vi.fn(), d = debounce(fn, 50);
    d('a'); vi.advanceTimersByTime(60); d('b'); vi.advanceTimersByTime(60);
    expect(fn.mock.calls).toEqual([['a'], ['b']]);
  });
  it('passes every argument; cancel drops, flush runs now', () => {
    const fn = vi.fn(), d = debounce(fn, 50);
    d(1, 2); d.cancel(); vi.advanceTimersByTime(100);
    expect(fn).not.toHaveBeenCalled();
    d(3, 4); d.flush();
    expect(fn).toHaveBeenCalledWith(3, 4);
    d.flush(); vi.advanceTimersByTime(100);
    expect(fn).toHaveBeenCalledTimes(1);                              // nothing pending: flush is a no-op, no late second call
  });
});

describe('latestOnly', () => {
  const deferred = () => { let res; const p = new Promise(r => { res = r; }); return { p, res }; };

  it('runs one at a time; while one runs only the newest waits', async () => {
    const runs = [], gates = [];
    const call = latestOnly(async v => { runs.push(v); const g = deferred(); gates.push(g); await g.p; });
    call(1); call(2); call(3); call(4);
    expect(runs).toEqual([1]);
    expect(call.idle()).toBe(false);
    gates[0].res(); await new Promise(r => setTimeout(r, 0));
    expect(runs).toEqual([1, 4]);                                     // 2 and 3 were dropped
    gates[1].res(); await new Promise(r => setTimeout(r, 0));
    expect(runs).toEqual([1, 4]);
    expect(call.idle()).toBe(true);
  });
  it('an error does not stop the next run', async () => {
    const runs = [];
    let first = true;
    const call = latestOnly(async v => { runs.push(v); if (first) { first = false; throw new Error('boom'); } });
    call('a'); call('b');
    await new Promise(r => setTimeout(r, 0)); await new Promise(r => setTimeout(r, 0));
    expect(runs).toEqual(['a', 'b']);
    expect(call.idle()).toBe(true);
  });
  it('with the debounce: a burst of 30 inputs costs one render', async () => {
    vi.useFakeTimers();
    try {
      const render = vi.fn(async () => {}), run = latestOnly(render), d = debounce(v => run(v), 50);
      for (let i = 0; i < 30; i++) { d(i); vi.advanceTimersByTime(5); }
      vi.advanceTimersByTime(50);
      await vi.runAllTimersAsync();
      expect(render).toHaveBeenCalledTimes(1);
      expect(render).toHaveBeenCalledWith(29);
    } finally { vi.useRealTimers(); }
  });
});
