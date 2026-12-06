// Narration coverage, read through tools/narration_coverage.py (read-only: it only reads the film's timeline and durations).
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Parse the checker's printout. Returns null when it holds no result line.
//   coverage          87.5 %   tier T1 (40 s), threshold 85 % (tier T1)
//   result          PASS: coverage 87.5 % >= 85 %
function parseCoverage(text) {
  if (typeof text !== 'string') return null;
  const res = text.match(/^\s*result\s+(PASS|WARN|FAIL)\b/m);
  if (!res) {
    const bad = text.match(/narration_coverage:\s*(WARN|FAIL):\s*(.+)/);
    return bad ? { status: bad[1], coverage: null, error: bad[2].trim() } : null;
  }
  const num = re => { const m = text.match(re); return m ? parseFloat(m[1]) : null; };
  const cov = text.match(/^\s*coverage\s+([\d.]+)\s*%\s+tier\s+(T\d)\b.*?threshold\s+([\d.]+)\s*%/m);
  return {
    status: res[1],
    coverage: cov ? parseFloat(cov[1]) : null,
    tier: cov ? cov[2] : null,
    threshold: cov ? parseFloat(cov[3]) : null,
    duration: num(/^\s*film duration\s+([\d.]+)\s*s/m),
    spoken: num(/^\s*narration\s+([\d.]+)\s*s/m),
    charsPerSec: num(/([\d.]+) chars\/s/),
    longestGap: num(/^\s*longest gap\s+([\d.]+)\s*s/m),
  };
}

function findPython(root) {
  for (const p of [path.join(root, '.venv', 'Scripts', 'python.exe'), path.join(root, '.venv', 'bin', 'python')]) if (fs.existsSync(p)) return p;
  return process.platform === 'win32' ? 'python' : 'python3';
}

// Run the checker for one voice folder; never strict, whatever the environment says
function runCoverage(root, filmDir, voDir) {
  const env = { ...process.env, PYTHONUTF8: '1' };
  delete env.NARR_STRICT; delete env.NARR_MIN; delete env.ELEVENLABS_API_KEY;
  const r = spawnSync(findPython(root), ['-I', path.join(root, 'tools', 'narration_coverage.py'), filmDir, voDir], { env, encoding: 'utf8', windowsHide: true, timeout: 30000 });
  if (r.error) return { status: 'WARN', coverage: null, error: r.error.message, voDir };
  return { ...(parseCoverage(r.stdout) || { status: 'WARN', coverage: null, error: (r.stderr || r.stdout || '').trim().slice(0, 300) }), voDir, raw: r.stdout };
}

module.exports = { parseCoverage, runCoverage, findPython };
