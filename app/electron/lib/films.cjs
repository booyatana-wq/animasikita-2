// Film discovery: every folder in <root>/films that has a build.sh. Read-only.
const fs = require('fs');
const path = require('path');

const ID = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;       // a film id is a plain folder name: nothing that could climb out of films/
// voice engine → the folder its voice lines, durations and timeline live in (the convention build.sh files use)
const VO_DIR = { elevenlabs: 'vo_el', edge: 'vo' };

function readJson(p) {
  try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; }
}

// the film's title: the quoted name in TREATMENT.md's first heading (# TREATMENT: "KafeKita" ...), else the folder name
function title(dir, id) {
  try {
    const first = fs.readFileSync(path.join(dir, 'TREATMENT.md'), 'utf8').split(/\r?\n/).find(l => l.startsWith('#')) || '';
    const m = first.match(/["“]([^"”]+)["”]/);
    return m ? m[1] : id;
  } catch { return id; }
}

// duration in seconds from out/events.json ("dur"), or null
function duration(dir) {
  const ev = readJson(path.join(dir, 'out', 'events.json'));
  return ev && typeof ev.dur === 'number' && ev.dur > 0 ? ev.dur : null;
}

// the newest .mp4 in the film folder itself (renders, not out/ intermediates), or null
function latestMp4(dir) {
  let best = null;
  for (const n of fs.readdirSync(dir)) {
    if (!n.toLowerCase().endsWith('.mp4')) continue;
    const st = fs.statSync(path.join(dir, n));
    if (st.isFile() && (!best || st.mtimeMs > best.mtimeMs)) best = { name: n, path: path.join(dir, n), size: st.size, mtimeMs: st.mtimeMs };
  }
  return best;
}

// voice folders that have a timeline.json, newest first: [{dir: 'vo_el', voice: 'elevenlabs', mtimeMs}]
function voiceDirs(dir) {
  const out = [];
  for (const [voice, vo] of Object.entries(VO_DIR)) {
    const p = path.join(dir, vo, 'timeline.json');
    if (fs.existsSync(p)) out.push({ dir: vo, voice, mtimeMs: fs.statSync(p).mtimeMs });
  }
  return out.sort((a, b) => b.mtimeMs - a.mtimeMs);
}

function discoverFilms(root) {
  const films = path.join(root, 'films');
  if (!fs.existsSync(films)) return [];
  return fs.readdirSync(films, { withFileTypes: true })
    .filter(d => d.isDirectory() && ID.test(d.name) && fs.existsSync(path.join(films, d.name, 'build.sh')))
    .map(d => {
      const dir = path.join(films, d.name);
      return { id: d.name, dir, name: title(dir, d.name), dur: duration(dir), mp4: latestMp4(dir), voiceDirs: voiceDirs(dir) };
    })
    .sort((a, b) => a.id.localeCompare(b.id));
}

// a film id from the renderer, checked against what is on disk; returns its folder or throws
function filmDir(root, id) {
  if (typeof id !== 'string' || !ID.test(id)) throw new Error('bad film id');
  const dir = path.join(root, 'films', id);
  if (!fs.existsSync(path.join(dir, 'build.sh'))) throw new Error(`no film "${id}"`);
  return dir;
}

module.exports = { discoverFilms, filmDir, latestMp4, duration, title, voiceDirs, VO_DIR, ID };
