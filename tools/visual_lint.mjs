#!/usr/bin/env node
// The visual lint: node tools/visual_lint.mjs films/<film> [--save] [--strict] [--json]
//   lingkungan  the film's world (domain + palette + set pieces) is not that of the 3 films before it
//   salinan     src/props.js, sets.js … are not a sibling film's file copied over (helpers may be reused; sets and palette must be new)
//   ending      the CTA is played inside the world (ending.js makeEndScene), not the old flat card (whatif.js makeEndCard)
//   tombol      the follow and subscribe buttons come up with the CTA sentence (the last of the voice), not while the narrator still asks
//   kamera      a camera move in every beat, and a push-in or an orbit in the CTA
// --save opens the film's page (headless), reads the worlds and the camera moves it really has (window.VISUAL of main.js) and writes
// them into beats.json "visual": { signature, worlds, shots, ending, at }. Without it the saved values are checked.
// A problem is a WARN; with --strict or VISUAL_STRICT=1 it is a FAIL (exit 1). A film made before this lint (no "visual" in beats.json) is NONE.
import fs from 'node:fs'; import path from 'node:path';
import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), req = createRequire(import.meta.url);
const V = req(path.join(HERE, 'app', 'electron', 'lib', 'visual.cjs'));
const readJson = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const readText = f => { try { return fs.readFileSync(f, 'utf8'); } catch { return ''; } };
export const COPY = .6, RECENT = 3, LEAD = .3;      // LEAD: the card may start this long before the CTA's first word

// how much of file a is also in file b: the share of a's lines of code (trimmed, ≥ 12 characters) found in b
const codeLines = s => s.split(/\r?\n/).map(l => l.trim()).filter(l => l.length >= 12 && !l.startsWith('//') && !l.startsWith('import '));
export function overlap(a, b) { const A = codeLines(a), B = new Set(codeLines(b)); return A.length < 8 ? 0 : A.reduce((s, l) => s + (B.has(l) ? l.length : 0), 0) / A.reduce((s, l) => s + l.length, 0); }
// the film's own code: everything in src/ that is not an engine file
function ownSources(dir, engine) { const s = path.join(dir, 'src'); return fs.existsSync(s) ? fs.readdirSync(s).filter(f => f.endsWith('.js') && !engine.has(f) && !['vo.js', 'beats.js', 'shots.js', 'film.js'].includes(f)) : []; }

// the beats in time: the voice timeline when there is one (lines.json id → beat), else the beat sheet's windows
export function beatTimes(dir, dur) {
  const sheet = readJson(path.join(dir, 'beats.json')) || {}, L = readJson(path.join(dir, 'lines.json'));
  const tls = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter(d => /^vo/.test(d)).map(d => path.join(dir, d, 'timeline.json')).filter(f => fs.existsSync(f)).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  const tl = tls.length ? readJson(tls[0]) : null, at = new Map(((Array.isArray(tl) ? tl : tl?.lines) || []).map(l => [l.id, l.t0]));
  if (Array.isArray(L) && L.length && at.size) {
    const out = [];
    for (const l of L) if (l.beat && Number.isFinite(at.get(l.id)) && !out.some(b => b.id === l.beat)) out.push({ id: l.beat, t0: out.length ? at.get(l.id) : 0 });
    out.forEach((b, i) => { b.t1 = out[i + 1] ? out[i + 1].t0 : dur ?? sheet.dur; });
    if (out.length) return out;
  }
  return (sheet.beats || []).map(b => ({ id: b.id, t0: b.t[0], t1: b.t[1] }));
}

