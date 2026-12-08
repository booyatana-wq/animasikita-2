// Slider input → preview: a debounce (the last value after ms of quiet) and a latest-only runner (one render at a time; while one runs, only
// the newest request waits, older ones are dropped). Together a slider dragged fast costs one render per pause, never a queue of stale frames.

export function debounce(fn, ms = 50) {
  let timer = null, last = [];
  const d = (...args) => {
    last = args;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { timer = null; fn(...last); }, ms);
  };
  d.cancel = () => { if (timer) clearTimeout(timer); timer = null; };
  d.flush = () => { if (timer) { clearTimeout(timer); timer = null; fn(...last); } };
  d.pending = () => timer !== null;
  return d;
}

export function latestOnly(fn) {
  let running = false, next = null;
  const run = async args => {
    running = true;
    try { await fn(...args); } catch { /* the caller reports its own errors */ } finally {
      running = false;
      if (next) { const a = next; next = null; run(a); }
    }
  };
  const call = (...args) => { if (running) next = args; else run(args); };
  call.idle = () => !running && !next;
  return call;
}
