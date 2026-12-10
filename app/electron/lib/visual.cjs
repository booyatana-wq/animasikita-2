// The visual quality gate (Doodle Cerita): which world a film plays in, so two films in a row never share one look. Pure, but for
// recentVisuals / filmVisual, which read films/*. Used by Render Studio (the plan in beats.json and in the agent's brief) and by
// tools/visual_lint.mjs (the check). The worlds themselves are drawn by styles/doodle-cerita/engine/env.js, which lists the same ids
// (test/visual.test.mjs keeps the two equal).
//   signature = { domain (the world), time, palette, pieces }: what "the same look" compares
const fs = require('node:fs'), path = require('node:path');
const D = require('./domain.cjs');

const STYLE = 'doodle-cerita';
// id → Indonesian label, the hours and palettes it looks good in (the first is its default)
const WORLDS = {
  desa: { label: 'desa (warung, sawah, rumah, jalan)', times: ['siang', 'pagi', 'senja', 'malam'], palettes: ['desa'] },
  langit: { label: 'bukit di bawah langit malam berbintang', times: ['malam', 'senja'], palettes: ['indigo', 'lavender'] },
  angkasa: { label: 'permukaan bulan di luar angkasa', times: ['malam'], palettes: ['lavender', 'indigo', 'koral'] },
  pantai: { label: 'pantai dan laut', times: ['siang', 'senja', 'pagi', 'malam'], palettes: ['laut', 'koral', 'mint'] },
  hutan: { label: 'hutan atau kebun', times: ['pagi', 'siang', 'malam', 'senja'], palettes: ['kebun', 'mint', 'lavender'] },
  kota: { label: 'jalan kota', times: ['senja', 'malam', 'siang', 'pagi'], palettes: ['bata', 'koral', 'indigo'] },
  kamar: { label: 'interior kamar', times: ['malam', 'pagi', 'siang', 'senja'], palettes: ['koral', 'lavender', 'mint', 'indigo'] },
  dapur: { label: 'interior dapur', times: ['pagi', 'siang', 'malam', 'senja'], palettes: ['mint', 'koral', 'laut'] },
  halaman: { label: 'halaman rumah', times: ['senja', 'pagi', 'siang', 'malam'], palettes: ['kebun', 'koral', 'mint'] },
};
const WORLD_IDS = Object.keys(WORLDS), END_KINDS = ['karton', 'papan', 'hp'];
// the topic's domain (domain.cjs) → its worlds, the best first; the village belongs to the economy
const BY_DOMAIN = {
  ASTRONOMI_ALAM: ['langit', 'angkasa', 'pantai'], EKOLOGI: ['halaman', 'hutan', 'pantai'], PSIKOLOGI_PIKIRAN: ['kamar', 'kota', 'langit'],
  BIOLOGI_TUBUH: ['dapur', 'kamar', 'halaman'], SEJARAH: ['kota', 'hutan', 'pantai'], TEKNOLOGI_AI: ['kamar', 'kota', 'angkasa'],
  EKONOMI: ['dapur', 'kota', 'desa'], UMUM: ['halaman', 'kota', 'kamar'],
};
// words of the title that name a world outright
const BY_WORD = [
  [/\b(laut|pantai|ombak|samud[er]+a|tsunami|ikan|paus|hiu|lumba-lumba|karang|kutub|es)\b/i, 'pantai'],
  [/\b(hutan|pohon|harimau|gajah|singa|jamur|kebun|lebah|dinosaurus)\b/i, 'hutan'],
  [/\b(planet|mars|luar angkasa|antariksa|astronot|roket|gravitasi|galaksi|saturnus|jupiter)\b/i, 'angkasa'],
  [/\b(petani|sawah|beras)\b/i, 'desa'],
  [/\b(mobil|macet|jalan raya|gedung|kota|lampu merah)\b/i, 'kota'],
  [/\b(tidur|mimpi|bermimpi)\b/i, 'kamar'],
  [/\b(makan|minum|mie|kopi|dapur)\b/i, 'dapur'],
];

function worldsFor(title, topic = '') {
  const dt = D.detectDomain(title), dom = dt.id === 'UMUM' ? D.detectDomain(topic) : dt;
  const named = BY_WORD.filter(([re]) => re.test(title)).map(([, w]) => w), list = [...new Set([...named, ...(BY_DOMAIN[dom.id] || BY_DOMAIN.UMUM)])];
  return { domain: dom.id, label: dom.label, worlds: list };
}