// a VISUAL() of the page → what beats.json keeps: the signature is the world longest on screen, its pieces those of every set of that world
export function digest(page, old = {}) {
  const on = new Map(); let total = 0;
  for (const s of page.shots || []) if (s.world) { const k = `${s.world.domain}|${s.world.palette}`, e = on.get(k) || { d: 0, w: s.world, pieces: new Set() }; e.d += s.t1 - s.t0; total += s.t1 - s.t0; s.world.pieces.forEach(p => { if (p !== 'penutup') e.pieces.add(p); }); on.set(k, e); }   // every film has its ending: it does not count
  const list = [...on.values()].sort((a, b) => b.d - a.d), top = list[0];
  return { ...old, signature: top ? { domain: top.w.domain, time: top.w.time, palette: top.w.palette, pieces: [...top.pieces].sort() } : null,
    worlds: list.map(e => ({ domain: e.w.domain, time: e.w.time, palette: e.w.palette, share: +(e.d / total).toFixed(2) })),
    shots: (page.shots || []).map(s => ({ name: s.name, t0: +s.t0.toFixed(2), t1: +s.t1.toFixed(2), moves: s.moves })), ending: page.ending ? { ...page.ending, cta: page.cta ? +page.cta.cta.toFixed(2) : null } : null };
}

