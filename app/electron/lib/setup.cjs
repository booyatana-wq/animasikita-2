// First-run setup: where the library (repo) is, and what the machine has for the pipeline. The packaged app has no repo around it, so
// every path to the pipeline comes from settings.repoRoot (absolute); in dev, app/ sits inside the repo and that is the fallback.
// Reports booleans and short version strings only: never a key, never an environment dump.
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const DEFAULT_REPO = 'C:\\Project\\AnimasiKita-2.0';
// a folder is the library when it has the render core, the styles and the key wrapper
const MARKERS = ['core/render/video.mjs', 'styles', 'tools/with_el_key.sh'];
function isRepo(dir) {
  if (!dir || typeof dir !== 'string' || !path.isAbsolute(dir)) return false;
  try { return MARKERS.every(m => fs.existsSync(path.join(dir, m))); } catch { return false; }
}

// the library to use: the tests' ANIMASIKITA_ROOT, then settings.repoRoot, then (dev only) the repo app/ sits in; null when none is valid
function resolveRoot({ env = process.env, settings = {}, packaged = false, devRoot = null } = {}) {
  if (env.ANIMASIKITA_ROOT) return path.resolve(env.ANIMASIKITA_ROOT);
  if (isRepo(settings.repoRoot)) return path.resolve(settings.repoRoot);
  if (!packaged && devRoot && isRepo(devRoot)) return path.resolve(devRoot);
  return null;
}

// first run: no settings.json yet, or no valid library (the tests' ANIMASIKITA_ROOT skips it)
const needsSetup = ({ settingsExists, root, env = process.env }) => !env.ANIMASIKITA_ROOT && (!settingsExists || !root);

const firstLine = s => String(s || '').split(/\r?\n/).find(Boolean) || '';
function probe(cmd, args, { cwd, env = process.env } = {}) {
  try {
    const r = spawnSync(cmd, args, { cwd, env, encoding: 'utf8', windowsHide: true, timeout: 15000 });
    return r.status === 0 ? firstLine(r.stdout || r.stderr).trim().slice(0, 80) : null;
  } catch { return null; }
}
function venvPython(root) {
  if (!root) return null;
  for (const p of [['.venv', 'Scripts', 'python.exe'], ['.venv', 'bin', 'python']]) { const f = path.join(root, ...p); if (fs.existsSync(f)) return f; }
  return null;
}

// the checklist for the setup screen and Settings. deps: injected for tests (bash, cli, auth, key)
function checks(root, { bash, cli, auth, key, env = process.env, run = probe } = {}) {
  const py = venvPython(root);
  const out = [];
  out.push({ id: 'repo', label: 'Folder repo AnimasiKita', ok: isRepo(root), detail: isRepo(root) ? root : `tidak ditemukan ${MARKERS.join(', ')}` });
  out.push({ id: 'cli', label: 'Claude Code CLI', ok: !!cli, detail: cli || 'tidak ditemukan (isi path-nya di Settings)' });
  out.push({ id: 'auth', label: 'Login Claude (langganan Pro)', ok: !!(auth && auth.ok), detail: !cli ? 'butuh CLI' : auth && auth.ok ? 'ya' : 'tidak: jalankan `claude auth login`' });
  out.push({ id: 'key', label: 'Kunci ElevenLabs', ok: !!key, detail: key ? 'ada' : 'tidak ada (env ELEVENLABS_API_KEY)' });
  out.push({ id: 'bash', label: 'Git Bash', ok: !!bash, detail: bash || 'tidak ditemukan' });
  const node = run('node', ['--version'], { env }); out.push({ id: 'node', label: 'Node.js', ok: !!node, detail: node || 'tidak ada di PATH' });
  const ff = run('ffmpeg', ['-version'], { env }); out.push({ id: 'ffmpeg', label: 'ffmpeg', ok: !!ff, detail: ff ? ff.replace(/ Copyright.*$/, '') : 'tidak ada di PATH' });
  const pv = py ? run(py, ['--version'], { env }) : null;
  out.push({ id: 'venv', label: 'Python venv (.venv)', ok: !!pv, detail: pv ? `${pv} · ${path.relative(root || '', py)}` : root ? 'tidak ada .venv di repo (jalankan setup.sh deps)' : 'butuh folder repo' });
  return out;
}

module.exports = { DEFAULT_REPO, MARKERS, isRepo, resolveRoot, needsSetup, checks, venvPython };