// ── comparing two signatures ──
const jaccard = (a, b) => { const A = new Set(a || []), B = new Set(b || []), n = [...A].filter(x => B.has(x)).length, u = new Set([...A, ...B]).size; return u ? n / u : 1; };
const baseOf = p => String(p || '').replace(/\*$/, '');
// the same look: the same world in the same palette with mostly (60 %) the same set pieces. A palette override ("koral*") counts as its base.
function sameLook(a, b) {
  if (!a || !b || a.domain !== b.domain || baseOf(a.palette) !== baseOf(b.palette)) return false;
  return jaccard(a.pieces, b.pieces) >= .6;
}
const sigText = s => (s ? `${s.domain}/${s.time || '?'}/${s.palette}${(s.pieces || []).length ? ` [${s.pieces.join(', ')}]` : ''}` : '-');

// ── the films on disk ──
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const readText = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
// a film made before signatures: the village of scenes.js (the set builders it calls)
function legacySignature(dir) {
  const src = path.join(dir, 'src');
  if (!fs.existsSync(path.join(src, 'world.js')) || !fs.existsSync(path.join(src, 'scenes.js'))) return null;
  const code = ['film.js', 'sets.js'].map(f => readText(path.join(src, f))).join('\n');
  const pieces = ['Warung', 'Sawah', 'Rumah', 'Jalan'].filter(n => new RegExp(`make${n}\\s*\\(`).test(code)).map(n => n.toLowerCase());
  return pieces.length ? { domain: 'desa', time: 'siang', palette: 'desa', pieces, legacy: true } : null;
}
// the signature of a film: what visual_lint --save measured, else what Render Studio planned, else the village for an old film
function filmVisual(dir) {
  const v = readJson(path.join(dir, 'beats.json'))?.visual;
  if (v?.signature) return { ...v, sig: v.signature, from: 'film' };
  const l = legacySignature(dir); if (l && !v) return { sig: l, from: 'lama' };
  if (v?.plan) return { ...v, sig: v.plan, from: 'rencana' };
  return null;
}
// when a film was made: visual.at, else its oldest source file's time (a rebuild does not change the order)
function madeAt(dir) {
  const v = readJson(path.join(dir, 'beats.json'))?.visual; if (v?.at) return Date.parse(v.at) || 0;
  const ts = ['lines.json', 'beats.json', 'TREATMENT.md', 'index.html'].map(f => { try { return fs.statSync(path.join(dir, f)).mtimeMs; } catch { return Infinity; } });
  const m = Math.min(...ts); return Number.isFinite(m) ? m : 0;
}
// the n newest other films that have a look: [{ slug, sig, from, at }], newest first. before: only films made before this time (so that
// checking an old film again never compares it with later ones)
function recentVisuals(root, { except = '', n = 3, before = Infinity } = {}) {
  const fd = path.join(root, 'films'), out = [];
  for (const slug of fs.existsSync(fd) ? fs.readdirSync(fd) : []) {
    if (slug === except || slug.startsWith('_') || slug.startsWith('.')) continue;
    const dir = path.join(fd, slug), v = filmVisual(dir); if (!v) continue;
    const at = madeAt(dir); if (at < before) out.push({ slug, sig: v.sig, ending: v.ending?.kind || v.ending_plan || '', from: v.from, at });
  }
  return out.sort((a, b) => b.at - a.at).slice(0, n);
}

// ── the plan for a new film: a world for the topic, an hour and a palette none of the recent films used, and how it ends ──
const seed = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function planVisual(title, topic, slug, recent = []) {
  const f = worldsFor(title, topic), sigs = recent.map(r => r.sig).filter(Boolean), opts = [];
  f.worlds.forEach((w, i) => WORLDS[w].palettes.forEach((palette, j) => WORLDS[w].times.forEach((time, k) => {
    const score = i * 3 + j * .4 + k * .3 + sigs.reduce((s, x, age) => s + (x.domain === w && baseOf(x.palette) === palette ? 50 : 0) + ((x.domain === w ? 5 : 0) + (baseOf(x.palette) === palette ? 4 : 0) + (x.time === time ? 1 : 0)) / (1 + age * .5), 0);
    opts.push({ domain: w, time, palette, score });
  })));
  opts.sort((a, b) => a.score - b.score);
  const { score, ...plan } = opts[0], k0 = (seed(slug) >>> 3) % END_KINDS.length, kinds = END_KINDS.map((_, i) => END_KINDS[(k0 + i) % END_KINDS.length]), used = recent.slice(0, 2).map(r => r.ending);
  return { plan, worlds: f.worlds, ending: kinds.find(k => !used.includes(k)) || kinds[0], recent: recent.map(r => ({ slug: r.slug, sig: r.sig })) };
}

module.exports = { STYLE, WORLDS, WORLD_IDS, END_KINDS, BY_DOMAIN, worldsFor, sameLook, jaccard, sigText, legacySignature, filmVisual, madeAt, recentVisuals, planVisual };