export function lintVisual(dir, opts = {}) {
  const strict = !!opts.strict, bad = strict ? 'FAIL' : 'WARN', checks = [], add = (id, status, detail) => checks.push({ id, status, detail });
  const root = opts.root || path.resolve(dir, '..', '..'), slug = path.basename(path.resolve(dir));
  const v = readJson(path.join(dir, 'beats.json'))?.visual;
  if (!v) return { status: 'NONE', checks, signature: null };
  const sig = v.signature || null, recent = opts.recent || V.recentVisuals(root, { except: slug, n: RECENT, before: V.madeAt(dir) || Infinity });

  // lingkungan
  if (!sig) add('lingkungan', bad, `signature belum disimpan (rencana: ${V.sigText(v.plan)}): jalankan visual_lint --save setelah halaman film jadi; film wajib memakai dunia dari engine/env.js`);
  else {
    const dup = recent.filter(r => V.sameLook(sig, r.sig));
    add('lingkungan', dup.length ? bad : 'PASS', dup.length ? `${V.sigText(sig)} sama dengan ${dup.map(r => r.slug).join(', ')}: ganti dunia, palet atau set piece`
      : `${V.sigText(sig)}; ${recent.length ? `berbeda dari ${recent.map(r => `${r.slug} (${r.sig.domain}/${r.sig.palette})`).join(', ')}` : 'belum ada film lain'}`);
  }
  // salinan
  const eng = path.join(root, 'styles', V.STYLE, 'engine'), engine = new Set(fs.existsSync(eng) ? fs.readdirSync(eng) : []), mine = ownSources(dir, engine), copies = [];
  const fd = path.join(root, 'films');
  for (const other of fs.existsSync(fd) ? fs.readdirSync(fd) : []) {
    if (other === slug || other.startsWith('_')) continue;
    const od = path.join(fd, other), theirs = ownSources(od, engine); if (V.madeAt(od) >= (V.madeAt(dir) || Infinity)) continue;
    for (const f of mine) for (const g of theirs) { const o = overlap(readText(path.join(dir, 'src', f)), readText(path.join(od, 'src', g))); if (o >= COPY) copies.push(`src/${f} ${Math.round(o * 100)}% sama dengan ${other}/src/${g}`); }
  }
  add('salinan', copies.length ? bad : 'PASS', copies.length ? copies.join('; ') : mine.length ? `${mine.join(', ')}: bukan salinan film lain` : 'tidak ada file props sendiri');
  // ending
  const film = readText(path.join(dir, 'src', 'film.js')), flat = /makeEndCard\s*\(/.test(film), ew = v.ending?.in_world;
  add('ending', ew && !flat ? 'PASS' : bad, ew && !flat ? `di dalam dunia: ${v.ending.kind}, tombol ${(v.ending.buttons || []).join(' lalu ')}${v.ending.callback ? ', dengan objek callback' : ''}` : flat ? 'masih memakai end card datar (makeEndCard): pakai makeEndScene' : 'tidak ada adegan ending di dalam dunia (makeEndScene)');
  // tombol: when the card and its buttons really come up, against the CTA sentence of the voice (grammar.js ctaCue)
  const cu = v.ending?.cues, say = v.ending?.cta, f1 = x => x.toFixed(1);
  if (ew && !flat) {
    const early = cu && say != null && cu.card < say - LEAD, order = cu && cu.follow <= cu.subscribe && cu.subscribe <= cu.tap;
    add('tombol', cu && say != null && !early && order ? 'PASS' : bad, !cu || say == null ? 'waktu tombol belum diukur: salin ending.js, grammar.js dan main.js dari engine, lalu visual_lint --save'
      : early ? `tombol muncul di ${f1(cu.card)} dtk, padahal kalimat CTA baru mulai di ${f1(say)} dtk: makeEndScene perlu vo: VO` : !order ? 'urutan tombol salah: FOLLOW, SUBSCRIBE, lalu ketuk'
        : `kalimat CTA ${f1(say)} dtk: FOLLOW ${f1(cu.follow)}, SUBSCRIBE ${f1(cu.subscribe)}, ketuk ${f1(cu.tap)}`);
  }
  // kamera
  const shots = v.shots || [];
  if (!shots.length) add('kamera', bad, 'gerak kamera belum disimpan (visual_lint --save)');
  else {
    const dur = shots[shots.length - 1].t1, beats = beatTimes(dir, dur), inBeat = b => shots.filter(s => Math.min(s.t1, b.t1) - Math.max(s.t0, b.t0) > .25);
    const still = beats.filter(b => !inBeat(b).some(s => s.moves.length)).map(b => b.id), cta = beats.find(b => b.id === 'cta') || beats[beats.length - 1];
    const cm = cta ? [...new Set(inBeat(cta).flatMap(s => s.moves))] : [], okCta = !cta || cm.includes('push-in') || cm.includes('orbit');
    const why = [...(still.length ? [`tanpa gerak kamera: ${still.join(', ')}`] : []), ...(okCta ? [] : [`${cta.id}: tidak ada push-in atau orbit (${cm.join(', ') || 'diam'})`])];
    add('kamera', why.length ? bad : 'PASS', why.length ? why.join('; ') : `${beats.length} beat bergerak; ${cta ? cta.id : 'cta'}: ${cm.join(' + ')}`);
  }
  const status = checks.some(c => c.status === 'FAIL') ? 'FAIL' : checks.some(c => c.status === 'WARN') ? 'WARN' : 'PASS';
  return { status, checks, signature: sig, recent };
}

// read the page and write beats.json "visual"
export async function saveVisual(dir) {
  const { openDemo, closeServer } = await import(new URL('../core/render/page.mjs', import.meta.url)), { browser, page } = await openDemo(dir, { w: 1080, h: 1920, q: 'n=1' });
  const got = await page.evaluate(() => (window.VISUAL ? window.VISUAL() : null)); await browser.close(); closeServer();
  if (!got) throw new Error('halaman film tidak punya window.VISUAL: salin main.js dari styles/doodle-cerita/engine');
  const f = path.join(dir, 'beats.json'), sheet = readJson(f) || {};
  sheet.visual = digest(got, { ...(sheet.visual || {}), at: sheet.visual?.at || new Date().toISOString() });
  fs.writeFileSync(f, JSON.stringify(sheet, null, 1) + '\n'); return sheet.visual;
}

// CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2), dir = a.find(x => !x.startsWith('--')), strict = a.includes('--strict') || process.env.VISUAL_STRICT === '1';
  if (!dir || !fs.existsSync(dir)) { console.error('usage: node tools/visual_lint.mjs films/<film> [--save] [--strict] [--json]'); process.exit(2); }
  if (a.includes('--save')) { try { await saveVisual(dir); } catch (err) { console.error(`visual lint: ${err.message}`); process.exit(1); } }
  const r = lintVisual(dir, { strict });
  if (a.includes('--json')) console.log(JSON.stringify(r));
  else {
    console.log(`VISUAL ${r.status} · ${path.basename(path.resolve(dir))}${r.status === 'NONE' ? ' · film lama, belum ada "visual" di beats.json (--save untuk mengukurnya)' : ''}`);
    for (const c of r.checks) console.log(`  ${c.status.padEnd(4)} ${c.id.padEnd(10)} ${c.detail}`);
    if (r.status === 'FAIL') console.log('visual lint: FAIL (strict)');
  }
  process.exit(r.status === 'FAIL' ? 1 : 0);
}
