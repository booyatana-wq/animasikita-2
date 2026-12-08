// A film's studio/scene.json: what Render Studio adds to a film without touching its code. The film page reads it through
// app/preview/studio-hook.js (preview and every render alike). Here: the Aset Library catalog, the film's style, and the pure edits
// (insert, update, remove, view), each returning a clean scene. Files are written whole (temp + rename), so a build never reads half.
const fs = require('fs');
const path = require('path');

const CATALOG_FILE = path.join(__dirname, '..', '..', 'preview', 'catalog.json');
let cached = null;
function loadCatalog(file = CATALOG_FILE) {
  if (cached && cached.file === file) return cached.data;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  cached = { file, data };
  return data;
}
// what the renderer needs to show the library (no factory names or arguments)
const listCatalog = cat => ({
  styles: Object.entries(cat.styles).map(([id, s]) => ({ id, label: s.label })),
  categories: cat.categories,
  assets: cat.assets.map(a => ({ id: a.id, style: a.style, cat: a.cat, label: a.label })),
});

// the film's style, from the engine files its src/ holds (both styles' builders copy their engine there)
function filmStyle(dir) {
  const has = f => fs.existsSync(path.join(dir, 'src', f));
  if (has('people-doodle.js') || has('scenes.js')) return 'doodle-cerita';
  if (has('people.js') || has('voxel.js')) return 'kafekita-flat';
  return null;
}
// a film can be previewed when its page loads the hook
function hasHook(dir) {
  try { return fs.readFileSync(path.join(dir, 'src', 'main.js'), 'utf8').includes('/app/preview/studio-hook.js'); } catch { return false; }
}

