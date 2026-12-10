"""The music swell under the cta beat (doodle-cerita). In compose.py, on the finished stereo score before it is written:
    from swell import swell; mix = swell(mix, SR, t0=SC[5][0], t1=DUR)        # the cta beat's start, the film's end
A soft riser leads into t0, then the music opens up (gain + brightness) to its peak near the end and settles on the last half second.
The voice still leads: mix.py's check (voice at least 6 dB above the music on every line) decides; lower db when it complains."""
import numpy as np

def swell(x, sr, t0, t1, db=4.0, lead=1.6, seed=7):
    x = np.asarray(x, float).copy(); mono = x.ndim == 1
    if mono: x = x[:, None]
    n = len(x); t = np.arange(n) / sr
    up = np.clip((t - (t0 - lead)) / (lead + .6 * max(.5, t1 - t0)), 0, 1); up = up * up * (3 - 2 * up)     # 0 before, 1 near the end
    x *= (10 ** (db * up / 20))[:, None]
    k = int(sr * .0005) | 1; low = np.stack([np.convolve(x[:, c], np.ones(k) / k, 'same') for c in range(x.shape[1])], 1)
    x += (x - low) * (.35 * up)[:, None]                                                                     # brighter as it opens
    r = (t >= t0 - lead) & (t < t0); m = int(r.sum())
    if m:
        u = np.linspace(0, 1, m); s = np.random.default_rng(seed).normal(0, 1, m); s = s - np.convolve(s, np.ones(24) / 24, 'same')
        rms = np.sqrt(np.mean(x ** 2)) + 1e-9; x[r] += (s * u ** 2.4 * rms * .35 * np.minimum(1, (1 - u) * 14))[:, None]
    out = np.clip((t1 - t) / .5, 0, 1); x *= np.where(t > t1 - .5, out, 1)[:, None]
    return x[:, 0] if mono else x
