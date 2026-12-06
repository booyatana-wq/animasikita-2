import { describe, it, expect } from 'vitest';
import { createRequire } from 'node:module';
const { parseCoverage } = createRequire(import.meta.url)('../electron/lib/coverage.cjs');

const PASS = `narration_coverage: C:\\Project\\AnimasiKita-2.0\\films\\kafekita (vo_el/timeline.json)
  film duration    40.00 s   (from out/events.json)
  narration        34.99 s   (10 lines, 543 chars, 15.5 chars/s spoken)
  coverage          87.5 %   tier T1 (40 s), threshold 85 % (tier T1)
  longest gap       0.60 s   between lines, 3.25-3.85 s, tier T1 limit 1.5 s: ok
  no narration      0.40 s before the first line, 0.64 s after the last
  result          PASS: coverage 87.5 % >= 85 %
`;
const WARN = `narration_coverage: films\\kafekita (vo_el/timeline.json)
  film duration    40.00 s   (from out/events.json)
  narration        18.01 s   (8 lines, 278 chars, 15.4 chars/s spoken)
  coverage          45.0 %   tier T1 (40 s), threshold 85 % (tier T1)
  longest gap       6.25 s   between lines, 27.25-33.50 s, tier T1 limit 1.5 s: over
  gaps over limit 5.0-7.0 s (2.0), 11.8-13.5 s (1.7)
  no narration      0.40 s before the first line, 3.89 s after the last
  result          WARN: coverage 45.0 % < 85 %; needs about 16.0 s more narration
`;

describe('parseCoverage', () => {
  it('reads a PASS', () => {
    expect(parseCoverage(PASS)).toEqual({ status: 'PASS', coverage: 87.5, tier: 'T1', threshold: 85, duration: 40, spoken: 34.99, charsPerSec: 15.5, longestGap: 0.6 });
  });
  it('reads a WARN with gaps over the limit', () => {
    const c = parseCoverage(WARN);
    expect(c.status).toBe('WARN'); expect(c.coverage).toBe(45); expect(c.longestGap).toBe(6.25); expect(c.spoken).toBe(18.01);
  });
  it('reads a NARR_MIN threshold and a FAIL', () => {
    const t = PASS.replace('threshold 85 % (tier T1)', 'threshold 90 % (NARR_MIN)').replace('PASS: coverage 87.5 % >= 85 %', 'FAIL: coverage 87.5 % < 90 %');
    const c = parseCoverage(t);
    expect(c.status).toBe('FAIL'); expect(c.threshold).toBe(90); expect(c.tier).toBe('T1');
  });
  it('reports a film it cannot measure', () => {
    const c = parseCoverage("narration_coverage: WARN: cannot read films/x\\vo\\timeline.json: [Errno 2] No such file");
    expect(c.status).toBe('WARN'); expect(c.coverage).toBeNull(); expect(c.error).toMatch(/cannot read/);
  });
  it('returns null for unrelated text', () => {
    expect(parseCoverage('Traceback (most recent call last)')).toBeNull();
    expect(parseCoverage(undefined)).toBeNull();
  });
});