const LIMITS = { zoom: [.4, 2.5], az: [-180, 180], el: [-60, 60], sun: [0, 3], hemi: [0, 3], yaw: [-360, 360], scale: [.001, 100], at: 1000, time: [0, 3600] };
// the asset timeline (app/preview/timeline.js): optional fields, written only when they differ from the default
const POPS = ['pop', 'fade', 'none'], EASES = ['inout', 'linear'], MOVES = ['slide', 'hop'], MIN_SPAN = .1;
const MAX_ASSETS = 200;
const clamp = (v, [a, b], d) => { const n = Number(v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
const r4 = n => Math.round(n * 1e4) / 1e4;

function emptyScene() {
  return { version: 1, camera: { zoom: 1, az: 0, el: 0 }, light: { sun: 1, hemi: 1, color: '' }, assets: [] };
}
function cleanAsset(a, cat) {
  if (!a || typeof a !== 'object' || !/^a\d{1,6}$/.test(a.id || '')) return null;
  if (!cat.assets.some(e => e.id === a.asset && e.style === a.style)) return null;
  const vec = v => (Array.isArray(v) && v.length === 3 ? v.map(x => r4(clamp(x, [-LIMITS.at, LIMITS.at], 0))) : null);
  const at = vec(a.at) || [0, 0, 0];
  const out = { id: a.id, style: a.style, asset: a.asset, at, yaw: r4(clamp(a.yaw, LIMITS.yaw, 0)), scale: r4(clamp(a.scale, LIMITS.scale, 1)) };
  // timeline: when it is on screen (t0, t1), how it enters and leaves (pop), and position B (to) with its easing and its gait
  const t0 = r4(clamp(a.t0, LIMITS.time, 0));
  if (t0 > 0) out.t0 = t0;
  if (a.t1 != null && a.t1 !== '' && Number.isFinite(Number(a.t1))) out.t1 = r4(Math.max(t0 + MIN_SPAN, clamp(a.t1, LIMITS.time, LIMITS.time[1])));
  if (POPS.includes(a.pop) && a.pop !== 'pop') out.pop = a.pop;
  const to = vec(a.to);
  if (to) {
    out.to = to;
    if (EASES.includes(a.ease) && a.ease !== 'inout') out.ease = a.ease;
    if (MOVES.includes(a.move) && a.move !== 'slide') out.move = a.move;
  }
  return out;
}
// any input → a valid scene: known fields only, numbers clamped, unknown assets dropped
function normalize(raw, cat) {
  const s = emptyScene(), r = raw && typeof raw === 'object' ? raw : {};
  const c = r.camera || {}, l = r.light || {};
  s.camera = { zoom: r4(clamp(c.zoom, LIMITS.zoom, 1)), az: r4(clamp(c.az, LIMITS.az, 0)), el: r4(clamp(c.el, LIMITS.el, 0)) };
  s.light = { sun: r4(clamp(l.sun, LIMITS.sun, 1)), hemi: r4(clamp(l.hemi, LIMITS.hemi, 1)), color: /^#[0-9a-f]{6}$/i.test(l.color || '') ? l.color.toLowerCase() : '' };
  const seen = new Set();
  for (const a of Array.isArray(r.assets) ? r.assets : []) {
    const x = cleanAsset(a, cat);
    if (x && !seen.has(x.id) && s.assets.length < MAX_ASSETS) { seen.add(x.id); s.assets.push(x); }
  }
  return s;
}
const isDefault = s => JSON.stringify(normalize(s, { assets: [] })) === JSON.stringify(emptyScene()) && !(s.assets || []).length;

// the scale an asset gets in a film of another style: people of both styles come out the same height
function defaultScale(cat, assetStyle, filmStyleId) {
  const a = cat.styles[assetStyle], f = cat.styles[filmStyleId];
  return a && f ? r4(f.size / a.size) : 1;
}
// insert an asset from the library: a new id, at the given point (the camera's target on the ground), scaled to the film's style
function insertAsset(scene, cat, { style, asset, at, yaw = 0 }, filmStyleId) {
  const s = normalize(scene, cat);
  if (!cat.assets.some(e => e.id === asset && e.style === style)) throw new Error(`no asset "${style}/${asset}" in the library`);
  if (s.assets.length >= MAX_ASSETS) throw new Error(`at most ${MAX_ASSETS} assets in one film`);
  const n = s.assets.reduce((m, a) => Math.max(m, Number(a.id.slice(1))), 0) + 1;
  const item = cleanAsset({ id: 'a' + n, style, asset, at, yaw, scale: defaultScale(cat, style, filmStyleId) }, cat);
  s.assets.push(item);
  return { scene: s, item };
}
const TIMELINE = ['t0', 't1', 'pop', 'to', 'ease', 'move'];   // a patch may clear one with null (t1: to the end; to: no motion)
function updateAsset(scene, cat, id, patch = {}) {
  const s = normalize(scene, cat), i = s.assets.findIndex(a => a.id === id);
  if (i < 0) throw new Error(`no asset ${id} in this scene`);
  const p = {}; for (const k of ['at', 'yaw', 'scale', ...TIMELINE]) if (k in patch) p[k] = patch[k];
  s.assets[i] = cleanAsset({ ...s.assets[i], ...p }, cat);
  return s;
}
function removeAsset(scene, cat, id) {
  const s = normalize(scene, cat);
  s.assets = s.assets.filter(a => a.id !== id);
  return s;
}
function setView(scene, cat, { camera, light } = {}) {
  const s = normalize(scene, cat);
  return normalize({ ...s, camera: { ...s.camera, ...(camera || {}) }, light: { ...s.light, ...(light || {}) } }, cat);
}

const sceneFile = dir => path.join(dir, 'studio', 'scene.json');
function readScene(dir, cat) {
  try { return normalize(JSON.parse(fs.readFileSync(sceneFile(dir), 'utf8')), cat); } catch { return emptyScene(); }
}
function writeScene(dir, scene, cat) {
  const s = normalize(scene, cat), f = sceneFile(dir);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f + '.tmp', JSON.stringify(s, null, 1) + '\n');
  fs.renameSync(f + '.tmp', f);
  return s;
}

module.exports = { POPS, EASES, MOVES, TIMELINE, loadCatalog, listCatalog, filmStyle, hasHook, emptyScene, normalize, isDefault, defaultScale, insertAsset, updateAsset, removeAsset, setView, readScene, writeScene, LIMITS, MAX_ASSETS, CATALOG_FILE };
